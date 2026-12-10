import { timingSafeEqual } from "node:crypto";
import { allAgencies, insurers, medicalBatch, MEDICAL_BATCHES, orientationCentres } from "@/lib/dofe";
import { adminClient } from "@/lib/server";
import { applyAgencies, applyProviders } from "@/lib/syncdb";
import { SyncPayload } from "@/lib/migration-sync";
import { mergeCountries } from "@/lib/destinations";

// Refreshes our copy of DoFE's register. Called on a schedule by GitHub Actions (.github/workflows/sync-dofe.yml)
// with a shared secret, in small steps:  ?part=agencies | orientation | insurance | medical&batch=0..N-1
// ?part=migration takes a JSON body: one month of district-wise labour approvals read from a DoFE monthly report by
// .github/workflows/sync-migration.yml. It is checked again here (77 districts, totals add up) before it is stored.
//
// DoFE answers slowly and unevenly (the same query takes 0.1 s or 20 s), so each step does a little work. The
// response is streamed: a first byte at once and a heartbeat every few seconds, because the CDN in front of the
// app answers 504 if no byte arrives within about 25 s. The status line is sent first, so the outcome is in the
// body ({"ok": true|false, ...}) and the caller must read it.
export const maxDuration = 60;

function authorised(req: Request) {
  const want = process.env.SYNC_SECRET;
  const got = req.headers.get("x-sync-secret") ?? "";
  if (!want || want.length < 24) return false; // refuse to run with a weak or missing secret
  const a = Buffer.from(got);
  const b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

/** A truncated or empty answer from DoFE must never be applied. */
function guard<T>(rows: T[], min: number, what: string): T[] {
  if (rows.length < min) throw new Error(`DoFE returned only ${rows.length} ${what} (expected at least ${min}); nothing applied`);
  return rows;
}

export async function POST(req: Request) {
  if (!authorised(req)) return json({ error: "Forbidden" }, 403);
  const sp = new URL(req.url).searchParams;
  const part = sp.get("part") ?? "";
  if (part === "migration") return storeMigration(req);
  const batch = Number(sp.get("batch") ?? "0");
  const valid =
    part === "agencies" || part === "orientation" || part === "insurance" || (part === "medical" && Number.isInteger(batch) && batch >= 0 && batch < MEDICAL_BATCHES);
  if (!valid) return json({ error: `part must be agencies, orientation, insurance, or medical with batch 0..${MEDICAL_BATCHES - 1}` }, 400);

  const label = part === "medical" ? `medical ${batch + 1}/${MEDICAL_BATCHES}` : part;
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(enc.encode(" "));
      const beat = setInterval(() => controller.enqueue(enc.encode(" ")), 6_000);
      const started = Date.now();
      const deadline = AbortSignal.timeout(54_000); // the function stops at 60 s
      const db = adminClient();
      const { data: run } = await db.from("sync_runs").insert({ summary: { part: label } }).select("id").single();
      let out: Record<string, unknown>;
      try {
        const result =
          part === "agencies"
            ? await applyAgencies(guard(await allAgencies(deadline), 1000, "agencies"))
            : part === "orientation"
              ? await applyProviders(guard(await orientationCentres(deadline), 100, "orientation centres"))
              : part === "insurance"
                ? await applyProviders(guard(await insurers(deadline), 10, "insurers"))
                : // 0 rows is a valid answer: some batches are digit queries that match no name
                  await applyProviders(await medicalBatch(batch, deadline));
        out = { ok: true, part: label, ...result, seconds: Math.round((Date.now() - started) / 100) / 10 };
      } catch (e) {
        const message = e instanceof Error ? e.message : "failed";
        console.error(`sync failed (${label}):`, message);
        out = { ok: false, part: label, error: message, seconds: Math.round((Date.now() - started) / 100) / 10 };
      }
      try {
        if (run?.id) await db.from("sync_runs").update({ finished_at: new Date().toISOString(), ok: out.ok, summary: out }).eq("id", run.id);
      } catch {
        /* the result is still returned to the caller */
      }
      clearInterval(beat);
      controller.enqueue(enc.encode(JSON.stringify(out)));
      controller.close();
    },
  });
  return new Response(stream, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}

/** Stores one period of district-wise labour approvals. Quick (no calls to DoFE), so it answers directly. */
async function storeMigration(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = SyncPayload.safeParse(body);
  if (!parsed.success) return json({ ok: false, error: parsed.error.issues.map((i) => i.message).slice(0, 5) }, 400);
  const { period, districts, countries } = parsed.data;
  const db = adminClient();
  const { error: e1 } = await db.from("migration_periods").upsert({ ...period, fetched_at: new Date().toISOString() }, { onConflict: "key" });
  if (e1) return json({ ok: false, error: "could not store the period" }, 500);
  const { error: e2 } = await db
    .from("migration_districts")
    .upsert(districts.map((d) => ({ period_key: period.key, ...d })), { onConflict: "period_key,district" });
  if (e2) return json({ ok: false, error: "could not store the districts" }, 500);
  if (countries) {
    // replace, not merge: a corrected report must not leave an old country row behind
    await db.from("migration_countries").delete().eq("period_key", period.key);
    const { error: e3 } = await db.from("migration_countries").insert(mergeCountries(countries).map((c) => ({ period_key: period.key, ...c })));
    if (e3) return json({ ok: false, error: "could not store the countries" }, 500);
  }
  await db.from("sync_runs").insert({ finished_at: new Date().toISOString(), ok: true, summary: { part: "migration", period: period.key, total_all: period.total_all } });
  return json({ ok: true, part: "migration", period: period.key, districts: districts.length, total_all: period.total_all });
}
