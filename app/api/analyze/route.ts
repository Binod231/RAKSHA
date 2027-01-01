import { destinationLabel } from "@/lib/destinations";
import { NextResponse } from "next/server";
import { extractTerms, NeedsImages, sniff, type Upload } from "@/lib/bedrock";
import { buildResult } from "@/lib/pipeline";
import { agencyCandidates } from "@/lib/agencylookup";
import { adminClient, currentUser } from "@/lib/server";
import { parsePromise } from "@/lib/promise";
import { guestDecision, guestKey, networkOf, utcDay } from "@/lib/guest";

const MAX_BYTES = 5 * 1024 * 1024; // Amplify request bodies are capped at 6 MB
const MAX_PAGES = 4;
const DAILY_LIMIT = Number(process.env.ANALYSES_PER_DAY) || 10; // per user: every call is billed to the account
const TIMEOUT_MS = 50_000; // Amplify functions stop at 60 s

const err = (code: string, message: string) => ({ error: { code, message } });
const fail = (code: string, message: string, status: number) =>
  NextResponse.json({ error: { code, message } }, { status });

export async function POST(req: Request) {
  const user = await currentUser();
  const admin = adminClient();
  // Signed in: up to DAILY_LIMIT a day, results saved. Guest: a small daily limit per network (lib/guest.ts), not saved.
  let guest: string | null = null;
  if (user) {
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { count } = await admin
      .from("analyses")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", user.id)
      .gte("created_at", since);
    if ((count ?? 0) >= DAILY_LIMIT) {
      return fail("RATE_LIMIT", `Daily limit of ${DAILY_LIMIT} analyses reached. Try again tomorrow.`, 429);
    }
  } else {
    const secret = process.env.SYNC_SECRET;
    if (!secret || secret.length < 24) return fail("SIGN_IN_REQUIRED", "Please sign in to analyse a contract.", 401);
    guest = guestKey(networkOf(req.headers.get("cloudfront-viewer-address")), secret);
    const dayStart = `${utcDay()}T00:00:00Z`;
    const [{ count: mine }, { count: everyone }] = await Promise.all([
      admin.from("guest_checks").select("id", { count: "exact", head: true }).eq("key_hash", guest).gte("created_at", dayStart),
      admin.from("guest_checks").select("id", { count: "exact", head: true }).gte("created_at", dayStart),
    ]);
    const d = guestDecision(mine ?? 0, everyone ?? 0);
    if (!d.ok) {
      return d.code === "GUEST_LIMIT"
        ? fail("GUEST_LIMIT", "Without an account you can check 2 contracts a day. Create a free account for more.", 429)
        : fail("GUEST_BUSY", "Many people are checking contracts today. Create a free account to continue.", 429);
    }
  }

  let files: File[] = [];
  let promise: ReturnType<typeof parsePromise> = null;
  try {
    const form = await req.formData();
    files = form.getAll("file").filter((f): f is File => f instanceof File && f.size > 0);
    promise = parsePromise(form.get("promise"));
  } catch {
    return fail("BAD_REQUEST", "Could not read the upload.", 400);
  }
  if (!files.length) return fail("NO_FILE", "Choose a photo or PDF of the contract.", 400);
  if (files.length > MAX_PAGES) return fail("TOO_MANY", `Send at most ${MAX_PAGES} pages.`, 413);
  if (files.reduce((n, f) => n + f.size, 0) > MAX_BYTES) return fail("TOO_LARGE", "The files are larger than 5 MB in total.", 413);

  // The files live only in this request's memory. They are never written to disk or to storage.
  const uploads: Upload[] = [];
  for (const f of files) {
    const bytes = new Uint8Array(await f.arrayBuffer());
    const type = sniff(bytes);
    if (!type) return fail("BAD_TYPE", "Use a PDF, PNG, JPEG or WebP file.", 415);
    uploads.push({ bytes, type });
  }
  if (uploads.length > 1 && uploads.some((u) => u.type.kind === "pdf")) return fail("BAD_TYPE", "Send one PDF, or up to 4 page images.", 415);
  if (guest) {
    // counted once the upload is valid, before the AI is called; rows older than two days are removed
    await admin.from("guest_checks").insert({ key_hash: guest });
    await admin.from("guest_checks").delete().lt("created_at", new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString());
  }

  // The reading can take 20 to 40 seconds, but the CDN in front of the app gives up if no byte arrives within about
  // 25 seconds (a 504). So answer at once with a first byte (a space is valid leading JSON whitespace), keep the
  // connection alive, and send the result when it is ready. From here on the HTTP status is always 200; failures
  // are {"error": {code, message}} in the body.
  const run = async (): Promise<Record<string, unknown>> => {
  const started = Date.now();
    let terms;
    try {
      terms = await extractTerms(uploads, AbortSignal.timeout(TIMEOUT_MS));
    } catch (e) {
      if (e instanceof NeedsImages) return err("NEEDS_IMAGES", "This document is not in English or Malay. Send it as page images.");
      console.error("extract failed", e instanceof Error ? e.message : e);
      return err("AI_FAILED", "We could not read this document. Try a clearer photo.");
    }
    if (terms.document_kind === "labour_permit_or_visa") {
      return err("IS_PERMIT", "This looks like a work permit or visa, not a contract.");
    }
    if (!terms.is_employment_document) {
      return err("NOT_A_CONTRACT", "This does not look like a job contract or offer letter.");
    }
  
    const found = await agencyCandidates(terms.agency_name, terms.agency_licence_no);
    const agencies = found.rows;
    const snapshot = agencies[0]?.snapshot_date ?? new Date().toISOString().slice(0, 10);
    const seconds = Math.round((Date.now() - started) / 100) / 10;
    const result = buildResult(terms, agencies, seconds, { snapshot, live: found.live, promise });
    if (!user) return { id: null, guest: true, result }; // a guest's result is shown, never stored
  
    const { data: saved, error } = await admin
      .from("analyses")
      .insert({
        owner_id: user.id,
        title: [terms.job_title, destinationLabel(terms.destination_country, terms.destination_name).en].filter(Boolean).join(" · ") || "Contract",
        destination_country: terms.destination_country,
        verdict: result.verdict,
        summary: terms.summary,
        extracted_terms: terms,
        red_flags: result.flags,
        questions: result.questions,
        complaint_draft: result.complaint,
        agency_check: result.agency,
        promise,
        flag_count: result.flags.filter((f) => f.severity !== "low").length,
        analysis_seconds: seconds,
      })
      .select("id")
      .single();
    if (error) console.error("save failed", error.code);
  return { id: saved?.id ?? null, result };
  };

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(enc.encode(" "));
      const beat = setInterval(() => controller.enqueue(enc.encode(" ")), 8_000);
      let out: Record<string, unknown>;
      try {
        out = await run();
      } catch (e) {
        console.error("analyze failed", e instanceof Error ? e.message : e);
        out = err("AI_FAILED", "We could not read this document. Try a clearer photo.");
      }
      clearInterval(beat);
      controller.enqueue(enc.encode(JSON.stringify(out)));
      controller.close();
    },
  });
  return new Response(stream, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}
