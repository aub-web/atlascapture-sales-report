import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/prisma";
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

export async function getLeads(list: LeadList) {
  "use cache";
  cacheLife("hours");
  cacheTag(LEADS_TAG);

  return prisma.lead.findMany({
    where: { list },
    orderBy: [{ prio: "asc" }, { industry: "asc" }, { name: "asc" }],
  });
}

export async function getPending() {
  "use cache";
  cacheLife("hours");
  cacheTag(LEADS_TAG);

  return prisma.pendingOnboarding.findMany({ orderBy: [{ week: "asc" }, { name: "asc" }] });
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
    },
  });
  if (!snapshot) return null;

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
  };
}
