import { useState, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChartNoAxesCombined,
  Wallet,
  CalendarDays,
  ClipboardList,
} from "lucide-react";
import {
  balance,
  finance,
  money,
  percent,
  today,
  type Device,
  type Period,
} from "./model";
import { portfolio, months, shift } from "./analytics";
import { deviceName } from "./partsStore";
import "./analytics.css";
const euros = (n: number | null) => (n === null ? "—" : money(n));
const tone = (n: number | null) =>
  n === null || n === 0 ? "" : n > 0 ? "gain" : "loss";
const title = (key: string) =>
  new Date(key + "-01T12:00:00").toLocaleDateString("fr", {
    month: "short",
    year: "numeric",
  });
function Metric({
  label,
  value,
  style = "",
}: {
  label: string;
  value: ReactNode;
  style?: string;
}) {
  return (
    <div>
      <small>{label}</small>
      <b className={style}>{value}</b>
    </div>
  );
}
function Bars({
  rows,
  flow = false,
}: {
  rows: ReturnType<typeof months>;
  flow?: boolean;
}) {
  const [choice, pick] = useState("");
  const values = rows.map((r) =>
    flow
      ? [r.unknown ? null : r.sales, r.missingPurchase ? null : r.expenses]
      : [r.profit],
  );
  const index = rows.some((r) => r.key === choice)
    ? rows.findIndex((r) => r.key === choice)
    : rows.length - 1;
  const max = Math.max(1, ...values.flat().map((n) => Math.abs(n ?? 0)));
  const signed = !flow && values.some(([n]) => n !== null && n < 0);
  const labels = flow
    ? ["Encaissements", "Décaissements"]
    : ["Bénéfice réalisé"];
  return (
    <section>
      <h2>{flow ? "Revenus et dépenses" : "Évolution des bénéfices"}</h2>
      <small>
        {title(rows[0].key)} – {title(rows.at(-1)!.key)} ·{" "}
        {flow ? "Flux datés" : "Par mois de vente"}
      </small>
      {rows.some((r) => r.count + r.unknown + (flow ? r.entries : 0)) ? (
        <>
          <div className="barPlot">
            {rows.map(({ key, selected }, i) => (
              <button
                key={key}
                className={selected ? "included" : ""}
                aria-pressed={i === index}
                aria-label={
                  title(key) +
                  " · " +
                  values[i].map((n, j) => labels[j] + " " + euros(n)).join(", ")
                }
                onClick={() => pick(key)}
              >
                <span
                  style={{
                    backgroundPosition: "0 " + (signed ? "50%" : "100%"),
                  }}
                >
                  {values[i].map((n, j) => (
                    <i
                      key={j}
                      style={{
                        height:
                          (Math.abs(n ?? 0) / max) * (signed ? 48 : 97) + "%",
                        bottom: (signed ? 50 : 0) + "%",
                        transform:
                          n !== null && n < 0 ? "translateY(100%)" : undefined,
                        background: flow
                          ? j
                            ? "var(--gold)"
                            : "var(--ice)"
                          : n !== null && n < 0
                            ? "var(--loss)"
                            : "var(--gain)",
                      }}
                    />
                  ))}
                  {values[i].includes(null) && <em>?</em>}
                </span>
                {title(key)[0].toUpperCase()}
              </button>
            ))}
          </div>
          <div aria-live="polite" className="readout">
            <b>{title(rows[index].key)}</b>
            {labels.map((l, j) => (
              <div key={l}>
                <small>{l}</small>
                <strong className={flow ? "" : tone(values[index][j])}>
                  {euros(values[index][j])}
                </strong>
              </div>
            ))}
          </div>
        </>
      ) : (
        <p>Aucune {flow ? "opération" : "vente"} datée sur cet intervalle.</p>
      )}
    </section>
  );
}
export function Analytics({
  devices,
  initial,
  demo,
  open,
  back,
}: {
  devices: Device[];
  initial: string;
  demo: boolean;
  open: (d: Device) => void;
  back: () => void;
}) {
  const now = today();
  const [mode, setMode] = useState(initial ? 0 : 2),
    [month, setMonth] = useState(initial || now.slice(0, 7)),
    [from, start] = useState(now.slice(0, 7) + "-01"),
    [to, end] = useState(now),
    [size, setSize] = useState(6);
  const year = month.slice(0, 4);
  const period: Period = [month, year, "", { from, to }][mode];
  const valid = mode !== 3 || (!!from && !!to && from <= to);
  const b = balance(devices, period),
    { active, gaps, estimate, potential } = portfolio(devices);
  const rows = valid ? months(devices, period, mode === 1 ? 12 : size) : [];
  const move = (n: number) => {
    const next = shift(month, n * (mode === 1 ? 12 : 1));
    if (/^\d{4}-\d{2}$/.test(next) && next >= "0001-01") setMonth(next);
  };
  const link = (d: Device, info: string) => (
    <button className="drill" key={d.id} onClick={() => open(d)}>
      <span>
        {deviceName(d)}
        <small>{info}</small>
      </span>
      <ChevronRight />
    </button>
  );
  return (
    <main className="analytics">
      <header className="line">
        <button aria-label="Retour" onClick={back}>
          <ChevronLeft />
        </button>
        <h1>Workshop Analytics</h1>
      </header>
      {demo && <p>Démo · Données de démonstration</p>}
      <div className="rangeModes">
        {["Mois", "Année", "Historique", "Dates"].map((label, i) => (
          <button
            key={label}
            aria-pressed={mode === i}
            onClick={() => setMode(i)}
          >
            {label}
          </button>
        ))}
      </div>
      {mode < 2 && (
        <div className="steps">
          <button aria-label="Période précédente" onClick={() => move(-1)}>
            <ChevronLeft />
          </button>
          {mode === 0 ? (
            <input
              aria-label="Mois analysé"
              type="month"
              value={month}
              onChange={(e) => {
                if (e.target.value) setMonth(e.target.value);
              }}
            />
          ) : (
            <strong>{year}</strong>
          )}
          <button aria-label="Période suivante" onClick={() => move(1)}>
            <ChevronRight />
          </button>
        </div>
      )}
      {mode === 3 && (
        <div className="dates">
          <label>
            Du
            <input
              type="date"
              value={from}
              onChange={(e) => start(e.target.value)}
            />
          </label>
          <label>
            Au
            <input
              type="date"
              value={to}
              onChange={(e) => end(e.target.value)}
            />
          </label>
        </div>
      )}
      {mode !== 2 && (
        <button
          className="current"
          onClick={() => {
            setMode(0);
            setMonth(now.slice(0, 7));
          }}
        >
          Revenir au mois en cours
        </button>
      )}
      {!valid ? (
        <p role="alert">
          Choisissez une date de début antérieure ou égale à la fin.
        </p>
      ) : (
        <>
          <section>
            <small>
              <ChartNoAxesCombined /> Bénéfice réalisé
            </small>
            <strong className={"headline " + tone(b.profit)}>
              {euros(b.profit)}
            </strong>
            <div className="metrics">
              <Metric
                label="Chiffre d’affaires"
                value={euros(b.unknown ? null : b.sales)}
              />
              <Metric label="Appareils vendus" value={b.count + b.unknown} />
              <Metric
                label="Bénéfice moyen"
                value={euros(b.average)}
                style={tone(b.average)}
              />
              <Metric label="ROI" value={percent(b.roi)} />
              <Metric
                label="Coût des ventes"
                value={euros(b.missingCost ? null : b.cost)}
              />
              <Metric
                label="Dépenses engagées"
                value={euros(b.missingPurchase ? null : b.expenses)}
              />
            </div>
            {!b.count && !b.unknown && !b.entries && (
              <p>Aucune opération chiffrée sur cette période.</p>
            )}
            {!!(b.unknown || b.missingPurchase || b.missingCost) && (
              <p>
                Montants incomplets · Ventes connues {euros(b.sales)} · Dépenses
                connues {euros(b.expenses)} · Coûts connus {euros(b.cost)}
              </p>
            )}
            <small>
              La marge déduit le coût réel des appareils vendus, avant travail,
              cotisations et fiscalité. Les dépenses suivent leur date de
              paiement. Les opérations sans date figurent uniquement dans
              l’historique global.
            </small>
          </section>
          <div className="line">
            <small>
              <CalendarDays /> Mois affichés
            </small>
            {mode === 1 ? (
              <b>12</b>
            ) : (
              <button
                className="current"
                onClick={() => setSize(size === 6 ? 12 : 6)}
              >
                {size === 6 ? "Afficher 12 mois" : "Afficher 6 mois"}
              </button>
            )}
          </div>
          <div className="plots">
            <Bars key={"p" + JSON.stringify(period)} rows={rows} />
            <Bars key={"f" + JSON.stringify(period)} rows={rows} flow />
          </div>
          <section>
            <h2>Répartition des dépenses</h2>
            {!b.expenses ? (
              <p>Aucune dépense chiffrée.</p>
            ) : (
              [...b.categories]
                .sort((a, b) => b[1] - a[1])
                .map(([label, n]) => (
                  <div className="breakdown" key={label}>
                    <div className="line">
                      <small>{label}</small>
                      <b>{euros(n)}</b>
                    </div>
                    <meter
                      min={0}
                      max={b.expenses}
                      value={n}
                      aria-label={label}
                    />
                  </div>
                ))
            )}
          </section>
        </>
      )}
      <section>
        <small>
          <Wallet /> Capital immobilisé · Toutes périodes
        </small>
        <strong className="headline">
          {euros(b.missingCapital ? null : b.capital)}
        </strong>
        {!!b.missingCapital && (
          <p>Capital connu · {euros(b.capital)} hors achats manquants</p>
        )}
        <div className="metrics">
          <Metric label="Revente estimée" value={euros(estimate)} />
          <Metric
            label="Bénéfice potentiel"
            value={euros(potential)}
            style={tone(potential)}
          />
        </div>
        <h2>Appareils concernés · {active.length}</h2>
        {active.map((d) =>
          link(
            d,
            "Capital " +
              euros(d.purchase === null ? null : finance(d).capital) +
              " · Estimation " +
              euros(d.estimate) +
              " · Potentiel " +
              euros(finance(d).potential),
          ),
        )}
      </section>
      <section>
        <h2>
          <ClipboardList /> Données à compléter · {gaps.length}
        </h2>
        {gaps.length ? (
          gaps.map(({ d, reasons }) => link(d, reasons.join(" · ")))
        ) : (
          <small>Aucune information manquante détectée.</small>
        )}
      </section>
    </main>
  );
}
