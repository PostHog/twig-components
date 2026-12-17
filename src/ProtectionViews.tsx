"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type MouseEvent, type ReactElement } from "react";
import type { HostStaySummary } from "./Hosting.js";
import { moneyLabel, shortDateLabel, stayDatesLabel } from "./payments.js";
import {
  claimLimits,
  coverName,
  damageCategories,
  damageLabel,
  hostCoverage,
  parseClaimAmount,
  type ClaimInput,
  type ClaimableReservation,
  type DamageCategory,
  type ProtectionClaim,
} from "./protection.js";

/** Sticks & Stones host views. Claims are simulated; sample photos are placeholders, not uploads. */

export type ProtectionNavigationHandler = (href: string) => void;

function follow(event: MouseEvent<HTMLAnchorElement>, href: string, onNavigate?: ProtectionNavigationHandler) {
  if (!onNavigate) return;
  event.preventDefault();
  onNavigate(href);
}

function stayTitle(stays: readonly HostStaySummary[], stayId: string): string {
  const match = stays.find(({ stay }) => stay.id === stayId);
  return match ? match.title || match.stay.title || `${match.stay.setting} stay` : "Stay";
}

const claimStatus = {
  review: () => "Under review",
  approved: (claim: ProtectionClaim) => `Approved ${shortDateLabel(claim.decidedOn ?? claim.filedOn)}`,
  declined: (claim: ProtectionClaim) => `Declined ${shortDateLabel(claim.decidedOn ?? claim.filedOn)}`,
} as const;

export type HostProtectionViewProps = {
  stays: readonly HostStaySummary[];
  claims: readonly ProtectionClaim[];
  /** Where a claim is filed; leave out when no stay can be claimed on. */
  claimHref?: string;
  onNavigate?: ProtectionNavigationHandler;
};

export function HostProtectionView({ stays, claims, claimHref, onNavigate }: HostProtectionViewProps): ReactElement {
  const id = useId();
  return (
    <section className="twig-host-layout twig-account-page twig-protection" aria-labelledby={`${id}-title`}>
      <h1 id={`${id}-title`}>{coverName}</h1>
      <div className="twig-account-settings">
        <fieldset>
          <legend>Coverage</legend>
          <dl className="twig-account-static-details">
            <div><dt>Damage protection</dt><dd>Up to {moneyLabel(hostCoverage.damageCents)}</dd></div>
            <div><dt>Liability insurance</dt><dd>Up to {moneyLabel(hostCoverage.liabilityCents)}</dd></div>
            <div><dt>Stays covered</dt><dd>{stays.map(({ stay }) => stayTitle(stays, stay.id)).join(", ")}</dd></div>
          </dl>
        </fieldset>
        <fieldset>
          <legend>Claims</legend>
          {claims.length ? (
            <ul className="twig-money-list">
              {claims.map((claim) => (
                <li key={claim.id}>
                  <span className="twig-money-item">
                    <strong>{damageLabel(claim.category)}</strong>
                    <span>{stayTitle(stays, claim.stayId)}, {claim.guestName}</span>
                    <small>{stayDatesLabel(claim.checkIn, claim.checkOut)}</small>
                  </span>
                  <span className="twig-money-amount">
                    <strong>{moneyLabel(claim.amountCents)}</strong>
                    <small data-status={claim.status}>{claimStatus[claim.status](claim)}</small>
                  </span>
                </li>
              ))}
            </ul>
          ) : <p className="twig-account-muted twig-pay-empty">No claims yet.</p>}
          {claimHref && (
            <div className="twig-account-settings-actions">
              <a className="vac-button vac-primary" href={claimHref} onClick={(event) => follow(event, claimHref, onNavigate)}>File a damage claim</a>
            </div>
          )}
        </fieldset>
      </div>
    </section>
  );
}

type ClaimStep = "reservation" | "damage" | "photos" | "review";
const claimSteps: readonly ClaimStep[] = ["reservation", "damage", "photos", "review"];

export type HostClaimResult = "filed" | "error";

export type HostClaimViewProps = {
  stays: readonly HostStaySummary[];
  /** Stays that ended within the claim window and have no claim yet. */
  reservations: readonly ClaimableReservation[];
  onSubmit: (input: ClaimInput) => Promise<HostClaimResult> | HostClaimResult;
  returnHref: string;
  onNavigate?: ProtectionNavigationHandler;
};

function PhotoIcon(): ReactElement {
  return <svg viewBox="0 0 96 64" focusable="false" aria-hidden="true"><rect x="8" y="6" width="80" height="52" rx="3" /><circle cx="30" cy="24" r="6" /><path d="m8 50 24-18 16 12 14-10 26 18" /></svg>;
}

function CheckIcon(): ReactElement {
  return <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>;
}

export function HostClaimView({ stays, reservations, onSubmit, returnHref, onNavigate }: HostClaimViewProps): ReactElement {
  const id = useId();
  const [step, setStep] = useState<ClaimStep>("reservation");
  const [reservationId, setReservationId] = useState<string | null>(null);
  const [category, setCategory] = useState<DamageCategory | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [photos, setPhotos] = useState(0);
  const [amountError, setAmountError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // The filed claim, kept here because the stay leaves `reservations` once it has a claim.
  const [filed, setFiled] = useState<ClaimInput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const moved = useRef(false);
  const reservation = reservations.find((item) => item.id === reservationId) ?? null;
  const parsedAmount = parseClaimAmount(amount);
  const stepNumber = claimSteps.indexOf(step) + 1;

  // Moves focus to the new step's first control so keyboard and screen reader users follow along.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    form.current?.querySelector<HTMLElement>("input:not(:disabled), textarea, button:not(:disabled)")?.focus();
  }, [step]);

  function go(next: ClaimStep) {
    moved.current = true;
    setError(null);
    setStep(next);
  }

  function cancel() {
    if (onNavigate) onNavigate(returnHref);
    else window.location.assign(returnHref);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step === "reservation") { if (reservation) go("damage"); return; }
    if (step === "damage") {
      if (!category) return;
      if ("error" in parsedAmount) { setAmountError(parsedAmount.error); return; }
      setAmountError(null);
      go("photos");
      return;
    }
    if (step === "photos") { if (photos > 0) go("review"); return; }
    if (!reservation || !category || "error" in parsedAmount || submitting) return;
    setSubmitting(true);
    setError(null);
    const input = { reservation, category, amountCents: parsedAmount.cents, note, photos };
    const result = await onSubmit(input);
    setSubmitting(false);
    if (result === "filed") setFiled(input);
    else setError("Your claim wasn’t saved. Try again.");
  }

  if (filed) {
    return (
      <section className="twig-host-layout twig-account-page" aria-labelledby={`${id}-title`}>
        <h1 id={`${id}-title`}>Claim submitted</h1>
        <div className="twig-account-settings twig-host-verification">
          <fieldset>
            <legend>Your claim</legend>
            <dl className="twig-account-static-details">
              <div><dt>Status</dt><dd>Under review</dd></div>
              <div><dt>Stay</dt><dd>{stayTitle(stays, filed.reservation.stayId)}, {stayDatesLabel(filed.reservation.checkIn, filed.reservation.checkOut)}</dd></div>
              <div><dt>Damage</dt><dd>{damageLabel(filed.category)}</dd></div>
              <div><dt>Amount</dt><dd>{moneyLabel(filed.amountCents)}</dd></div>
            </dl>
            <p className="twig-claim-note">We’ll review it shortly. If it’s approved, {moneyLabel(filed.amountCents)} is added to your next payout.</p>
          </fieldset>
          <div className="twig-account-settings-actions">
            <a className="vac-button vac-primary" href={returnHref} onClick={(event) => follow(event, returnHref, onNavigate)}>Done</a>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="twig-host-layout twig-account-page" aria-labelledby={`${id}-title`}>
      <h1 id={`${id}-title`}>File a damage claim</h1>
      <p className="twig-account-muted twig-host-verification-step">Step {stepNumber} of {claimSteps.length}</p>
      <form ref={form} className="twig-account-settings twig-host-form twig-host-verification" onSubmit={submit} aria-busy={submitting || undefined} noValidate>
        {error && <div className="twig-trip-error" role="alert"><p>{error}</p></div>}
        {step === "reservation" && (
          <fieldset>
            <legend>Choose a stay</legend>
            {reservations.map((item) => (
              <label className="twig-account-check" key={item.id}>
                <input type="radio" name={`${id}-reservation`} checked={reservationId === item.id} onChange={() => setReservationId(item.id)} />
                <span>
                  <strong>{item.guestName}</strong>
                  <small>{stayTitle(stays, item.stayId)}, {stayDatesLabel(item.checkIn, item.checkOut)}</small>
                </span>
              </label>
            ))}
          </fieldset>
        )}
        {step === "damage" && (
          <>
            <fieldset>
              <legend>What was damaged?</legend>
              {damageCategories.map((option) => (
                <label className="twig-account-check" key={option.id}>
                  <input type="radio" name={`${id}-category`} checked={category === option.id} onChange={() => setCategory(option.id)} />
                  <span><strong>{option.label}</strong></span>
                </label>
              ))}
            </fieldset>
            <fieldset>
              <legend>Details</legend>
              <div className="twig-host-field-row">
                <div className="twig-host-field">
                  <label htmlFor={`${id}-amount`}>Amount (USD)</label>
                  <input
                    id={`${id}-amount`}
                    inputMode="numeric"
                    value={amount}
                    aria-invalid={amountError ? true : undefined}
                    aria-describedby={amountError ? `${id}-amount-error` : undefined}
                    onChange={(event) => { setAmount(event.target.value); setAmountError(null); }}
                  />
                  {amountError && <p id={`${id}-amount-error`} className="twig-account-error">{amountError}</p>}
                </div>
              </div>
              <div className="twig-host-field">
                <label htmlFor={`${id}-note`}>What happened? (optional)</label>
                <textarea id={`${id}-note`} rows={4} value={note} maxLength={claimLimits.noteLength} onChange={(event) => setNote(event.target.value)} />
              </div>
            </fieldset>
          </>
        )}
        {step === "photos" && (
          <fieldset>
            <legend>Add photos of the damage</legend>
            <div className="twig-id-tiles twig-claim-photos">
              {Array.from({ length: claimLimits.maxPhotos }, (_, index) => {
                const added = index < photos;
                const label = `Photo ${index + 1}`;
                return (
                  <div className="twig-id-tile" data-added={added ? "true" : undefined} key={label}>
                    <span className="twig-id-tile-image"><PhotoIcon />{added && <span className="twig-id-tile-check"><CheckIcon /></span>}</span>
                    <strong>{label}</strong>
                    {added
                      ? <button type="button" className="vac-text-button" aria-label={`Remove ${label.toLowerCase()}`} disabled={index !== photos - 1} onClick={() => setPhotos(index)}>Remove</button>
                      : <button type="button" className="vac-button" aria-label={`Add sample photo, ${label.toLowerCase()}`} disabled={index !== photos} onClick={() => setPhotos(index + 1)}>Add sample photo</button>}
                  </div>
                );
              })}
            </div>
          </fieldset>
        )}
        {step === "review" && reservation && category && !("error" in parsedAmount) && (
          <fieldset>
            <legend>Review</legend>
            <dl className="twig-account-static-details">
              <div><dt>Stay</dt><dd>{stayTitle(stays, reservation.stayId)}, {stayDatesLabel(reservation.checkIn, reservation.checkOut)}</dd></div>
              <div><dt>Guest</dt><dd>{reservation.guestName}</dd></div>
              <div><dt>Damage</dt><dd>{damageLabel(category)}</dd></div>
              <div><dt>Amount</dt><dd>{moneyLabel(parsedAmount.cents)}</dd></div>
              {note.trim() && <div><dt>What happened</dt><dd>{note.trim()}</dd></div>}
              <div><dt>Photos</dt><dd>{photos}</dd></div>
            </dl>
          </fieldset>
        )}
        <div className="twig-account-settings-actions">
          <button
            type="submit"
            className="vac-button vac-primary"
            disabled={submitting || (step === "reservation" && !reservation) || (step === "damage" && (!category || !amount.trim())) || (step === "photos" && photos === 0)}
          >
            {step === "review" ? (submitting ? "Submitting…" : "Submit claim") : "Continue"}
          </button>
          {step === "reservation"
            ? <button type="button" className="vac-text-button" onClick={cancel}>Cancel</button>
            : <button type="button" className="vac-text-button" disabled={submitting} onClick={() => go(claimSteps[stepNumber - 2]!)}>Back</button>}
        </div>
        <p className="twig-account-muted twig-calendar-status" role="status">{submitting ? "Submitting your claim…" : ""}</p>
      </form>
    </section>
  );
}
