import type { AgencyCheck, Complaint, Extraction, Flag, Office } from "./types";

/**
 * Offices a worker can contact. Contact details are copied from DoFE's own contact page
 * (https://dofe.gov.np/contact-us/, read 2026-12-03). Always tell users to confirm them on dofe.gov.np.
 */
export const OFFICES: Office[] = [
  {
    name: { ne: "वैदेशिक रोजगार विभाग, ताहाचल, काठमाडौँ", en: "Department of Foreign Employment (DoFE), Tahachal, Kathmandu" },
    contact: "toll free 1140 · 01-4792671 · info@dofe.gov.np",
    note: {
      ne: "उजुरी लिने र छानबिन गर्ने मुख्य निकाय (वैदेशिक रोजगार ऐन २०६४, दफा ३५–३६)। कार्यालय समय: सोमबार–शुक्रबार।",
      en: "Main body that receives complaints and investigates (Foreign Employment Act 2007, sections 35 and 36). Office days: Monday to Friday.",
    },
  },
  {
    name: { ne: "विभागको अनलाइन उजुरी प्रणाली", en: "DoFE online complaint system" },
    contact: "ujuri.dofe.gov.np",
    note: {
      ne: "ठगी, इजाजतप्राप्त संस्था वा रोजगारदाताबाट सम्झौता उल्लङ्घनको उजुरी अनलाइन दर्ता गर्न सकिन्छ। खाता खोल्नुपर्छ।",
      en: "Register complaints about fraud and contract violations online. An account is required.",
    },
  },
  {
    name: { ne: "वैदेशिक रोजगार न्यायाधिकरण", en: "Foreign Employment Tribunal" },
    contact: "via DoFE",
    note: {
      ne: "मुद्दा हेर्ने निकाय (दफा ६४)। उजुरी घटना भएको एक वर्षभित्र दिनुपर्छ (दफा ६०)।",
      en: "Hears cases (section 64). A complaint must generally be filed within one year of the offence (section 60); a worker who has gone abroad has one year from the date of arrival back in Nepal.",
    },
  },
  {
    name: { ne: "गन्तव्य देशमा नेपाली दूतावास / श्रम सहचारी", en: "Nepali embassy or labour attaché at the destination" },
    contact: "-",
    note: {
      ne: "विदेशमा समस्या परे सम्पर्क गर्नुहोस् (दफा ६८)।",
      en: "Contact them if you are already abroad (section 68).",
    },
  },
];

export function buildComplaint(t: Extraction, flags: Flag[], agency: AgencyCheck): Complaint {
  const agencyName = t.agency_name ?? "[agency name]";
  const country = t.destination_country === "Unknown" ? "[country]" : t.destination_country;
  const issues = flags.filter((f) => f.severity !== "low");
  const listEn = issues.map((f, i) => `${i + 1}. ${f.title.en}${f.evidence ? ` (${f.evidence})` : ""}`).join("\n");
  const listNe = issues.map((f, i) => `${i + 1}. ${f.title.ne}${f.evidence ? ` (${f.evidence})` : ""}`).join("\n");
  const sampleNote =
    agency.sample_data
      ? "\n(Note: this analysis used a synthetic demo contract and invented agency data.)"
      : "";

  return {
    subject: {
      ne: `उजुरी: ${agencyName} द्वारा वैदेशिक रोजगारका सर्त उल्लङ्घन`,
      en: `Complaint: unlawful foreign employment terms offered by ${agencyName}`,
    },
    body: {
      ne: `श्रीमान् महानिर्देशकज्यू,\nवैदेशिक रोजगार विभाग, काठमाडौं।\n\nविषय: उजुरी सम्बन्धमा।\n\nम [तपाईंको नाम], पासपोर्ट नं. [नं.], ठेगाना [ठेगाना], सम्पर्क [फोन]। मलाई ${agencyName} मार्फत ${country}मा "${t.job_title ?? "[पद]"}" को कामको प्रस्ताव दिइएको छ। प्रस्तावित सम्झौता/कागजात जाँच्दा देहायका समस्या देखिएका छन्:\n\n${listNe}\n\nवैदेशिक रोजगार ऐन, २०६४ का दफा २४, २५, ३५, ३६ र ५३ तथा निःशुल्क भिसा, निःशुल्क टिकट नीति अनुसार कारबाही गरी, यदि मैले कुनै रकम तिरेको भए बढी लिइएको रकम फिर्ता गराइदिन, र मलाई सही सम्झौता उपलब्ध गराइदिन अनुरोध गर्दछु। सम्बन्धित कागजातको प्रति संलग्न छ।\n\nभवदीय,\n[हस्ताक्षर]\nमिति: [मिति]`,
      en: `To the Director General,\nDepartment of Foreign Employment, Kathmandu.\n\nSubject: Complaint.\n\nI am [your name], passport no. [number], address [address], phone [phone]. ${agencyName} has offered me work as "${t.job_title ?? "[job title]"}" in ${country}. On checking the proposed contract and documents, I found the following problems:\n\n${listEn}\n\nI request that the Department act under sections 24, 25, 35, 36 and 53 of the Foreign Employment Act 2007 and the free-visa free-ticket policy, make the agency refund any excess amount I have paid, and ensure I receive a correct contract. Copies of the documents are attached.${sampleNote}\n\nSincerely,\n[signature]\nDate: [date]`,
    },
    offices: OFFICES,
  };
}
