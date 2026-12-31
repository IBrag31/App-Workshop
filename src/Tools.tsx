import { useState } from "react";
import {
  type Device,
  parseMoney,
  money,
  finance,
  sold,
  pending,
} from "./model";
import { type Quote, evaluate } from "./estimates";
import { db } from "./data";
import "./simulation.css";
export const labels = {
  purchase: "Prix d’achat",
  parts: "Coût estimé des pièces",
  travel: "Frais de déplacement",
  other: "Autres frais",
  hours: "Temps de travail estimé",
  rate: "Taux horaire fictif",
  resale: "Prix de revente estimé",
  goal: "Bénéfice souhaité",
};
const units = (key: keyof Quote) =>
  key === "hours" ? "h" : key === "rate" ? "€/h" : "€";
const format = (v: number | null) =>
  v === null ? "" : String(v / 100).replace(".", ",");
export const euros = (v: number | null) => (v === null ? "—" : money(v));
export function Amount({
  field,
  value,
  onChange,
}: {
  field: keyof Quote;
  value: number | null;
  onChange: (n: number | null) => void;
}) {
  const [raw, set] = useState(format(value)),
    [error, fail] = useState(false);
  return (
    <label>
      {labels[field]}
      <input
        name={field}
        inputMode="decimal"
        autoComplete="off"
        placeholder="—"
        value={raw}
        onChange={(e) => {
          const s = e.target.value;
          try {
            const n = parseMoney(s);
            if (field === "hours" && n !== null && n > 99999999) throw Error();
            fail(false);
            set(s);
            onChange(n);
          } catch {
            fail(true);
          }
        }}
        onBlur={() => {
          set(format(value));
          fail(false);
        }}
      />
      {units(field)}
      {error && (
        <small role="alert">
          Saisie refusée · nombre positif ou nul, deux décimales maximum.
        </small>
      )}
    </label>
  );
}
export function RateSetting({
  rate,
  update,
}: {
  rate: number | null;
  update: (v: number | null) => void;
}) {
  const [value, set] = useState(rate),
    [message, notify] = useState("");
  return (
    <div className="ratePref">
      <Amount
        field="rate"
        value={value}
        onChange={(v) => {
          set(v);
          notify("");
        }}
      />
      <small>Par défaut pour les nouvelles simulations.</small>
      <button
        onClick={async () => {
          try {
            await (await db).put("preferences", { id: "hourlyRate", value });
            update(value);
            notify("Taux enregistré.");
          } catch {
            notify("Enregistrement impossible.");
          }
        }}
      >
        Enregistrer le taux
      </button>
      <small role="status">{message}</small>
    </div>
  );
}
export function EstimateReview({ d }: { d: Device }) {
  if (!d.reference) return null;
  const { quote: q, scenario, info } = d.reference,
    r = evaluate(q),
    f = finance(d);
  const project = pending(d);
  const paid = d.expenses.filter((e) => !e.forecast);
  const mixed = paid.some((e) => e.category === "Pièces et livraison");
  const parts = paid
    .filter((e) => e.category === "Pièces détachées")
    .reduce((n, e) => n + e.amount, 0);
  const minutes =
    d.minutes ??
    (d.jobs.some((j) => j.done && j.minutes !== null)
      ? d.jobs.reduce((n, j) => n + (j.done ? (j.minutes ?? 0) : 0), 0)
      : null);
  return (
    <section className="block simReview">
      <h2>Estimation initiale</h2>
      <small>
        {scenario} · {info.date || "Sans date"}
      </small>
      <div>
        <b>Poste</b>
        <b>Estimé</b>
        <b>Réel</b>
      </div>
      {[
        [
          "Investissement",
          euros(r.cost),
          euros(project || d.purchase === null ? null : f.cost),
        ],
        ["Pièces", euros(q.parts), euros(project || mixed ? null : parts)],
        [
          "Travail",
          q.hours === null ? "—" : format(q.hours) + " h",
          minutes === null
            ? "—"
            : Math.floor(minutes / 60) + " h " + (minutes % 60) + " min",
        ],
        ["Revente", euros(q.resale), euros(sold(d) ? d.sale : null)],
        ["Bénéfice", euros(r.profit), euros(f.actual)],
      ].map(([l, a, b]) => (
        <div key={l}>
          <span>{l}</span>
          <span>{a}</span>
          <span>{b}</span>
        </div>
      ))}
      {mixed && (
        <small>Pièces et livraison groupées · ventilation inconnue.</small>
      )}
      {info.url && (
        <a href={info.url} target="_blank" rel="noopener noreferrer">
          Voir l’annonce
        </a>
      )}
    </section>
  );
}
