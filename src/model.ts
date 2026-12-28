import { scanSchema } from "./vision/scan.ts";
import { z } from "zod";
export const statuses = [
  "Acquisition envisagée",
  "Acquis",
  "Diagnostic",
  "En attente de pièces",
  "En réparation",
  "Contrôle qualité",
  "Prêt à vendre",
  "En vente",
  "Vendu",
  "Archivé",
] as const;
const status = z.enum(statuses);
const text = z.string().trim().min(1);
const optional = text.nullable().default(null);
const date = z.iso.date().nullable().default(null);
const amount = z.number().int().nonnegative().max(99999999999);
const cents = amount.nullable().default(null);
const duration = z.int().nonnegative().nullable().default(null);
const stamp = z.iso.datetime();
export const kinds = [
  "Principale",
  "Plaque signalétique",
  "Panne",
  "Intervention",
  "Après réparation",
  "Complémentaire",
] as const;
const jpeg = z
  .string()
  .regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/);
export const partStates = [
  "À commander",
  "Commandée",
  "Expédiée",
  "Réceptionnée",
  "En stock",
  "Installée",
  "Annulée",
  "Retournée",
] as const;
const partState = z.enum(partStates);
const link = z
  .url({ protocol: /^https?$/ })
  .nullable()
  .default(null);
const quantity = z.int().positive().max(999999);
const photo = z
  .string()
  .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/i);
const bill = z
  .string()
  .regex(/^data:application\/pdf;base64,JVBER[A-Za-z0-9+/]+=*$/);
export const partSchema = z.strictObject({
  id: text.default(() => crypto.randomUUID()),
  revision: z.int().nonnegative().default(0),
  name: text,
  ref: optional,
  alternative: optional,
  brand: optional,
  notes: optional,
  supplier: optional,
  product: link,
  order: optional,
  ordered: date,
  expected: date,
  arrived: date,
  carrier: optional,
  tracking: optional,
  trackingUrl: link,
  quantity: quantity.default(1),
  received: z.int().nonnegative().default(0),
  state: z.preprocess(
    (v) =>
      v === "Nécessaire" ? "À commander" : v === "Reçue" ? "Réceptionnée" : v,
    partState,
  ),
  price: cents,
  shipping: cents,
  fees: cents,
  flat: cents,
  refund: amount.default(0),
  forecast: z.boolean().default(true),
  expenseId: optional,
  photo: photo.nullable().default(null),
  invoice: z.union([photo, bill]).nullable().default(null),
  history: z
    .array(
      z.strictObject({
        at: stamp,
        state: partState,
        received: z.int().nonnegative(),
        quantity,
        deviceId: optional,
        expenseId: optional,
        total: cents,
        refund: amount,
        forecast: z.boolean(),
      }),
    )
    .default([]),
});
export type Part = z.infer<typeof partSchema>;
export function total(p: Part) {
  if (p.flat !== null) return p.flat;
  return p.price === null && p.shipping === null && p.fees === null
    ? null
    : (p.price ?? 0) * p.quantity + (p.shipping ?? 0) + (p.fees ?? 0);
}
export function checkPart(p: Part) {
  if (p.received > p.quantity)
    throw Error("La réception dépasse la quantité commandée.");
  if (
    ["Réceptionnée", "En stock", "Installée"].includes(p.state) &&
    p.received !== p.quantity
  )
    throw Error(
      "Confirmez la réception complète ou choisissez un statut partiel.",
    );
  if (p.arrived && p.ordered && p.arrived < p.ordered)
    throw Error("La réception précède la commande.");
  if (p.flat !== null && [p.price, p.shipping, p.fees].some((n) => n !== null))
    throw Error("Choisissez le total ou le détail de la commande.");
  if (
    (total(p) ?? 0) > 99999999999 ||
    p.refund > (total(p) ?? 0) ||
    (p.refund && p.forecast)
  )
    throw Error("Vérifiez le montant et le remboursement réel.");
  return p;
}
export const schema = z.strictObject({
  id: text,
  type: text,
  brand: optional,
  model: optional,
  ref: optional,
  technical: optional,
  serial: optional,
  maker: optional,
  identifiers: z
    .strictObject({ enr: optional, fd: optional, pnc: optional })
    .optional(),
  year: z.number().int().min(1800).max(2200).nullable().default(null),
  original: cents,
  acquired: date,
  source: optional,
  condition: optional,
  specs: optional,
  notes: optional,
  status,
  previous: status.nullable().default(null),
  created: stamp.nullable().default(null),
  revision: z.int().nonnegative().default(0),
  history: z.array(z.strictObject({ at: stamp, status })).default([]),
  symptoms: optional,
  diagnosis: optional,
  codes: optional,
  measures: optional,
  repairNotes: optional,
  plan: optional,
  jobs: z
    .array(
      z.strictObject({
        description: text,
        date,
        done: z.boolean(),
        minutes: duration,
      }),
    )
    .default([]),
  parts: z.array(partSchema).default([]),
  checks: z
    .array(z.strictObject({ label: text, done: z.boolean() }))
    .default([]),
  purchase: cents,
  estimate: cents,
  sale: cents,
  sold: date,
  minutes: duration,
  expenses: z
    .array(
      z.strictObject({
        id: text.default(() => crypto.randomUUID()),
        category: text,
        changes: z
          .array(
            z.strictObject({
              at: stamp,
              partId: text,
              before: amount,
              after: amount,
              wasForecast: z.boolean(),
              forecast: z.boolean(),
              refund: amount,
            }),
          )
          .optional(),
        title: optional.optional(),
        amount: amount,
        date,
        forecast: z.boolean(),
      }),
    )
    .default([]),
  pictures: z
    .array(
      z.strictObject({
        kind: z.enum(kinds),
        src: z
          .string()
          .regex(
            /^data:image\/(?:jpeg|png|webp|avif|heic|heif);base64,[A-Za-z0-9+/]+=*$/i,
          ),
        scans: z.array(scanSchema).optional(),
        thumb: jpeg,
        main: z.boolean(),
      }),
    )
    .default([]),
});
export type Device = z.infer<typeof schema>;
export const effective = (d: Device) =>
  d.status === "Archivé" ? d.previous : d.status;
export const pending = (d: Device) => effective(d) === statuses[0];
export const sold = (d: Device) => effective(d) === "Vendu";
export const money = (n: number | null) =>
  n === null
    ? "Non renseigné"
    : (n / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
export const percent = (n: number | null) =>
  n === null
    ? "—"
    : n.toLocaleString("fr", {
        maximumFractionDigits: 2,
        minimumFractionDigits: 2,
      }) + " %";
export function parseMoney(raw: string) {
  const val = raw.trim().replace(",", ".");
  if (!val) return null;
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(val))
    throw Error("Montant invalide (deux décimales maximum)");
  const [a, b = ""] = val.split(".");
  return Number(a) * 100 + Number(b.padEnd(2, "0"));
}
export function finance(d: Device) {
  const budget = pending(d);
  let cost = budget ? 0 : (d.purchase ?? 0),
    forecast = budget ? (d.purchase ?? 0) : 0;
  for (const e of d.expenses)
    if (budget || e.forecast) forecast += e.amount;
    else cost += e.amount;
  const revenue = sold(d) ? d.sale : null;
  const actual = revenue === null ? null : revenue - cost;
  const potential = d.estimate === null ? null : d.estimate - cost - forecast;
  const profit = sold(d) ? actual : potential;
  const investment = cost + (sold(d) ? 0 : forecast);
  const time =
    d.minutes ??
    d.jobs.reduce((t, j) => t + (j.done ? (j.minutes ?? 0) : 0), 0);
  return {
    cost,
    capital: sold(d) ? 0 : cost,
    forecast,
    revenue,
    actual,
    potential,
    profit,
    roi: investment && profit !== null ? (profit / investment) * 100 : null,
    hour: time && profit !== null ? Math.round((profit * 60) / time) : null,
  };
}
export function balance(list: Device[], month = "") {
  let sales = 0,
    cost = 0,
    expenses = 0,
    count = 0,
    capital = 0,
    unknown = 0;
  const matches = (day: string | null) => !month || day?.startsWith(month);
  for (const d of list) {
    const f = finance(d);
    capital += f.capital;
    if (!pending(d)) {
      if (matches(d.acquired)) expenses += d.purchase ?? 0;
      for (const e of d.expenses)
        if (!e.forecast && matches(e.date)) expenses += e.amount;
    }
    if (sold(d) && matches(d.sold)) {
      if (f.revenue === null) {
        unknown++;
        continue;
      }
      sales += f.revenue;
      cost += f.cost;
      count++;
    }
  }
  const profit = sales - cost;
  return {
    sales,
    cost,
    expenses,
    count,
    capital,
    profit,
    unknown,
    average: count ? Math.round(profit / count) : null,
    roi: cost ? (profit / cost) * 100 : null,
  };
}
export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]/g, "");
export function validate(d: Device) {
  const links = new Set<string>();
  if (
    new Set(d.expenses.map((e) => e.id)).size !== d.expenses.length ||
    new Set(d.parts.map((p) => p.id)).size !== d.parts.length
  )
    throw Error("Identifiant en double.");
  for (const p of d.parts) {
    checkPart(p);
    if (!p.expenseId) continue;
    const e = d.expenses.find((e) => e.id === p.expenseId);
    if (
      !e ||
      links.has(e.id) ||
      total(p) === null ||
      e.amount !== net(p) ||
      e.forecast !== p.forecast
    )
      throw Error(
        "Liaison de dépense invalide. Modifiez la pièce dans Workshop Parts.",
      );
    links.add(e.id);
  }

  if (d.status === "Archivé" && (!d.previous || d.previous === "Archivé"))
    throw Error("Statut avant archivage manquant");
  if (!sold(d) && (d.sale !== null || d.sold))
    throw Error("Pour enregistrer une vente, choisissez Vendu.");
  if (d.acquired && d.sold && d.sold < d.acquired)
    throw Error("La vente précède la date d’acquisition.");
  if (d.sold && d.sale === null) throw Error("Prix réel manquant");
  if (pending(d) && d.expenses.some((e) => !e.forecast))
    throw Error(
      "Une acquisition envisagée ne peut contenir que des frais prévisionnels.",
    );
  if (d.pictures.length && d.pictures.filter((p) => p.main).length !== 1)
    throw Error("Photo principale invalide");
  return d;
}

export function net(p: Part) {
  return p.forecast && ["Annulée", "Retournée"].includes(p.state)
    ? 0
    : (total(p) ?? 0) - p.refund;
}
