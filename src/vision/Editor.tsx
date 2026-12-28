import { useEffect, useRef, useState } from "react";
import { RotateCw, RotateCcw, Undo2 } from "lucide-react";
import { full, render, type Crop } from "./image";
export type Frame = { crop: Crop; angle: number; zoom: number };
export const initial: Frame = { crop: full, angle: 0, zoom: 1 };
export function Editor({
  img,
  frame,
  change,
}: {
  img: HTMLImageElement;
  frame: Frame;
  change: (f: Frame) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [preview, set] = useState(false);
  const { crop, angle, zoom } = frame;
  const drag = useRef<{
    x: number;
    y: number;
    crop: Crop;
    corner: string;
  } | null>(null);
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const c = render(
        img,
        angle,
        preview ? crop : full,
        1000,
        false,
        preview ? zoom : 1,
      );
      const out = ref.current!;
      out.width = c.width;
      out.height = c.height;
      out.getContext("2d")!.drawImage(c, 0, 0);
    });
    return () => cancelAnimationFrame(id);
  }, [img, angle, crop, zoom, preview]);
  const width = crop.right - crop.left,
    height = crop.bottom - crop.top;
  function move(e: React.PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start) return;
    const bounds = e.currentTarget.getBoundingClientRect();
    const dx = ((e.clientX - start.x) * 100) / bounds.width,
      dy = ((e.clientY - start.y) * 100) / bounds.height;
    const c = { ...start.crop },
      k = start.corner;
    if (!k) {
      c.left = Math.max(0, Math.min(100 - width, c.left + dx));
      c.right = c.left + width;
      c.top = Math.max(0, Math.min(100 - height, c.top + dy));
      c.bottom = c.top + height;
    } else {
      if (k.includes("l"))
        c.left = Math.max(0, Math.min(c.right - 10, c.left + dx));
      else c.right = Math.min(100, Math.max(c.left + 10, c.right + dx));
      if (k.includes("t"))
        c.top = Math.max(0, Math.min(c.bottom - 10, c.top + dy));
      else c.bottom = Math.min(100, Math.max(c.top + 10, c.bottom + dy));
    }
    change({ ...frame, crop: c });
  }
  function rotate(n: number) {
    change({ ...frame, angle: (angle + n) % 360, crop: full, zoom: 1 });
  }
  const fine = angle - Math.round(angle / 90) * 90;
  return (
    <>
      <div className="cropStage">
        <div
          className="cropArea"
          onPointerDown={(e) => {
            if (preview) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = {
              x: e.clientX,
              y: e.clientY,
              crop,
              corner: (e.target as HTMLElement).dataset.corner || "",
            };
          }}
          onPointerMove={move}
          onLostPointerCapture={() => (drag.current = null)}
        >
          <canvas ref={ref} aria-label="Photographie à recadrer" />
          {!preview && (
            <div
              className="selection"
              style={{
                left: crop.left + "%",
                top: crop.top + "%",
                width: width + "%",
                height: height + "%",
              }}
            >
              {["lt", "rt", "lb", "rb"].map((k) => (
                <i key={k} className={k} data-corner={k} />
              ))}
              <div style={{ inset: (1 - 1 / zoom) * 50 + "%" }} />
            </div>
          )}
        </div>
      </div>
      <div className="line">
        <button
          className="round"
          aria-label="Rotation gauche"
          onClick={() => rotate(-90)}
        >
          <RotateCcw />
        </button>
        <button className="link" onClick={() => set(!preview)}>
          {preview ? "Recadrer" : "Voir le cadrage"}
        </button>
        <button
          className="round"
          aria-label="Rotation droite"
          onClick={() => rotate(90)}
        >
          <RotateCw />
        </button>
        <button
          className="round"
          aria-label="Réinitialiser le cadrage"
          onClick={() => {
            change(initial);
            set(false);
          }}
        >
          <Undo2 />
        </button>
      </div>
      <p>
        {preview
          ? "Zone retenue pour la lecture."
          : "Déplacez les coins ou faites glisser le cadre. Le zoom resserre la zone de lecture."}
      </p>
      <label>
        Zoom · ×{zoom.toFixed(1)}
        <input
          type="range"
          min="1"
          max="3"
          step=".1"
          value={zoom}
          onChange={(e) => change({ ...frame, zoom: +e.target.value })}
        />
      </label>
      <label>
        Inclinaison · {fine.toFixed(1)}°
        <input
          type="range"
          min="-15"
          max="15"
          step=".5"
          value={fine}
          onChange={(e) =>
            change({ ...frame, angle: angle - fine + Number(e.target.value) })
          }
        />
      </label>
      <details>
        <summary>Réglage précis des bords</summary>
        {(["left", "top", "right", "bottom"] as const).map((edge, i) => (
          <label key={edge}>
            {["Gauche", "Haut", "Droite", "Bas"][i]}
            <input
              type="range"
              min={[0, 0, crop.left + 10, crop.top + 10][i]}
              max={[crop.right - 10, crop.bottom - 10, 100, 100][i]}
              value={crop[edge]}
              onChange={(e) =>
                change({ ...frame, crop: { ...crop, [edge]: +e.target.value } })
              }
            />
          </label>
        ))}
      </details>
    </>
  );
}
