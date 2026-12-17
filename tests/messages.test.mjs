import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { stays } from "../dist/catalog.js";
import {
  cannedReply,
  initialMessagesState,
  isUnread,
  messageBody,
  messagesReducer,
  nextReplyAt,
  parseMessagesState,
  replyDelayMs,
  visibleMessages,
} from "../dist/messages.js";
import { ConversationView, InboxView } from "../dist/MessageViews.js";
import { TripDetailsView } from "../dist/Account.js";
import { HostReservationsView } from "../dist/Hosting.js";

const send = (state, threadId, body, at) => messagesReducer(state, {
  type: "send",
  threadId,
  message: { id: `m${at}`, from: "me", body, at },
  reply: { id: `r${at}`, from: "them", body: cannedReply(body, "host"), at: at + replyDelayMs },
});

test("every reply is canned and matches what was asked", () => {
  assert.match(cannedReply("What time is check-in?", "host"), /Check-in is from 3 pm/);
  assert.match(cannedReply("Is there wifi?", "host"), /wifi details/);
  assert.match(cannedReply("Hello!", "host"), /Thanks for your message/);
  assert.match(cannedReply("What time do you arrive?", "guest"), /arrive around 4 pm/);
  assert.equal(cannedReply("See you", "guest"), "Thanks for letting me know!");
});

test("drafts are trimmed and limited", () => {
  assert.equal(messageBody("  Hi  "), "Hi");
  assert.equal(messageBody("   "), null);
  assert.equal(messageBody("x".repeat(1001)), null);
});

test("a reply shows after its delay, then the conversation is unread until opened", () => {
  let state = send(initialMessagesState, "trip-1", "Is there parking?", 1000);
  assert.equal(state.threads["trip-1"].length, 2);
  assert.deepEqual(visibleMessages(state.threads["trip-1"], 1001).map((item) => item.from), ["me"]);
  assert.equal(nextReplyAt(state.threads["trip-1"], 1001), 1000 + replyDelayMs);
  assert.equal(isUnread(state, "trip-1", 1001), false);
  const later = 1000 + replyDelayMs;
  assert.deepEqual(visibleMessages(state.threads["trip-1"], later).map((item) => item.from), ["me", "them"]);
  assert.equal(nextReplyAt(state.threads["trip-1"], later), null);
  assert.equal(isUnread(state, "trip-1", later), true);
  state = messagesReducer(state, { type: "read", threadId: "trip-1", at: later });
  assert.equal(isUnread(state, "trip-1", later), false);
  assert.equal(send(state, "trip-1", "Is there parking?", 1000), state, "no duplicate messages");
  assert.deepEqual(parseMessagesState(JSON.parse(JSON.stringify(state))), state);
  assert.deepEqual(parseMessagesState({ threads: { x: [{ id: "bad" }] }, readAt: { x: "no" } }), initialMessagesState);
});

test("the inbox lists one conversation per booking, with unread marked", () => {
  const threads = [
    { id: "a", href: "/profile/messages/trip-a", name: "Woody", context: "Adiron-shack, Dec 20 – Dec 23", preview: "Thanks for your message!", at: Date.now(), unread: true },
    { id: "b", href: "/profile/messages/trip-b", name: "Dolores", context: "Flamingo’s Envy, Jan 10 – Jan 14", preview: "Booking confirmed", unread: false },
  ];
  const markup = renderToStaticMarkup(h(InboxView, { threads, legend: "Your trips", emptyText: "Messages appear here after you book." }));
  assert.match(markup, /<h1[^>]*>Messages<\/h1>/);
  assert.match(markup, /<legend>Your trips<\/legend>/);
  assert.match(markup, /href="\/profile\/messages\/trip-a" data-unread="true"/);
  assert.match(markup, /class="vac-sr-only">, unread</);
  assert.equal(markup.match(/twig-inbox-unread/g).length, 1);
  assert.doesNotMatch(markup, / · /);
  const empty = renderToStaticMarkup(h(InboxView, { threads: [], legend: "Guests", emptyText: "Messages appear here after guests book." }));
  assert.match(empty, /No messages yet/);
  assert.match(empty, /after guests book/);
});

test("a conversation shows notes and messages in order, typing, and a reply box", () => {
  const entries = [
    { kind: "message", id: "2", mine: false, author: "Woody", body: "Check-in is from 3 pm.", at: 3000 },
    { kind: "note", id: "n", text: "Booking confirmed", at: 1000 },
    { kind: "message", id: "1", mine: true, author: "Edgar", body: "What time is check-in?", at: 2000 },
  ];
  const markup = renderToStaticMarkup(h(ConversationView, { name: "Woody", context: "Adiron-shack, Dec 20 – Dec 23", entries, typing: true, onSend: () => true, backHref: "/profile/messages" }));
  assert.match(markup, /← Back/);
  assert.match(markup, /<h1[^>]*>Woody<\/h1><p class="twig-account-muted">Adiron-shack, Dec 20 – Dec 23<\/p>/);
  const order = ["Booking confirmed", "What time is check-in?", "Check-in is from 3 pm."].map((text) => markup.indexOf(text));
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  assert.match(markup, /data-mine="true"><span class="twig-chat-meta"><strong>You<\/strong>/);
  assert.match(markup, /Woody is typing…/);
  assert.match(markup, /<label[^>]*>Message Woody<\/label>/);
  assert.match(markup, /<button type="submit" class="vac-button vac-primary">Send/);
});

test("Message host and Message guest open the conversation", () => {
  const stay = stays[0];
  const booking = { id: "b", stay, dateLabel: "Dec 20 – Dec 23", guestsLabel: "2 guests", status: "confirmed" };
  const trip = renderToStaticMarkup(h(TripDetailsView, { booking, hostName: "Woody", messageHref: "/profile/messages/trip-b" }));
  assert.match(trip, /href="\/profile\/messages\/trip-b"[^>]*>Message host</);
  assert.doesNotMatch(renderToStaticMarkup(h(TripDetailsView, { booking, hostName: "Woody" })), /Message host/);
  const reservations = renderToStaticMarkup(h(HostReservationsView, {
    stays: [{ stay, title: "Adiron-shack" }],
    reservations: [{ id: "b", stayId: stay.id, guestName: "Edgar", checkIn: "2026-12-20", checkOut: "2026-12-23", guests: 2 }],
    renderImage: () => null,
    calendarHref: "/hosting/calendar",
    messageHref: (reservation) => `/hosting/messages/guest-${reservation.id}`,
  }));
  assert.match(reservations, /href="\/hosting\/messages\/guest-b"[^>]*>Message guest</);
});

