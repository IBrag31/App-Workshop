import { Engine, extract } from "./engine";
import { prepare, png } from "./image";
import type { Scan } from "./scan";
type Line = Scan["lines"][number];
const technical =
  /\b(?=[A-Z0-9.\/-]*[A-Z])(?=[A-Z0-9.\/-]*\d)[A-Z0-9.\/-]{6,}/i;
const suffix = /[A-Z0-9]\/\d{2,}\b/i;
export function suspect(l: Line) {
  return (
    (l.confidence ?? 0) < 80 ||
    l.characters.some((c) => (c.confidence ?? 100) < 65) ||
    /[a-z0-9]{3,}\/(?!\d{2,}\b)/i.test(l.text)
  );
}
// Couverture des lignes, lisibilité et présence de fragments techniques.
// Les textes restent des lectures intégrales, sans substitution de caractères.
type Reading = {
  text: string;
  confidence: number;
  lines: Line[];
  engine: string;
};
function quality({ lines }: Reading) {
  return lines.reduce((score, l) => {
    const n = l.text.replace(/[^a-z0-9]/gi, "").length;
    if (n < 3) return score;
    return (
      score +
      (Math.min(n, 24) * (l.confidence ?? 0)) / 100 +
      (technical.test(l.text) ? 14 : 0) +
      (suffix.test(l.text) ? 5 : 0) -
      (suspect(l) ? 2 : 0)
    );
  }, 0);
}
function strip(c: HTMLCanvasElement, l: Line) {
  const { x0, y0, x1, y1 } = l.box,
    w = x1 - x0,
    h = y1 - y0;
  const scale = Math.min(3, 2600 / Math.max(1, w), 110 / Math.max(1, h));
  const out = document.createElement("canvas");
  out.width = Math.ceil(w * scale) + 32;
  out.height = Math.ceil(h * scale) + 32;
  const ctx = out.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(
    c,
    x0 - 2,
    y0 - 2,
    w + 4,
    h + 4,
    16,
    16,
    (w + 4) * scale,
    (h + 4) * scale,
  );
  return out;
}
export async function readPlate(
  engine: Engine,
  c: HTMLCanvasElement,
  signal: AbortSignal,
  stage: (s: string, n?: number) => void,
  prior?: Scan,
) {
  const passes: NonNullable<Scan["passes"]> = [];
  async function run(
    bytes: Uint8Array,
    label: string,
    mode: string,
    chars = "",
    line?: string,
  ) {
    signal.throwIfAborted();
    const start = performance.now();
    const page = await engine.recognize(bytes, stage, mode, chars, label);
    passes.push({
      label,
      text: page.text,
      confidence: page.text.trim() ? page.confidence : null,
      ms: Math.round(performance.now() - start),
      line,
      chosen: false,
    });
    return {
      text: page.text,
      confidence: page.confidence,
      lines: extract(page),
      engine: "Tesseract.js 7.0.0 · " + page.version,
    };
  }
  const original = prior ? await png(c) : null;
  const { binary, uneven } = await prepare(c, signal);
  // Les réglages de l’image sont figés sur la page de résultat.
  // Réutiliser les lectures complètes déjà obtenues pour cette même région.
  if (prior)
    passes.push(
      ...(prior.passes ?? [])
        .filter((p) => !p.line)
        .map((p) => ({ ...p, ms: 0 })),
    );
  let page: Reading = prior
    ? {
        text: prior.raw,
        lines: prior.lines,
        confidence: prior.confidence ?? 0,
        engine: prior.engine,
      }
    : await run(await png(c), "Contraste et niveaux de gris", "6");
  let chosen = Math.max(
      0,
      passes.findIndex((p) => p.chosen),
    ),
    bw = prior?.transform.binary ?? false;
  const weak =
    uneven ||
    page.text.trim().replace(/\s/g, "").length < 22 ||
    page.confidence < 78 ||
    !technical.test(page.text) ||
    page.lines.some((l) => technical.test(l.text) && suspect(l));
  const compare = (alt: Reading, isBinary: boolean) => {
    if (
      alt.text.trim() &&
      (!page.text.trim() || quality(alt) > quality(page))
    ) {
      page = alt;
      chosen = passes.length - 1;
      bw = isBinary;
    }
  };
  if ((prior || weak) && passes.length < 2) {
    const gray = c.getContext("2d")!;
    const saved = prior ? gray.getImageData(0, 0, c.width, c.height) : null;
    compare(
      await run(await binary(), "Seuil local · zones dispersées", "11"),
      true,
    );
    if (saved) gray.putImageData(saved, 0, 0);
  }
  if (original) {
    if (passes.length < 3)
      compare(await run(original, "Couleur · zones dispersées", "11"), false);
    const candidates = page.lines.filter(
      (l) =>
        (technical.test(l.text) ||
          /\d{3,}/.test(l.text) ||
          (suspect(l) && /\d/.test(l.text))) &&
        l.box.x1 > l.box.x0 &&
        l.box.y1 > l.box.y0,
    );
    const priority = (l: Line) =>
      Number(technical.test(l.text)) * 3 +
      Number(l.text.includes("/")) * 4 +
      Number(suspect(l)) * 2;
    for (const l of candidates
      .sort((a, b) => priority(b) - priority(a))
      .slice(0, 2)) {
      const bytes = await png(strip(c, l));
      const numeric = /^[\d\s.,/:-]+$/.test(l.text);
      await run(
        bytes,
        "Ligne agrandie · " + (numeric ? "chiffres" : "alphanumérique"),
        "7",
        numeric
          ? "0123456789.,/:-"
          : "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-./: ",
        l.text,
      );
      const slash = l.characters.findIndex((v) => v.text === "/");
      if (
        slash > 0 &&
        technical.test(l.text) &&
        slash < l.characters.length - 1
      ) {
        const tail = l.characters
          .slice(slash + 1, slash + 5)
          .filter((v, i, a) =>
            a
              .slice(0, i + 1)
              .every(
                (c, j) =>
                  c.box.x0 - l.characters[slash + j].box.x1 <
                  (l.box.y1 - l.box.y0) * 0.4,
              ),
          );
        if (tail.length && tail[0].box.x0 < l.box.x1) {
          const zone = {
            ...l,
            box: {
              ...l.box,
              x0: tail[0].box.x0,
              x1: tail[tail.length - 1].box.x1,
            },
          };
          await run(
            await png(strip(c, zone)),
            "Hypothèse numérique après /",
            "8",
            "0123456789",
            l.text,
          );
        }
      }
    }
  }
  passes.forEach((v, i) => (v.chosen = i === chosen));
  return { page, bw, passes };
}
