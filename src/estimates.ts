import { z } from "zod";
export const scenarios = ["Pessimiste", "Réaliste", "Optimiste"] as const;
const cents = z.int().min(0).max(99999999999).nullable();
export const quoteSchema = z.strictObject({
  purchase: cents,
  parts: cents,
  travel: cents,
  other: cents,
  // Centièmes d’heure. Le travail fictif n’est jamais une dépense.
  hours: z.int().min(0).max(99999999).nullable(),
  rate: cents,
  resale: cents,
  goal: cents,
});
export type Quote = z.infer<typeof quoteSchema>;
export const infoSchema = z.strictObject({
  type: z.string(),
  brand: z.string(),
  model: z.string(),
  source: z.string(),
  url: z.union([z.literal(""), z.url({ protocol: /^https?$/ })]),
  notes: z.string(),
  date: z.union([z.literal(""), z.iso.date()]),
});
export const simulationSchema = z.strictObject({
  version: z.literal(1),
  id: z.uuid(),
  revision: z.int().nonnegative(),
  updated: z.iso.datetime(),
  info: infoSchema,
  quotes: z.tuple([quoteSchema, quoteSchema, quoteSchema]),
  selected: z.int().min(0).max(2),
  multiple: z.boolean(),
});
export type Plan = z.infer<typeof simulationSchema>;
export const referenceSchema = z.strictObject({
  id: z.uuid(),
  info: infoSchema,
  quote: quoteSchema,
  scenario: z.enum([...scenarios, "Simple"]),
});
export function margin(revenue: number | null, cost: number | null) {
  return revenue === null || cost === null ? null : revenue - cost;
}
export function ratios(
  profit: number | null,
  cost: number | null,
  hours: number | null,
) {
  return {
    roi: cost && profit !== null ? (profit / cost) * 100 : null,
    hour: hours && profit !== null ? Math.round(profit / hours) : null,
  };
}
export function evaluate(q: Quote) {
  const { purchase, parts, travel, other, hours, rate, resale, goal } = q;
  const extra =
    parts === null || travel === null || other === null
      ? null
      : parts + travel + other;
  const cost = purchase === null || extra === null ? null : purchase + extra;
  const profit = margin(resale, cost);
  const labor =
    hours === 0
      ? 0
      : hours === null || rate === null
        ? null
        : Number((BigInt(hours) * BigInt(rate) + 50n) / 100n);
  const maximum =
    extra === null || goal === null || resale === null
      ? null
      : resale - extra - goal;
  return {
    cost,
    profit,
    labor,
    after: margin(profit, labor),
    ...ratios(profit, cost, hours === null ? null : hours / 100),
    maximum,
    minimum: goal === null || cost === null ? null : cost + goal,
    gap: margin(purchase, maximum),
  };
}
