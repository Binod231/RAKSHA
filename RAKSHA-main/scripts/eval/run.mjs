// Evaluation: 12 SYNTHETIC contracts through the real pipeline (running app + Bedrock).
// Agencies for the "active" and "blocked" cases are read from the DoFE register table at run time and are
// used only in generated local files (scripts/eval/out, git-ignored). Nothing here names a real agency.
//
//   AMPLIFY_BACKEND_URL=http://localhost:3001 AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.local \
//   APP_URL=http://localhost:3000 EVAL_PASSWORD="$(openssl rand -base64 18)" node scripts/eval/run.mjs
import { createClientFromEnv } from "@aws-amplifygen3/backend-client-js";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const APP = process.env.APP_URL ?? "http://localhost:3000";
const PASSWORD = process.env.EVAL_PASSWORD;
if (!PASSWORD) throw new Error("Set EVAL_PASSWORD to a throwaway value");
const OUT = path.resolve("scripts/eval/out");
fs.mkdirSync(OUT, { recursive: true });
const CHROME = process.env.CHROME ?? "/usr/bin/google-chrome";

// ---- agencies from the register (not hardcoded) ----
const db = createClientFromEnv();
async function pick(status) {
  const { data } = await db.from("agencies").select("name, licence_no").eq("status", status).like("name", "%PVT. LTD.%").limit(1);
  if (!data?.[0]) throw new Error(`no ${status} agency in the register: apply migrations first`);
  return data[0];
}
const active = await pick("active");
const blocked = await pick("blocked");

// ---- documents ----
import { GOOD, BAD, page } from "./langs.mjs";
const A = { agency: active.name, licence: active.licence_no };
const lang = (id, l, base, expect) => ({ id, lang: l, c: { ...base, ...A }, image: l !== "en" && l !== "ms", ...expect });
// Non-English contracts are sent as page images, as the browser does for a PDF it cannot read directly.
const translated = (id, l, kind) =>
  lang(id, l, kind === "good" ? GOOD : BAD, kind === "good"
    ? { translated: true, verdictIn: ["risky"], noFlags: ["PASSPORT_RETAINED", "FEE_OVER_CAP"] }
    : { translated: true, verdictIn: ["do_not_sign"], flags: ["PASSPORT_RETAINED", "FEE_OVER_CAP"] });
const cases = [
  lang("en-good", "en", GOOD, { verdict: "safe", flags: [] }),
  lang("en-bad", "en", BAD, { verdict: "do_not_sign", flags: ["PASSPORT_RETAINED", "FEE_OVER_CAP", "FEE_VISA_TICKET"] }),
  lang("en-risky", "en", { ...GOOD, hours: 10, overtime: false, housing: false }, { verdict: "risky", flags: ["HOURS", "HOUSING"] }),
  { id: "en-blocked-agency", lang: "en", c: { ...GOOD, agency: blocked.name, licence: blocked.licence_no }, verdict: "do_not_sign", flags: ["AGENCY_STATUS"] },
  lang("ms-good", "ms", GOOD, { verdict: "safe", flags: [] }),
  lang("ms-bad", "ms", BAD, { verdict: "do_not_sign", flags: ["PASSPORT_RETAINED"] }),
  ...["ar", "ne", "ko", "he"].flatMap((l) => [translated(`${l}-good`, l, "good"), translated(`${l}-bad`, l, "bad")]),
  { id: "en-promise", lang: "en", c: { ...GOOD, ...A }, promise: { wage: { amount: 2200, currency: "MYR" }, fee_npr: 0 }, verdict: "do_not_sign", flags: ["PROMISE_WAGE", "PROMISE_FEE"] },
  { id: "photo-bad", lang: "en", photo: true, c: { ...BAD, ...A }, verdict: "do_not_sign", flags: ["PASSPORT_RETAINED"] },
  { id: "work-permit", lang: "en", permit: true, image: true, error: "IS_PERMIT" },
  { id: "not-a-contract", lang: "en", recipe: true, error: "NOT_A_CONTRACT" },
];

const chrome = (args) => execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--no-pdf-header-footer", ...args], { stdio: "ignore" });
for (const k of cases) {
  const html = path.join(OUT, `${k.id}.html`);
  fs.writeFileSync(html, k.permit
    ? `<html><head><meta charset="utf-8"><style>body{font-family:"Noto Sans","Noto Sans Devanagari",sans-serif;font-size:16px;margin:30px;width:760px;border:3px double #036;padding:20px}h2{text-align:center;margin:4px}.b{border:2px solid #b00;color:#b00;text-align:center;font-weight:bold;margin:8px 0;padding:3px}td{padding:4px 10px;border-bottom:1px solid #ccc}</style></head><body><div class="b">SYNTHETIC TEST IMAGE. Invented person. Not a real permit.</div><h2>Government of Nepal · नेपाल सरकार</h2><h2>Department of Foreign Employment · वैदेशिक रोजगार विभाग</h2><h2>LABOUR PERMISSION · श्रम स्वीकृति</h2><table><tr><td>Name</td><td>RAM BAHADUR TEST</td></tr><tr><td>Passport No.</td><td>PA0000000</td></tr><tr><td>Destination</td><td>Malaysia</td></tr><tr><td>Permission No.</td><td>00-000-000000</td></tr><tr><td>Valid until</td><td>2027-02-20</td></tr></table></body></html>`
    : k.recipe
    ? `<html><body style="font-family:sans-serif;margin:40px"><h1>Dal Bhat recipe</h1><p>Rinse 1 cup lentils, boil with turmeric and salt for 20 minutes. Serve with rice.</p></body></html>`
    : page(k.lang, k.c));
  const asImage = k.photo || k.image;
  k.file = path.join(OUT, asImage ? `${k.id}.png` : `${k.id}.pdf`);
  if (asImage) chrome([`--screenshot=${k.file}`, "--hide-scrollbars", "--force-device-scale-factor=1.5", "--window-size=900,820", `file://${html}`]);
  else chrome([`--print-to-pdf=${k.file}`, `file://${html}`]);
}

// ---- sign in as a throwaway user and call the real API ----
const email = `eval-${Date.now()}@example.com`;
const b = createClientFromEnv();
await b.auth.signUp.email({ email, password: PASSWORD, name: "eval" });
const bu = new URL(process.env.AMPLIFY_BACKEND_URL);
const r = await fetch(`${bu.origin}/auth/sign-in/email`, {
  method: "POST",
  headers: { apikey: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY, "content-type": "application/json", origin: bu.origin },
  body: JSON.stringify({ email, password: PASSWORD }),
});
const cookie = r.headers.getSetCookie().map((c) => c.split(";")[0]).find((c) => /session_token=./.test(c));
if (!cookie) throw new Error("could not sign in");

let pass = 0;
const rows = [];
for (const k of cases) {
  const form = new FormData();
  const type = k.photo || k.image ? "image/png" : "application/pdf";
  form.set("file", new Blob([fs.readFileSync(k.file)], { type }), path.basename(k.file));
  if (k.promise) form.set("promise", JSON.stringify(k.promise));
  const t0 = Date.now();
  const res = await fetch(`${APP}/api/analyze`, { method: "POST", body: form, headers: { cookie } });
  const j = await res.json();
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  let ok, detail;
  if (k.error) {
    ok = j.error?.code === k.error;
    detail = j.error?.code ?? `HTTP ${res.status}`;
  } else {
    const got = j.result?.flags?.map((f) => f.id) ?? [];
    const verdict = j.result?.verdict;
    if (k.translated) {
      const missing = (k.flags ?? []).filter((f) => !got.includes(f));
      const falseAlarm = (k.noFlags ?? []).filter((f) => got.includes(f));
      ok = !!j.result && k.verdictIn.includes(verdict) && got.includes("TRANSLATED") && !missing.length && !falseAlarm.length;
      detail = `${verdict ?? j.error?.code} [${got.join(",")}]${missing.length ? ` missing ${missing.join(",")}` : ""}${falseAlarm.length ? ` false alarm ${falseAlarm.join(",")}` : ""} readers=${j.result?.terms?.reading?.readers?.length ?? 0} disagree=[${(j.result?.terms?.reading?.disagreements ?? []).join(",")}]`;
    } else {
      const missing = (k.flags ?? []).filter((f) => !got.includes(f));
      ok = verdict === k.verdict && missing.length === 0;
      detail = `${verdict ?? j.error?.code} [${got.join(",")}]${missing.length ? ` missing ${missing.join(",")}` : ""}`;
    }
  }
  if (ok) pass++;
  rows.push({ id: k.id, lang: k.lang, expected: k.error ?? k.verdict ?? k.verdictIn?.join("|"), ok, secs, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${k.id.padEnd(18)} expected ${String(k.error ?? k.verdict ?? k.verdictIn?.join("|")).padEnd(12)} got ${detail}  (${secs}s)`);
}
console.log(`\n${pass}/${cases.length} passed`);
fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify({ date: new Date().toISOString(), pass, total: cases.length, rows }, null, 1));
console.log(`Delete the test user and its rows: ${email}`);
process.exitCode = pass === cases.length ? 0 : 1;
