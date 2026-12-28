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
