import { addDateDays } from "./DatePicker.js";
import { moneyLabel, type HostPayoutSource } from "./payments.js";

/**
 * Sticks & Stones: Twig's simulated guest and host protection. No insurer, policy or claim
 * leaves the browser, and claims carry no real photos.
 */

/** Shown in full wherever guests or hosts see it, so it reads as coverage. */
export const coverName = "Sticks & Stones Coverage";

export const hostCoverage = {
  damageCents: 300_000_000,
  liabilityCents: 100_000_000,
} as const;

/** Hosts can claim for a stay that has started, up to this many days after checkout. */
export const claimWindowDays = 14;

/** How long a simulated claim stays Under review. */
export const claimReviewMs = 4000;

export const claimLimits = { noteLength: 500, maxPhotos: 3 } as const;

export const damageCategories = [
  { id: "furniture", label: "Furniture" },
  { id: "appliance", label: "Appliance" },
  { id: "linens", label: "Linens" },
  { id: "structure", label: "Structure" },
  { id: "other", label: "Other" },
] as const;

export type DamageCategory = (typeof damageCategories)[number]["id"];

export type ClaimStatus = "review" | "approved" | "declined";

export type ClaimableReservation = {
  id: string;
  stayId: string;
  guestName: string;
  checkIn: string;
  checkOut: string;
};

export type ClaimInput = {
  reservation: ClaimableReservation;
  category: DamageCategory;
  amountCents: number;
  note: string;
  photos: number;
};

export type ProtectionClaim = Omit<ClaimInput, "reservation"> & ClaimableReservation & {
  /** The claimed reservation's ID; `id` is the claim's own. */
  reservationId: string;
  filedOn: string;
  /** When the claim was filed, in ms, so review can finish after a reload. */
  filedAt: number;
  status: ClaimStatus;
  decidedOn?: string;
};

/** Simulated review: claims above this are declined, so both outcomes can be tried. */
export const claimDeclineAboveCents = 1_000_000;

export function claimOutcome(claim: Pick<ProtectionClaim, "amountCents">): Exclude<ClaimStatus, "review"> {
  return claim.amountCents > claimDeclineAboveCents ? "declined" : "approved";
}

/**
 * Fictional guests who stayed recently, so a host has a finished stay to claim on.
 * Dates move with `today`.
 */
export function recentGuestStays(stayId: string, today: string): ClaimableReservation[] {
  return [
    { id: `${stayId}-recent-1`, stayId, guestName: "Pip", checkIn: addDateDays(today, -6), checkOut: addDateDays(today, -3) },
    { id: `${stayId}-recent-2`, stayId, guestName: "Marlowe", checkIn: addDateDays(today, -13), checkOut: addDateDays(today, -10) },
  ];
}

export function damageLabel(category: DamageCategory): string {
  return damageCategories.find((item) => item.id === category)?.label ?? "Other";
}

/** Whole dollars from 1 up to the damage cover; returns cents or an error to show. */
export function parseClaimAmount(value: string): { cents: number } | { error: string } {
  const trimmed = value.replace(/[$,\s]/g, "");
  if (!trimmed) return { error: "Enter an amount." };
  if (!/^\d+$/.test(trimmed)) return { error: "Enter a whole dollar amount." };
  const cents = Number(trimmed) * 100;
  if (cents < 100) return { error: "Enter at least $1." };
  if (cents > hostCoverage.damageCents) return { error: `Enter an amount up to ${moneyLabel(hostCoverage.damageCents)}.` };
  return { cents };
}

/** Stays that have started and ended no more than `claimWindowDays` ago, with no claim yet. */
export function claimableReservations(
  reservations: readonly ClaimableReservation[],
  claims: readonly ProtectionClaim[],
  today: string
): ClaimableReservation[] {
  const earliestCheckout = addDateDays(today, -claimWindowDays);
  const claimed = new Set(claims.map((claim) => claim.reservationId));
  return reservations
    .filter((item) => item.checkIn <= today && item.checkOut >= earliestCheckout && !claimed.has(item.id))
    .sort((a, b) => b.checkOut.localeCompare(a.checkOut));
}

export function newClaim(id: string, input: ClaimInput, today: string, now: number): ProtectionClaim {
  const { reservation, ...rest } = input;
  return {
    ...rest,
    ...reservation,
    id,
    reservationId: reservation.id,
    note: rest.note.trim().slice(0, claimLimits.noteLength),
    filedOn: today,
    filedAt: now,
    status: "review",
  };
}

export function claimDecisionDue(claim: ProtectionClaim, now: number): number {
  return claim.status === "review" ? Math.max(0, claim.filedAt + claimReviewMs - now) : Infinity;
}

/** Approved claims pay out on the day they were approved, alongside booking payouts. */
export function claimReimbursements(claims: readonly ProtectionClaim[]): HostPayoutSource[] {
  return claims
    .filter((claim) => claim.status === "approved" && claim.decidedOn)
    .map((claim) => ({
      id: `claim-${claim.id}`,
      stayId: claim.stayId,
      guestName: claim.guestName,
      checkIn: claim.checkIn,
      checkOut: claim.checkOut,
      amountCents: claim.amountCents,
      payoutOn: claim.decidedOn,
      kind: "reimbursement" as const,
    }));
}

const isoDate = /^\d{4}-\d{2}-\d{2}$/;

export function isDamageCategory(value: unknown): value is DamageCategory {
  return damageCategories.some((item) => item.id === value);
}

export function isProtectionClaim(value: unknown): value is ProtectionClaim {
  if (!value || typeof value !== "object") return false;
  const claim = value as Partial<ProtectionClaim>;
  return typeof claim.id === "string" && !!claim.id
    && typeof claim.reservationId === "string" && typeof claim.stayId === "string" && typeof claim.guestName === "string"
    && [claim.checkIn, claim.checkOut, claim.filedOn].every((date) => typeof date === "string" && isoDate.test(date))
    && isDamageCategory(claim.category)
    && Number.isSafeInteger(claim.amountCents) && claim.amountCents! >= 100 && claim.amountCents! <= hostCoverage.damageCents
    && typeof claim.note === "string" && claim.note.length <= claimLimits.noteLength
    && Number.isInteger(claim.photos) && claim.photos! >= 1 && claim.photos! <= claimLimits.maxPhotos
    && typeof claim.filedAt === "number" && Number.isFinite(claim.filedAt)
    && (claim.status === "review" || claim.status === "approved" || claim.status === "declined")
    && (claim.decidedOn === undefined || (typeof claim.decidedOn === "string" && isoDate.test(claim.decidedOn)));
}
