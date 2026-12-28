import { useState } from "react";
import { Plus, Camera, ImagePlus, Star, Trash2 } from "lucide-react";
import { type Device, kinds } from "./model";
type Pictures = Device["pictures"];
async function compress(file: File, kind: Pictures[number]["kind"]) {
  const image = new Image();
  image.src = URL.createObjectURL(file);
  try {
    await image.decode();
    function jpeg(max: number, quality: number) {
      const ratio = Math.min(
        1,
        max / Math.max(image.naturalWidth, image.naturalHeight),
      );
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
      canvas
        .getContext("2d")!
        .drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/jpeg", quality);
    }
    return {
      kind,
      src: kind === kinds[1] ? jpeg(2800, 0.94) : jpeg(1600, 0.83),
      thumb: jpeg(220, 0.76),
    };
  } finally {
    URL.revokeObjectURL(image.src);
  }
}
type Kind = Pictures[number]["kind"];
const caption = (k: Kind) => (k === "Panne" ? "Avant réparation" : k);
export function PicturesPanel({
  pics,
  readonly,
  change,
  busy,
  setBusy,
}: {
  pics: Pictures;
  readonly: boolean;
  change: (v: Pictures) => void;
  busy: boolean;
  setBusy: (b: boolean) => void;
}) {
  const [kind, pick] = useState<Kind>(kinds[0]),
    [zoom, view] = useState<number | null>(null),
    [adding, choose] = useState(false);
  const current = zoom === null ? null : pics[zoom];
  function main(i: number, list = pics) {
    change(list.map((p, j) => ({ ...p, main: i === j })));
  }
  async function upload(file?: File) {
    if (!file) return;
    choose(false);
    setBusy(true);
    try {
      const photo = await compress(file, kind);
      const list = [...pics, { ...photo, main: false }];
      if (kind === kinds[0] || !pics.length) main(pics.length, list);
      else change(list);
    } catch {
      alert(
        "Image illisible. Importez un fichier JPEG ou PNG depuis la photothèque.",
      );
    } finally {
      setBusy(false);
    }
  }
  const actions = (
    <div className="uploads">
      {["Photographier", "Importer depuis la photothèque"].map((label, i) => (
        <label key={label}>
          {i ? <ImagePlus /> : <Camera />}
          {label}
          <input
            disabled={busy}
            type="file"
            accept="image/*"
            capture={i ? undefined : "environment"}
            onChange={(e) => {
              upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
      ))}
    </div>
  );
  return (
    <>
      {!readonly && (
        <section className="block">
          <label>
            Catégorie photo
            <select value={kind} onChange={(e) => pick(e.target.value as Kind)}>
              {kinds.map((k) => (
                <option key={k} value={k}>
                  {caption(k)}
                </option>
              ))}
            </select>
          </label>
          {!adding && actions}
          {busy && <p>Traitement de l’image…</p>}
        </section>
      )}
      <div className="gallery">
        {[kinds[0], kinds[1], kinds[2], kinds[4], kinds[3], kinds[5]].map(
          (k) => {
            const matches = pics
              .map((p, i) => ({ p, i }))
              .filter(({ p }) =>
                k === kinds[0]
                  ? p.main
                  : p.kind === k ||
                    (k === kinds[5] && p.kind === kinds[0] && !p.main),
              );
            return (
              <section className="slot" key={k}>
                <h3>{caption(k)}</h3>
                {matches.map(({ p, i }) => (
                  <button key={i} onClick={() => view(i)}>
                    <img alt={caption(k)} src={p.thumb} />
                    {p.main && <Star size={18} />}
                  </button>
                ))}
                {!readonly && (
                  <button
                    disabled={busy}
                    className={matches.length ? "link" : "empty"}
                    aria-label={"Ajouter · " + caption(k)}
                    onClick={() => {
                      pick(k);
                      choose(true);
                    }}
                  >
                    <Plus />
                    Ajouter
                  </button>
                )}
                {!matches.length && readonly && <small>—</small>}
              </section>
            );
          },
        )}
      </div>
      {adding && (
        <dialog
          className="context"
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={() => choose(false)}
        >
          <h2>{caption(kind)}</h2>
          {actions}
          <button onClick={() => choose(false)}>Annuler</button>
        </dialog>
      )}
      {current && zoom !== null && (
        <dialog
          className="context viewer"
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={() => view(null)}
        >
          <button onClick={() => view(null)}>Fermer la photo</button>
          <img src={current.src} alt={caption(current.kind)} />
          {!readonly && (
            <>
              <label>
                Catégorie
                <select
                  value={current.kind}
                  onChange={(e) => {
                    const kind = e.target.value as Kind;
                    const list = pics.map((p, i) =>
                      i === zoom ? { ...p, kind } : p,
                    );
                    if (kind === kinds[0]) main(zoom, list);
                    else change(list);
                  }}
                >
                  {kinds.map((k) => (
                    <option key={k} value={k}>
                      {caption(k)}
                    </option>
                  ))}
                </select>
              </label>
              <button disabled={current.main} onClick={() => main(zoom)}>
                <Star />
                {current.main ? "Photo principale" : "Définir comme principale"}
              </button>
              <button
                className="loss"
                onClick={() => {
                  if (
                    confirm(
                      current.scans?.length
                        ? "Supprimer cette plaque et toutes ses lectures OCR ?"
                        : "Supprimer cette photo ?",
                    )
                  ) {
                    const rest = pics.filter((_, i) => i !== zoom);
                    if (current.main) main(0, rest);
                    else change(rest);
                    view(null);
                  }
                }}
              >
                <Trash2 />
                Supprimer la photo
              </button>
            </>
          )}
        </dialog>
      )}
    </>
  );
}
