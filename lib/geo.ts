/**
 * Centre point of an SVG outline made of straight lines ("M x y L x y ... Z", one or more rings), used to pin the map's
 * labels and dots. It takes the area-weighted centroid of the largest ring, so a district with a small separate piece
 * is labelled on its main body.
 */
export function centroid(d: string): [number, number] {
  let best: [number, number] = [0, 0];
  let bestArea = -1;
  for (const ring of d.split("M").filter(Boolean)) {
    const pts = ring
      .replace(/Z/g, "")
      .split("L")
      .map((p) => p.trim().split(/\s+/).map(Number))
      .filter((p) => p.length === 2 && p.every(Number.isFinite));
    if (pts.length < 3) continue;
    let a = 0;
    let cx = 0;
    let cy = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[(i + 1) % pts.length];
      const cross = x0 * y1 - x1 * y0;
      a += cross;
      cx += (x0 + x1) * cross;
      cy += (y0 + y1) * cross;
    }
    const area = Math.abs(a / 2);
    if (area > bestArea && a !== 0) {
      bestArea = area;
      best = [cx / (3 * a), cy / (3 * a)];
    }
  }
  return best;
}
