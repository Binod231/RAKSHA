import { destinationOf } from "./destinations";
import { COVERAGE as EMBASSY_COVERAGE, MISSIONS as EMBASSIES_AND_UN, MISSIONS_SOURCE, type Mission } from "./missions-data";
import type { Contact } from "./embassies";
export { MISSIONS_SOURCE };
/** "The Netherlands", "Republic of Palau", "Togo/Togolese Republic", "Congo (DRC)": the name a destination list would use. */
const clean = (n: string) =>
  n
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/^The\s+/i, "")
    .replace(/^(Republic of|Kingdom of|Federated States of|Commonwealth of)\s+/i, "")
    .replace(/\/.*$/, "")
    .replace(/\s*\(.*\)/, "")
    .trim();
/** Consulates general the Ministry lists separately (https://mofa.gov.np/pages/diplomatic-missions-25/). */
const MISSIONS: Record<string, Mission> = {
  ...EMBASSIES_AND_UN,
  "hong-kong": { name: "Consulate General of Nepal, Hong Kong", site: "https://hkg.nepalconsulate.gov.np", country: "Hong Kong" },
};
const COVERAGE: Record<string, string> = { ...EMBASSY_COVERAGE, "Hong Kong": "hong-kong" };
const idOf = (name: string) => destinationOf(clean(name)).id;
const BY_COUNTRY = new Map<string, string>(Object.entries(COVERAGE).map(([name, mission]) => [idOf(name), mission]));
export type Coverage = { id: string; mission: Mission; /** True when the mission sits in that country; false when it serves it from elsewhere. */ resident: boolean };
/** The Nepali mission for a country (its own embassy, or the one that also serves it), or null when the Ministry lists none. */
export function missionFor(country: string): Coverage | null {
  const id = BY_COUNTRY.get(idOf(country));
  if (!id) return null;
  const mission = MISSIONS[id];
  return { id, mission, resident: mission.country != null && idOf(mission.country) === idOf(country) };
}
const tel = (en: string, ne: string, value: string): Contact => ({ label: { en, ne }, value, kind: "tel" });
const email = (en: string, ne: string, value: string): Contact => ({ label: { en, ne }, value, kind: "email" });
const office = (v: string) => tel("Office", "कार्यालय", v);
const mail = (v: string) => email("Email", "इमेल", v);
/**
 * Contacts copied from each mission's own contact page, read 1 Jan 2027, with the page they came from. A number is
 * written in the international form only when the page prints its country code; a number printed without one, or in
 * a way that could be read two ways, is left out rather than guessed. Nepali numerals are written as digits.
 * A mission with no entry shows its website only. Numbers can change, so the source link is always shown.
 */
export const MISSION_CONTACTS: Record<string, { contacts: Contact[]; source: string }> = {
  germany: { contacts: [office("+49 30 34359920"), mail("berlin@nepalembassy.de"), email("Consular matters", "कन्सुलर काम", "consular.berlin@mofa.gov.np")], source: "https://de.nepalembassy.gov.np/" },
  israel: { contacts: [mail("Telaviv@NepalEmbassyil.com")], source: "https://il.nepalembassy.gov.np/pages/call/" },
  belgium: { contacts: [office("0032 2 346 26 58"), mail("eonbrussels@mofa.gov.np")], source: "https://be.nepalembassy.gov.np/pages/contact" },
  brazil: { contacts: [mail("eonbrasilia@mofa.gov.np")], source: "https://br.nepalembassy.gov.np/pages/contact-us-8/" },
  denmark: { contacts: [office("+45 44 44 40 26"), mail("eoncopenhagen@mofa.gov.np")], source: "https://dk.nepalembassy.gov.np/pages/contact-19" },
  egypt: { contacts: [office("+20227369482"), mail("eoncairo@mofa.gov.np")], source: "https://eg.nepalembassy.gov.np/contact-us/" },
  france: { contacts: [office("+33 1 77 13 82 71"), mail("eonparis@mofa.gov.np")], source: "https://fr.nepalembassy.gov.np/pages/contact-us-11" },
  india: { contacts: [office("+91 11 23476200"), mail("eonnewdelhi@mofa.gov.np")], source: "https://in.nepalembassy.gov.np/pages/contact-embassy-4" },
  pakistan: { contacts: [office("+92 512610317"), mail("eonislamabad@mofa.gov.np")], source: "https://pk.nepalembassy.gov.np/pages/contact-7" },
  "russian-federation": { contacts: [office("+7 499 252 8215"), mail("eonmoscow@mofa.gov.np")], source: "https://ru.nepalembassy.gov.np/pages/contact-us-10/" },
  "sri-lanka": { contacts: [office("+94 11 268 9656"), mail("eoncolombo@mofa.gov.np")], source: "https://lk.nepalembassy.gov.np/pages/contact" },
  thailand: { contacts: [office("+66 2 390 2280"), mail("eonbangkok@mofa.gov.np")], source: "https://th.nepalembassy.gov.np/pages/contact-4" },
  "united-kingdom": { contacts: [office("+44 207 229 1594"), mail("eon@nepembassy.org.uk")], source: "https://uk.nepalembassy.gov.np/pages/contact-us" },
  "hong-kong": { contacts: [office("+852 2369 7813"), mail("cgnhongkong@mofa.gov.np")], source: "https://hkg.nepalconsulate.gov.np/pages/contact-us/" },
  canada: { contacts: [office("+1 613 680 5513")], source: "https://ca.nepalembassy.gov.np/pages/contact-10/" },
  portugal: { contacts: [mail("eonlisbon@gmail.com")], source: "https://pt.nepalembassy.gov.np/pages/contact-1" },
  myanmar: { contacts: [mail("eonyangon@mofa.gov.np")], source: "https://mm.nepalembassy.gov.np/" },
  spain: { contacts: [email("Consular matters", "कन्सुलर काम", "consular@embajadadenepal.es")], source: "https://sp.nepalembassy.gov.np/" },
  australia: { contacts: [email("Passport and consular matters", "राहदानी र कन्सुलर काम", "consular.canberra@mofa.gov.np")], source: "https://au.nepalembassy.gov.np/pages/16/" },
  china: { contacts: [mail("beijing@nepalembassy.org.cn")], source: "https://cn.nepalembassy.gov.np/" },
  geneva: { contacts: [office("+41 22 733 2600"), mail("mission.nepal@bluewin.ch")], source: "https://gva.nepalmission.gov.np/pages/contact-us" },
  "new-york-un": { contacts: [mail("pmnnewyork@mofa.gov.np")], source: "https://nyc.nepalmission.gov.np/pages/Contact-1" },
};
