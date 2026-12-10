import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  initialSupportState,
  newSupportCase,
  openingReply,
  parseSupportState,
  supportReducer,
  supportReply,
  supportReplyDelayMs,
  caseLabel,
} from "../dist/support.js";
import { SupportEscalation } from "../dist/SupportViews.js";

const ai = [{ input: "My refund hasn't arrived", output: "Refunds take 5–10 days." }, { input: "", output: "" }];

test("opening a case keeps the AI chat and queues Robin's first reply", () => {
  const action = newSupportCase("case-1", { topic: "payment", details: "  It's been two weeks  " }, ai, initialSupportState, 1000);
  const state = supportReducer(initialSupportState, action);
  assert.equal(state.cases.length, 1);
  assert.equal(caseLabel(state.cases[0]), "Case 1041");
  assert.deepEqual(state.cases[0].aiChat, [ai[0]]);
  const [details, opening] = state.conversation.threads["case-1"];
  assert.equal(details.body, "It's been two weeks");
  assert.equal(opening.from, "them");
  assert.equal(opening.at, 1000 + supportReplyDelayMs);
  assert.equal(opening.body, openingReply("payment"));
  assert.equal(supportReducer(state, action), state, "the same case opens once");
  const next = supportReducer(state, newSupportCase("case-2", { topic: "other", details: "" }, [], state, 2000));
  assert.equal(next.cases[1].number, 1042);
  assert.equal(next.conversation.threads["case-2"].length, 1, "no empty details message");
});

test("messages only reach existing cases, and replies are canned", () => {
  const state = supportReducer(initialSupportState, newSupportCase("case-1", { topic: "booking", details: "" }, [], initialSupportState, 0));
  const send = (threadId) => ({ type: "send", threadId, message: { id: "m", from: "me", body: "Please cancel", at: 10 }, reply: { id: "r", from: "them", body: supportReply("Please cancel"), at: 20 } });
  assert.equal(supportReducer(state, send("nope")), state);
  assert.equal(supportReducer(state, send("case-1")).conversation.threads["case-1"].length, 3);
  assert.match(supportReply("I want a refund"), /payments team/);
  assert.match(supportReply("hmm"), /added that to your case/);
});

test("stored support state is validated", () => {
  const state = supportReducer(initialSupportState, newSupportCase("case-1", { topic: "account", details: "" }, ai, initialSupportState, 0));
  const stored = JSON.parse(JSON.stringify(state));
  assert.deepEqual(parseSupportState(stored), stored);
  assert.deepEqual(parseSupportState({ cases: [{ id: "x", topic: "bogus" }] }).cases, []);
  assert.deepEqual(parseSupportState(null), initialSupportState);
});

test("escalation asks signed-out visitors to sign in, and offers a person otherwise", () => {
  const props = { loginHref: "/login?next=%2Fsupport", bookings: [], onSubmit: () => null };
  assert.match(renderToStaticMarkup(h(SupportEscalation, { ...props, signedIn: false })), /href="\/login\?next=%2Fsupport"[^>]*>Sign in to talk to a person</);
  assert.match(renderToStaticMarkup(h(SupportEscalation, { ...props, signedIn: true })), /<button type="button" class="vac-button">Talk to a person<\/button>/);
});
