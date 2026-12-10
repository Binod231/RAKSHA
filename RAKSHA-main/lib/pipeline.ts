import { checkAgency, type AgencyRow } from "./agency";
import { buildComplaint } from "./complaint";
import { buildQuestions, evaluate } from "./rules";
import type { AgencyCheck, AnalysisResult, Extraction, Promise_ } from "./types";

/** Pure and deterministic: the model extracted the facts, this code decides the flags. Runs in browser and server. */
export function buildResult(
  terms: Extraction,
  agencies: AgencyRow[],
  seconds: number,
  opts: { snapshot?: string; live?: boolean; promise?: Promise_ | null; demo?: boolean },
): AnalysisResult {
  const agency: AgencyCheck = opts.demo
    ? { queried: null, result: "not_given", skipped: true }
    : checkAgency(terms.agency_name, terms.agency_licence_no, agencies, opts);
  const promise = opts.promise ?? null;
  const { flags, verdict } = evaluate(terms, agency, promise);
  return {
    verdict,
    terms,
    flags,
    questions: buildQuestions(flags),
    complaint: buildComplaint(terms, flags, agency),
    agency,
    promise,
    seconds,
  };
}
