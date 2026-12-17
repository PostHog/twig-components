import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { stays } from "../dist/catalog.js";
import { hostPayouts } from "../dist/payments.js";
import { hostReducer, initialHostState, parseHostState } from "../dist/host.js";
import {
  claimDecisionDue,
  claimOutcome,
  claimReimbursements,
  claimReviewMs,
  claimableReservations,
  coverName,
  isProtectionClaim,
  newClaim,
  parseClaimAmount,
  recentGuestStays,
} from "../dist/protection.js";
import { HostClaimView, HostProtectionView } from "../dist/ProtectionViews.js";
import { CheckoutView, HostEarningsView } from "../dist/PaymentViews.js";
import { TripDetailsView } from "../dist/Account.js";

const stay = stays[0];
const today = "2026-12-09";
const summaries = [{ stay, title: "Adiron-shack" }];
const recent = recentGuestStays(stay.id, today);
const input = (overrides = {}) => ({ reservation: recent[0], category: "furniture", amountCents: 45000, note: "  Chair leg  ", photos: 2, ...overrides });

test("claim amounts are whole dollars up to the damage cover", () => {
  assert.deepEqual(parseClaimAmount("$1,250"), { cents: 125000 });
  assert.deepEqual(parseClaimAmount(""), { error: "Enter an amount." });
  assert.deepEqual(parseClaimAmount("12.50"), { error: "Enter a whole dollar amount." });
  assert.deepEqual(parseClaimAmount("0"), { error: "Enter at least $1." });
  assert.deepEqual(parseClaimAmount("3000000"), { cents: 300000000 });
  assert.deepEqual(parseClaimAmount("3000001"), { error: "Enter an amount up to $3,000,000." });
});

test("only stays that started and ended in the last 14 days can be claimed, once", () => {
  const future = { id: "future", stayId: stay.id, guestName: "Edgar", checkIn: "2026-12-20", checkOut: "2026-12-23" };
  const old = { id: "old", stayId: stay.id, guestName: "Old", checkIn: "2026-11-01", checkOut: "2026-11-04" };
  const ids = (list) => claimableReservations(list, [], today).map((item) => item.id);
  assert.deepEqual(ids([future, old, ...recent]), recent.map((item) => item.id));
  const claim = newClaim("c1", input(), today, 0);
  assert.deepEqual(claimableReservations(recent, [claim], today).map((item) => item.id), [recent[1].id]);
});

test("claims are reviewed, then approved or declined, and pay out when approved", () => {
  const claim = newClaim("c1", input(), today, 1000);
  assert.equal(claim.note, "Chair leg");
  assert.equal(claim.status, "review");
  assert.equal(isProtectionClaim(claim), true);
  assert.equal(isProtectionClaim({ ...claim, photos: 0 }), false);
  for (const field of ["checkIn", "checkOut", "filedOn", "decidedOn"]) {
    assert.equal(isProtectionClaim({ ...claim, [field]: "2026-02-30" }), false, field);
  }
  assert.equal(claimDecisionDue(claim, 1000 + claimReviewMs + 1), 0);
  assert.equal(claimOutcome(claim), "approved");
  assert.equal(claimOutcome({ amountCents: 2_000_000 }), "declined");

  let state = hostReducer({ ...initialHostState, signedIn: true }, { type: "file-claim", claim });
  assert.equal(state.claims.length, 1);
  assert.equal(hostReducer(state, { type: "file-claim", claim: { ...claim, id: "c2" } }), state, "one claim per reservation");
  state = hostReducer(state, { type: "decide-claim", claimId: "c1", status: "approved", decidedOn: today });
  assert.equal(state.claims[0].status, "approved");
  assert.equal(hostReducer(state, { type: "decide-claim", claimId: "c1", status: "declined", decidedOn: today }), state);
  assert.deepEqual(parseHostState(JSON.stringify(state)).claims, state.claims);
  assert.deepEqual(parseHostState(JSON.stringify({ ...state, claims: [{ id: "bad" }] })).claims, []);

  const [payout] = hostPayouts(claimReimbursements(state.claims), today, true);
  assert.equal(payout.kind, "reimbursement");
  assert.equal(payout.status, "paid");
  assert.equal(payout.amountCents, 45000);
  const earnings = renderToStaticMarkup(h(HostEarningsView, { stays: summaries, payouts: [payout], hasPayoutMethod: true, payoutMethodHref: "/profile/payments" }));
  assert.match(earnings, /<strong>Damage reimbursement<\/strong><span>Adiron-shack, Pip<\/span>/);
});

test("the Protection page shows coverage, claims and the claim action", () => {
  const claims = [{ ...newClaim("c1", input(), today, 0), status: "approved", decidedOn: today }];
  const markup = renderToStaticMarkup(h(HostProtectionView, { stays: summaries, claims, claimHref: "/hosting/protection/claim" }));
  assert.match(markup, /<h1[^>]*>Sticks &amp; Stones Coverage<\/h1>/);
  assert.match(markup, /<legend>Coverage<\/legend>/);
  assert.match(markup, /Damage protection<\/dt><dd>Up to \$3,000,000/);
  assert.match(markup, /Liability insurance<\/dt><dd>Up to \$1,000,000/);
  assert.match(markup, /<strong>Furniture<\/strong><span>Adiron-shack, Pip<\/span>/);
  assert.match(markup, /data-status="approved">Approved Dec 9</);
  assert.match(markup, /href="\/hosting\/protection\/claim"[^>]*>File a damage claim/);
  assert.doesNotMatch(markup, / · /);
  const empty = renderToStaticMarkup(h(HostProtectionView, { stays: summaries, claims: [] }));
  assert.match(empty, /No claims yet\./);
  assert.doesNotMatch(empty, /File a damage claim/);
});

test("the claim flow starts by choosing a recent stay", () => {
  const markup = renderToStaticMarkup(h(HostClaimView, { stays: summaries, reservations: recent, onSubmit: () => "filed", returnHref: "/hosting/protection" }));
  assert.match(markup, /<h1[^>]*>File a damage claim<\/h1>/);
  assert.match(markup, /Step 1 of 4/);
  assert.match(markup, /<legend>Choose a stay<\/legend>/);
  assert.match(markup, /<strong>Pip<\/strong><small>Adiron-shack, Dec 3 – Dec 6<\/small>/);
  assert.match(markup, /<button type="submit" class="vac-button vac-primary" disabled="">Continue/);
});

test("guests see Sticks & Stones on checkout and paid trips", () => {
  assert.equal(coverName, "Sticks & Stones Coverage");
  const checkout = renderToStaticMarkup(h(CheckoutView, {
    stay, stayTitle: "Adiron-shack", renderImage: () => null, dateLabel: "Feb 1 – Feb 3", guestsLabel: "1 guest",
    lines: [], totalCents: 71000, holder: "Edgar", onPay: () => undefined, backHref: "/stays/stay-01",
  }));
  assert.match(checkout, /<legend>Sticks &amp; Stones Coverage<\/legend>/);
  assert.match(checkout, /Free\. We’ll rebook or refund you if:<\/p>/);
  assert.match(checkout, /<ul class="twig-cover-list">/);
  for (const item of ["Your host cancels", "You can’t check in", "The stay isn’t as listed"]) assert.match(checkout, new RegExp(`</svg>${item}</li>`));
  assert.doesNotMatch(checkout, /Rebook or refund/);
  const booking = { id: "b", stay, dateLabel: "Feb 1 – Feb 3", guestsLabel: "1 guest", status: "confirmed", statusLabel: "Confirmed", payment: { amountLabel: "$710", cardLabel: "Visa ending in 4242", refunded: false } };
  const trip = renderToStaticMarkup(h(TripDetailsView, { booking, hostName: "Woody", onClose: () => undefined }));
  assert.match(trip, /<dt>Protection<\/dt><dd>Sticks &amp; Stones Coverage<\/dd>/);
});
