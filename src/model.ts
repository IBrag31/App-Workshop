import { referenceSchema, margin, ratios } from "./estimates.ts";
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
  "Réservée",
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
  needed: z.boolean().optional(),
  product: link,
  order: optional,
  ordered: date,
  paid: z.iso.date().nullable().optional(),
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
    ["Réceptionnée", "En stock", "Réservée", "Installée"].includes(p.state) &&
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
  reference: referenceSchema.optional(),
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
  sourceDetail: text.nullable().optional(),
  condition: optional,
  specs: optional,
  notes: optional,
  status,
  flow: z
    .strictObject({
      version: z.literal(1),
      manual: z.boolean(),
      beforeSale: status.nullable(),
      fee: cents,
      events: z.array(
        z.strictObject({ id: text, at: stamp, label: text, auto: z.boolean() }),
      ),
    })
    .optional(),
  previous: status.nullable().default(null),
  created: stamp.nullable().default(null),
  revision: z.int().nonnegative().default(0),
  history: z
    .array(z.strictObject({ at: stamp, status, auto: z.boolean().optional() }))
    .default([]),
  symptoms: optional,
  diagnosis: optional,
  codes: optional,
  measures: optional,
  repairNotes: optional,
  plan: optional,
  jobs: z
    .array(
      z.strictObject({
        id: z.string().optional(),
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
export const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};
export const sold = (d: Device) =>
  effective(d) === "Vendu" && (!d.sold || d.sold <= today());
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
  const cost = payments(d).reduce((n, r) => n + r.amount, 0);
  const forecast = d.expenses.reduce(
    (n, e) => (budget || e.forecast ? n + e.amount : n),
    budget ? (d.purchase ?? 0) : 0,
  );
  const revenue = sold(d) ? d.sale : null;
  const actual = margin(revenue, d.purchase === null ? null : cost);
  const incomplete =
    budget &&
    d.reference &&
    [
      d.reference.quote.parts,
      d.reference.quote.other,
      d.reference.quote.travel,
    ].includes(null);
  const potential = margin(
    d.estimate,
    d.purchase === null || incomplete ? null : cost + forecast,
  );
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
    ...ratios(profit, investment, time / 60),
  };
}
export type Period = string | { from: string; to: string };
export function includesDay(period: Period, day: string | null) {
  if (!period) return true;
  if (!day) return false;
  return typeof period === "string"
    ? day.startsWith(period)
    : day >= period.from && day <= period.to;
}
// Une dépense liée à une pièce existe déjà dans expenses.
export function payments(d: Device) {
  const rows: { category: string; date: string | null; amount: number }[] = [];
  if (!pending(d)) {
    if (d.purchase !== null)
      rows.push({
        category: "Acquisition",
        date: d.acquired,
        amount: d.purchase,
      });
    for (const { category, date, amount, forecast } of d.expenses)
      if (!forecast) rows.push({ category, date, amount });
    if (sold(d) && d.flow?.fee)
      rows.push({
        category: "Frais de vente",
        date: d.sold,
        amount: d.flow.fee,
      });
  }
  return rows;
}
export function balance(list: Device[], period: Period = "") {
  let sales = 0,
    cost = 0,
    expenses = 0,
    count = 0,
    capital = 0,
    unknown = 0,
    missingCost = 0,
    missingPurchase = 0,
    missingCapital = 0,
    entries = 0;
  const categories = new Map<string, number>();
  for (const d of list) {
    const f = finance(d);
    capital += f.capital;
    if (!pending(d) && d.purchase === null) {
      if (!sold(d)) missingCapital++;
      if (includesDay(period, d.acquired)) missingPurchase++;
    }
    for (const row of payments(d))
      if (row.amount !== 0 && includesDay(period, row.date)) {
        expenses += row.amount;
        entries++;
        categories.set(
          row.category,
          (categories.get(row.category) ?? 0) + row.amount,
        );
      }
    if (sold(d) && includesDay(period, d.sold)) {
      cost += f.cost;
      if (d.purchase === null) missingCost++;
      if (f.revenue === null) unknown++;
      else {
        sales += f.revenue;
        count++;
      }
    }
  }
  const profit = unknown || missingCost ? null : margin(sales, cost);
  return {
    sales,
    cost,
    expenses,
    count,
    capital,
    profit,
    unknown,
    missingCost,
    missingPurchase,
    missingCapital,
    entries,
    categories,
    average: count && profit !== null ? Math.round(profit / count) : null,
    roi: ratios(profit, cost, null).roi,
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
  if (d.sold && d.sold > today())
    throw Error("La vente ne peut pas être datée dans le futur.");
  if (!sold(d) && d.flow?.fee) throw Error("Frais de vente sans vente.");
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

export const primary = statuses.filter(
  (s) => s !== "En attente de pièces" && s !== "Archivé",
);
export const activeStates = primary.filter(
  (s) => s !== "Vendu" && s !== "Acquisition envisagée",
);
export const labelStatus = (s: string) =>
  s === "Diagnostic"
    ? "En diagnostic"
    : s === "Contrôle qualité"
      ? "En contrôle qualité"
      : s === statuses[3]
        ? "Statut à confirmer"
        : s;
export function workflow(d: Device): NonNullable<Device["flow"]> {
  return (
    d.flow ?? {
      version: 1,
      manual: false,
      beforeSale: null,
      fee: null,
      events: [],
    }
  );
}
export const missing = (p: Part) =>
  p.needed !== false &&
  ["À commander", "Commandée", "Expédiée", "En stock"].includes(p.state);
export const waiting = (d: Device) =>
  !sold(d) &&
  !pending(d) &&
  d.status !== "Archivé" &&
  (d.status === statuses[3] || !!d.flow?.manual || d.parts.some(missing));
export const underway = (d: Device) =>
  waiting(d) ||
  ["Acquis", "Diagnostic", "En réparation", "Contrôle qualité"].includes(
    d.status,
  );
export const sources = [
  "Particulier – Leboncoin",
  "Particulier – Autre",
  "Don",
  "BAO",
  "Professionnel",
  "Récupération autorisée",
  "Autre",
];
export const conditions = [
  "Très bon état",
  "Bon état",
  "Mauvais état",
  "À restaurer",
];
// Projection en lecture, indépendante des dates et des champs financiers.
export const inArchives = (d: Device) =>
  d.status === "Archivé" || d.status === "Vendu";
export function matchesStatus(d: Device, filter: string) {
  if (filter === "Archivé") return inArchives(d);
  if (filter === "En cours") return underway(d);
  if (filter === statuses[3]) return waiting(d);
  if (filter === "Vendu") return sold(d);
  return !filter || d.status === filter;
}
export function priorStatus(d: Device) {
  return [...d.history]
    .reverse()
    .find((h) => activeStates.some((s) => s === h.status))?.status;
}
// Version 1 du suivi. Aucune écriture ni date historique fabriquée à la lecture.
export function migrate(d: Device): Device {
  if (d.jobs.some((j) => !j.id))
    d = {
      ...d,
      jobs: d.jobs.map((j, i) => (j.id ? j : { ...j, id: d.id + "-job-" + i })),
    };
  if (d.flow) return d;
  const flow = workflow(d);
  let { status, previous } = d;
  if (effective(d) === statuses[3]) {
    const prior = priorStatus(d) ?? activeStates.find((s) => s === previous);
    if (prior) {
      if (status === "Archivé") previous = prior;
      else {
        status = prior;
        previous = null;
      }
    }
    flow.manual = !d.parts.some(missing);
  }
  if (effective(d) === "Vendu") flow.beforeSale = priorStatus(d) ?? null;
  return { ...d, status, previous, flow };
}
export function record(d: Device, label: string, auto = false) {
  const f = workflow(d);
  return {
    ...d,
    flow: {
      ...f,
      events: [
        ...f.events,
        { id: crypto.randomUUID(), at: new Date().toISOString(), label, auto },
      ],
    },
  };
}
export const passed = (d: Device) =>
  d.checks.length > 0 && d.checks.every((c) => c.done);
export function warnings(d: Device) {
  return [
    waiting(d) && "Pièces en attente",
    d.checks.some((c) => !c.done) && "Contrôles incomplets",
    d.jobs.some((j) => !j.done) && "Interventions non terminées",
  ]
    .filter(Boolean)
    .join(" · ");
}
export function changes(old: Device | undefined, next: Device) {
  const completed = new Map<string, number>();
  for (const j of old?.jobs ?? [])
    if (j.done)
      completed.set(
        j.id ?? j.description,
        1 + (completed.get(j.id ?? j.description) ?? 0),
      );
  for (const j of next.jobs)
    if (j.done) {
      const count = completed.get(j.id ?? j.description) ?? 0;
      if (count) completed.set(j.id ?? j.description, count - 1);
      else next = record(next, "Intervention réalisée · " + j.description);
    }
  if (passed(next) && (!old || !passed(old)))
    next = record(next, "Contrôle qualité terminé", true);
  if (!!old?.flow?.manual !== !!next.flow?.manual)
    next = record(
      next,
      next.flow?.manual
        ? "Attente supplémentaire activée"
        : "Attente supplémentaire levée",
    );
  const saleText = (d: Device) =>
    [
      money(d.sale),
      d.sold ?? "Sans date",
      "Frais " + money(d.flow?.fee ?? 0),
    ].join(" · ");
  if (old && sold(old) && !sold(next))
    next = record(next, "Vente annulée · " + saleText(old));
  if (sold(next)) {
    if (!old || !sold(old))
      next = record(next, "Vente enregistrée · " + saleText(next));
    else if (saleText(old) !== saleText(next))
      next = record(
        next,
        "Vente modifiée · " + saleText(old) + " → " + saleText(next),
      );
  }
  return next;
}
