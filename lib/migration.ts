import { z } from "zod";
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

const count = z.number().int().min(0).max(5_000_000);
const known = new Set(DISTRICTS.map((d) => d.id));

/** What the daily sync sends. Checked again here, so a bad parse on the sync side can never reach the map. */
export const SyncPayload = z
  .object({
    period: z.object({
      key: z.string().regex(/^(bs-\d{4}-(0[1-9]|1[0-2])|fy-\d{4}-\d{2})$/),
      kind: z.enum(["month", "year"]),
      label_ne: z.string().min(1).max(60),
      label_en: z.string().min(1).max(80),
      start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
      end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
      source_url: z.string().url().regex(/^https:\/\/(giwmscdnone\.gov\.np|dofe\.gov\.np)\//),
      source_title: z.string().min(1).max(200),
      total_new: count,
      total_all: count,
    }),
    districts: z
      .array(
        z.object({
          district: z.string(),
          new_male: count,
          new_female: count,
          new_total: count,
          all_male: count,
          all_female: count,
          all_total: count,
        }),
      )
      .length(DISTRICTS.length),
    /** Destination countries as DoFE prints them, before duplicate spellings are merged. Older payloads have none. */
    countries: z
      .array(
        z.object({
          name: z.string().min(1).max(80),
          new_male: count,
          new_female: count,
          new_total: count,
          all_male: count,
          all_female: count,
          all_total: count,
        }),
      )
      .min(1)
      .max(250)
      .optional(),
  })
  .superRefine((p, ctx) => {
    const ids = new Set(p.districts.map((d) => d.district));
    if (ids.size !== DISTRICTS.length || [...ids].some((id) => !known.has(id)))
      ctx.addIssue({ code: "custom", message: "every one of the 77 districts must appear exactly once" });
    for (const d of p.districts) {
      if (d.new_male + d.new_female !== d.new_total || d.all_male + d.all_female !== d.all_total)
        ctx.addIssue({ code: "custom", message: `${d.district}: men and women do not add up to the total` });
      if (d.new_total > d.all_total) ctx.addIssue({ code: "custom", message: `${d.district}: new is larger than all` });
    }
    for (const c of p.countries ?? []) {
      if (c.new_male + c.new_female !== c.new_total || c.all_male + c.all_female !== c.all_total)
        ctx.addIssue({ code: "custom", message: `${c.name}: men and women do not add up to the total` });
    }
    if (p.countries) {
      const cAll = p.countries.reduce((s, c) => s + c.all_total, 0);
      const cNew = p.countries.reduce((s, c) => s + c.new_total, 0);
      if (cAll !== p.period.total_all || cNew !== p.period.total_new)
        ctx.addIssue({ code: "custom", message: `countries add up to ${cNew}/${cAll}, the report says ${p.period.total_new}/${p.period.total_all}` });
    }
    const sumNew = p.districts.reduce((s, d) => s + d.new_total, 0);
    const sumAll = p.districts.reduce((s, d) => s + d.all_total, 0);
    if (sumNew !== p.period.total_new || sumAll !== p.period.total_all)
      ctx.addIssue({ code: "custom", message: `districts add up to ${sumNew}/${sumAll}, the report says ${p.period.total_new}/${p.period.total_all}` });
  });
export type SyncPayload = z.infer<typeof SyncPayload>;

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
