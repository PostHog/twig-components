/**
 * Simulated messaging between travelers and hosts. Conversations open only after a booking.
 * Every reply is canned and nothing leaves the browser.
 */

export const messageLimits = { bodyLength: 1000 } as const;

/** How long the other person takes to "reply", so the typing line shows. */
export const replyDelayMs = 2500;

export type MessageAuthor = "me" | "them";

export type ChatMessage = {
  id: string;
  from: MessageAuthor;
  body: string;
  /** When the message is sent, in ms. A canned reply is stored with a future time and shows once it passes. */
  at: number;
};

export type MessagesState = {
  version: 1;
  threads: Readonly<Record<string, readonly ChatMessage[]>>;
  /** When each conversation was last open, in ms. */
  readAt: Readonly<Record<string, number>>;
};

export const initialMessagesState: MessagesState = { version: 1, threads: {}, readAt: {} };

export type MessagesAction =
  | { type: "send"; threadId: string; message: ChatMessage; reply: ChatMessage }
  | { type: "read"; threadId: string; at: number };

/** Hosts reply as hosts; when a host writes, the guest replies. */
export type ReplyRole = "host" | "guest";

const hostReplies: readonly [RegExp, string][] = [
  [/check.?in|arriv|key|code|door|early/i, "Check-in is from 3 pm. I’ll send the door code the day before you arrive."],
  [/wi-?fi|internet/i, "The wifi details are in the welcome book by the door."],
  [/park|car\b/i, "There’s free parking right by the entrance."],
  [/\bpets?\b|dog|cat\b/i, "Small, well-behaved pets are welcome. Just let me know they’re coming."],
  [/cancel|refund/i, "You can cancel from Booked stays. Sticks & Stones Coverage has you covered if something goes wrong."],
  [/check.?out|late/i, "Check-out is at 11 am. Leave the keys on the kitchen table."],
];

const guestReplies: readonly [RegExp, string][] = [
  [/check.?in|arriv|key|code|door/i, "Great, we should arrive around 4 pm."],
  [/damage|broke|claim/i, "So sorry about that! Let me know what I can do."],
  [/check.?out|late/i, "Got it, we’ll be out by 11."],
];

export function cannedReply(body: string, role: ReplyRole): string {
  const match = (role === "host" ? hostReplies : guestReplies).find(([pattern]) => pattern.test(body));
  if (match) return match[1];
  return role === "host" ? "Thanks for your message! I’ll make sure everything’s ready for your stay." : "Thanks for letting me know!";
}

/** Trims a draft; returns null when it is empty or too long to send. */
export function messageBody(draft: string): string | null {
  const body = draft.trim();
  return body && body.length <= messageLimits.bodyLength ? body : null;
}

export function messagesReducer(state: MessagesState, action: MessagesAction): MessagesState {
  if (action.type === "read") {
    if ((state.readAt[action.threadId] ?? 0) >= action.at) return state;
    return { ...state, readAt: { ...state.readAt, [action.threadId]: action.at } };
  }
  const { message, reply } = action;
  if (!isChatMessage(message) || !isChatMessage(reply) || message.from !== "me" || reply.from !== "them" || reply.at < message.at) return state;
  const thread = state.threads[action.threadId] ?? [];
  if (thread.some((item) => item.id === message.id || item.id === reply.id)) return state;
  return { ...state, threads: { ...state.threads, [action.threadId]: [...thread, message, reply] } };
}

/** Messages that have been sent by `now`, oldest first. */
export function visibleMessages(messages: readonly ChatMessage[] = [], now: number): ChatMessage[] {
  return messages.filter((message) => message.at <= now).sort((a, b) => a.at - b.at);
}

/** When the next canned reply arrives, or null when none is on the way. */
export function nextReplyAt(messages: readonly ChatMessage[] = [], now: number): number | null {
  const due = messages.filter((message) => message.at > now).map((message) => message.at);
  return due.length ? Math.min(...due) : null;
}

export function isUnread(state: MessagesState, threadId: string, now: number): boolean {
  const last = visibleMessages(state.threads[threadId], now).at(-1);
  return !!last && last.from === "them" && last.at > (state.readAt[threadId] ?? 0);
}

export function isChatMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as Partial<ChatMessage>;
  return typeof message.id === "string" && !!message.id
    && (message.from === "me" || message.from === "them")
    && typeof message.body === "string" && !!message.body.trim() && message.body.length <= messageLimits.bodyLength
    && typeof message.at === "number" && Number.isFinite(message.at);
}

export function parseMessagesState(value: unknown): MessagesState {
  if (!value || typeof value !== "object") return initialMessagesState;
  const raw = value as Partial<MessagesState>;
  const threads: Record<string, ChatMessage[]> = {};
  for (const [id, messages] of Object.entries(raw.threads && typeof raw.threads === "object" ? raw.threads : {})) {
    const valid = Array.isArray(messages) ? messages.filter(isChatMessage) : [];
    if (valid.length) threads[id] = valid;
  }
  const readAt: Record<string, number> = {};
  for (const [id, at] of Object.entries(raw.readAt && typeof raw.readAt === "object" ? raw.readAt : {})) {
    if (typeof at === "number" && Number.isFinite(at)) readAt[id] = at;
  }
  return { version: 1, threads, readAt };
}
