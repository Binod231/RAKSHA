import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { allAgencies, allProviders } from "@/lib/dofe";
import { adminClient } from "@/lib/server";
import { applyAgencies, applyProviders } from "@/lib/syncdb";

// Refreshes our copy of DoFE's register. Called on a schedule by GitHub Actions (.github/workflows/sync-dofe.yml)
// with a shared secret. Each call stays well inside the 60 s function limit: ?part=agencies, then ?part=providers.
export const maxDuration = 60;

function authorised(req: Request) {
  const want = process.env.SYNC_SECRET;
  const got = req.headers.get("x-sync-secret") ?? "";
  if (!want || want.length < 24) return false; // refuse to run with a weak or missing secret
  const a = Buffer.from(got);
  const b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  if (!authorised(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const part = new URL(req.url).searchParams.get("part");
  if (part !== "agencies" && part !== "providers") return NextResponse.json({ error: "part must be agencies or providers" }, { status: 400 });

  const db = adminClient();
  const { data: run } = await db.from("sync_runs").insert({ summary: { part } }).select("id").single();
  const started = Date.now();
  try {
    const result = part === "agencies" ? await applyAgencies(await guard(await allAgencies(), 1000)) : await applyProviders(await guard(await allProviders(), 300));
    const summary = { part, ...result, seconds: Math.round((Date.now() - started) / 100) / 10 };
    if (run?.id) await db.from("sync_runs").update({ finished_at: new Date().toISOString(), ok: true, summary }).eq("id", run.id);
    return NextResponse.json({ ok: true, ...summary });
  } catch (e) {
    const message = e instanceof Error ? e.message : "failed";
    console.error("sync failed:", message);
    if (run?.id) await db.from("sync_runs").update({ finished_at: new Date().toISOString(), ok: false, summary: { part, error: message } }).eq("id", run.id);
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}

/** A truncated or empty answer from DoFE must never be applied. */
async function guard<T>(rows: T[], min: number): Promise<T[]> {
  if (rows.length < min) throw new Error(`DoFE returned only ${rows.length} rows (expected at least ${min}); nothing applied`);
  return rows;
}
