import "server-only";
import { cookies } from "next/headers";
import { createClient } from "@aws-amplifygen3/backend-client-js";
import { createServerAuth } from "@aws-amplifygen3/auth-js/server";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";
import { nameTokens, type AgencyRow } from "./agency";

const url = () => process.env.AMPLIFY_BACKEND_URL!;
const key = () => process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!;

/** The signed-in user of this request, or null. Needs the browser client's sessionStore: 'cookie'. */
export async function currentUser(): Promise<{ id: string; email?: string } | null> {
  const auth = createServerAuth({
    baseUrl: `${url()}/auth`,
    publishableKey: key(),
    cookies: await cookies(),
  });
  const { data } = await auth.getUser();
  const user = data?.user;
  return user ? { id: user.id, email: user.email ?? undefined } : null;
}

/** service_role client: bypasses RLS. Server-side only, and only after the caller has been checked. */
export function adminClient() {
  return createClient(url(), { awsCredentialsProvider: fromNodeProviderChain() });
}

/** anon client for public reference data such as the agency register. */
export function publicClient() {
  return createClient(url(), key());
}

const COLS = "name, licence_no, status, district, address, snapshot_date";

/** Candidate rows from the DoFE register for one document: by licence number, and by the rarest name word. */
export async function agencyCandidates(name?: string | null, licenceNo?: string | null) {
  const db = publicClient();
  const out: (AgencyRow & { snapshot_date?: string })[] = [];
  if (licenceNo?.trim()) {
    const { data } = await db.from("agencies").select(COLS).eq("licence_no", licenceNo.trim().replace(/\s+/g, "")).limit(5);
    out.push(...((data as typeof out | null) ?? []));
  }
  const tokens = name ? nameTokens(name).sort((a, b) => b.length - a.length) : [];
  for (const t of tokens.slice(0, 2)) {
    if (!/^[a-z0-9]+$/.test(t)) continue; // tokens are already [a-z0-9]; no wildcard or quote can get through
    const { data } = await db.from("agencies").select(COLS).ilike("name", `%${t}%`).limit(300);
    out.push(...((data as typeof out | null) ?? []));
  }
  const seen = new Set<string>();
  return out.filter((r) => (seen.has(r.licence_no) ? false : (seen.add(r.licence_no), true)));
}
