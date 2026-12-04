"use client";

import { Fragment, useMemo, useState, useTransition } from "react";
import { resetPendingRecorders, setPendingRecorders } from "@/app/actions";
import { Pill, Stat, Stats, TableBox, Tone } from "@/components/ui";
import { allocate, deviceCaption, hoursText, hoursTone, shiftLabel, shiftTone } from "@/lib/report";

export type PendingRow = {
  key: string;
  week: string;
  sdr: string;
  industry: string;
  name: string;
  location: string | null;
  target: number | null;
  granted: number | null;
  workStatus: string | null;
  status: string | null;
  prio: string | null;
  profile: string | null;
  note: string | null;
  recorders: number | null;
  /** From the sheet's profile column. */
  businessType: string | null;
  hoursLow: number | null;
  hoursHigh: number | null;
  shiftRating: string;
  shiftNote: string;
};

const TH =
  "border-b border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-left font-[family-name:var(--font-display)] text-[11px] font-semibold tracking-wide text-[var(--muted)] uppercase";
const TD = "border-b border-[var(--line)] px-3 py-2.5 align-top";
const BTN =
  "rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 py-2 font-medium text-[var(--ink)] hover:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]";

export default function PendingTable({
  rows,
  notes,
}: {
  rows: PendingRow[];
  notes: string[];
}) {
  const [edits, setEdits] = useState<Record<string, number | null>>({});
  const [resetArmed, setResetArmed] = useState(false);
  const [, startTransition] = useTransition();

  /** Starts at the device target from the sheet, not at an estimate. */
  const fallback = (r: PendingRow) => r.target ?? 0;
  const recordersOf = (r: PendingRow) =>
    r.key in edits ? (edits[r.key] ?? fallback(r)) : (r.recorders ?? fallback(r));
  const edited = (r: PendingRow) =>
    r.key in edits ? edits[r.key] !== null : r.recorders !== null;
  const allocationOf = (r: PendingRow) =>
    allocate(recordersOf(r), r.hoursLow, r.shiftRating);

  const weeks = useMemo(() => {
    const map = new Map<string, PendingRow[]>();
    for (const r of rows) {
      const list = map.get(r.week) ?? [];
      list.push(r);
      map.set(r.week, list);
    }
    return [...map.entries()];
  }, [rows]);

  const onInput = (r: PendingRow, raw: string) => {
    const next = raw === "" ? null : Number(raw);
    setEdits((e) => ({ ...e, [r.key]: next }));
    startTransition(() => void setPendingRecorders(r.key, next));
  };

  const onReset = () => {
    if (!resetArmed) {
      setResetArmed(true);
      setTimeout(() => setResetArmed(false), 4000);
      return;
    }
    setResetArmed(false);
    setEdits({});
    startTransition(() => void resetPendingRecorders());
  };

  const totalRecorders = rows.reduce((a, r) => a + recordersOf(r), 0);
  const totalDevices = rows.reduce((a, r) => a + allocationOf(r).devices, 0);
  const totalGranted = rows.reduce((a, r) => a + (r.granted ?? 0), 0);

  return (
    <>
      <Stats>
        <Stat value={String(rows.length)} label="businesses" />
        <Stat value={String(weeks.length)} label="weeks" />
        <Stat value={String(new Set(rows.map((r) => r.sdr)).size)} label="SDRs" />
        <Stat value={String(totalRecorders)} label="recorders" />
        <Stat value={String(totalDevices)} label="devices to allocate" />
        <Stat value={String(totalGranted)} label="devices to grant in sheet" />
      </Stats>

      <div className="flex flex-wrap items-center gap-2.5">
        <p className="m-0 flex-[1_1_320px] text-[var(--muted)]">
          Recorders starts at the device target from the sheet. Type the real number and Devices to
          Allocate recalculates.
        </p>
        <button type="button" className={BTN} onClick={onReset}>
          {resetArmed ? "Click again: resets for everyone" : "Reset recorders"}
        </button>
      </div>

      <TableBox>
        <table className="w-full min-w-[1280px] border-collapse text-[13px]">
          <thead>
            <tr>
              <th className={TH}>Business, location</th>
              <th className={TH}>SDR</th>
              <th className={TH}>Industry</th>
              <th className={TH}>Est. hrs and shifts</th>
              <th className={`${TH} text-right`}>Target</th>
              <th className={`${TH} text-right`}>Granted</th>
              <th className={TH}>Recorders</th>
              <th className={TH}>Devices to allocate</th>
              <th className={TH}>Status</th>
            </tr>
          </thead>
          <tbody>
            {weeks.map(([week, list]) => {
              const rc = list.reduce((a, r) => a + recordersOf(r), 0);
              const dv = list.reduce((a, r) => a + allocationOf(r).devices, 0);
              const gr = list.reduce((a, r) => a + (r.granted ?? 0), 0);
              return (
                <Fragment key={week}>
                  <tr>
                    <td
                      colSpan={9}
                      className="sticky left-0 border-b border-[var(--line)] bg-[var(--accent-soft)] px-3 py-2 font-[family-name:var(--font-display)] font-semibold"
                    >
                      {week} · {list.length} businesses · {rc} recorders · {dv} devices to allocate ·{" "}
                      {gr} device to grant in sheet
                    </td>
                  </tr>
                  {list.map((r) => {
                    const a = allocationOf(r);
                    return (
                      <tr key={r.key} className="hover:bg-[var(--accent-soft)]">
                        <td className={`${TD} min-w-[200px] max-w-[260px]`}>
                          <div className="font-semibold">{r.name}</div>
                          {r.location ? (
                            <div className="text-[12.5px] text-[var(--muted)]">{r.location}</div>
                          ) : null}
                        </td>
                        <td className={TD}>{r.sdr}</td>
                        <td className={TD}>
                          {r.industry}
                          {r.businessType ? (
                            <div className="text-[12.5px] text-[var(--muted)]">{r.businessType}</div>
                          ) : null}
                        </td>
                        <td className={`${TD} min-w-[180px] max-w-[260px]`}>
                          {r.hoursLow ? (
                            <div className="flex flex-wrap gap-1.5">
                              <Tone tone={hoursTone(r)}>{hoursText(r)}</Tone>
                              <Tone tone={shiftTone(r.shiftRating)}>
                                {shiftLabel(r.shiftRating)}
                              </Tone>
                            </div>
                          ) : (
                            <span className="text-[var(--muted)]">—</span>
                          )}
                          {r.hoursLow ? (
                            <div className="mt-1 text-[12.5px] text-[var(--muted)]">
                              {r.shiftNote}
                            </div>
                          ) : null}
                        </td>
                        <td className={`${TD} tabular text-right`}>{r.target ?? "—"}</td>
                        <td className={`${TD} tabular text-right`}>{r.granted ?? "—"}</td>
                        <td className={TD}>
                          <input
                            type="number"
                            min={0}
                            max={999}
                            step={1}
                            inputMode="numeric"
                            aria-label={`Recorders for ${r.name}`}
                            className={`tabular w-[76px] rounded-md border px-2 py-1.5 font-semibold ${
                              edited(r)
                                ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                                : "border-[var(--line)] bg-[var(--surface)]"
                            }`}
                            value={
                              r.key in edits ? (edits[r.key] ?? "") : (r.recorders ?? fallback(r))
                            }
                            onChange={(e) => onInput(r, e.target.value)}
                          />
                          <div className="text-[12.5px] text-[var(--muted)]">
                            target {r.target ?? 0}
                          </div>
                        </td>
                        <td className={TD}>
                          <Pill tone={a.devices ? "accent" : "zero"}>{a.devices}</Pill>
                          <div className="text-[12.5px] text-[var(--muted)]">
                            {deviceCaption(a, recordersOf(r))}
                          </div>
                        </td>
                        <td className={`${TD} min-w-[140px]`}>
                          {r.workStatus ?? r.status ?? "—"}
                          {r.prio ? (
                            <div className="mt-1">
                              <Pill tone={r.prio === "P0" ? "accent" : "soft"}>{r.prio}</Pill>
                            </div>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </Fragment>
              );
            })}
          </tbody>
        </table>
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
