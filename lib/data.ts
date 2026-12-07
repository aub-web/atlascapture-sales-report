import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { baseType, recorderEstimate } from "@/lib/report";
import type { LeadList } from "@/lib/generated/prisma/enums";

/** Report data changes when someone edits a recorder count or a new snapshot
 *  is read in — rarely, and never on a timer. Cache it, and revalidate the tag
 *  on write (see app/actions.ts). */
export const LEADS_TAG = "leads";
export const UTILIZATION_TAG = "utilization";

export const LEAD_LISTS = ["MM", "CDO", "ISABELA", "CEBU"] as const;

export const LEAD_LIST_META: Record<
  LeadList,
  { slug: string; title: string; subtitle: string }
> = {
  MM: { slug: "metro-manila", title: "Metro Manila, Bulacan, Laguna", subtitle: "P0 and P1" },
  CDO: { slug: "cdo", title: "CDO", subtitle: "P0 only" },
  ISABELA: { slug: "isabela", title: "Isabela", subtitle: "P0 only" },
  CEBU: { slug: "cebu", title: "Cebu", subtitle: "P0 only" },
};

export const LIST_BY_SLUG: Record<string, LeadList> = Object.fromEntries(
  Object.entries(LEAD_LIST_META).map(([list, meta]) => [meta.slug, list as LeadList]),
);

export async function getLeadCounts() {
  "use cache";
  cacheLife("hours");
  cacheTag(LEADS_TAG);

  const rows = await prisma.lead.groupBy({ by: ["list"], _count: { _all: true } });
  const counts = Object.fromEntries(rows.map((r) => [r.list, r._count._all]));
  return LEAD_LISTS.map((list) => ({ list, count: counts[list] ?? 0 }));
}

export async function getProfiles() {
  "use cache";
  cacheLife("hours");
  cacheTag(LEADS_TAG);

  return prisma.businessTypeProfile.findMany();
}

export async function getNotes(scope: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(LEADS_TAG);

  const rows = await prisma.reportNote.findMany({
    where: { scope: { in: ["common", scope] } },
    orderBy: [{ scope: "desc" }, { rank: "asc" }],
  });
  // "common" sorts after the tab's own scope alphabetically, so put it first.
  return [
    ...rows.filter((r) => r.scope === "common"),
    ...rows.filter((r) => r.scope !== "common"),
  ].map((r) => r.text);
}

export type LeadRow = {
  id: string;
  name: string;
  address: string | null;
  city: string;
  area: string | null;
  industry: string;
  businessType: string;
  prio: "P0" | "P1";
  size: string;
  basis: string | null;
  mapUrl: string | null;
  tasks: string;
  hoursLow: number | null;
  hoursHigh: number | null;
  shiftRating: string;
  shiftNote: string;
  /** The starting estimate, before anyone edits it. */
  estimate: number;
  /** What someone typed, or null if nobody has. */
  recorders: number | null;
};

/** Leads joined to their business-type profile, with the recorder estimate
 *  worked out, so the table has everything it needs in one payload. */
export async function getLeadRows(list: LeadList): Promise<LeadRow[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(LEADS_TAG);

  const [leads, profiles] = await Promise.all([
    prisma.lead.findMany({
      where: { list },
      orderBy: [{ prio: "asc" }, { industry: "asc" }, { name: "asc" }],
    }),
    prisma.businessTypeProfile.findMany(),
  ]);
  const byType = new Map(profiles.map((p) => [p.type, p]));

  return leads.map((l) => {
    const p = byType.get(baseType(l.businessType));
    return {
      id: l.id,
      name: l.name,
      address: l.address,
      city: l.city,
      area: l.area,
      industry: l.industry,
      businessType: l.businessType,
      prio: l.prio,
      size: l.size,
      basis: l.basis,
      mapUrl: l.mapUrl,
      tasks: p?.tasks ?? "",
      hoursLow: p?.hoursLow ?? null,
      hoursHigh: p?.hoursHigh ?? null,
      shiftRating: p?.shiftRating ?? "Single shift",
      shiftNote: p?.shiftNote ?? "Normally one daytime shift",
      estimate: recorderEstimate(l.size, p?.weight ?? "NORMAL"),
      recorders: l.recorders,
    };
  });
}

/** Every lead across all four lists, tagged with its location, for Summary. */
export async function getAllLeadRows() {
  "use cache";
  cacheLife("hours");
  cacheTag(LEADS_TAG);

  const out: (LeadRow & { location: string })[] = [];
  for (const list of LEAD_LISTS) {
    const rows = await getLeadRows(list);
    for (const r of rows) out.push({ ...r, location: LEAD_LIST_META[list].title });
  }
  return out;
}

export async function getTypeOverrides() {
  "use cache";
  cacheLife("hours");
  cacheTag(LEADS_TAG);

  const rows = await prisma.typeRecorderOverride.findMany();
  return Object.fromEntries(rows.map((r) => [r.key, r.recorders]));
}

/** Pending rows joined to the sheet's profile table, so each one carries its
 *  hours estimate and shift rating. */
export async function getPendingRows() {
  "use cache";
  cacheLife("hours");
  cacheTag(LEADS_TAG);

  const [rows, profiles] = await Promise.all([
    prisma.pendingOnboarding.findMany({ orderBy: [{ week: "asc" }, { name: "asc" }] }),
    prisma.pendingProfile.findMany(),
  ]);
  const byProfile = new Map(profiles.map((p) => [p.profile, p]));

  return rows.map((r) => {
    const p = r.profile ? byProfile.get(r.profile) : undefined;
    return {
      key: r.key,
      week: r.week,
      sdr: r.sdr,
      industry: r.industry,
      name: r.name,
      location: r.location,
      target: r.target,
      granted: r.granted,
      workStatus: r.workStatus,
      status: r.status,
      prio: r.prio,
      profile: r.profile,
      note: r.note,
      recorders: r.recorders,
      businessType: p?.businessType ?? null,
      hoursLow: p?.hoursLow ?? null,
      hoursHigh: p?.hoursHigh ?? null,
      shiftRating: p?.shiftRating ?? "Single shift",
      shiftNote: p?.shiftNote ?? "Normally one daytime shift",
    };
  });
}

export async function getStatusTiers() {
  "use cache";
  cacheLife("hours");
  cacheTag(LEADS_TAG);

  return prisma.businessTypeStatus.findMany({ orderBy: { rank: "asc" } });
}

export async function getUtilizationTabs() {
  "use cache";
  cacheLife("hours");
  cacheTag(UTILIZATION_TAG);

  return prisma.utilizationTab.findMany({ orderBy: { rank: "asc" } });
}

/** The most recent reading of the source dashboard, with everything on it. */
export async function getLatestSnapshot() {
  "use cache";
  cacheLife("hours");
  cacheTag(UTILIZATION_TAG);

  const snapshot = await prisma.utilizationSnapshot.findFirst({
    orderBy: { readAt: "desc" },
    include: {
      weeks: { orderBy: [{ channel: "asc" }, { ordinal: "asc" }] },
      metrics: { orderBy: { rank: "asc" } },
      rows: {
        orderBy: [{ channel: "asc" }, { rank: "asc" }],
        include: { weeks: { orderBy: { ordinal: "asc" } } },
      },
    },
  });
  if (!snapshot) return null;

  const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));

  // Decimal doesn't cross the server/client boundary; the report only ever
  // shows these as numbers, so convert once here.
  return {
    ...snapshot,
    weeks: snapshot.weeks.map((w) => ({
      ...w,
      hoursPerDevicePerDay: Number(w.hoursPerDevicePerDay),
      devicesDeployed: w.devicesDeployed === null ? null : Number(w.devicesDeployed),
      activeDevices: w.activeDevices === null ? null : Number(w.activeDevices),
    })),
    metrics: snapshot.metrics.map((m) => ({
      ...m,
      numeric: m.numeric === null ? null : Number(m.numeric),
    })),
    rows: snapshot.rows.map((s) => ({
      ...s,
      overallRate: Number(s.overallRate),
      overallActive: num(s.overallActive),
      overallSdFull: num(s.overallSdFull),
      overallSdEmpty: num(s.overallSdEmpty),
      weeks: s.weeks.map((w) => ({
        ...w,
        rate: num(w.rate),
        devicesDeployed: num(w.devicesDeployed),
        activeDevices: num(w.activeDevices),
        sdFull: num(w.sdFull),
        sdEmpty: num(w.sdEmpty),
      })),
    })),
  };
}
