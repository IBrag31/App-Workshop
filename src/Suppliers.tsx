import { viewport } from "./viewport";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, ExternalLink } from "lucide-react";
import { db } from "./data";
import { inventory, type Entry, deviceName } from "./partsStore";
import {
  type Supplier,
  supplierSchema,
  checkDirectory,
  roster,
  defaults,
  supplier,
  owns,
  supplierStats,
} from "./suppliers";
import { money, net, normalize } from "./model";
export function Suppliers({ back }: { back: () => void }) {
  const [items, set] = useState<Entry[]>([]),
    [custom, load] = useState<Supplier[]>([]),
    [draft, edit] = useState<Supplier>(),
    [error, fail] = useState(""),
    [query, search] = useState(""),
    [ready, enable] = useState(false);
  useEffect(() => {
    inventory()
      .then(({ devices, stock, suppliers }) => {
        set([
          ...stock.map((part) => ({ part })),
          ...devices.flatMap((owner) =>
            owner.parts.map((part) => ({ owner, part })),
          ),
        ]);
        load(suppliers);
        enable(true);
      })
      .catch(() => fail("Impossible de charger le répertoire."));
  }, []);
  const all = roster(
    custom,
    items.map((e) => e.part),
  );
  const selected = all.find((s) => s.id === draft?.id);
  const orders = items
    .filter((e) => selected && owns(selected, e.part.supplier))
    .sort((a, b) => (b.part.ordered ?? "").localeCompare(a.part.ordered ?? ""));
  const stats = supplierStats(orders.map((o) => o.part));
  const preset =
    defaults.some((s) => s.id === draft?.id) ||
    (draft?.id === "amazon" && !custom.some((s) => s.id === "amazon"));
  async function save(s: Supplier) {
    try {
      const clean = supplierSchema.parse({
        ...s,
        aliases:
          selected && selected.name !== s.name
            ? [...new Set([...s.aliases, selected.name])]
            : s.aliases,
      });
      const list = checkDirectory([
        ...custom.filter((x) => x.id !== s.id),
        clean,
      ]);
      if (all.some((v) => v.id !== clean.id && owns(v, clean.name)))
        throw Error("Nom déjà utilisé.");
      const tx = (await db).transaction("preferences", "readwrite");
      const stored = await tx.store.get("suppliers");
      if (JSON.stringify(stored?.value ?? []) !== JSON.stringify(custom))
        throw Error("Répertoire modifié ailleurs. Rouvrez les fournisseurs.");
      await tx.store.put({ id: "suppliers", value: list });
      await tx.done;
      load(list);
      edit(undefined);
      fail("");
      viewport().scrollTo(0, 0);
    } catch (e) {
      fail(
        e instanceof Error && e.name !== "ZodError"
          ? e.message
          : "Vérifiez le nom et l’adresse du site (https://…).",
      );
    }
  }
  return (
    <main className={draft ? "parts suppliers editing" : "parts suppliers"}>
      <header className="line">
        <button
          aria-label="Retour"
          onClick={() => {
            if (draft) {
              if (
                !preset &&
                JSON.stringify(selected) !== JSON.stringify(draft) &&
                !confirm("Abandonner la saisie ?")
              )
                return;
              edit(undefined);
              fail("");
            } else back();
          }}
        >
          <ChevronLeft />
        </button>
        <h1>{draft?.name || "Fournisseurs"}</h1>
        {!draft && (
          <button
            aria-label="Ajouter un fournisseur"
            className="primary"
            disabled={!ready}
            onClick={() => edit(supplier())}
          >
            <Plus />
          </button>
        )}
      </header>
      {error && <p role="alert">{error}</p>}
      {!draft ? (
        <>
          <label className="search">
            <input
              type="search"
              placeholder="Nom du fournisseur"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <section className="partList">
            {all
              .filter((s) => normalize(s.name).includes(normalize(query)))
              .map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    edit(s);
                    viewport().scrollTo(0, 0);
                  }}
                >
                  <span>
                    {s.name}
                    {s.archived ? " · Archivé" : ""}
                    <small>
                      {items.filter((e) => owns(s, e.part.supplier)).length}{" "}
                      fiche(s) pièce
                    </small>
                  </span>
                  <i className="round">
                    <ChevronRight />
                  </i>
                </button>
              ))}
          </section>
        </>
      ) : (
        <>
          <section>
            {!preset && (
              <fieldset>
                {(["name", "website", "contact", "notes"] as const).map(
                  (k, i) => (
                    <label key={k}>
                      {
                        [
                          "Nom",
                          "Site internet",
                          "Coordonnées",
                          "Notes personnelles",
                        ][i]
                      }
                      <input
                        name={k}
                        value={draft[k]}
                        onChange={(e) =>
                          edit({ ...draft, [k]: e.target.value })
                        }
                      />
                    </label>
                  ),
                )}
                <div className="line">
                  <button onClick={() => save(draft)}>Enregistrer</button>
                  {selected && (
                    <button
                      onClick={() =>
                        save({ ...draft, archived: !draft.archived })
                      }
                    >
                      {draft.archived ? "Restaurer" : "Archiver"}
                    </button>
                  )}
                </div>
              </fieldset>
            )}
            {selected?.website && (
              <a
                href={selected.website}
                target="_blank"
                rel="noopener noreferrer"
              >
                Ouvrir le site <ExternalLink size={16} />
              </a>
            )}
          </section>
          {selected && (
            <section>
              <h2>Historique des commandes</h2>
              <dl className="recap">
                <div>
                  <dt>Dépenses nettes</dt>
                  <dd>{money(stats.spent)}</dd>
                </div>
                <div>
                  <dt>En cours</dt>
                  <dd>{stats.open}</dd>
                </div>
                <div>
                  <dt>Délai moyen</dt>
                  <dd>
                    {stats.delay === null
                      ? "—"
                      : stats.delay.toLocaleString("fr", {
                          maximumFractionDigits: 1,
                        }) + " j"}
                  </dd>
                </div>
              </dl>
              {!orders.length && <p>Aucune pièce associée</p>}
              {orders.map(({ part: p, owner }) => (
                <article key={p.id}>
                  <b>
                    {p.name} × {p.quantity}
                  </b>
                  <small>
                    {owner && deviceName(owner)} · {p.state} ·{" "}
                    {p.forecast ? "Prévision" : "Réel"} ·{" "}
                    {p.price == null &&
                    p.flat == null &&
                    p.shipping == null &&
                    p.fees == null
                      ? "—"
                      : money(net(p))}
                  </small>
                  <small>
                    {[p.order, p.ordered, p.arrived]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                  {p.product && (
                    <a
                      href={p.product}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Voir le produit
                    </a>
                  )}
                  {selected.website && (p.ref || owner?.ref) && (
                    <button
                      className="link"
                      onClick={async () => {
                        const ref = p.ref || owner!.ref!;
                        try {
                          await navigator.clipboard.writeText(ref);
                          alert(
                            "Référence copiée. Collez-la dans la recherche du site.",
                          );
                        } catch {
                          prompt("Copiez la référence", ref);
                        }
                      }}
                    >
                      Copier {p.ref || owner?.ref} pour rechercher
                    </button>
                  )}
                </article>
              ))}
            </section>
          )}
        </>
      )}
    </main>
  );
}
