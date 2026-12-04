// TEMPORARY: proves that a streamed response survives past the CDN's 25 s first-byte limit. Deleted after the test.
export async function GET() {
  const enc = new TextEncoder();
  return new Response(
    new ReadableStream({
      async start(c) {
        c.enqueue(enc.encode(" "));
        await new Promise((r) => setTimeout(r, 32_000));
        c.enqueue(enc.encode(JSON.stringify({ ok: true, waited: 32 })));
        c.close();
      },
    }),
    { headers: { "content-type": "application/json", "cache-control": "no-store" } },
  );
}
