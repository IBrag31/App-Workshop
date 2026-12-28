import { useEffect, useRef, useState } from "react";
import { RotateCw, RotateCcw, Undo2 } from "lucide-react";
import { full, render } from "./image";
import {
  zoomOutline,
  estimateTilt,
  type Frame,
  corners,
  valid,
  region,
  type Point,
} from "./geometry";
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
  const [hint, suggest] = useState("");
  const [preview, set] = useState(false);
  const { crop, angle, zoom } = frame;
  const pts = frame.points ?? corners(crop);
  const drag = useRef<{
    x: number;
    y: number;
    points: Point[];
    corner: string;
  } | null>(null);
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const c = preview
        ? region(img, frame, true)
        : render(img, angle, full, 1000);
      const out = ref.current!;
      out.width = c.width;
      out.height = c.height;
      out.getContext("2d")!.drawImage(c, 0, 0);
    });
    return () => cancelAnimationFrame(id);
  }, [img, angle, preview, preview ? frame : null]);
  function move(e: React.PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start) return;
    const bounds = e.currentTarget.getBoundingClientRect();
    const dx = ((e.clientX - start.x) * 100) / bounds.width,
      dy = ((e.clientY - start.y) * 100) / bounds.height;
    const clamp = (n: number, min = 0, max = 100) =>
      Math.min(max, Math.max(min, n));
    const xs = start.points.map((p) => p.x),
      ys = start.points.map((p) => p.y);
    const mx = clamp(dx, -Math.min(...xs), 100 - Math.max(...xs)),
      my = clamp(dy, -Math.min(...ys), 100 - Math.max(...ys));
    const points = start.points.map(({ x, y }, i) =>
      start.corner === ""
        ? { x: x + mx, y: y + my }
        : i === Number(start.corner)
          ? { x: clamp(x + dx), y: clamp(y + dy) }
          : { x, y },
    );
    if (valid(points)) change({ ...frame, points });
  }
  function rotate(n: number) {
    change({ angle: (angle + n) % 360, crop: full, zoom: 1 });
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
              points: pts,
              corner: (e.target as HTMLElement).dataset.corner || "",
            };
          }}
          onPointerMove={move}
          onLostPointerCapture={() => (drag.current = null)}
        >
          <canvas ref={ref} aria-label="Photographie à recadrer" />
          {!preview && (
            <div className="selection">
              <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                <polygon
                  vectorEffect="non-scaling-stroke"
                  points={pts.map((p) => p.x + "," + p.y).join(" ")}
                />
                {zoom > 1 && (
                  <polygon
                    vectorEffect="non-scaling-stroke"
                    strokeDasharray="5 4"
                    points={zoomOutline(pts, zoom)}
                  />
                )}
              </svg>
              {pts.map((p, i) => (
                <i
                  key={i}
                  style={{ left: p.x + "%", top: p.y + "%" }}
                  data-corner={i}
                />
              ))}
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
            suggest("");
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
      <details>
        <summary>Réglages avancés</summary>
        <button
          type="button"
          className="link"
          onClick={() => {
            const delta = estimateTilt(img, angle);
            if (!delta) {
              suggest("Aucune inclinaison nette détectée.");
              return;
            }
            const value = Math.max(-15, Math.min(15, fine - delta));
            change({ ...frame, angle: angle - fine + value });
            suggest(
              "Inclinaison ajustée. Vérifiez les coins avant validation.",
            );
          }}
        >
          Redresser automatiquement
        </button>
        <small role="status">{hint}</small>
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
        {pts.map((p, i) =>
          (["x", "y"] as const).map((axis) => (
            <label key={i + axis}>
              {["Haut gauche", "Haut droit", "Bas droit", "Bas gauche"][i]} ·{" "}
              {axis}
              <input
                type="range"
                min="0"
                max="100"
                step=".1"
                value={p[axis]}
                onChange={(e) => {
                  const points = pts.map((v, j) =>
                    j === i ? { ...v, [axis]: +e.target.value } : v,
                  );
                  if (valid(points)) change({ ...frame, points });
                }}
              />
            </label>
          )),
        )}
      </details>
    </>
  );
}
