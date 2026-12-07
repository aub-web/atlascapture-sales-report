import { TableBox } from "@/components/ui";

type Week = {
  id: string;
  ordinal: number;
  rate: number | null;
  devicesDeployed: number | null;
  activeDevices: number | null;
  uniqueDevices: number | null;
  sdFull: number | null;
  sdEmpty: number | null;
};

export type BreakdownRow = {
  id: string;
  name: string;
  isTotal: boolean;
  activeDevices: number;
  inactiveDevices: number;
  overallRate: number;
  overallActive: number | null;
  overallUnique: number | null;
  overallSdFull: number | null;
  overallSdEmpty: number | null;
  weeks: Week[];
};

const TH =
  "border-b border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-right font-[family-name:var(--font-display)] text-[11px] font-semibold tracking-wide whitespace-nowrap text-[var(--muted)] uppercase";

/** Green at or above the target, red at or below two hours — the dashboard's
 *  own thresholds, so the colours mean the same thing in both places. */
function rateTone(rate: number | null, target: number) {
  if (rate === null) return "text-[var(--muted)]";
  if (rate >= target) return "text-[var(--good)] font-semibold";
  if (rate <= 2) return "text-[var(--bad)] font-semibold";
  return "font-semibold";
}

const one = (n: number | null) => (n === null ? "—" : n.toFixed(1));

function Cell({
  rate,
  deployed,
  active,
  unique,
  sdFull,
  sdEmpty,
  target,
}: {
  rate: number | null;
  deployed: number | null;
  active: number | null;
  unique: number | null;
  sdFull: number | null;
  sdEmpty: number | null;
  target: number;
}) {
  // A dash means no devices on the sheet that week, which is not the same as
  // a zero, so the sub-lines are dropped rather than shown as zeroes.
  const blank = rate === null && deployed === null && active === null;
  return (
    <td className="tabular border-b border-[var(--line)] px-3 py-2.5 text-right align-top whitespace-nowrap">
      <div className={rateTone(rate, target)}>{blank ? "–" : one(rate)}</div>
      {deployed !== null || active !== null || unique !== null ? (
        <div className="text-[11.5px] text-[var(--muted)]">
          {deployed !== null ? `D ${one(deployed)}` : null}
          {active !== null ? ` · A ${one(active)}` : null}
          {unique !== null ? ` · U ${unique}` : null}
        </div>
      ) : null}
      {sdFull !== null || sdEmpty !== null ? (
        <div className="text-[11.5px] text-[var(--muted)]">
          SD full {one(sdFull)} · empty {one(sdEmpty)}
        </div>
      ) : null}
    </td>
  );
}

export default function BreakdownTable({
  rows,
  weekLabels,
  target,
  heading,
  firstColumn,
}: {
  rows: BreakdownRow[];
  weekLabels: { label: string; partial: boolean }[];
  target: number;
  heading: string;
  firstColumn: string;
}) {
  if (!rows.length) return null;

  return (
    <section className="flex flex-col gap-2">
      <h2 className="m-0 font-[family-name:var(--font-display)] text-base">{heading}</h2>
      <p className="m-0 max-w-[86ch] text-[12.5px] text-[var(--muted)]">
        D = devices deployed from the device sheet, A = active devices (average recording per day),
        U = unique devices (most recording on a single day). SD full and SD empty are the average
        full and empty SD cards per upload day, from the CRM uploading records. A dash means no
        devices on the sheet that week — not a zero.
      </p>

      <TableBox>
        <table className="w-full min-w-[1180px] border-collapse text-[13px]">
          <thead>
            <tr>
              <th className={`${TH} text-left`}>{firstColumn}</th>
              <th className={`${TH} text-left`}>Devices</th>
              {weekLabels.map((w) => (
                <th key={w.label} className={TH}>
                  {w.label}
                  {w.partial ? (
                    <div className="font-normal normal-case">partial</div>
                  ) : null}
                </th>
              ))}
              <th className={TH}>Overall</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr
                key={s.id}
                className={
                  s.isTotal
                    ? "border-b-2 border-[var(--ink)] bg-[var(--bg)]"
                    : "hover:bg-[var(--accent-soft)]"
                }
              >
                <td className="border-b border-[var(--line)] px-3 py-2.5 align-top font-semibold">
                  {s.name}
                </td>
                <td className="border-b border-[var(--line)] px-3 py-2.5 align-top text-[12.5px] whitespace-nowrap text-[var(--muted)]">
                  {s.activeDevices} active · {s.inactiveDevices} inactive
                </td>
                {s.weeks.map((w) => (
                  <Cell
                    key={w.id}
                    rate={w.rate}
                    deployed={w.devicesDeployed}
                    active={w.activeDevices}
                    unique={w.uniqueDevices}
                    sdFull={w.sdFull}
                    sdEmpty={w.sdEmpty}
                    target={target}
                  />
                ))}
                <Cell
                  rate={s.overallRate}
                  deployed={null}
                  active={s.overallActive}
                  unique={s.overallUnique}
                  sdFull={s.overallSdFull}
                  sdEmpty={s.overallSdEmpty}
                  target={target}
                />
              </tr>
            ))}
          </tbody>
        </table>
      </TableBox>
    </section>
  );
}
