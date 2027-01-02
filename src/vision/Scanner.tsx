import { viewport } from "../viewport";
import { useEffect, useRef, useState } from "react";
import {
  ScanLine,
  ShieldCheck,
  Copy,
  Camera,
  Plus,
  ChevronLeft,
  Download,
  Link2,
  RefreshCw,
} from "lucide-react";
import type { Device } from "../model";
import { type Attachment, type Scan, scanSchema } from "./scan";
import {
  Engine,
  install,
  installed,
  size,
  languages,
  type Language,
} from "./engine";
import { CameraPanel } from "./Camera";
import { Editor, initial } from "./Editor";
import { decode, render, prepare, png, pause, full } from "./image";
import { region } from "./geometry";
import { readPlate, suspect } from "./adaptive";
import "./vision.css";

type Props = {
  target?: Device;
  devices?: Device[];
  back?: () => void;
  manual?: () => void;
  attach: (photo: Attachment, device?: Device) => void;
  activate?: () => void;
};
const mb = (n: number) =>
  (n / 1e6).toLocaleString("fr", { maximumFractionDigits: 2 }) + " Mo";
const score = (n: number | null) => (n === null ? "—" : Math.round(n) + " %");
export function Scanner({
  target,
  devices = [],
  back,
  manual,
  attach,
  activate,
}: Props) {
  const [img, image] = useState<HTMLImageElement>(),
    [frame, change] = useState(initial);
  const [language, setLanguage] = useState<Language>(languages[0]);
  const [result, setResult] = useState<Scan>(),
    [choose, select] = useState(""),
    [copied, notice] = useState("");
  const [state, status] = useState("Vérification…"),
    [error, fail] = useState(""),
    [step, report] = useState(""),
    [ratio, progress] = useState<number>();
  const [engine] = useState(() => new Engine());
  const active = useRef<AbortController | null>(null);
  const large = useRef<HTMLDialogElement>(null);
  const [detail, showDetail] = useState(false);
  const [view, setView] = useState("");
  const editor = useRef<HTMLTextAreaElement>(null);
  const ready = state === "Prêt",
    busy = !!step;
  const photos = target?.pictures.filter(
    (p) => p.kind === "Plaque signalétique" || p.scans?.length,
  );
  async function check() {
    if (active.current) return;
    try {
      const ok = await installed();
      if (!active.current) status(ok ? "Prêt" : "Non installé");
    } catch {
      status("Indisponible");
    }
  }
  function cancel() {
    active.current?.abort();
    active.current = null;
    engine.stop();
    report("");
    progress(undefined);
  }
  useEffect(() => {
    check();
    const resume = () => {
      if (!document.hidden) check();
    };
    window.addEventListener("pageshow", resume);
    document.addEventListener("visibilitychange", resume);
    navigator.serviceWorker?.addEventListener("controllerchange", check);
    return () => {
      navigator.serviceWorker?.removeEventListener("controllerchange", check);
      window.removeEventListener("pageshow", resume);
      document.removeEventListener("visibilitychange", resume);
      cancel();
    };
  }, []);
  async function download() {
    if (active.current) return;
    const task = new AbortController();
    active.current = task;
    fail("");
    status("Téléchargement en cours");
    report("Téléchargement en cours");
    progress(0);
    try {
      await install(task.signal, (n) => progress(n / size));
      if (!task.signal.aborted)
        status((await installed()) ? "Prêt" : "Indisponible");
    } catch {
      if (!task.signal.aborted) {
        status("Indisponible");
        fail(
          "Téléchargement interrompu. Vérifiez la connexion et l’espace disponible, puis réessayez.",
        );
      }
    } finally {
      if (active.current === task) {
        active.current = null;
        report("");
        progress(undefined);
      }
    }
  }
  function reset() {
    if (result && !confirm("Quitter ce résultat sans l’enregistrer ?")) return;
    cancel();
    image(undefined);
    setResult(undefined);
    change(initial);
    notice("");
    fail("");
    select("");
    check();
  }
  async function receive(src: string, crop = full) {
    fail("");
    try {
      const photo = await decode(src);
      if (!photo.naturalWidth) throw Error();
      image(photo);
      change({ ...initial, crop });
      viewport().scrollTo(0, 0);
    } catch {
      fail("Impossible de décoder cette image. Importez un JPEG ou un PNG.");
    }
  }
  async function analyse(deep = false) {
    if (!img || active.current) return;
    const task = new AbortController();
    active.current = task;
    const { signal } = task;
    const started = performance.now();
    const stage = (label: string, value?: number) => {
      signal.throwIfAborted();
      report(label);
      progress(value);
    };
    fail("");
    notice("");
    try {
      if (!(await installed())) {
        status("Non installé");
        throw Error("Ressources manquantes. Réinstallez le moteur en ligne.");
      }
      signal.throwIfAborted();
      stage("Préparation de l’image");
      viewport().scrollTo(0, 0);
      await pause();
      const c = region(img, frame);
      if (Math.min(c.width, c.height) < 24)
        throw Error("Zone trop petite. Élargissez le cadre.");
      const thumb = document.createElement("canvas");
      thumb.width = Math.min(1000, c.width);
      thumb.height = Math.max(
        1,
        Math.round((c.height * thumb.width) / c.width),
      );
      thumb.getContext("2d")!.drawImage(c, 0, 0, thumb.width, thumb.height);
      setView(thumb.toDataURL("image/jpeg", 0.94));
      signal.throwIfAborted();
      await engine.start(language, stage);
      const { page, bw, passes } = await readPlate(
        engine,
        c,
        signal,
        stage,
        deep ? result : undefined,
      );
      stage("Finalisation");
      await pause();
      signal.throwIfAborted();
      const scan = scanSchema.parse({
        id: crypto.randomUUID(),
        version: 1,
        deviceId: target?.id ?? null,
        at: new Date().toISOString(),
        engine: page.engine,
        language,
        raw: page.text,
        corrected:
          result && result.raw !== result.corrected
            ? result.corrected
            : page.text,
        passes,
        lines: page.lines,
        confidence: page.text.trim() ? page.confidence : null,
        state: page.text.trim() ? "complete" : "empty",
        durationMs: Math.round(performance.now() - started),
        transform: { ...frame, width: c.width, height: c.height, binary: bw },
      });
      setResult(scan);
    } catch (e) {
      if (!signal.aborted) {
        engine.stop();
        fail(
          e instanceof Error && e.name !== "ZodError"
            ? e.message
            : "Lecture impossible. Essayez une autre photo.",
        );
        if (!(await installed().catch(() => false))) status("Indisponible");
      }
    } finally {
      if (active.current === task) {
        active.current = null;
        report("");
        progress(undefined);
      }
    }
  }
  function send(d?: Device) {
    if (!img || !result) return;
    engine.stop();
    attach(
      {
        src: img.src,
        thumb: render(img, 0, full, 220).toDataURL("image/jpeg", 0.8),
        scan: result,
      },
      d,
    );
  }
  const selected = devices.find((d) => d.id === choose);
  const uncertain = result?.lines.filter(
    (l) =>
      suspect(l) ||
      result.passes?.some((p) => {
        if (p.line !== l.text || !p.text.trim()) return false;
        const source = p.label.startsWith("Hypothèse")
          ? l.text.split("/")[1]?.trim().split(/\s/)[0]
          : l.text;
        return source?.replace(/\s/g, "") !== p.text.replace(/\s/g, "");
      }),
  );
  return (
    <div className="vision">
      {back && (
        <div className="line">
          <button
            className="round"
            aria-label="Retour à la fiche"
            onClick={() => {
              if (!result || confirm("Quitter sans associer ce résultat ?"))
                back();
            }}
          >
            <ChevronLeft />
          </button>
          <h2>Workshop Vision</h2>
        </div>
      )}
      <p className="private">
        <ShieldCheck size={18} />
        Traitement local · Aucune photo envoyée
      </p>
      {error && <p role="alert">{error}</p>}
      {busy ? (
        <section className="processing" role="status">
          <h2>{step}</h2>
          <progress max="1" value={ratio} />
          {ratio != null && <p>{Math.round(ratio * 100)} %</p>}
          <button
            onClick={() => {
              cancel();
              check();
            }}
          >
            Annuler
          </button>
        </section>
      ) : result && img ? (
        <section className="reading">
          <h2>Résultat de lecture</h2>
          <button
            className="expand"
            onClick={() => large.current?.showModal()}
            aria-label="Agrandir la photographie"
          >
            <img src={view} alt="Zone analysée" />
          </button>
          <dialog className="original" ref={large}>
            <div className="line">
              <button onClick={() => showDetail(!detail)}>
                {detail ? "Vue entière" : "Zoom ×2"}
              </button>
              <button onClick={() => large.current?.close()}>Fermer</button>
            </div>
            <div>
              <img
                style={{ width: detail ? "200%" : "100%", maxWidth: "none" }}
                src={img.src}
                alt="Plaque originale"
              />
            </div>
          </dialog>
          <div className="line">
            <b>Confiance · {score(result.confidence)}</b>
            <small>{(result.durationMs / 1000).toFixed(2)} s</small>
          </div>
          <p>
            {result.state === "empty"
              ? "Aucun texte détecté. Essayez une photo plus nette ou saisissez le texte."
              : "Vérifiez les références et leurs suffixes. Le score ne garantit pas leur exactitude."}
          </p>
          {(!!uncertain?.length || (result.confidence ?? 0) < 80) && (
            <p className="warning">
              Lecture incertaine · Comparez les lettres et chiffres avec la
              photo, notamment après une barre oblique.
            </p>
          )}
          <label>
            Texte reconnu · modifiable
            <textarea
              ref={editor}
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="off"
              rows={5}
              value={result.corrected}
              onChange={(e) => {
                setResult({ ...result, corrected: e.target.value });
                notice("");
              }}
            />
          </label>
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(result.corrected);
                notice("Texte copié");
              } catch {
                editor.current?.select();
                notice("Choisissez Copier dans le menu de sélection.");
              }
            }}
          >
            <Copy />
            Copier le texte
          </button>
          <small role="status">{copied}</small>
          <button onClick={() => analyse(true)}>
            <ScanLine />
            Améliorer la lecture
          </button>
          <small>Vos corrections sont conservées.</small>
          {activate ? (
            <button className="primary" onClick={activate}>
              Ouvrir mon atelier pour enregistrer
            </button>
          ) : target ? (
            <button className="primary" onClick={() => send(target)}>
              <Link2 />
              Associer à {target.type} {target.brand}
            </button>
          ) : (
            <>
              <button className="primary" onClick={() => send()}>
                <Plus />
                Créer un dossier
              </button>
              <label>
                Appareil existant
                <select value={choose} onChange={(e) => select(e.target.value)}>
                  <option value="">Choisir dans le Garage</option>
                  {devices.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.type} {d.brand} · {d.ref || d.serial || d.id}
                    </option>
                  ))}
                </select>
              </label>
              <button disabled={!selected} onClick={() => send(selected)}>
                <Link2 />
                Associer à un appareil existant
              </button>
            </>
          )}
          <p>Validez ensuite avec Enregistrer dans la fiche.</p>
          <details>
            <summary>Texte OCR brut</summary>
            <pre>{result.raw || "—"}</pre>
          </details>
          {!!uncertain?.length && (
            <details>
              <summary>Lignes à vérifier · {uncertain.length}</summary>
              <small>
                Comparez O et 0, I, l et 1, S et 5, B et 8, Z et 2, ainsi que le
                4 et les signes de ponctuation. Les propositions restent à
                valider sur la photo.
              </small>
              {uncertain.map((l, i) => (
                <p key={i}>
                  {l.text} · {score(l.confidence)}
                </p>
              ))}
            </details>
          )}

          <details>
            <summary>Passes OCR · {result.passes?.length}</summary>
            {result.passes?.map((pass, i) => (
              <div key={i}>
                <p>
                  {pass.label} {pass.chosen ? "· retenue" : ""} ·{" "}
                  {score(pass.confidence)} ·{" "}
                  {pass.ms ? pass.ms + " ms" : "réutilisée"}
                </p>
                {pass.line && <small>Source · {pass.line}</small>}
                <pre>{pass.text || "—"}</pre>
              </div>
            ))}
          </details>
          <details>
            <summary>Informations techniques</summary>
            <p>
              {result.engine} · {result.language} · {result.transform.width} ×{" "}
              {result.transform.height} px
            </p>
          </details>
          <button
            onClick={() => {
              if (
                result.raw === result.corrected ||
                confirm("Abandonner les corrections et reprendre le cadrage ?")
              ) {
                setResult(undefined);
                viewport().scrollTo(0, 0);
              }
            }}
          >
            <RefreshCw />
            Relancer l’analyse
          </button>
          <button onClick={reset}>
            <Camera />
            Reprendre une photo
          </button>
        </section>
      ) : img ? (
        <section>
          <h2>Préparer la plaque</h2>
          <Editor img={img} frame={frame} change={change} />
          <label>
            Langue de lecture
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
            >
              {languages.map((l, i) => (
                <option value={l} key={l}>
                  {
                    [
                      "Multilingue · EN / FR / DE",
                      "Français",
                      "Anglais",
                      "Allemand",
                    ][i]
                  }
                </option>
              ))}
            </select>
          </label>
          {ready && (
            <button className="primary" onClick={() => analyse()}>
              <ScanLine />
              Valider et analyser
            </button>
          )}
          <button onClick={reset}>
            <Camera />
            Reprendre une photo
          </button>
        </section>
      ) : (
        <>
          <CameraPanel manual={manual ?? back} receive={receive} />
          {!!photos?.length && (
            <section>
              <h2>Plaques du dossier</h2>
              {photos.map((pic, i) => (
                <button key={i} onClick={() => receive(pic.src)}>
                  <img className="mini" src={pic.thumb} alt="" />
                  Analyser la plaque {i + 1}
                </button>
              ))}
            </section>
          )}
        </>
      )}
      {!result && !busy && (
        <section className="engine">
          <div className="line">
            <b>Moteur OCR</b>
            <span>{state}</span>
          </div>
          <p>Français, anglais, allemand · {mb(size)}</p>
          {!ready ? (
            <>
              <button className="primary" onClick={download}>
                <Download />
                Installer le moteur
              </button>
              <small>
                Connexion requise pour le premier téléchargement. Si le stockage
                est purgé, réinstallez les ressources.
              </small>
            </>
          ) : (
            <small>Ressources présentes dans le cache local.</small>
          )}
        </section>
      )}
    </div>
  );
}
