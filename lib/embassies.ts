/**
 * Nepal's embassies in the main destination countries, for "help abroad". Every number and email is copied exactly
 * as printed on the embassy's own contact page (linked as the source), checked 14 Dec 2026. Nothing is inferred:
 * where a page prints a number without its area code, that number is left out rather than guessed.
 * Numbers can change, so the app always shows the source link next to them.
 */
import { MISSION_CONTACTS, missionFor } from "./missions";
export type Contact = { label: { ne: string; en: string }; value: string; kind: "tel" | "email" };
export type Embassy = { country: string; name: { ne: string; en: string }; contacts: Contact[]; source: string };

const tel = (en: string, ne: string, value: string): Contact => ({ label: { en, ne }, value, kind: "tel" });
const email = (en: string, ne: string, value: string): Contact => ({ label: { en, ne }, value, kind: "email" });

export const EMBASSIES: Embassy[] = [
  {
    country: "uae",
    name: { en: "Embassy of Nepal, Abu Dhabi", ne: "नेपाली राजदूतावास, अबुधाबी" },
    contacts: [tel("Office", "कार्यालय", "+971 2 634 4767"), email("Email", "इमेल", "eonabudhabi@mofa.gov.np")],
    source: "https://ae.nepalembassy.gov.np/pages/contact-detail/",
  },
  {
    country: "qatar",
    name: { en: "Embassy of Nepal, Doha", ne: "नेपाली राजदूतावास, दोहा" },
    contacts: [
      tel("Office", "कार्यालय", "+974 44675681"),
      email("Labour matters", "श्रमसम्बन्धी काम", "labour.doha@mofa.gov.np"),
      email("General", "सामान्य", "eondoha@mofa.gov.np"),
    ],
    source: "https://qa.nepalembassy.gov.np/pages/contact-detail-15/",
  },
  {
    country: "saudi-arabia",
    name: { en: "Embassy of Nepal, Riyadh", ne: "नेपाली राजदूतावास, रियाद" },
    contacts: [
      tel("Reception", "रिसेप्सन", "00966 114611108"),
      tel("Labour section hotline", "श्रम शाखा हटलाइन", "0559389600"),
      email("Email", "इमेल", "eonriyadh@mofa.gov.np"),
    ],
    source: "https://sa.nepalembassy.gov.np/pages/contact-list",
  },
  {
    country: "kuwait",
    name: { en: "Embassy of Nepal, Kuwait", ne: "नेपाली राजदूतावास, कुवेत" },
    contacts: [tel("Office", "कार्यालय", "(00965) 25321603"), tel("Hotline", "हटलाइन", "61008956"), email("Email", "इमेल", "eonkuwait@mofa.gov.np")],
    source: "https://kw.nepalembassy.gov.np/pages/CONTACT-9",
  },
  {
    country: "oman",
    name: { en: "Embassy of Nepal, Muscat", ne: "नेपाली राजदूतावास, मस्कट" },
    contacts: [
      tel("Office (office hours)", "कार्यालय (कार्यालय समयमा)", "+968 24696177"),
      tel("Rescue and emergencies", "उद्दार र आपतकाल", "71592490"),
      email("Labour matters", "श्रमसम्बन्धी काम", "eonmuscatlabour@mofa.gov.np"),
    ],
    source: "https://om.nepalembassy.gov.np/pages/call-18/",
  },
  {
    country: "bahrain",
    name: { en: "Embassy of Nepal, Manama", ne: "नेपाली राजदूतावास, मनामा" },
    contacts: [tel("Office", "कार्यालय", "+973 17725583"), email("Email", "इमेल", "eonmanama@mofa.gov.np")],
    source: "https://bh.nepalembassy.gov.np/content/14/call/",
  },
  {
    country: "malaysia",
    name: { en: "Embassy of Nepal, Kuala Lumpur", ne: "नेपाली राजदूतावास, क्वालालम्पुर" },
    contacts: [
      tel("Jail, detention and labour issues", "जेल, हिरासत र श्रम समस्या", "+60358877846"),
      tel("Hotline (mobile)", "हटलाइन (मोबाइल)", "016-2472777"),
      email("Labour problems", "श्रम समस्या", "labour.eonkl@mofa.gov.np"),
    ],
    source: "https://my.nepalembassy.gov.np/pages/office-time-and-contact-details-21/",
  },
  {
    country: "japan",
    name: { en: "Embassy of Nepal, Tokyo", ne: "नेपाली राजदूतावास, टोकियो" },
    contacts: [tel("Office", "कार्यालय", "03-3713-6241"), email("Email", "इमेल", "eontokyo@mofa.gov.np")],
    source: "https://jp.nepalembassy.gov.np/pages/contact--11",
  },
  {
    country: "south-korea",
    name: { en: "Embassy of Nepal, Seoul", ne: "नेपाली राजदूतावास, सियोल" },
    contacts: [
      tel("Rescue and emergencies", "उद्दार र आपतकाल", "010-7592-1448"),
      email("Labour matters", "श्रमसम्बन्धी काम", "labourkorea@mofa.gov.np"),
      email("General", "सामान्य", "eonseoul@mofa.gov.np"),
    ],
    source: "https://kr.nepalembassy.gov.np/pages/contact-detail-17",
  },
];

/** Where to look for a country not in the list: the Ministry of Foreign Affairs' list of missions. */
export const MISSIONS_LIST = "https://mofa.gov.np/our-mission-detail/";

/** DoFE's own helplines, for any country. Short numbers work from Nepal only. */
export const DOFE_HELP: Contact[] = [
  tel("DoFE toll free (from Nepal)", "विभागको टोल फ्री (नेपालबाट)", "1140"),
  tel("FERMS hotline (from Nepal)", "FERMS हटलाइन (नेपालबाट)", "1141"),
];

const COUNTRY_IDS: Record<string, string> = {
  uae: "uae",
  qatar: "qatar",
  "saudi arabia": "saudi-arabia",
  kuwait: "kuwait",
  oman: "oman",
  bahrain: "bahrain",
  malaysia: "malaysia",
  japan: "japan",
  "south korea": "south-korea",
};

/** The embassy for a destination id ("uae") or a contract's country name ("Saudi Arabia"); null when not listed. */
export function embassyFor(country: string): Embassy | null {
  const id = COUNTRY_IDS[country.toLowerCase()] ?? country.toLowerCase();
  return EMBASSIES.find((e) => e.country === id) ?? null;
}

/** A tel: link that dials exactly the printed number. */
export const telHref = (value: string) => `tel:${value.replace(/[^\d+]/g, "").replace(/^00/, "+")}`;

export type Help = {
  name: { ne: string; en: string };
  contacts: Contact[];
  /** The page the contacts came from (the mission's contact page), or its website when none is recorded. */
  source: string | null;
  site: string;
  /** When the contacts were last checked against the page, in both languages. */
  checked: { ne: string; en: string };
  /** False when Nepal has no embassy in the country and another mission serves it. */
  resident: boolean;
};
/**
 * Everything "help abroad" shows for a country: its embassy with contacts where we have copied them, or the mission that
 * serves it, straight from the Ministry of Foreign Affairs' lists. Null only for a country the Ministry does not list.
 */
export function helpFor(country: string): Help | null {
  const m = missionFor(country);
  const e = embassyFor(country);
  if (e) return { name: e.name, contacts: e.contacts, source: e.source, site: m?.mission.site ?? e.source, checked: { ne: "१४ डिसेम्बर २०२६", en: "14 Dec 2026" }, resident: true };
  if (!m) return null;
  const c = MISSION_CONTACTS[m.id];
  return { name: { en: m.mission.name, ne: m.mission.name }, contacts: c?.contacts ?? [], source: c?.source ?? null, site: m.mission.site, checked: { ne: "सन् २०२७ जनवरी १", en: "1 Jan 2027" }, resident: m.resident };
}
