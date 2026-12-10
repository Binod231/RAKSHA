import type { AgencyCheck, AnalysisResult, Complaint, Extraction, Flag, Bi, Promise_, Verdict } from "./types";

export type AnalysisRow = {
  id?: string;
  title: string;
  verdict: Verdict;
  extracted_terms: Extraction;
  red_flags: Flag[];
  questions: Bi[];
  complaint_draft: Complaint;
  agency_check: AgencyCheck;
  promise?: Promise_ | null;
  analysis_seconds: number | null;
  created_at: string;
  share_token?: string | null;
};

export const rowToResult = (r: AnalysisRow): AnalysisResult => ({
  verdict: r.verdict,
  terms: r.extracted_terms,
  flags: r.red_flags,
  questions: r.questions,
  complaint: r.complaint_draft,
  agency: r.agency_check,
  promise: r.promise ?? null,
  seconds: Number(r.analysis_seconds ?? 0),
});
