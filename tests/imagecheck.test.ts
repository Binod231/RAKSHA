import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { assess, measure } from "../lib/imagecheck";

const W = 64;
const H = 64;
const flat = (v: number) => new Uint8Array(W * H).fill(v);
/** black and white stripes: lots of sharp edges, like printed text */
const stripes = () => Uint8Array.from({ length: W * H }, (_, i) => (Math.floor((i % W) / 2) % 2 ? 240 : 30));
/** the same stripes smeared together */
const smeared = () => {
  const s = stripes();
  const out = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let t = 0, n = 0;
    for (let dx = -9; dx <= 9; dx++) { const xx = x + dx; if (xx >= 0 && xx < W) { t += s[y * W + xx]; n++; } }
    out[y * W + x] = t / n;
  }
  return out;
};

describe("photo check", () => {
  it("a sharp, well lit page has no issue", () => assert.deepEqual(assess(stripes(), W, H, 3000), []));
  it("a dark photo is flagged dark", () => assert.ok(assess(flat(20), W, H, 3000).includes("dark")));
  it("a bright white page is not called dark", () => assert.ok(!assess(flat(245), W, H, 3000).includes("dark")));
  it("a smeared photo is flagged blurry and a sharp one is not", () => {
    assert.ok(assess(smeared(), W, H, 3000).includes("blurry"));
    assert.ok(!assess(stripes(), W, H, 3000).includes("blurry"));
    assert.ok(measure(stripes(), W, H).sharpness > measure(smeared(), W, H).sharpness);
  });
  it("a small photo is flagged small", () => assert.ok(assess(stripes(), W, H, 640).includes("small")));
});
