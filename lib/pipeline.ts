import { checkAgency, type AgencyRow } from "./agency";
import { buildComplaint } from "./complaint";
import { buildQuestions, evaluate } from "./rules";
import type { AnalysisResult, Extraction } from "./types";

/** Pure and deterministic: the model extracted the facts, this code decides the flags. Runs in browser and server. */
export function buildResult(terms: Extraction, agencies: AgencyRow[], seconds: number): AnalysisResult {
  const agency = checkAgency(terms.agency_name, agencies);
  const { flags, verdict } = evaluate(terms, agency);
  return {
    verdict,
    terms,
    flags,
    questions: buildQuestions(flags),
    complaint: buildComplaint(terms, flags, agency),
    agency,
    seconds,
  };
}
