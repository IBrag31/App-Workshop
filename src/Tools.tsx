import { Camera, ImagePlus, Keyboard, Barcode } from "lucide-react";
import { useEffect, useState } from "react";
export function Scanner({ manual }: { manual: () => void }) {
  const [src, set] = useState("");
  useEffect(
    () => () => {
      if (src) URL.revokeObjectURL(src);
    },
    [src],
  );
  return (
    <section className="scan">
      <h2>Plaque signalétique</h2>
      <p>Centrez la référence dans le cadre.</p>
      <div className="frame">
        {src ? (
          <img src={src} alt="Plaque sélectionnée" />
        ) : (
          <Barcode size={86} />
        )}
      </div>
      {["Capturer", "Importer une photo"].map((s, i) => (
        <label key={s}>
          {i ? (
            <>
              <ImagePlus />
              {s}
            </>
          ) : (
            <em aria-label={s}>
              <Camera />
            </em>
          )}
          <input
            type="file"
            aria-label={s}
            accept="image/*"
            capture={i ? undefined : "environment"}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) set(URL.createObjectURL(f));
            }}
          />
        </label>
      ))}
      <button onClick={manual}>
        <Keyboard />
        Saisie manuelle
      </button>
      <p>Aperçu temporaire · Lecture automatique à venir</p>
    </section>
  );
}
export function Simulation() {
  return (
    <div className="simulation">
      <section>
        <h2>Estimation</h2>
        {[
          "Prix d’achat",
          "Coût des pièces",
          "Frais de déplacement",
          "Autres frais",
          "Temps de travail",
          "Taux horaire fictif",
          "Prix de revente estimé",
        ].map((s, i) => (
          <label key={s}>
            {s}
            <input
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              placeholder="0"
            />
            {i === 4 ? "h" : i === 5 ? "€/h" : "€"}
          </label>
        ))}
      </section>
      <section>
        <h2>Résultats</h2>
        {[
          "Investissement total",
          "Bénéfice financier",
          "Bénéfice après valorisation du temps",
          "Rentabilité",
          "Gain horaire",
        ].map((s) => (
          <p className="line" key={s}>
            {s}
            <b>—</b>
          </p>
        ))}
        <small>Calculs disponibles à la mission 04.</small>
      </section>
    </div>
  );
}
