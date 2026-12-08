// Kept apart from types.ts on purpose: types.ts builds the zod schemas for the server, and anything that imports a
// value from it ships zod to the browser. The rules engine and the result page only need this list.
export const COUNTRIES = ["Malaysia", "Qatar", "Saudi Arabia", "UAE", "Kuwait", "Bahrain", "Oman", "Other", "Unknown"] as const;

/** The seven destinations covered by Nepal's free-visa free-ticket policy (July 2015). */
export const FREE_VISA_COUNTRIES = COUNTRIES.slice(0, 7);
