import { inArchives, sources, conditions } from "./model";
import { matchesStatus, labelStatus, waiting } from "./model";
import { useState, useEffect, useRef } from "react";
import {
  Archive,
  ChevronLeft,
  WashingMachine,
  Refrigerator,
  Heater,
  Wind,
  Microwave,
  Utensils,
  Plug,
  ChevronRight,
  Search,
  ArrowDownUp,
} from "lucide-react";
import {
  type Device,
  normalize,
  statuses,
  finance,
  money,
  sold,
  pending,
} from "./model";
export function Thumb({ d }: { d: Device }) {
  const pic = d.pictures.find((p) => p.main);
  const type = normalize(d.type ?? "");
  const Icon = type.includes("seche")
    ? Wind
    : type.includes("vaisselle")
      ? Utensils
      : type.includes("linge")
        ? WashingMachine
        : /frigo|refrig|congel/.test(type)
          ? Refrigerator
          : type.includes("micro")
            ? Microwave
            : type.includes("four")
              ? Heater
              : Plug;
  return <em>{pic ? <img src={pic.thumb} alt={d.type} /> : <Icon />}</em>;
}
export function Result({ value }: { value: number | null }) {
  return (
    <b className={!value ? "" : value > 0 ? "gain" : "loss"}>
      {value === null ? "—" : (value > 0 ? "+" : "") + money(value)}
    </b>
  );
}
export function investment(d: Device) {
  const f = finance(d);
  return pending(d)
    ? { label: "Achat envisagé", value: d.purchase }
    : sold(d)
      ? {
          label: d.purchase === null ? "Coûts connus" : "Coût total",
          value: d.purchase === null && !f.cost ? null : f.cost,
        }
      : {
          label: d.purchase === null ? "Capital connu" : "Capital engagé",
          value: d.purchase === null && !f.capital ? null : f.capital,
        };
}
export function Rows({
  list,
  open,
  summary = false,
}: {
  list: Device[];
  open: (d: Device) => void;
  summary?: boolean;
}) {
  return (
    <section
      className={
        summary ? "list records fleet liveDevices" : "list records fleet"
      }
    >
      {list.length ? (
        list.map((d) => {
          const f = finance(d),
            inv = investment(d);
          return (
            <button key={d.id} onClick={() => open(d)}>
              <Thumb d={d} />
              <div>
                {d.type} {d.brand}
                {(d.ref || d.model || summary) && (
                  <small>
                    {d.ref || d.model || "Référence non renseignée"}
                  </small>
                )}
              </div>
              <span>
                <b className={"tone t" + statuses.indexOf(d.status)}>
                  {labelStatus(d.status)}
                </b>
                {inArchives(d) && (
                  <small>
                    Achat · {d.purchase === null ? "—" : money(d.purchase)} ·
                    Vente · {d.sale === null ? "—" : money(d.sale)}
                  </small>
                )}
                {sold(d) && (
                  <small>
                    Vente ·{" "}
                    {d.sold
                      ? d.sold.split("-").reverse().join("/")
                      : "Sans date"}
                  </small>
                )}
                {waiting(d) && (
                  <small className="waitBadge">En attente de pièces</small>
                )}
                {summary && (
                  <small>
                    {d.jobs.find((j) => !j.done)?.description ||
                      d.plan ||
                      d.diagnosis ||
                      "Diagnostic à renseigner"}
                  </small>
                )}
                <small>
                  {inv.label} · {inv.value === null ? "—" : money(inv.value)}
                </small>
                {!pending(d) && (sold(d) || f.potential !== null) && (
                  <small>
                    {sold(d) ? "Bénéfice" : "Potentiel"} ·{" "}
                    <Result value={f.profit} />
                  </small>
                )}
              </span>

              <i className="round">
                <ChevronRight size={19} />
              </i>
            </button>
          );
        })
      ) : (
        <p>Aucun appareil à afficher.</p>
      )}
    </section>
  );
}
export function Garage({
  devices: all,
  filter,
  change,
  open,
}: {
  devices: Device[];
  filter: string;
  change: (s: string) => void;
  open: (d: Device) => void;
}) {
  const archives = ["Archivé", "Vendu"].includes(filter);
  const devices = all.filter((d) => inArchives(d) === archives);
  const [source, setSource] = useState(""),
    [condition, setCondition] = useState("");
  const [query, search] = useState(""),
    [brand, setBrand] = useState(""),
    [type, setType] = useState(""),
    [sort, order] = useState("Date"),
    [dir, reverse] = useState(-1);
  const strip = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      void strip.current?.querySelector("[aria-pressed=true]")?.scrollIntoView({
        block: "nearest",
        inline: "center",
        behavior: "smooth",
      }),
    [filter],
  );
  const key = (d: Device) =>
    sort === "Statut"
      ? statuses.indexOf(d.status)
      : sort === "Coût engagé"
        ? finance(d).capital
        : sort === "Rentabilité"
          ? finance(d).roi
          : archives
            ? d.sold
            : d.acquired || d.created;
  const list = devices
    .filter(
      (d) =>
        matchesStatus(d, filter) &&
        (!source || source === (d.source || "Non renseignée")) &&
        (!condition || condition === (d.condition || "Non renseigné")) &&
        (!brand || brand === d.brand) &&
        (!type || type === d.type) &&
        normalize(
          [
            d.type,
            d.brand,
            d.ref,
            d.model,
            d.technical,
            d.serial,
            d.maker,
            d.sourceDetail,
            ...Object.values(d.identifiers ?? {}),
            d.id,
          ].join(" "),
        ).includes(normalize(query)),
    )
    .sort((a, b) => {
      const x = key(a),
        y = key(b);
      return x === y
        ? 0
        : x === null
          ? 1
          : y === null
            ? -1
            : x > y
              ? dir
              : -dir;
    });
  return (
    <>
      <div className="line archiveBar">
        <h2>
          {archives ? "Archives" : "Garage actif"} · {devices.length}
        </h2>
        <button
          className="link"
          onClick={() => {
            search("");
            setBrand("");
            setType("");
            setSource("");
            setCondition("");
            change(archives ? "" : "Archivé");
          }}
        >
          {archives ? (
            <>
              <ChevronLeft size={18} />
              Garage actif
            </>
          ) : (
            <>
              <Archive size={18} />
              Archives
            </>
          )}
        </button>
      </div>
      <label className="search">
        <Search />
        <input
          type="search"
          placeholder="Rechercher un appareil"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </label>
      <div
        className="filters"
        ref={strip}
        onWheel={(e) => {
          if (!e.deltaX) e.currentTarget.scrollLeft += e.deltaY;
        }}
      >
        {(archives
          ? ["Archivé", "Vendu"]
          : ["", "En cours", ...statuses.slice(0, 8)]
        ).map((s) => (
          <button key={s} aria-pressed={filter === s} onClick={() => change(s)}>
            {s === "Archivé"
              ? "Toutes"
              : s === statuses[3]
                ? s
                : labelStatus(s) || "Tous"}{" "}
            · {devices.filter((d) => matchesStatus(d, s)).length}
          </button>
        ))}
      </div>
      <div className="sort">
        {(["brand", "type"] as const).map((k, i) => (
          <select
            key={k}
            aria-label={i ? "Type" : "Marque"}
            value={i ? type : brand}
            onChange={(e) => (i ? setType : setBrand)(e.target.value)}
          >
            <option value="">{i ? "Types" : "Marques"}</option>
            {[...new Set(devices.map((d) => d[k]).filter(Boolean))]
              .sort()
              .map((v) => (
                <option key={v}>{v}</option>
              ))}
          </select>
        ))}
        <select
          aria-label="Tri"
          value={sort}
          onChange={(e) => order(e.target.value)}
        >
          {["Date", "Statut", "Coût engagé", "Rentabilité"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <button aria-label="Inverser le tri" onClick={() => reverse(-dir)}>
          <ArrowDownUp size={18} />
          {dir === 1 ? "↑" : "↓"}
        </button>
      </div>
      <details className="moreFilters">
        <summary>
          Provenance et état {source || condition ? "· Filtré" : ""}
        </summary>
        {(["source", "condition"] as const).map((k, i) => (
          <label key={k}>
            {i ? "État général" : "Provenance"}
            <select
              aria-label={i ? "État général" : "Provenance"}
              value={i ? condition : source}
              onChange={(e) => (i ? setCondition : setSource)(e.target.value)}
            >
              <option value="">Tous</option>
              {[
                ...new Set([
                  ...(i ? conditions : sources),
                  i ? "Non renseigné" : "Non renseignée",
                  ...devices.map((d) => d[k]).filter(Boolean),
                ]),
              ].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        ))}
      </details>
      <Rows list={list} open={open} />
    </>
  );
}
