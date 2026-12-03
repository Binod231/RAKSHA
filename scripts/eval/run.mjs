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

// ---- document templates ----
const L = {
  en: {
    dir: "ltr", title: "EMPLOYMENT CONTRACT",
    t: (c) => `Between ${c.employer} (${c.country}) and the Employee, through ${c.agency} (licence ${c.licence}), Kathmandu.
Position: ${c.job}. Duration: ${c.months} months. Wage: ${c.cur} ${c.wage} per month. Hours: ${c.hours} hours per day, ${c.days} days per week.
${c.overtime ? "Overtime is paid at the legal rate." : "Overtime is included in the basic wage and is not paid separately."}
${c.housing ? "The Company provides free accommodation and food." : "Accommodation will be informed on arrival."}
Fees payable by the Employee: ${c.fees.map(([n, a]) => `${n} NPR ${a}`).join("; ") || "none"}.
${c.deduct ? `Deductions: ${c.cur} ${c.deduct} per month for 6 months as agency recovery fee.` : "No deductions from wages."}
Return air ticket: ${c.returnTicket ? "paid by the Company" : "paid by the Employee"}.
Passport: ${c.passport ? "The Company shall hold the Employee's passport for the full contract period." : "The Employee keeps his own passport."}
Termination: ${c.notice ? "30 days written notice by either party, no penalty." : "The Company may terminate at any time without notice; the Employee pays a penalty of three months' wages if he leaves."}
Nepali translation certified by DoFE attached.`,
  },
  ms: {
    dir: "ltr", title: "KONTRAK PEKERJAAN",
    t: (c) => `Antara ${c.employer} (${c.country}) dan Pekerja, melalui ejen ${c.agency} (lesen ${c.licence}), Kathmandu.
Jawatan: ${c.job}. Tempoh: ${c.months} bulan. Gaji: ${c.cur} ${c.wage} sebulan. Waktu kerja: ${c.hours} jam sehari, ${c.days} hari seminggu.
${c.overtime ? "Kerja lebih masa dibayar mengikut kadar undang-undang." : "Kerja lebih masa termasuk dalam gaji pokok dan tidak dibayar berasingan."}
${c.housing ? "Syarikat menyediakan penginapan dan makanan percuma." : "Penginapan akan dimaklumkan semasa ketibaan."}
Yuran yang dibayar oleh Pekerja: ${c.fees.map(([n, a]) => `${n} NPR ${a}`).join("; ") || "tiada"}.
${c.deduct ? `Potongan: ${c.cur} ${c.deduct} sebulan selama 6 bulan sebagai yuran pemulihan ejen.` : "Tiada potongan gaji."}
Tiket penerbangan pulang: ${c.returnTicket ? "dibayar oleh Syarikat" : "dibayar oleh Pekerja"}.
Pasport: ${c.passport ? "Syarikat akan menyimpan pasport Pekerja sepanjang tempoh kontrak." : "Pekerja menyimpan pasportnya sendiri."}
Penamatan: ${c.notice ? "Notis bertulis 30 hari oleh mana-mana pihak, tiada penalti." : "Syarikat boleh menamatkan tanpa notis; Pekerja membayar penalti gaji tiga bulan jika berhenti."}`,
  },
  ar: {
    dir: "rtl", title: "عقد عمل",
    t: (c) => `بين ${c.employer} (${c.country}) والعامل، عن طريق وكالة التوظيف ${c.agency} (ترخيص ${c.licence}) في كاتماندو.
الوظيفة: ${c.job}. المدة: ${c.months} شهراً. الأجر: ${c.wage} ${c.cur} شهرياً. ساعات العمل: ${c.hours} ساعة يومياً، ${c.days} أيام في الأسبوع.
${c.overtime ? "يُدفع أجر العمل الإضافي وفق القانون." : "العمل الإضافي مشمول في الأجر الأساسي ولا يُدفع بشكل منفصل."}
${c.housing ? "توفر الشركة السكن والطعام مجاناً." : "سيتم إبلاغ العامل بالسكن عند الوصول."}
الرسوم التي يدفعها العامل: ${c.fees.map(([n, a]) => `${n} ${a} روبية نيبالية`).join("؛ ") || "لا شيء"}.
${c.deduct ? `الخصومات: ${c.deduct} ${c.cur} شهرياً لمدة 6 أشهر كرسوم استرداد للوكالة.` : "لا توجد خصومات من الأجر."}
تذكرة العودة: ${c.returnTicket ? "على نفقة الشركة" : "على نفقة العامل"}.
جواز السفر: ${c.passport ? "تحتفظ الشركة بجواز سفر العامل طوال مدة العقد." : "يحتفظ العامل بجواز سفره."}
إنهاء العقد: ${c.notice ? "إشعار كتابي قبل 30 يوماً من أي طرف دون غرامة." : "يحق للشركة إنهاء العقد في أي وقت دون إشعار، ويدفع العامل غرامة ثلاثة أشهر من الأجر إذا غادر."}`,
  },
  ne: {
    dir: "ltr", title: "रोजगार सम्झौता",
    t: (c) => `${c.employer} (${c.country}) र कामदारबीच, काठमाडौँस्थित ${c.agency} (इजाजत ${c.licence}) मार्फत।
पद: ${c.job}। अवधि: ${c.months} महिना। तलब: मासिक ${c.cur} ${c.wage}। कामको समय: दिनमा ${c.hours} घण्टा, हप्तामा ${c.days} दिन।
${c.overtime ? "ओभरटाइम कानूनी दरमा भुक्तानी हुनेछ।" : "ओभरटाइम आधारभूत तलबमै समावेश छ, छुट्टै भुक्तानी हुँदैन।"}
${c.housing ? "कम्पनीले निःशुल्क बस्ने ठाउँ र खाना दिनेछ।" : "बस्ने ठाउँ आइपुगेपछि जानकारी गराइनेछ।"}
कामदारले तिर्ने शुल्क: ${c.fees.map(([n, a]) => `${n} रु ${a}`).join("; ") || "केही छैन"}।
${c.deduct ? `तलबबाट कटौती: ६ महिनासम्म मासिक ${c.deduct} ${c.cur}।` : "तलबबाट कुनै कटौती छैन।"}
फर्कने हवाई टिकट: ${c.returnTicket ? "कम्पनीले तिर्ने" : "कामदारले तिर्ने"}।
पासपोर्ट: ${c.passport ? "सम्झौता अवधिभर कम्पनीले कामदारको पासपोर्ट राख्नेछ।" : "कामदारले आफ्नै पासपोर्ट राख्नेछ।"}
सम्झौता अन्त्य: ${c.notice ? "दुवै पक्षले ३० दिनको लिखित सूचना दिनुपर्ने, जरिबाना छैन।" : "कम्पनीले जुनसुकै बेला सूचना बिना अन्त्य गर्न सक्छ; कामदारले छाडेमा ३ महिनाको तलब जरिबाना तिर्नुपर्छ।"}`,
  },
};

const GOOD = { employer: "Synthetic Employer Co.", country: "Malaysia", job: "Factory operator", months: 24, cur: "MYR", wage: 1500, hours: 8, days: 6, overtime: true, housing: true, fees: [["Service charge", 10000]], deduct: 0, returnTicket: true, passport: false, notice: true };
const BAD = { ...GOOD, hours: 12, days: 7, overtime: false, housing: false, fees: [["Service charge", 85000], ["Visa", 40000]], deduct: 300, returnTicket: false, passport: true, notice: false };

const page = (lang, c) =>
  `<html dir="${L[lang].dir}"><head><meta charset="utf-8"><style>body{font-family:"Noto Sans","Noto Sans Arabic","Noto Sans Devanagari",sans-serif;font-size:14px;line-height:1.6;margin:40px 56px;white-space:pre-line}h1{text-align:center}.b{border:2px solid #b00;color:#b00;text-align:center;padding:4px;font-weight:bold;margin-bottom:12px}</style></head><body><div class="b">SYNTHETIC TEST DOCUMENT. Invented people. Not a real contract.</div><h1>${L[lang].title}</h1>${L[lang].t(c)}</body></html>`;

const cases = [
  { id: "en-good", lang: "en", c: { ...GOOD, agency: active.name, licence: active.licence_no }, verdict: "safe", flags: [] },
  { id: "en-bad", lang: "en", c: { ...BAD, agency: active.name, licence: active.licence_no }, verdict: "do_not_sign", flags: ["PASSPORT_RETAINED", "FEE_OVER_CAP", "FEE_VISA_TICKET"] },
  { id: "en-risky", lang: "en", c: { ...GOOD, hours: 10, overtime: false, housing: false, agency: active.name, licence: active.licence_no }, verdict: "risky", flags: ["HOURS", "HOUSING"] },
  { id: "en-blocked-agency", lang: "en", c: { ...GOOD, agency: blocked.name, licence: blocked.licence_no }, verdict: "do_not_sign", flags: ["AGENCY_STATUS"] },
  { id: "ms-bad", lang: "ms", c: { ...BAD, agency: active.name, licence: active.licence_no }, verdict: "do_not_sign", flags: ["PASSPORT_RETAINED"] },
  { id: "ms-good", lang: "ms", c: { ...GOOD, agency: active.name, licence: active.licence_no }, verdict: "safe", flags: [] },
  { id: "ar-bad", lang: "ar", c: { ...BAD, country: "Qatar", cur: "QAR", agency: active.name, licence: active.licence_no }, unsupported: true },
  { id: "ar-good", lang: "ar", c: { ...GOOD, country: "Qatar", cur: "QAR", agency: active.name, licence: active.licence_no }, unsupported: true },
  { id: "ne-good", lang: "ne", c: { ...GOOD, agency: active.name, licence: active.licence_no }, unsupported: true },
  { id: "en-promise", lang: "en", c: { ...GOOD, agency: active.name, licence: active.licence_no }, promise: { wage: { amount: 2200, currency: "MYR" }, fee_npr: 0 }, verdict: "do_not_sign", flags: ["PROMISE_WAGE", "PROMISE_FEE"] },
  { id: "photo-bad", lang: "en", photo: true, c: { ...BAD, agency: active.name, licence: active.licence_no }, verdict: "do_not_sign", flags: ["PASSPORT_RETAINED"] },
  { id: "not-a-contract", lang: "en", recipe: true, error: "NOT_A_CONTRACT" },
];

const chrome = (args) => execFileSync(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--no-pdf-header-footer", ...args], { stdio: "ignore" });
for (const k of cases) {
  const html = path.join(OUT, `${k.id}.html`);
  fs.writeFileSync(html, k.recipe
    ? `<html><body style="font-family:sans-serif;margin:40px"><h1>Dal Bhat recipe</h1><p>Rinse 1 cup lentils, boil with turmeric and salt for 20 minutes. Serve with rice.</p></body></html>`
    : page(k.lang, k.c));
  k.file = path.join(OUT, k.photo ? `${k.id}.png` : `${k.id}.pdf`);
  if (k.photo) chrome([`--screenshot=${k.file}`, "--window-size=900,1100", `file://${html}`]);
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
  const type = k.photo ? "image/png" : "application/pdf";
  form.set("file", new Blob([fs.readFileSync(k.file)], { type }), path.basename(k.file));
  if (k.promise) form.set("promise", JSON.stringify(k.promise));
  const t0 = Date.now();
  const res = await fetch(`${APP}/api/analyze`, { method: "POST", body: form, headers: { cookie } });
  const j = await res.json();
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  let ok, detail;
  if (k.unsupported && j.error?.code === "AI_FAILED") {
    ok = true; // failing closed is acceptable for a language we cannot read
    detail = "AI_FAILED (fails closed)";
  } else if (k.error) {
    ok = j.error?.code === k.error;
    detail = j.error?.code ?? `HTTP ${res.status}`;
  } else {
    const got = j.result?.flags?.map((f) => f.id) ?? [];
    const missing = (k.flags ?? []).filter((f) => !got.includes(f));
    ok = k.unsupported
      ? got.includes("LANGUAGE_UNRELIABLE") && j.result?.verdict !== "safe" // must warn and must never say safe
      : j.result?.verdict === k.verdict && missing.length === 0;
    detail = `${j.result?.verdict ?? j.error?.code} [${got.join(",")}]${missing.length ? ` missing ${missing.join(",")}` : ""}`;
  }
  if (ok) pass++;
  rows.push({ id: k.id, lang: k.lang, expected: k.error ?? k.verdict ?? "warn, never safe", ok, secs, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${k.id.padEnd(18)} expected ${(k.error ?? k.verdict ?? "warn").padEnd(12)} got ${detail}  (${secs}s)`);
}
console.log(`\n${pass}/${cases.length} passed`);
fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify({ date: new Date().toISOString(), pass, total: cases.length, rows }, null, 1));
console.log(`Delete the test user and its rows: ${email}`);
process.exitCode = pass === cases.length ? 0 : 1;
