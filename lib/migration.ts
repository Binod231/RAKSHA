// No zod here: this file is used by the map in the browser. The server-side check is in lib/migration-sync.ts.
import { DISTRICTS, PROVINCES, type ProvinceId } from "./districts";

/**
 * Labour approvals by district, for the map on the home page.
 * "all" counts every labour approval in the period; "new" leaves out re-entry (workers going back to the same job).
 * The numbers are labour approvals, not people, and leave out work in India, which needs no approval.
 */
export type DistrictCount = {
  district: string;
  new_male: number;
  new_female: number;
  new_total: number;
  all_male: number;
  all_female: number;
  all_total: number;
};
export type Period = {
  key: string;
  kind: "month" | "year";
  label_ne: string;
  label_en: string;
  start_date: string | null;
  end_date: string | null;
  source_url: string;
  source_title: string;
  total_new: number;
  total_all: number;
};
export type Metric = "new" | "all";

const provinceOf = new Map(DISTRICTS.map((d) => [d.id, d.province]));

/** Province totals from district rows. */
export function byProvince(rows: DistrictCount[]): Record<ProvinceId, Omit<DistrictCount, "district">> {
  const out = Object.fromEntries(
    PROVINCES.map((p) => [p.id, { new_male: 0, new_female: 0, new_total: 0, all_male: 0, all_female: 0, all_total: 0 }]),
  ) as Record<ProvinceId, Omit<DistrictCount, "district">>;
  for (const r of rows) {
    const p = provinceOf.get(r.district);
    if (!p) continue;
    const o = out[p];
    o.new_male += r.new_male;
    o.new_female += r.new_female;
    o.new_total += r.new_total;
    o.all_male += r.all_male;
    o.all_female += r.all_female;
    o.all_total += r.all_total;
  }
  return out;
}

/** 1-based rank of every key by value, largest first; ties share the rank. */
export function ranks(values: Record<string, number>): Record<string, number> {
  const sorted = Object.entries(values).sort((a, b) => b[1] - a[1]);
  const out: Record<string, number> = {};
  sorted.forEach(([k, v], i) => {
    out[k] = i > 0 && sorted[i - 1][1] === v ? out[sorted[i - 1][0]] : i + 1;
  });
  return out;
}

/**
 * The period shown first: the latest year, because only the annual report breaks destinations down by province, so
 * only there do the map's flight lines change with the place chosen. The latest month when there is no year.
 */
export function defaultPeriod(periods: Period[]): Period | undefined {
  const by = (kind: Period["kind"]) =>
    periods.filter((p) => p.kind === kind).sort((a, b) => (b.end_date ?? "").localeCompare(a.end_date ?? ""))[0];
  return by("year") ?? by("month");
}
