import { viewport } from "./viewport";
import { useEffect, useState } from "react";
import {
  RotateCcw,
  Save,
  Copy,
  Trash2,
  ArrowRight,
  Plus,
  Clock3,
  Scale,
  ChevronRight,
} from "lucide-react";
import { money, percent, today, sources, type Device } from "./model";
import {
  scenarios,
  evaluate,
  infoSchema,
  type Plan,
  type Quote,
} from "./estimates";
import { listPlans, planDeviceId, writePlan } from "./simulationStore";
import { Amount, labels, euros } from "./Tools";
const color = (n: number | null) => (!n ? "" : n > 0 ? "gain" : "loss");
const empty = (rate: number | null): Quote => ({
  purchase: null,
  parts: null,
  travel: null,
  other: null,
  hours: null,
  rate,
  resale: null,
  goal: null,
});
function fresh(rate: number | null): Plan {
  return {
    version: 1,
    id: crypto.randomUUID(),
    revision: 0,
    updated: new Date().toISOString(),
    multiple: false,
    selected: 1,
    info: {
      type: "",
      brand: "",
      model: "",
      source: "",
      notes: "",
      url: "",
      date: today(),
    },
    quotes: [empty(rate), empty(rate), empty(rate)],
  };
}
function nameOf(p: Plan) {
  return (
    [p.info.type, p.info.brand, p.info.model].filter(Boolean).join(" ") ||
    "Simulation du " +
      (p.info.date || p.updated.slice(0, 10)).split("-").reverse().join("/")
  );
}
function Line({
  label,
  value,
  tone = "",
}: {
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <div className="simLine">
      <span>{label}</span>
      <b className={tone}>{value}</b>
    </div>
  );
}
function Compare({ items }: { items: { title: string; q: Quote }[] }) {
  return (
    <div className="simCompare">
      {items.map(({ title, q }, i) => {
        const r = evaluate(q);
        return (
          <article key={i}>
            <b>{title}</b>
            <Line label="Investissement" value={euros(r.cost)} />
            <Line
              label="Bénéfice"
              value={euros(r.profit)}
              tone={color(r.profit)}
            />
            <Line
              label="Après valorisation"
              value={euros(r.after)}
              tone={color(r.after)}
            />
            <Line label="ROI" value={percent(r.roi)} />
            <Line label="Gain / h" value={euros(r.hour)} />
          </article>
        );
      })}
    </div>
  );
}
export default function Simulation({
  onDirty,
  rate,
  demo,
  devices,
  converted,
  activate,
}: {
  onDirty: (value: boolean) => void;
  rate: number | null;
  demo: boolean;
  devices: Device[];
  converted: (id: string) => Promise<void>;
  activate: () => void;
}) {
  const [plan, set] = useState(() => fresh(rate)),
    [history, show] = useState(false),
    [plans, load] = useState<Plan[]>([]),
    [checked, check] = useState<string[]>([]),
    [dirty, mark] = useState(false),
    [busy, wait] = useState(false),
    [message, notify] = useState(""),
    [generation, reset] = useState(0);
  const q = plan.quotes[plan.selected],
    r = evaluate(q);
  const existing = devices.find(
    (d) => d.id === planDeviceId(plan.id) || d.reference?.id === plan.id,
  );
  useEffect(() => {
    if (!plan.revision && !dirty) {
      set(fresh(rate));
      reset((n) => n + 1);
    }
  }, [rate]);
  useEffect(() => {
    onDirty(dirty);
    if (!dirty) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", warn);
    return () => {
      onDirty(false);
      window.removeEventListener("beforeunload", warn);
    };
  }, [dirty, onDirty]);
  function change(values: Partial<Plan>) {
    set({ ...plan, ...values });
    mark(true);
    notify("");
  }
  function patch(values: Partial<Quote>) {
    const quotes: Plan["quotes"] = [...plan.quotes];
    quotes[plan.selected] = { ...q, ...values };
    change({ quotes });
  }
  function field(key: keyof Quote) {
    return (
      <Amount
        key={generation + ":" + plan.selected + ":" + key}
        field={key}
        value={q[key]}
        onChange={(n) => patch({ [key]: n })}
      />
    );
  }
  function replace(p: Plan, duplicate = false) {
    if (dirty && !confirm("Abandonner la saisie non enregistrée ?")) return;
    set(
      duplicate
        ? {
            ...p,
            id: crypto.randomUUID(),
            revision: 0,
            info: { ...p.info, date: today() },
          }
        : p,
    );
    mark(duplicate);
    show(false);
    notify(duplicate ? "Copie à enregistrer." : "");
    reset((n) => n + 1);
    viewport().scrollTo(0, 0);
  }
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    wait(true);
    notify("");
    try {
      await fn();
    } catch (e) {
      notify(
        e instanceof Error && e.name === "Error"
          ? e.message
          : "Enregistrement impossible. Vérifiez le stockage local et les champs.",
      );
    } finally {
      wait(false);
    }
  }
  function persist(convert = false) {
    if (demo || busy) return;
    if (!infoSchema.safeParse(plan.info).success) {
      notify("Vérifiez la date et le lien de l’annonce (http ou https).");
      return;
    }
    let draft = plan;
    if (convert) {
      const type =
        plan.info.type.trim() ||
        prompt("Catégorie de l’appareil à créer")?.trim();
      if (!type) return;
      if (
        !confirm(
          "Créer une acquisition envisagée · " +
            type +
            " ? Les montants resteront prévisionnels.",
        )
      )
        return;
      draft = { ...plan, info: { ...plan.info, type } };
    }
    run(async () => {
      const saved = await writePlan(draft, convert ? "convert" : "save");
      set(saved);
      mark(false);
      notify("Simulation enregistrée.");
      if (convert) await converted(planDeviceId(saved.id));
    });
  }
  const picked = plans.filter((p) => checked.includes(p.id));
  return (
    <div className="simPage" inert={busy}>
      <div className="simToolbar">
        <button onClick={() => replace(fresh(rate))}>
          <RotateCcw size={17} />
          Réinitialiser
        </button>
        {!demo && (
          <button
            disabled={busy}
            onClick={() =>
              history
                ? show(false)
                : run(async () => {
                    load(await listPlans());
                    check([]);
                    show(true);
                    viewport().scrollTo(0, 0);
                  })
            }
          >
            <Clock3 size={17} />
            {history ? "Saisie" : "Historique"}
          </button>
        )}
      </div>
      {history ? (
        <section>
          <h2>Historique</h2>
          {!plans.length && <p>Aucune simulation enregistrée.</p>}
          {plans.length > 1 && (
            <small>
              Choisissez deux ou trois simulations pour comparer les scénarios
              enregistrés.
            </small>
          )}
          {picked.length >= 2 && (
            <Compare
              items={picked.map((p) => ({
                title:
                  nameOf(p) + (p.multiple ? " · " + scenarios[p.selected] : ""),
                q: p.quotes[p.selected],
              }))}
            />
          )}
          {plans.map((p) => (
            <article key={p.id} className="simHistory">
              <button className="simOpen" onClick={() => replace(p)}>
                <span>
                  {nameOf(p)}
                  <small>
                    {p.info.date.split("-").reverse().join("/") || "Sans date"}{" "}
                    · {p.multiple ? scenarios[p.selected] : "Simple"} ·{" "}
                    {euros(evaluate(p.quotes[p.selected]).profit)}
                  </small>
                </span>
                <ChevronRight />
              </button>
              <div className="line">
                <label>
                  <input
                    type="checkbox"
                    checked={checked.includes(p.id)}
                    disabled={checked.length === 3 && !checked.includes(p.id)}
                    onChange={(e) =>
                      check(
                        e.target.checked
                          ? [...checked, p.id]
                          : checked.filter((id) => id !== p.id),
                      )
                    }
                  />
                  Comparer
                </label>
                <button
                  className="round"
                  aria-label="Dupliquer"
                  onClick={() => replace(p, true)}
                >
                  <Copy size={18} />
                </button>
                <button
                  disabled={busy}
                  className="round loss"
                  aria-label="Supprimer la simulation"
                  onClick={() => {
                    if (
                      confirm(
                        "Supprimer cette simulation ? Toute fiche créée et son estimation initiale seront conservées.",
                      )
                    )
                      run(async () => {
                        await writePlan(p, "delete");
                        load(plans.filter((x) => x.id !== p.id));
                        check(checked.filter((x) => x !== p.id));
                        if (p.id === plan.id) {
                          set(fresh(rate));
                          mark(false);
                          reset((n) => n + 1);
                        }
                      });
                  }}
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <>
          <div className="simModes">
            {["Simple", "Trois scénarios"].map((s, i) => (
              <button
                key={s}
                aria-pressed={plan.multiple === !!i}
                onClick={() => {
                  if (plan.multiple !== !!i)
                    change({ multiple: !!i, selected: 1 });
                }}
              >
                {s}
              </button>
            ))}
          </div>
          {plan.multiple && (
            <div className="simModes">
              {scenarios.map((s, i) => (
                <button
                  key={s}
                  aria-pressed={i === plan.selected}
                  onClick={() => change({ selected: i })}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
          <div className="simulation">
            <section>
              <h2>Estimation</h2>
              {plan.multiple && plan.selected !== 1 && (
                <button
                  className="simCopy"
                  onClick={() => {
                    if (
                      confirm(
                        "Remplacer ces valeurs par celles du scénario réaliste ?",
                      )
                    ) {
                      patch(plan.quotes[1]);
                      reset((n) => n + 1);
                    }
                  }}
                >
                  <Copy size={16} />
                  Copier le scénario réaliste
                </button>
              )}
              {(Object.keys(labels) as (keyof Quote)[])
                .filter((k) => k !== "goal")
                .map(field)}
              <small>
                Heures décimales · 1,5 h = 1 h 30. Saisissez 0 pour un coût
                absent.
              </small>
            </section>
            <section className="simResults">
              <h2>Résultats</h2>
              <Line label="Investissement total" value={euros(r.cost)} />
              <Line
                label="Bénéfice financier estimé"
                value={euros(r.profit)}
                tone={color(r.profit)}
              />
              <Line label="Rentabilité (ROI)" value={percent(r.roi)} />
              <Line label="Gain horaire estimé" value={euros(r.hour)} />
              <Line label="Seuil de rentabilité" value={euros(r.cost)} />
              <hr />
              <Line
                label="Valorisation fictive du travail"
                value={euros(r.labor)}
              />
              <Line
                label="Bénéfice après valorisation du temps"
                value={euros(r.after)}
                tone={color(r.after)}
              />
              <small>
                Avant cotisations et fiscalité. Le travail fictif ne modifie ni
                les dépenses ni le ROI.
              </small>
            </section>
            <section>
              <h2>
                <Scale size={20} /> Négociation
              </h2>
              {field("goal")}
              <Line
                label="Prix d’achat maximum"
                value={
                  r.maximum !== null && r.maximum < 0
                    ? "Impossible"
                    : euros(r.maximum)
                }
              />
              <Line label="Revente minimum" value={euros(r.minimum)} />
              <Line label="Prix demandé − maximum" value={euros(r.gap)} />
              {r.maximum !== null && r.maximum < 0 ? (
                <p className="loss">
                  Objectif impossible même avec un achat gratuit au prix de
                  revente prévu.
                </p>
              ) : (
                r.gap !== null && (
                  <p className={r.gap > 0 ? "loss" : "gain"}>
                    {r.gap > 0
                      ? "Baisse nécessaire · " + money(r.gap)
                      : "Objectif atteint au prix demandé."}
                  </p>
                )
              )}
            </section>
            <section className="simMeta">
              <details key={plan.id}>
                <summary>Informations facultatives</summary>
                {(
                  [
                    "type",
                    "brand",
                    "model",
                    "source",
                    "url",
                    "notes",
                    "date",
                  ] as const
                ).map((key, i) => {
                  const attrs = {
                    name: key,
                    value: plan.info[key],
                    onChange: (e: { target: { value: string } }) =>
                      change({ info: { ...plan.info, [key]: e.target.value } }),
                  };
                  return (
                    <label key={key}>
                      {
                        [
                          "Catégorie d’appareil",
                          "Marque",
                          "Modèle",
                          "Provenance",
                          "Lien vers l’annonce",
                          "Notes",
                          "Date de simulation",
                        ][i]
                      }
                      {key === "source" ? (
                        <select {...attrs}>
                          <option value="">Non renseignée</option>
                          {sources.map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      ) : key === "notes" ? (
                        <textarea {...attrs} />
                      ) : (
                        <input
                          {...attrs}
                          type={
                            key === "date"
                              ? "date"
                              : key === "url"
                                ? "url"
                                : "text"
                          }
                        />
                      )}
                    </label>
                  );
                })}
              </details>
              {plan.info.type && <p>{nameOf(plan)}</p>}
              {demo ? (
                <button className="simAction" onClick={activate}>
                  Ouvrir mon atelier pour enregistrer
                </button>
              ) : (
                <>
                  <button
                    className="simAction"
                    disabled={busy}
                    onClick={() => persist()}
                  >
                    <Save size={18} />
                    {plan.revision ? "Mettre à jour" : "Enregistrer"}
                  </button>
                  <button
                    className="simAction secondary"
                    disabled={busy}
                    onClick={() =>
                      existing ? converted(existing.id) : persist(true)
                    }
                  >
                    {existing ? <ArrowRight size={18} /> : <Plus size={18} />}
                    {existing ? "Ouvrir la fiche" : "Créer une fiche appareil"}
                  </button>
                  <small>
                    {plan.multiple
                      ? "Scénario transféré · " +
                        scenarios[plan.selected] +
                        ". "
                      : ""}
                    La création enregistre la simulation sans engager de
                    dépense.
                  </small>
                </>
              )}
            </section>
          </div>
          {plan.multiple && (
            <section>
              <h2>Comparaison</h2>
              <Compare
                items={plan.quotes.map((q, i) => ({ title: scenarios[i], q }))}
              />
            </section>
          )}
        </>
      )}
      {message && <p role="status">{message}</p>}
    </div>
  );
}
