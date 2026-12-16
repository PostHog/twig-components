/**
 * Simulated human support. The AI support agent answers first; when it can't help, the visitor
 * opens a case with Twig Support. Every reply is canned and nothing leaves the browser.
 */
import {
  initialMessagesState,
  messageLimits,
  messagesReducer,
  parseMessagesState,
  type ChatMessage,
  type MessagesAction,
  type MessagesState,
} from "./messages.js";

/** The person who answers cases. Fictional. */
export const supportAgentName = "Robin";
export const supportTeamName = "Twig Support";

/** Twig Support replies a little slower than a host, so the typing line is clear. */
export const supportReplyDelayMs = 4000;

export const supportTopics = [
  { id: "booking", label: "Booking or stay" },
  { id: "payment", label: "Payment or refund" },
  { id: "coverage", label: "Sticks & Stones Coverage" },
  { id: "account", label: "Account" },
  { id: "other", label: "Something else" },
] as const;

export type SupportTopic = (typeof supportTopics)[number]["id"];

/** One turn of the AI support chat, attached to the case so nobody has to repeat themselves. */
export type SupportChatTurn = { input: string; output: string };

export type SupportCase = {
  id: string;
  /** Shown as “Case 1042”. */
  number: number;
  topic: SupportTopic;
  /** The booking or reservation the case is about, if any. */
  bookingId?: string;
  /** The stay and dates, kept so the case reads the same after the booking changes. */
  context?: string;
  aiChat: readonly SupportChatTurn[];
  openedAt: number;
};

export type SupportState = {
  version: 1;
  cases: readonly SupportCase[];
  /** Case conversations, keyed by case id. */
  conversation: MessagesState;
};

export const initialSupportState: SupportState = { version: 1, cases: [], conversation: initialMessagesState };

export type SupportCaseInput = { topic: SupportTopic; bookingId?: string; context?: string; details: string };

export type SupportAction =
  | { type: "open"; supportCase: SupportCase; messages: readonly ChatMessage[] }
  | MessagesAction;

export function supportTopicLabel(topic: SupportTopic): string {
  return supportTopics.find((item) => item.id === topic)?.label ?? "Something else";
}

export function isSupportTopic(value: unknown): value is SupportTopic {
  return supportTopics.some((item) => item.id === value);
}

export function caseLabel(supportCase: Pick<SupportCase, "number">): string {
  return `Case ${supportCase.number}`;
}

/** Robin's first reply, which shows they read the AI chat. */
export function openingReply(topic: SupportTopic): string {
  const next: Record<SupportTopic, string> = {
    booking: "I can see the booking and I’m looking into it now.",
    payment: "I’m checking the payment on our side now.",
    coverage: "Sticks & Stones Coverage applies here, so I’m starting on it now.",
    account: "I’m checking your account now.",
    other: "I’m looking into it now.",
  };
  return `Hi, I’m ${supportAgentName} from ${supportTeamName}. I’ve read your chat with our support agent. ${next[topic]}`;
}

const replies: readonly [RegExp, string][] = [
  [/refund|charge|money|paid|payment/i, "I’ve sent that to our payments team. Refunds reach your card in 5–10 business days."],
  [/cancel/i, "I can cancel that for you without a fee. Reply “yes” and I’ll do it now."],
  [/^\s*(yes|yep|please|ok(ay)?)\b/i, "Done. You’ll see the update in your account shortly."],
  [/host|reply|respond/i, "I’ve contacted your host and asked them to reply today."],
  [/thank/i, "You’re welcome! I’ll keep this case open in case you need anything else."],
];

export function supportReply(body: string): string {
  return replies.find(([pattern]) => pattern.test(body))?.[1] ?? "Thanks, I’ve added that to your case. I’ll update you here.";
}

/** A new case: the visitor's details (if any) and Robin's first reply after `supportReplyDelayMs`. */
export function newSupportCase(id: string, input: SupportCaseInput, aiChat: readonly SupportChatTurn[], state: SupportState, now: number): SupportAction {
  const number = 1041 + state.cases.length;
  const details = input.details.trim().slice(0, messageLimits.bodyLength);
  const messages: ChatMessage[] = [
    ...(details ? [{ id: `${id}-details`, from: "me" as const, body: details, at: now }] : []),
    { id: `${id}-opening`, from: "them", body: openingReply(input.topic), at: now + supportReplyDelayMs },
  ];
  return {
    type: "open",
    supportCase: { id, number, topic: input.topic, bookingId: input.bookingId, context: input.context, aiChat: aiChat.filter((turn) => turn.input && turn.output), openedAt: now },
    messages,
  };
}

export function supportReducer(state: SupportState, action: SupportAction): SupportState {
  if (action.type !== "open") {
    if (!state.cases.some((item) => item.id === action.threadId)) return state;
    const conversation = messagesReducer(state.conversation, action);
    return conversation === state.conversation ? state : { ...state, conversation };
  }
  const { supportCase, messages } = action;
  if (!isSupportCase(supportCase) || state.cases.some((item) => item.id === supportCase.id) || !messages.length) return state;
  return {
    ...state,
    cases: [...state.cases, supportCase],
    conversation: { ...state.conversation, threads: { ...state.conversation.threads, [supportCase.id]: [...messages] } },
  };
}

function isChatTurn(value: unknown): value is SupportChatTurn {
  const turn = value as Partial<SupportChatTurn> | null;
  return !!turn && typeof turn.input === "string" && typeof turn.output === "string";
}

export function isSupportCase(value: unknown): value is SupportCase {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<SupportCase>;
  return typeof item.id === "string" && !!item.id
    && typeof item.number === "number" && Number.isInteger(item.number)
    && isSupportTopic(item.topic)
    && (item.bookingId === undefined || typeof item.bookingId === "string")
    && (item.context === undefined || typeof item.context === "string")
    && Array.isArray(item.aiChat) && item.aiChat.every(isChatTurn)
    && typeof item.openedAt === "number" && Number.isFinite(item.openedAt);
}

export function parseSupportState(value: unknown): SupportState {
  if (!value || typeof value !== "object") return initialSupportState;
  const raw = value as Partial<SupportState>;
  const cases = Array.isArray(raw.cases) ? raw.cases.filter(isSupportCase) : [];
  return { version: 1, cases, conversation: parseMessagesState(raw.conversation) };
}
