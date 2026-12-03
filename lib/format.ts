const DEV = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];

/** Write digits in Devanagari when the reader is in Nepali mode. */
export const digits = (s: string | number, lang: "ne" | "en") =>
  lang === "ne" ? String(s).replace(/[0-9]/g, (d) => DEV[Number(d)]) : String(s);

/** 125000 -> "125,000" (Nepali digits when lang is ne). */
export const fmt = (n: number, lang: "ne" | "en") => digits(Math.round(n).toLocaleString("en-US"), lang);
