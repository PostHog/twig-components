import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { stays } from "../dist/catalog.js";
import { cardLabel, demoCard, demoCardPayment, hostPayouts, isBookingPayment, isPayoutMethod, moneyLabel, payoutDate, payoutTotal } from "../dist/payments.js";
import { hostReducer, initialHostState, parseHostState } from "../dist/host.js";
import { CheckoutView, HostEarningsView, PaymentsView } from "../dist/PaymentViews.js";
import { TripDetailsView } from "../dist/Account.js";

const stay = stays[0];
const source = (id, checkIn, amountCents = 71000) => ({ id, stayId: stay.id, guestName: "Edgar Hogg", checkIn, checkOut: "2027-01-10", amountCents });

test("payments keep only the demo card's brand and last four digits", () => {
  const payment = demoCardPayment(106500, "2026-12-09");
  assert.deepEqual(payment, { amountCents: 106500, brand: "Visa", last4: "4242", paidOn: "2026-12-09" });
  assert.equal(isBookingPayment(payment), true);
  assert.equal(isBookingPayment({ ...payment, refundedOn: "2026-12-10" }), true);
  assert.equal(isBookingPayment({ ...payment, paidOn: "2026-13-40" }), false);
  assert.equal(isBookingPayment({ ...payment, refundedOn: "2026-02-29" }), false);
  assert.equal(isBookingPayment({ ...payment, paidOn: "2028-02-29" }), true);
  assert.equal(isBookingPayment({ ...payment, last4: "4242 4242" }), false);
  assert.equal(isBookingPayment({ ...payment, amountCents: 0 }), false);
  assert.equal(cardLabel(payment), "Visa ending in 4242");
  assert.equal(moneyLabel(106500), "$1,065");
});

test("payouts release the day after check-in, and wait for a payout method", () => {
  assert.equal(payoutDate("2026-12-31"), "2027-01-01");
  const sources = [source("a", "2026-12-20"), source("b", "2026-11-01"), source("c", "2026-10-01")];
  const held = hostPayouts(sources, "2026-12-09", false);
  assert.deepEqual(held.map((payout) => [payout.id, payout.status]), [["c", "held"], ["b", "held"], ["a", "upcoming"]]);
  const paid = hostPayouts(sources, "2026-12-09", true);
  assert.deepEqual(paid.map((payout) => [payout.id, payout.status]), [["a", "upcoming"], ["b", "paid"], ["c", "paid"]], "paid payouts come newest first");
  assert.equal(payoutTotal(paid, ["paid"]), 142000);
});

test("hosts add and remove the demo bank account; old saves have none", () => {
  const signedIn = { ...initialHostState, signedIn: true };
  assert.equal(initialHostState.payoutMethod, null);
  const added = hostReducer(signedIn, { type: "add-payout-method" });
  assert.deepEqual(added.payoutMethod, { bank: "Twig Credit Union", last4: "6789" });
  assert.equal(hostReducer(added, { type: "add-payout-method" }), added);
  assert.equal(hostReducer(added, { type: "remove-payout-method" }).payoutMethod, null);
  assert.equal(hostReducer(initialHostState, { type: "add-payout-method" }), initialHostState, "signed out changes nothing");
  assert.equal(parseHostState(JSON.stringify({ version: 1, signedIn: true })).payoutMethod, null);
  assert.deepEqual(parseHostState(JSON.stringify(added)).payoutMethod, added.payoutMethod);
  assert.equal(isPayoutMethod({ bank: "Twig Credit Union", last4: "12" }), false);
});

test("checkout pre-fills read-only demo card fields, like the demo login", () => {
  const props = { stay, stayTitle: "Adiron-shack", renderImage: () => h("img", { alt: "" }), dateLabel: "Dec 20 – Dec 23", guestsLabel: "2 guests", lines: [{ label: "Nightly rate", detail: "3 nights × $355", amountCents: 106500 }], totalCents: 106500, holder: "Edgar Hogg", onPay() {}, backHref: "/stays/stay-01" };
  const html = renderToStaticMarkup(h(CheckoutView, props));
  assert.match(html, /<h1[^>]*>Confirm and pay<\/h1>/);
  assert.match(html, /Use the pre-filled demo card/);
  // React 18 renders `readonly`, React 19 `readOnly`.
  assert.match(html, new RegExp(`readonly="" value="${demoCard.number}"`, "i"), "the demo card number is pre-filled and read-only");
  assert.equal((html.match(/<input /g) ?? []).length, (html.match(/readOnly=""|readonly=""/gi) ?? []).length, "every field is read-only");
  assert.match(html, /aria-label="CVC, masked"/);
  assert.match(html, /<dt>Total<\/dt><dd>\$1,065<\/dd>/);
  assert.match(html, /<button class="vac-button vac-primary twig-checkout-pay" type="submit">Confirm and pay<\/button>/);
  const busy = renderToStaticMarkup(h(CheckoutView, { ...props, processing: true, errorMessage: "Your payment didn’t go through. Try again." }));
  assert.match(busy, /disabled="" aria-busy="true">Processing…<\/button>/);
  assert.match(busy, /role="alert">Your payment didn’t go through/);
});

test("account payments show the card and history; hosts also manage a payout method", () => {
  const payments = [{ id: "p", stayTitle: "Le Nid Chic", checkIn: "2026-12-20", checkOut: "2026-12-23", amountCents: 66000, paidOn: "2026-12-09", refundedOn: "2026-12-10" }];
  const traveler = renderToStaticMarkup(h(PaymentsView, { holder: "Edgar Hogg", payments }));
  assert.match(traveler, /<dt>Card<\/dt><dd>Visa ending in 4242<\/dd>/);
  assert.match(traveler, /<strong>Le Nid Chic<\/strong><small>Dec 20 – Dec 23<\/small>.*<strong>\$660<\/strong><small>Refunded Dec 10<\/small>/);
  assert.doesNotMatch(traveler, /Payout method/, "travelers have no payouts");
  assert.doesNotMatch(traveler, / · /);
  const host = renderToStaticMarkup(h(PaymentsView, { holder: "Woody", payments: [], payout: { method: null, onAdd: () => true, onRemove: () => true } }));
  assert.match(host, /No payments yet/);
  assert.match(host, />Add payout method<\/button>/);
  const withMethod = renderToStaticMarkup(h(PaymentsView, { holder: "Woody", payments: [], payout: { method: { bank: "Twig Credit Union", last4: "6789" }, onAdd: () => true, onRemove: () => true } }));
  assert.match(withMethod, /<dt>Account<\/dt><dd>Ending in 6789<\/dd>/);
});

test("earnings list upcoming and paid payouts, and ask for a payout method", () => {
  const stays_ = [{ stay, title: "Adiron-shack" }];
  const payouts = hostPayouts([source("a", "2026-12-20"), source("b", "2026-11-01", 53250)], "2026-12-09", true);
  const html = renderToStaticMarkup(h(HostEarningsView, { stays: stays_, payouts, hasPayoutMethod: true, payoutMethodHref: "/profile/payments" }));
  assert.match(html, /<dt>Upcoming<\/dt><dd>\$710<\/dd>.*<dt>Paid out<\/dt><dd>\$533<\/dd>/);
  assert.match(html, /<strong>Edgar Hogg<\/strong><span>Adiron-shack<\/span><small>Dec 20 – Jan 10<\/small>.*Pays Dec 21/);
  assert.match(html, /Paid Nov 2/);
  assert.doesNotMatch(html, /Add a payout method/);
  const held = renderToStaticMarkup(h(HostEarningsView, { stays: stays_, payouts: hostPayouts([source("b", "2026-11-01")], "2026-12-09", false), hasPayoutMethod: false, payoutMethodHref: "/profile/payments" }));
  assert.match(held, /Add a payout method to get paid\.<\/p><a class="vac-button vac-primary" href="\/profile\/payments">Add payout method<\/a>/);
  assert.match(held, /data-status="held">On hold</);
  const empty = renderToStaticMarkup(h(HostEarningsView, { stays: stays_, payouts: [], hasPayoutMethod: true, payoutMethodHref: "/profile/payments" }));
  assert.match(empty, /No earnings yet/);
});

test("trip details show the payment, and a canceled stay its refund", () => {
  const booking = { id: "b", stay, dateLabel: "Dec 20 – Dec 23", guestsLabel: "2 guests", status: "confirmed", payment: { amountLabel: "$1,065", cardLabel: "Visa ending in 4242", refunded: false } };
  const html = renderToStaticMarkup(h(TripDetailsView, { booking, hostName: "Woody" }));
  assert.match(html, /<dt>Paid<\/dt><dd>\$1,065<\/dd>.*<dt>Payment method<\/dt><dd>Visa ending in 4242<\/dd>/);
  const canceled = renderToStaticMarkup(h(TripDetailsView, { booking: { ...booking, status: "canceled", payment: { ...booking.payment, refunded: true } } }));
  assert.match(canceled, /<dt>Refunded<\/dt><dd>\$1,065<\/dd>/);
  assert.doesNotMatch(renderToStaticMarkup(h(TripDetailsView, { booking: { ...booking, payment: undefined }, hostName: "Woody" })), /Payment method/);
});

test("saved changes confirm with a temporary cobalt check; the live region is always there", async () => {
  const { saveStatusMs, SaveStatus } = await import("../dist/Account.js");
  assert.equal(saveStatusMs, 4000);
  assert.match(renderToStaticMarkup(h(SaveStatus, { message: "Payout method added" })), /<p class="twig-save-status" role="status"><span class="twig-verified-status"><svg[^>]*>.*<\/svg>Payout method added<\/span><\/p>/);
  assert.equal(renderToStaticMarkup(h(SaveStatus, { message: null })), '<p class="twig-save-status" role="status"></p>');
  const html = renderToStaticMarkup(h(PaymentsView, { holder: "Woody", payments: [], payout: { method: null, onAdd: () => true, onRemove: () => true } }));
  assert.match(html, /<fieldset><legend>Payment method<\/legend>.*<fieldset><legend>Payment history<\/legend>.*<fieldset><legend>Payout method<\/legend>/, "sections use the settings panels");
});

test("confirm actions use the cobalt primary button", async () => {
  const source = (await import("node:fs")).readFileSync(new URL("../src/Account.tsx", import.meta.url), "utf8");
  assert.match(source, /className="vac-button vac-primary"[^\n]{0,120}>Confirm cancellation</);
});
