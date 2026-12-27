import { openDB } from "idb";
export const statuses = [
  "Acquisition",
  "Diagnostic",
  "Attente de pièces",
  "Réparation",
  "Contrôle qualité",
  "Prêt à vendre",
  "En vente",
  "Vendu",
  "Archivé",
] as const;
export type Device = {
  id: string;
  type: string;
  brand: string;
  ref: string;
  plan: string;
  status: (typeof statuses)[number];
};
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
].map(([type, brand, ref, plan = ""], i) => ({
  id: String(i),
  type,
  brand,
  ref,
  plan,
  status: statuses[[3, 3, 3, 1, 1, 2, 5, 5, 5, 5][i]],
}));
