import {
  type Device,
  finance,
  money,
  percent,
  waiting,
  warnings,
  workflow,
  sold,
  activeStates,
  priorStatus,
  labelStatus,
} from "./model";
import { duration, euros } from "./Investment";
import { useState } from "react";

export function Recap({ d }: { d: Device }) {
  const f = finance(d);
  const parts = d.expenses.reduce(
    (n, e) =>
      n +
      (!e.forecast &&
      (/pièce/i.test(e.category) || d.parts.some((p) => p.expenseId === e.id))
        ? e.amount
        : 0),
    0,
  );
  const minutes =
    d.minutes ??
    d.jobs.reduce((n, j) => n + (j.done ? (j.minutes ?? 0) : 0), 0);
  return (
    <>
      <dl className="recap">
        {Object.entries({
          Achat: euros(d.purchase),
          "Pièces et livraison associée": money(parts),
          "Autres frais, vente incluse": money(
            f.cost - (d.purchase ?? 0) - parts,
          ),
          "Coût total": money(f.cost),
          Vente: euros(f.revenue),
          "Bénéfice réalisé": euros(f.actual),
          Rentabilité: percent(f.roi),
          "Temps de travail": minutes ? duration(minutes) : "—",
          "Gain horaire": euros(f.hour),
        }).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd
              className={
                k === "Bénéfice réalisé"
                  ? (f.actual ?? 0) < 0
                    ? "loss"
                    : "gain"
                  : ""
              }
            >
              {v}
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}
export function CancelSale({
  d,
  save,
  busy,
}: {
  d: Device;
  save: (d: Device) => void;
  busy: boolean;
}) {
  const [chosen, set] = useState("");
  const previous = d.flow?.beforeSale ?? priorStatus(d);
  const status = previous ?? activeStates.find((s) => s === chosen);
  if (!sold(d)) return null;
  return (
    <>
      {!previous && (
        <label>
          Statut antérieur inconnu
          <select value={chosen} onChange={(e) => set(e.target.value)}>
            <option value="">Choisir le statut à restaurer</option>
            {activeStates.map((s) => (
              <option key={s} value={s}>
                {labelStatus(s)}
              </option>
            ))}
          </select>
        </label>
      )}
      <button
        disabled={busy || !status}
        className="loss cancelSale"
        onClick={() => {
          if (
            status &&
            confirm(
              "Annuler cette vente et restaurer le statut « " +
                labelStatus(status) +
                " » ? Les frais de vente seront retirés du bilan.",
            )
          )
            save({
              ...d,
              status,
              previous: null,
              sale: null,
              sold: null,
              flow: { ...workflow(d), fee: null, beforeSale: null },
            });
        }}
      >
        Annuler la vente
      </button>
    </>
  );
}
export function Timeline({ d }: { d: Device }) {
  const entries = [
    ...d.history.map((h) => ({ ...h, label: "Statut · " + h.status })),
    ...(d.flow?.events ?? []),
  ];
  return (
    <>
      {entries
        .sort((a, b) => b.at.localeCompare(a.at))
        .map((h, i) => (
          <p key={i}>
            {h.label}
            <small>
              {new Date(h.at).toLocaleString("fr")} ·{" "}
              {h.auto === undefined
                ? "Historique antérieur"
                : h.auto
                  ? "Automatique"
                  : "Manuel"}
            </small>
          </p>
        ))}
    </>
  );
}
