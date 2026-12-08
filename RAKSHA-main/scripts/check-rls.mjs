// Checks sign-up, sign-in and row level security on `analyses` and `agencies`.
// Creates two throwaway users per run: run against the local stack or a preview deployment, never production.
//   AMPLIFY_BACKEND_URL=... AMPLIFY_BACKEND_PUBLISHABLE_KEY=... CHECK_LOGIN_PASSWORD="$(openssl rand -base64 18)" node scripts/check-rls.mjs
import { createClient, createClientFromEnv } from "@aws-amplifygen3/backend-client-js";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";

const password = process.env.CHECK_LOGIN_PASSWORD;
if (!password) throw new Error("Set CHECK_LOGIN_PASSWORD to a throwaway value");
const emails = [];

async function user(tag) {
  const backend = createClientFromEnv(); // in Node each client is its own session
  const email = `check-${tag}-${Date.now()}@example.com`;
  emails.push(email);
  for (const r of [
    await backend.auth.signUp.email({ email, password, name: tag }),
    await backend.auth.signIn.email({ email, password }),
  ])
    if (r.error) throw new Error(`${tag}: ${r.error.code ?? r.error.message}`);
  const { data } = await backend.auth.getSession();
  return { backend, id: data.session.user.id };
}

const a = await user("a");
const b = await user("b");
const admin = createClient(process.env.AMPLIFY_BACKEND_URL, { awsCredentialsProvider: fromNodeProviderChain() });
const anon = createClientFromEnv();

const row = {
  owner_id: a.id,
  title: "rls check",
  verdict: "risky",
  extracted_terms: {},
  red_flags: [],
  questions: [],
  complaint_draft: {},
  agency_check: {},
};
const ins = await admin.from("analyses").insert(row).select("id").single();
if (ins.error) throw new Error(`service insert failed: ${ins.error.code} ${ins.error.message}`);
const id = ins.data.id;

const results = {};
try {
  results.ownerSeesOwn = (await a.backend.from("analyses").select("id")).data?.length === 1;
  results.otherSeesNone = ((await b.backend.from("analyses").select("id")).data?.length ?? 0) === 0;
  results.anonSeesNone = ((await anon.from("analyses").select("id")).data?.length ?? 0) === 0;
  results.userCannotInsert = !!(await a.backend.from("analyses").insert({ ...row, owner_id: a.id })).error;
  const share = await a.backend.from("analyses").update({ share_token: "tokentokentokentoken12" }).eq("id", id);
  results.ownerCanShare = !share.error;
  const forge = await a.backend.from("analyses").update({ verdict: "safe" }).eq("id", id);
  results.ownerCannotEditVerdict = !!forge.error;
  const steal = await b.backend.from("analyses").update({ share_token: "stolenstolenstolenstol1" }).eq("id", id).select();
  results.otherCannotShare = (steal.data?.length ?? 0) === 0;
  results.anonReadsAgencies = ((await anon.from("agencies").select("name")).data?.length ?? 0) >= 6;
  results.anonCannotWriteAgencies = !!(await anon.from("agencies").insert({ name: "x", licence_no: "x", status: "licensed" })).error;
} finally {
  await admin.from("analyses").delete().eq("id", id);
}
const ok = Object.values(results).every(Boolean);
console.log(results, ok ? "OK" : "FAIL");
console.log("Delete these test users:", emails.join(" "));
process.exitCode = ok ? 0 : 1;
