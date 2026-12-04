import { notFound } from "next/navigation";
import { Suspense } from "react";
import LeadsTable from "@/components/LeadsTable";
import PendingTable from "@/components/PendingTable";
import SummaryTable from "@/components/SummaryTable";
import { Note, PageHead, Pill, Wrap } from "@/components/ui";
import {
  LEAD_LIST_META,
  LIST_BY_SLUG,
  getAllLeadRows,
  getLeadRows,
  getNotes,
  getPendingRows,
  getStatusTiers,
  getTypeOverrides,
} from "@/lib/data";

export function generateStaticParams() {
  return [
    ...Object.values(LEAD_LIST_META).map((m) => ({ list: m.slug })),
    { list: "pending" },
    { list: "status" },
    { list: "summary" },
  ];
}

/** Which note scope each tab reads. */
const NOTE_SCOPE: Record<string, string> = {
  "metro-manila": "mm",
  cdo: "cdo",
  isabela: "isa",
  cebu: "cebu",
  summary: "sum",
};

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
    const [rows, notes] = await Promise.all([getPendingRows(), getNotes("pend")]);
    return (
      <>
        <PageHead
          title="Pending for Onboarding"
          sub="Straight from the sheet, grouped by week. Recorders starts at the device target."
        />
        <PendingTable rows={rows} notes={notes} />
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

  if (list === "summary") {
    const [rows, overrides, notes] = await Promise.all([
      getAllLeadRows(),
      getTypeOverrides(),
      getNotes("sum"),
    ]);
    return (
      <>
        <PageHead
          title="Summary"
          sub="A calculator by business type, across all four location lists."
        />
        <SummaryTable
          rows={rows}
          overrides={overrides}
          locations={Object.values(LEAD_LIST_META).map((m) => m.title)}
          notes={notes}
        />
      </>
    );
  }

  const key = LIST_BY_SLUG[list];
  if (!key) notFound();

  const [rows, notes] = await Promise.all([getLeadRows(key), getNotes(NOTE_SCOPE[list] ?? "common")]);

  return (
    <>
      <PageHead
        title={LEAD_LIST_META[key].title}
        sub="P0 = open and wanted. P1 = pacing well. Closing soon (P2) types are left out. Industry tiers follow the 26 Nov 2026 business type status page. Pulled from Google Maps listings on 2 and 3 Dec 2026."
      />
      <LeadsTable rows={rows} list={key} showPrioFilter={key === "MM"} notes={notes} />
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
