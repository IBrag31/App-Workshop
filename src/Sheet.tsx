import { viewport } from "./viewport";
import { EstimateReview } from "./Tools";
import { sources, conditions } from "./model";
import { Recap, CancelSale, Timeline } from "./Workflow";
import {
  primary,
  activeStates,
  workflow,
  labelStatus,
  waiting,
  warnings,
  changes,
  passed,
  today,
} from "./model";
import { useState, useEffect, type ReactNode } from "react";
import {
  ChevronLeft,
  Ellipsis,
  ChevronDown,
  ScanLine,
  Clock,
  Check,
  Circle,
  ContactRound,
  Wrench,
  Wallet,
  Images,
  Pencil,
  Archive,
  ArchiveRestore,
  Trash2,
  Plus,
} from "lucide-react";
import {
  type Device,
  schema,
  validate,
  statuses,
  money,
  finance,
  normalize,
  pending,
  sold,
} from "./model";
import { duration, Investment, Returns, euros } from "./Investment";
import { Thumb, Result, investment } from "./Garage";
import { Scanner } from "./vision/Scanner";
import { attach, type Attachment } from "./vision/scan";
import { event as partEvent } from "./partsStore";
import { Parts } from "./Parts";
import { total } from "./model";
import { PicturesPanel } from "./Pictures";

function controls(type: string) {
  const key = normalize(type);
  if (key.includes("lavelinge"))
    return ["Remplissage et vidange", "Essorage", "Absence de fuite visible"];
  if (key.includes("sechelinge"))
    return ["Rotation du tambour", "Séchage", "Nettoyage des filtres"];
  if (key.includes("vaisselle"))
    return ["Aspersion", "Vidange", "État des joints"];
  if (key.includes("four"))
    return ["Montée en température", "Régulation", "Fermeture de porte"];
  if (/frigo|refrig|congel/.test(key))
    return ["Température stabilisée", "Fermeture de porte"];
  return [];
}
const repairs = {
  symptoms: "Symptômes constatés",
  diagnosis: "Diagnostic",
  codes: "Codes erreurs",
  measures: "Mesures techniques",
  repairNotes: "Notes de réparation",
  plan: "Intervention prévue",
};
const blank = {
  expenses: {
    category: "Pièces détachées",
    amount: null,
    date: null,
    forecast: false,
  },
  jobs: { description: "", date: null, minutes: null, done: false },
  parts: { name: "", ref: null, supplier: null, state: "Nécessaire" },
  checks: { label: "", done: false },
};
const blocks = {
  jobs: [
    "Chronologie des interventions",
    "Ajouter une intervention",
    {
      description: "Intervention",
      date: "Date",
      minutes: "Durée (min)",
      done: "Réalisée",
    },
  ],
  parts: [
    "Pièces détachées",
    "Ajouter une pièce",
    {
      name: "Pièce",
      ref: "Référence",
      supplier: "Fournisseur",
      price: "Prix indicatif",
      state: "Suivi",
    },
  ],
  checks: [
    "Contrôle qualité",
    "Ajouter un contrôle",
    { label: "Point à vérifier", done: "Vérifié" },
  ],
  expenses: [
    "Dépenses hors achat",
    "Ajouter une dépense",
    {
      title: "Désignation",
      category: "Catégorie",
      amount: "Montant",
      date: "Date de dépense",
      forecast: "Prévisionnelle",
    },
  ],
} as const;
const options: Record<string, readonly string[]> = {
  source: sources,
  condition: conditions,
  state: ["Nécessaire", "Commandée", "Reçue"],
  category: [
    "Pièces détachées",
    "Livraison",
    "Déplacement",
    "Autres",
    "Pièces et livraison",
  ],
};
const amounts = [
  "fee",
  "price",
  "amount",
  "purchase",
  "estimate",
  "sale",
  "original",
];
type Values = Record<string, unknown>;
function strGrade(value: unknown) {
  return conditions.indexOf(String(value));
}
function Field({
  name,
  label,
  value,
  edit,
  change,
}: {
  name: string;
  label: string;
  value: unknown;
  edit: boolean;
  change: (v: unknown) => void;
}) {
  const euro = amounts.includes(name),
    num = euro || ["minutes", "year"].includes(name),
    date = ["date", "sold", "acquired"].includes(name);
  const [raw, set] = useState<string>();
  if (!edit)
    return (
      <div
        className={"datum datum-" + name}
        data-grade={name === "condition" ? strGrade(value) : undefined}
      >
        <small>{label}</small>
        {value == null ? (
          <span>—</span>
        ) : typeof value === "boolean" ? (
          value ? (
            "Oui"
          ) : name === "done" && label === "Réalisée" ? (
            "Prévue"
          ) : (
            "Non"
          )
        ) : euro ? (
          money(Number(value))
        ) : name === "minutes" ? (
          duration(Number(value))
        ) : date ? (
          String(value).split("-").reverse().join("/")
        ) : (
          String(value)
        )}
      </div>
    );
  const str = value == null ? "" : String(value);
  if (typeof value === "boolean")
    return (
      <label className="tick">
        <input
          name={name}
          type="checkbox"
          checked={value}
          onChange={(e) => change(e.target.checked)}
        />
        {label}
      </label>
    );
  return (
    <label>
      {label}
      {euro ? " (€)" : ""}
      {name === "type" ? " *" : ""}
      {options[name] ? (
        <select
          name={name}
          value={str}
          data-grade={name === "condition" ? strGrade(str) : undefined}
          onChange={(e) => change(e.target.value || null)}
        >
          {["source", "condition"].includes(name) && (
            <option value="">
              {name === "source" ? "Non renseignée" : "Non renseigné"}
            </option>
          )}
          {Array.from(new Set([...options[name], str]))
            .filter(Boolean)
            .map((o) => (
              <option key={o}>{o}</option>
            ))}
        </select>
      ) : [
          "notes",
          "specs",
          "repairNotes",
          "measures",
          "diagnosis",
          "symptoms",
          "plan",
          "description",
        ].includes(name) ? (
        <textarea
          rows={3}
          name={name}
          value={str}
          onChange={(e) =>
            change(e.target.value || (name === "type" ? "" : null))
          }
          placeholder="—"
        />
      ) : num ? (
        <input
          name={name}
          type="text"
          inputMode={euro ? "decimal" : "numeric"}
          placeholder="—"
          value={
            raw ??
            (euro && str
              ? (Number(value) / 100).toFixed(2).replace(".", ",")
              : str)
          }
          onChange={(e) => {
            const s = e.target.value;
            if (!(euro ? /^\d{0,9}([,.]\d{0,2})?$/ : /^\d{0,9}$/).test(s))
              return;
            set(s);
            change(
              s && /\d/.test(s)
                ? Math.round(Number(s.replace(",", ".")) * (euro ? 100 : 1))
                : null,
            );
          }}
        />
      ) : (
        <input
          name={name}
          type={date ? "date" : "text"}
          placeholder="—"
          value={str}
          onChange={(e) =>
            change(e.target.value || (name === "type" ? "" : null))
          }
        />
      )}
    </label>
  );
}
export function Sheet({
  reload,
  incoming,
  back,
  original,
  readonly,
  commit,
}: {
  reload: () => Promise<Device>;
  back: () => void;
  incoming?: Attachment;
  original?: Device;
  readonly: boolean;
  commit: (d: Device | null) => Promise<void>;
}) {
  const [d, update] = useState<Device>(() => {
    const base = original ?? {
      ...schema.parse({
        id: crypto.randomUUID(),
        type: "Nouveau",
        status: "Acquis",
        created: new Date().toISOString(),
        brand: null,
        ref: null,
      }),
      type: "",
    };
    return incoming ? attach(base, incoming) : base;
  });
  const [edit, editing] = useState(!original || !!incoming),
    [tab, move] = useState(0),
    [busy, setBusy] = useState(false),
    [error, fail] = useState(""),
    [generation, reset] = useState(0);
  const f = finance(d),
    inv = investment(d);
  const [panel, popup] = useState<"menu" | "status" | "sale" | null>(null);
  const [fee, setFee] = useState<number | null>(null);
  const [sale, setSale] = useState<number | null>(null),
    [date, setDate] = useState<string | null>(null);

  const [dirty, markDirty] = useState(!!incoming);
  const [partFocus, focusPart] = useState("");
  const [scanning, scan] = useState(false);
  useEffect(() => {
    if (!dirty && !(panel === "sale" && (sale !== null || date))) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, panel, sale, date]);
  function leave(cancel = false) {
    if (
      busy ||
      (dirty && !confirm("Abandonner les modifications non enregistrées ?"))
    )
      return;
    if (cancel && original && !incoming) {
      markDirty(false);
      update(original);
      editing(false);
      fail("");
      reset(generation + 1);
    } else back();
  }
  function begin(target?: string) {
    editing(true);
    popup(null);
    if (target)
      requestAnimationFrame(() => {
        const el = document.getElementById(target);
        el?.scrollIntoView({ block: "start" });
        el?.querySelector<HTMLElement>("input,textarea,select")?.focus({
          preventScroll: true,
        });
      });
  }
  function navigate(i: number) {
    move(i);
    viewport().scrollTo(0, 0);
  }
  function card(
    id: string,
    title: string,
    content: ReactNode,
    action?: ReactNode,
  ) {
    return (
      <section id={id} className="block">
        <div className="blockTitle">
          <h2>{title}</h2>
          {!readonly &&
            (action ??
              (!edit && (
                <button
                  className="round"
                  aria-label={"Modifier · " + title}
                  onClick={() => begin(id)}
                >
                  <Pencil size={17} />
                </button>
              )))}
        </div>
        {content}
      </section>
    );
  }

  function patch(v: Values) {
    markDirty(true);
    update((old) => ({ ...old, ...v }));
  }
  function fields(
    labels: Record<string, string>,
    obj: Values = d,
    onChange = patch,
  ) {
    return (
      <div className="details">
        {Object.entries(labels).map(([k, label]) => (
          <Field
            key={k + generation + Number(edit)}
            name={k}
            label={label}
            value={obj[k]}
            edit={edit}
            change={(v) => onChange({ [k]: v })}
          />
        ))}
      </div>
    );
  }
  function group(k: keyof typeof blocks) {
    const [title, add, labels] = blocks[k];
    const items = d[k] as Values[];
    const ordered = items.map((item, i) => ({ item, i }));
    if (k === "jobs" && !edit)
      ordered.sort((a, b) =>
        String(a.item.date ?? "9999").localeCompare(
          String(b.item.date ?? "9999"),
        ),
      );
    const checked = d.checks.filter((c) => c.done).length;
    const suggest = controls(d.type || "");
    function change(i: number, v: Values) {
      editing(true);
      patch({
        [k]: items.map((item, j) => (i === j ? { ...item, ...v } : item)),
      });
    }
    function append() {
      patch({
        [k]: [
          ...items,
          k === "expenses"
            ? { ...blank.expenses, forecast: pending(d) }
            : k === "jobs"
              ? { ...blank.jobs, id: crypto.randomUUID() }
              : blank[k],
        ],
      });
      begin(k + items.length);
    }
    return card(
      k,
      title,
      <>
        {k === "checks" && (
          <>
            <div className="progress">
              <progress value={checked} max={items.length || 1} />
              <b>
                {checked} / {items.length}
              </b>
            </div>
            <p>Suivi personnalisé, sans certification de sécurité.</p>
            {!items.length && !!suggest.length && !readonly && (
              <button
                className="link"
                onClick={() => {
                  editing(true);
                  patch({
                    checks: suggest.map((label) => ({ label, done: false })),
                  });
                }}
              >
                Suggestions · {d.type}
              </button>
            )}
          </>
        )}
        {k === "parts" && (
          <p>
            Prix indicatifs. Saisissez chaque achat une seule fois dans Finances
            → Dépenses.
          </p>
        )}
        {!items.length && (
          <p>
            {
              {
                jobs: "Aucune intervention enregistrée",
                expenses: "Aucune dépense supplémentaire",
                parts: "Aucune pièce renseignée",
                checks: "Aucun contrôle défini",
              }[k]
            }
          </p>
        )}
        {ordered.map(({ item, i }) => {
          const job = d.jobs[i],
            e = d.expenses[i],
            part = d.parts[i],
            c = d.checks[i];
          if (k === "expenses" && d.parts.some((p) => p.expenseId === e.id))
            return (
              <article key={e.id} className="entry">
                <div>
                  <b>{e.title || e.category}</b>
                  <small>
                    {e.forecast ? "Prévisionnelle" : "Réelle"} ·{" "}
                    {e.date?.split("-").reverse().join("/") || "Sans date"} ·
                    Modifier dans Pièces nécessaires
                  </small>
                </div>
                <b>{euros(e.amount)}</b>
              </article>
            );
          return (
            <article id={k + i} key={i}>
              {!edit ? (
                <div className="entry">
                  {k === "jobs" ? (
                    <>
                      <i className={job.done ? "gain" : ""}>
                        {job.done ? <Check /> : <Clock />}
                      </i>
                      <div>
                        <b>{job.description}</b>
                        <small>
                          {job.done ? "Réalisée" : "Prévue"} ·{" "}
                          {job.date?.split("-").reverse().join("/") ||
                            "Sans date"}{" "}
                          · {duration(job.minutes)}
                        </small>
                      </div>
                    </>
                  ) : k === "expenses" ? (
                    <>
                      <div>
                        <b>{e.title || e.category}</b>
                        <small>
                          {e.title && e.category + " · "}
                          {e.forecast ? "Prévisionnelle" : "Réelle"}
                          {e.date &&
                            " · " + e.date.split("-").reverse().join("/")}
                        </small>
                      </div>
                      <b>{euros(e.amount)}</b>
                    </>
                  ) : k === "parts" ? (
                    <>
                      <div>
                        <b>{part.name}</b>
                        <small>
                          {[part.ref, part.supplier, part.state]
                            .filter(Boolean)
                            .join(" · ")}
                        </small>
                      </div>
                      <b>{euros(part.price)}</b>
                    </>
                  ) : (
                    <label className="tick">
                      <input
                        type="checkbox"
                        checked={c.done}
                        disabled={readonly}
                        onChange={() => change(i, { done: !c.done })}
                      />
                      {c.label}
                    </label>
                  )}
                  {!readonly && (
                    <button
                      aria-label={"Modifier · " + title + " " + (i + 1)}
                      className="round"
                      onClick={() => begin(k + i)}
                    >
                      <Pencil size={16} />
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {fields(labels, item, (v) => change(i, v))}
                  <button
                    className="loss remove"
                    onClick={() => {
                      if (confirm("Retirer cette ligne ?")) {
                        patch({ [k]: items.filter((_, j) => i !== j) });
                        reset(generation + 1);
                      }
                    }}
                  >
                    <Trash2 size={17} />
                    Retirer
                  </button>
                </>
              )}
            </article>
          );
        })}
      </>,
      <button className="round" aria-label={add} onClick={append}>
        <Plus size={21} />
      </button>,
    );
  }
  async function persist(next: Device | null) {
    try {
      if (next) {
        if (next.year !== null && (next.year < 1800 || next.year > 2200))
          throw Error("Identité · saisissez une année entre 1800 et 2200.");
        if (!next.type?.trim()) throw Error("Renseignez le type d’appareil.");
        if (
          original?.reference &&
          pending(original) &&
          !pending(next) &&
          next.purchase === null
        )
          throw Error(
            "Finances · renseignez le prix réellement payé, ou 0 pour un don.",
          );
        if (
          original &&
          pending(original) &&
          !pending(next) &&
          !confirm(
            "Confirmer l’acquisition et comptabiliser le prix d’achat renseigné ?",
          )
        )
          return;
        let automatic = !!original && sold(next) !== sold(original);
        if (
          passed(next) &&
          (!original || !passed(original)) &&
          !pending(next) &&
          !sold(next) &&
          !["Archivé", "En vente", "Prêt à vendre", statuses[3]].includes(
            next.status,
          )
        ) {
          if (
            confirm(
              [
                "Tous les contrôles internes sont validés.",
                warnings(next),
                "Passer au statut « Prêt à vendre » ?",
              ]
                .filter(Boolean)
                .join("\n"),
            )
          ) {
            next = { ...next, status: "Prêt à vendre" };
            automatic = true;
          }
        }
        if (original?.status !== next.status)
          next = {
            ...next,
            history: [
              ...next.history,
              {
                at: new Date().toISOString(),
                status: next.status,
                auto: automatic,
              },
            ],
          };
        if (next.expenses.some((e) => e.amount == null))
          throw Error("Finances · indiquez le montant de chaque dépense.");
        if (
          next.jobs.some((j) => !j.description?.trim()) ||
          next.parts.some((p) => !p.name?.trim()) ||
          next.checks.some((c) => !c.label?.trim())
        )
          throw Error("Réparation · complétez ou retirez les lignes vides.");
        next = {
          ...next,
          parts: next.parts.map((p) =>
            String(p.state) === "Reçue" ? { ...p, received: 1 } : p,
          ),
        };
        const parsed = schema.safeParse(next);
        if (!parsed.success)
          throw Error(
            "Champ invalide ou incomplet · " +
              parsed.error.issues.map((i) => i.path.join(" ")).join(", "),
          );
        next = changes(original, validate(parsed.data));
        if (!original)
          for (const part of next.parts) part.history = [partEvent(part, next)];
      }
      setBusy(true);
      await commit(next);
      if (next && original) {
        update({ ...next, revision: next.revision + 1 });
        markDirty(false);
        editing(false);
        reset(generation + 1);
        fail("");
        popup(null);
        setBusy(false);
      }
    } catch (e) {
      fail(
        e instanceof DOMException && e.name === "QuotaExceededError"
          ? "Stockage plein. Libérez de l’espace ou retirez une photo, puis réessayez."
          : e instanceof Error
            ? e.message
            : "Échec de l’enregistrement",
      );
      setBusy(false);
    }
  }
  const brand = normalize(d.brand ?? "");
  const ids: Record<string, string> = {};
  if (/bosch|siemens|neff|gaggenau|balay/.test(brand) || d.identifiers?.enr)
    ids.enr = "E-Nr";
  if (/bosch|siemens|neff|gaggenau|balay/.test(brand) || d.identifiers?.fd)
    ids.fd = "FD";
  if (/electrolux|aeg|zanussi|arthurmartin/.test(brand) || d.identifiers?.pnc)
    ids.pnc = "PNC";
  const cumulative = d.jobs.reduce(
    (t, j) => t + (j.done ? (j.minutes ?? 0) : 0),
    0,
  );
  const archived = d.status === "Archivé";
  function closePanel() {
    if (
      panel === "sale" &&
      (sale !== null || date) &&
      !confirm("Abandonner la saisie de la vente ?")
    )
      return;
    popup(null);
    fail("");
  }
  function changeStatus(status: Device["status"]) {
    popup(null);
    if (status === d.status) return;
    if (
      original?.reference &&
      pending(original) &&
      pending(d) &&
      status !== d.status
    ) {
      begin();
      patch({ status, purchase: null });
      navigate(2);
      return;
    }
    if (edit) {
      patch({ status });
      return;
    }
    if (status === "Vendu") {
      startSale();
      return;
    }
    if (sold(d) && (d.sale !== null || d.sold)) {
      fail(
        "Pour corriger une vente, modifiez ensemble son statut et ses données dans Finances.",
      );
      return;
    }
    persist({ ...d, status });
  }
  function startSale() {
    setSale(d.sale);
    setFee(d.flow?.fee ?? null);
    setDate(d.sold);
    fail("");
    popup("sale");
  }
  const closing: Device = {
    ...d,
    status: "Vendu",
    previous: null,
    sale,
    sold: date,
    flow: {
      ...workflow(d),
      fee,
      beforeSale: sold(d) ? workflow(d).beforeSale : d.status,
    },
  };
  const validSale =
    sale !== null &&
    date &&
    date <= today() &&
    (!d.acquired || date >= d.acquired);
  if (partFocus)
    return (
      <Parts
        focus={partFocus}
        device={d}
        back={async () => {
          try {
            update(await reload());
          } catch {
            fail("Impossible de recharger la fiche.");
          }
          focusPart("");
          viewport().scrollTo(0, 0);
        }}
      />
    );
  if (scanning)
    return (
      <main>
        <Scanner
          target={d}
          back={() => {
            scan(false);
            viewport().scrollTo(0, 0);
          }}
          attach={(photo) => {
            update(attach(d, photo));
            markDirty(true);
            editing(true);
            scan(false);
            viewport().scrollTo(0, 0);
          }}
        />
      </main>
    );
  const readings = d.pictures.flatMap(
    (p) => p.scans?.map((s) => ({ s, p })) ?? [],
  );
  return (
    <main className="sheet">
      <header className="bar">
        <button
          className="round"
          disabled={busy}
          aria-label="Retour"
          onClick={() => leave()}
        >
          <ChevronLeft />
        </button>
        <h1 tabIndex={-1}>
          {original ? "Fiche appareil" : "Ajouter un appareil"}
        </h1>
        {!readonly && !edit && (
          <>
            <button
              className="round"
              aria-label="Modifier"
              onClick={() => begin()}
            >
              <Pencil size={20} />
            </button>
            <button
              className="round"
              aria-label="Actions de la fiche"
              aria-haspopup="dialog"
              onClick={() => popup("menu")}
            >
              <Ellipsis />
            </button>
          </>
        )}
      </header>
      <div className="device">
        <Thumb d={d} />
        <div>
          <h2>
            {d.type || "Nouvel appareil"} {d.brand}
          </h2>
          <small>{d.ref || d.model || "—"}</small>
          {!edit && (
            <button
              className={"status tone t" + statuses.indexOf(d.status)}
              disabled={readonly || archived || busy || sold(d)}
              onClick={() => popup("status")}
            >
              {labelStatus(d.status)}
              {!readonly && !archived && !sold(d) && <ChevronDown size={16} />}
            </button>
          )}
        </div>
      </div>
      {waiting(d) && <p className="waitBadge">En attente de pièces</p>}
      {d.status === statuses[3] && (
        <p role="alert">
          Ancien statut en attente. Choisissez le statut principal depuis la
          pastille pour confirmer la situation.
        </p>
      )}
      {edit && !archived && !sold(d) && (
        <label>
          Statut
          <select
            name="status"
            value={d.status}
            onChange={(e) => changeStatus(e.target.value as Device["status"])}
          >
            {d.status === statuses[3] && (
              <option value={statuses[3]}>À confirmer</option>
            )}
            {primary
              .filter((s) => s !== "Vendu")
              .map((s) => (
                <option key={s} value={s}>
                  {labelStatus(s)}
                </option>
              ))}
          </select>
        </label>
      )}
      {pending(d) && <p>Projet · Aucun capital engagé avant confirmation.</p>}
      <section className="figures">
        <div>
          <small>{inv.label}</small>
          <b>{euros(inv.value)}</b>
        </div>
        <div>
          <small>Bénéfice {sold(d) ? "réalisé" : "potentiel"}</small>
          <Result value={f.profit} />
        </div>
      </section>
      <div className="tabs">
        {[ContactRound, Wrench, Wallet, Images].map((Icon, i) => (
          <button
            disabled={busy}
            key={i}
            aria-pressed={tab === i}
            onClick={() => navigate(i)}
          >
            <em>
              <Icon size={22} />
            </em>
            {["Identité", "Réparation", "Finances", "Photos"][i]}
          </button>
        ))}
      </div>
      <div className="panels" key={tab}>
        {(tab === 0 || tab === 3) && !readonly && (
          <section className="block scans">
            <button
              disabled={busy}
              className="link"
              onClick={() => {
                scan(true);
                viewport().scrollTo(0, 0);
              }}
            >
              <ScanLine size={21} />
              Scanner la plaque
            </button>
            {readings.length > 0 && (
              <small>
                Workshop Vision · {readings.length} lecture(s)
                {dirty ? " · Modifications à enregistrer" : ""}
              </small>
            )}
            {readings.map(({ s, p }) => (
              <details key={s.id}>
                <summary>
                  <img src={p.thumb} alt="Plaque" />{" "}
                  {new Date(s.at).toLocaleString("fr")} ·{" "}
                  {s.confidence === null
                    ? "—"
                    : Math.round(s.confidence) + " %"}
                </summary>
                <p>Texte corrigé</p>
                <pre>{s.corrected || "—"}</pre>
                <p>Texte brut</p>
                <pre>{s.raw || "—"}</pre>
                {s.passes && (
                  <details>
                    <summary>Passes OCR</summary>
                    {s.passes.map((v, i) => (
                      <div key={i}>
                        {v.label}
                        {v.chosen ? " · retenue" : ""}
                        <pre>{v.text || "—"}</pre>
                      </div>
                    ))}
                  </details>
                )}
                <small>{s.engine}</small>
              </details>
            ))}
          </section>
        )}

        {tab === 0 && (
          <>
            {card(
              "identity",
              "Identification",
              <>
                {fields({
                  type: "Type d’appareil",
                  brand: "Marque",
                  model: "Modèle",
                  ref: "Référence commerciale",
                  technical: "Référence technique",
                  serial: "Numéro de série",
                })}
                {Object.keys(ids).length > 0 &&
                  fields(ids, d.identifiers ?? {}, (v) =>
                    patch({ identifiers: { ...d.identifiers, ...v } }),
                  )}
                {fields({
                  maker: Object.keys(ids).length
                    ? "Autres identifiants"
                    : "Identifiants constructeur",
                })}
              </>,
            )}
            {card(
              "specs",
              "Caractéristiques techniques",
              fields({
                year: "Année de fabrication",
                original: "Prix neuf d’origine",
                specs: "Caractéristiques · " + (d.type || "Appareil"),
              }),
            )}
            {card(
              "acquisition",
              "Acquisition",
              fields({
                acquired: "Date d’achat",
                source: "Provenance",
                sourceDetail: "Précisions sur la provenance",
                condition: "État général à l’acquisition",
              }),
            )}
            {card("notes", "Notes complémentaires", fields({ notes: "Notes" }))}
            {card(
              "history",
              "Historique des événements",
              <>
                <Timeline d={d} />
                <small>Identifiant · {d.id}</small>
              </>,
              <></>,
            )}
          </>
        )}
        {tab === 1 && (
          <>
            {card("diagnostic", "Diagnostic", fields(repairs))}
            {group("jobs")}
            {!original
              ? group("parts")
              : card(
                  "parts",
                  "Pièces nécessaires",
                  <>
                    {d.parts.map((p) => (
                      <button
                        className="partEntry"
                        key={p.id}
                        disabled={edit || readonly || busy}
                        onClick={() => {
                          focusPart(p.id);
                          viewport().scrollTo(0, 0);
                        }}
                      >
                        <span>
                          {p.name} × {p.quantity}
                          <small>
                            {p.state} · {p.received}/{p.quantity} reçue(s) ·{" "}
                            {euros(total(p))}
                          </small>
                        </span>
                        <i className="round">
                          <Pencil size={17} />
                        </i>
                      </button>
                    ))}
                    {!d.parts.length && <p>Aucune pièce renseignée</p>}
                    {edit ? (
                      <small>Enregistrez la fiche pour gérer les pièces.</small>
                    ) : (
                      !readonly && (
                        <button
                          className="link"
                          disabled={busy}
                          onClick={() => {
                            focusPart("pick");
                            viewport().scrollTo(0, 0);
                          }}
                        >
                          Associer une pièce existante
                        </button>
                      )
                    )}
                  </>,
                  <button
                    className="round"
                    disabled={busy || edit}
                    aria-label="Ajouter une pièce"
                    onClick={() => {
                      focusPart("new");
                      viewport().scrollTo(0, 0);
                    }}
                  >
                    <Plus />
                  </button>,
                )}
            {!readonly && !archived && !sold(d) && (
              <label className="tick extraWait">
                <input
                  type="checkbox"
                  checked={!!d.flow?.manual}
                  onChange={(e) => {
                    editing(true);
                    patch({
                      flow: { ...workflow(d), manual: e.target.checked },
                    });
                  }}
                />
                Attente supplémentaire de pièces
              </label>
            )}
            {group("checks")}
            {warnings(d) && <p className="waitBadge">{warnings(d)}</p>}
          </>
        )}
        {tab === 2 && (
          <>
            {card(
              "cost",
              "Investissement total",
              <>
                <Investment d={d} />
                {original?.reference && pending(original) && !pending(d) && (
                  <p>
                    Indiquez le prix réellement payé. Les frais estimés restent
                    prévisionnels. Modifiez chaque ligne payée et décochez «
                    Prévisionnelle » uniquement après paiement.
                  </p>
                )}
                {edit &&
                  fields({
                    purchase: pending(d) ? "Achat envisagé" : "Prix d’achat",
                    acquired: "Date d’achat",
                  })}
              </>,
            )}
            <EstimateReview d={d} />
            {group("expenses")}
            {d.expenses.some((e) => e.changes?.length) && (
              <section className="block">
                <details>
                  <summary>Historique des dépenses liées</summary>
                  {d.expenses.flatMap(
                    (e) =>
                      e.changes?.map((h, i) => (
                        <p key={e.id + i}>
                          {e.title || e.category} ·{" "}
                          {new Date(h.at).toLocaleString("fr")}
                          <br />
                          {money(h.before)} (
                          {h.wasForecast ? "prévision" : "réel"}) →{" "}
                          {money(h.after)} ({h.forecast ? "prévision" : "réel"})
                          · Remboursé {money(h.refund)}
                        </p>
                      )) ?? [],
                  )}
                </details>
              </section>
            )}
            {card(
              "time",
              "Temps de travail",
              <>
                <p>Interventions réalisées · {duration(cumulative)}</p>
                {fields({ minutes: "Durée manuelle (min)" })}
                <p>
                  La durée manuelle remplace le cumul pour le gain horaire.
                  Videz le champ pour réutiliser le cumul.
                </p>
              </>,
            )}
            {card(
              "resale",
              "Revente",
              <>
                {fields({ estimate: "Revente estimée" })}
                {sold(d) && (
                  <p>
                    Vente réelle · {euros(d.sale)} · {d.sold || "Sans date"}
                    <br />
                    Frais de vente · {euros(d.flow?.fee)}
                  </p>
                )}
                <Returns d={d} />
                {edit && sold(d) && (
                  <small>
                    Terminez la modification de la fiche pour accéder à «
                    Modifier la vente ».
                  </small>
                )}
                {!edit &&
                  !readonly &&
                  (!archived || sold(d)) &&
                  !pending(d) &&
                  d.status !== statuses[3] && (
                    <>
                      <button className="primary" onClick={startSale}>
                        {sold(d)
                          ? "Modifier la vente"
                          : "Enregistrer une vente"}
                      </button>
                      <CancelSale d={d} busy={busy} save={persist} />
                    </>
                  )}
              </>,
            )}
          </>
        )}
        {tab === 3 && (
          <PicturesPanel
            pics={d.pictures}
            readonly={readonly}
            change={(pictures) => {
              editing(true);
              patch({ pictures });
            }}
            busy={busy}
            setBusy={setBusy}
          />
        )}
      </div>
      {(edit || error) && !panel && (
        <div className="save">
          {error && <p role="alert">{error}</p>}
          {edit && (
            <div className="line">
              <button disabled={busy} onClick={() => leave(true)}>
                Annuler
              </button>
              <button
                disabled={busy}
                className="primary"
                onClick={() => persist(d)}
              >
                {busy ? "Traitement…" : "Enregistrer"}
              </button>
            </div>
          )}
        </div>
      )}
      {panel && (
        <dialog
          className="context"
          key={panel}
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={(e) => {
            e.preventDefault();
            closePanel();
          }}
          aria-label="Actions de la fiche"
        >
          {panel === "menu" ? (
            <>
              <button onClick={() => begin()}>
                <Pencil />
                Modifier l’appareil
              </button>
              <button
                disabled={archived || sold(d)}
                onClick={() => popup("status")}
              >
                <Circle />
                Changer le statut
              </button>
              {!sold(d) && (
                <button
                  onClick={() => {
                    popup(null);
                    persist(
                      archived
                        ? { ...d, previous: null, status: d.previous! }
                        : { ...d, previous: d.status, status: "Archivé" },
                    );
                  }}
                >
                  {archived ? (
                    <>
                      <ArchiveRestore />
                      Restaurer
                    </>
                  ) : (
                    <>
                      <Archive />
                      Archiver
                    </>
                  )}
                </button>
              )}
              <button
                className="loss"
                onClick={() => {
                  if (
                    confirm(
                      "Supprimer définitivement cette fiche, sa vente éventuelle, ses dépenses, pièces, documents, photos et historiques ? Cette action est irréversible et modifiera les statistiques.",
                    )
                  ) {
                    popup(null);
                    persist(null);
                  }
                }}
              >
                <Trash2 />
                Supprimer l’appareil
              </button>
            </>
          ) : panel === "status" ? (
            <>
              <h2>Changer le statut</h2>
              {primary
                .filter(
                  (s) =>
                    s !== "Vendu" || (!pending(d) && d.status !== statuses[3]),
                )
                .map((s) => (
                  <button key={s} onClick={() => changeStatus(s)}>
                    {labelStatus(s)}
                    {s === d.status && <Check size={18} />}
                  </button>
                ))}
            </>
          ) : (
            <>
              <h2>{sold(d) ? "Modifier la vente" : "Enregistrer une vente"}</h2>
              <Field
                name="sale"
                edit
                label="Prix de vente"
                value={sale}
                change={(v) => setSale(v as number | null)}
              />
              <Field
                name="sold"
                edit
                label="Date de vente"
                value={date}
                change={(v) => setDate(v as string | null)}
              />
              <Field
                name="fee"
                edit
                label="Frais de vente supplémentaires"
                value={fee}
                change={(v) => setFee(v as number | null)}
              />
              <small>Ajouter uniquement les frais absents des dépenses.</small>
              {error && <p role="alert">{error}</p>}
              {date && !validSale && (
                <p className="loss">
                  Vérifiez le prix et la date. La vente doit être comprise entre
                  l’acquisition et aujourd’hui.
                </p>
              )}
              {validSale && (
                <>
                  <Recap d={closing} />
                  {warnings(d) && (
                    <p className="waitBadge">Attention · {warnings(d)}</p>
                  )}
                  <button
                    disabled={busy}
                    className="primary closeDeal"
                    onClick={() => {
                      if (
                        confirm(
                          (sold(d)
                            ? "Confirmer la modification"
                            : "Confirmer la vente") +
                            " à " +
                            money(sale) +
                            " le " +
                            date +
                            " ?",
                        )
                      )
                        persist(closing);
                    }}
                  >
                    {sold(d)
                      ? "Confirmer la modification"
                      : "Enregistrer et clôturer la vente"}
                  </button>
                </>
              )}
            </>
          )}
          <button className="cancel" onClick={closePanel}>
            Annuler
          </button>
        </dialog>
      )}
    </main>
  );
}
