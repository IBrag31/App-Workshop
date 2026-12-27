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
  ChartColumn,
  Truck,
  History,
  BookOpen,
  Database,
  Cog,
  X,
} from "lucide-react";
import { db, demo, statuses, type Device } from "./data";
import { Dashboard } from "./Dashboard";
import { Simulation, Scanner } from "./Tools";
import { Garage, Rows } from "./Garage";
import { Sheet } from "./Sheet";
import { Transfer, StorageInfo } from "./Transfer";
import { save, readDevices } from "./data";
import "./style.css";
import "./garage.css";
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
    [ready, loaded] = useState(false),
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
      setReal(await readDevices());
      mode((await d.get("preferences", "demo"))?.value ?? true);
      loaded(true);
    }).catch(unavailable);
  }, []);
  async function switchMode(value: boolean) {
    try {
      await (await db).put("preferences", { id: "demo", value });
      mode(value);
      show("");

      setFilter("");
    } catch {
      unavailable();
    }
  }
  function go(n: number, s = "") {
    setPage(n);

    setFilter(s);
    window.scrollTo(0, 0);
  }
  function dismiss() {
    if (
      !document.querySelector('.sheet[data-edit="true"]') ||
      confirm("Fermer sans enregistrer les modifications ?")
    )
      show("");
  }
  function create() {
    if (isDemo) {
      show(settings);
      return;
    }
    select(undefined);
    show(add);
  }
  function open(d: Device) {
    select(d);
    show("Fiche appareil");
  }
  function rows(list: Device[]) {
    return <Rows list={list} open={open} summary />;
  }
  async function refresh() {
    setReal(await readDevices());
    show("");
    go(1);
  }
  async function commit(d: Device | null) {
    await save(d, selected);
    if (!selected) await refresh();
    else {
      setReal(await readDevices());
      show("");
      if (d && filter && filter !== d.status) setFilter("");
    }
  }
  if (!ready) return <main>{error || "Workshop…"}</main>;
  return (
    <>
      <main>
        <header className="line">
          <h1>{page ? tabs[page] : "Workshop"}</h1>
          {isDemo && (
            <button className="badge" onClick={() => show(settings)}>
              Démo
            </button>
          )}
          <span style={{ flex: 1 }} />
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
            initialGlobal={filter === "global"}
            add={create}
            parts={() => show(menu[1])}
          />
        )}
        {page === 1 && (
          <Garage
            key={String(isDemo)}
            devices={devices}
            filter={filter}
            change={setFilter}
            open={open}
          />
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
              <button
                key={i}
                onClick={() =>
                  i === 0
                    ? go(0, "global")
                    : i === 3
                      ? go(1, statuses[8])
                      : show(i === 5 && isDemo ? settings : menu[i])
                }
              >
                <Icon />
                {menu[i]}
                <ChevronRight />
              </button>
            ))}
          </section>
        )}
        {page === 4 && <StorageInfo />}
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
          className={modal === add || modal === "Fiche appareil" ? "wide" : ""}
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={(e) => {
            e.preventDefault();
            dismiss();
          }}
        >
          <div className="line">
            <h2>{modal}</h2>
            <button aria-label="Fermer" onClick={dismiss}>
              <X />
            </button>
          </div>
          {error && <p>{error}</p>}
          {modal === settings ? (
            <>
              <p>
                Les données de démonstration sont fictives et séparées de votre
                atelier local. Ouvrez votre atelier pour ajouter ou importer des
                appareils.
              </p>
              <button className="primary" onClick={() => switchMode(!isDemo)}>
                {isDemo ? "Ouvrir mon atelier" : "Afficher la démonstration"}
              </button>
              <p>Workshop · 0.2.1</p>
            </>
          ) : modal === add || modal === "Fiche appareil" ? (
            <Sheet original={selected} readonly={isDemo} commit={commit} />
          ) : modal === menu[5] ? (
            <Transfer devices={real} done={refresh} />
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
