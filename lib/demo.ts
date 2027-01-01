import { buildResult } from "./pipeline";
import type { AnalysisResult, Extraction, Promise_ } from "./types";

/**
 * Demo mode. The three documents are SYNTHETIC: invented people, invented agencies, no real contract.
 * The extraction below is what the model returns for the matching file in /public/samples.
 * The flags, verdict, questions and complaint are produced by the same rules engine as a real analysis. No agency is named: real agencies are never put in a made-up contract.
 */
export type DemoCase = {
  slug: "bad" | "risky" | "good" | "japan" | "korea";
  /** Card colour on the home page. Fixed here so a new sample needs no lookup by name. */
  tone: "bad" | "risky" | "good";
  file: string;
  title: { ne: string; en: string };
  blurb: { ne: string; en: string };
  terms: Extraction;
  /** what the recruiter promised, shown in the demo for the contract that differs from it */
  promise?: Promise_;
};

const clauses = { wage: null, hours: null, housing: null, fees_paid_by_worker: null, deductions: null, passport: null, return_ticket: null, termination: null, duration: null };
const base = {
  document_kind: "contract" as const,
  clauses,
  is_employment_document: true,
  employer_name: "Synthetic Employer Co. (invented)",
  passport_held_by_employer: "no" as const,
  employer_can_terminate_without_notice: "no" as const,
  worker_penalty_for_quitting: "no" as const,
};

export const DEMO_CASES: DemoCase[] = [
  {
    slug: "bad",
    tone: "bad",
    file: "/samples/sample-contract-bad.pdf",
    title: { ne: "नमूना १: मलेसिया कारखाना", en: "Sample 1: Malaysia factory" },
    blurb: {
      ne: "पासपोर्ट राखिने, ठूलो शुल्क, खारेज भएको एजेन्सी।",
      en: "Passport kept, large fees, revoked agency.",
    },
    promise: { job: "Supervisor", wage: { amount: 1800, currency: "MYR" }, hours_per_day: 8, contract_months: 24, fee_npr: 10000 },
    terms: {
      ...base,
      document_language: "English",
      destination_country: "Malaysia",
      agency_licence_no: null,
      agency_name: null,
      job_title: "Factory operator",
      monthly_wage: { amount: 1200, currency: "MYR" },
      hours_per_day: 12,
      days_per_week: 7,
      overtime_paid: "no",
      housing: "unclear",
      food: "unclear",
      contract_months: 36,
      deductions: [{ description: "Agency recovery fee, 6 months", amount: 300, currency: "MYR", category: "service_charge", per: "month", months: 6 }],
      worker_fees: [
        { description: "Service charge", amount: 85000, currency: "NPR", category: "service_charge", per: "once", months: null },
        { description: "Visa processing", amount: 40000, currency: "NPR", category: "visa", per: "once", months: null },
      ],
      passport_held_by_employer: "yes",
      return_ticket_paid_by: "worker",
      employer_can_terminate_without_notice: "yes",
      worker_penalty_for_quitting: "yes",
      summary: {
        ne: "यो ३६ महिनाको कारखाना कामको सम्झौता हो, तलब मासिक १,२०० रिङ्गिट। दैनिक १२ घण्टा, हप्तामा ७ दिन काम। पासपोर्ट कम्पनीले राख्छ र तपाईंले ठूलो शुल्क तिर्नुपर्छ।",
        en: "A 36-month factory contract at MYR 1,200 a month. 12 hours a day, 7 days a week. The company keeps your passport and you must pay large fees.",
      },
      key_terms: [
        { label: { ne: "गन्तव्य", en: "Destination" }, value: { ne: "मलेसिया", en: "Malaysia" } },
        { label: { ne: "मासिक तलब", en: "Monthly wage" }, value: { ne: "१,२०० रिङ्गिट", en: "MYR 1,200" } },
        { label: { ne: "काम गर्ने समय", en: "Working hours" }, value: { ne: "दिनमा १२ घण्टा, हप्तामा ७ दिन", en: "12 hours a day, 7 days a week" } },
        { label: { ne: "पासपोर्ट", en: "Passport" }, value: { ne: "कम्पनीले राख्ने", en: "Kept by the company" }, quote: "The Company shall hold the Employee's passport for safekeeping." },
        { label: { ne: "तपाईंले तिर्ने शुल्क", en: "Fees you pay" }, value: { ne: "सेवा शुल्क रु ८५,००० र भिसा रु ४०,०००", en: "Service charge NPR 85,000 and visa NPR 40,000" } },
        { label: { ne: "तलब कटौती", en: "Salary deductions" }, value: { ne: "६ महिनासम्म महिनामा ३०० रिङ्गिट", en: "MYR 300 a month for 6 months" } },
        { label: { ne: "काम छाड्दा", en: "If you quit" }, value: { ne: "जरिबाना लाग्छ", en: "A penalty applies" } },
        { label: { ne: "फिर्ती टिकट", en: "Return ticket" }, value: { ne: "तपाईंले तिर्ने", en: "You pay" } },
      ],
    },
  },
  {
    slug: "risky",
    tone: "risky",
    file: "/samples/sample-contract-risky.pdf",
    title: { ne: "नमूना २: कतार सुरक्षा गार्ड", en: "Sample 2: Qatar security guard" },
    blurb: { ne: "लामो समय, ओभरटाइम र बसोबास अस्पष्ट।", en: "Long hours, unclear overtime and housing." },
    terms: {
      ...base,
      document_language: "English",
      destination_country: "Qatar",
      agency_licence_no: null,
      agency_name: null,
      job_title: "Security guard",
      monthly_wage: { amount: 1300, currency: "QAR" },
      hours_per_day: 10,
      days_per_week: 6,
      overtime_paid: "unclear",
      housing: "unclear",
      food: "provided",
      contract_months: 24,
      deductions: [],
      worker_fees: [
        { description: "Service charge", amount: 10000, currency: "NPR", category: "service_charge", per: "once", months: null },
        { description: "Medical examination", amount: 6500, currency: "NPR", category: "medical", per: "once", months: null },
      ],
      return_ticket_paid_by: "employer",
      summary: {
        ne: "२४ महिनाको सुरक्षा गार्डको काम, मासिक १,३०० रियाल। दैनिक १० घण्टा, हप्तामा ६ दिन। बस्ने ठाउँ र ओभरटाइमबारे स्पष्ट छैन।",
        en: "A 24-month security guard contract at QAR 1,300 a month. 10 hours a day, 6 days a week. Housing and overtime are not clear.",
      },
      key_terms: [
        { label: { ne: "गन्तव्य", en: "Destination" }, value: { ne: "कतार", en: "Qatar" } },
        { label: { ne: "मासिक तलब", en: "Monthly wage" }, value: { ne: "१,३०० रियाल", en: "QAR 1,300" } },
        { label: { ne: "काम गर्ने समय", en: "Working hours" }, value: { ne: "दिनमा १० घण्टा, हप्तामा ६ दिन", en: "10 hours a day, 6 days a week" } },
        { label: { ne: "बसोबास", en: "Housing" }, value: { ne: "उल्लेख छैन", en: "Not stated" } },
        { label: { ne: "तपाईंले तिर्ने शुल्क", en: "Fees you pay" }, value: { ne: "सेवा शुल्क रु १०,००० र मेडिकल रु ६,५००", en: "Service charge NPR 10,000 and medical NPR 6,500" } },
        { label: { ne: "फिर्ती टिकट", en: "Return ticket" }, value: { ne: "रोजगारदाताले तिर्ने", en: "Paid by the employer" } },
      ],
    },
  },
  {
    slug: "good",
    tone: "good",
    file: "/samples/sample-contract-good.pdf",
    title: { ne: "नमूना ३: यूएई होटल कर्मचारी", en: "Sample 3: UAE hotel staff" },
    blurb: { ne: "स्पष्ट सर्त, कुनै रातो झण्डा छैन।", en: "Clear terms, no red flags found." },
    terms: {
      ...base,
      document_language: "English and Nepali",
      destination_country: "UAE",
      agency_licence_no: null,
      agency_name: null,
      job_title: "Hotel housekeeping staff",
      monthly_wage: { amount: 1100, currency: "AED" },
      hours_per_day: 8,
      days_per_week: 6,
      overtime_paid: "yes",
      housing: "provided",
      food: "provided",
      contract_months: 24,
      deductions: [],
      worker_fees: [{ description: "Service charge", amount: 10000, currency: "NPR", category: "service_charge", per: "once", months: null }],
      return_ticket_paid_by: "employer",
      summary: {
        ne: "२४ महिनाको होटल सेवा कामको सम्झौता, मासिक १,१०० दिरहम। दैनिक ८ घण्टा, हप्तामा ६ दिन। बसोबास, खाना र टिकट कम्पनीले दिन्छ।",
        en: "A 24-month hotel housekeeping contract at AED 1,100 a month. 8 hours a day, 6 days a week. Housing, food and tickets are provided by the employer.",
      },
      key_terms: [
        { label: { ne: "गन्तव्य", en: "Destination" }, value: { ne: "संयुक्त अरब इमिरेट्स", en: "UAE" } },
        { label: { ne: "मासिक तलब", en: "Monthly wage" }, value: { ne: "१,१०० दिरहम", en: "AED 1,100" } },
        { label: { ne: "काम गर्ने समय", en: "Working hours" }, value: { ne: "दिनमा ८ घण्टा, हप्तामा ६ दिन", en: "8 hours a day, 6 days a week" } },
        { label: { ne: "बसोबास र खाना", en: "Housing and food" }, value: { ne: "कम्पनीले दिने", en: "Provided by the company" } },
        { label: { ne: "तपाईंले तिर्ने शुल्क", en: "Fees you pay" }, value: { ne: "सेवा शुल्क रु १०,०००", en: "Service charge NPR 10,000" } },
        { label: { ne: "फिर्ती टिकट", en: "Return ticket" }, value: { ne: "रोजगारदाताले तिर्ने", en: "Paid by the employer" } },
      ],
    },
  },
  {
    slug: "japan",
    tone: "risky",
    file: "/samples/sample-contract-japan.pdf",
    title: { ne: "नमूना ४: जापान खाद्य कारखाना", en: "Sample 4: Japan food factory" },
    blurb: {
      ne: "खाडी बाहिरको देश: निःशुल्क भिसा सूचीमा छैन, बसोबास कटौती र शुल्क।",
      en: "A country outside the Gulf: not on the free-visa list, dormitory deduction and fees.",
    },
    terms: {
      ...base,
      document_language: "English",
      destination_country: "Other",
      destination_name: "Japan",
      agency_licence_no: null,
      agency_name: null,
      job_title: "Food processing line worker",
      monthly_wage: { amount: 180000, currency: "JPY" },
      hours_per_day: 8,
      days_per_week: 5,
      overtime_paid: "unclear",
      housing: "provided",
      food: "unclear",
      contract_months: 36,
      deductions: [{ description: "Dormitory charge", amount: 35000, currency: "JPY", category: "other", per: "month", months: 36 }],
      worker_fees: [
        { description: "Service charge", amount: 40000, currency: "NPR", category: "service_charge", per: "once", months: null },
        { description: "Pre-departure training", amount: 15000, currency: "NPR", category: "training", per: "once", months: null },
      ],
      return_ticket_paid_by: "worker",
      summary: {
        ne: "३६ महिनाको खाद्य कारखानाको सम्झौता, मासिक १,८०,००० येन। दैनिक ८ घण्टा, हप्तामा ५ दिन। बसोबासको लागि महिनाको ३५,००० येन कटौती हुन्छ र टिकट तपाईंले तिर्नुपर्छ।",
        en: "A 36-month food factory contract at JPY 180,000 a month. 8 hours a day, 5 days a week. JPY 35,000 a month is deducted for the dormitory, and you pay your own tickets.",
      },
      key_terms: [
        { label: { ne: "गन्तव्य", en: "Destination" }, value: { ne: "जापान", en: "Japan" } },
        { label: { ne: "मासिक तलब", en: "Monthly wage" }, value: { ne: "१,८०,००० येन", en: "JPY 180,000" } },
        { label: { ne: "काम गर्ने समय", en: "Working hours" }, value: { ne: "दिनमा ८ घण्टा, हप्तामा ५ दिन", en: "8 hours a day, 5 days a week" } },
        { label: { ne: "तलब कटौती", en: "Salary deductions" }, value: { ne: "बसोबासको लागि महिनाको ३५,००० येन", en: "JPY 35,000 a month for the dormitory" } },
        { label: { ne: "तपाईंले तिर्ने शुल्क", en: "Fees you pay" }, value: { ne: "सेवा शुल्क रु ४०,००० र तालिम रु १५,०००", en: "Service charge NPR 40,000 and training NPR 15,000" } },
        { label: { ne: "फिर्ती टिकट", en: "Return ticket" }, value: { ne: "तपाईंले तिर्ने", en: "You pay" } },
      ],
    },
  },
  {
    slug: "korea",
    tone: "risky",
    file: "/samples/sample-contract-korea.pdf",
    title: { ne: "नमूना ५: कोरिया कारखाना (एजेन्टमार्फत)", en: "Sample 5: Korea factory, through an agent" },
    blurb: {
      ne: "कोरियाको काम सामान्यतया सरकारी ईपीएसबाट हुन्छ। एजेन्टलाई ठूलो रकम तिर्नुअघि जाँच्नुहोस्।",
      en: "Korea jobs normally go through the government's EPS. Check before paying an agent a large fee.",
    },
    terms: {
      ...base,
      document_language: "English",
      destination_country: "Other",
      destination_name: "South Korea",
      agency_licence_no: null,
      agency_name: "Private agent (no name given)",
      job_title: "Metal parts factory worker",
      monthly_wage: { amount: 2100000, currency: "KRW" },
      hours_per_day: 8,
      days_per_week: 5,
      overtime_paid: "unclear",
      housing: "provided",
      food: "unclear",
      contract_months: 24,
      deductions: [],
      worker_fees: [{ description: "Agent service charge for securing the job", amount: 150000, currency: "NPR", category: "service_charge", per: "once", months: null }],
      return_ticket_paid_by: "employer",
      summary: {
        ne: "२४ महिनाको कारखानाको सम्झौता, मासिक २१,००,००० वन। दैनिक ८ घण्टा, हप्तामा ५ दिन। एजेन्टलाई रु १,५०,००० तिर्नुपर्छ र ओभरटाइमबारे स्पष्ट छैन।",
        en: "A 24-month factory contract at KRW 2,100,000 a month. 8 hours a day, 5 days a week. You pay an agent NPR 150,000 and overtime is not clear.",
      },
      key_terms: [
        { label: { ne: "गन्तव्य", en: "Destination" }, value: { ne: "दक्षिण कोरिया", en: "South Korea" } },
        { label: { ne: "मासिक तलब", en: "Monthly wage" }, value: { ne: "२१,००,००० वन", en: "KRW 2,100,000" } },
        { label: { ne: "काम गर्ने समय", en: "Working hours" }, value: { ne: "दिनमा ८ घण्टा, हप्तामा ५ दिन", en: "8 hours a day, 5 days a week" } },
        { label: { ne: "तपाईंले तिर्ने शुल्क", en: "Fees you pay" }, value: { ne: "एजेन्टलाई रु १,५०,०००", en: "NPR 150,000 to the agent" } },
        { label: { ne: "बसोबास", en: "Housing" }, value: { ne: "कम्पनीले दिने", en: "Provided by the company" } },
        { label: { ne: "फिर्ती टिकट", en: "Return ticket" }, value: { ne: "रोजगारदाताले तिर्ने", en: "Paid by the employer" } },
      ],
    },
  },
];

export function demoResult(slug: DemoCase["slug"]): AnalysisResult {
  const c = DEMO_CASES.find((d) => d.slug === slug)!;
  return buildResult(c.terms, [], 0, { demo: true, promise: c.promise });
}
