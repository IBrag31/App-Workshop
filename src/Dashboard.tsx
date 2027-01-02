import { type Part, matchesStatus, underway, labelStatus } from "./model";
import { db } from "./data";
import { outbound } from "./suppliers";
import { deviceName } from "./partsStore";
import { useEffect } from "react";
import { balance, money, percent } from "./model";
import { useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ScanLine,
  Calculator,
  Plus,
  Cog,
  Stethoscope,
  Wrench,
  Package,
  CheckCircle2,
} from "lucide-react";
import { statuses, type Device } from "./data";
import type { ReactNode } from "react";
export function Dashboard({
  initialGlobal,
  analytics,
  devices,
  isDemo,
  go,
  add,
  parts,
  rows,
}: {
  initialGlobal: boolean;
  analytics: (period: string) => void;
  devices: Device[];
  isDemo: boolean;
  go: (page: number, status?: string) => void;
  add: () => void;
  parts: () => void;
  rows: (list: Device[]) => ReactNode;
}) {
  const [offset, set] = useState(0);
  const now = new Date(),
    date = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const month = date.toLocaleDateString("fr", {
    month: "long",
    year: "numeric",
  });
  const [global, all] = useState(initialGlobal);
  const period =
    date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
  const b = balance(devices, global ? "" : period);
  const repairs = devices.filter(underway);
  const [stock, setStock] = useState<Part[]>([]);
  useEffect(() => {
    let on = true;
    if (!isDemo)
      db.then((c) => c.getAll("parts"))
        .then((items) => {
          if (on) setStock(items);
        })
        .catch(() => setStock([]));
    return () => {
      on = false;
    };
  }, [isDemo, devices]);
  const orders = [
    ...devices.flatMap((d) =>
      d.parts.map((p) => ({ p, owner: deviceName(d) })),
    ),
    ...(isDemo ? [] : stock).map((p) => ({ p, owner: "Stock" })),
  ]
    .filter(({ p }) => outbound(p) || p.state === "À commander")
    .sort((a, b) =>
      (a.p.expected ?? "9999").localeCompare(b.p.expected ?? "9999"),
    );
  const ordered = orders.filter(({ p }) => outbound(p));

  return (
    <>
      <div className="line">
        <h2>Mon atelier</h2>
        <div className="month">
          <button
            aria-label="Mois précédent"
            onClick={() => {
              set(offset - 1);
              all(false);
            }}
          >
            <ChevronLeft />
          </button>
          <CalendarDays size={16} />
          <label className="datePicker">
            {month}
            <input
              aria-label="Mois et année"
              type="month"
              value={period}
              onChange={(e) => {
                if (e.target.value) {
                  const [y, m] = e.target.value.split("-").map(Number);
                  set(12 * (y - now.getFullYear()) + m - now.getMonth() - 1);
                  all(false);
                }
              }}
            />
          </label>
          <button
            aria-label="Mois suivant"
            onClick={() => {
              set(offset + 1);
              all(false);
            }}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="period">
        {["Mois", "Historique global"].map((v, i) => (
          <button
            key={v}
            aria-pressed={global === !!i}
            onClick={() => all(!!i)}
          >
            {v}
          </button>
        ))}
      </div>
      <section className="finance">
        <div>
          <span>{global ? "Bénéfice réalisé" : "Bénéfice du mois"}</span>
          <strong>{money(b.profit)}</strong>
          <div className="totals">
            {[ArrowUpRight, ArrowDownLeft].map((Icon, i) => (
              <div key={i}>
                <span>
                  <Icon size={18} />
                  {i ? "Dépenses" : "Ventes"}
                </span>
                <b>
                  {money(
                    i
                      ? b.missingPurchase
                        ? null
                        : b.expenses
                      : b.unknown
                        ? null
                        : b.sales,
                  )}
                </b>
              </div>
            ))}
          </div>
        </div>
        <div className="stats">
          {Object.entries({
            "Capital actuel": money(b.missingCapital ? null : b.capital),
            "Ventes chiffrées": b.count,
            "Coût des ventes": money(b.missingCost ? null : b.cost),
            "Bénéfice moyen": money(b.average),
            "ROI des ventes": percent(b.roi),
          }).map(([k, v]) => (
            <div key={k}>
              <small>{k}</small>
              <b>{v}</b>
            </div>
          ))}
        </div>
        <button
          className="analyticsLink"
          onClick={() => analytics(global ? "" : period)}
        >
          Workshop Analytics <ChevronRight size={18} />
        </button>
      </section>
      {!isDemo && (
        <details>
          <summary>Comprendre le bilan</summary>
          <p>
            Le bénéfice déduit le coût réel des appareils vendus. Les dépenses
            suivent leur date de paiement. Les opérations sans date figurent
            dans l’historique global. Le capital et les statuts indiquent la
            situation actuelle.{" "}
            {b.unknown > 0 &&
              b.unknown + " vente(s) sans montant. Résultat incomplet."}
          </p>
        </details>
      )}
      <h2>Actions rapides</h2>
      <div className="grid actions">
        {[Plus, ScanLine, Calculator, Cog].map((Icon, i) => (
          <button key={i} onClick={[add, () => go(2), () => go(3), parts][i]}>
            <em>
              <Icon />
            </em>
            {
              ["Ajouter un appareil", "Scanner", "Simuler", "Pièces détachées"][
                i
              ]
            }
          </button>
        ))}
      </div>
      <h2>Activité de l’atelier</h2>
      <div className="grid activity">
        {[Stethoscope, Wrench, Package, CheckCircle2].map((Icon, i) => {
          const s = statuses[[2, 4, 3, 6][i]];
          return (
            <button key={s} onClick={() => go(1, s)}>
              <Icon />
              <b>{devices.filter((d) => matchesStatus(d, s)).length}</b>
              <span>
                {
                  [
                    "En diagnostic",
                    "En réparation",
                    "En attente de pièces",
                    "Prêts à vendre",
                  ][i]
                }
              </span>
              <ChevronRight size={17} />
            </button>
          );
        })}
      </div>
      <details>
        <summary>Tous les statuts</summary>
        {statuses.map((s) => (
          <button className="line" key={s} onClick={() => go(1, s)}>
            {s === statuses[3] ? s : labelStatus(s)}
            <b>{devices.filter((d) => matchesStatus(d, s)).length}</b>
          </button>
        ))}
      </details>
      <div className="follow">
        <div>
          <div className="line">
            <h2>Appareils en cours · {repairs.length}</h2>
            <button className="link" onClick={() => go(1, "En cours")}>
              Tout voir <ChevronRight size={16} />
            </button>
          </div>
          {rows(repairs)}
        </div>
        <div>
          <div className="line">
            <h2>Suivi des commandes</h2>
            <button className="link" onClick={parts}>
              Pièces <ChevronRight size={16} />
            </button>
          </div>
          <section className="orderBrief">
            <div className="line">
              {[
                ["À commander", orders.length - ordered.length],
                ["Commandées", ordered.length],
                [
                  "Partielles",
                  ordered.filter(
                    ({ p }) => p.received > 0 && p.received < p.quantity,
                  ).length,
                ],
              ].map(([k, n]) => (
                <div key={k}>
                  <b>{n}</b>
                  <small>{k}</small>
                </div>
              ))}
            </div>
            {orders.slice(0, 3).map(({ p, owner }) => (
              <button key={p.id} onClick={parts}>
                <span>
                  {p.name} · {p.supplier || "Fournisseur à préciser"}
                  <small>
                    {owner} · {p.state} · {p.received}/{p.quantity}
                  </small>
                  {p.expected && (
                    <small>
                      Livraison prévue le{" "}
                      {p.expected.split("-").reverse().join("/")}
                    </small>
                  )}
                </span>
                <i className="round">
                  <ChevronRight />
                </i>
              </button>
            ))}
            {orders.length > 3 && (
              <button className="link" onClick={parts}>
                Tout voir ({orders.length})
              </button>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
