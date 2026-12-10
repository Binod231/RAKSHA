import type { Promise_ } from "./types";

const num = (v: unknown, max: number) => {
  const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/,/g, "").trim());
  return Number.isFinite(n) && n > 0 && n <= max ? n : undefined;
};
const text = (v: unknown, max = 80) => {
  const t = typeof v === "string" ? v.trim().slice(0, max) : "";
  return t || undefined;
};

/** Validates the optional "what you were promised" JSON sent by the browser. Returns null if empty or invalid. */
export function parsePromise(raw: unknown): Promise_ | null {
  if (typeof raw !== "string" || !raw.trim() || raw.length > 2000) return null;
  let j: Record<string, unknown>;
  try {
    j = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!j || typeof j !== "object") return null;
  const out: Promise_ = {};
  const job = text(j.job);
  if (job) out.job = job;
  const amount = num((j.wage as { amount?: unknown } | undefined)?.amount, 10_000_000);
  const currency = text((j.wage as { currency?: unknown } | undefined)?.currency, 5)?.toUpperCase();
  if (amount && currency && /^[A-Z]{3}$/.test(currency)) out.wage = { amount, currency };
  const hours = num(j.hours_per_day, 24);
  if (hours) out.hours_per_day = hours;
  const months = num(j.contract_months, 120);
  if (months) out.contract_months = months;
  const feeRaw = Number(String(j.fee_npr ?? "").replace(/,/g, "").trim());
  if (String(j.fee_npr ?? "").trim() !== "" && Number.isFinite(feeRaw) && feeRaw >= 0 && feeRaw <= 10_000_000) out.fee_npr = feeRaw; // 0 = "it is free"
  return Object.keys(out).length ? out : null;
}
