"use server";

import { updateTag } from "next/cache";
import { LEADS_TAG } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import type { Prio } from "@/lib/generated/prisma/enums";

/** Recorder counts are shared: everyone who opens the report sees them. */

function clamp(value: number | null, max: number) {
  if (value === null) return null;
  if (!Number.isFinite(value)) return null;
  return Math.min(Math.max(Math.round(value), 0), max);
}

export async function setLeadRecorders(id: string, value: number | null) {
  const recorders = clamp(value, 999);
  await prisma.lead.update({ where: { id }, data: { recorders } });
  updateTag(LEADS_TAG);
}

export async function setPendingRecorders(key: string, value: number | null) {
  const recorders = clamp(value, 999);
  await prisma.pendingOnboarding.update({ where: { key }, data: { recorders } });
  updateTag(LEADS_TAG);
}

/** The Summary calculator. Null clears the override and falls back to the
 *  total from that type's leads. */
export async function setTypeRecorders(
  key: string,
  prio: Prio,
  type: string,
  value: number | null,
) {
  const recorders = clamp(value, 9999);
  if (recorders === null) {
    await prisma.typeRecorderOverride.deleteMany({ where: { key } });
  } else {
    await prisma.typeRecorderOverride.upsert({
      where: { key },
      create: { key, prio, type, recorders },
      update: { recorders },
    });
  }
  updateTag(LEADS_TAG);
}

export async function resetLeadRecorders(list: "MM" | "CDO" | "ISABELA" | "CEBU") {
  await prisma.lead.updateMany({ where: { list }, data: { recorders: null } });
  updateTag(LEADS_TAG);
}

export async function resetPendingRecorders() {
  await prisma.pendingOnboarding.updateMany({ data: { recorders: null } });
  updateTag(LEADS_TAG);
}

export async function resetTypeRecorders() {
  await prisma.typeRecorderOverride.deleteMany();
  updateTag(LEADS_TAG);
}
