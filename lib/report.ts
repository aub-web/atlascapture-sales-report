/**
 * The device-allocation rules, ported from the original report unchanged.
 *
 * Devices to Allocate is deliberately strict and is NOT one device per
 * recorder. Total recordable hours = recorders × the low end of the hours
 * estimate. Under MIN_HRS in total gets no device at all. Otherwise it gets
 * the fewest devices that can carry those hours at up to CAP_HRS per device in
 * a shift, so recorders pass devices between them and every allocated device
 * records at least MIN_HRS a day. Types rated Likely to run multiple shifts
 * have the count halved, because the same device is handed to the next shift.
 */

/** Every allocated device must record at least this many hours a day. */
export const MIN_HRS = 4;
/** The most one device can record in a single shift. */
export const CAP_HRS = 8;

export const SIZE_ORDER = ["Small", "Small–Medium", "Medium", "Medium–Large", "Large"] as const;

/** Starting point for the recorder estimate, by size band. */
export const SIZE_BASE: Record<string, number> = {
  Small: 2,
  "Small–Medium": 4,
  Medium: 6,
  "Medium–Large": 10,
  Large: 15,
};

export type Weight = "LIGHT" | "NORMAL" | "HEAVY";

export type Profile = {
  type: string;
  tasks: string | null;
  hoursLow: number | null;
  hoursHigh: number | null;
  shiftRating: string;
  shiftNote: string;
  weight: Weight;
};

/** Business types carry a "(…)" suffix on some leads; the profile table doesn't. */
export const baseType = (type: string) => type.replace(/ \(.*\)$/, "");

/** The Summary tab folds crematoriums into the funeral-home row. */
export const summaryType = (type: string) => baseType(type).replace(/ \/ Crematorium$/, "");

const WEIGHT_FACTOR: Record<Weight, number> = { HEAVY: 2, NORMAL: 1, LIGHT: 0.5 };

/** People doing hands-on tasks who could wear a device, before anyone edits it. */
export function recorderEstimate(size: string, weight: Weight): number {
  return Math.max(1, Math.round((SIZE_BASE[size] ?? 2) * WEIGHT_FACTOR[weight]));
}

export type Allocation = {
  /** Devices to allocate. */
  devices: number;
  /** Total recordable hours a day across the recorders. */
  totalHours: number;
  /** Hours each allocated device ends up recording. */
  hoursPerDevice: number;
  /** True when the count was halved for a multi-shift type. */
  halvedForShifts: boolean;
};

export function allocate(
  recorders: number,
  hoursLow: number | null,
  shiftRating: string,
): Allocation {
  const totalHours = hoursLow ? recorders * hoursLow : 0;
  if (totalHours < MIN_HRS) {
    return { devices: 0, totalHours, hoursPerDevice: 0, halvedForShifts: false };
  }
  const raw = Math.ceil(totalHours / CAP_HRS);
  const halved = shiftRating === "Likely";
  const devices = halved ? Math.ceil(raw / 2) : raw;
  return {
    devices,
    totalHours,
    hoursPerDevice: devices ? totalHours / devices : 0,
    halvedForShifts: halved,
  };
}

export const round1 = (n: number) => Math.round(n * 10) / 10;

export const hoursText = (p: Pick<Profile, "hoursLow" | "hoursHigh">) =>
  p.hoursLow && p.hoursHigh ? `${p.hoursLow}–${p.hoursHigh} hrs` : "";

/** Green at 6 hours or more, in line with the 6-hour Multicam daily target. */
export function hoursTone(p: Pick<Profile, "hoursLow" | "hoursHigh">): "sz1" | "sz2" | "sz3" {
  const mid = p.hoursLow && p.hoursHigh ? (p.hoursLow + p.hoursHigh) / 2 : 0;
  return mid >= 6 ? "sz3" : mid >= 4.5 ? "sz2" : "sz1";
}

export function shiftTone(rating: string): "sz1" | "sz2" | "sz3" {
  return rating === "Likely" ? "sz3" : rating === "Possible" ? "sz2" : "sz1";
}

export function sizeTone(size: string): "sz1" | "sz2" | "sz3" {
  const i = SIZE_ORDER.indexOf(size as (typeof SIZE_ORDER)[number]);
  return i <= 1 ? "sz1" : i === 2 ? "sz2" : "sz3";
}

export const shiftLabel = (rating: string) =>
  rating === "Single shift" ? "1 shift" : `${rating} multi-shift`;

/** How the devices cell reads under the number. */
export function deviceCaption(a: Allocation, recorders: number): string {
  if (a.devices) {
    return `≈ ${round1(a.hoursPerDevice)} hrs per device${a.halvedForShifts ? ", over 2 shifts" : ""}`;
  }
  return recorders ? `under ${MIN_HRS} hrs in total` : "no recorders yet";
}

/** Key for a Summary-tab calculator row. */
export const typeKey = (prio: string, type: string) => `${prio}.${type}`;
