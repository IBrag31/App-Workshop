import { useEffect, useRef, useState } from "react";
import {
  Camera,
  ImagePlus,
  Flashlight,
  FlashlightOff,
  Keyboard,
  X,
} from "lucide-react";
import { type Crop, source } from "./image";
type Props = {
  receive: (src: string, crop?: Crop) => void;
  manual?: () => void;
};
export function CameraPanel({ receive, manual }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const guide = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<{
    min: number;
    max: number;
    step: number;
    value: number;
  }>();
  const ticket = useRef(0);
  const [live, setLive] = useState(false),
    [busy, wait] = useState(false),
    [torch, light] = useState<boolean | null>(null),
    [error, fail] = useState("");
  function stop() {
    ticket.current++;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
    setLive(false);
    light(null);
    setZoom(undefined);
    wait(false);
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden && stream.current) stop();
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", stop);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", stop);
      stop();
    };
  }, []);
  async function start() {
    stop();
    fail("");
    wait(true);
    const current = ticket.current;
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 3840 },
          height: { ideal: 2160 },
        },
        audio: false,
      });
      if (current !== ticket.current || !video.current || document.hidden) {
        media.getTracks().forEach((t) => t.stop());
        wait(false);
        return;
      }
      stream.current = media;
      const track = media.getVideoTracks()[0];
      track.onended = () => {
        if (stream.current === media) stop();
      };
      const caps = track.getCapabilities?.() as MediaTrackCapabilities & {
        torch?: boolean;
        zoom?: { min: number; max: number; step: number };
        focusMode?: string[];
      };
      if (caps?.zoom && caps.zoom.max > caps.zoom.min)
        setZoom({
          ...caps.zoom,
          step: caps.zoom.step || 0.1,
          value:
            (track.getSettings() as { zoom?: number }).zoom ?? caps.zoom.min,
        });
      if (caps?.torch) light(false);
      if (caps?.focusMode?.includes("continuous"))
        await track
          .applyConstraints({
            advanced: [{ focusMode: "continuous" } as MediaTrackConstraintSet],
          })
          .catch(() => {});
      if (current !== ticket.current) return;
      video.current.srcObject = media;
      await video.current.play();
      if (current === ticket.current) {
        wait(false);
        setLive(true);
      }
    } catch (e) {
      if (current !== ticket.current) return;
      stop();
      fail(
        e instanceof DOMException && e.name === "NotAllowedError"
          ? "Accès refusé. Autorisez la caméra dans les réglages du site ou importez une photo."
          : "Caméra indisponible. Utilisez l’appareil photo du téléphone ou la photothèque.",
      );
    }
  }
  async function toggle() {
    try {
      await stream.current?.getVideoTracks()[0].applyConstraints({
        advanced: [{ torch: !torch } as MediaTrackConstraintSet],
      });
      light(!torch);
    } catch {
      light(null);
      fail("Éclairage indisponible sur cet appareil.");
    }
  }
  function capture() {
    const v = video.current!;
    if (!v.videoWidth) {
      fail("Attendez que la caméra soit prête.");
      return;
    }
    try {
      const canvas = document.createElement("canvas");
      canvas.width = v.videoWidth;
      canvas.height = v.videoHeight;
      canvas.getContext("2d")!.drawImage(v, 0, 0);
      const src = canvas.toDataURL("image/jpeg", 0.98);
      // Inverse du object-fit: cover centré, dans le repère du flux original.
      const box = v.getBoundingClientRect(),
        r = guide.current!.getBoundingClientRect();
      const scale = Math.max(
        box.width / v.videoWidth,
        box.height / v.videoHeight,
      );
      const x = (n: number) =>
        50 + (100 * (n - box.left - box.width / 2)) / (scale * canvas.width);
      const y = (n: number) =>
        50 + (100 * (n - box.top - box.height / 2)) / (scale * canvas.height);
      stop();
      receive(src, {
        left: x(r.left),
        right: x(r.right),
        top: y(r.top),
        bottom: y(r.bottom),
      });
    } catch {
      stop();
      fail("Capture impossible. Importez une image.");
    }
  }
  async function read(file?: File) {
    if (!file) return;
    stop();
    fail("");
    wait(true);
    try {
      if (!/^image\/(jpeg|png|webp|avif|heic|heif)$/i.test(file.type))
        throw Error();
      receive(await source(file));
    } catch {
      fail("Format non lisible. Essayez une photo JPEG ou PNG.");
    } finally {
      wait(false);
    }
  }
  return (
    <section className={live ? "camera immersive" : "camera"}>
      <h2>Plaque signalétique</h2>
      <p>
        Cadrez toute la plaque de face, en lumière diffuse. Gardez les petites
        références nettes.
      </p>
      <div className={live ? "lens active" : "lens"}>
        <video autoPlay muted playsInline ref={video} hidden={!live} />
        {live ? (
          <>
            <div ref={guide} className="guide" />
            <button
              className="round closeCamera"
              aria-label="Fermer la caméra"
              onClick={stop}
            >
              <X />
            </button>
          </>
        ) : (
          <button className="activate" disabled={busy} onClick={start}>
            <em>
              <Camera size={28} />
            </em>
            {busy ? "Ouverture…" : "Activer la caméra"}
          </button>
        )}
      </div>
      {live && (
        <div className="shutterRow">
          {zoom && (
            <input
              aria-label="Zoom caméra"
              type="range"
              min={zoom.min}
              max={zoom.max}
              step={zoom.step}
              value={zoom.value}
              onChange={async (e) => {
                const value = +e.target.value,
                  track = stream.current?.getVideoTracks()[0];
                if (!track) return;
                setZoom({ ...zoom, value });
                try {
                  await track.applyConstraints({
                    advanced: [{ zoom: value } as MediaTrackConstraintSet],
                  });
                } catch {
                  if (stream.current) setZoom(undefined);
                }
              }}
            />
          )}
          {torch !== null && (
            <button
              className="round torch"
              aria-label="Éclairage"
              aria-pressed={torch}
              onClick={toggle}
            >
              {torch ? <FlashlightOff /> : <Flashlight />}
            </button>
          )}
          <button aria-label="Capturer" className="shutter" onClick={capture} />
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <label className="upload" aria-label="Importer une photo">
        <ImagePlus />
        {live ? null : "Importer une photo"}
        <input
          type="file"
          accept="image/*"
          onChange={(e) => {
            read(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      {!live && (
        <label className="upload">
          <Camera />
          Photo avec le téléphone
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => {
              read(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
      )}
      {manual && (
        <button
          className="link"
          aria-label="Saisie manuelle"
          onClick={() => {
            stop();
            manual();
          }}
        >
          <Keyboard />
          {!live && "Saisie manuelle"}
        </button>
      )}
    </section>
  );
}
