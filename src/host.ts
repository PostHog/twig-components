import { addDateDays } from "./DatePicker.js";
import { characters, stays, type CharacterContent, type Stay } from "./catalog.js";
import { demoBankAccount, isPayoutMethod, type PayoutMethod } from "./payments.js";
import { isProtectionClaim, type ClaimStatus, type ProtectionClaim } from "./protection.js";

/** Local demo state for a Twig host. No listing, calendar, or identity data leaves the browser. */

export type HostListingFields = {
  title: string;
  description: string;
  nightlyRate: number;
  capacity: number;
  amenities: readonly string[];
};

/** Form values stay as typed text so validation can explain what to fix. */
export type HostListingDraft = {
  title: string;
  description: string;
  nightlyRate: string;
  capacity: string;
  amenities: readonly string[];
};

export type HostListingErrors = Partial<Record<"title" | "description" | "nightlyRate" | "capacity", string>>;

/** Simulated ID types. No ID images or numbers are collected. */
export const hostIdTypes = [
  { id: "passport", label: "Passport", phrase: "passport", sides: ["front"] },
  { id: "drivers-license", label: "Driver’s license", phrase: "driver’s license", sides: ["front", "back"] },
  { id: "id-card", label: "ID card", phrase: "ID card", sides: ["front", "back"] },
] as const;

export type HostIdType = (typeof hostIdTypes)[number]["id"];
export type HostIdSide = "front" | "back";

export type HostVerification =
  | { status: "unverified" }
  | { status: "verified"; idType: HostIdType };

export function hostIdType(id: HostIdType) {
  return hostIdTypes.find((type) => type.id === id)!;
}

export type HostState = {
  version: 1;
  signedIn: boolean;
  /** Saved edits by stay ID. A missing entry means the listing matches the catalog. */
  listings: Readonly<Record<string, HostListingFields>>;
  /** Blocked ISO dates by stay ID, kept sorted. */
  blockedDates: Readonly<Record<string, readonly string[]>>;
  /** Missing in older saves, which read as unverified. */
  verification: HostVerification;
  /** Where payouts go. Missing in older saves, which read as none. */
  payoutMethod: PayoutMethod | null;
  /** Sticks & Stones damage claims, newest first. Missing in older saves. */
  claims: readonly ProtectionClaim[];
};

export type HostAction =
  | { type: "login" }
  | { type: "logout" }
  | { type: "save-listing"; stayId: string; listing: HostListingFields }
  | { type: "reset-listing"; stayId: string }
  /** Saves a selection of days as blocked, or opens them again. */
  | { type: "set-blocked-dates"; stayId: string; dates: readonly string[]; blocked: boolean }
  /** Records a simulated identity check that passed. */
  | { type: "verify-identity"; idType: HostIdType }
  | { type: "reset-identity" }
  /** Adds the pre-filled demo bank account. */
  | { type: "add-payout-method" }
  | { type: "remove-payout-method" }
  /** One claim per reservation. */
  | { type: "file-claim"; claim: ProtectionClaim }
  | { type: "decide-claim"; claimId: string; status: Exclude<ClaimStatus, "review">; decidedOn: string };

export type HostReservation = {
  id: string;
  stayId: string;
  guestName: string;
  checkIn: string;
  checkOut: string;
  guests: number;
};

export const hostListingLimits = {
  titleLength: 60,
  descriptionLength: 1000,
  minRate: 1,
  maxRate: 9999,
  minCapacity: 1,
  maxCapacity: 10,
} as const;

export const initialHostState: HostState = {
  version: 1,
  signedIn: false,
  listings: {},
  blockedDates: {},
  verification: { status: "unverified" },
  payoutMethod: null,
  claims: [],
};

export function hostCharacter(hostId: string): CharacterContent | undefined {
  return characters.find((character) => character.id === hostId);
}

export function hostStays(hostId: string): readonly Stay[] {
  return stays.filter((stay) => stay.hostId === hostId);
}

export function catalogListing(stay: Stay): HostListingFields {
  return {
    title: stay.title ?? "",
    description: stay.description ?? "",
    nightlyRate: stay.nightlyRate,
    capacity: stay.capacity ?? hostListingLimits.minCapacity,
    amenities: [...stay.amenities],
  };
}

/** The listing as the host last saved it, or the catalog version. */
export function hostListing(state: HostState, stay: Stay): HostListingFields {
  return state.listings[stay.id] ?? catalogListing(stay);
}

/** Every amenity already used in the catalog. Hosts choose from these rather than writing new ones. */
export function hostAmenityOptions(): readonly string[] {
  return [...new Set(stays.flatMap((stay) => stay.amenities))];
}

export function listingDraft(listing: HostListingFields): HostListingDraft {
  return {
    title: listing.title,
    description: listing.description,
    nightlyRate: String(listing.nightlyRate),
    capacity: String(listing.capacity),
    amenities: [...listing.amenities],
  };
}

export function validateListingDraft(draft: HostListingDraft): { errors: HostListingErrors; listing: HostListingFields | null } {
  const errors: HostListingErrors = {};
  const title = draft.title.trim();
  const description = draft.description.trim();
  const rateText = draft.nightlyRate.trim();
  const rate = Number(rateText);
  const capacity = Number(draft.capacity);
  if (!title) errors.title = "Enter a title.";
  else if (title.length > hostListingLimits.titleLength) errors.title = `Use ${hostListingLimits.titleLength} characters or fewer.`;
  if (!description) errors.description = "Enter a description.";
  else if (description.length > hostListingLimits.descriptionLength) errors.description = `Use ${hostListingLimits.descriptionLength} characters or fewer.`;
  if (!/^\d+$/.test(rateText) || rate < hostListingLimits.minRate || rate > hostListingLimits.maxRate) {
    errors.nightlyRate = `Enter a whole-dollar rate from $${hostListingLimits.minRate} to $${hostListingLimits.maxRate.toLocaleString("en-US")}.`;
  }
  if (!Number.isInteger(capacity) || capacity < hostListingLimits.minCapacity || capacity > hostListingLimits.maxCapacity) {
    errors.capacity = "Choose how many guests can stay.";
  }
  if (Object.keys(errors).length) return { errors, listing: null };
  const options = hostAmenityOptions();
  return {
    errors,
    listing: {
      title,
      description,
      nightlyRate: rate,
      capacity,
      amenities: options.filter((amenity) => draft.amenities.includes(amenity)),
    },
  };
}

export function sameListing(a: HostListingFields, b: HostListingFields): boolean {
  return a.title === b.title
    && a.description === b.description
    && a.nightlyRate === b.nightlyRate
    && a.capacity === b.capacity
    && a.amenities.length === b.amenities.length
    && a.amenities.every((amenity) => b.amenities.includes(amenity));
}

export function hostReducer(state: HostState, action: HostAction): HostState {
  if (action.type === "login") return state.signedIn ? state : { ...state, signedIn: true };
  if (action.type === "logout") return state.signedIn ? { ...state, signedIn: false } : state;
  if (!state.signedIn) return state;
  if (action.type === "verify-identity") {
    if (!isIdType(action.idType)) return state;
    const current = state.verification;
    if (current.status === "verified" && current.idType === action.idType) return state;
    return { ...state, verification: { status: "verified", idType: action.idType } };
  }
  if (action.type === "reset-identity") {
    return state.verification.status === "unverified" ? state : { ...state, verification: { status: "unverified" } };
  }
  if (action.type === "add-payout-method") {
    return state.payoutMethod ? state : { ...state, payoutMethod: { bank: demoBankAccount.bank, last4: demoBankAccount.last4 } };
  }
  if (action.type === "remove-payout-method") {
    return state.payoutMethod ? { ...state, payoutMethod: null } : state;
  }
  if (action.type === "file-claim") {
    const claim = action.claim;
    if (!isProtectionClaim(claim) || claim.status !== "review" || state.claims.some((item) => item.id === claim.id || item.reservationId === claim.reservationId)) return state;
    return { ...state, claims: [claim, ...state.claims] };
  }
  if (action.type === "decide-claim") {
    const claim = state.claims.find((item) => item.id === action.claimId);
    if (!claim || claim.status !== "review") return state;
    return { ...state, claims: state.claims.map((item) => item === claim ? { ...item, status: action.status, decidedOn: action.decidedOn } : item) };
  }
  const stay = stays.find((item) => item.id === action.stayId);
  if (!stay) return state;
  if (action.type === "save-listing") {
    const listings = { ...state.listings };
    if (sameListing(action.listing, catalogListing(stay))) delete listings[stay.id];
    else listings[stay.id] = { ...action.listing, amenities: [...action.listing.amenities] };
    return { ...state, listings };
  }
  if (action.type === "reset-listing") {
    if (!state.listings[stay.id]) return state;
    const listings = { ...state.listings };
    delete listings[stay.id];
    return { ...state, listings };
  }
  const dates = new Set(action.dates.filter(isIsoDate));
  if (!dates.size) return state;
  const current = state.blockedDates[stay.id] ?? [];
  const next = action.blocked
    ? [...new Set([...current, ...dates])].sort()
    : current.filter((date) => !dates.has(date));
  if (next.length === current.length && next.every((date, index) => date === current[index])) return state;
  const blockedDates = { ...state.blockedDates };
  if (next.length) blockedDates[stay.id] = next;
  else delete blockedDates[stay.id];
  return { ...state, blockedDates };
}

/** Every day from start through end, both included, capped at a year. */
export function datesBetween(start: string, end: string): string[] {
  if (!isIsoDate(start) || !isIsoDate(end)) return [];
  const [first, last] = start <= end ? [start, end] : [end, start];
  const dates: string[] = [];
  for (let date = first; date <= last && dates.length < 366; date = addDateDays(date, 1)) dates.push(date);
  return dates;
}

export type BlockedRun = { start: string; end: string; dates: string[] };

/** Groups blocked days from minDate on into runs of consecutive days, soonest first. */
export function blockedRuns(blockedDates: readonly string[], minDate: string): BlockedRun[] {
  const runs: BlockedRun[] = [];
  for (const date of [...new Set(blockedDates)].filter((item) => isIsoDate(item) && item >= minDate).sort()) {
    const last = runs.at(-1);
    if (last && addDateDays(last.end, 1) === date) {
      last.end = date;
      last.dates.push(date);
    } else runs.push({ start: date, end: date, dates: [date] });
  }
  return runs;
}

/** Nights a guest occupies: check-in through the night before check-out. */
export function reservedNights(reservations: readonly Pick<HostReservation, "checkIn" | "checkOut">[]): readonly string[] {
  const nights = new Set<string>();
  for (const reservation of reservations) {
    if (!isIsoDate(reservation.checkIn) || !isIsoDate(reservation.checkOut)) continue;
    // A year is a generous bound for a demo booking and keeps a bad record from looping.
    for (let night = reservation.checkIn, count = 0; night < reservation.checkOut && count < 366; night = addDateDays(night, 1), count++) {
      nights.add(night);
    }
  }
  return [...nights].sort();
}

export function parseHostState(value: string | null): HostState {
  if (!value) return initialHostState;
  try {
    const parsed = JSON.parse(value) as Partial<HostState>;
    if (parsed?.version !== 1) return initialHostState;
    const listings: Record<string, HostListingFields> = {};
    const blockedDates: Record<string, string[]> = {};
    for (const stay of stays) {
      const saved = parsed.listings?.[stay.id];
      if (isListingFields(saved)) {
        const { listing } = validateListingDraft(listingDraft(saved));
        if (listing) listings[stay.id] = listing;
      }
      const dates = parsed.blockedDates?.[stay.id];
      if (Array.isArray(dates)) {
        const valid = [...new Set(dates.filter(isIsoDate))].sort();
        if (valid.length) blockedDates[stay.id] = valid;
      }
    }
    const saved = parsed.verification as Partial<{ status: string; idType: unknown }> | undefined;
    const verification: HostVerification = saved?.status === "verified" && isIdType(saved.idType)
      ? { status: "verified", idType: saved.idType }
      : { status: "unverified" };
    const payoutMethod = isPayoutMethod(parsed.payoutMethod) ? { bank: parsed.payoutMethod.bank, last4: parsed.payoutMethod.last4 } : null;
    const claims = Array.isArray(parsed.claims) ? parsed.claims.filter(isProtectionClaim) : [];
    return { version: 1, signedIn: parsed.signedIn === true, listings, blockedDates, verification, payoutMethod, claims };
  } catch {
    return initialHostState;
  }
}

function isListingFields(value: unknown): value is HostListingFields {
  if (!value || typeof value !== "object") return false;
  const listing = value as Partial<HostListingFields>;
  return typeof listing.title === "string"
    && typeof listing.description === "string"
    && typeof listing.nightlyRate === "number"
    && typeof listing.capacity === "number"
    && Array.isArray(listing.amenities)
    && listing.amenities.every((amenity) => typeof amenity === "string");
}

function isIdType(value: unknown): value is HostIdType {
  return hostIdTypes.some((type) => type.id === value);
}

function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}
