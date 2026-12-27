import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import {
  House,
  Warehouse,
  ScanLine,
  Calculator,
  Ellipsis,
  Bell,
  Settings,
  Plus,
  ChevronRight,
  WashingMachine,
  Refrigerator,
  Heater,
  ChartColumn,
  Truck,
  History,
  BookOpen,
  Database,
  Cog,
  X,
  Search,
} from "lucide-react";
import { db, demo, statuses, type Device } from "./data";
import { Dashboard } from "./Dashboard";
import { Simulation, Scanner } from "./Tools";
import "./style.css";
const tabs = ["Résumé", "Garage", "Scanner", "Simuler", "Plus"];
const menu = [
  "Statistiques financières",
  "Stock de pièces",
  "Fournisseurs",
  "Historique des ventes",
  "Base de connaissances",
  "Sauvegardes",
  "Paramètres",
];
const add = "Ajouter un appareil",
  settings = menu[6];
function App() {
  const [page, setPage] = useState(0),
    [filter, setFilter] = useState(""),
    [query, search] = useState(""),
    [modal, show] = useState(""),
    [selected, select] = useState<Device>(),
    [real, setReal] = useState<Device[]>([]),
    [isDemo, mode] = useState(true),
    [error, fail] = useState("");
  const devices = isDemo ? demo : real;
  function unavailable() {
    fail(
      "Stockage local indisponible. Vérifiez les autorisations du navigateur.",
    );
  }
  useEffect(() => {
    db.then(async (d) => {
      setReal(await d.getAll("devices"));
      mode((await d.get("preferences", "demo"))?.value ?? true);
    }).catch(unavailable);
  }, []);
  async function switchMode(value: boolean) {
    try {
      await (await db).put("preferences", { id: "demo", value });
      mode(value);
      show("");
      search("");
      setFilter("");
    } catch {
      unavailable();
    }
  }
  function go(n: number, s = "") {
    setPage(n);
    search("");
    setFilter(s);
    window.scrollTo(0, 0);
  }
  function create() {
    select(undefined);
    show(add);
  }
  function rows(list: Device[]) {
    return (
      <section className="list">
        {list.length ? (
          list.map((d) => {
            const Icon =
              d.type === "Réfrigérateur"
                ? Refrigerator
                : d.type === "Four"
                  ? Heater
                  : WashingMachine;
            return (
              <button
                key={d.id}
                onClick={() => {
                  select(d);
                  show("Fiche appareil");
                }}
              >
                <em>
                  <Icon />
                </em>
                <div>
                  {d.type} {d.brand}
                  <small>{d.ref}</small>
                </div>
                <span>{page ? d.status : d.plan}</span>
                <ChevronRight size={19} />
              </button>
            );
          })
        ) : (
          <p>Aucun appareil à afficher.</p>
        )}
      </section>
    );
  }
  return (
    <>
      <main>
        <header className="line">
          <h1>{page ? tabs[page] : "Workshop"}</h1>
          <button className="badge" onClick={() => show(settings)}>
            {isDemo ? "Démo" : "Mon atelier"}
          </button>
          {page === 1 ? (
            <button className="primary" aria-label={add} onClick={create}>
              <Plus />
            </button>
          ) : (
            <>
              <button
                aria-label="Notifications"
                onClick={() => show("Notifications")}
              >
                <Bell />
              </button>
              <button aria-label={settings} onClick={() => show(settings)}>
                <Settings />
              </button>
            </>
          )}
        </header>
        {error && <p role="alert">{error}</p>}
        {page === 0 && (
          <Dashboard
            {...{ devices, isDemo, go, rows }}
            add={create}
            parts={() => show(menu[1])}
          />
        )}
        {page === 1 && (
          <>
            <label className="search">
              <Search />
              <input
                placeholder="Rechercher un appareil"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            <div className="filters">
              {["", ...statuses].map((s) => (
                <button
                  key={s}
                  aria-pressed={filter === s}
                  onClick={() => setFilter(s)}
                >
                  {s || "Tous"}
                </button>
              ))}
            </div>
            {rows(
              devices.filter(
                (d) =>
                  (!filter || d.status === filter) &&
                  [d.type, d.brand, d.ref]
                    .join(" ")
                    .toLowerCase()
                    .includes(query.toLowerCase().trim()),
              ),
            )}
          </>
        )}
        {page === 2 && <Scanner manual={create} />}
        {page === 3 && <Simulation />}
        {page === 4 && (
          <section className="list">
            {[
              ChartColumn,
              Cog,
              Truck,
              History,
              BookOpen,
              Database,
              Settings,
            ].map((Icon, i) => (
              <button key={i} onClick={() => show(menu[i])}>
                <Icon />
                {menu[i]}
                <ChevronRight />
              </button>
            ))}
          </section>
        )}
      </main>
      <nav>
        <div>
          {[House, Warehouse, ScanLine, Calculator, Ellipsis].map((Icon, i) => (
            <button
              key={i}
              aria-current={page === i ? "page" : undefined}
              onClick={() => go(i)}
            >
              {i === 2 ? (
                <em>
                  <Icon size={28} />
                </em>
              ) : (
                <Icon />
              )}
              {tabs[i]}
            </button>
          ))}
        </div>
      </nav>
      {modal && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={() => show("")}
        >
          <div className="line">
            <h2>{modal}</h2>
            <button aria-label="Fermer" onClick={() => show("")}>
              <X />
            </button>
          </div>
          {error && <p>{error}</p>}
          {modal === settings ? (
            <>
              <p>
                Les données de démonstration sont fictives et séparées de votre
                atelier local.
              </p>
              <button className="primary" onClick={() => switchMode(!isDemo)}>
                {isDemo ? "Ouvrir mon atelier" : "Afficher la démonstration"}
              </button>
              <p>Workshop · 0.1.0</p>
            </>
          ) : modal === add || modal === "Fiche appareil" ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const fields = Object.fromEntries(
                  new FormData(e.currentTarget),
                );
                const device = {
                  ...fields,
                  id: selected?.id ?? crypto.randomUUID(),
                } as Device;
                try {
                  const d = await db;
                  const tx = d.transaction(
                    ["devices", "preferences"],
                    "readwrite",
                  );
                  await Promise.all([
                    tx.objectStore("devices").put(device),
                    tx
                      .objectStore("preferences")
                      .put({ id: "demo", value: false }),
                    tx.done,
                  ]);
                  setReal(await d.getAll("devices"));
                  mode(false);
                  show("");
                  go(1);
                } catch {
                  unavailable();
                }
              }}
            >
              {isDemo && (
                <p>
                  {selected
                    ? "Exemple en lecture seule."
                    : "L’enregistrement ouvrira votre atelier réel."}
                </p>
              )}
              <fieldset disabled={isDemo && !!selected}>
                {(["type", "brand", "ref", "plan"] as const).map((key, i) => (
                  <label key={key}>
                    {
                      [
                        "Type d’appareil",
                        "Marque",
                        "Référence",
                        "Intervention prévue",
                      ][i]
                    }
                    <input
                      name={key}
                      defaultValue={selected?.[key]}
                      required={!i}
                      pattern={i ? undefined : ".*\\S.*"}
                    />
                  </label>
                ))}
                <label>
                  Statut
                  <select name="status" defaultValue={selected?.status}>
                    {statuses.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                {!(isDemo && selected) && (
                  <button className="primary">Enregistrer</button>
                )}
              </fieldset>
            </form>
          ) : (
            <p>
              {modal === "Notifications"
                ? "Aucune notification."
                : "Cette rubrique sera disponible dans une prochaine version."}
            </p>
          )}
        </dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
