import { useEffect, useState } from "react";
import Papa from "papaparse";
import { z } from "zod";
import { db, hydrate } from "./data";
import {
  balance,
  finance,
  money,
  normalize,
  parseMoney,
  percent,
  schema,
  validate,
  type Device,
} from "./model";
import { Download, FileUp } from "lucide-react";

const format = "workshop";
const version = 1;
const backup = z.strictObject({
  format: z.literal(format),
  version: z.literal(version),
  devices: z.array(schema),
});
function download(devices: Device[]) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify({ format, version, devices })], {
      type: "application/json",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "Workshop-" + new Date().toISOString().slice(0, 10) + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
const flatKeys = [
  "id",
  "type",
  "brand",
  "model",
  "ref",
  "technical",
  "serial",
  "maker",
  "source",
  "condition",
  "specs",
  "notes",
  "status",
  "purchase",
  "partsCost",
  "category",
  "sale",
  "sold",
  "estimate",
  "acquired",
  "symptoms",
  "diagnosis",
  "plan",
  "codes",
  "measures",
  "repairNotes",
  "minutes",
  "original",
  "year",
];
function flat(obj: Record<string, unknown>) {
  const data: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (!flatKeys.includes(k)) throw Error("Colonne inconnue · " + k);
    if (v instanceof Date && ["acquired", "sold"].includes(k)) {
      data[k] = v.toISOString().slice(0, 10);
      continue;
    }
    if (v === null || v === "") continue;
    if (typeof v !== "number" && typeof v !== "string")
      throw Error("Valeur invalide · " + k);
    const s = String(v).trim();
    if (!s) continue;
    data[k] = ["year", "minutes"].includes(k)
      ? Number(s)
      : ["sale", "purchase", "original", "estimate", "partsCost"].includes(k)
        ? parseMoney(s)
        : s;
  }
  const { partsCost, category, ...fields } = data;
  return schema.parse({
    id: crypto.randomUUID(),
    ...fields,
    expenses:
      partsCost == null
        ? []
        : [
            {
              amount: partsCost,
              category: category ?? "Pièces détachées",
              forecast: data.status === "Acquisition envisagée",
            },
          ],
  });
}
async function load(file: File) {
  let rows: unknown[];
  let restore = false;
  if (/\.json$/i.test(file.name)) {
    const parsed = JSON.parse(await file.text());
    if (Array.isArray(parsed)) rows = parsed;
    else {
      restore = true;
      for (const d of parsed.devices ?? [])
        if (
          Object.keys(schema.shape).some(
            (k) => k !== "identifiers" && !Object.hasOwn(d, k),
          )
        )
          throw Error("Sauvegarde incomplète");
      rows = backup.parse(parsed).devices;
    }
  } else {
    let table: unknown[][];
    if (/\.xlsx$/i.test(file.name)) {
      const { readSheet } = await import("read-excel-file/browser");
      table = await readSheet(file);
    } else {
      const result = Papa.parse<string[]>(await file.text(), {
        skipEmptyLines: "greedy",
      });
      if (result.errors.length) throw Error("Format CSV invalide");
      table = result.data;
    }
    const keys = table.shift()?.map((k) => String(k).trim());
    if (!keys || new Set(keys).size !== keys.length)
      throw Error("En-têtes invalides");
    rows = table.map((row, i) => {
      if (row.length !== keys.length)
        throw Error("Nombre de colonnes invalide à la ligne " + (i + 2));
      return Object.fromEntries(keys.map((k, j) => [k, row[j]]));
    });
  }
  if (!rows.length) throw Error("Fichier vide");
  const devices = rows.map((row, i) => {
    try {
      if (!row || typeof row !== "object") throw Error("Dossier attendu");
      return validate(
        restore ? (row as Device) : flat(row as Record<string, unknown>),
      );
    } catch (e) {
      throw Error(
        "Dossier " +
          (i + 1) +
          " · " +
          (e instanceof z.ZodError
            ? e.issues.map((x) => x.path.join(".")).join(", ")
            : String(e)),
      );
    }
  });
  for (const d of devices)
    for (const pic of d.pictures)
      for (const src of [pic.src, pic.thumb]) {
        const image = new Image();
        image.src = src;
        await image.decode();
      }
  return { devices, restore };
}
function duplicate(a: Device, b: Device) {
  if (a.id === b.id) return true;
  if (a.serial && b.serial)
    return (
      normalize(a.serial) === normalize(b.serial) &&
      normalize(a.brand ?? "") === normalize(b.brand ?? "")
    );
  return (
    normalize(a.type) === normalize(b.type) &&
    normalize(a.brand ?? "") === normalize(b.brand ?? "") &&
    normalize(a.ref ?? "") === normalize(b.ref ?? "") &&
    a.acquired === b.acquired &&
    a.purchase === b.purchase &&
    a.sale === b.sale
  );
}
function preview(existing: Device[], incoming: Device[], restore: boolean) {
  const all = [...existing];
  return incoming.map((d) => {
    const skip = all.some((x) => (restore ? x.id === d.id : duplicate(x, d)));
    if (!skip) all.push(d);
    return { d, skip };
  });
}
export function Transfer({
  devices,
  done,
}: {
  devices: Device[];
  done: () => Promise<void>;
}) {
  const [rows, set] = useState<ReturnType<typeof preview>>([]),
    [message, notify] = useState(""),
    [busy, wait] = useState(false);
  const [restore, restoring] = useState(false);
  const [paste, setPaste] = useState("");
  const fresh = rows.filter((r) => !r.skip).map((r) => r.d);
  const b = balance(fresh);
  async function prepare(file: File) {
    set([]);
    wait(true);
    notify("Lecture locale…");
    try {
      const result = await load(file);
      restoring(result.restore);
      set(preview(devices, result.devices, result.restore));
      notify(
        result.restore
          ? "Restauration · ajout uniquement"
          : "Aperçu de l’import",
      );
    } catch (e) {
      notify(
        e instanceof z.ZodError
          ? "Sauvegarde invalide ou version non prise en charge."
          : String(e),
      );
    } finally {
      wait(false);
    }
  }
  async function apply() {
    wait(true);
    try {
      const tx = (await db).transaction("devices", "readwrite");
      const saved = (await tx.store.getAll()).map(hydrate);
      if (preview(saved, fresh, restore).some((r) => r.skip))
        throw Error("La base a changé. Rechargez le fichier.");
      await Promise.all([...fresh.map((d) => tx.store.add(d)), tx.done]);
      await done();
    } catch (e) {
      notify("Import interrompu · " + String(e));
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <p>
        Sauvegarde JSON v1 · {devices.length} fiches réelles, photos incluses.
        Fichier non chiffré à conserver en lieu sûr.
      </p>
      <button
        className="primary"
        onClick={async () => {
          try {
            download((await (await db).getAll("devices")).map(hydrate));
          } catch {
            notify("Export impossible. Vérifiez le stockage.");
          }
        }}
      >
        <Download />
        Exporter en JSON
      </button>
      <p>
        Importer ou restaurer sans remplacer les fiches existantes. Les doublons
        sont ignorés.
      </p>
      <label className="upload">
        <FileUp />
        Choisir un fichier CSV, JSON ou XLSX
        <input
          disabled={busy}
          type="file"
          accept=".csv,.json,.xlsx"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              setPaste("");
              prepare(file);
            }
            e.target.value = "";
          }}
        />
      </label>
      <label className="paste">
        Coller des données CSV ou JSON
        <textarea
          disabled={busy}
          rows={4}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Collez ici le texte complet"
          value={paste}
          onChange={(e) => {
            setPaste(e.target.value);
            set([]);
            notify("");
          }}
        />
      </label>
      <button
        className="primary"
        disabled={busy || !paste.trim()}
        onClick={() => {
          const text = paste.trim();
          const json = text.startsWith("[") || text.startsWith("{");
          prepare(new File([text], json ? "import.json" : "import.csv"));
        }}
      >
        Prévisualiser
      </button>
      <p role="status">{message}</p>
      {rows.map(({ d, skip }, i) => (
        <details key={i}>
          <summary>
            {skip ? "Doublon · " : ""}
            {d.type} {d.brand} {d.ref} · {d.status}
          </summary>
          <p>
            Achat {money(d.purchase)} · Coût {money(finance(d).cost)} · Vente{" "}
            {money(d.sale)} · Résultat {money(finance(d).actual)}
          </p>
          <p>
            {d.specs} {d.symptoms} {d.diagnosis}
          </p>
          <small>
            {d.pictures.length} photo(s) · {d.jobs.length} intervention(s)
          </small>
        </details>
      ))}
      {!!rows.length && (
        <>
          <p>
            {fresh.length} à ajouter · {rows.length - fresh.length} doublon(s)
          </p>
          <p>
            {b.count} ventes · {money(b.sales)}
            <br />
            Coût des ventes {money(b.cost)}
            <br />
            Bénéfice {money(b.profit)} · ROI {percent(b.roi)}
            <br />
            Capital engagé {money(b.capital)}
          </p>
          <button
            className="primary"
            disabled={!fresh.length || busy}
            onClick={apply}
          >
            Confirmer l’import
          </button>
        </>
      )}
    </>
  );
}
export function StorageInfo() {
  const [info, set] = useState("Vérification…");
  useEffect(() => {
    (async () => {
      try {
        await (await db).count("devices");
        set("IndexedDB accessible");
        const estimate = await navigator.storage?.estimate?.();
        if (estimate?.quota)
          set(
            "IndexedDB accessible · " +
              ((estimate.usage ?? 0) / 1048576).toFixed(1) +
              " Mo utilisés sur " +
              Math.round(estimate.quota / 1048576) +
              " Mo estimés pour ce site",
          );
      } catch {
        set("État du stockage indisponible");
      }
    })();
  }, []);
  return (
    <footer>
      <img
        src={import.meta.env.BASE_URL + "logo.svg"}
        width="90"
        alt="Workshop"
      />
      <small>Version 0.3.2</small>
      <p>{info}</p>
    </footer>
  );
}
