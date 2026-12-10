import "server-only";
import { cookies } from "next/headers";
import { createClient } from "@aws-amplifygen3/backend-client-js";
import { createServerAuth } from "@aws-amplifygen3/auth-js/server";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";

const url = () => process.env.AMPLIFY_BACKEND_URL!;
const key = () => process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!;

export function hasPublicBackendConfiguration(): boolean {
  return Boolean(process.env.AMPLIFY_BACKEND_URL && process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY);
}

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
  if (!hasPublicBackendConfiguration()) {
    throw new Error("Amplify backend is not configured. Set AMPLIFY_BACKEND_URL and AMPLIFY_BACKEND_PUBLISHABLE_KEY.");
  }
  return createClient(url(), key());
}
