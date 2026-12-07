import "dotenv/config";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "../lib/generated/prisma/client";

const adapter = new PrismaPg({
  // Same fallback order as prisma.config.ts — see lib/prisma.ts for why the
  // NEON_* names exist.
  connectionString:
    process.env.DIRECT_DATABASE_URL ??
    process.env.NEON_DIRECT_DATABASE_URL ??
    process.env.DATABASE_URL ??
    process.env.NEON_DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

type RegRow = { r: string; n: string; c: string; i: string; t: string; p: string; s: string; b?: string; a?: string; u?: string };
type MmRow = Omit<RegRow, "r"> & { ar?: string };
type PendRow = {
  k: string; w: string; chk?: boolean; sdr: string; ind: string; n: string; loc?: string;
  tg?: number; gr?: number; date?: string; ws?: string; sr?: string; rm?: string;
  pr?: string; st?: string; p?: string; pf?: string; note?: string;
};
type StatusRow = { k: string; name: string; sub: string; desc: string; g: unknown };

const data = JSON.parse(readFileSync(join(import.meta.dirname, "leads.json"), "utf8")) as {
  reg: RegRow[]; mm: MmRow[]; pend: PendRow[]; status: StatusRow[];
};

const types = JSON.parse(
  readFileSync(join(import.meta.dirname, "business-types.json"), "utf8"),
) as {
  sizeBase: Record<string, number>;
  profiles: {
    type: string; tasks: string | null; hoursLow: number | null; hoursHigh: number | null;
    shiftRating: string; shiftNote: string; weight: "LIGHT" | "NORMAL" | "HEAVY";
  }[];
};

type SdrWeek = [number | null, number | null, number | null, number | null, number | null, number | null];
const sdrData = JSON.parse(
  readFileSync(join(import.meta.dirname, "utilization-sdr.json"), "utf8"),
) as {
  weeks: string[];
  rows: {
    name: string;
    isTotal?: boolean;
    activeDevices: number;
    inactiveDevices: number;
    byWeek: SdrWeek[];
    overall: [number, number | null, number | null, number | null, number | null];
  }[];
};

const partnerData = JSON.parse(
  readFileSync(join(import.meta.dirname, "utilization-partner.json"), "utf8"),
) as { rows: typeof sdrData.rows };

const refs = JSON.parse(
  readFileSync(join(import.meta.dirname, "report-notes.json"), "utf8"),
) as {
  common: string[];
  perTab: Record<string, string[]>;
  locations: [string, string][];
  pendingProfiles: Record<string, [string, number, number, string, string]>;
};

const LIST_BY_REGION: Record<string, "CDO" | "ISABELA" | "CEBU"> = {
  CDO: "CDO",
  Isabela: "ISABELA",
  Cebu: "CEBU",
};

function prio(p: string): "P0" | "P1" {
  return p === "P1" ? "P1" : "P0";
}

/** The dashboard reading this snapshot records. Figures were read off the live
 *  dashboard, which keeps its data in a store this app cannot query. */
const READ_AT = new Date("2026-12-04T00:00:00.000Z");
const SOURCE = "https://claude.ai/artifact/ERgocXWCPfi4FCPrRp76iV";

const WEEK_LABELS = ["Nov 2–8", "Nov 9–15", "Nov 16–22", "Nov 23–29", "Nov 30–Dec 2"];

/** hours per device per day, devices deployed, active devices, unique devices */
const DIRECT_WEEKS: [number, number | null, number | null, number | null][] = [
  [1.8, 296.2, 204.3, 251],
  [1.7, 293.0, 189.1, 225],
  [1.2, 273.0, 164.2, 199],
  [1.2, 199.8, 128.7, 160],
  [0.2, 192.0, 45.0, 47],
];
const EXTERNAL_WEEKS: [number, number | null, number | null, number | null][] = [
  [1.3, 370.2, 209.4, 258],
  [2.3, 339.7, 251.5, 303],
  [1.9, 305.5, 180.6, 226],
  [1.6, 321.0, 179.1, 218],
  [0.2, 328.0, 49.5, 51],
];

const TABS = [
  {
    slug: "direct", title: "Direct Business (SDR)", subtitle: "1.4 hrs/device/day · 108 businesses",
    sourceHash: "#direct",
    standfirst: "Direct devices recorded 1.4 hours per device per day overall, against a target of 6 hours, across 108 businesses, of which 49 recorded in the last 7 days.",
  },
  {
    slug: "performance", title: "SDR Performance Report", subtitle: "50% of target",
    sourceHash: "#performance",
    standfirst: "Direct SDRs' approved hours came to 50% of target overall: 8,704.6 approved hours against a target of 17,367.5. Target hours = average devices deployed in the week × 2.5 hours × 6 days.",
  },
  {
    slug: "external", title: "External Partner", subtitle: "1.6 hrs/device/day · 135 sites",
    sourceHash: "#external",
    standfirst: "External partner devices recorded 1.6 hours per device per day overall, against a target of 6 hours, across 135 partner sites, of which 71 recorded in the last 7 days.",
  },
  {
    slug: "external-performance", title: "External Performance Report", subtitle: "48% of target",
    sourceHash: "#external-performance",
    standfirst: "External partners holding devices reached 48% of theoretical target overall, against a theoretical target of 22,502.5 hours.",
  },
  {
    slug: "ph-performance", title: "Overall PH Performance Report", subtitle: "49% of target",
    sourceHash: "#ph-performance",
    standfirst: "Across Direct and External, the Philippines reached 49% of theoretical target overall, against a theoretical target of 39,870.0 hours.",
  },
  {
    slug: "approval", title: "Business Approval (QC)", subtitle: "70% direct · 88% external",
    sourceHash: "#approval",
    standfirst: "Since August, Studio QC approved 70% of the businesses submitted by Direct SDRs (282 of 405) and 88% of those submitted under External partners (399 of 456).",
  },
];

const METRICS: { tab: string; key: string; label: string; value: string; numeric?: number; unit?: string }[] = [
  { tab: "direct", key: "rate", label: "hrs per device per day", value: "1.4", numeric: 1.4, unit: "hrs/device/day" },
  { tab: "direct", key: "target", label: "hrs target", value: "6.0", numeric: 6, unit: "hrs/device/day" },
  { tab: "direct", key: "businesses", label: "businesses", value: "108", numeric: 108 },
  { tab: "direct", key: "recent", label: "recorded in last 7 days", value: "49", numeric: 49 },
  { tab: "direct", key: "sdrs", label: "SDRs active / inactive", value: "49 / 59" },

  { tab: "performance", key: "attainment", label: "of target overall", value: "50%", numeric: 50, unit: "%" },
  { tab: "performance", key: "approved", label: "approved hours", value: "8,704.6", numeric: 8704.6, unit: "hrs" },
  { tab: "performance", key: "target", label: "target hours", value: "17,367.5", numeric: 17367.5, unit: "hrs" },

  { tab: "external", key: "rate", label: "hrs per device per day", value: "1.6", numeric: 1.6, unit: "hrs/device/day" },
  { tab: "external", key: "target", label: "hrs target", value: "6.0", numeric: 6, unit: "hrs/device/day" },
  { tab: "external", key: "sites", label: "partner sites", value: "135", numeric: 135 },
  { tab: "external", key: "recent", label: "recorded in last 7 days", value: "71", numeric: 71 },
  { tab: "external", key: "siteStatus", label: "sites active / inactive", value: "71 / 64" },

  { tab: "external-performance", key: "attainment", label: "of theoretical target", value: "48%", numeric: 48, unit: "%" },
  { tab: "external-performance", key: "target", label: "theoretical target hours", value: "22,502.5", numeric: 22502.5, unit: "hrs" },

  { tab: "ph-performance", key: "attainment", label: "of theoretical target, PH", value: "49%", numeric: 49, unit: "%" },
  { tab: "ph-performance", key: "target", label: "theoretical target hours", value: "39,870.0", numeric: 39870, unit: "hrs" },
  { tab: "ph-performance", key: "directRate", label: "Direct hrs / device / day", value: "1.4", numeric: 1.4, unit: "hrs/device/day" },
  { tab: "ph-performance", key: "externalRate", label: "External hrs / device / day", value: "1.6", numeric: 1.6, unit: "hrs/device/day" },

  { tab: "approval", key: "directRate", label: "Direct SDR approval", value: "70%", numeric: 70, unit: "%" },
  { tab: "approval", key: "directCount", label: "Direct approved / submitted", value: "282 of 405" },
  { tab: "approval", key: "externalRate", label: "External partner approval", value: "88%", numeric: 88, unit: "%" },
  { tab: "approval", key: "externalCount", label: "External approved / submitted", value: "399 of 456" },
];

async function main() {
  console.log("seeding…");

  const leads: Prisma.LeadCreateManyInput[] = [
    ...data.reg.map((r) => ({
      list: LIST_BY_REGION[r.r] ?? ("CDO" as const),
      name: r.n, city: r.c, area: null, industry: r.i, businessType: r.t,
      prio: prio(r.p), size: r.s, basis: r.b ?? null, address: r.a ?? null, mapUrl: r.u ?? null,
    })),
    ...data.mm.map((r) => ({
      list: "MM" as const,
      name: r.n, city: r.c, area: r.ar ?? null, industry: r.i, businessType: r.t,
      prio: prio(r.p), size: r.s, basis: r.b ?? null, address: r.a ?? null, mapUrl: r.u ?? null,
    })),
  ];

  const pending: Prisma.PendingOnboardingCreateManyInput[] = data.pend.map((r) => ({
    key: r.k, week: r.w, checked: Boolean(r.chk), sdr: r.sdr, industry: r.ind, name: r.n,
    location: r.loc ?? null, target: r.tg ?? null, granted: r.gr ?? null, dateText: r.date ?? null,
    workStatus: r.ws || null, sr: r.sr || null, remarks: r.rm || null, prRating: r.pr || null,
    status: r.st || null, prio: r.p || null, profile: r.pf || null, note: r.note || null,
  }));

  const statuses: Prisma.BusinessTypeStatusCreateManyInput[] = data.status.map((r, i) => ({
    key: r.k, name: r.name, sub: r.sub, desc: r.desc, groups: r.g as Prisma.InputJsonValue, rank: i,
  }));

  const notes: Prisma.ReportNoteCreateManyInput[] = [
    ...refs.common.map((text, rank) => ({ scope: "common", rank, text })),
    ...Object.entries(refs.perTab).flatMap(([scope, list]) =>
      list.map((text, rank) => ({ scope, rank, text })),
    ),
  ];

  await prisma.$transaction(async (tx) => {
    // Seeding is idempotent: clear what this script owns, then rewrite it.
    // Recorder overrides are people's own edits, so they are left alone.
    await tx.utilizationSnapshot.deleteMany();
    await tx.utilizationTab.deleteMany();
    await tx.lead.deleteMany();
    await tx.pendingOnboarding.deleteMany();
    await tx.businessTypeStatus.deleteMany();
    await tx.businessTypeProfile.deleteMany();
    await tx.pendingProfile.deleteMany();
    await tx.reportNote.deleteMany();

    await tx.lead.createMany({ data: leads });
    await tx.pendingOnboarding.createMany({ data: pending });
    await tx.businessTypeStatus.createMany({ data: statuses });
    await tx.businessTypeProfile.createMany({ data: types.profiles });
    await tx.reportNote.createMany({ data: notes });
    await tx.pendingProfile.createMany({
      data: Object.entries(refs.pendingProfiles).map(([profile, v]) => ({
        profile,
        businessType: v[0],
        hoursLow: v[1],
        hoursHigh: v[2],
        shiftRating: v[3],
        shiftNote: v[4],
      })),
    });
    await tx.utilizationTab.createMany({
      data: TABS.map((t, i) => ({ ...t, rank: i })),
    });

    const snapshot = await tx.utilizationSnapshot.create({
      data: {
        readAt: READ_AT,
        periodLabel: "2 Nov to 2 Dec 2026",
        note: "Weeks run Monday to Sunday. The last week is partial (30 Nov to 2 Dec) and still reads low because Studio is attributing those uploads. 1 Nov was a Sunday and belongs to the week before.",
        sourceUrl: SOURCE,
      },
    });

    const week = (channel: "DIRECT" | "EXTERNAL", rows: typeof DIRECT_WEEKS) =>
      rows.map((row, i) => ({
        snapshotId: snapshot.id,
        channel,
        label: WEEK_LABELS[i],
        ordinal: i,
        partial: i === rows.length - 1,
        hoursPerDevicePerDay: row[0],
        devicesDeployed: row[1],
        activeDevices: row[2],
        uniqueDevices: row[3],
      }));

    await tx.utilizationWeek.createMany({
      data: [...week("DIRECT", DIRECT_WEEKS), ...week("EXTERNAL", EXTERNAL_WEEKS)],
    });

    await tx.utilizationMetric.createMany({
      data: METRICS.map((m, i) => ({
        snapshotId: snapshot.id,
        tab: m.tab, key: m.key, label: m.label, value: m.value,
        numeric: m.numeric ?? null, unit: m.unit ?? null, rank: i,
      })),
    });

    // Per-SDR and per-partner-team rows, with their weeks. createMany cannot
    // write the relation, so each row is created with its weeks nested.
    const breakdown: [("DIRECT" | "EXTERNAL"), typeof sdrData.rows][] = [
      ["DIRECT", sdrData.rows],
      ["EXTERNAL", partnerData.rows],
    ];
    for (const [channel, rows] of breakdown)
    for (const [rank, row] of rows.entries()) {
      await tx.utilizationRow.create({
        data: {
          snapshotId: snapshot.id,
          channel,
          name: row.name,
          rank,
          isTotal: Boolean(row.isTotal),
          activeDevices: row.activeDevices,
          inactiveDevices: row.inactiveDevices,
          overallRate: row.overall[0],
          overallActive: row.overall[1],
          overallUnique: row.overall[2],
          overallSdFull: row.overall[3],
          overallSdEmpty: row.overall[4],
          weeks: {
            create: row.byWeek.map((w, ordinal) => ({
              ordinal,
              rate: w[0],
              devicesDeployed: w[1],
              activeDevices: w[2],
              uniqueDevices: w[3],
              sdFull: w[4],
              sdEmpty: w[5],
            })),
          },
        },
      });
    }
    // Neon is a few hundred ms away and this writes ~500 rows, so the 5s
    // interactive-transaction default is not enough.
  }, { timeout: 120_000, maxWait: 20_000 });

  const counts = {
    leads: await prisma.lead.count(),
    pending: await prisma.pendingOnboarding.count(),
    statuses: await prisma.businessTypeStatus.count(),
    profiles: await prisma.businessTypeProfile.count(),
    pendingProfiles: await prisma.pendingProfile.count(),
    notes: await prisma.reportNote.count(),
    tabs: await prisma.utilizationTab.count(),
    weeks: await prisma.utilizationWeek.count(),
    metrics: await prisma.utilizationMetric.count(),
    breakdownRows: await prisma.utilizationRow.count(),
    breakdownWeeks: await prisma.utilizationRowWeek.count(),
  };
  console.log(counts);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
