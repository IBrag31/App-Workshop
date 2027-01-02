import { viewport } from "./viewport";
import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Package,
  PackageCheck,
  Boxes,
  ShoppingCart,
  Truck,
  Search,
  Trash2,
  Paperclip,
  ImagePlus,
} from "lucide-react";
import {
  partSchema,
  partStates,
  type Part,
  type Device,
  money,
  normalize,
  parseMoney,
  total,
  net,
} from "./model";
import { inventory, persistPart, deviceName, type Entry } from "./partsStore";
import "./parts.css";
type Props = {
  activate?: () => void;
  back: () => void;
  device?: Device;
  focus?: string;
};
const groups = [
  { label: "À commander", states: ["À commander"], Icon: ShoppingCart },
  { label: "Commandées", states: ["Commandée", "Expédiée"], Icon: Truck },
  { label: "Réceptionnées", states: ["Réceptionnée"], Icon: PackageCheck },
  { label: "En stock", states: ["En stock"], Icon: Boxes },
];
const display = (n: number | null) => (n === null ? "—" : money(n));
const status = (p: Part) =>
  p.state +
  (p.received && p.received < p.quantity
    ? " · " + p.received + "/" + p.quantity
    : "");
import { roster } from "./suppliers";
export function Parts({ back, device, focus, activate }: Props) {
  const [data, set] = useState<Awaited<ReturnType<typeof inventory>>>(),
    [error, fail] = useState(""),
    [query, search] = useState(""),
    [filter, choose] = useState(""),
    [supplier, bySupplier] = useState(""),
    [selected, select] = useState(focus === "pick" ? "" : (focus ?? ""));
  async function load() {
    try {
      set(
        activate
          ? { stock: [], devices: [], suppliers: [] }
          : await inventory(),
      );
    } catch {
      fail("Impossible de lire le stock local.");
    }
  }
  useEffect(() => {
    load();
  }, []);
  const entries: Entry[] = data
    ? [
        ...data.stock.map((part) => ({ part })),
        ...data.devices.flatMap((owner) =>
          owner.parts.map((part) => ({ owner, part })),
        ),
      ]
    : [];
  const supplierList = roster(data?.suppliers ?? [], [])
    .filter((s) => !s.archived)
    .map((s) => s.name);
  const all = device ? entries.filter((e) => !e.owner) : entries;
  const matches = all.filter(
    ({ part: p, owner: d }) =>
      (!filter ||
        filter === p.state ||
        groups.find((g) => g.label === filter)?.states.includes(p.state)) &&
      (!supplier || p.supplier === supplier) &&
      normalize(
        [
          p.name,
          p.brand,
          p.ref,
          p.alternative,
          p.order,
          p.tracking,
          p.supplier,
          d && deviceName(d),
        ].join(" "),
      ).includes(normalize(query)),
  );
  const current = entries.find((e) => e.part.id === selected);
  function open(id: string) {
    select(id);
    viewport().scrollTo(0, 0);
  }
  function close() {
    if (device) back();
    else open("");
  }
  if (data && selected && (selected === "new" || current))
    return (
      <Editor
        supplierList={supplierList}
        old={current}
        devices={data.devices}
        target={device}
        back={close}
        done={async () => {
          if (!device) await load();
          close();
        }}
      />
    );
  return (
    <main className="parts">
      <header className="line">
        <button aria-label="Retour" onClick={back}>
          <ChevronLeft />
        </button>
        <h1>{device ? "Associer une pièce" : "Workshop Parts"}</h1>
        <button
          className="primary"
          aria-label="Ajouter une pièce"
          disabled={!data}
          onClick={() => (activate ? activate() : open("new"))}
        >
          <Plus />
        </button>
      </header>
      {error && <p role="alert">{error}</p>}
      {activate && (
        <section>
          <p>
            Démo · Ouvrez votre atelier pour gérer vos pièces et commandes
            locales.
          </p>
          <button className="link" onClick={activate}>
            Ouvrir mon atelier
          </button>
        </section>
      )}
      {device && <p>Pièces sans appareil · {deviceName(device)}</p>}
      <div className="partCounters">
        {groups.map(({ label, states, Icon }) => (
          <button
            key={label}
            aria-pressed={filter === label}
            onClick={() => choose(filter === label ? "" : label)}
          >
            <Icon />
            <b>{all.filter((e) => states.includes(e.part.state)).length}</b>
            <span>{label}</span>
          </button>
        ))}
      </div>
      <label className="search">
        <Search />
        <input
          type="search"
          placeholder="Pièce, référence, commande…"
          aria-label="Rechercher une pièce"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </label>
      <div className="partFilters">
        <select
          aria-label="Statut des pièces"
          value={filter}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">Statuts</option>
          {[...new Set([...groups.map((g) => g.label), ...partStates])].map(
            (v) => (
              <option key={v}>{v}</option>
            ),
          )}
        </select>
        <select
          aria-label="Fournisseur"
          value={supplier}
          onChange={(e) => bySupplier(e.target.value)}
        >
          <option value="">Fournisseurs</option>
          {[
            ...new Set([
              ...supplierList,
              ...all.map((e) => e.part.supplier).filter(Boolean),
            ]),
          ].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <section className="partList">
        <h2>Pièces · {matches.length}</h2>
        {matches.map(({ part: p, owner }) => (
          <button key={p.id} onClick={() => open(p.id)}>
            {p.photo ? <img src={p.photo} alt="" /> : <Package />}
            <span>
              <b>
                {p.name} × {p.quantity}
              </b>
              <small>
                {[p.ref, p.supplier, owner && deviceName(owner)]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
              <small>
                {status(p)} · {display(total(p))}
              </small>
            </span>
            <i className="round">
              <ChevronRight />
            </i>
          </button>
        ))}
        {data && !matches.length && (
          <p>
            {all.length
              ? "Aucun résultat"
              : "Ajoutez une pièce avec le bouton +."}
          </p>
        )}
      </section>
    </main>
  );
}
const transitions: Partial<Record<Part["state"], [string, Part["state"]]>> = {
  "À commander": ["Commander", "Commandée"],
  Commandée: ["Marquer expédiée", "Expédiée"],
  Expédiée: ["Tout réceptionner", "Réceptionnée"],
  Réceptionnée: ["Mettre en stock", "En stock"],
  "En stock": ["Réserver", "Réservée"],
  Réservée: ["Installer", "Installée"],
};
const blank = () => ({
  ...partSchema.parse({ name: "Pièce", state: "À commander" }),
  name: "",
});
function Editor({
  supplierList,
  old,
  devices,
  target,
  back,
  done,
}: {
  supplierList: string[];
  old?: Entry;
  devices: Device[];
  target?: Device;
  back: () => void;
  done: () => Promise<void>;
}) {
  const [p, set] = useState<Part>(() =>
      old?.part.expenseId
        ? { ...old.part, paid: undefined }
        : (old?.part ?? blank()),
    ),
    [device, select] = useState(target?.id ?? old?.owner?.id ?? ""),
    [link, bind] = useState(old?.part.expenseId ?? ""),
    [dirty, mark] = useState(false),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const [other, customize] = useState(false),
    [register, remember] = useState(false);
  const [combined, setCombined] = useState(old?.part.flat != null);
  const d = devices.find((v) => v.id === device);
  const payment =
    p.paid !== undefined
      ? p.paid
      : (d?.expenses.find((e) => e.id === link)?.date ?? null);
  function change(v: Partial<Part>) {
    set((prev) => ({ ...prev, ...v }));
    mark(true);
  }
  function leave() {
    if (!busy && (!dirty || confirm("Abandonner les modifications ?"))) back();
  }
  function state(s: Part["state"]) {
    change({
      state: s,
      ...(["Réceptionnée", "En stock", "Réservée", "Installée"].includes(s)
        ? { received: p.quantity }
        : s === "À commander" ||
            (["Commandée", "Expédiée"].includes(s) && p.received === p.quantity)
          ? { received: 0 }
          : {}),
    });
  }
  const next = transitions[p.state];
  const complete = [
    "Réceptionnée",
    "Installée",
    "Réservée",
    "En stock",
  ].includes(p.state);
  const options =
    d?.expenses.filter(
      (e) => !d.parts.some((o) => o.id !== p.id && o.expenseId === e.id),
    ) ?? [];
  function associate(id: string) {
    const expense = options.find((e) => e.id === id);
    if (expense) {
      if (
        total(p) !== null &&
        net(p) !== expense.amount &&
        !confirm(
          "Reprendre le montant existant à la place du détail de prix saisi ?",
        )
      )
        return;
      if (
        payment &&
        expense.date &&
        expense.date !== payment &&
        !confirm(
          "Conserver la date de la dépense existante à la place de celle de la pièce ?",
        )
      )
        return;
      if (total(p) === null || net(p) !== expense.amount) setCombined(true);
      change({
        paid: expense.date ?? payment,
        forecast: expense.forecast,
        ...(total(p) === null || net(p) !== expense.amount
          ? {
              flat: expense.amount,
              price: null,
              fees: null,
              shipping: null,
              refund: 0,
            }
          : {}),
      });
    }
    if (!expense) change({ paid: payment });
    bind(id);
    mark(true);
  }
  async function save(remove = false) {
    if (busy) return;
    if (
      remove &&
      !confirm(
        "Supprimer cette pièce et son historique ? Toute dépense liée sera conservée dans les finances de l’appareil.",
      )
    )
      return;
    wait(true);
    fail("");
    try {
      if (!remove && !p.name.trim()) throw Error("Indiquez la désignation.");
      if (!remove && ["Installée", "Réservée"].includes(p.state) && !d)
        throw Error("Sélectionnez l’appareil de destination.");
      if (
        !remove &&
        p.state === "Installée" &&
        old?.part.state !== "Installée" &&
        !confirm("Confirmer l’installation sur " + deviceName(d!) + " ?")
      )
        return;
      if (
        !remove &&
        d &&
        link === "new" &&
        !confirm(
          "Créer une dépense " +
            (p.forecast ? "prévisionnelle" : "réelle") +
            " de " +
            money(net(p)) +
            " ? Vérifiez qu’elle n’existe pas déjà.",
        )
      )
        return;
      if (!remove && other && !p.supplier?.trim())
        throw Error("Indiquez le nom du fournisseur.");
      if (
        await persistPart(
          old,
          remove ? old!.part : p,
          d,
          link,
          remove,
          other && register,
        )
      )
        await done();
    } catch (err) {
      fail(
        err instanceof DOMException
          ? "Échec du stockage. Vérifiez l’espace disponible."
          : err instanceof Error && err.name !== "ZodError"
            ? err.message
            : "Vérifiez les dates, les liens HTTP(S) et les quantités.",
      );
    } finally {
      wait(false);
    }
  }
  function field(k: keyof Part, label: string, type = "text") {
    const v = String(p[k] ?? "");
    return (
      <label>
        {label}
        <input
          name={k}
          type={type}

          value={v}
          onChange={(e) =>
            change({ [k]: e.target.value || (k === "name" ? "" : null) })
          }
        />
        {type === "url" && /^https?:\/\//i.test(v) && (
          <a href={v} target="_blank" rel="noopener noreferrer">
            Ouvrir le lien
          </a>
        )}
      </label>
    );
  }
  function amount(
    k: "price" | "shipping" | "fees" | "refund" | "flat",
    label: string,
  ) {
    return (
      <Amount
        key={k + ":" + link}
        name={k}
        label={label}
        n={p[k]}
        update={(v) => change({ [k]: v ?? (k === "refund" ? 0 : null) })}
      />
    );
  }
  async function upload(k: "photo" | "invoice", file?: File) {
    if (!file) return;
    wait(true);
    fail("");
    try {
      const r = new FileReader();
      const uri = await new Promise<string>((ok, no) => {
        r.onload = () => ok(String(r.result));
        r.onerror = no;
        r.readAsDataURL(file);
      });
      const checked = partSchema.shape[k].parse(uri);
      if (uri.startsWith("data:image/")) {
        const image = new Image();
        image.src = uri;
        await image.decode();
      }
      change({ [k]: checked });
    } catch {
      fail("Utilisez une image JPEG, PNG ou WebP, ou une facture PDF.");
    } finally {
      wait(false);
    }
  }
  function attachment(k: "photo" | "invoice") {
    const Icon = k === "photo" ? ImagePlus : Paperclip,
      uri = p[k];
    return (
      <div>
        {uri && (
          <>
            <a
              href={uri}
              download={
                k +
                (uri.startsWith("data:application")
                  ? ".pdf"
                  : "." + uri.split(/[;/]/)[1])
              }
            >
              {uri.startsWith("data:image") ? (
                <img src={uri} alt="Télécharger l’image" />
              ) : (
                "Télécharger la facture PDF"
              )}
            </a>
            <button
              type="button"
              className="loss"
              onClick={() => {
                if (confirm("Retirer le fichier ?")) change({ [k]: null });
              }}
            >
              Retirer
            </button>
          </>
        )}
        <label className="upload">
          <Icon />
          {k === "photo" ? "Photo" : "Facture ou justificatif"}
          <input
            type="file"
            accept={
              "image/jpeg,image/png,image/webp" +
              (k === "invoice" ? ",application/pdf" : "")
            }
            onChange={(e) => upload(k, e.target.files?.[0])}
          />
        </label>
      </div>
    );
  }
  return (
    <main className="parts editing">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <header className="line">
          <button type="button" aria-label="Retour" onClick={leave}>
            <ChevronLeft />
          </button>
          <h1>{old ? "Fiche pièce" : "Nouvelle pièce"}</h1>
          <button
            type="submit"
            className="primary"
            disabled={busy}
            aria-label="Enregistrer la pièce"
          >
            <PackageCheck />
          </button>
        </header>
        <fieldset disabled={busy}>
          <section>
            <h2>Identité</h2>
            {field("name", "Désignation *")}
            <label>
              Appareil associé
              <select
                name="device"
                value={device}
                onChange={(e) => {
                  change({ paid: payment });
                  select(e.target.value);
                  bind("");
                  mark(true);
                }}
              >
                <option value="">Sans appareil</option>
                {devices.map((v) => (
                  <option value={v.id} key={v.id}>
                    {deviceName(v)}
                  </option>
                ))}
              </select>
            </label>
            {d && (
              <label className="tick partNeed">
                <input
                  type="checkbox"
                  checked={p.needed !== false}
                  onChange={(e) => change({ needed: e.target.checked })}
                />
                Nécessaire à la réparation
              </label>
            )}
            {d && p.state === "En stock" && (
              <small>
                Réservez le lot pour lever l’attente de cet appareil.
              </small>
            )}
            {field("ref", "Référence constructeur")}
            {field("alternative", "Référence alternative")}
            {field("brand", "Marque")}
            <label>
              Quantité commandée
              <input
                type="number"
                inputMode="numeric"
                name="quantity"
                min={1}
                max={999999}
                value={p.quantity || ""}
                onChange={(e) =>
                  change({
                    quantity: +e.target.value,
                    ...(complete ? { received: +e.target.value } : {}),
                  })
                }
              />
            </label>
            {attachment("photo")}
            <label>
              Notes
              <textarea
                value={p.notes ?? ""}
                onChange={(e) => change({ notes: e.target.value || null })}
              />
            </label>
          </section>
          <section>
            <h2>Suivi de commande</h2>
            <label>
              Statut
              <select
                name="state"
                value={p.state}
                onChange={(e) => state(e.target.value as Part["state"])}
              >
                {partStates.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <div className="partActions">
              {next && (
                <button type="button" onClick={() => state(next[1])}>
                  {next[0]}
                </button>
              )}
              {["Commandée", "Expédiée"].includes(p.state) &&
                p.received < p.quantity - 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      change({ received: p.received + 1, state: "Expédiée" })
                    }
                  >
                    Recevoir une unité
                  </button>
                )}
              {p.state === "Commandée" && (
                <button type="button" onClick={() => state("Réceptionnée")}>
                  Tout réceptionner
                </button>
              )}
              {p.state === "Réceptionnée" && d && (
                <button type="button" onClick={() => state("Installée")}>
                  Installer
                </button>
              )}
            </div>
            <label>
              Quantité reçue · {p.received}/{p.quantity}
              <input
                type="number"
                inputMode="numeric"
                name="received"
                min={0}
                max={p.quantity}
                value={p.received}
                onChange={(e) => {
                  const n = +e.target.value;
                  change({
                    received: n,
                    state:
                      n === p.quantity
                        ? "Réceptionnée"
                        : n || complete
                          ? "Expédiée"
                          : p.state,
                  });
                }}
              />
            </label>
            <label>
              Fournisseur
              <select
                name="supplier"
                value={other ? "__other" : (p.supplier ?? "")}
                onChange={(e) => {
                  customize(e.target.value === "__other");
                  remember(false);
                  change({
                    supplier:
                      e.target.value === "__other"
                        ? null
                        : e.target.value || null,
                  });
                }}
              >
                <option value="">Non renseigné</option>
                {[
                  ...new Set([
                    ...supplierList,
                    ...(!other && p.supplier ? [p.supplier] : []),
                  ]),
                ].map((s) => (
                  <option key={s}>{s}</option>
                ))}
                <option value="__other">Autre fournisseur</option>
              </select>
            </label>
            {other && (
              <>
                <label>
                  Nom du fournisseur
                  <input
                    name="supplierName"
                    value={p.supplier ?? ""}
                    onChange={(e) =>
                      change({ supplier: e.target.value || null })
                    }
                  />
                </label>
                <label className="partNeed">
                  <input
                    type="checkbox"
                    name="rememberSupplier"
                    checked={register}
                    onChange={(e) => remember(e.target.checked)}
                  />
                  Ajouter au répertoire
                </label>
              </>
            )}
            {field("product", "Lien produit", "url")}
            {field("order", "Numéro de commande")}
            {field("ordered", "Date de commande", "date")}
            <label>
              Date de paiement
              <input
                name="paid"
                type="date"
                value={payment ?? ""}
                onChange={(e) => change({ paid: e.target.value || null })}
              />
            </label>
            {p.ordered && payment !== p.ordered && (
              <button
                type="button"
                className="link"
                onClick={() => {
                  if (
                    confirm(
                      "Utiliser la date de commande comme date de paiement ?",
                    )
                  )
                    change({ paid: p.ordered });
                }}
              >
                Reprendre la date de commande
              </button>
            )}
            <small>
              La date seule ne crée aucune dépense. Vérifiez la liaison et la
              nature dans Finances.
            </small>
            {field("expected", "Livraison estimée", "date")}
            {field("arrived", "Réception réelle", "date")}
            {field("carrier", "Transporteur")}
            {field("tracking", "Numéro de suivi")}
            {field("trackingUrl", "Lien de suivi", "url")}
          </section>
          <section>
            <div className="line">
              <h2>Finances</h2>
              <strong>{display(total(p))}</strong>
            </div>
            {d && (
              <label>
                Dépense de l’appareil
                <select
                  name="expense"
                  value={link}
                  onChange={(e) => associate(e.target.value)}
                >
                  <option value="">Sans liaison financière</option>
                  {options.map((e) => (
                    <option key={e.id} value={e.id}>
                      {money(e.amount)} · {e.title || e.category} ·{" "}
                      {e.forecast ? "Prévisionnelle" : "Réelle"} {e.date}
                    </option>
                  ))}
                  {!old?.part.expenseId && (
                    <option value="new">Créer une dépense</option>
                  )}
                </select>
              </label>
            )}
            {options
              .filter((e) => e.id === link)
              .map((e) => (
                <small key={e.id}>
                  {e.title || e.category} · {money(e.amount)} ·{" "}
                  {e.forecast ? "Prévisionnelle" : "Réelle"} {e.date}
                </small>
              ))}
            <small>
              {link
                ? "La ligne liée suit le montant net après confirmation."
                : "Aucun ajout au capital. Sélectionnez une dépense existante si l’achat est déjà comptabilisé."}
            </small>
            <label>
              Nature
              <select
                name="forecast"
                value={String(p.forecast)}
                onChange={(e) =>
                  change({ forecast: e.target.value === "true" })
                }
              >
                <option value="true">Prévisionnelle</option>
                <option value="false">Réelle</option>
              </select>
            </label>
            {combined ? (
              <>
                {amount("flat", "Total livraison incluse")}
                <button
                  type="button"
                  onClick={() => {
                    setCombined(false);
                    change({ flat: null });
                  }}
                >
                  Détailler les coûts
                </button>
              </>
            ) : (
              <>
                {amount("price", "Prix unitaire")}
                {amount("shipping", "Livraison")}
                {amount("fees", "Autres frais")}
                <button
                  type="button"
                  onClick={() => {
                    setCombined(true);
                    change({
                      flat: total(p),
                      fees: null,
                      shipping: null,
                      price: null,
                    });
                  }}
                >
                  Saisir un total livraison incluse
                </button>
              </>
            )}
            {!p.forecast && amount("refund", "Remboursement reçu · cumul")}
            <p>Net · {total(p) === null ? "—" : money(net(p))}</p>
            {["Annulée", "Retournée"].includes(p.state) && (
              <p>
                Une dépense réelle reste comptabilisée jusqu’au remboursement.
                Une prévision liée passe à zéro.
              </p>
            )}
            {attachment("invoice")}
          </section>
          {old && (
            <section>
              <h2>Historique</h2>
              {p.history.map((h, i) => (
                <p key={i}>
                  {new Date(h.at).toLocaleString("fr")} · {h.state} ·{" "}
                  {h.received}/{h.quantity}
                  <small>
                    {display(h.total)} ·{" "}
                    {h.forecast ? "Prévisionnelle" : "Réelle"} · Remboursé{" "}
                    {money(h.refund)} · {h.expenseId ? "Liée" : "Sans liaison"}
                  </small>
                </p>
              ))}
              {!p.history.length && <p>Aucun changement daté.</p>}
            </section>
          )}
          {old && (
            <button className="loss" type="button" onClick={() => save(true)}>
              <Trash2 />
              Supprimer la pièce
            </button>
          )}
        </fieldset>
        <footer>
          {error && <p role="alert">{error}</p>}
          <div className="line">
            <button type="button" onClick={leave}>
              Annuler
            </button>
            <button type="submit" disabled={busy} className="primary">
              Enregistrer
            </button>
          </div>
        </footer>
      </form>
    </main>
  );
}
function Amount({
  label,
  name,
  n,
  update,
}: {
  label: string;
  name: string;
  n: number | null;
  update: (n: number | null) => void;
}) {
  const [value, set] = useState(
    n === null ? "" : String(n / 100).replace(".", ","),
  );
  return (
    <label>
      {label} (€)
      <input
        name={name}
        inputMode="decimal"
        value={value}
        placeholder="—"
        onChange={(e) => {
          const s = e.target.value;
          if (/^\d{0,9}([,.]\d{0,2})?$/.test(s)) {
            set(s);
            update(
              s && /\d/.test(s)
                ? parseMoney(
                    (s.startsWith(".") || s.startsWith(",")
                      ? "0" + s
                      : s
                    ).replace(/[.,]$/, ""),
                  )
                : null,
            );
          }
        }}
      />
    </label>
  );
}
