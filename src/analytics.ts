import {
  balance,
  finance,
  payments,
  sold,
  pending,
  today,
  type Device,
  type Period,
} from "./model.ts";

export function shift(month: string, n: number) {
  const [year, m] = month.split("-").map(Number);
  const index = year * 12 + m - 1 + n;
  return (
    String(Math.floor(index / 12)).padStart(4, "0") +
    "-" +
    String((index % 12) + 1).padStart(2, "0")
  );
}
export function portfolio(devices: Device[]) {
  const active = devices.filter((d) => !sold(d) && !pending(d));
  const gaps = devices
    .filter((d) => !pending(d))
    .map((d) => {
      const reasons = [];
      if (d.purchase === null) reasons.push("Prix d’achat");
      if (!d.acquired) reasons.push("Date d’achat");
      if (sold(d)) {
        if (!d.sold) reasons.push("Date de vente");
        if (d.sale === null) reasons.push("Prix de vente");
      } else if (d.estimate === null) reasons.push("Prix estimé");
      const missing = d.expenses
        .filter((e) => !e.forecast && !e.date)
        .map((expense) => ({
          expense,
          part: d.parts.find((p) => p.expenseId === expense.id),
        }));
      return { d, reasons, missing };
    })
    .filter((x) => x.reasons.length || x.missing.length);
  const sum = (values: (number | null)[]) =>
    values.some((v) => v === null)
      ? null
      : values.reduce<number>((n, v) => n + v!, 0);
  return {
    active,
    gaps,
    estimate: sum(active.map((d) => d.estimate)),
    potential: sum(active.map((d) => finance(d).potential)),
  };
}
export function months(devices: Device[], period: Period, size: number) {
  const dates = devices
    .flatMap((d) => [
      ...payments(d)
        .filter((r) => r.amount !== 0)
        .map((r) => r.date),
      sold(d) ? d.sold : null,
    ])
    .filter((s): s is string => !!s)
    .sort();
  const end =
    typeof period !== "string"
      ? period.to.slice(0, 7)
      : !period
        ? (dates.at(-1) ?? today()).slice(0, 7)
        : period.length === 4
          ? period + "-12"
          : period;
  return Array.from({ length: size }, (_, i) => {
    const key = shift(end, i - size + 1);
    const selected =
      typeof period === "string"
        ? key.startsWith(period)
        : key >= period.from.slice(0, 7);
    const window =
      typeof period === "object" && selected
        ? {
            from: period.from.slice(0, 7) === key ? period.from : key + "-01",
            to: period.to.slice(0, 7) === key ? period.to : key + "-31",
          }
        : key;
    return { key, selected, ...balance(devices, window) };
  }).filter((m) => typeof period !== "object" || m.selected);
}
