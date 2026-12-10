import { addDateDays } from "./DatePicker.js";

/**
 * Simulated payments. Like the demo logins, the card and bank account are pre-filled demo
 * values: nothing is typed, charged, or sent anywhere, and only the last four digits are kept.
 */

export const demoCard = {
  brand: "Visa",
  number: "4242 4242 4242 4242",
  last4: "4242",
  expiry: "12/30",
  cvcMask: "•••",
  postalCode: "12345",
} as const;

export const demoBankAccount = {
  bank: "Twig Credit Union",
  routing: "110000000",
  accountMask: "••••••••6789",
  last4: "6789",
} as const;

export type CardBrand = typeof demoCard.brand;

/** What a booking keeps about its payment. */
export type BookingPayment = {
  amountCents: number;
  brand: CardBrand;
  last4: string;
  /** ISO date the guest paid. */
  paidOn: string;
  /** ISO date of the refund, once a paid stay is canceled. */
  refundedOn?: string;
};

export type PayoutMethod = { bank: string; last4: string };

export type HostPayoutStatus = "upcoming" | "held" | "paid";

export type HostPayout = {
  id: string;
  /** A booking's payout, or a Sticks & Stones damage reimbursement. */
  kind?: "booking" | "reimbursement";
  stayId: string;
  guestName: string;
  checkIn: string;
  checkOut: string;
  amountCents: number;
  /** Payouts are released the day after check-in. */
  payoutOn: string;
  status: HostPayoutStatus;
};

/** Booking payouts release the day after check-in; a source may set its own date. */
export type HostPayoutSource = Omit<HostPayout, "payoutOn" | "status"> & { payoutOn?: string };

export function cardLabel(payment: { brand: string; last4: string }): string {
  return `${payment.brand} ending in ${payment.last4}`;
}

export function moneyLabel(cents: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(cents / 100);
}

/** A payment for the demo card, taken today. */
export function demoCardPayment(amountCents: number, paidOn: string): BookingPayment {
  return { amountCents, brand: demoCard.brand, last4: demoCard.last4, paidOn };
}

export function shortDateLabel(value: string): string {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
}

export function stayDatesLabel(checkIn: string, checkOut: string): string {
  return `${shortDateLabel(checkIn)} – ${shortDateLabel(checkOut)}`;
}

export function payoutDate(checkIn: string): string {
  return addDateDays(checkIn, 1);
}

/**
 * A payout is upcoming until the day after check-in. Then it's paid, or held until the host
 * adds a payout method. Upcoming and held come soonest first; paid comes newest first.
 */
export function hostPayouts(sources: readonly HostPayoutSource[], today: string, hasPayoutMethod: boolean): HostPayout[] {
  const payouts = sources.map((source): HostPayout => {
    const payoutOn = source.payoutOn ?? payoutDate(source.checkIn);
    const status: HostPayoutStatus = payoutOn > today ? "upcoming" : hasPayoutMethod ? "paid" : "held";
    return { ...source, payoutOn, status };
  });
  const open = payouts.filter((payout) => payout.status !== "paid").sort((a, b) => a.payoutOn.localeCompare(b.payoutOn));
  const paid = payouts.filter((payout) => payout.status === "paid").sort((a, b) => b.payoutOn.localeCompare(a.payoutOn));
  return [...open, ...paid];
}

export function payoutTotal(payouts: readonly HostPayout[], statuses: readonly HostPayoutStatus[]): number {
  return payouts.filter((payout) => statuses.includes(payout.status)).reduce((sum, payout) => sum + payout.amountCents, 0);
}

const isoDate = /^\d{4}-\d{2}-\d{2}$/;

export function isBookingPayment(value: unknown): value is BookingPayment {
  if (!value || typeof value !== "object") return false;
  const payment = value as Partial<BookingPayment>;
  return Number.isSafeInteger(payment.amountCents) && payment.amountCents! > 0
    && payment.brand === demoCard.brand
    && typeof payment.last4 === "string" && /^\d{4}$/.test(payment.last4)
    && typeof payment.paidOn === "string" && isoDate.test(payment.paidOn)
    && (payment.refundedOn === undefined || (typeof payment.refundedOn === "string" && isoDate.test(payment.refundedOn)));
}

export function isPayoutMethod(value: unknown): value is PayoutMethod {
  if (!value || typeof value !== "object") return false;
  const method = value as Partial<PayoutMethod>;
  return typeof method.bank === "string" && !!method.bank && typeof method.last4 === "string" && /^\d{4}$/.test(method.last4);
}
