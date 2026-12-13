import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { GUEST_PER_DAY, GUEST_TOTAL_PER_DAY, guestDecision, guestKey, networkOf } from "../lib/guest";

describe("guest checks", () => {
  it("reads the network from CloudFront's viewer address, without the port", () => {
    assert.equal(networkOf("103.130.207.135:51772"), "103.130.207.135");
    assert.equal(networkOf("103.130.207.135"), "103.130.207.135");
  });
  it("cuts an IPv6 address to its /64 network, so a phone changing addresses counts once", () => {
    const a = networkOf("2406:7400:63:4ab2:1c2f:9a1:b2c3:d4e5:51772");
    const b = networkOf("2406:7400:63:4ab2::1:443");
    assert.equal(a, "2406:7400:63:4ab2::/64");
    assert.equal(a, b);
  });
  it("treats a missing or odd header as one shared bucket, never as unlimited", () => {
    assert.equal(networkOf(null), "unknown");
    assert.equal(networkOf("not an address"), "unknown");
  });
  it("stores a one-way key that changes every day and differs per network", () => {
    const s = "x".repeat(32);
    const k = guestKey("103.130.207.135", s, "2026-12-11");
    assert.ok(!k.includes("103"));
    assert.notEqual(k, guestKey("103.130.207.135", s, "2026-12-12"));
    assert.notEqual(k, guestKey("103.130.207.136", s, "2026-12-11"));
    assert.equal(k, guestKey("103.130.207.135", s, "2026-12-11"));
  });
  it("allows the daily number per network and stops at the overall cap", () => {
    assert.deepEqual(guestDecision(0, 0), { ok: true });
    assert.deepEqual(guestDecision(GUEST_PER_DAY, 0), { ok: false, code: "GUEST_LIMIT" });
    assert.deepEqual(guestDecision(0, GUEST_TOTAL_PER_DAY), { ok: false, code: "GUEST_BUSY" });
  });
});
