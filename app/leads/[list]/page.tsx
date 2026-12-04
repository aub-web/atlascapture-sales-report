import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Note, PageHead, Pill, Stat, Stats, TableBox, Wrap } from "@/components/ui";
import {
  LEAD_LIST_META,
  LIST_BY_SLUG,
  getLeads,
  getPending,
  getStatusTiers,
} from "@/lib/data";

export function generateStaticParams() {
  return [
    ...Object.values(LEAD_LIST_META).map((m) => ({ list: m.slug })),
    { list: "pending" },
    { list: "status" },
  ];
}

const TH =
  "border-b border-[var(--line)] bg-[var(--bg)] px-3 py-2.5 text-left font-[family-name:var(--font-display)] text-[11px] font-semibold tracking-wide whitespace-nowrap text-[var(--muted)] uppercase";
const TD = "border-b border-[var(--line)] px-3 py-2.5 align-top";

async function LeadTable({ slug }: { slug: string }) {
  const list = LIST_BY_SLUG[slug];
  const rows = await getLeads(list);
  const cities = new Set(rows.map((r) => r.city));
  const types = new Set(rows.map((r) => r.businessType));

  return (
    <>
      <Stats>
        <Stat value={String(rows.length)} label="leads" />
        <Stat value={String(rows.filter((r) => r.prio === "P0").length)} label="P0, open and wanted" />
        <Stat value={String(rows.filter((r) => r.prio === "P1").length)} label="P1, pacing well" />
        <Stat value={String(cities.size)} label="cities" />
        <Stat value={String(types.size)} label="business types" />
      </Stats>

      <TableBox>
        <table className="w-full min-w-[920px] border-collapse text-[13px]">
          <thead>
            <tr>
              <th className={TH}>Business, address, city</th>
              <th className={TH}>Industry</th>
              <th className={TH}>Prio</th>
              <th className={TH}>Size</th>
              <th className={TH}>Why that size</th>
              <th className={TH}>Map</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-[var(--accent-soft)]">
                <td className={TD}>
                  <div className="font-semibold">{r.name}</div>
                  {r.address ? (
                    <div className="text-[12.5px] text-[var(--muted)]">{r.address}</div>
                  ) : null}
                  <div className="text-[12.5px] text-[var(--muted)]">
                    {r.city}
                    {r.area ? ` · ${r.area}` : ""}
                  </div>
                </td>
                <td className={TD}>
                  <div>{r.industry}</div>
                  <div className="text-[12.5px] text-[var(--muted)]">{r.businessType}</div>
                </td>
                <td className={TD}>
                  <Pill tone={r.prio === "P0" ? "accent" : "soft"}>{r.prio}</Pill>
                </td>
                <td className={TD}>{r.size}</td>
                <td className={`${TD} text-[12.5px] text-[var(--muted)]`}>{r.basis ?? "—"}</td>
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
            ))}
          </tbody>
        </table>
      </TableBox>

      <Note>
        Size is an estimate from the public footprint, not verified headcount. Not checked against
        the CRM, so some may already be leads. Chains, franchises and government-run sites are left
        out, following the CRM lead rules.
      </Note>
    </>
  );
}

async function PendingTable() {
  const rows = await getPending();
  const weeks = new Set(rows.map((r) => r.week));

  return (
    <>
      <Stats>
        <Stat value={String(rows.length)} label="pending" />
        <Stat value={String(weeks.size)} label="weeks" />
        <Stat value={String(new Set(rows.map((r) => r.sdr)).size)} label="SDRs" />
      </Stats>
      <TableBox>
        <table className="w-full min-w-[980px] border-collapse text-[13px]">
          <thead>
            <tr>
              {["Week", "SDR", "Business", "Industry", "Location", "Target", "Granted", "Status"].map((h) => (
                <th key={h} className={TH}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="hover:bg-[var(--accent-soft)]">
                <td className={`${TD} whitespace-nowrap`}>{r.week}</td>
                <td className={TD}>{r.sdr}</td>
                <td className={`${TD} font-semibold`}>{r.name}</td>
                <td className={TD}>{r.industry}</td>
                <td className={`${TD} text-[12.5px] text-[var(--muted)]`}>{r.location ?? "—"}</td>
                <td className={`${TD} tabular text-right`}>{r.target ?? "—"}</td>
                <td className={`${TD} tabular text-right`}>{r.granted ?? "—"}</td>
                <td className={TD}>{r.workStatus ?? r.status ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableBox>
    </>
  );
}

async function StatusTiers() {
  const tiers = await getStatusTiers();
  return (
    <div className="flex flex-col gap-5">
      {tiers.map((t) => {
        const groups = (t.groups ?? []) as [string, string[]][];
        return (
          <section
            key={t.id}
            className="flex flex-col gap-2.5 rounded-[10px] border border-[var(--line)] bg-[var(--surface)] px-4.5 py-4"
          >
            <h2 className="m-0 flex flex-wrap items-center gap-2 font-[family-name:var(--font-display)] text-base">
              <Pill tone={t.key === "P0" ? "accent" : "soft"}>{t.key}</Pill>
              {t.name}
              {t.sub ? (
                <span className="text-[13px] font-normal text-[var(--muted)]">{t.sub}</span>
              ) : null}
            </h2>
            <p className="m-0 max-w-[86ch] text-[var(--muted)]">{t.desc}</p>
            <div className="flex flex-col gap-1.5">
              {groups.map(([industry, kinds]) => (
                <div key={industry} className="flex flex-wrap items-baseline gap-1.5">
                  <b className="text-[12.5px]">{industry}</b>
                  <span className="text-[12.5px] text-[var(--muted)]">{kinds.join(", ")}</span>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

async function Body({ params }: { params: PageProps<"/leads/[list]">["params"] }) {
  const { list } = await params;

  if (list === "pending") {
    return (
      <>
        <PageHead title="Pending for Onboarding" sub="Straight from the sheet, by week and SDR." />
        <PendingTable />
      </>
    );
  }

  if (list === "status") {
    return (
      <>
        <PageHead
          title="Business Type Status"
          sub="Which business types are still wanted, as of the 26 Nov 2026 status page."
        />
        <StatusTiers />
      </>
    );
  }

  const key = LIST_BY_SLUG[list];
  if (!key) notFound();

  return (
    <>
      <PageHead
        title={LEAD_LIST_META[key].title}
        sub="P0 = open and wanted. P1 = pacing well. Closing soon (P2) types are left out. Pulled from Google Maps listings on 2 and 3 Dec 2026."
      />
      <LeadTable slug={list} />
    </>
  );
}

/** `params` is read inside the boundary, not here, so the shell is prerendered
 *  and navigation between lists stays instant. */
export default function LeadsPage({ params }: PageProps<"/leads/[list]">) {
  return (
    <Wrap>
      <Suspense fallback={<Note>Loading leads…</Note>}>
        <Body params={params} />
      </Suspense>
    </Wrap>
  );
}
