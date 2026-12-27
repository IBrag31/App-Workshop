import { useState } from "react";
import {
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
  percent,
  normalize,
  pending,
  sold,
} from "./model";
import { Thumb } from "./Garage";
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
const identity = {
  type: "Type d’appareil",
  brand: "Marque",
  model: "Modèle",
  ref: "Référence commerciale",
  technical: "Référence technique",
  serial: "Numéro de série",
  maker: "Identifiants constructeur (E-Nr, FD, PNC…)",
  year: "Année de fabrication",
  original: "Prix neuf d’origine",
  acquired: "Date d’acquisition",
  source: "Provenance",
  condition: "État général",
  specs: "Caractéristiques techniques",
  notes: "Notes complémentaires",
};
const repairs = {
  symptoms: "Symptômes constatés",
  diagnosis: "Diagnostic",
  codes: "Codes erreurs",
  measures: "Mesures techniques",
  repairNotes: "Notes de réparation",
  plan: "Intervention prévue",
};
const financial = {
  purchase: "Prix d’achat",
  estimate: "Prix de revente estimé",
  sale: "Prix de vente réel",
  sold: "Date de vente",
  minutes: "Temps total (min, remplace le cumul des interventions)",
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
    "Pièces nécessaires",
    "Ajouter une pièce",
    {
      name: "Pièce",
      ref: "Référence",
      supplier: "Fournisseur",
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
      category: "Catégorie",
      amount: "Montant",
      date: "Date de dépense",
      forecast: "Prévisionnelle",
    },
  ],
} as const;
const options: Record<string, readonly string[]> = {
  state: ["Nécessaire", "Commandée", "Reçue"],
  category: [
    "Pièces détachées",
    "Livraison",
    "Déplacement",
    "Autres",
    "Pièces et livraison",
  ],
};
const amounts = ["amount", "purchase", "estimate", "sale", "original"];
type Values = Record<string, unknown>;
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
      <div className="datum">
        <small>{label}</small>
        {value === null
          ? "Non renseigné"
          : typeof value === "boolean"
            ? value
              ? "Oui"
              : name === "done" && label === "Réalisée"
                ? "Prévue"
                : "Non"
            : euro
              ? money(Number(value))
              : date
                ? String(value).split("-").reverse().join("/")
                : String(value)}
      </div>
    );
  const str = value == null ? "" : String(value);
  if (typeof value === "boolean")
    return (
      <label className="tick">
        <input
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
        <select value={str} onChange={(e) => change(e.target.value)}>
          {Array.from(new Set([...options[name], str])).map((o) => (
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
          placeholder="Non renseigné"
        />
      ) : num ? (
        <input
          name={name}
          type="text"
          inputMode={euro ? "decimal" : "numeric"}
          placeholder="Non renseigné"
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
          placeholder="Non renseigné"
          value={str}
          onChange={(e) =>
            change(e.target.value || (name === "type" ? "" : null))
          }
        />
      )}
    </label>
  );
}
export function Metrics({ d }: { d: Device }) {
  const f = finance(d);
  return (
    <div className="details">
      {Object.entries({
        "Coût total réel": money(f.cost),
        "Capital engagé": money(f.capital),
        "Dépenses prévues": money(f.forecast),
        "Bénéfice réalisé": money(f.actual),
        "Bénéfice potentiel": money(f.potential),
        [sold(d) ? "ROI réalisé" : "ROI potentiel"]: percent(f.roi),
        [sold(d) ? "Gain horaire réalisé" : "Gain horaire potentiel"]: money(
          f.hour,
        ),
      }).map(([k, v]) => (
        <div className="datum" key={k}>
          <small>{k}</small>
          {v}
        </div>
      ))}
    </div>
  );
}
export function Sheet({
  original,
  readonly,
  commit,
}: {
  original?: Device;
  readonly: boolean;
  commit: (d: Device | null) => Promise<void>;
}) {
  const [d, update] = useState<Device>(
    () =>
      original ?? {
        ...schema.parse({
          id: crypto.randomUUID(),
          type: "Nouveau",
          status: "Acquis",
          created: new Date().toISOString(),
          brand: null,
          ref: null,
        }),
        type: "",
      },
  );
  const [edit, editing] = useState(!original),
    [tab, move] = useState(0),
    [busy, setBusy] = useState(false),
    [error, fail] = useState(""),
    [generation, reset] = useState(0);
  const f = finance(d);
  function patch(v: Values) {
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
    return (
      <div className="group">
        <h3>{title}</h3>
        {k === "checks" && (
          <p>
            Liste personnalisée · {d.type}. Aide au suivi, sans certification de
            sécurité.
          </p>
        )}
        {k === "checks" &&
          edit &&
          !items.length &&
          controls(d.type ?? "").length > 0 && (
            <button
              className="link"
              onClick={() =>
                patch({
                  checks: controls(d.type).map((label) => ({
                    label,
                    done: false,
                  })),
                })
              }
            >
              Utiliser les suggestions pour ce type
            </button>
          )}
        {!items.length && <small>Non renseigné</small>}
        {ordered.map(({ item, i }) => (
          <article key={i}>
            {fields(labels, item, (v) =>
              patch({
                [k]: items.map((it, j) => (i === j ? { ...it, ...v } : it)),
              }),
            )}
            {edit && (
              <button
                className="link"
                onClick={() => {
                  patch({ [k]: items.filter((_, j) => i !== j) });
                  reset(generation + 1);
                }}
              >
                <Trash2 size={16} />
                Retirer
              </button>
            )}
          </article>
        ))}
        {edit && (
          <button
            className="link"
            onClick={() =>
              patch({
                [k]: [
                  ...items,
                  k === "expenses"
                    ? { ...blank.expenses, forecast: pending(d) }
                    : blank[k],
                ],
              })
            }
          >
            <Plus />
            {add}
          </button>
        )}
      </div>
    );
  }
  async function persist(next: Device | null) {
    try {
      if (next) {
        if (!next.type?.trim()) throw Error("Renseignez le type d’appareil.");
        if (
          original &&
          pending(original) &&
          !pending(next) &&
          !confirm(
            "Confirmer l’acquisition et comptabiliser le prix d’achat renseigné ?",
          )
        )
          return;
        if (original?.status !== next.status)
          next = {
            ...next,
            history: [
              ...next.history,
              { at: new Date().toISOString(), status: next.status },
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
        const parsed = schema.safeParse(next);
        if (!parsed.success)
          throw Error(
            "Champ invalide ou incomplet · " +
              parsed.error.issues.map((i) => i.path.join(" ")).join(", "),
          );
        next = validate(parsed.data);
      }
      setBusy(true);
      await commit(next);
    } catch (e) {
      fail(e instanceof Error ? e.message : "Échec de l’enregistrement");
      setBusy(false);
    }
  }
  return (
    <div className="sheet" data-edit={edit}>
      <div className="line">
        <Thumb d={d} />
        <div className="name">
          <b>
            {d.type || "Nouvel appareil"} {d.brand}
          </b>
          <small>{d.ref || "Référence non renseignée"}</small>
          <small>{d.status}</small>
        </div>
        {!readonly && !edit && (
          <button aria-label="Modifier" onClick={() => editing(true)}>
            <em>
              <Pencil size={20} />
            </em>
          </button>
        )}
      </div>
      <div className="details figures">
        <div>
          <small>Capital engagé</small>
          {money(f.capital)}
        </div>
        <div>
          <small>Bénéfice {sold(d) ? "réalisé" : "estimé"}</small>
          {money(f.profit)}
        </div>
      </div>
      {edit && d.status !== "Archivé" && (
        <label>
          Statut
          <select
            name="status"
            value={d.status}
            onChange={(e) => patch({ status: e.target.value })}
          >
            {statuses.slice(0, -1).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      )}
      {pending(d) && (
        <p>Projet · Les montants restent prévisionnels jusqu’à confirmation.</p>
      )}
      <div className="grid actions tabs">
        {[ContactRound, Wrench, Wallet, Images].map((Icon, i) => (
          <button
            disabled={busy}
            key={i}
            aria-pressed={tab === i}
            onClick={() => move(i)}
          >
            <em>
              <Icon />
            </em>
            {["Identité", "Réparation", "Finances", "Photos"][i]}
          </button>
        ))}
      </div>
      {tab === 0 && (
        <>
          {fields(identity)}
          <small>Identifiant · {d.id}</small>
          <h3>Historique des statuts</h3>
          {!d.history.length && <small>Aucun changement enregistré</small>}
          {d.history.map((h) => (
            <p key={h.at}>
              {new Date(h.at).toLocaleString("fr")} · {h.status}
            </p>
          ))}
        </>
      )}
      {tab === 1 && (
        <>
          {fields(repairs)}
          {group("jobs")}
          {group("parts")}
          {group("checks")}
        </>
      )}
      {tab === 2 && (
        <>
          <Metrics d={d} />
          <p>
            Hors valorisation du travail. Le potentiel déduit aussi les frais
            prévus. Une vente réelle exige le statut Vendu.
          </p>
          {fields({
            ...financial,
            purchase: pending(d) ? "Prix d’achat envisagé" : "Prix d’achat",
          })}
          {group("expenses")}
        </>
      )}
      {tab === 3 && (
        <PicturesPanel
          pics={d.pictures}
          edit={edit}
          change={(pictures) => patch({ pictures })}
          busy={busy}
          setBusy={setBusy}
        />
      )}
      {!readonly && !edit && (
        <div className="line tools">
          <button
            onClick={() =>
              persist(
                d.status === "Archivé"
                  ? { ...d, status: d.previous!, previous: null }
                  : { ...d, previous: d.status, status: "Archivé" },
              )
            }
          >
            {d.status === "Archivé" ? (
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
          <button
            onClick={() => {
              if (
                confirm(
                  "Supprimer définitivement cette fiche et toutes ses photos ?",
                )
              )
                persist(null);
            }}
          >
            <Trash2 />
            Supprimer
          </button>
        </div>
      )}
      {edit && (
        <div className="save">
          {error && <p role="alert">{error}</p>}
          <button
            disabled={busy}
            className="primary"
            onClick={() => persist(d)}
          >
            {busy ? "Traitement…" : "Enregistrer"}
          </button>
        </div>
      )}
      {!edit && error && <p role="alert">{error}</p>}
    </div>
  );
}
