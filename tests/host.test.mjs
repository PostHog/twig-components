import assert from "node:assert/strict";
import { test } from "node:test";
import { stays } from "../dist/catalog.js";
import {
  blockedRuns,
  datesBetween,
  catalogListing,
  hostAmenityOptions,
  hostListing,
  hostReducer,
  hostStays,
  initialHostState,
  listingDraft,
  parseHostState,
  reservedNights,
  validateListingDraft,
} from "../dist/host.js";

const stay = stays[0];
const signedIn = hostReducer(initialHostState, { type: "login" });

test("Woody hosts only the Adiron-shack", () => {
  assert.deepEqual(hostStays("woodrow-sparks").map((item) => item.id), ["stay-01"]);
});

test("signed-out hosts cannot change listings or the calendar", () => {
  const listing = { ...catalogListing(stay), nightlyRate: 300 };
  assert.equal(hostReducer(initialHostState, { type: "save-listing", stayId: stay.id, listing }), initialHostState);
  assert.equal(hostReducer(initialHostState, { type: "set-blocked-dates", stayId: stay.id, dates: ["2027-01-02"], blocked: true }), initialHostState);
});

test("a saved edit replaces the catalog listing until it is reset", () => {
  const listing = { ...catalogListing(stay), nightlyRate: 300 };
  const saved = hostReducer(signedIn, { type: "save-listing", stayId: stay.id, listing });
  assert.equal(hostListing(saved, stay).nightlyRate, 300);
  assert.equal(stay.nightlyRate, 355, "the shared catalog is unchanged");
  const reset = hostReducer(saved, { type: "reset-listing", stayId: stay.id });
  assert.deepEqual(hostListing(reset, stay), catalogListing(stay));
  assert.deepEqual(reset.listings, {});
});

test("saving the catalog values stores no edit", () => {
  const saved = hostReducer(signedIn, { type: "save-listing", stayId: stay.id, listing: catalogListing(stay) });
  assert.deepEqual(saved.listings, {});
});

test("saving a selection blocks or opens those days and keeps dates sorted", () => {
  let state = hostReducer(signedIn, { type: "set-blocked-dates", stayId: stay.id, dates: ["2027-01-05", "2027-01-02"], blocked: true });
  assert.deepEqual(state.blockedDates[stay.id], ["2027-01-02", "2027-01-05"]);
  const again = hostReducer(state, { type: "set-blocked-dates", stayId: stay.id, dates: ["2027-01-02"], blocked: true });
  assert.equal(again, state, "blocking blocked days changes nothing");
  state = hostReducer(state, { type: "set-blocked-dates", stayId: stay.id, dates: ["2027-01-02", "2027-01-03"], blocked: false });
  assert.deepEqual(state.blockedDates[stay.id], ["2027-01-05"]);
  state = hostReducer(state, { type: "set-blocked-dates", stayId: stay.id, dates: ["2027-01-05"], blocked: false });
  assert.deepEqual(state.blockedDates, {});
  assert.equal(hostReducer(signedIn, { type: "set-blocked-dates", stayId: stay.id, dates: ["2027-02-30"], blocked: true }), signedIn);
  assert.equal(hostReducer(signedIn, { type: "set-blocked-dates", stayId: "missing", dates: ["2027-01-02"], blocked: true }), signedIn);
});

test("ranges include both ends, and blocked days group into runs from today on", () => {
  assert.deepEqual(datesBetween("2027-01-03", "2027-01-01"), ["2027-01-01", "2027-01-02", "2027-01-03"]);
  assert.deepEqual(datesBetween("2027-01-01", "bad"), []);
  const runs = blockedRuns(["2027-01-06", "2026-12-30", "2027-01-02", "2027-01-03", "2027-01-05"], "2027-01-01");
  assert.deepEqual(runs.map((run) => [run.start, run.end, run.dates.length]), [["2027-01-02", "2027-01-03", 2], ["2027-01-05", "2027-01-06", 2]]);
});

test("listing validation explains each invalid field", () => {
  const { errors, listing } = validateListingDraft({ title: " ", description: "", nightlyRate: "12.50", capacity: "0", amenities: [] });
  assert.equal(listing, null);
  assert.deepEqual(Object.keys(errors).sort(), ["capacity", "description", "nightlyRate", "title"]);
  assert.equal(validateListingDraft({ ...listingDraft(catalogListing(stay)), nightlyRate: "10000" }).errors.nightlyRate !== undefined, true);
});

test("validation trims text and keeps only catalog amenities", () => {
  const draft = { ...listingDraft(catalogListing(stay)), title: "  Adiron-shack  ", amenities: ["Grill", "Hot tub"] };
  const { listing } = validateListingDraft(draft);
  assert.equal(listing?.title, "Adiron-shack");
  assert.deepEqual(listing?.amenities, ["Grill"]);
  assert.ok(hostAmenityOptions().includes("Beach access"));
});

test("reserved nights run from check-in to the night before check-out", () => {
  assert.deepEqual(reservedNights([
    { checkIn: "2027-01-30", checkOut: "2027-02-02" },
    { checkIn: "2027-02-01", checkOut: "2027-02-03" },
    { checkIn: "bad", checkOut: "2027-02-03" },
  ]), ["2027-01-30", "2027-01-31", "2027-02-01", "2027-02-02"]);
});

test("stored host state is parsed defensively", () => {
  assert.equal(parseHostState(null), initialHostState);
  assert.equal(parseHostState("not json"), initialHostState);
  assert.equal(parseHostState(JSON.stringify({ version: 2, signedIn: true })), initialHostState);
  const parsed = parseHostState(JSON.stringify({
    version: 1,
    signedIn: true,
    listings: {
      [stay.id]: { ...catalogListing(stay), nightlyRate: 280 },
      "stay-02": { title: "", description: "x", nightlyRate: 1, capacity: 1, amenities: [] },
      unknown: catalogListing(stay),
    },
    blockedDates: { [stay.id]: ["2027-01-03", "2027-01-03", "2027-13-01", 4, "2027-01-01"], unknown: ["2027-01-01"] },
  }));
  assert.equal(parsed.signedIn, true);
  assert.deepEqual(Object.keys(parsed.listings), [stay.id]);
  assert.equal(parsed.listings[stay.id].nightlyRate, 280);
  assert.deepEqual(parsed.blockedDates, { [stay.id]: ["2027-01-01", "2027-01-03"] });
  assert.deepEqual(parsed.verification, { status: "unverified" }, "older saves read as unverified");
  assert.deepEqual(parseHostState(JSON.stringify({ version: 1, verification: { status: "verified", idType: "passport" } })).verification, { status: "verified", idType: "passport" });
  assert.deepEqual(parseHostState(JSON.stringify({ version: 1, verification: { status: "verified", idType: "library-card" } })).verification, { status: "unverified" });
});

test("a passed check verifies the signed-in host, and reset clears it", () => {
  assert.equal(hostReducer(initialHostState, { type: "verify-identity", idType: "passport" }), initialHostState, "signed-out hosts can't verify");
  const signedIn = hostReducer(initialHostState, { type: "login" });
  const verified = hostReducer(signedIn, { type: "verify-identity", idType: "drivers-license" });
  assert.deepEqual(verified.verification, { status: "verified", idType: "drivers-license" });
  assert.equal(hostReducer(verified, { type: "verify-identity", idType: "drivers-license" }), verified);
  assert.equal(hostReducer(signedIn, { type: "verify-identity", idType: "library-card" }), signedIn);
  assert.deepEqual(hostReducer(verified, { type: "reset-identity" }).verification, { status: "unverified" });
});

test("verification steps through ID type, sample photos, and review; verified hosts see their status", async () => {
  const { createElement: h } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { HostVerificationView, HostVerifiedMarker, HostProfileView } = await import("../dist/Hosting.js");
  const { ProfileOverview, AccountSettingsView } = await import("../dist/Account.js");
  const start = renderToStaticMarkup(h(HostVerificationView, { verification: { status: "unverified" }, returnHref: "/profile/settings", onSubmit: () => "verified" }));
  assert.match(start, /<h1[^>]*>Verify your identity<\/h1>/);
  assert.match(start, /Step 1 of 3/);
  assert.match(start, /<legend>Choose an ID<\/legend>/);
  for (const label of ["Passport", "Driver’s license", "ID card"]) assert.match(start, new RegExp(`<strong>${label}</strong>`));
  assert.match(start, /<button type="submit"[^>]*disabled=""[^>]*>Continue<\/button>/, "Continue waits for an ID type");
  assert.match(start, />Cancel<\/button>/);
  assert.doesNotMatch(start, /type="file"/, "no real photos are collected");

  const done = renderToStaticMarkup(h(HostVerificationView, { verification: { status: "verified", idType: "id-card" }, returnHref: "/profile/settings", onSubmit: () => "verified" }));
  assert.match(done, /<h1[^>]*>Identity verified<\/h1>/);
  assert.doesNotMatch(done, /<dl/, "the verified screen is just the title and Done");
  assert.match(done, /<a class="vac-button vac-primary[^"]*" href="\/profile\/settings">Done<\/a>/);
  assert.doesNotMatch(done, /<form/);

  const profile = { displayName: "Woody", email: "woody@fakeemail.com", homeTown: "Adirondacks, New York", bio: "Hi." };
  const settings = { displayName: "Woody", email: "woody@fakeemail.com", tripReminders: true, productUpdates: false };
  const unverified = { verified: false, verifyHref: "/profile/verify" };
  const verifiedIdentity = { verified: true };
  const settingsRow = renderToStaticMarkup(h(AccountSettingsView, { value: settings, onChange() {}, onSave() {}, identity: unverified }));
  assert.match(settingsRow, /<dt>Identity verification<\/dt><dd class="twig-account-identity-row"><span>Not verified<\/span><a class="vac-text-button" href="\/profile\/verify">Verify<\/a>/);
  assert.match(renderToStaticMarkup(h(AccountSettingsView, { value: settings, onChange() {}, onSave() {}, identity: verifiedIdentity })), /<dd class="twig-account-identity-row"><span class="twig-verified-status"><svg[^>]*>.*<\/svg>Verified<\/span><\/dd>/);
  assert.doesNotMatch(renderToStaticMarkup(h(AccountSettingsView, { value: settings, onChange() {}, onSave() {} })), /Identity verification/, "accounts without verification show no row");
  const ownProfile = renderToStaticMarkup(h(ProfileOverview, { profile, roleLabel: "Twig host", identity: unverified }));
  assert.match(ownProfile, />Twig host<\/span>/);
  assert.match(ownProfile, /<dt>Identity verification<\/dt><dd><a class="vac-button vac-primary twig-profile-verify" href="\/profile\/verify">Verify your identity<\/a>/);
  assert.match(renderToStaticMarkup(h(ProfileOverview, { profile, identity: verifiedIdentity })), /<dt>Identity verification<\/dt><dd><span class="twig-verified-status"><svg[^>]*>.*<\/svg>Verified<\/span>/);
  assert.match(renderToStaticMarkup(h(ProfileOverview, { profile })), />Twig traveler<\/span>/);

  const publicProfile = renderToStaticMarkup(h(HostProfileView, { name: "Woody", species: "Pileated woodpecker", biography: "Hi.", verified: true }, h("p", null, "cards")));
  assert.match(publicProfile, /<h1[^>]*>Woody<\/h1>/);
  assert.match(publicProfile, /Identity verification.*Verified/);
  assert.match(publicProfile, /<h2[^>]*>Woody’s stays<\/h2><p>cards<\/p>/);
  assert.doesNotMatch(renderToStaticMarkup(h(HostProfileView, { name: "Dolores" })), /Identity verification/, "unverified hosts show no confirmed information");
  assert.match(renderToStaticMarkup(h(HostVerifiedMarker)), /<p class="twig-host-verified"><svg[^>]*>.*<\/svg>Identity verified<\/p>/);
});

test("host views render reservations, the empty state, and calendar states", async () => {
  const { createElement: h } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { HostReservationsView, HostListingEditor, AvailabilityCalendar, HostCalendarView, HostStayPicker } = await import("../dist/Hosting.js");
  const listing = catalogListing(stay);
  const other = stays.find((item) => item.id !== stay.id);
  const base = { stays: [{ stay, title: "Renamed shack" }, { stay: other, title: other.title }], renderImage: () => null, calendarHref: "/hosting/calendar" };

  const empty = renderToStaticMarkup(h(HostReservationsView, { ...base, reservations: [] }));
  assert.match(empty, /<h1[^>]*>Reservations<\/h1>/);
  assert.match(empty, /No upcoming reservations/);

  const booked = renderToStaticMarkup(h(HostReservationsView, { ...base, reservations: [
    { id: "b1", stayId: stay.id, guestName: "Edgar Hogg", checkIn: "2027-01-02", checkOut: "2027-01-04", guests: 2 },
    { id: "b2", stayId: other.id, guestName: "Edgar Hogg", checkIn: "2027-02-02", checkOut: "2027-02-04", guests: 1 },
    { id: "b3", stayId: "not-yours", guestName: "Someone", checkIn: "2027-03-02", checkOut: "2027-03-04", guests: 1 },
  ] }));
  assert.match(booked, /Edgar Hogg/);
  assert.match(booked, /<p>Renamed shack<\/p>/, "each card names its own stay");
  assert.match(booked, new RegExp(`<p>${other.title.replaceAll("'", "&#x27;").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}</p>`));
  assert.doesNotMatch(booked, /Someone/, "reservations at other hosts' stays are left out");

  const single = renderToStaticMarkup(h(HostStayPicker, { stays: base.stays.slice(0, 1), value: stay.id, onChange: () => {} }));
  assert.equal(single, "", "one stay shows no picker");
  const picker = renderToStaticMarkup(h(HostStayPicker, { stays: base.stays, value: other.id, onChange: () => {} }));
  assert.match(picker, /<label[^>]*>Stay<\/label><select/);
  assert.match(picker, new RegExp(`<option value="${other.id}" selected="">`));
  assert.match(booked, /Jan 2, 2027 – Jan 4, 2027/);
  assert.doesNotMatch(booked, /No upcoming reservations/);

  const editor = renderToStaticMarkup(h(HostListingEditor, { stay, listing, original: listing, amenityOptions: hostAmenityOptions(), onSave() {}, onReset() {}, saveError: "This browser blocked local storage." }));
  assert.match(editor, /role="alert"/);
  assert.match(editor, /Save changes<\/button>|Try again<\/button>/);
  assert.doesNotMatch(editor, /Reset to original/, "an unedited listing has nothing to reset");
  assert.match(editor, /<legend>Details<\/legend>.*<legend>Basics<\/legend>.*>Guests<\/label>.*<legend>Pricing<\/legend>.*>Nightly rate \(USD\)<\/label>.*<legend>Amenities<\/legend>/s, "guests sit in Basics, the rate in Pricing");
  assert.doesNotMatch(editor, /Price and guests/);

  const calendar = renderToStaticMarkup(h(AvailabilityCalendar, { minDate: "2027-01-01", blockedDates: ["2027-01-05"], bookedDates: ["2027-01-10"], onSave() {} }));
  assert.match(calendar, /data-date="2027-01-05"[^>]*aria-pressed="true"/);
  assert.match(calendar, /data-date="2027-01-10"[^>]*disabled=""[^>]*aria-label="Sunday, January 10, 2027, booked"/);
  assert.match(renderToStaticMarkup(h(HostCalendarView, { listingTitle: "Adiron-shack", minDate: "2027-01-01", blockedDates: [], bookedDates: [], onSave() {} })), /<h2>Adiron-shack<\/h2><p class="twig-account-muted">Select a day or range to block it\.<\/p>/);
  const counted = renderToStaticMarkup(h(AvailabilityCalendar, { minDate: "2027-01-03", blockedDates: ["2027-01-01", "2027-01-05", "2027-01-06"], bookedDates: ["2027-01-02", "2027-01-10"], onSave() {} }));
  assert.match(counted, /Blocked \(<!-- -->2<!-- -->\)|Blocked \(2\)/);
  assert.match(counted, /Booked \(<!-- -->1<!-- -->\)|Booked \(1\)/);
  assert.match(counted, /class="twig-save-status twig-calendar-status" role="status"><\/p>/);
  assert.equal((calendar.match(/tabindex="0"/gi) ?? []).length, 1, "one day is in the tab order");
  assert.match(counted, /<h3[^>]*>Blocked dates<\/h3>/);
  assert.match(counted, /<strong>Jan 5 – Jan 6<\/strong><small>2 days<\/small><\/span><span class="twig-host-block-actions"><button[^>]*aria-label="Edit block Jan 5 – Jan 6"[^>]*>Edit<\/button><button[^>]*aria-label="Remove block Jan 5 – Jan 6"/);
  assert.doesNotMatch(counted, /<strong>Jan 1/, "past blocks are not listed");
  assert.doesNotMatch(counted, /type="submit"/, "the Save panel waits for a selection");
  assert.match(renderToStaticMarkup(h(AvailabilityCalendar, { minDate: "2027-01-01", blockedDates: [], bookedDates: [], onSave() {} })), /No blocked dates\./);
  const withAvailability = renderToStaticMarkup(h(HostListingEditor, { stay, listing, original: listing, amenityOptions: hostAmenityOptions(), onSave() {}, onReset() {}, availability: { blockedDays: 3, calendarHref: "/hosting/calendar" } }));
  assert.match(withAvailability, /<legend>Availability<\/legend>[\s\S]*Blocked days<\/dt><dd>3<\/dd>[\s\S]*href="\/hosting\/calendar"[^>]*>Open calendar<\/a>/);
});

test("formatting-only listing edits leave Save disabled and Reset available", async (t) => {
  const { JSDOM } = await import("jsdom");
  const dom = new JSDOM('<!doctype html><div id="root"></div>');
  const globals = { window: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true };
  const previous = new Map(Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  }
  const { act, createElement } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { HostListingEditor } = await import("../dist/Hosting.js");
  const root = createRoot(document.getElementById("root"));
  t.after(async () => {
    await act(() => root.unmount());
    dom.window.close();
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });

  const original = catalogListing(stay);
  const listing = { ...original, title: "Cabin", nightlyRate: 100 };
  const saves = [];
  await act(() => root.render(createElement(HostListingEditor, {
    stay, listing, original, amenityOptions: hostAmenityOptions(),
    onSave: (value) => saves.push(value),
    onReset() {},
  })));

  const save = document.querySelector('button[type="submit"]');
  const reset = () => document.querySelector(".twig-account-settings-actions button[type=button]");
  const valueSetter = Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value").set;
  async function update(field, value) {
    const input = document.querySelector(`input[id$="-${field}"]`);
    await act(() => {
      valueSetter.call(input, value);
      input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    });
    assert.equal(input.value, value);
  }

  await update("title", "Cabin ");
  await update("nightlyRate", "0100");
  assert.equal(save.disabled, true);
  assert.equal(reset()?.textContent, "Reset to original");
  assert.deepEqual(saves, []);

  await update("title", "Updated cabin");
  assert.equal(save.disabled, false);
  await act(() => save.click());
  assert.deepEqual(saves, [{ ...listing, title: "Updated cabin", amenities: hostAmenityOptions().filter((amenity) => listing.amenities.includes(amenity)) }]);
});
