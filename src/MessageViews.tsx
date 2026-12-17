"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type MouseEvent, type ReactElement } from "react";
import { messageBody, messageLimits } from "./messages.js";

/** Simulated inbox and conversation views. Replies are canned by the host app. */

export type MessageNavigationHandler = (href: string) => void;

function follow(event: MouseEvent<HTMLAnchorElement>, href: string, onNavigate?: MessageNavigationHandler) {
  if (!onNavigate) return;
  event.preventDefault();
  onNavigate(href);
}

function timeLabel(at: number, now: number): string {
  const date = new Date(at);
  const today = new Date(now);
  const sameDay = date.toDateString() === today.toDateString();
  return new Intl.DateTimeFormat("en-US", sameDay ? { hour: "numeric", minute: "2-digit" } : { month: "short", day: "numeric" }).format(date);
}

/** Notes such as "Booking confirmed" are dated by day. */
function noteDate(at: number): string {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(at));
}

function MessageIcon(): ReactElement {
  return <svg viewBox="0 0 24 24" focusable="false"><path d="M4 5h16v11H9l-5 4z" /></svg>;
}

export type InboxThread = {
  id: string;
  href: string;
  /** The other person. */
  name: string;
  /** The stay and dates the conversation is about. */
  context: string;
  /** The latest message or note. */
  preview: string;
  at?: number;
  unread: boolean;
};

export type InboxViewProps = {
  threads: readonly InboxThread[];
  /** The panel name: “Your trips” for travelers, “Guests” for hosts. */
  legend: string;
  emptyText: string;
  now?: number;
  onNavigate?: MessageNavigationHandler;
  /** Page title; support cases reuse the inbox as “Support”. */
  title?: string;
  emptyTitle?: string;
};

export function InboxView({ threads, legend, emptyText, now = Date.now(), onNavigate, title = "Messages", emptyTitle = "No messages yet" }: InboxViewProps): ReactElement {
  const id = useId();
  return (
    <section className="twig-host-layout twig-account-page twig-inbox" aria-labelledby={`${id}-title`}>
      <h1 id={`${id}-title`}>{title}</h1>
      {threads.length ? (
        <div className="twig-account-settings">
          <fieldset>
            <legend>{legend}</legend>
            <ul className="twig-money-list twig-inbox-list">
              {threads.map((thread) => (
                <li key={thread.id}>
                  <a className="twig-inbox-row" href={thread.href} data-unread={thread.unread ? "true" : undefined} onClick={(event) => follow(event, thread.href, onNavigate)}>
                    <span className="twig-money-item">
                      <strong>{thread.name}{thread.unread && <span className="twig-inbox-unread"><span className="vac-sr-only">, unread</span></span>}</strong>
                      <span>{thread.context}</span>
                      <small>{thread.preview}</small>
                    </span>
                    {thread.at !== undefined && <small className="twig-inbox-time">{timeLabel(thread.at, now)}</small>}
                  </a>
                </li>
              ))}
            </ul>
          </fieldset>
        </div>
      ) : (
        <div className="twig-account-empty">
          <span className="twig-account-empty-icon" aria-hidden="true"><MessageIcon /></span>
          <h2>{emptyTitle}</h2>
          <p>{emptyText}</p>
        </div>
      )}
    </section>
  );
}

export type ConversationEntry =
  | { kind: "message"; id: string; mine: boolean; author: string; body: string; at: number }
  /** A booking, cancellation or claim note. */
  | { kind: "note"; id: string; text: string; at: number };

export type ConversationViewProps = {
  /** The other person, shown as the title. */
  name: string;
  /** The stay and dates. */
  context: string;
  entries: readonly ConversationEntry[];
  /** Shows “{name} is typing…” while a canned reply is on the way. */
  typing?: boolean;
  /** Returns false when the message could not be saved. */
  onSend: (body: string) => boolean;
  backHref: string;
  onNavigate?: MessageNavigationHandler;
  now?: number;
};

export function ConversationView({ name, context, entries, typing = false, onSend, backHref, onNavigate, now = Date.now() }: ConversationViewProps): ReactElement {
  const id = useId();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const sorted = [...entries].sort((a, b) => a.at - b.at);
  const tooLong = draft.trim().length > messageLimits.bodyLength;
  const box = useRef<HTMLTextAreaElement>(null);
  const hasMessages = sorted.some((entry) => entry.kind === "message");

  // Keeps the newest message in view as replies arrive.
  useEffect(() => {
    list.current?.lastElementChild?.scrollIntoView?.({ block: "nearest" });
  }, [sorted.length, typing]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = messageBody(draft);
    if (!body) {
      if (!tooLong) setError("Write a message first.");
      box.current?.focus();
      return;
    }
    if (onSend(body)) {
      setDraft("");
      setError(null);
    } else {
      setError("Your message wasn’t sent. Try again.");
    }
  }

  return (
    <section className="twig-host-layout twig-account-page twig-conversation" aria-labelledby={`${id}-title`}>
      <a className="vac-text-button twig-checkout-back" href={backHref} onClick={(event) => follow(event, backHref, onNavigate)}>← Back</a>
      <h1 id={`${id}-title`}>{name}</h1>
      <p className="twig-account-muted">{context}</p>
      <div className="twig-account-settings">
        <fieldset>
          <legend>Messages</legend>
          <ol ref={list} className="twig-chat" aria-label={`Conversation with ${name}`}>
            {sorted.map((entry) => entry.kind === "note" ? (
              <li key={entry.id} className="twig-chat-note">{entry.text}{entry.at > 1 && <small>{noteDate(entry.at)}</small>}</li>
            ) : (
              <li key={entry.id} className="twig-chat-message" data-mine={entry.mine ? "true" : undefined}>
                <span className="twig-chat-meta"><strong>{entry.mine ? "You" : entry.author}</strong><small>{timeLabel(entry.at, now)}</small></span>
                <p>{entry.body}</p>
              </li>
            ))}
          </ol>
          {!hasMessages && <p className="twig-chat-empty">No messages yet</p>}
          <p className="twig-account-muted twig-chat-typing" role="status">{typing ? `${name} is typing…` : ""}</p>
          <form className="twig-chat-form" onSubmit={submit}>
            <div className="twig-host-field">
              <label htmlFor={`${id}-message`}>Message {name}</label>
              <textarea
                ref={box}
                id={`${id}-message`}
                placeholder="Write a message"
                rows={2}
                value={draft}
                aria-invalid={tooLong || undefined}
                aria-describedby={tooLong || error ? `${id}-error` : undefined}
                onChange={(event) => { setDraft(event.target.value); setError(null); }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) event.currentTarget.form?.requestSubmit();
                }}
              />
              {(tooLong || error) && <p id={`${id}-error`} className="twig-account-error" role="alert">{tooLong ? `Keep messages under ${messageLimits.bodyLength.toLocaleString("en-US")} characters.` : error}</p>}
            </div>
            <div className="twig-account-settings-actions">
              <button type="submit" className="vac-button vac-primary">Send</button>
            </div>
          </form>
        </fieldset>
      </div>
    </section>
  );
}
