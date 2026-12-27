import { useState } from "react";
import { Camera, ImagePlus, Star, Trash2 } from "lucide-react";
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
export function PicturesPanel({
  pics,
  edit,
  change,
  busy,
  setBusy,
}: {
  pics: Pictures;
  edit: boolean;
  change: (v: Pictures) => void;
  busy: boolean;
  setBusy: (b: boolean) => void;
}) {
  const [kind, pick] = useState<Pictures[number]["kind"]>(kinds[0]),
    [zoom, view] = useState("");
  function main(i: number, list = pics) {
    change(list.map((p, j) => ({ ...p, main: i === j })));
  }
  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    try {
      const p = await compress(file, kind);
      const list = [...pics, { ...p, main: false }];
      if (kind === kinds[0] || !pics.length) main(pics.length, list);
      else change(list);
    } catch {
      alert("Image illisible. Essayez un fichier JPEG ou PNG.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {edit && (
        <>
          <select
            aria-label="Catégorie photo"
            value={kind}
            onChange={(e) => pick(e.target.value as typeof kind)}
          >
            {kinds.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          <div className="sort uploads">
            {["Capturer", "Importer"].map((s, i) => (
              <label key={s}>
                {i ? <ImagePlus /> : <Camera />}
                {s}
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
        </>
      )}
      {!pics.length && <p>Aucune photo.</p>}
      {pics.map((p, i) => (
        <div className="line photo" key={i}>
          <button onClick={() => view(p.src)}>
            <img src={p.thumb} alt={p.kind} />
            {p.kind}
          </button>
          <button
            aria-label="Définir comme principale"
            disabled={!edit}
            aria-pressed={p.main}
            onClick={() => main(i)}
          >
            <Star fill={p.main ? "currentColor" : "none"} />
          </button>
          {edit && (
            <button
              aria-label="Supprimer la photo"
              onClick={() => {
                if (confirm("Retirer cette photo ?")) {
                  const rest = pics.filter((x) => x !== p);
                  if (p.main) main(0, rest);
                  else change(rest);
                }
              }}
            >
              <Trash2 />
            </button>
          )}
        </div>
      ))}
      {zoom && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          className="zoom"
          onCancel={() => view("")}
        >
          <button onClick={() => view("")}>Fermer la photo</button>
          <img src={zoom} alt="Photo agrandie" />
        </dialog>
      )}
    </>
  );
}
