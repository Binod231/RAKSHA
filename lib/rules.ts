import { isNpr } from "./currency";
import { digits } from "./format";
import { SERVICE_CHARGE_CAP_NPR, SOURCES } from "./sources";
import { FREE_VISA_COUNTRIES } from "./countries";
import { destinationLabel } from "./destinations";
import type { AgencyCheck, Bi, Extraction, Flag, Promise_, Verdict } from "./types";

const D = (n: number | string) => digits(n, "ne");

const inFreeVisaCountry = (t: Extraction) => (FREE_VISA_COUNTRIES as readonly string[]).includes(t.destination_country);

const nameWords = (s: string) => s.toLowerCase().replace(/[^a-z0-9\u0900-\u097f\s]/g, " ").split(/\s+/).filter((w) => w.length > 2);

const money = (m: { amount?: number | null; currency?: string | null }) =>
  m.amount != null ? `${m.currency ?? ""} ${m.amount}`.trim() : "amount not stated";

type Rule = (t: Extraction, agency: AgencyCheck, promise: Promise_ | null) => Flag[];

const FREE_VISA_WHY: Bi = {
  ne: "जुलाई २०१५ देखि लागू निःशुल्क भिसा, निःशुल्क टिकट नीति अनुसार मलेसिया, कतार, साउदी अरब, यूएई, कुवेत, बहराइन र ओमानका लागि भिसा र हवाई टिकटको खर्च रोजगारदाताले बेहोर्नुपर्छ। एजेन्सीले लिन पाउने सेवा शुल्क बढीमा रु १०,००० हो।",
  en: "Under Nepal's free-visa free-ticket policy (from July 2015) the employer pays for the visa and air ticket for Malaysia, Qatar, Saudi Arabia, UAE, Kuwait, Bahrain and Oman. The agency's service charge is capped at NPR 10,000.",
};

/**
 * South Korea and Japan have their own official routes. Each flag is worded as a check to make, taken
 * from the page it cites: it never says a contract is illegal, and no fee limit is claimed for either country.
 */
function routeFlags(t: Extraction): Flag[] {
  const id = destinationLabel(t.destination_country, t.destination_name).id;
  const pays = t.worker_fees.some((f) => (f.amount ?? 0) > 0);
  if (id === "south-korea" && (t.agency_name || pays))
    return [
      {
        id: "KOREA_EPS",
        // Medium only when the worker is asked to pay: that is the moment to check before handing money over.
        severity: pays ? "medium" : "low",
        title: { ne: "कोरियाको काम सामान्यतया सरकारी ईपीएस प्रणालीबाट हुन्छ", en: "Jobs in South Korea are normally arranged through the government's EPS system" },
        why: {
          ne: "दक्षिण कोरियाका लागि कामदार सामान्यतया नेपाल र कोरिया सरकारबीचको ईपीएस प्रणालीबाट छनोट हुन्छन्, जुन वैदेशिक रोजगार विभागको ईपीएस कोरिया शाखाले चलाउँछ। एजेन्टलाई पैसा तिर्नुअघि यो जागिर र शुल्क साँचो हो कि होइन, ईपीएस नेपालसँग यकिन गर्नुहोस्।",
          en: "Workers for South Korea are normally selected through the EPS government-to-government system run by DoFE's EPS Korea Section. Before paying an agent, confirm with EPS Nepal that the job and the fee are real.",
        },
        action: { ne: "epsnepal.gov.np मा जाँच्नुहोस् वा विभागलाई सोध्नुहोस्।", en: "Check on epsnepal.gov.np or ask DoFE." },
        question: { ne: "यो जागिर ईपीएस प्रणालीबाट हो कि होइन?", en: "Is this job part of the EPS system?" },
        source: SOURCES.epsKorea,
      },
    ];
  if (id === "japan")
    return [
      {
        id: "JAPAN_SSW",
        severity: "low",
        title: { ne: "जापानको काममा एजेन्सी र माग पत्र यकिन गर्नुहोस्", en: "For Japan, confirm the agency and the demand letter" },
        why: {
          ne: "नेपाल र जापानले विशेष दक्ष कामदारबारे सहकार्य सम्झौता गरेका छन्, जसको उद्देश्य खराब मध्यस्थकर्ता हटाउनु हो। एजेन्सी र माग पत्र स्वीकृत छ कि छैन, विभागसँग यकिन गर्नुहोस्।",
          en: "Nepal and Japan signed a cooperation memorandum on specified skilled workers, aimed at removing bad intermediaries. Confirm with DoFE that the agency and the demand letter are approved.",
        },
        action: { ne: "वैदेशिक रोजगार विभागसँग सोध्नुहोस्।", en: "Ask DoFE." },
        question: { ne: "यो एजेन्सी र माग पत्र स्वीकृत छन् कि छैनन्?", en: "Are this agency and demand letter approved?" },
        source: SOURCES.japanSsw,
      },
    ];
  return [];
}
const rules: Rule[] = [
  // 1. Worker pays visa or air ticket (fee or salary deduction)
  (t) => {
    const hits = [...t.worker_fees, ...t.deductions].filter((f) => f.category === "visa" || f.category === "air_ticket");
    if (!hits.length) return [];
    const covered = inFreeVisaCountry(t);
    return [
      {
        id: "FEE_VISA_TICKET",
        severity: covered ? "high" : "medium",
        title: {
          ne: "भिसा वा हवाई टिकटको खर्च तपाईंसँग लिइँदैछ",
          en: "You are being charged for the visa or air ticket",
        },
        why: covered
          ? FREE_VISA_WHY
          : {
              ne: "यो देश निःशुल्क भिसा, निःशुल्क टिकट नीतिका सात देशमा पर्दैन, तर भिसा र टिकटको खर्च कसले तिर्ने भन्ने कुरा सम्झौतामा स्पष्ट हुनुपर्छ। विभागसँग यकिन गर्नुहोस्।",
              en: "This country is not one of the seven in the free-visa free-ticket policy, but who pays for the visa and ticket must still be clear. Confirm with DoFE.",
            },
        action: {
          ne: "पैसा नतिर्नुहोस्। एजेन्सीसँग लिखित कारण र रसिद माग्नुहोस्, र वैदेशिक रोजगार विभागमा सोध्नुहोस्।",
          en: "Do not pay. Ask the agency for the written reason and a receipt, and check with DoFE.",
        },
        question: {
          ne: "भिसा र हवाई टिकटको खर्च कसले तिर्छ? यो लिखित रूपमा देखाउनुहोस्।",
          en: "Who pays for the visa and the air ticket? Please show this in writing.",
        },
        evidence: hits.map((h) => `${h.description} (${money(h)})`).join("; "),
        source: SOURCES.freeVisa,
      },
    ];
  },

  // 2. Service charge above the cap, or fees with no legal basis shown
  (t) => {
    const out: Flag[] = [];
    const service = t.worker_fees.filter((f) => f.category === "service_charge");
    const overCap = service.filter((f) => isNpr(f.currency) && (f.amount ?? 0) > SERVICE_CHARGE_CAP_NPR);
    const foreign = service.filter((f) => f.amount != null && !isNpr(f.currency));
    if (overCap.length && inFreeVisaCountry(t)) {
      out.push({
        id: "FEE_OVER_CAP",
        severity: "high",
        title: {
          ne: `सेवा शुल्क रु ${D(SERVICE_CHARGE_CAP_NPR.toLocaleString("en-US"))} को सीमाभन्दा बढी छ`,
          en: `Service charge is above the NPR ${SERVICE_CHARGE_CAP_NPR.toLocaleString("en-US")} cap`,
        },
        why: {
          ne: `${FREE_VISA_WHY.ne} बढी शुल्क लिने एजेन्सीले रकम फिर्ता गर्नुपर्छ र जरिबाना तिर्नुपर्छ (वैदेशिक रोजगार ऐन २०६४, दफा ५३)।`,
          en: `${FREE_VISA_WHY.en} A licensee that collects more must refund the excess and can be fined (Foreign Employment Act 2007, section 53).`,
        },
        action: {
          ne: "बढी रकम नतिर्नुहोस्। तिरिसकेको भए रसिद राखेर विभागमा उजुरी दिनुहोस्।",
          en: "Do not pay the excess. If you already paid, keep the receipt and file a complaint with DoFE.",
        },
        question: {
          ne: "रु १०,००० भन्दा बढी किन माग्दै हुनुहुन्छ? कानूनी आधार देखाउनुहोस्।",
          en: "Why do you ask for more than NPR 10,000? Please show the legal basis.",
        },
        evidence: overCap.map((f) => `${f.description} (${money(f)})`).join("; "),
        source: SOURCES.freeVisa,
      });
    } else if (foreign.length && inFreeVisaCountry(t)) {
      out.push({
        id: "FEE_FOREIGN_CURRENCY",
        severity: "medium",
        title: { ne: "सेवा शुल्क अर्को मुद्रामा लेखिएको छ", en: "Service charge is written in another currency" },
        why: {
          ne: "सेवा शुल्कको सीमा नेपाली रुपैयाँ १०,००० हो। अर्को मुद्रामा लेखिएको रकम यसभन्दा बढी हुन सक्छ। आजको दरले जाँच गर्नुहोस्।",
          en: "The service charge cap is NPR 10,000. An amount in another currency may be above it. Convert it at today's rate and check.",
        },
        action: { ne: "रकम नेपाली रुपैयाँमा लेखाउनुहोस्।", en: "Ask for the amount in Nepali rupees." },
        question: {
          ne: "यो रकम नेपाली रुपैयाँमा कति हुन्छ?",
          en: "How much is this amount in Nepali rupees?",
        },
        evidence: foreign.map((f) => `${f.description} (${money(f)})`).join("; "),
        source: SOURCES.freeVisa,
      });
    }
    const other = t.worker_fees.filter((f) => ["deposit", "training", "other"].includes(f.category));
    if (other.length) {
      out.push({
        id: "FEE_OTHER",
        severity: "medium",
        title: { ne: "अन्य शुल्क वा धरौटी माग गरिएको छ", en: "Other fees or a deposit are demanded" },
        why: {
          ne: "एजेन्सीले करारमा तोकिएको रकम मात्र लिन सक्छ र हरेक भुक्तानीको रसिद दिनुपर्छ (वैदेशिक रोजगार ऐन २०६४, दफा २४)। सरकारले तोकेको सीमाभन्दा बढी लिनु अपराध हो।",
          en: "An agency may collect only the amount stated in the contract and must give a receipt for every payment (Foreign Employment Act 2007, section 24). Collecting above the government limit is an offence.",
        },
        action: { ne: "लिखित विवरण र रसिद नपाई तिर्नुहुन्न।", en: "Do not pay without a written breakdown and a receipt." },
        question: {
          ne: "यो शुल्क के का लागि हो? रसिद पाइन्छ?",
          en: "What is this fee for? Will I get a receipt?",
        },
        evidence: other.map((f) => `${f.description} (${money(f)})`).join("; "),
        source: SOURCES.act,
      });
    }
    return out;
  },

  // 3. Passport held by employer
  (t) =>
    t.passport_held_by_employer === "yes"
      ? [
          {
            id: "PASSPORT_RETAINED",
            severity: "high",
            title: { ne: "पासपोर्ट रोजगारदाताले राख्ने भनिएको छ", en: "The employer keeps your passport" },
            why: {
              ne: "श्रमिकको परिचय कागजात, खासगरी पासपोर्ट, रोजगारदाताले राख्नु जबरजस्ती श्रमको संकेतक हो (ILO)। पासपोर्ट नभए तपाईं काम छोड्न वा घर फर्कन सक्नुहुन्न।",
              en: "Keeping a worker's identity documents, especially the passport, is a recognised indicator of forced labour (ILO). Without your passport you cannot leave the job or return home.",
            },
            action: {
              ne: "यो सर्त स्वीकार नगर्नुहोस्। पासपोर्ट सधैं आफैंसँग राख्ने कुरा लेखाउनुहोस्।",
              en: "Do not accept this clause. Get it written that you keep your own passport at all times.",
            },
            question: {
              ne: "मेरो पासपोर्ट मैले आफैं राख्न पाउँछु? कागजमा लेखिदिनुहोस्।",
              en: "Can I keep my own passport? Please write this into the contract.",
            },
            evidence: t.key_terms.find((k) => /passport|पासपोर्ट/i.test(`${k.label.en} ${k.label.ne}`))?.quote ?? undefined,
            source: SOURCES.forcedLabour,
          },
        ]
      : [],

  // 4. Wage not clearly stated
  (t) =>
    t.monthly_wage.amount == null
      ? [
          {
            id: "WAGE_UNCLEAR",
            severity: "high",
            title: { ne: "तलब स्पष्ट लेखिएको छैन", en: "The wage is not clearly written" },
            why: {
              ne: "सम्झौतामा मासिक तलब, मुद्रा र भुक्तानी कसरी हुन्छ भन्ने स्पष्ट हुनुपर्छ। रोजगारदाता र श्रमिकबीच सर्तहरू श्रमिकले बुझ्ने गरी सम्झौता हुनुपर्छ (दफा २५)।",
              en: "The contract must state the monthly wage, the currency and how it is paid. The terms must be made clear to the worker before signing (Foreign Employment Act 2007, section 25).",
            },
            action: { ne: "तलब नलेखिएसम्म हस्ताक्षर नगर्नुहोस्।", en: "Do not sign until the wage is written." },
            question: {
              ne: "मासिक तलब कति हो, कुन मुद्रामा, र कहिले पाइन्छ?",
              en: "What is the monthly wage, in which currency, and when is it paid?",
            },
            source: SOURCES.act,
          },
        ]
      : [],

  // 5. Deductions from salary (visa/ticket deductions are handled in rule 1)
  (t) => {
    const d = t.deductions.filter((x) => x.category !== "visa" && x.category !== "air_ticket");
    if (!d.length) return [];
    const recruitment = d.some((x) => x.category === "service_charge");
    return [
      {
        id: "SALARY_DEDUCTIONS",
        severity: recruitment ? "high" : "medium",
        title: recruitment
          ? { ne: "भर्ना शुल्क तलबबाट कटौती गरिने भनिएको छ", en: "Recruitment costs are deducted from your salary" }
          : { ne: "तलबबाट कटौती हुने सर्त छ", en: "There are deductions from your salary" },
        why: recruitment
          ? {
              ne: "रोजगारदाताले बेहोर्नुपर्ने भर्ना खर्च तलबबाट असुल्नु निःशुल्क भिसा, निःशुल्क टिकट नीतिको उल्लङ्घन हो र ऋणको जालो बन्न सक्छ।",
              en: "Recovering recruitment costs from wages goes against the free-visa free-ticket policy and can trap a worker in debt.",
            }
          : {
              ne: "कटौतीको कारण र रकम स्पष्ट छैन भने तपाईंको हातमा आउने तलब कम हुन सक्छ।",
              en: "If the reason and amount of a deduction are unclear, the pay you actually receive can be much lower.",
            },
        action: { ne: "हरेक कटौतीको रकम र कारण लिखित माग्नुहोस्।", en: "Ask for every deduction, its amount and its reason in writing." },
        question: {
          ne: "तलबबाट के–के कटौती हुन्छ र कति? हातमा आउने तलब कति हुन्छ?",
          en: "What is deducted from my salary and how much? What is my take-home pay?",
        },
        evidence: d.map((x) => `${x.description} (${money(x)})`).join("; "),
        source: recruitment ? SOURCES.freeVisa : SOURCES.act,
      },
    ];
  },

  // 6. Long hours / no rest day
  (t) => {
    const out: Flag[] = [];
    const longDay = (t.hours_per_day ?? 0) > 8;
    const noRest = (t.days_per_week ?? 0) >= 7;
    if (longDay || noRest) {
      out.push({
        id: "HOURS",
        severity: "medium",
        title: {
          ne: noRest ? "हप्तामा विश्रामको दिन छैन" : "दैनिक कामको समय ८ घण्टाभन्दा बढी छ",
          en: noRest ? "No weekly rest day" : "Working day is longer than 8 hours",
        },
        why: {
          ne: "अन्तर्राष्ट्रिय श्रम मापदण्डले दैनिक ८ घण्टा र साप्ताहिक ४८ घण्टा सीमा राखेको छ। अत्यधिक ओभरटाइम पनि जबरजस्ती श्रमको संकेतक हो। गन्तव्य देशको स्थानीय कानून फरक हुन सक्छ।",
          en: "International labour standards set 8 hours a day and 48 a week. Excessive overtime is also an ILO forced-labour indicator. The destination country's own law may differ.",
        },
        action: { ne: "काम र आरामको समय लिखित माग्नुहोस्।", en: "Ask for working hours and rest days in writing." },
        question: {
          ne: "दिनमा कति घण्टा काम हुन्छ र हप्तामा कुन दिन बिदा पाइन्छ?",
          en: "How many hours do I work per day, and which day is my weekly rest?",
        },
        evidence: `${t.hours_per_day ?? "?"} h/day, ${t.days_per_week ?? "?"} days/week`,
        source: SOURCES.hours,
      });
    }
    if ((t.hours_per_day ?? 0) > 8 && t.overtime_paid !== "yes") {
      out.push({
        id: "OVERTIME_UNPAID",
        severity: "medium",
        title: { ne: "ओभरटाइमको भुक्तानी लेखिएको छैन", en: "Overtime pay is not promised" },
        why: {
          ne: "८ घण्टाभन्दा बढी काम गर्दा थप भुक्तानी हुने कुरा सम्झौतामा लेखिएको हुनुपर्छ।",
          en: "If you work more than 8 hours, extra pay should be written in the contract.",
        },
        action: { ne: "ओभरटाइमको दर लेखाउनुहोस्।", en: "Get the overtime rate written." },
        question: { ne: "ओभरटाइम गरे कति पैसा पाइन्छ?", en: "How much is paid for overtime?" },
        source: SOURCES.hours,
      });
    }
    return out;
  },

  // 7. Housing / food
  (t) =>
    t.housing !== "provided"
      ? [
          {
            id: "HOUSING",
            severity: "medium",
            title: {
              ne: t.housing === "not_provided" ? "बसोबासको व्यवस्था छैन" : "बसोबासको बारेमा स्पष्ट छैन",
              en: t.housing === "not_provided" ? "No housing is provided" : "Housing is not clearly stated",
            },
            why: {
              ne: "बस्ने ठाउँ र खानाको खर्च कसले बेहोर्छ भन्ने नखुल्दा तलबको ठूलो भाग खर्च हुन सक्छ।",
              en: "If housing and food are not covered, a big part of your wage can go to living costs.",
            },
            action: { ne: "बसोबास र खानाबारे लिखित माग्नुहोस्।", en: "Ask for housing and food terms in writing." },
            question: {
              ne: "बस्ने ठाउँ र खाना कसले दिन्छ? तलबबाट पैसा काटिन्छ?",
              en: "Who provides housing and food? Is anything deducted from my pay?",
            },
            source: SOURCES.act,
          },
        ]
      : [],

  // 8. Return ticket
  (t) =>
    t.return_ticket_paid_by !== "employer"
      ? [
          {
            id: "RETURN_TICKET",
            severity: t.return_ticket_paid_by === "worker" && inFreeVisaCountry(t) ? "high" : "medium",
            title: {
              ne: t.return_ticket_paid_by === "worker" ? "फिर्ती टिकट श्रमिकले तिर्नुपर्ने भनिएको छ" : "फिर्ती टिकटको बारेमा स्पष्ट छैन",
              en: t.return_ticket_paid_by === "worker" ? "You must pay your own return ticket" : "Return ticket is not clearly stated",
            },
            why: {
              ne: "निःशुल्क टिकट नीति अनुसार आउने–जाने हवाई टिकट रोजगारदाताले तिर्नुपर्ने हुन्छ (सात गन्तव्य देशका लागि)।",
              en: "Under the free-ticket policy the employer pays the air ticket, for the seven destination countries.",
            },
            action: { ne: "फिर्ती टिकट कसले तिर्छ भन्ने लेखाउनुहोस्।", en: "Get it written who pays the return ticket." },
            question: { ne: "फिर्ती टिकट कसले तिर्छ?", en: "Who pays for my return ticket?" },
            source: SOURCES.freeVisaPost,
          },
        ]
      : [],

  // 9. Termination and exit penalties
  (t) => {
    const out: Flag[] = [];
    if (t.worker_penalty_for_quitting === "yes" || t.employer_can_terminate_without_notice === "yes") {
      out.push({
        id: "TERMINATION",
        severity: "medium",
        title: {
          ne: t.worker_penalty_for_quitting === "yes" ? "काम छाड्दा जरिबाना लाग्ने सर्त छ" : "रोजगारदाताले सूचना बिना निकाल्न सक्ने सर्त छ",
          en: t.worker_penalty_for_quitting === "yes" ? "A penalty applies if you quit" : "The employer can dismiss you without notice",
        },
        why: {
          ne: "काम छोड्न नपाउने वा छोड्दा ठूलो जरिबाना तिर्नुपर्ने सर्त, तथा काम छोड्ने स्वतन्त्रतामा बन्देज, ILO को जबरजस्ती श्रमको संकेतक हुन्।",
          en: "Penalties for leaving a job, or restricted freedom to leave, are ILO forced-labour indicators. Dismissal without notice leaves you stranded.",
        },
        action: { ne: "सूचना अवधि र जरिबानाको रकम लेखाउनुहोस्।", en: "Ask for the notice period and any penalty amount in writing." },
        question: {
          ne: "म काम छोड्न चाहेमा वा तपाईंले निकाल्नुभएमा के हुन्छ? कति दिनको सूचना चाहिन्छ?",
          en: "What happens if I want to leave, or you end the contract? How much notice is required?",
        },
        source: SOURCES.forcedLabour,
      });
    }
    return out;
  },

  // 10. No agency named
  (t, a) =>
    !t.agency_name && !t.agency_licence_no && !a.skipped
      ? [
          {
            id: "NO_AGENCY",
            severity: "medium",
            title: { ne: "भर्ना एजेन्सीको नाम छैन", en: "No recruiting agency is named" },
            why: {
              ne: "वैदेशिक रोजगार व्यवसाय इजाजतपत्र प्राप्त संस्थाले मात्र गर्न पाउँछ (दफा १०–११)। एजेन्सीको नाम नभए जाँच गर्न र उजुरी दिन गाह्रो हुन्छ।",
              en: "Only a licensed institution may run foreign employment business (Foreign Employment Act 2007, sections 10 and 11). Without the agency's name you cannot check the licence or file a complaint.",
            },
            action: { ne: "इजाजतपत्र नम्बर सहित एजेन्सीको नाम माग्नुहोस्।", en: "Ask for the agency name and licence number." },
            question: { ne: "तपाईंको इजाजतपत्र नम्बर कति हो?", en: "What is your licence number?" },
            source: SOURCES.act,
          },
        ]
      : [],

  // 11. Not in Nepali
  (t) =>
    !/nepali|नेपाली/i.test(t.document_language)
      ? [
          {
            id: "NO_NEPALI",
            severity: "low",
            title: { ne: "सम्झौता नेपालीमा छैन", en: "The contract is not in Nepali" },
            why: {
              ne: "इजाजतपत्र प्राप्त एजेन्सीले सम्झौता नेपालीमा अनुवाद गरी विभागबाट प्रमाणित गराएर श्रमिकलाई एक प्रति दिनुपर्छ (दफा २५(२))।",
              en: "The licensee must translate the contract into Nepali, have the Department certify it and give the worker a copy (Foreign Employment Act 2007, section 25(2)).",
            },
            action: { ne: "विभागले प्रमाणित गरेको नेपाली प्रति माग्नुहोस्।", en: "Ask for the DoFE-certified Nepali copy." },
            question: {
              ne: "विभागबाट प्रमाणित नेपाली सम्झौता कहिले पाउँछु?",
              en: "When do I get the DoFE-certified Nepali copy of the contract?",
            },
            source: SOURCES.act,
          },
        ]
      : [],

  // 12. Contract length
  (t) =>
    t.contract_months == null
      ? [
          {
            id: "NO_DURATION",
            severity: "low",
            title: { ne: "सम्झौताको अवधि लेखिएको छैन", en: "Contract length is not written" },
            why: {
              ne: "अवधि नलेखिए कहिलेसम्म काम गर्ने र कहिले फर्कन पाइने भन्ने अस्पष्ट हुन्छ।",
              en: "Without a length, it is unclear how long you must work and when you can return.",
            },
            action: { ne: "अवधि र नवीकरणको सर्त लेखाउनुहोस्।", en: "Get the duration and renewal terms written." },
            question: { ne: "सम्झौता कति महिनाको हो?", en: "How many months is the contract?" },
            source: SOURCES.act,
          },
        ]
      : [],

  // 13. Country outside the free-visa list (plus, for South Korea and Japan, the route an official page names)
  (t) =>
    t.destination_country === "Other" || t.destination_country === "Unknown"
      ? [
          {
            id: "COUNTRY_OTHER",
            severity: "low",
            title: (() => {
              const d = destinationLabel(t.destination_country, t.destination_name);
              return d.known
                ? { ne: `${d.ne} निःशुल्क भिसा नीतिको सूचीमा छैन`, en: `${d.en} is not on the free-visa list` }
                : { ne: "गन्तव्य देश निःशुल्क भिसा नीतिको सूचीमा छैन", en: "Destination is not on the free-visa list" };
            })(),
            why: {
              ne: "निःशुल्क भिसा, निःशुल्क टिकट नीति सात देशका लागि हो। अन्य देशका लागि शुल्कको सीमा विभागसँग यकिन गर्नुहोस्।",
              en: "The free-visa free-ticket policy covers seven countries. For any other country, confirm the fee limit with DoFE.",
            },
            action: { ne: "वैदेशिक रोजगार विभागसँग सोध्नुहोस्।", en: "Ask DoFE for the fee limit." },
            question: { ne: "यो देशका लागि कानूनी शुल्क कति हो?", en: "What is the legal fee for this country?" },
            source: SOURCES.freeVisaPost,
          },
          ...routeFlags(t),
        ]
      : [],

  // 0. The document was read through machine translation (not English or Malay)
  (t) => {
    const r = t.reading;
    if (!r) return [];
    const LABEL: Record<string, Bi> = {
      passport: { ne: "पासपोर्ट", en: "passport" },
      deductions: { ne: "तलब कटौती", en: "salary deductions" },
      fees: { ne: "शुल्क", en: "fees" },
      return_ticket: { ne: "फर्कने टिकट", en: "return ticket" },
      termination: { ne: "सम्झौता अन्त्य", en: "termination" },
      penalty: { ne: "छाड्दा जरिबाना", en: "penalty for quitting" },
      housing: { ne: "बसोबास", en: "housing" },
      overtime: { ne: "ओभरटाइम", en: "overtime" },
      wage: { ne: "तलब", en: "wage" },
      hours: { ne: "कामको घण्टा", en: "hours" },
      days: { ne: "कामको दिन", en: "working days" },
      duration: { ne: "अवधि", en: "contract length" },
    };
    const names = r.disagreements.map((d) => LABEL[d] ?? { ne: d, en: d });
    const single = r.readers.length < 2;
    const disagree = names.length > 0;
    const unreliable = names.length >= 5;
    return [
      {
        id: "TRANSLATED",
        severity: "medium",
        title: unreliable
          ? {
              ne: `यो कागज (${r.from}) हामीले भरपर्दो रूपमा पढ्न सकेनौं: पाठकहरू धेरै कुरामा असहमत भए`,
              en: `We could not read this ${r.from} document reliably: the readers disagreed on many points`,
            }
          : {
              ne: `यो कागज ${r.from} भाषामा थियो र मेसिन अनुवादबाट पढियो`,
              en: `This document is in ${r.from} and was read through machine translation`,
            },
        why: {
          ne: `हामीले कागजलाई ${single ? "एउटा" : D(r.readers.length) + " फरक"} एआई पाठकले अंग्रेजीमा अनुवाद गरी पढ्यौं। अनुवादमा गल्ती हुन सक्छ, त्यसैले यो नतिजालाई "सुरक्षित" भन्न मिल्दैन।${disagree ? ` पाठकबीच यी कुरामा फरक पर्यो: ${names.map((n) => n.ne).join(", ")}। यहाँ जोखिमपूर्ण पढाइ राखिएको छ।` : single ? "" : " सबै पाठकले मुख्य कुरा उस्तै पढे।"} ${unreliable ? " यति धेरै फरक भएकाले नतिजा वा रातो झण्डामा भर नपर्नुहोस्: भरपर्दो व्यक्तिसँग बसेर सम्झौता पढ्नुहोस्।" : ""} तलको अंग्रेजी अनुवाद भरपर्दो व्यक्तिलाई देखाएर यकिन गर्नुहोस्।`,
          en: `We had ${single ? "one" : `${r.readers.length} different`} AI readers translate the document into English and read the terms from that. Translations can be wrong, so this result is never "safe".${disagree ? ` The readers disagreed on: ${names.map((n) => n.en).join(", ")}. The riskier reading was kept.` : single ? "" : " All readers agreed on the main terms."} ${unreliable ? " With this many differences, do not rely on the verdict or the flags: have a trusted reader go through the contract with you." : ""} Show the English translation below to someone you trust and confirm it.`,
        },
        action: {
          ne: "अनुवाद भरपर्दो व्यक्तिलाई देखाउनुहोस्, र विभागले प्रमाणित गरेको नेपाली प्रति माग्नुहोस्।",
          en: "Show the translation to someone you trust, and ask for the DoFE-certified Nepali copy.",
        },
        question: {
          ne: "यो सम्झौताको विभागले प्रमाणित गरेको नेपाली प्रति दिनुहोस्।",
          en: "Please give me the DoFE-certified Nepali copy of this contract.",
        },
        source: SOURCES.act,
      },
    ];
  },

  // 14. Agency status from the DoFE register
  (_t, a) => {
    const where = { ne: "विभागको दर्ता सूची", en: "DoFE register" };
    const src = SOURCES.dofeRegister;
    const named = a.matched ? `${a.matched.name} (${a.matched.licence_no})` : undefined;
    if (a.result === "blocked" || a.result === "suspended") {
      const blocked = a.result === "blocked";
      return [
        {
          id: "AGENCY_STATUS",
          severity: "high",
          title: {
            ne: `एजेन्सी ${blocked ? "रोक्का (Blocked)" : "निलम्बित"} देखिन्छ (${where.ne})`,
            en: `Agency is listed as ${blocked ? "BLOCKED" : "SUSPENDED"} (${where.en})`,
          },
          why: {
            ne: `${where.ne}मा यो एजेन्सीको अवस्था ${blocked ? "Blocked" : "Suspended"} छ। यस्तो अवस्थामा एजेन्सीले कामदार पठाउनु हुँदैन र इजाजत बिना व्यवसाय गर्नु अपराध हो (वैदेशिक रोजगार ऐन, दफा १०, ४३)। कुनै रकम तिर्नुअघि विभागसँग यकिन गर्नुहोस्।`,
            en: `The ${where.en} shows this agency as ${blocked ? "Blocked" : "Suspended"}. An agency in that state should not be sending workers, and running foreign employment business without a valid licence is an offence (Foreign Employment Act 2007, sections 10 and 43). Confirm with DoFE before paying anything.`,
          },
          action: { ne: "कुनै पैसा नतिर्नुहोस्; विभागमा एजेन्सी जाँच गराउनुहोस्।", en: "Pay nothing; have DoFE verify the agency." },
          question: { ne: "तपाईंको एजेन्सीको इजाजतपत्र अहिले मान्य छ? प्रमाण देखाउनुहोस्।", en: "Is your licence valid today? Please show proof." },
          evidence: named,
          source: src,
        },
      ];
    }
    if (a.result === "inactive" || a.result === "expired") {
      return [
        {
          id: "AGENCY_STATUS",
          severity: "medium",
          title: {
            ne: a.result === "expired" ? "एजेन्सीको इजाजत नवीकरण अवधि सकिएको देखिन्छ" : "एजेन्सी निष्क्रिय (Inactive) देखिन्छ",
            en: a.result === "expired" ? "Agency licence renewal appears to have expired" : "Agency is listed as INACTIVE",
          },
          why: {
            ne: `${where.ne}मा यो एजेन्सी सक्रिय अवस्थामा छैन। इजाजतपत्र नवीकरण भएको प्रमाण माग्नुहोस् (दफा १२)।`,
            en: `The ${where.en} does not show this agency as active. Ask for proof that the licence is renewed (Foreign Employment Act 2007, section 12).`,
          },
          action: { ne: "विभागसँग इजाजतको अवस्था यकिन गर्नुहोस्।", en: "Confirm the licence status with DoFE." },
          question: { ne: "तपाईंको इजाजतपत्र नवीकरण भएको प्रमाण देखाउनुहोस्।", en: "Please show proof that your licence is renewed." },
          evidence: named,
          source: src,
        },
      ];
    }
    if (a.result === "not_found") {
      return [
        {
          id: "AGENCY_UNVERIFIED",
          severity: "medium",
          title: {
            ne: `एजेन्सी ${where.ne}मा भेटिएन`,
            en: `Agency not found in the ${where.en}`,
          },
          why: {
            ne: `सम्झौतामा लेखिएको एजेन्सी (${a.queried ?? a.queried_licence_no}) ${where.ne}मा फेला परेन। नाम फरक लेखिएको वा इजाजत नभएको हुन सक्छ। इजाजत नम्बरले dofe.gov.np मा जाँच्नुहोस्।`,
            en: `The agency written in the contract (${a.queried ?? a.queried_licence_no}) was not found in the ${where.en}. The name may be written differently, or the agency may not be licensed. Check the licence number on dofe.gov.np.`,
          },
          action: { ne: "इजाजत नम्बर माग्नुहोस् र विभागमा जाँच्नुहोस्।", en: "Ask for the licence number and check it with DoFE." },
          question: { ne: "तपाईंको इजाजतपत्र नम्बर कति हो?", en: "What is your licence number?" },
          source: src,
        },
      ];
    }
    return [];
  },

  // 15. Contract differs from what the recruiter promised (typed by the worker)
  (t, _a, p) => {
    if (!p) return [];
    const out: Flag[] = [];
    const ev = (a: string, b: string) => `${a} → ${b}`;
    const mk = (id: string, severity: Flag["severity"], title: Bi, why: Bi, q: Bi, evidence: string): Flag => ({
      id,
      severity,
      title,
      why,
      action: { ne: "सम्झौतामा हस्ताक्षर नगर्नुहोस्; वाचा गरेको कुरा लिखित रूपमा सम्झौतामा राख्न लगाउनुहोस्।", en: "Do not sign. Have what you were promised written into the contract." },
      question: q,
      evidence,
      source: SOURCES.act,
    });
    const WHY: Bi = {
      ne: "सम्झौता श्रमिकले स्पष्ट बुझ्ने गरी तयार गरिनुपर्छ र सर्त मौखिक वाचासँग मिल्नुपर्छ (वैदेशिक रोजगार ऐन २०६४, दफा २५)। मौखिक वाचा सम्झौतामा नलेखिए प्रमाण हुँदैन। रोजगारदाताले सम्झौता अनुसार रोजगारी नदिएमा क्षतिपूर्तिको उजुरी दिन सकिन्छ (दफा ३६)।",
      en: "The contract must be made clear to the worker and should match what was promised (Foreign Employment Act 2007, section 25). A verbal promise that is not in the contract is hard to prove. If the employer does not give the work as agreed, you can complain for compensation (section 36).",
    };
    const w = t.monthly_wage;
    if (p.wage && w.amount != null && w.currency && w.currency.toUpperCase() === p.wage.currency.toUpperCase() && w.amount < p.wage.amount * 0.95) {
      out.push(
        mk("PROMISE_WAGE", "high",
          { ne: "सम्झौताको तलब वाचा गरिएको भन्दा कम छ", en: "The contract wage is lower than promised" },
          WHY,
          { ne: `तपाईंले ${p.wage.amount} ${p.wage.currency} भन्नुभएको थियो, सम्झौतामा ${w.amount} छ। किन फरक?`, en: `You told me ${p.wage.amount} ${p.wage.currency}, the contract says ${w.amount}. Why is it different?` },
          ev(`${p.wage.amount} ${p.wage.currency} promised`, `${w.amount} ${w.currency} in contract`)),
      );
    }
    if (p.job && t.job_title) {
      const a = new Set(nameWords(p.job));
      const overlap = nameWords(t.job_title).some((x) => a.has(x));
      if (a.size && !overlap) {
        out.push(
          mk("PROMISE_JOB", "high",
            { ne: "सम्झौतामा काम वाचा गरिएको भन्दा फरक छ", en: "The job in the contract differs from the one promised" },
            WHY,
            { ne: `मलाई "${p.job}" भनिएको थियो, सम्झौतामा "${t.job_title}" छ। कुन काम हो?`, en: `I was told "${p.job}", the contract says "${t.job_title}". Which job is it?` },
            ev(p.job, t.job_title)),
        );
      }
    }
    if (p.fee_npr != null) {
      const paid = t.worker_fees.filter((f) => !f.currency || /^(npr|nrs?|rs\.?|रु\.?)$/i.test(f.currency.trim())).reduce((s, f) => s + (f.amount ?? 0), 0);
      if (paid > p.fee_npr + 1000) {
        out.push(
          mk("PROMISE_FEE", "high",
            { ne: "तिर्नुपर्ने शुल्क भनिएको भन्दा बढी छ", en: "The fees you must pay are higher than you were told" },
            WHY,
            { ne: `मलाई रु ${p.fee_npr} भनिएको थियो, सम्झौतामा रु ${paid} छ। थप रकम किन?`, en: `I was told NPR ${p.fee_npr}, the contract shows NPR ${paid}. Why the extra?` },
            ev(`NPR ${p.fee_npr} promised`, `NPR ${paid} in contract`)),
        );
      }
    }
    if (p.hours_per_day != null && t.hours_per_day != null && t.hours_per_day > p.hours_per_day + 1) {
      out.push(
        mk("PROMISE_HOURS", "medium",
          { ne: "कामको समय वाचा गरिएको भन्दा बढी छ", en: "Working hours are longer than promised" },
          WHY,
          { ne: "मलाई कम घण्टा भनिएको थियो। सम्झौतामा किन बढी छ?", en: "I was told fewer hours. Why does the contract say more?" },
          ev(`${p.hours_per_day} h/day promised`, `${t.hours_per_day} h/day in contract`)),
      );
    }
    if (p.contract_months != null && t.contract_months != null && t.contract_months !== p.contract_months) {
      out.push(
        mk("PROMISE_DURATION", "medium",
          { ne: "सम्झौताको अवधि वाचा गरिएको भन्दा फरक छ", en: "Contract length differs from what you were told" },
          WHY,
          { ne: "सम्झौताको अवधि किन फरक छ?", en: "Why is the contract length different?" },
          ev(`${p.contract_months} months promised`, `${t.contract_months} months in contract`)),
      );
    }
    return out;
  },
];

const ORDER: Record<string, number> = { high: 0, medium: 1, low: 2 };

export function evaluate(t: Extraction, agency: AgencyCheck, promise: Promise_ | null = null): { flags: Flag[]; verdict: Verdict } {
  const flags = rules.flatMap((r) => r(t, agency, promise)).sort((a, b) => ORDER[a.severity] - ORDER[b.severity]);
  const verdict: Verdict = flags.some((f) => f.severity === "high")
    ? "do_not_sign"
    : flags.some((f) => f.severity === "medium")
      ? "risky"
      : "safe";
  return { flags, verdict };
}

/** Questions the worker should ask before signing: one per flag, plus three that always apply. */
export function buildQuestions(flags: Flag[]): Bi[] {
  const always: Bi[] = [
    {
      ne: "यो सम्झौता मैले पहिले देखेको माग पत्र र मौखिक वाचासँग मिल्छ? फरक भए लिखित जवाफ दिनुहोस्।",
      en: "Does this contract match the demand letter and what you told me verbally? If not, please explain in writing.",
    },
    {
      ne: "म तिर्ने हरेक रकमको रसिद पाउँछु?",
      en: "Will I get a receipt for every payment I make?",
    },
    {
      ne: "समस्या परे म कसलाई सम्पर्क गरूँ (नेपाली दूतावास/श्रम सहचारी)?",
      en: "If there is a problem, whom do I contact (Nepali embassy or labour attaché)?",
    },
  ];
  const seen = new Set<string>();
  const fromFlags = flags
    .map((f) => f.question)
    .filter((q) => (seen.has(q.en) ? false : (seen.add(q.en), true)));
  return [...fromFlags, ...always];
}
