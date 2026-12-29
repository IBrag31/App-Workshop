import { z } from "zod";
import { normalize, type Part, net, total } from "./model.ts";
export const supplierSchema = z.strictObject({
  id: z.string().min(1),
  name: z.string().trim().min(1),
  website: z.union([z.literal(""), z.url({ protocol: /^https?$/ })]),
  contact: z.string(),
  notes: z.string(),
  archived: z.boolean(),
  aliases: z.array(z.string().trim().min(1)),
});
export type Supplier = z.infer<typeof supplierSchema>;
export function supplier(
  name = "",
  website = "",
  id: string = crypto.randomUUID(),
): Supplier {
  return {
    id,
    name,
    website,
    contact: "",
    notes: "",
    aliases: [],
    archived: false,
  };
}
export const defaults = [
  supplier("Spareka", "https://www.spareka.fr/", "spareka"),
  supplier("Sogedis", "https://www.sogedis.fr/", "sogedis"),
  supplier("SOS Accessoire", "https://www.sos-accessoire.com/", "sos"),
  supplier("FixPart", "https://fixpart.fr/", "fixpart"),
];
export function owns(s: Supplier, name: string | null) {
  return (
    !!name &&
    [s.name, ...s.aliases].some((n) => normalize(n) === normalize(name))
  );
}
export function roster(custom: Supplier[], parts: Part[]) {
  const all = [...defaults, ...custom];
  if (!all.some((s) => owns(s, "Amazon")))
    all.push(supplier("Amazon", "https://www.amazon.fr/", "amazon"));
  for (const p of parts)
    if (p.supplier && !all.some((s) => owns(s, p.supplier)))
      all.push(supplier(p.supplier, "", "legacy-" + normalize(p.supplier)));
  return all;
}
export function checkDirectory(list: Supplier[]) {
  const ids = new Set<string>(),
    names = new Set<string>();
  for (const s of [...defaults, ...list]) {
    if (ids.has(s.id)) throw Error("Fournisseur déjà enregistré.");
    ids.add(s.id);
    for (const name of new Set([s.name, ...s.aliases].map(normalize))) {
      if (!name || names.has(name))
        throw Error("Nom de fournisseur invalide ou déjà utilisé.");
      names.add(name);
    }
  }
  return list;
}
export const outbound = (p: Part) =>
  ["Commandée", "Expédiée"].includes(p.state);
export function supplierStats(parts: Part[]) {
  const dates = parts.filter(
    (p) =>
      p.ordered &&
      p.arrived &&
      p.arrived >= p.ordered &&
      p.received === p.quantity,
  );
  const orders = new Set(parts.filter(outbound).map((p) => p.order || p.id));
  const days = new Map<string, number>();
  for (const p of dates)
    days.set(
      p.order || p.id,
      Math.max(
        days.get(p.order || p.id) ?? 0,
        (Date.parse(p.arrived!) - Date.parse(p.ordered!)) / 86400000,
      ),
    );
  return {
    spent: parts.reduce(
      (sum, p) => sum + (!p.forecast && total(p) !== null ? net(p) : 0),
      0,
    ),
    open: orders.size,
    delay: days.size
      ? [...days.values()].reduce((a, b) => a + b, 0) / days.size
      : null,
  };
}
