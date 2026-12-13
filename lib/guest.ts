import { createHmac } from "node:crypto";

/**
 * Checking a contract without an account. A guest gets GUEST_PER_DAY checks a day per network, and all guests
 * together at most GUEST_TOTAL_PER_DAY, so the cost of the AI calls stays bounded. Results are shown, not stored.
 *
 * The network is read from CloudFront-Viewer-Address, which CloudFront sets from the real connection and overwrites
 * if a client sends its own (X-Forwarded-For can be forged, so it is not used). Only a one-way HMAC of the address
 * and the UTC date is stored, so it cannot be traced back or linked across days.
 */
export const GUEST_PER_DAY = Number(process.env.GUEST_CHECKS_PER_DAY) || 2;
export const GUEST_TOTAL_PER_DAY = Number(process.env.GUEST_CHECKS_TOTAL_PER_DAY) || 200;

/** "103.130.207.135:51772" -> "103.130.207.135"; an IPv6 address is cut to its /64 network, which one home or phone uses. */
export function networkOf(viewerAddress: string | null): string {
  if (!viewerAddress) return "unknown";
  const v = viewerAddress.trim();
  const ipv4 = v.match(/^(\d{1,3}(?:\.\d{1,3}){3})(?::\d+)?$/);
  if (ipv4) return ipv4[1];
  // IPv6 arrives as "2406:7400:63:4ab2::1:51772" (address, then a colon and the port)
  const withoutPort = v.replace(/^\[?([0-9a-f:]+?)\]?:\d+$/i, "$1");
  const groups = expandIpv6(withoutPort);
  return groups ? groups.slice(0, 4).join(":") + "::/64" : "unknown";
}

function expandIpv6(s: string): string[] | null {
  if (!/^[0-9a-f:]+$/i.test(s) || !s.includes(":")) return null;
  const [head, tail = ""] = s.split("::");
  const a = head ? head.split(":") : [];
  const b = tail ? tail.split(":") : [];
  const fill = s.includes("::") ? 8 - a.length - b.length : 0;
  const out = [...a, ...Array(Math.max(0, fill)).fill("0"), ...b];
  return out.length === 8 ? out.map((g) => g.toLowerCase().replace(/^0+(?=.)/, "")) : null;
}

export const utcDay = (now = new Date()) => now.toISOString().slice(0, 10);

/** One-way, changes every UTC day. */
export function guestKey(network: string, secret: string, day = utcDay()): string {
  return createHmac("sha256", secret).update(`${day}|${network}`).digest("base64url");
}

export type GuestDecision = { ok: true } | { ok: false; code: "GUEST_LIMIT" | "GUEST_BUSY" };

/** Whether one more guest check is allowed, given today's counts for this network and for everyone. */
export function guestDecision(mine: number, everyone: number): GuestDecision {
  if (mine >= GUEST_PER_DAY) return { ok: false, code: "GUEST_LIMIT" };
  if (everyone >= GUEST_TOTAL_PER_DAY) return { ok: false, code: "GUEST_BUSY" };
  return { ok: true };
}
