// Dithered 3D motifs for the profile images, on top of dither.js (same inks, same 4 px Bayer cells).
// Each shape is a field f(x, y) -> 0..2.2 that dither() turns into pixels; -1 means "nothing here".
const v3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
};
const rotX = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0], c * p[1] - s * p[2], s * p[1] + c * p[2]]; };
const rotY = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [c * p[0] + s * p[2], p[1], -s * p[0] + c * p[2]]; };
const rotZ = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [c * p[0] - s * p[1], s * p[0] + c * p[1], p[2]]; };

// Signed distance functions (object space, unit-ish sizes).
const sdSphere = (p, r) => v3.len(p) - r;
const sdTorus = (p, R, r) => Math.hypot(Math.hypot(p[0], p[2]) - R, p[1]) - r;
const smin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k); return b + (a - b) * h - k * h * (1 - h); };

// Orthographic raymarch of an SDF, lit from the upper left like the planets of the skill banners.
// Returns the ink value of a hit (0.55 in shadow .. 2.2 in the highlight) or -1 for a miss.
function raymarch(sdf, { cx, cy, scale, rx = 0, ry = 0, rz = 0, step = 1, ambient = 0.12 }) {
  const toObj = (p) => rotY(rotX(rotZ(p, -rz), -rx), -ry);
  const rd = toObj([0, 0, 1]);
  const L = toObj(v3.norm([-0.62, 0.62, -0.48]));
  const H = v3.norm(v3.add(L, v3.mul(rd, -1)));
  const e = 0.002;
  return (x, y) => {
    const ro = toObj([(x - cx) / scale, -(y - cy) / scale, -4]);
    let t = 0;
    for (let i = 0; i < 96; i++) {
      const p = v3.add(ro, v3.mul(rd, t));
      const d = sdf(p);
      if (d < 0.003) {
        const n = v3.norm([
          sdf([p[0] + e, p[1], p[2]]) - sdf([p[0] - e, p[1], p[2]]),
          sdf([p[0], p[1] + e, p[2]]) - sdf([p[0], p[1] - e, p[2]]),
          sdf([p[0], p[1], p[2] + e]) - sdf([p[0], p[1], p[2] - e]),
        ]);
        const dif = Math.max(0, v3.dot(n, L));
        const spec = Math.pow(Math.max(0, v3.dot(n, H)), 24);
        const s = ambient + (1 - ambient) * dif;
        return 0.55 + 1.45 * s + 0.6 * spec;
      }
      t += d * step;
      if (t > 9) break;
    }
    return -1;
  };
}

// A soft dithered halo around a circle (the glow outside the planets).
const halo = (x, y, cx, cy, R, k = 0.9, w = 0.17) => k * (1 - smooth(1, 1 + w, Math.hypot(x - cx, y - cy) / R));

// Pixel mosaic of an image: draws img into a w x h box with square cells and stepped rounded corners.
function pixelImage(ctx, img, x, y, size, cell = 4, radius = 0.225) {
  const n = Math.round(size / cell);
  const small = document.createElement("canvas"); small.width = n; small.height = n;
  const s = small.getContext("2d");
  s.imageSmoothingQuality = "high";
  s.drawImage(img, 0, 0, n, n);
  // stepped squircle mask, cell by cell
  const r = radius * n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const cxk = Math.min(i + 0.5, n - i - 0.5), cyk = Math.min(j + 0.5, n - j - 0.5);
    if (cxk < r && cyk < r && Math.hypot(r - cxk, r - cyk) > r) s.clearRect(i, j, 1, 1);
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, x, y, n * cell, n * cell);
}
