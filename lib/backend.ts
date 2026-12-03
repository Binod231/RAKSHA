"use client";
import { createClient } from "@aws-amplifygen3/backend-client-js";

let client: ReturnType<typeof createClient> | undefined;

/** Browser-only. Call from effects or event handlers, never while rendering on the server. */
export function backend() {
  if (!client) {
    client = createClient(process.env.AMPLIFY_BACKEND_URL!, process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!, {
      // Keep the session in a cookie on this site too, so /api routes can read the signed-in user.
      auth: { sessionStore: "cookie" },
    });
  }
  return client;
}
