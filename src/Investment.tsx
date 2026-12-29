import { finance, money, pending, type Device } from "./model";
import { Result } from "./Garage";
import { percent, sold } from "./model";
export const duration = (minutes: number | null) =>
  minutes === null
    ? "—"
    : Math.floor(minutes / 60) +
      " h " +
      String(minutes % 60).padStart(2, "0") +
      " min";
export const euros = (n: number | null | undefined) =>
  n == null ? "—" : money(n);
export function Investment({ d }: { d: Device }) {
  const { cost, forecast } = finance(d);
  const sums = new Map<string, number>();
  if (!pending(d)) {
    if (sold(d) && d.flow?.fee) sums.set("Frais de vente", d.flow.fee);
    if (d.purchase !== null) sums.set("Achat", d.purchase);
    for (const e of d.expenses) {
      if (e.forecast) continue;
      const label = e.category === "Pièces détachées" ? "Pièces" : e.category;
      sums.set(label, (sums.get(label) ?? 0) + (e.amount ?? 0));
    }
  }
  const colors = [
    "var(--gold)",
    "var(--ice)",
    "var(--gain)",
    "var(--white)",
    "var(--btn)",
    "var(--bg)",
  ];
  let cursor = 0;
  const series = Array.from(sums, ([label, value], i) => {
    const start = cursor;
    cursor += cost ? (100 * value) / cost : 0;
    const color = colors[i % colors.length];
    return {
      label,
      value,
      color,
      arc: color + " " + start + "% " + cursor + "%",
    };
  });
  return (
    <div className="distribution">
      <div
        className="ring"
        style={{
          background: cost
            ? "conic-gradient(" + series.map((r) => r.arc).join(",") + ")"
            : "var(--btn)",
        }}
      >
        <div>
          <small>Total réel</small>
          <b>{euros(cost)}</b>
        </div>
      </div>
      <div>
        {series.map((row) => (
          <div className="legend" key={row.label}>
            <i style={{ background: row.color }} />
            {row.label}
            <b>{euros(row.value)}</b>
          </div>
        ))}
        {!series.length && <small>Aucun coût réel enregistré</small>}
        {forecast > 0 && <p>Prévisionnel hors total · {euros(forecast)}</p>}
      </div>
    </div>
  );
}
export function Returns({ d }: { d: Device }) {
  const f = finance(d);
  const state = sold(d) ? "réalisé" : "potentiel";
  return (
    <div className="details returns">
      <div>
        <small>Bénéfice potentiel</small>
        <Result value={f.potential} />
      </div>
      <div>
        <small>Bénéfice réalisé</small>
        <Result value={f.actual} />
      </div>
      <div>
        <small>ROI {state}</small>
        {percent(f.roi)}
      </div>
      <div>
        <small>Gain horaire {state}</small>
        {euros(f.hour)}
      </div>
    </div>
  );
}
