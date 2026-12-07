import { notFound } from "next/navigation";
import { Suspense } from "react";
import BreakdownTable from "@/components/BreakdownTable";
import WeeklyChart from "@/components/WeeklyChart";
import { Note, PageHead, Pill, Stat, Stats, TableBox, Wrap } from "@/components/ui";
import { getLatestSnapshot, getUtilizationTabs } from "@/lib/data";

export async function generateStaticParams() {
  const tabs = await getUtilizationTabs();
  return tabs.map((t) => ({ tab: t.slug }));
}

const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

async function Body({ params }: { params: PageProps<"/utilization/[tab]">["params"] }) {
  const [{ tab }, tabs, snapshot] = await Promise.all([
    params,
    getUtilizationTabs(),
    getLatestSnapshot(),
  ]);
  const meta = tabs.find((t) => t.slug === tab);
  if (!meta) notFound();

  if (!snapshot) {
    return (
      <Note>
        No reading of the source dashboard has been recorded yet. Seed one and this page fills in.
      </Note>
    );
  }

  const metrics = snapshot.metrics.filter((m) => m.tab === tab);
  const showChart = tab === "ph-performance";
  const weekTable =
    tab === "direct" ? "DIRECT" : tab === "external" ? "EXTERNAL" : null;
  const weeks = weekTable ? snapshot.weeks.filter((w) => w.channel === weekTable) : [];

  // The per-SDR table on Direct, the per-team table on External.
  const breakdownChannel = tab === "direct" ? "DIRECT" : tab === "external" ? "EXTERNAL" : null;
  const breakdown = breakdownChannel
    ? snapshot.rows.filter((r) => r.channel === breakdownChannel)
    : [];

  return (
    <>
      <PageHead title="Weekly utilization per business" sub={meta.title} />

      <div className="flex items-start gap-3 rounded-[10px] border border-[var(--line)] bg-[var(--surface)] px-4 py-3">
        <Pill tone="zero">Snapshot</Pill>
        <p className="m-0 max-w-[80ch] text-[var(--muted)]">
          Figures read from the live dashboard on{" "}
          <b className="text-[var(--ink)]">{DATE.format(snapshot.readAt)}</b>. The per-SDR and
          per-site detail stays there and keeps updating.{" "}
          {meta.sourceHash && snapshot.sourceUrl ? (
            <a
              className="font-semibold text-[var(--accent)] hover:underline"
              href={`${snapshot.sourceUrl}${meta.sourceHash}`}
            >
              Open this tab live ↗
            </a>
          ) : null}
        </p>
      </div>

      {metrics.length ? (
        <Stats>
          {metrics.map((m) => (
            <Stat key={m.id} value={m.value} label={m.label} />
          ))}
        </Stats>
      ) : null}

      {meta.standfirst ? (
        <p className="m-0 max-w-[80ch] text-[var(--muted)]">{meta.standfirst}</p>
      ) : null}

      {weeks.length ? (
        <TableBox>
          <table className="w-full min-w-[560px] border-collapse text-[13px]">
            <thead>
              <tr>
                {["Week", "Hrs / device / day", "Devices deployed", "Active devices", "Unique devices"].map(
                  (h, i) => (
                    <th
                      key={h}
                      className={`border-b border-[var(--line)] bg-[var(--bg)] px-3 py-2.5 font-[family-name:var(--font-display)] text-[11px] font-semibold tracking-wide whitespace-nowrap text-[var(--muted)] uppercase ${
                        i === 0 ? "text-left" : "text-right"
                      }`}
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {weeks.map((w) => (
                <tr key={w.id} className="hover:bg-[var(--accent-soft)]">
                  <td className="border-b border-[var(--line)] px-3 py-2.5">
                    {w.label}
                    {w.partial ? (
                      <span className="ml-1.5 text-[12.5px] text-[var(--muted)]">partial</span>
                    ) : null}
                  </td>
                  <td className="tabular border-b border-[var(--line)] px-3 py-2.5 text-right font-semibold">
                    {w.hoursPerDevicePerDay.toFixed(1)}
                  </td>
                  <td className="tabular border-b border-[var(--line)] px-3 py-2.5 text-right">
                    {w.devicesDeployed?.toFixed(1) ?? "—"}
                  </td>
                  <td className="tabular border-b border-[var(--line)] px-3 py-2.5 text-right">
                    {w.activeDevices?.toFixed(1) ?? "—"}
                  </td>
                  <td className="tabular border-b border-[var(--line)] px-3 py-2.5 text-right">
                    {w.uniqueDevices ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableBox>
      ) : null}

      {breakdown.length ? (
        <BreakdownTable
          rows={breakdown}
          weekLabels={snapshot.weeks
            .filter((w) => w.channel === breakdownChannel)
            .map((w) => ({ label: w.label, partial: w.partial }))}
          target={6}
          heading={breakdownChannel === "DIRECT" ? "By SDR" : "By partner team"}
          firstColumn={breakdownChannel === "DIRECT" ? "SDR" : "Partner team"}
        />
      ) : null}

      {showChart ? (
        <WeeklyChart
          direct={snapshot.weeks.filter((w) => w.channel === "DIRECT")}
          external={snapshot.weeks.filter((w) => w.channel === "EXTERNAL")}
          target={6}
        />
      ) : null}

      {snapshot.note ? <Note>{snapshot.note}</Note> : null}
    </>
  );
}

/** `params` is read inside the boundary, not here, so the shell is prerendered
 *  and navigation between tabs stays instant. */
export default function UtilizationTabPage({ params }: PageProps<"/utilization/[tab]">) {
  return (
    <Wrap>
      <Suspense
        fallback={
          <>
            <PageHead title="Weekly utilization per business" />
            <Note>Loading the latest reading…</Note>
          </>
        }
      >
        <Body params={params} />
      </Suspense>
    </Wrap>
  );
}
