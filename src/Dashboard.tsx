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
  devices,
  isDemo,
  go,
  add,
  parts,
  rows,
}: {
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
  const sales = isDemo && !offset ? 2450 : 0,
    cost = isDemo && !offset ? 1170 : 0;
  const money = (n: number) => n.toLocaleString("fr") + " €";
  const repairs = devices.filter((d) => d.status === statuses[3]);
  return (
    <>
      <div className="line">
        <h2>Mon atelier</h2>
        <div className="month">
          <button aria-label="Mois précédent" onClick={() => set(offset - 1)}>
            <ChevronLeft />
          </button>
          <CalendarDays size={16} />
          {month}
          <button aria-label="Mois suivant" onClick={() => set(offset + 1)}>
            <ChevronRight />
          </button>
        </div>
      </div>
      <section className="finance">
        <div>
          <span>Bénéfice net mensuel</span>
          <strong>{money(sales - cost)}</strong>
          <div className="totals">
            {[ArrowUpRight, ArrowDownLeft].map((Icon, i) => (
              <div key={i}>
                <span>
                  <Icon size={18} />
                  {i ? "Dépenses" : "Ventes"}
                </span>
                <b>{money(i ? cost : sales)}</b>
              </div>
            ))}
          </div>
        </div>
        <div className="chart" aria-label="Évolution du bénéfice net">
          <svg
            viewBox="0 0 600 130"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="shade" x2="0" y2="1">
                <stop stopColor="currentColor" stopOpacity=".33" />
                <stop offset="1" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[10, 46, 82, 118].map((y) => (
              <path
                key={y}
                d={"M0 " + y + "h600"}
                stroke="#B8DCE2"
                opacity=".18"
                strokeDasharray="4 5"
              />
            ))}
            {sales ? (
              <>
                <path
                  id="curve"
                  d="M0 114 C30 114 42 88 68 93 S100 108 130 87 S170 78 193 68 S220 42 255 58 S300 84 342 55 S380 49 409 41 S436 18 470 33 S502 53 531 34 S560 29 590 10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  d="M0 114 C30 114 42 88 68 93 S100 108 130 87 S170 78 193 68 S220 42 255 58 S300 84 342 55 S380 49 409 41 S436 18 470 33 S502 53 531 34 S560 29 590 10 V130H0Z"
                  fill="url(#shade)"
                />
              </>
            ) : (
              <path d="M0 118H600" stroke="currentColor" />
            )}
          </svg>
          {sales > 0 && <i />}
          <div className="line">
            {[
              "01",
              "07",
              "14",
              "21",
              new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate(),
            ].map((d) => (
              <small key={d}>{d}</small>
            ))}
          </div>
        </div>
      </section>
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
          const s = statuses[[1, 3, 2, 5][i]];
          return (
            <button key={s} onClick={() => go(1, s)}>
              <Icon />
              <b>{devices.filter((d) => d.status === s).length}</b>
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
      <div className="line">
        <h2>Réparations en cours</h2>
        <button className="link" onClick={() => go(1, statuses[3])}>
          Tout voir <ChevronRight size={16} />
        </button>
      </div>
      {rows(repairs)}
    </>
  );
}
