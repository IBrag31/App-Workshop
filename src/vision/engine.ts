import type { Page } from "tesseract.js";
import files from "./resources.json";
const cacheName = "workshop-vision-v7-1";
const root = new URL(import.meta.env.BASE_URL + "vision/v7-1/", location.href)
  .href;
export const size = files.reduce((sum, f) => sum + f.bytes, 0);
export async function installed() {
  if (
    !window.isSecureContext ||
    !window.caches ||
    !window.Worker ||
    !window.WebAssembly
  )
    throw Error("Navigateur incompatible avec le moteur local.");
  if (import.meta.env.PROD && !navigator.serviceWorker?.controller)
    throw Error(
      "Fermez puis rouvrez Workshop en ligne pour activer le mode hors connexion.",
    );
  const cache = await caches.open(cacheName);
  const entries = new Set((await cache.keys()).map((k) => k.url));
  return files.every((f) => entries.has(root + f.name));
}
export async function install(
  signal: AbortSignal,
  progress: (n: number) => void,
) {
  const cache = await caches.open(cacheName);
  let received = 0;
  for (const file of files) {
    signal.throwIfAborted();
    const url = root + file.name;
    let cached = await cache.match(url);
    const response =
      cached ??
      (await fetch(url + "?install=1", {
        signal,
        cache: "no-store",
        credentials: "omit",
      }));
    if (!response.ok)
      throw Error("Ressource indisponible. Réessayez en ligne.");
    const data = await response.arrayBuffer();
    const digest = await crypto.subtle.digest("SHA-256", data);
    if (
      Array.from(new Uint8Array(digest), (n) =>
        n.toString(16).padStart(2, "0"),
      ).join("") !== file.sha
    ) {
      await cache.delete(url);
      throw Error("Ressource incomplète. Relancez le téléchargement.");
    }
    signal.throwIfAborted();
    if (!cached)
      await cache.put(
        url,
        new Response(data, {
          headers: {
            "Content-Type": file.name.endsWith(".js")
              ? "application/javascript"
              : "application/octet-stream",
          },
        }),
      );
    received += data.byteLength;
    progress(received);
  }
}
export const languages = ["eng+fra+deu", "fra", "eng", "deu"] as const;
export type Language = (typeof languages)[number];
type Report = (step: string, ratio?: number) => void;
// Protocole du worker Tesseract.js 7.0.0, piloté directement pour pouvoir
// interrompre aussi le chargement du WASM et l'initialisation des modèles.
export class Engine {
  private worker?: Worker;
  private language?: Language;
  private reject?: (err: Error) => void;
  private timer?: number;
  stop() {
    clearTimeout(this.timer);
    this.worker?.terminate();
    this.worker = undefined;
    this.language = undefined;
    this.reject?.(new DOMException("Analyse annulée", "AbortError"));
  }
  private request<T = unknown>(
    action: string,
    payload: unknown,
    progress?: (p: number) => void,
  ) {
    const worker = this.worker!;
    return new Promise<T>((resolve, reject) => {
      const jobId = crypto.randomUUID();
      const timeout = setTimeout(() => {
        fail(
          Error(
            "Moteur sans réponse. Réduisez le cadrage ou choisissez une seule langue.",
          ),
        );
        this.stop();
      }, 90000);
      const end = () => {
        clearTimeout(timeout);
        this.reject = undefined;
        worker.onmessage = null;
        worker.onerror = null;
      };
      const fail = (e: Error) => {
        end();
        reject(e);
      };
      this.reject = fail;
      worker.onerror = (e) => {
        e.preventDefault();
        fail(
          Error(
            "Impossible de charger le moteur local. Vérifiez son installation.",
          ),
        );
      };
      worker.onmessage = ({ data: m }) => {
        if (m.jobId !== jobId) return;
        if (m.status === "progress") {
          if (m.data.status === "recognizing text") progress?.(m.data.progress);
          return;
        }
        if (m.status === "reject") {
          fail(
            Error(
              "Le moteur ne peut pas lire cette image. Essayez un autre cadrage.",
            ),
          );
          return;
        }
        end();
        resolve(m.data);
      };
      worker.postMessage({ workerId: "vision", jobId, action, payload });
    });
  }
  async start(language: Language, report: Report) {
    clearTimeout(this.timer);
    if (this.worker && this.language === language) return;
    this.stop();
    report("Initialisation du moteur");
    this.worker = new Worker(root + files[0].name);
    await this.request("load", {
      options: { lstmOnly: true, corePath: root + files[1].name },
    });
    await this.request("loadLanguage", {
      langs: language,
      options: {
        langPath: root.slice(0, -1),
        gzip: false,
        lstmOnly: true,
        cacheMethod: "none",
      },
    });
    await this.request("initialize", {
      langs: language,
      oem: 1,
      config: { load_system_dawg: "0", load_freq_dawg: "0" },
    });
    this.language = language;
  }
  async recognize(
    image: Uint8Array,
    report: Report,
    mode = "6",
    whitelist = "",
    label = "Reconnaissance des caractères",
  ) {
    const step = label;
    report(step, 0);
    const page = await this.request<Page>(
      "recognize",
      {
        image,
        options: {
          tessedit_pageseg_mode: mode,
          tessedit_char_whitelist: whitelist,
          user_defined_dpi: "300",
          preserve_interword_spaces: "1",
        },
        output: { text: true, blocks: true },
      },
      (p) => report(step, p),
    );
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.stop(), 60000);
    return page;
  }
}
export function extract(page: Page) {
  return (page.blocks ?? []).flatMap((b) =>
    b.paragraphs.flatMap((p) =>
      p.lines.map((l) => ({
        text: l.text.trim(),
        confidence: l.confidence,
        box: l.bbox,
        characters: l.words.flatMap((w) =>
          (w.symbols ?? []).map((s) => ({
            text: s.text,
            confidence: s.confidence,
            box: s.bbox,
          })),
        ),
      })),
    ),
  );
}
