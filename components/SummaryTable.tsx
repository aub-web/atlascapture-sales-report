"use client";

import { useMemo, useState, useTransition } from "react";
import { resetTypeRecorders, setTypeRecorders } from "@/app/actions";
import { Pill, Stat, Stats, TableBox, Tone } from "@/components/ui";
import type { LeadRow } from "@/lib/data";
import {
  allocate,
  deviceCaption,
  hoursText,
  hoursTone,
  shiftLabel,
  shiftTone,
  summaryType,
  typeKey,
} from "@/lib/report";

type Row = LeadRow & { location: string };

const TH =
  "border-b border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-left font-[family-name:var(--font-display)] text-[11px] font-semibold tracking-wide text-[var(--muted)] uppercase";
const TD = "border-b border-[var(--line)] px-3 py-2.5 align-top";
const BTN =
  "rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 py-2 font-medium text-[var(--ink)] hover:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]";

export default function SummaryTable({
  rows,
  overrides,
  locations,
  notes,
}: {
  rows: Row[];
  overrides: Record<string, number>;
  locations: string[];
  notes: string[];
}) {
  const [edits, setEdits] = useState<Record<string, number | null>>({});
  const [, startTransition] = useTransition();

  /** Group leads by business type within each prio, exactly as the report does. */
  const groups = useMemo(() => {
    const out: Record<"P0" | "P1", {
      key: string; prio: "P0" | "P1"; type: string; count: number;
      fromLeads: number; devicesFromLeads: number;
      hoursLow: number | null; hoursHigh: number | null;
      shiftRating: string; shiftNote: string; tasks: string;
      byLocation: Record<string, number>;
    }[]> = { P0: [], P1: [] };

    for (const prio of ["P0", "P1"] as const) {
      const map = new Map<string, (typeof out)["P0"][number]>();
      for (const r of rows.filter((x) => x.prio === prio)) {
        const type = summaryType(r.businessType);
        let g = map.get(type);
        if (!g) {
          g = {
            key: typeKey(prio, type), prio, type, count: 0,
            fromLeads: 0, devicesFromLeads: 0,
            hoursLow: r.hoursLow, hoursHigh: r.hoursHigh,
            shiftRating: r.shiftRating, shiftNote: r.shiftNote, tasks: r.tasks,
            byLocation: {},
          };
          map.set(type, g);
        }
        const recorders = r.recorders ?? r.estimate;
        g.count++;
        g.fromLeads += recorders;
        g.devicesFromLeads += allocate(recorders, r.hoursLow, r.shiftRating).devices;
        g.byLocation[r.location] = (g.byLocation[r.location] ?? 0) + 1;
      }
      // Most estimated hours first, then most leads, then name.
      out[prio] = [...map.values()].sort(
        (a, b) =>
          (b.hoursLow ?? 0) + (b.hoursHigh ?? 0) - ((a.hoursLow ?? 0) + (a.hoursHigh ?? 0)) ||
          b.count - a.count ||
          a.type.localeCompare(b.type),
      );
    }
    return out;
  }, [rows]);

  const valueOf = (key: string, fromLeads: number) =>
    key in edits ? (edits[key] ?? fromLeads) : (overrides[key] ?? fromLeads);
  const typed = (key: string) => (key in edits ? edits[key] !== null : key in overrides);

  const onInput = (g: { key: string; prio: "P0" | "P1"; type: string }, raw: string) => {
    const next = raw === "" ? null : Number(raw);
    setEdits((e) => ({ ...e, [g.key]: next }));
    startTransition(() => void setTypeRecorders(g.key, g.prio, g.type, next));
  };

  const onReset = () => {
    setEdits({});
    startTransition(() => void resetTypeRecorders());
  };

  const section = (prio: "P0" | "P1", title: string) => {
    const list = groups[prio];
    const leadCount = rows.filter((r) => r.prio === prio).length;
    let totalRecorders = 0;
    let totalDevices = 0;

    const body = list.map((g) => {
      const recorders = valueOf(g.key, g.fromLeads);
      // Until someone types, devices are the sum of the per-business
      // allocations. Once typed, they are worked out on that number directly.
      const a = typed(g.key)
        ? allocate(recorders, g.hoursLow, g.shiftRating)
        : {
            devices: g.devicesFromLeads,
            totalHours: (g.hoursLow ?? 0) * g.fromLeads,
            hoursPerDevice: g.devicesFromLeads
              ? ((g.hoursLow ?? 0) * g.fromLeads) / g.devicesFromLeads
              : 0,
            halvedForShifts: g.shiftRating === "Likely",
          };
      totalRecorders += recorders;
      totalDevices += a.devices;

      return (
        <tr key={g.key} className="hover:bg-[var(--accent-soft)]">
          <td className={`${TD} font-semibold`}>{g.type}</td>
          <td className={`${TD} tabular text-right`}>{g.count}</td>
          <td className={`${TD} text-[12.5px] text-[var(--muted)]`}>
            {locations.filter((l) => g.byLocation[l]).map((l) => `${l} ${g.byLocation[l]}`).join(", ")}
          </td>
          <td className={`${TD} min-w-[220px] max-w-[300px]`}>{g.tasks}</td>
          <td className={TD}>
            <Tone tone={hoursTone(g)}>{hoursText(g)}</Tone>
          </td>
          <td className={`${TD} min-w-[200px] max-w-[260px]`}>
            <Tone tone={shiftTone(g.shiftRating)}>{shiftLabel(g.shiftRating)}</Tone>
            <div className="mt-1 text-[12.5px] text-[var(--muted)]">{g.shiftNote}</div>
          </td>
          <td className={TD}>
            <input
              type="number"
              min={0}
              max={9999}
              step={1}
              inputMode="numeric"
              aria-label={`Recorders for ${g.type}`}
              className={`tabular w-[84px] rounded-md border px-2 py-1.5 font-semibold ${
                typed(g.key)
                  ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                  : "border-[var(--line)] bg-[var(--surface)]"
              }`}
              value={g.key in edits ? (edits[g.key] ?? "") : (overrides[g.key] ?? g.fromLeads)}
              onChange={(e) => onInput(g, e.target.value)}
            />
            <div className="text-[12.5px] text-[var(--muted)]">from leads: {g.fromLeads}</div>
          </td>
          <td className={TD}>
            <Pill tone={a.devices ? "accent" : "zero"}>{a.devices}</Pill>
            <div className="text-[12.5px] text-[var(--muted)]">{deviceCaption(a, recorders)}</div>
          </td>
        </tr>
      );
    });

    return (
      <section key={prio} className="flex flex-col gap-2">
        <h2 className="m-0 font-[family-name:var(--font-display)] text-base">
          {title} · {leadCount} leads, {list.length} business types
        </h2>
        <TableBox>
          <table className="w-full min-w-[1180px] border-collapse text-[13px]">
            <thead>
              <tr>
                <th className={TH}>Business type</th>
                <th className={`${TH} text-right`}>Leads</th>
                <th className={TH}>Where</th>
                <th className={TH}>Tasks to capture</th>
                <th className={TH}>Est. hrs / person / day</th>
                <th className={TH}>Multiple shifts?</th>
                <th className={TH}>Recorders (editable)</th>
                <th className={TH}>Devices to allocate</th>
              </tr>
            </thead>
            <tbody>{body}</tbody>
            <tfoot>
              <tr className="bg-[var(--bg)] font-semibold">
                <td className="px-3 py-2.5">Total</td>
                <td className="tabular px-3 py-2.5 text-right">
                  {list.reduce((a, g) => a + g.count, 0)}
                </td>
                <td colSpan={4} />
                <td className="tabular px-3 py-2.5">{totalRecorders}</td>
                <td className="tabular px-3 py-2.5">{totalDevices}</td>
              </tr>
            </tfoot>
          </table>
        </TableBox>
      </section>
    );
  };

  const locationRows = locations.map((name) => {
    const here = rows.filter((r) => r.location === name);
    const recorders = here.reduce((a, r) => a + (r.recorders ?? r.estimate), 0);
    const devices = here.reduce(
      (a, r) => a + allocate(r.recorders ?? r.estimate, r.hoursLow, r.shiftRating).devices,
      0,
    );
    return (
      <tr key={name} className="hover:bg-[var(--accent-soft)]">
        <td className={`${TD} font-semibold`}>{name}</td>
        <td className={`${TD} tabular text-right`}>{here.filter((r) => r.prio === "P0").length}</td>
        <td className={`${TD} tabular text-right`}>{here.filter((r) => r.prio === "P1").length}</td>
        <td className={`${TD} tabular text-right`}>{recorders}</td>
        <td className={`${TD} tabular text-right`}>{devices}</td>
      </tr>
    );
  });

  return (
    <>
      <Stats>
        <Stat value={String(rows.length)} label="leads" />
        <Stat value={String(rows.filter((r) => r.prio === "P0").length)} label="P0, open and wanted" />
        <Stat value={String(rows.filter((r) => r.prio === "P1").length)} label="P1, pacing well" />
      </Stats>

      <div className="flex flex-wrap items-center gap-2.5">
        <p className="m-0 flex-[1_1_320px] text-[var(--muted)]">
          Calculator: type the number of recorders for a business type and Devices to Allocate
          recalculates straight away.
        </p>
        <button type="button" className={BTN} onClick={onReset}>
          Reset calculator
        </button>
      </div>

      {section("P0", "P0: Open and wanted")}
      {section("P1", "P1: Pacing well")}

      <section className="flex flex-col gap-2">
        <h2 className="m-0 font-[family-name:var(--font-display)] text-base">
          By location, from the location tabs
        </h2>
        <TableBox>
          <table className="w-full min-w-[520px] border-collapse text-[13px]">
            <thead>
              <tr>
                <th className={TH}>Location</th>
                <th className={`${TH} text-right`}>P0 leads</th>
                <th className={`${TH} text-right`}>P1 leads</th>
                <th className={`${TH} text-right`}>Recorders</th>
                <th className={`${TH} text-right`}>Devices to allocate</th>
              </tr>
            </thead>
            <tbody>{locationRows}</tbody>
          </table>
        </TableBox>
      </section>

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
