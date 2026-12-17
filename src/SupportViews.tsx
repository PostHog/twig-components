"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type MouseEvent, type ReactElement } from "react";
import { messageLimits } from "./messages.js";
import { supportTeamName, supportTopics, type SupportCaseInput, type SupportTopic } from "./support.js";

/** Escalation from the AI support agent to a person at Twig Support. Simulated. */

export type SupportBookingOption = { id: string; label: string };

export type SupportEscalationProps = {
  signedIn: boolean;
  loginHref: string;
  /** The signed-in person's bookings (and, for hosts, reservations). */
  bookings: readonly SupportBookingOption[];
  /** Preselected when Get help came from a booking. */
  defaultBookingId?: string;
  /** Opens the case and returns its page, or null when it could not be saved. */
  onSubmit: (input: SupportCaseInput) => Promise<string | null> | string | null;
  onNavigate?: (href: string) => void;
};

export function SupportEscalation({ signedIn, loginHref, bookings, defaultBookingId, onSubmit, onNavigate }: SupportEscalationProps): ReactElement {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState<SupportTopic | null>(defaultBookingId ? "booking" : null);
  const [bookingId, setBookingId] = useState(bookings.some((item) => item.id === defaultBookingId) ? defaultBookingId ?? "" : "");
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (open) form.current?.querySelector<HTMLElement>("input")?.focus();
  }, [open]);

  if (!signedIn) {
    return (
      <section className="twig-host-layout twig-support-escalation">
        <a className="vac-button" href={loginHref} onClick={(event: MouseEvent<HTMLAnchorElement>) => { if (onNavigate) { event.preventDefault(); onNavigate(loginHref); } }}>Sign in to talk to a person</a>
      </section>
    );
  }

  if (!open) {
    return (
      <section className="twig-host-layout twig-support-escalation">
        <button type="button" className="vac-button" onClick={() => setOpen(true)}>Talk to a person</button>
      </section>
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    if (!topic) {
      setError("Choose what you need help with.");
      return;
    }
    setSubmitting(true);
    const booking = bookings.find((item) => item.id === bookingId);
    const href = await onSubmit({ topic, bookingId: booking?.id, context: booking?.label, details: details.slice(0, messageLimits.bodyLength) });
    if (!href) {
      setSubmitting(false);
      setError("We couldn’t send that. Try again.");
      return;
    }
    onNavigate?.(href);
  }

  return (
    <section className="twig-host-layout twig-support-escalation" aria-labelledby={`${id}-title`}>
      <form ref={form} className="twig-account-settings twig-host-form" onSubmit={submit} aria-busy={submitting || undefined} noValidate>
        <h2 id={`${id}-title`}>Talk to a person</h2>
        {error && <div className="twig-trip-error" role="alert"><p>{error}</p></div>}
        <fieldset>
          <legend>What do you need help with?</legend>
          {supportTopics.map((option) => (
            <label className="twig-account-check" key={option.id}>
              <input type="radio" name={`${id}-topic`} checked={topic === option.id} onChange={() => { setTopic(option.id); setError(null); }} />
              <span><strong>{option.label}</strong></span>
            </label>
          ))}
        </fieldset>
        {bookings.length > 0 && (
          <fieldset>
            <legend>Which booking?</legend>
            {bookings.map((option) => (
              <label className="twig-account-check" key={option.id}>
                <input type="radio" name={`${id}-booking`} checked={bookingId === option.id} onChange={() => setBookingId(option.id)} />
                <span><strong>{option.label}</strong></span>
              </label>
            ))}
            <label className="twig-account-check">
              <input type="radio" name={`${id}-booking`} checked={!bookingId} onChange={() => setBookingId("")} />
              <span><strong>Not about a booking</strong></span>
            </label>
          </fieldset>
        )}
        <fieldset>
          <legend>Details</legend>
          <div className="twig-host-field">
            <label htmlFor={`${id}-details`}>Anything to add? (optional)</label>
            <textarea id={`${id}-details`} rows={3} value={details} maxLength={messageLimits.bodyLength} onChange={(event) => setDetails(event.target.value)} />
          </div>
          <p className="twig-account-muted twig-support-note">Your chat with the support agent is included.</p>
          <div className="twig-account-settings-actions">
            <button type="submit" className="vac-button vac-primary" disabled={submitting}>{submitting ? "Sending…" : `Send to ${supportTeamName}`}</button>
            <button type="button" className="vac-button" disabled={submitting} onClick={() => { setOpen(false); setError(null); }}>Cancel</button>
          </div>
        </fieldset>
      </form>
    </section>
  );
}
