import { db } from "./data";
import { type Plan, simulationSchema, scenarios } from "./estimates";
import { schema, validate } from "./model";
export const planDeviceId = (id: string) => "simulation-" + id;
export async function listPlans() {
  const rows = await (await db).getAll("simulations");
  return rows
    .map((row) => simulationSchema.parse(row))
    .sort((a, b) => b.updated.localeCompare(a.updated));
}
export async function writePlan(
  plan: Plan,
  action: "save" | "convert" | "delete",
) {
  const stored = simulationSchema.parse({
    ...plan,
    updated: new Date().toISOString(),
    revision: plan.revision + 1,
  });
  const tx = (await db).transaction(["simulations", "devices"], "readwrite");
  const plans = tx.objectStore("simulations"),
    garage = tx.objectStore("devices");
  const previous = await plans.get(plan.id);
  if (previous ? previous.revision !== plan.revision : plan.revision !== 0)
    throw Error("Simulation modifiée ailleurs. Rouvrez l’historique.");
  if (action === "delete") {
    await plans.delete(plan.id);
    await tx.done;
    return stored;
  }
  if (action === "convert") {
    const id = planDeviceId(plan.id);
    if (await garage.get(id))
      throw Error("Une fiche existe déjà pour cette simulation.");
    const { info, selected } = stored,
      q = stored.quotes[selected];
    const categories = ["Pièces détachées", "Déplacement", "Autres"];
    const device = validate(
      schema.parse({
        id,
        type: info.type.trim(),
        brand: info.brand.trim() || null,
        model: info.model.trim() || null,
        source: info.source || null,
        notes: [info.notes, info.url].filter(Boolean).join("\n") || null,
        created: stored.updated,
        status: "Acquisition envisagée",
        history: [
          { status: "Acquisition envisagée", at: stored.updated, auto: false },
        ],
        purchase: q.purchase,
        estimate: q.resale,
        expenses: [q.parts, q.travel, q.other].flatMap((amount, i) =>
          amount ? [{ amount, category: categories[i], forecast: true }] : [],
        ),
        reference: {
          id: plan.id,
          info,
          quote: q,
          scenario: stored.multiple ? scenarios[selected] : "Simple",
        },
      }),
    );
    await Promise.all([plans.put(stored), garage.add(device), tx.done]);
  } else {
    await plans.put(stored);
    await tx.done;
  }
  return stored;
}
