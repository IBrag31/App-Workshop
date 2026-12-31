import { Analytics } from "./Analytics";
import { Suppliers } from "./Suppliers";
import "./workflow.css";
import { createRoot } from "react-dom/client";
import { useLayoutEffect, useRef, useEffect, useState } from "react";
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
  Archive,
  Truck,
  History,
  BookOpen,
  Database,
  Cog,
  X,
} from "lucide-react";
import { db, demo, statuses, type Device } from "./data";
import { Dashboard } from "./Dashboard";
import { Scanner } from "./vision/Scanner";
import type { Attachment } from "./vision/scan";
import { RateSetting } from "./Tools";
import { lazy, Suspense } from "react";
const Simulation = lazy(() => import("./Simulation"));
import { Garage, Rows } from "./Garage";
import { Sheet } from "./Sheet";
import { Transfer, StorageInfo } from "./Transfer";
import { save, readDevices } from "./data";
import "./style.css";
import "./garage.css";
import "./sheet.css";
import { Parts } from "./Parts";
const tabs = ["Résumé", "Garage", "Scanner", "Simuler", "Plus"];
const menu = [
  "Workshop Analytics",
  "Pièces détachées",
  "Fournisseurs",
  "Historique des ventes",
  "Base de connaissances",
  "Sauvegardes",
  "Paramètres",
  "Archives",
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
  const [simDirty, setSimDirty] = useState(false);
  const [rate, setRate] = useState<number | null>(null);
  const [incoming, stage] = useState<Attachment>();
  const devices = isDemo ? demo : real;
  const [analysis, analyze] = useState<string>();
  function analytics(period: string) {
    analyze(period);
    window.scrollTo(0, 0);
  }
  function unavailable() {
    fail(
      "Stockage local indisponible. Vérifiez les autorisations du navigateur.",
    );
  }
  useEffect(() => {
    db.then(async (d) => {
      setReal(await readDevices());
      setRate((await d.get("preferences", "hourlyRate"))?.value ?? null);
      mode((await d.get("preferences", "demo"))?.value ?? true);
      loaded(true);
    }).catch(unavailable);
  }, []);
  async function switchMode(value: boolean, destination = "") {
    if (
      value &&
      page === 3 &&
      simDirty &&
      !confirm("Quitter sans enregistrer la simulation ?")
    )
      return;
    try {
      await (await db).put("preferences", { id: "demo", value });
      mode(value);
      if (value && page === 3) go(0);
      show(destination);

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
  const sheet = modal === add || modal === "Fiche appareil";
  const returnY = useRef(0);
  const trigger = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (sheet) {
      window.scrollTo(0, 0);
      document
        .querySelector<HTMLElement>(".sheet h1")
        ?.focus({ preventScroll: true });
    } else if (trigger.current) {
      trigger.current.focus({ preventScroll: true });
      window.scrollTo(0, returnY.current);
      trigger.current = null;
    }
  }, [sheet]);
  function remember() {
    returnY.current = window.scrollY;
    trigger.current = document.activeElement as HTMLElement;
  }
  function dismiss() {
    stage(undefined);
    show("");
  }
  function create() {
    if (isDemo) {
      show(settings);
      return;
    }
    remember();
    stage(undefined);
    select(undefined);
    show(add);
  }
  function open(d: Device) {
    remember();
    stage(undefined);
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
    if (incoming) {
      stage(undefined);
      returnY.current = 0;
      await refresh();
      return;
    }
    if (!selected) {
      returnY.current = 0;
      await refresh();
    } else {
      setReal(await readDevices());
      if (d) select({ ...d, revision: d.revision + 1 });
      else dismiss();
    }
  }
  if (!ready) return <main>{error || "Workshop…"}</main>;
  return (
    <>
      {analysis !== undefined && (
        <div hidden={sheet}>
          <Analytics
            onChange={async (next, old) => {
              if (isDemo) return;
              await save(next, old);
              setReal(await readDevices());
            }}
            devices={devices}
            initial={analysis}
            demo={isDemo}
            open={open}
            back={() => {
              analyze(undefined);
              window.scrollTo(0, 0);
            }}
          />
        </div>
      )}
      <div
        hidden={
          analysis !== undefined ||
          sheet ||
          modal === menu[1] ||
          modal === menu[2]
        }
      >
        <main className={page === 3 ? "simMain" : undefined}>
          <header className={page === 2 ? "line visionHeader" : "line"}>
            <h1>
              {page === 2 ? "Workshop Vision" : page ? tabs[page] : "Workshop"}
            </h1>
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
              analytics={analytics}
              {...{ devices, isDemo, go, rows }}
              initialGlobal={filter === "global"}
              add={create}
              parts={() => {
                show(menu[1]);
                window.scrollTo(0, 0);
              }}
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
          {page === 2 && (
            <Scanner
              manual={create}
              devices={devices}
              activate={isDemo ? () => switchMode(false) : undefined}
              attach={(photo, d) => {
                remember();
                select(d);
                stage(photo);
                show(d ? "Fiche appareil" : add);
              }}
            />
          )}
          {page === 3 && (
            <Suspense fallback={<p>Chargement…</p>}>
              <Simulation
                onDirty={setSimDirty}
                demo={isDemo}
                devices={devices}
                rate={rate}
                activate={() => switchMode(false)}
                converted={async (id) => {
                  const rows = await readDevices();
                  setReal(rows);
                  const d = rows.find((x) => x.id === id);
                  if (d) open(d);
                }}
              />
            </Suspense>
          )}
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
                Archive,
              ].map((Icon, i) => (
                <button
                  key={i}
                  onClick={() =>
                    i === 7
                      ? go(1, "Archivé")
                      : i === 0
                        ? analytics("")
                        : i === 3
                          ? go(1, statuses[8])
                          : (show(
                              (i === 2 || i === 5) && isDemo
                                ? settings
                                : menu[i],
                            ),
                            (i === 1 || i === 2) && window.scrollTo(0, 0))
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
            {[House, Warehouse, ScanLine, Calculator, Ellipsis].map(
              (Icon, i) => (
                <button
                  key={i}
                  aria-current={page === i ? "page" : undefined}
                  onClick={() => {
                    if (
                      page !== 3 ||
                      i === 3 ||
                      !simDirty ||
                      confirm("Quitter sans enregistrer la simulation ?")
                    )
                      go(i);
                  }}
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
              ),
            )}
          </div>
        </nav>
      </div>
      {sheet ? (
        <Sheet
          reload={async () => {
            const list = await readDevices();
            setReal(list);
            const found = list.find((x) => x.id === selected?.id);
            if (!found) throw Error("Fiche introuvable");
            select(found);
            return found;
          }}
          incoming={incoming}
          original={selected}
          readonly={isDemo}
          commit={commit}
          back={dismiss}
        />
      ) : modal === menu[2] ? (
        <Suppliers back={dismiss} />
      ) : modal === menu[1] ? (
        <Parts
          key={String(isDemo)}
          activate={isDemo ? () => switchMode(false, menu[1]) : undefined}
          back={async () => {
            setReal(await readDevices());
            dismiss();
            window.scrollTo(0, 0);
          }}
        />
      ) : (
        modal && (
          <dialog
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
                  Les données de démonstration sont fictives et séparées de
                  votre atelier local. Ouvrez votre atelier pour ajouter ou
                  importer des appareils.
                </p>
                <button className="primary" onClick={() => switchMode(!isDemo)}>
                  {isDemo ? "Ouvrir mon atelier" : "Afficher la démonstration"}
                </button>
                <RateSetting rate={rate} update={setRate} />
                <p>Workshop · 0.7.0</p>
              </>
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
        )
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
