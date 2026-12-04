import { NextResponse } from "next/server";
import { adminClient } from "@/lib/server";

// Read-only view for family members. The token is the only credential: 128 random bits made in the browser.
const TOKEN = /^[A-Za-z0-9_-]{22,64}$/;

export async function GET(_req: Request, ctx: RouteContext<"/api/share/[token]">) {
  const { token } = await ctx.params;
  if (!TOKEN.test(token)) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { data } = await adminClient()
    .from("analyses")
    .select("title, verdict, extracted_terms, red_flags, questions, complaint_draft, agency_check, promise, analysis_seconds, created_at")
    .eq("share_token", token)
    .maybeSingle();
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  // No owner_id and no id are returned. The English translation of the contract text is private to the owner.
  const row = data as { extracted_terms?: { reading?: { english?: string } } };
  if (row.extracted_terms?.reading) row.extracted_terms.reading.english = "";
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}
