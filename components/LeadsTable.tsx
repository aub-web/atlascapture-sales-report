"use client";

import { useMemo, useState, useTransition } from "react";
import { resetLeadRecorders, setLeadRecorders } from "@/app/actions";
import { Pill, Stat, Stats, TableBox, Tone } from "@/components/ui";
import type { LeadRow } from "@/lib/data";
import {
  MIN_HRS,
  SIZE_ORDER,
  allocate,
  deviceCaption,
  hoursText,
  hoursTone,
  shiftLabel,
  shiftTone,
  sizeTone,
} from "@/lib/report";

type SortKey = "n" | "i" | "p" | "s" | "h" | "sh" | "rc" | "dv" | null;

const TH =
  "border-b border-[var(--line)] bg-[var(--bg)] px-3 py-2.5 text-left font-[family-name:var(--font-display)] text-[11px] font-semibold tracking-wide whitespace-nowrap text-[var(--muted)] uppercase sticky top-0 z-10";
const TD = "border-b border-[var(--line)] px-3 py-2.5 align-top";
const FIELD =
  "w-full rounded-md border border-[var(--line)] bg-[var(--surface)] px-2.5 py-2 text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]";
const BTN =
  "rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 py-2 font-medium text-[var(--ink)] hover:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]";

function uniq(rows: LeadRow[], pick: (r: LeadRow) => string) {
  return [...new Set(rows.map(pick))].sort((a, b) => a.localeCompare(b));
}

export default function LeadsTable({
  rows,
  list,
  showPrioFilter,
  notes,
}: {
  rows: LeadRow[];
  list: "MM" | "CDO" | "ISABELA" | "CEBU";
  showPrioFilter: boolean;
  notes: string[];
}) {
  const [q, setQ] = useState("");
  const [prio, setPrio] = useState("");
  const [city, setCity] = useState("");
  const [industry, setIndustry] = useState("");
  const [size, setSize] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>(null);
  const [sortDir, setSortDir] = useState(1);
  const [edits, setEdits] = useState<Record<string, number | null>>({});
  const [copied, setCopied] = useState("Copy as CSV");
  const [resetArmed, setResetArmed] = useState(false);
  const [, startTransition] = useTransition();

  /** Shown value: an unsaved keystroke, then the saved override, then the estimate. */
  const recordersOf = (r: LeadRow) =>
    r.id in edits ? (edits[r.id] ?? r.estimate) : (r.recorders ?? r.estimate);
  const isEdited = (r: LeadRow) => (r.id in edits ? edits[r.id] !== null : r.recorders !== null);

  const allocationOf = (r: LeadRow) => allocate(recordersOf(r), r.hoursLow, r.shiftRating);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const out = rows.filter(
      (r) =>
        (!prio || r.prio === prio) &&
        (!city || r.city === city) &&
        (!industry || r.industry === industry) &&
        (!size || r.size === size) &&
        (!needle ||
          [r.name, r.address, r.city, r.industry, r.businessType, r.area, r.tasks]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(needle)),
    );

    // P0 stays above P1; a column sort applies inside each group.
    const rank = (r: LeadRow) => (showPrioFilter ? (r.prio === "P0" ? 0 : 1) : 0);
    return out.slice().sort((x, y) => {
      if (sortKey === "p") return (rank(x) - rank(y)) * sortDir;
      const g = rank(x) - rank(y);
      if (g || !sortKey) return g;
      if (sortKey === "h")
        return (
          ((y.hoursLow ?? 0) + (y.hoursHigh ?? 0) - ((x.hoursLow ?? 0) + (x.hoursHigh ?? 0))) *
          sortDir
        );
      if (sortKey === "sh") {
        const o = ["Likely", "Possible", "Single shift"];
        return (o.indexOf(x.shiftRating) - o.indexOf(y.shiftRating)) * sortDir;
      }
      if (sortKey === "rc") return (recordersOf(y) - recordersOf(x)) * sortDir;
      if (sortKey === "dv") return (allocationOf(y).devices - allocationOf(x).devices) * sortDir;
      if (sortKey === "s")
        return (
          (SIZE_ORDER.indexOf(x.size as never) - SIZE_ORDER.indexOf(y.size as never)) * sortDir
        );
      if (sortKey === "i") return x.industry.localeCompare(y.industry) * sortDir;
      return x.name.localeCompare(y.name) * sortDir;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, q, prio, city, industry, size, sortKey, sortDir, edits, showPrioFilter]);

  const sortBy = (k: Exclude<SortKey, null>) => {
    if (sortKey === k) setSortDir(-sortDir);
    else {
      setSortKey(k);
      setSortDir(1);
    }
  };

  const onRecorders = (r: LeadRow, raw: string) => {
    const next = raw === "" ? null : Number(raw);
    setEdits((e) => ({ ...e, [r.id]: next }));
    startTransition(() => void setLeadRecorders(r.id, next));
  };

  const clearFilters = () => {
    setQ("");
    setPrio("");
    setCity("");
    setIndustry("");
    setSize("");
    setSortKey(null);
    setSortDir(1);
  };

  const copyCsv = async () => {
    const head = [
      "Business", "Address", "City", "Area", "Industry", "Business Type", "Prio", "Size",
      "Why that size", "Tasks to Capture", "Est. Hrs Low", "Est. Hrs High", "Multiple Shifts?",
      "Recorders", "Devices to Allocate", "Map",
    ];
    const cell = (v: string | number | null) => {
      const s = v === null ? "" : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const body = filtered.map((r) =>
      [
        r.name, r.address, r.city, r.area, r.industry, r.businessType, r.prio, r.size,
        r.basis, r.tasks, r.hoursLow, r.hoursHigh, r.shiftRating,
        recordersOf(r), allocationOf(r).devices, r.mapUrl,
      ].map(cell).join(","),
    );
    const csv = [head.join(","), ...body].join("\n");
    try {
      await navigator.clipboard.writeText(csv);
      setCopied("Copied");
    } catch {
      setCopied("Copy not allowed here");
    }
    setTimeout(() => setCopied("Copy as CSV"), 1800);
  };

  const onReset = () => {
    if (!resetArmed) {
      setResetArmed(true);
      setTimeout(() => setResetArmed(false), 4000);
      return;
    }
    setResetArmed(false);
    setEdits({});
    startTransition(() => void resetLeadRecorders(list));
  };

  const cities = useMemo(() => uniq(rows, (r) => r.city), [rows]);
  const industries = useMemo(() => uniq(rows, (r) => r.industry), [rows]);
  const sizes = useMemo(
    () => SIZE_ORDER.filter((s) => rows.some((r) => r.size === s)),
    [rows],
  );

  return (
    <>
      <Stats>
        <Stat value={String(rows.length)} label="leads" />
        {showPrioFilter ? (
          <>
            <Stat value={String(rows.filter((r) => r.prio === "P0").length)} label="P0, open and wanted" />
            <Stat value={String(rows.filter((r) => r.prio === "P1").length)} label="P1, pacing well" />
          </>
        ) : (
          <Stat value={String(rows.length)} label="P0 leads" />
        )}
        <Stat value={String(cities.length)} label="cities" />
        <Stat value={String(industries.length)} label="industries" />
        <Stat
          value={String(filtered.reduce((a, r) => a + allocationOf(r).devices, 0))}
          label="devices, as filtered"
        />
      </Stats>

      <div className="flex flex-wrap items-end gap-2.5">
        <label className="flex min-w-0 flex-[2_1_240px] flex-col gap-1">
          <span className="text-xs font-medium text-[var(--muted)]">Search name, address or type</span>
          <input
            className={FIELD}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="e.g. nail salon"
          />
        </label>

        {showPrioFilter ? (
          <label className="flex min-w-0 flex-[1_1_160px] flex-col gap-1">
            <span className="text-xs font-medium text-[var(--muted)]">Prio</span>
            <select className={FIELD} value={prio} onChange={(e) => setPrio(e.target.value)}>
              <option value="">All prio ratings</option>
              <option value="P0">P0</option>
              <option value="P1">P1</option>
            </select>
          </label>
        ) : null}

        {([
          ["City", city, setCity, cities, "All cities"],
          ["Industry", industry, setIndustry, industries, "All industries"],
          ["Size", size, setSize, [...sizes], "All sizes"],
        ] as const).map(([label, value, set, options, all]) => (
          <label key={label} className="flex min-w-0 flex-[1_1_160px] flex-col gap-1">
            <span className="text-xs font-medium text-[var(--muted)]">{label}</span>
            <select className={FIELD} value={value} onChange={(e) => set(e.target.value)}>
              <option value="">{all}</option>
              {options.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </label>
        ))}

        <button type="button" className={BTN} onClick={clearFilters}>
          Clear filters
        </button>
        <button type="button" className={BTN} onClick={onReset}>
          {resetArmed ? "Click again: resets for everyone" : "Reset recorders"}
        </button>
        <button type="button" className={BTN} onClick={copyCsv}>
          {copied}
        </button>
      </div>

      <div className="text-[13px] text-[var(--muted)]">
        Showing {filtered.length} of {rows.length} leads
      </div>
      <div className="text-[13px] text-[var(--muted)]" role="status">
        Recorder changes are saved for everyone who can open this page.
      </div>

      <TableBox>
        <table className="w-full min-w-[1500px] border-collapse text-[13px]">
          <thead>
            <tr>
              <th className={TH}>
                <SortButton active={sortKey === "n"} onClick={() => sortBy("n")}>
                  Business, address, city
                </SortButton>
              </th>
              <th className={TH}>
                <SortButton active={sortKey === "i"} onClick={() => sortBy("i")}>
                  Industry
                </SortButton>
              </th>
              <th className={TH}>
                <SortButton active={sortKey === "p"} onClick={() => sortBy("p")}>
                  Prio
                </SortButton>
              </th>
              <th className={TH}>
                <SortButton active={sortKey === "s"} onClick={() => sortBy("s")}>
                  Size
                </SortButton>
              </th>
              <th className={TH}>Tasks to capture</th>
              <th className={TH}>
                <SortButton active={sortKey === "h"} onClick={() => sortBy("h")}>
                  Est. hrs and shifts
                </SortButton>
              </th>
              <th className={TH}>
                <SortButton active={sortKey === "rc"} onClick={() => sortBy("rc")}>
                  Recorders
                </SortButton>
              </th>
              <th className={TH}>
                <SortButton active={sortKey === "dv"} onClick={() => sortBy("dv")}>
                  Devices to allocate
                </SortButton>
              </th>
              <th className={TH}>Map</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => {
              const a = allocationOf(r);
              return (
                <tr key={r.id} className="hover:bg-[var(--accent-soft)]">
                  <td className={`${TD} min-w-[200px]`}>
                    <div className="font-semibold">{r.name}</div>
                    {r.address ? (
                      <div className="text-[12.5px] text-[var(--muted)]">{r.address}</div>
                    ) : null}
                    <div className="text-[12.5px] font-semibold text-[var(--muted)]">
                      {r.city}
                      {r.area ? ` · ${r.area}` : ""}
                    </div>
                  </td>
                  <td className={TD}>
                    {r.industry}
                    <div className="text-[12.5px] text-[var(--muted)]">{r.businessType}</div>
                  </td>
                  <td className={TD}>
                    <Pill tone={r.prio === "P0" ? "accent" : "soft"}>{r.prio}</Pill>
                  </td>
                  <td className={TD}>
                    <Tone tone={sizeTone(r.size)}>{r.size}</Tone>
                    {r.basis ? (
                      <div className="text-[12.5px] text-[var(--muted)]">{r.basis}</div>
                    ) : null}
                  </td>
                  <td className={`${TD} min-w-[220px] max-w-[300px]`}>{r.tasks}</td>
                  <td className={`${TD} min-w-[200px] max-w-[260px]`}>
                    <div className="flex flex-wrap gap-1.5">
                      <Tone tone={hoursTone(r)}>{hoursText(r)}</Tone>
                      <Tone tone={shiftTone(r.shiftRating)}>{shiftLabel(r.shiftRating)}</Tone>
                    </div>
                    <div className="mt-1 text-[12.5px] text-[var(--muted)]">{r.shiftNote}</div>
                  </td>
                  <td className={TD}>
                    <input
                      type="number"
                      min={0}
                      max={999}
                      step={1}
                      inputMode="numeric"
                      aria-label={`Recorders for ${r.name}`}
                      className={`tabular w-[76px] rounded-md border px-2 py-1.5 font-semibold ${
                        isEdited(r)
                          ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                          : "border-[var(--line)] bg-[var(--surface)]"
                      }`}
                      value={r.id in edits ? (edits[r.id] ?? "") : (r.recorders ?? r.estimate)}
                      onChange={(e) => onRecorders(r, e.target.value)}
                    />
                    <div className="text-[12.5px] text-[var(--muted)]">est. {r.estimate}</div>
                  </td>
                  <td className={TD}>
                    <Pill tone={a.devices ? "accent" : "zero"}>{a.devices}</Pill>
                    <div className="text-[12.5px] text-[var(--muted)]">
                      {deviceCaption(a, recordersOf(r))}
                    </div>
                  </td>
                  <td className={TD}>
                    {r.mapUrl ? (
                      <a
                        className="font-semibold whitespace-nowrap text-[var(--accent)] hover:underline"
                        href={r.mapUrl}
                      >
                        Maps ↗
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 ? (
          <div className="p-7 text-center text-[var(--muted)]">No leads match these filters.</div>
        ) : null}
      </TableBox>

      <section className="rounded-[10px] border border-[var(--line)] bg-[var(--surface)] px-4.5 py-3.5">
        <h2 className="m-0 mb-1.5 font-[family-name:var(--font-display)] text-sm">
          Before working these
        </h2>
        <ul className="m-0 max-w-[90ch] list-disc pl-4.5 text-[var(--muted)]">
          {notes.map((n) => (
            <li key={n} className="my-0.5">
              {n}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function SortButton({
  children,
  active,
  onClick,
}: {
  children: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`cursor-pointer font-inherit ${active ? "text-[var(--accent)]" : "text-inherit"} hover:text-[var(--accent)]`}
    >
      {children}
      {active ? " ↕" : ""}
    </button>
  );
}

export { MIN_HRS };
