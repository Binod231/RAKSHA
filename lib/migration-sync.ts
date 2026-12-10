import { z } from "zod";
import { DISTRICTS } from "./districts";

/**
 * Server side only: checks a period of labour approvals sent by the daily sync before it is stored.
 * Kept apart from lib/migration.ts so zod does not ship to the browser with the map.
 */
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

