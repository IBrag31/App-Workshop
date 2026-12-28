export const full = { left: 0, top: 0, right: 100, bottom: 100 };
export type Crop = typeof full;
export function decode(src: string) {
  const img = new Image();
  img.src = src;
  return img.decode().then(() => img);
}
export function source(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(Error("Lecture du fichier impossible."));
    r.readAsDataURL(file);
  });
}
export function render(
  img: HTMLImageElement,
  angle: number,
  crop: Crop,
  max: number,
  upscale = false,
  zoom = 1,
) {
  const canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const w = img.naturalWidth,
    h = img.naturalHeight;
  const radians = (angle * Math.PI) / 180;
  const cos = Math.abs(Math.cos(radians)),
    sin = Math.abs(Math.sin(radians));
  const width = w * cos + h * sin,
    height = w * sin + h * cos;
  const cw = (width * (crop.right - crop.left)) / 100 / zoom,
    ch = (height * (crop.bottom - crop.top)) / 100 / zoom;
  const scale = Math.min(max / Math.max(cw, ch), upscale ? 2 : 1);
  canvas.width = Math.max(1, Math.round(cw * scale));
  canvas.height = Math.max(1, Math.round(ch * scale));
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.scale(scale, scale);
  ctx.translate(
    cw / 2 + width * (0.5 - (crop.left + crop.right) / 200),
    ch / 2 + height * (0.5 - (crop.top + crop.bottom) / 200),
  );
  ctx.rotate(radians);
  ctx.drawImage(img, -w / 2, -h / 2);
  return canvas;
}
export const pause = () => new Promise<void>((r) => setTimeout(r, 0));
export async function prepare(canvas: HTMLCanvasElement, signal: AbortSignal) {
  const ctx = canvas.getContext("2d")!,
    { width: w, height: h } = canvas;
  const pixels = ctx.getImageData(0, 0, w, h),
    a = pixels.data;
  const gray = new Uint8Array(w * h),
    hist = new Uint32Array(256);
  for (let i = 0; i < gray.length; i++) {
    const j = i * 4;
    const v = (77 * a[j] + 150 * a[j + 1] + 29 * a[j + 2]) >> 8;
    gray[i] = v;
    hist[v]++;
  }
  await pause();
  signal.throwIfAborted();
  function quantile(q: number) {
    let n = 0;
    for (let i = 0; i < 256; i++) {
      n += hist[i];
      if (n >= q * gray.length) return i;
    }
    return 255;
  }
  const low = quantile(0.015),
    high = quantile(0.985),
    span = Math.max(40, high - low),
    invert = quantile(0.5) < (low + high) / 2;
  // Filtre léger à cinq points. Les contours conservent le poids principal.
  for (let y = 0; y < h; y++) {
    if (y % 300 === 0) {
      await pause();
      signal.throwIfAborted();
    }
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let g = gray[i];
      if (x && y && x < w - 1 && y < h - 1)
        g =
          (8 * g + gray[i - 1] + gray[i + 1] + gray[i - w] + gray[i + w]) / 12;
      const v = (255 * (g - low)) / span;
      a[i * 4] = a[i * 4 + 1] = a[i * 4 + 2] = invert ? 255 - v : v;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return async () => {
    // Seuil d’Otsu sur la luminance corrigée.
    const counts = new Uint32Array(256);
    let total = 0;
    for (let i = 0; i < a.length; i += 4) {
      counts[a[i]]++;
      total += a[i];
    }
    let count = 0,
      sum = 0,
      best = 0,
      threshold = 127;
    for (let i = 0; i < 255; i++) {
      count += counts[i];
      sum += i * counts[i];
      const other = w * h - count;
      if (!count || !other) continue;
      const score = count * other * (sum / count - (total - sum) / other) ** 2;
      if (score > best) {
        best = score;
        threshold = i;
      }
    }
    for (let i = 0; i < a.length; i += 4)
      a[i] = a[i + 1] = a[i + 2] = a[i] > threshold ? 255 : 0;
    ctx.putImageData(pixels, 0, 0);
    return png(canvas);
  };
}
export async function png(c: HTMLCanvasElement) {
  const blob = await new Promise<Blob>((ok, no) =>
    c.toBlob((b) => (b ? ok(b) : no(Error("Image trop grande."))), "image/png"),
  );
  return new Uint8Array(await blob.arrayBuffer());
}
