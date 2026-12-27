import { openDB } from "idb";
import { schema, statuses, type Device } from "./model";
export { statuses, type Device };
type Related = { id: string; deviceId: string };
export type Intervention = Related & { description: string; date: string };
export type Part = {
  id: string;
  name: string;
  stock: number;
  costCents: number;
};
export type Expense = Related & {
  amountCents: number;
  date: string;
  category: string;
};
export type Sale = Related & { amountCents: number; date: string };
export type Photo = Related & { blob: Blob };
export type Simulation = {
  id: string;
  purchase: number;
  parts: number;
  travel: number;
  other: number;
  hours: number;
  rate: number;
  resale: number;
};
export const db = openDB("workshop", 1, {
  upgrade(database, old) {
    if (old < 1)
      for (const name of [
        "devices",
        "interventions",
        "parts",
        "expenses",
        "sales",
        "photos",
        "simulations",
        "preferences",
      ])
        database.createObjectStore(name, { keyPath: "id" });
  },
});
export const demo: Device[] = [
  ["Lave-linge", "Bosch", "WAN28258FR", "Remplacement de la pompe de vidange"],
  ["Réfrigérateur", "Samsung", "RB34T600ESA", "Contrôle du thermostat"],
  ["Four", "Whirlpool", "AKZ96290IX", "Remplacement de la résistance"],
  ["Lave-vaisselle", "Siemens", "SN23HW02ME"],
  ["Sèche-linge", "Bosch", "WTH83003FR"],
  ["Four", "Sauter", "SOP6214"],
  ["Lave-linge", "LG", "F94V"],
  ["Four", "Brandt", "BXP55"],
  ["Réfrigérateur", "LG", "GBB62"],
  ["Lave-linge", "Indesit", "BWE91"],
].map(([type, brand, ref, plan = ""], i) =>
  schema.parse({
    id: String(i),
    type,
    brand,
    ref,
    plan: plan || null,
    status: statuses[[4, 4, 4, 2, 2, 3, 6, 6, 6, 6][i]],
  }),
);
// Adaptation en lecture de la version 0.1.0, sans réécriture au démarrage.
export function hydrate(raw: Record<string, any>): Device {
  if (raw.revision !== undefined) return raw as Device;
  const aliases: Record<string, string> = {
    Acquisition: "Acquis",
    "Attente de pièces": "En attente de pièces",
    Réparation: "En réparation",
  };
  return schema.parse({
    ...raw,
    brand: raw.brand?.trim() || null,
    ref: raw.ref?.trim() || null,
    plan: raw.plan?.trim() || null,
    status: aliases[raw.status] ?? raw.status,
    previous: raw.status === "Archivé" ? "Acquis" : null,
  });
}
export async function readDevices() {
  return (await (await db).getAll("devices")).map(hydrate);
}
export async function save(next: Device | null, old?: Device) {
  const tx = (await db).transaction("devices", "readwrite");
  const id = old?.id ?? next!.id;
  const current = await tx.store.get(id);
  if (old ? !current || hydrate(current).revision !== old.revision : current)
    throw Error("Fiche modifiée ailleurs. Rechargez Workshop.");
  if (next) await tx.store.put({ ...next, revision: next.revision + 1 });
  else await tx.store.delete(id);
  await tx.done;
}
