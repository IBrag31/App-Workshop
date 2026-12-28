import { render, full as fullCrop, type Crop } from "./image";
export type Point = { x: number; y: number };
export type Frame = {
  crop: Crop;
  angle: number;
  zoom: number;
  points?: Point[];
};
export function corners({ left: l, top: t, right: r, bottom: b }: Crop) {
  return [
    { x: l, y: t },
    { x: r, y: t },
    { x: r, y: b },
    { x: l, y: b },
  ];
}
export function valid(points: Point[]) {
  return points.every(({ x, y }, i) => {
    const a = points[(i + 1) % 4],
      b = points[(i + 2) % 4];
    return (
      (a.x - x) * (b.y - y) - (a.y - y) * (b.x - x) > 25 &&
      Math.hypot(a.x - x, a.y - y) > 4
    );
  });
}
// Homographie du carré unité vers les quatre coins ordonnés.
function projection([a, b, c, d]: Point[]) {
  const u = b.x - c.x,
    v = d.x - c.x,
    w = b.y - c.y,
    z = d.y - c.y;
  const x = a.x - b.x + c.x - d.x,
    y = a.y - b.y + c.y - d.y;
  const g = (x * z - y * v) / (u * z - v * w),
    h = (y * u - x * w) / (u * z - v * w);
  return {
    a,
    g,
    h,
    xx: b.x * (1 + g) - a.x,
    xy: d.x * (1 + h) - a.x,
    yx: b.y * (1 + g) - a.y,
    yy: d.y * (1 + h) - a.y,
  };
}
export function region(img: HTMLImageElement, f: Frame, preview = false) {
  const cap = preview
    ? 1000
    : Math.min(3400, Math.max(2300, img.naturalWidth, img.naturalHeight));
  if (!f.points) return render(img, f.angle, f.crop, cap, !preview, f.zoom);
  const p = f.points;
  const rect = {
    left: Math.min(...p.map((v) => v.x)),
    right: Math.max(...p.map((v) => v.x)),
    top: Math.min(...p.map((v) => v.y)),
    bottom: Math.max(...p.map((v) => v.y)),
  };
  const src = render(img, f.angle, rect, preview ? 1300 : 3800);
  const W = src.width,
    H = src.height;
  const q = p.map((v) => ({
    x: ((v.x - rect.left) * W) / (rect.right - rect.left),
    y: ((v.y - rect.top) * H) / (rect.bottom - rect.top),
  }));
  const { a, g, h, xx, xy, yx, yy } = projection(q);
  const edge = (i: number, j: number) =>
    Math.hypot(q[i].x - q[j].x, q[i].y - q[j].y);
  const width = Math.max(edge(0, 1), edge(2, 3)) / f.zoom,
    height = Math.max(edge(1, 2), edge(3, 0)) / f.zoom;
  const scale = Math.min(cap / Math.max(width, height), preview ? 1 : 2);
  const out = document.createElement("canvas"),
    ctx = out.getContext("2d", { willReadFrequently: true })!;
  const w = (out.width = Math.max(1, Math.round(width * scale))),
    k = (out.height = Math.max(1, Math.round(height * scale)));
  const pixels = src.getContext("2d")!.getImageData(0, 0, W, H).data;
  const data = ctx.createImageData(w, k),
    dst = data.data;
  for (let j = 0, i = 0; j < k; j++) {
    const t = 0.5 + ((j + 0.5) / k - 0.5) / f.zoom;
    for (let l = 0; l < w; l++, i += 4) {
      const s = 0.5 + ((l + 0.5) / w - 0.5) / f.zoom,
        den = 1 + g * s + h * t;
      const x = Math.max(
          0,
          Math.min(W - 1, (a.x + xx * s + xy * t) / den - 0.5),
        ),
        y = Math.max(0, Math.min(H - 1, (a.y + yx * s + yy * t) / den - 0.5));
      const X = Math.floor(x),
        Y = Math.floor(y),
        dx = x - X,
        dy = y - Y;
      const r = X < W - 1 ? 4 : 0,
        b = Y < H - 1 ? 4 * W : 0;
      for (let n = 0; n < 3; n++) {
        const m = (Y * W + X) * 4 + n;
        dst[i + n] =
          (pixels[m] * (1 - dx) + pixels[m + r] * dx) * (1 - dy) +
          (pixels[m + b] * (1 - dx) + pixels[m + r + b] * dx) * dy;
      }
      dst[i + 3] = 255;
    }
  }
  ctx.putImageData(data, 0, 0);
  src.width = 0;
  return out;
}

// Projection des transitions verticales sur les lignes candidates.
// Ne proposer un angle que si le pic se détache du cadrage horizontal.
export function estimateTilt(img: HTMLImageElement, angle: number) {
  const c = render(img, angle, fullCrop, 700),
    w = c.width,
    h = c.height;
  const data = c.getContext("2d")!.getImageData(0, 0, w, h).data;
  const xs: number[] = [],
    ys: number[] = [];
  for (let y = 2; y < h - 2; y++)
    for (let x = 2; x < w - 2; x += 2) {
      const i = 4 * (y * w + x) + 1;
      if (Math.abs(data[i] - data[i - 4 * w]) > 48) {
        xs.push(x);
        ys.push(y);
      }
    }
  if (xs.length < 80) return 0;
  let best = 0,
    flat = 0,
    peak = 0;
  const bins = new Uint32Array(h + w);
  for (let step = -30; step <= 30; step++) {
    bins.fill(0);
    const slope = Math.tan((step * Math.PI) / 360);
    let score = 0;
    for (let i = 0; i < xs.length; i++) {
      const j = Math.round(ys[i] + w / 2 - xs[i] * slope);
      score += bins[j]++;
    }
    if (step === 0) flat = score;
    if (score > peak) {
      peak = score;
      best = step / 2;
    }
  }
  return peak > flat * 1.14 ? best : 0;
}

export function zoomOutline(points: Point[], zoom: number) {
  const { a, g, h, xx, xy, yx, yy } = projection(points);
  return corners(fullCrop)
    .map(({ x, y }) => {
      const u = 0.5 + (x / 100 - 0.5) / zoom,
        v = 0.5 + (y / 100 - 0.5) / zoom,
        den = 1 + u * g + v * h;
      return [
        (a.x + xx * u + xy * v) / den,
        (a.y + yx * u + yy * v) / den,
      ].join(",");
    })
    .join(" ");
}
