import {
  type Supplier,
  supplier,
  checkDirectory,
  roster,
  owns,
} from "./suppliers";
import { db, hydrate } from "./data";
import {
  type Part,
  type Device,
  checkPart,
  validate,
  partSchema,
  net,
  total,
  record,
  money,
} from "./model";
export type Entry = { part: Part; owner?: Device };
export const deviceName = (d: Device) =>
  [d.type, d.brand, d.ref].filter(Boolean).join(" · ");
const conflict = "Données modifiées ailleurs. Fermez puis rouvrez le module.";
export async function inventory() {
  const tx = (await db).transaction(["parts", "devices", "preferences"]);
  const [items, devices, directory] = await Promise.all([
    tx.objectStore("parts").getAll(),
    tx.objectStore("devices").getAll(),
    tx.objectStore("preferences").get("suppliers"),
  ]);
  return {
    suppliers: (directory?.value ?? []) as Supplier[],
    stock: items.map((x) => checkPart(partSchema.parse(x))),
    devices: devices.map(hydrate),
  };
}
export function event(p: Part, d?: Device) {
  return {
    at: new Date().toISOString(),
    state: p.state,
    quantity: p.quantity,
    received: p.received,
    deviceId: d?.id ?? null,
    expenseId: p.expenseId,
    total: total(p),
    refund: p.refund,
    forecast: p.forecast,
  };
}
export async function persistPart(
  old: Entry | undefined,
  value: Part,
  owner: Device | undefined,
  link: string,
  remove = false,
  registerSupplier = false,
) {
  const p = checkPart(partSchema.parse(value));
  const source = old?.owner;
  const changed = new Map<string, Device>();
  function draft(d: Device) {
    let copy = changed.get(d.id);
    if (!copy) {
      copy = {
        ...d,
        parts: [...d.parts],
        expenses: [...d.expenses],
        revision: d.revision + 1,
      };
      changed.set(d.id, copy);
    }
    return copy;
  }
  if (source) {
    const d = draft(source);
    if (remove || source.id !== owner?.id)
      d.flow = record(
        d,
        (remove ? "Pièce supprimée · " : "Pièce dissociée · ") + p.name,
      ).flow;
    d.parts = d.parts.filter((x) => x.id !== p.id);
  }
  if (!remove) {
    const d = owner && draft(owner);
    p.revision++;
    p.expenseId = null;
    if (link && d) {
      if (total(p) === null)
        throw Error(
          "Indiquez un montant ou sélectionnez une dépense existante.",
        );
      const amount = net(p);
      const existing = d.expenses.find((e) => e.id === link);
      if (link === "new") {
        if (old?.part.expenseId)
          throw Error(
            "La pièce est déjà liée. Conservez sa dépense pour modifier son montant.",
          );
        if (
          d.expenses.some((e) => e.amount === amount) &&
          !confirm(
            "Une dépense identique existe déjà. Confirmer un achat distinct ? Sinon, choisissez la ligne existante.",
          )
        )
          return false;
        p.expenseId = crypto.randomUUID();
        d.expenses.push({
          id: p.expenseId,
          category: "Pièces détachées",
          amount,
          forecast: p.forecast,
          title: p.name,
          date: p.paid ?? null,
        });
      } else {
        if (!existing || d.parts.some((x) => x.expenseId === link))
          throw Error("Cette dépense est déjà associée ou indisponible.");
        p.expenseId = existing.id;
        if (p.paid !== undefined && existing.date !== p.paid)
          d.expenses = d.expenses.map((e) =>
            e.id === link ? { ...e, date: p.paid ?? null } : e,
          );
        if (existing.amount !== amount || existing.forecast !== p.forecast) {
          if (
            !confirm(
              "Mettre à jour la dépense de " +
                money(existing.amount) +
                " à " +
                money(amount) +
                " (" +
                (p.forecast ? "prévisionnelle" : "réelle") +
                ") ?",
            )
          )
            return false;
          const audit = {
            at: new Date().toISOString(),
            partId: p.id,
            before: existing.amount,
            after: amount,
            wasForecast: existing.forecast,
            forecast: p.forecast,
            refund: p.refund,
          };
          d.expenses = d.expenses.map((e) =>
            e.id === link
              ? {
                  ...e,
                  amount,
                  forecast: p.forecast,
                  changes: [...(e.changes ?? []), audit],
                }
              : e,
          );
        }
      }
    }
    // La dépense liée reste la seule source de sa date de paiement.
    if (p.expenseId) delete p.paid;
    const prior = old?.part;
    if (
      prior?.expenseId &&
      (prior.expenseId !== p.expenseId || source?.id !== owner?.id) &&
      !confirm(
        "La dépense précédente restera dans les finances de son appareil. Détacher le lien ?",
      )
    )
      return false;
    p.history = [...(prior?.history ?? []), event(p, d)];
    if (d) {
      d.parts.push(p);
      if (
        source?.id !== d.id ||
        prior?.state !== p.state ||
        prior.received !== p.received ||
        prior.needed !== p.needed ||
        prior.quantity !== p.quantity
      ) {
        const action =
          p.state === "Commandée"
            ? "Commande"
            : p.state === "Réceptionnée"
              ? "Réception"
              : p.received > 0 && p.received < p.quantity
                ? "Réception partielle"
                : p.state;
        d.flow = record(
          d,
          action +
            " · " +
            p.name +
            " · " +
            p.received +
            "/" +
            p.quantity +
            (p.needed === false ? " · Facultative" : ""),
        ).flow;
      }
    }
  }
  for (const d of changed.values()) validate(d);
  const tx = (await db).transaction(
    ["parts", "devices", "preferences"],
    "readwrite",
  );
  const store = tx.objectStore("parts"),
    devices = tx.objectStore("devices");
  const saved = await store.get(p.id);
  if (old && !source ? !saved || saved.revision !== old.part.revision : !!saved)
    throw Error(conflict);
  for (const d of changed.values()) {
    const current = await devices.get(d.id);
    if (!current || hydrate(current).revision !== d.revision - 1)
      throw Error(conflict);
  }
  // Une dissociation conserve la dépense. Ne pas permettre sa recréation,
  // même sur un autre appareil après un passage par le stock.
  if (link === "new" && !remove) {
    const previous = new Map(
      p.history
        .filter((h) => h.expenseId && h.deviceId)
        .map((h) => [JSON.stringify([h.deviceId, h.expenseId]), h]),
    );
    for (const h of previous.values()) {
      if (h.expenseId === p.expenseId) continue;
      const row = await devices.get(h.deviceId!);
      if (
        row &&
        hydrate(row).expenses.some((e) => e.id === h.expenseId && e.amount > 0)
      )
        throw Error(
          "Une dépense existe encore sur " +
            deviceName(hydrate(row)) +
            ". Sélectionnez cette ligne existante ou vérifiez ses finances avant de créer une autre dépense.",
        );
    }
  }
  const prefs = tx.objectStore("preferences");
  let directory: Supplier[] | undefined;
  if (!remove && p.supplier) {
    const list: Supplier[] = (await prefs.get("suppliers"))?.value ?? [];
    const known = roster(list, []).find((s) => owns(s, p.supplier));
    if (known && old?.part.supplier !== p.supplier) p.supplier = known.name;
    if (!known && registerSupplier)
      directory = checkDirectory([...list, supplier(p.supplier)]);
  }
  // Toutes les validations précèdent la première écriture.
  const writes: Promise<unknown>[] = [...changed.values()].map((d) =>
    devices.put(d),
  );
  if (directory) writes.push(prefs.put({ id: "suppliers", value: directory }));
  if (!remove && !owner) writes.push(store.put(p));
  else if (saved) writes.push(store.delete(p.id));
  await Promise.all([...writes, tx.done]);
  return true;
}
