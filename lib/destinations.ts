/**
 * Destination countries in DoFE's monthly reports, with Nepali names and the side of the map where the flight lines end.
 * "west" covers the Gulf, Europe and the Middle East; "east" covers East and South-East Asia, Oceania and the Americas.
 * DoFE spells some countries two ways ("Cambodia", "Combodia"); both map to one id here. A country not in this list is
 * still stored and counted, under a cleaned version of DoFE's own name, but gets no Nepali name and is not drawn.
 */
export type Side = "west" | "east";
export type Destination = { id: string; en: string; ne: string; side: Side | null };

const LIST: [id: string, en: string, ne: string, side: Side, aliases?: string[]][] = [
  ["uae", "UAE", "यूएई", "west", ["unitedarabemirates"]],
  ["qatar", "Qatar", "कतार", "west"],
  ["saudi-arabia", "Saudi Arabia", "साउदी अरब", "west", ["ksa", "kingdomofsaudiarabia"]],
  ["kuwait", "Kuwait", "कुवेत", "west"],
  ["oman", "Oman", "ओमान", "west"],
  ["bahrain", "Bahrain", "बहराइन", "west"],
  ["malaysia", "Malaysia", "मलेसिया", "east"],
  ["japan", "Japan", "जापान", "east"],
  ["south-korea", "South Korea", "दक्षिण कोरिया", "east", ["republicofkorea", "korea", "korearepublicof"]],
  ["romania", "Romania", "रोमानिया", "west"],
  ["turkey", "Turkey", "टर्की", "west", ["turkiye"]],
  ["cyprus", "Cyprus", "साइप्रस", "west"],
  ["maldives", "Maldives", "माल्दिभ्स", "west"],
  ["bulgaria", "Bulgaria", "बुल्गेरिया", "west", ["republicofbulgaria"]],
  ["portugal", "Portugal", "पोर्चुगल", "west"],
  ["croatia", "Croatia", "क्रोएसिया", "west"],
  ["greece", "Greece", "ग्रीस", "west"],
  ["malta", "Malta", "माल्टा", "west"],
  ["poland", "Poland", "पोल्यान्ड", "west"],
  ["israel", "Israel", "इजरायल", "west"],
  ["jordan", "Jordan", "जोर्डन", "west"],
  ["serbia", "Serbia", "सर्बिया", "west"],
  ["slovenia", "Slovenia", "स्लोभेनिया", "west"],
  ["slovakia", "Slovakia", "स्लोभाकिया", "west", ["slovakiarepublicofslovak", "slovakrepublic"]],
  ["hungary", "Hungary", "हंगेरी", "west"],
  ["czechia", "Czech Republic", "चेक गणतन्त्र", "west", ["czechrepublic"]],
  ["north-macedonia", "North Macedonia", "उत्तर म्यासेडोनिया", "west", ["republicofmacedonia", "macedonia"]],
  ["kosovo", "Kosovo", "कोसोभो", "west", ["republicofkosovo"]],
  ["bosnia-herzegovina", "Bosnia and Herzegovina", "बोस्निया र हर्जगोभिना", "west", ["bosniaandherzegovina"]],
  ["united-kingdom", "United Kingdom", "बेलायत", "west", ["uk"]],
  ["germany", "Germany", "जर्मनी", "west"],
  ["seychelles", "Seychelles", "सेसेल्स", "west", ["republicofseychelles"]],
  ["mauritius", "Mauritius", "मौरिसस", "west"],
  ["afghanistan", "Afghanistan", "अफगानिस्तान", "west"],
  ["singapore", "Singapore", "सिंगापुर", "east"],
  ["china", "China", "चीन", "east"],
  ["hong-kong", "Hong Kong", "हङकङ", "east", ["hongkongsarchina"]],
  ["macau", "Macau", "मकाउ", "east", ["macausarchina"]],
  ["australia", "Australia", "अष्ट्रेलिया", "east"],
  ["cambodia", "Cambodia", "कम्बोडिया", "east", ["combodia"]],
  ["laos", "Laos", "लाओस", "east", ["laopdr"]],
  ["usa", "USA", "अमेरिका", "east", ["unitedstates", "unitedstatesofamerica"]],
  ["canada", "Canada", "क्यानडा", "east"],
];

const key = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const BY_KEY = new Map<string, Destination>();
for (const [id, en, ne, side, aliases = []] of LIST) {
  const d = { id, en, ne, side };
  for (const k of [key(id), key(en), ...aliases]) BY_KEY.set(k, d);
}
export const DESTINATIONS = new Map(LIST.map(([id, en, ne, side]) => [id, { id, en, ne, side } as Destination]));

const title = (s: string) =>
  s
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(^|[\s(-])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());

/** DoFE's country name -> one destination. Unknown names keep a cleaned version of DoFE's spelling. */
export function destinationOf(name: string): Destination {
  const hit = BY_KEY.get(key(name));
  if (hit) return hit;
  const en = title(name);
  return { id: key(name) || "unknown", en, ne: en, side: null };
}

export type CountryCount = {
  country: string;
  name_en: string;
  new_male: number;
  new_female: number;
  new_total: number;
  all_male: number;
  all_female: number;
  all_total: number;
};

/** One province's destinations for a year: its top 10 countries plus "others" (country "others"). */
export type ProvinceCountry = { province: string; country: string; name_en: string; rank: number; new_total: number };

/** Rows as DoFE prints them -> one row per country, with duplicate spellings added together. Largest first. */
export function mergeCountries(rows: (Omit<CountryCount, "country" | "name_en"> & { name: string })[]): CountryCount[] {
  const out = new Map<string, CountryCount>();
  for (const { name, ...n } of rows) {
    const d = destinationOf(name);
    const id = d.id;
    const o = out.get(id) ?? { country: id, name_en: d.en, new_male: 0, new_female: 0, new_total: 0, all_male: 0, all_female: 0, all_total: 0 };
    o.new_male += n.new_male;
    o.new_female += n.new_female;
    o.new_total += n.new_total;
    o.all_male += n.all_male;
    o.all_female += n.all_female;
    o.all_total += n.all_total;
    out.set(id, o);
  }
  return [...out.values()].sort((a, b) => b.all_total - a.all_total);
}

/** Display name for a stored country row: Nepali when known, else the English name. */
export function destinationName(row: Pick<CountryCount, "country" | "name_en">, ne: boolean): string {
  const d = DESTINATIONS.get(row.country);
  return d ? (ne ? d.ne : d.en) : row.name_en;
}
/**
 * How a contract's destination is shown. The seven free-visa countries come from `country`; any other country arrives as
 * "Other" with its English name in `name` (read from the contract). `id` is set when DoFE lists the country, which is
 * what the embassy list is keyed by.
 */
export function destinationLabel(country: string, name?: string | null): { en: string; ne: string; id: string | null; known: boolean } {
  if (country === "Unknown") return { en: "", ne: "", id: null, known: false };
  if (country === "Other") {
    if (!name) return { en: "another country", ne: "अन्य देश", id: null, known: false };
    const d = destinationOf(name);
    return { en: d.en, ne: d.ne, id: d.side ? d.id : null, known: true };
  }
  const d = destinationOf(country);
  return { en: d.en, ne: d.ne, id: d.id, known: true };
}
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Every destination name as a whole word, longest first, so "South Korea" wins over "Korea". */
const NAME_RE = [...new Set(LIST.map(([, en]) => en))]
  .sort((a, b) => b.length - a.length)
  .map((en) => ({ en, re: new RegExp(`(?<![\\p{L}])${escapeRe(en)}(?![\\p{L}])`, "iu") }));
/**
 * The destination named in text the model already extracted, for when it left `destination_name` empty.
 * Returns a name only when exactly one listed country appears, so a contract that mentions two is never guessed at.
 */
export function findDestinationName(text: string): string | null {
  const hits = new Set<string>();
  let rest = text;
  for (const { en, re } of NAME_RE) {
    if (re.test(rest)) {
      hits.add(en);
      rest = rest.replace(new RegExp(re.source, "giu"), " "); // "South Korea" is used up before "Korea" is tried
    }
  }
  return hits.size === 1 ? [...hits][0] : null;
}
