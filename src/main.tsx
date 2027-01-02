import { viewport, useKeyboardViewport } from "./viewport";
import { Analytics } from "./Analytics";
import { Suppliers } from "./Suppliers";
import "./workflow.css";
import { createRoot } from "react-dom/client";
import { useLayoutEffect, useRef, useEffect, useState } from "react";
import {
  PanelLeft,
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
import "./adaptive.css";
function App() {
  useKeyboardViewport();
  const [rail, setRail] = useState<boolean | null>(() => {
    try {
      const value = localStorage.getItem("workshop.rail");
      return value === null ? null : value === "true";
    } catch {
      return null;
    }
  });
  const [wide, setWide] = useState(
    () => matchMedia("(min-width:1200px)").matches,
  );
  useEffect(() => {
    const mq = matchMedia("(min-width:1200px)");
    const change = () => setWide(mq.matches);
    mq.addEventListener("change", change);
    return () => mq.removeEventListener("change", change);
  }, []);
  const reduced = rail ?? !wide;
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
    viewport().scrollTo(0, 0);
  }
  function unavailable() {
    fail(
      "Stockage local indisponible. Vérifiez les autorisations du navigateur.",
    );
  }
  useEffect(() => {
    db.then(async (d) => {
      const existing = await readDevices();
      setReal(existing);
      setRate((await d.get("preferences", "hourlyRate"))?.value ?? null);
      mode(
        (await d.get("preferences", "demo"))?.value ??
          (existing.length === 0 &&
            !(await d.count("simulations")) &&
            !(await d.count("parts")) &&
            !(await d.get("preferences", "suppliers"))),
      );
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
    viewport().scrollTo(0, 0);
  }
  const sheet = modal === add || modal === "Fiche appareil";
  const returnY = useRef(0);
  const trigger = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (sheet) {
      viewport().scrollTo(0, 0);
      document
        .querySelector<HTMLElement>(".sheet h1")
        ?.focus({ preventScroll: true });
    } else if (trigger.current) {
      trigger.current.focus({ preventScroll: true });
      viewport().scrollTo(0, returnY.current);
      trigger.current = null;
    }
  }, [sheet]);
  function remember() {
    returnY.current = viewport().scrollTop;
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
  const overlay =
    analysis !== undefined || modal === menu[1] || modal === menu[2];
  const active =
    modal ||
    (analysis !== undefined
      ? menu[0]
      : page === 1 && filter === "Archivé"
        ? menu[7]
        : page === 1 && filter === statuses[8]
          ? menu[3]
          : tabs[page]);
  async function navigate(label: string) {
    if (modal === menu[1]) {
      try {
        setReal(await readDevices());
      } catch {
        unavailable();
        return;
      }
    }
    const i = tabs.indexOf(label);
    const target = i >= 0 ? i : 1;
    const changesPage = i >= 0 || label === menu[7] || label === menu[3];
    if (
      changesPage &&
      page === 3 &&
      target !== 3 &&
      simDirty &&
      !confirm("Quitter sans enregistrer la simulation ?")
    )
      return;
    analyze(undefined);
    show("");
    if (changesPage)
      go(target, i >= 0 ? "" : label === menu[7] ? "Archivé" : statuses[8]);
    else if (label === menu[0]) analytics("");
    else {
      show(
        isDemo && (label === menu[2] || label === menu[5]) ? settings : label,
      );
      if (overlay || label === menu[1] || label === menu[2])
        viewport().scrollTo(0, 0);
    }
  }
  const shortcuts = [
    { label: menu[1], Icon: Cog },
    { label: menu[2], Icon: Truck },
    { label: menu[7], Icon: Archive },
    { label: menu[0], Icon: ChartColumn, group: "Gestion", name: "Analytics" },
    { label: menu[3], Icon: History },
    { label: "Notifications", Icon: Bell, group: "Application" },
    { label: settings, Icon: Settings, name: "Réglages" },
    { label: menu[5], Icon: Database, name: "Sauvegarde et restauration" },
  ];
  if (!ready) return <main>{error || "Workshop…"}</main>;
  return (
    <div
      className={
        "shell" + (reduced ? " reduced" : "") + (overlay ? " overlay" : "")
      }
    >
      <div id="workspace">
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
                viewport().scrollTo(0, 0);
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
          <main
            className={["home", "garage", "scanMain", "simMain", "more"][page]}
          >
            <header className={page === 2 ? "line visionHeader" : "line"}>
              <h1>
                {page === 2 ? (
                  "Workshop Vision"
                ) : page ? (
                  tabs[page]
                ) : (
                  <>
                    <span className="mobileTitle">Workshop</span>
                    <span className="wideTitle">Résumé</span>
                  </>
                )}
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
                  viewport().scrollTo(0, 0);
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
                  <button key={i} onClick={() => navigate(menu[i])}>
                    <Icon />
                    {menu[i]}
                    <ChevronRight />
                  </button>
                ))}
              </section>
            )}
            {page === 4 && <StorageInfo />}
          </main>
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
              viewport().scrollTo(0, 0);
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
                  <button
                    className="primary"
                    onClick={() => switchMode(!isDemo)}
                  >
                    {isDemo
                      ? "Ouvrir mon atelier"
                      : "Afficher la démonstration"}
                  </button>
                  <RateSetting rate={rate} update={setRate} />
                  <p>Workshop · 0.8.1</p>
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
      </div>
      {!sheet && (
        <aside className="navigation">
          <div className="sideOnly brand">
            <b>Workshop</b>
            <button
              aria-expanded={!reduced}
              aria-label={
                reduced
                  ? "Développer la barre latérale"
                  : "Réduire la barre latérale"
              }
              onClick={() => {
                setRail(!reduced);
                try {
                  localStorage.setItem("workshop.rail", String(!reduced));
                } catch {
                  /* session only */
                }
              }}
            >
              <PanelLeft size={21} />
            </button>
          </div>
          <nav aria-label="Navigation principale">
            <h2 className="sideOnly">Atelier</h2>
            <div>
              {[House, Warehouse, ScanLine, Calculator, Ellipsis].map(
                (Icon, i) => (
                  <button
                    key={i}
                    title={tabs[i]}
                    aria-label={tabs[i]}
                    aria-current={active === tabs[i] ? "page" : undefined}
                    onClick={() => navigate(tabs[i])}
                  >
                    {i === 2 ? (
                      <em>
                        <Icon size={28} />
                      </em>
                    ) : (
                      <Icon />
                    )}
                    <span>{tabs[i]}</span>
                  </button>
                ),
              )}
            </div>
            {shortcuts.map(({ label, Icon, name, group }) => (
              <section className="sideOnly" key={label}>
                {group && <h2>{group}</h2>}
                <button
                  title={name || label}
                  aria-label={name || label}
                  aria-current={active === label ? "page" : undefined}
                  onClick={() => navigate(label)}
                >
                  <Icon />
                  <span>{name || label}</span>
                </button>
              </section>
            ))}
          </nav>
        </aside>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
