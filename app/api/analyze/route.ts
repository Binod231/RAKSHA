import { NextResponse } from "next/server";
import { extractTerms, NeedsImages, sniff, type Upload } from "@/lib/bedrock";
import { buildResult } from "@/lib/pipeline";
import { agencyCandidates } from "@/lib/agencylookup";
import { adminClient, currentUser } from "@/lib/server";
import { parsePromise } from "@/lib/promise";

const MAX_BYTES = 5 * 1024 * 1024; // Amplify request bodies are capped at 6 MB
const MAX_PAGES = 4;
const DAILY_LIMIT = Number(process.env.ANALYSES_PER_DAY) || 10; // per user: every call is billed to the account
const TIMEOUT_MS = 50_000; // Amplify functions stop at 60 s

const fail = (code: string, message: string, status: number) =>
  NextResponse.json({ error: { code, message } }, { status });

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return fail("SIGN_IN_REQUIRED", "Please sign in to analyse a contract.", 401);

  const admin = adminClient();
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { count } = await admin
    .from("analyses")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", user.id)
    .gte("created_at", since);
  if ((count ?? 0) >= DAILY_LIMIT) {
    return fail("RATE_LIMIT", `Daily limit of ${DAILY_LIMIT} analyses reached. Try again tomorrow.`, 429);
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

  const started = Date.now();
  let terms;
  try {
    terms = await extractTerms(uploads, AbortSignal.timeout(TIMEOUT_MS));
  } catch (e) {
    if (e instanceof NeedsImages) return fail("NEEDS_IMAGES", "This document is not in English or Malay. Send it as page images.", 422);
    console.error("extract failed", e instanceof Error ? e.message : e);
    return fail("AI_FAILED", "We could not read this document. Try a clearer photo.", 502);
  }
  if (!terms.is_employment_document) {
    return fail("NOT_A_CONTRACT", "This does not look like a job contract or offer letter.", 422);
  }

  const found = await agencyCandidates(terms.agency_name, terms.agency_licence_no);
  const agencies = found.rows;
  const snapshot = agencies[0]?.snapshot_date ?? new Date().toISOString().slice(0, 10);
  const seconds = Math.round((Date.now() - started) / 100) / 10;
  const result = buildResult(terms, agencies, seconds, { snapshot, live: found.live, promise });

  const { data: saved, error } = await admin
    .from("analyses")
    .insert({
      owner_id: user.id,
      title: [terms.job_title, terms.destination_country].filter(Boolean).join(" · ") || "Contract",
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

  return NextResponse.json({ id: saved?.id ?? null, result });
}
