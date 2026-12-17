"use client";

import { coverName } from "./protection.js";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { StayCardContent } from "./StayCard.js";
import { SavedStay } from "./SavedStay.js";
import type { Stay } from "./catalog.js";

export type TravelerProfile = {
  displayName: string;
  email: string;
  homeTown?: string;
  bio?: string;
};

export type AccountSection = "profile" | "saved" | "bookings" | "messages" | "support" | "payments" | "settings";

/** Account links default to Twig's traveler sections. Other menus, such as hosting, pass their own IDs. */
export type AccountLink<Id extends string = AccountSection> = {
  id: Id;
  label: string;
  href: string;
};

export type AccountNavigationHandler = (href: string) => void;

export type BookedStaySummary = {
  id: string;
  stay: Stay;
  dateLabel: string;
  guestsLabel: string;
  statusLabel?: string;
  status?: "confirmed" | "canceled";
  /** The simulated payment, for Trip details. Older bookings have none. */
  payment?: { amountLabel: string; cardLabel: string; refunded: boolean };
};

export type AccountSettingsValue = TravelerProfile & {
  tripReminders: boolean;
  productUpdates: boolean;
};

function followLink(
  event: React.MouseEvent<HTMLAnchorElement>,
  href: string,
  onNavigate?: AccountNavigationHandler
) {
  if (!onNavigate) return;
  event.preventDefault();
  onNavigate(href);
}

export function DefaultAvatarIcon({ className = "" }: { className?: string }) {
  return (
    <span className={`twig-account-avatar${className ? ` ${className}` : ""}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" focusable="false">
        <circle cx="12" cy="8" r="4" />
        <path d="M4.5 21c.7-4.2 3.2-6.3 7.5-6.3s6.8 2.1 7.5 6.3" />
      </svg>
    </span>
  );
}

export type LoginViewProps = {
  email: string;
  /** Defaults to “Log in to Twig”. */
  title?: string;
  passwordMask?: string;
  loading?: boolean;
  errorMessage?: string | null;
  onLogin: () => void;
  className?: string;
};

/** A fixed-credential login view. No credential value is submitted to the host. */
export function LoginView({
  email,
  title = "Log in to Twig",
  passwordMask = "••••••••••••",
  loading = false,
  errorMessage,
  onLogin,
  className = "",
}: LoginViewProps): ReactElement {
  const titleId = useId();
  const errorId = useId();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onLogin();
  }

  return (
    <section className={`twig-login-view${className ? ` ${className}` : ""}`} aria-labelledby={titleId}>
      <div className="twig-login-card">
        <h1 id={titleId}>{title}</h1>
        <p className="twig-login-hint twig-account-muted">
          <svg className="twig-login-hint-icon" viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="10" cy="10" r="8" />
            <path d="M10 9v5" />
            <circle cx="10" cy="6" r="0.7" fill="currentColor" stroke="none" />
          </svg>
          <span>Use the pre-filled demo account</span>
        </p>
        <form onSubmit={submit} aria-describedby={errorMessage ? errorId : undefined}>
          <label htmlFor={`${titleId}-email`}>Email</label>
          <input id={`${titleId}-email`} type="email" value={email} readOnly />
          <label htmlFor={`${titleId}-password`}>Password</label>
          <input
            id={`${titleId}-password`}
            type="text"
            value={passwordMask}
            aria-label="Password, masked"
            readOnly
          />
          {errorMessage && <p id={errorId} className="twig-account-error" role="alert">{errorMessage}</p>}
          <button className="vac-button vac-primary twig-login-submit" type="submit" disabled={loading}>
            {loading ? "Logging in…" : "Log in"}
          </button>
        </form>
      </div>
    </section>
  );
}

export type ProfileMenuProps = {
  profile: TravelerProfile;
  links: readonly AccountLink<string>[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSignOut: () => void;
  onNavigate?: AccountNavigationHandler;
  className?: string;
};

/** A controlled profile disclosure. The package owns its accessible interaction behavior. */
export function ProfileMenu({
  profile,
  links,
  open,
  onOpenChange,
  onSignOut,
  onNavigate,
  className = "",
}: ProfileMenuProps): ReactElement {
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    function closeOnPointer(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) onOpenChange(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      onOpenChange(false);
      triggerRef.current?.focus();
    }
    document.addEventListener("pointerdown", closeOnPointer);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnPointer);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open, onOpenChange]);

  return (
    <div ref={rootRef} className={`twig-profile-menu${className ? ` ${className}` : ""}`}>
      <button
        ref={triggerRef}
        type="button"
        className="twig-profile-trigger"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => onOpenChange(!open)}
      >
        <DefaultAvatarIcon />
        <span className="twig-profile-trigger-name">{profile.displayName}</span>
        <svg className="twig-profile-chevron" viewBox="0 0 12 8" aria-hidden="true" focusable="false">
          <path d="m1 1 5 5 5-5" />
        </svg>
      </button>
      {open && (
        <div id={menuId} className="twig-profile-popover twig-dropdown-menu">
          <div className="twig-profile-summary">
            <DefaultAvatarIcon />
            <span><strong>{profile.displayName}</strong><small>{profile.email}</small></span>
          </div>
          <nav aria-label="Profile">
            {links.map((link) => (
              <a
                key={link.id}
                className="twig-dropdown-item"
                href={link.href}
                onClick={(event) => {
                  followLink(event, link.href, onNavigate);
                  onOpenChange(false);
                }}
              >
                {link.label}
              </a>
            ))}
          </nav>
          <button type="button" className="twig-profile-signout twig-dropdown-item" onClick={onSignOut}>Log out</button>
        </div>
      )}
    </div>
  );
}

export type AccountLayoutProps = {
  profile: TravelerProfile;
  active: AccountSection;
  links: readonly AccountLink[];
  onNavigate?: AccountNavigationHandler;
  children: ReactNode;
};

export function AccountLayout({
  profile,
  active,
  links,
  onNavigate,
  children,
}: AccountLayoutProps): ReactElement {
  return (
    <div className="twig-account-layout">
      <aside className="twig-account-sidebar twig-dropdown-menu">
        <div className="twig-account-identity">
          <DefaultAvatarIcon />
          <span><strong>{profile.displayName}</strong><small>{profile.email}</small></span>
        </div>
        <nav aria-label="Account">
          {links.map((link) => (
            <a
              key={link.id}
              className="twig-dropdown-item"
              href={link.href}
              aria-current={link.id === active ? "page" : undefined}
              onClick={(event) => followLink(event, link.href, onNavigate)}
            >
              {link.label}
            </a>
          ))}
        </nav>
      </aside>
      <div className="twig-account-content">{children}</div>
    </div>
  );
}

/** How long a saved-change message stays before it clears. */
export const saveStatusMs = 4000;

/**
 * A saved change: a cobalt check and message that clears after `saveStatusMs`. The live region
 * stays mounted so the message is announced. Errors don't belong here; they stay until fixed.
 */
export function SaveStatus({ message, className = "" }: { message?: string | null; className?: string }): ReactElement {
  const [cleared, setCleared] = useState<string | null>(null);
  useEffect(() => {
    if (!message) {
      setCleared(null);
      return;
    }
    const timer = window.setTimeout(() => setCleared(message), saveStatusMs);
    return () => window.clearTimeout(timer);
  }, [message]);
  const shown = message && cleared !== message ? message : null;
  return (
    <p className={`twig-save-status${className ? ` ${className}` : ""}`} role="status">
      {shown && <span className="twig-verified-status"><VerifiedCheck />{shown}</span>}
    </p>
  );
}

function VerifiedCheck(): ReactElement {
  return <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>;
}

/** Simulated identity verification for an account. Unverified accounts link to the verification flow. */
export type AccountIdentity =
  | { verified: true }
  | { verified: false; verifyHref: string };

export type ProfileOverviewProps = {
  profile: TravelerProfile;
  onBioChange?: (bio: string) => void;
  /** The small label above the name. Hosts use “Twig host”. */
  roleLabel?: string;
  /** Shown as an Identity verification row. Leave out for accounts without verification. */
  identity?: AccountIdentity;
  onNavigate?: AccountNavigationHandler;
};

export function ProfileOverview({ profile, onBioChange, roleLabel = "Twig traveler", identity, onNavigate }: ProfileOverviewProps): ReactElement {
  const bioId = useId();
  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState(profile.bio ?? "");

  function startEditingBio() {
    setBioDraft(profile.bio ?? "");
    setEditingBio(true);
  }

  function saveBio(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const bio = bioDraft.trim();
    if (!bio || !onBioChange) return;
    onBioChange(bio);
    setEditingBio(false);
  }

  return (
    <section className="twig-account-page twig-profile-page" aria-labelledby="twig-profile-title">
      <h1 id="twig-profile-title">{profile.displayName}</h1>
      <p className="twig-account-muted">View or edit your Twig profile. This profile is shared with your host when you book a stay.</p>
      <div className="twig-profile-card">
        <div className="twig-profile-card-intro">
          <DefaultAvatarIcon className="twig-profile-avatar-large" />
          <div>
            <span className="vac-eyebrow">{roleLabel}</span>
            <h2>{profile.displayName}</h2>
          </div>
        </div>
        {profile.bio && (
          <div className="twig-profile-bio">
            <div className="twig-profile-bio-header">
              <h2>About</h2>
              {onBioChange && !editingBio && (
                <button className="twig-profile-edit" type="button" aria-label="Edit About" onClick={startEditingBio}>
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="m4 20 4.4-1 10.8-10.8-3.4-3.4L5 15.6 4 20Z" />
                    <path d="m13.9 6.7 3.4 3.4" />
                  </svg>
                </button>
              )}
            </div>
            {editingBio ? (
              <form className="twig-profile-bio-form" onSubmit={saveBio}>
                <label className="vac-sr-only" htmlFor={bioId}>About</label>
                <textarea id={bioId} value={bioDraft} onChange={(event) => setBioDraft(event.target.value)} rows={5} />
                <div>
                  <button className="vac-button vac-primary" type="submit" disabled={!bioDraft.trim()}>Save</button>
                  <button className="vac-button" type="button" onClick={() => setEditingBio(false)}>Cancel</button>
                </div>
              </form>
            ) : (
              <p>{profile.bio}</p>
            )}
          </div>
        )}
        <dl className="twig-profile-facts">
          {profile.homeTown && <div><dt>Home town</dt><dd>{profile.homeTown}</dd></div>}
          {identity && (
            <div>
              <dt>Identity verification</dt>
              <dd>
                {identity.verified
                  ? <span className="twig-verified-status"><VerifiedCheck />Verified</span>
                  : <a className="vac-button vac-primary twig-profile-verify" href={identity.verifyHref} onClick={(event) => followLink(event, identity.verifyHref, onNavigate)}>Verify your identity</a>}
              </dd>
            </div>
          )}
        </dl>
      </div>
    </section>
  );
}

type StayViewProps = {
  renderImage: (stay: Stay) => ReactNode;
  stayHref: (stay: Stay) => string;
  onNavigate?: AccountNavigationHandler;
};

export type SavedStaysViewProps = StayViewProps & {
  compact?: boolean;
  stays: readonly Stay[];
  browseHref?: string;
  onRemoveStay?: (stay: Stay) => void;
};

export function SavedStaysView({
  stays,
  renderImage,
  stayHref,
  browseHref = "/",
  onNavigate,
  onRemoveStay,
  compact = false,
}: SavedStaysViewProps): ReactElement {
  return (
    <section className="twig-account-page" aria-labelledby="twig-saved-title">
      <h1 id="twig-saved-title">Saved stays</h1>
      <p className="twig-account-muted">Keep the places you want to come back to.</p>
      {stays.length ? (
        <div className="twig-account-stay-grid">
          {stays.map((stay) => {
            const href = stayHref(stay);
            return (
              <article className="twig-account-stay-card" key={stay.id}>
                <a className={compact ? "twig-compact-stay" : undefined} href={href} onClick={(event) => followLink(event, href, onNavigate)}>
                  <StayCardContent stay={stay} image={renderImage(stay)} linked compact={compact} />
                </a>
                {onRemoveStay && (
                  <div className="twig-account-stay-save">
                    <SavedStay
                      stayName={stay.title ?? `${stay.setting} stay`}
                      signedIn
                      saved
                      onSavedChange={() => onRemoveStay(stay)}
                    />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="twig-account-empty">
          <span className="twig-account-empty-icon" aria-hidden="true">
            <svg viewBox="0 0 20 24" focusable="false"><path d="M2.5 2.5h15v19l-7.5-5-7.5 5v-19Z" /></svg>
          </span>
          <h2>No saved stays yet</h2>
          <p>Save a stay and it will appear here.</p>
          <a className="vac-button vac-primary" href={browseHref} onClick={(event) => followLink(event, browseHref, onNavigate)}>Browse stays</a>
        </div>
      )}
    </section>
  );
}

export type BookedStaysViewProps = StayViewProps & {
  bookings: readonly BookedStaySummary[];
  browseHref?: string;
  headingAccessory?: ReactNode;
  /** Shown beside a booking's Trip details button, like a lab marker. */
  detailsAccessory?: (booking: BookedStaySummary) => ReactNode;
  selectedBookingId?: string | null;
  highlightedDetailsBookingId?: string | null;
  highlightedTripDetailsBookingId?: string | null;
  onViewDetails?: (booking: BookedStaySummary) => void;
  onCancelBooking?: (booking: BookedStaySummary) => void;
  renderDetails?: (booking: BookedStaySummary) => ReactNode;
};

export function BookedStaysView({
  bookings,
  renderImage,
  stayHref,
  browseHref = "/",
  onNavigate,
  headingAccessory,
  detailsAccessory,
  selectedBookingId,
  highlightedDetailsBookingId,
  highlightedTripDetailsBookingId,
  onViewDetails,
  onCancelBooking,
  renderDetails,
}: BookedStaysViewProps): ReactElement {
  return (
    <section className="twig-account-page" aria-labelledby="twig-bookings-title">
      <div className="twig-bookings-heading"><h1 id="twig-bookings-title">Booked stays</h1>{headingAccessory}</div>
      <p className="twig-account-muted">Your twig trips. All of them. Yes, including the ones you canceled.</p>
      {bookings.length ? (
        <div className="twig-booking-list">
          {bookings.map((booking) => {
            const href = stayHref(booking.stay);
            return (
              <article className="twig-booking-card" key={booking.id}>
                <a className="twig-booking-image" href={href} onClick={(event) => followLink(event, href, onNavigate)}>
                  {renderImage(booking.stay)}
                </a>
                <div className="twig-booking-body">
                  {booking.statusLabel && <span className="twig-booking-status">{booking.statusLabel}</span>}
                  <h2><a href={href} onClick={(event) => followLink(event, href, onNavigate)}>{booking.stay.title ?? `${booking.stay.setting} stay`}</a></h2>
                  <p>{booking.stay.location ?? booking.stay.setting}</p>
                  <dl><div><dt>Dates</dt><dd>{booking.dateLabel}</dd></div><div><dt>Guests</dt><dd>{booking.guestsLabel}</dd></div></dl>
                  <div className="twig-booking-actions">
                    <button
                      className={`vac-button twig-booking-details${highlightedDetailsBookingId === booking.id ? " vac-lab-target" : ""}`}
                      data-booking-id={booking.id}
                      type="button"
                      disabled={!onViewDetails}
                      aria-expanded={selectedBookingId === booking.id}
                      aria-controls={`twig-trip-details-${booking.id}`}
                      onClick={() => onViewDetails?.(booking)}
                      aria-label={`Trip details for ${booking.stay.title ?? booking.stay.setting}`}
                    >
                      Trip details
                    </button>
                    {detailsAccessory?.(booking)}
                    {onCancelBooking && booking.status !== "canceled" && <BookingCancelControl booking={booking} onCancel={onCancelBooking} />}
                  </div>
                </div>
                {selectedBookingId === booking.id && renderDetails && (
                  <div id={`twig-trip-details-${booking.id}`} className="twig-trip-details" data-highlight-host={highlightedTripDetailsBookingId === booking.id ? "true" : undefined} role="region" aria-label={`Trip details for ${booking.stay.title ?? booking.stay.setting}`}>
                    {renderDetails(booking)}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="twig-account-empty">
          <span className="twig-account-empty-icon" aria-hidden="true">⌂</span>
          <h2>No booked stays yet</h2>
          <p>Complete a booking and your trip will appear here.</p>
          <a className="vac-button vac-primary" href={browseHref} onClick={(event) => followLink(event, browseHref, onNavigate)}>Find a stay</a>
        </div>
      )}
    </section>
  );
}

function BookingCancelControl({ booking, onCancel }: { booking: BookedStaySummary; onCancel: (booking: BookedStaySummary) => void }): ReactElement {
  const [confirming, setConfirming] = useState(false);
  return confirming ? <div className="twig-booking-cancel-confirm" role="group" aria-label={`Cancel ${booking.stay.title ?? booking.stay.setting}`}>
    <p>Cancel this stay? It will remain in your booking history. You can book these dates again.</p>
    <div className="twig-booking-cancel-actions">
      <button type="button" className="vac-button vac-primary" onClick={() => { onCancel(booking); setConfirming(false); }}>Confirm cancellation</button>
      <button type="button" className="vac-text-button" onClick={() => setConfirming(false)}>Keep stay</button>
    </div>
  </div> : <button type="button" className="vac-text-button" onClick={() => setConfirming(true)}>Cancel stay</button>;
}

export function TripDetailsView({
  booking,
  hostName,
  errorMessage,
  onRetry,
  highlightRetry = false,
  messageHref,
  helpHref,
  onNavigate,
}: {
  booking: BookedStaySummary;
  hostName?: string;
  errorMessage?: string;
  onRetry?: () => void;
  highlightRetry?: boolean;
  /** The conversation with the host, available once a stay is booked. */
  messageHref?: string;
  /** Support for this booking; starts with the AI support agent. */
  helpHref?: string;
  onNavigate?: AccountNavigationHandler;
}): ReactElement {
  if (booking.status === "canceled") return <div>
    <h3>Stay canceled</h3>
    <p>This stay is in your booking history. You can book these dates again.</p>
    {booking.payment?.refunded && <dl className="twig-trip-facts">
      <div><dt>Refunded</dt><dd>{booking.payment.amountLabel}</dd></div>
      <div><dt>Refunded to</dt><dd>{booking.payment.cardLabel}</dd></div>
    </dl>}
  </div>;
  if (errorMessage) return <div className="twig-trip-error">
    <div role="alert">
      <h3>Ooopsie :( something went wrong</h3>
      <p>{errorMessage}</p>
    </div>
    <div className="twig-trip-error-actions">
      {onRetry && <button type="button" className={`vac-button${highlightRetry ? " vac-lab-target" : ""}`} onClick={onRetry}>Try again</button>}
      <button type="button" className="vac-button twig-trip-support" disabled aria-label="Contact support, coming soon">Contact support</button>
    </div>
  </div>;
  return (
    <div>
      <h3>Your trip</h3>
      <dl className="twig-trip-facts">
        <div><dt>Stay</dt><dd>{booking.stay.title ?? `${booking.stay.setting} stay`}</dd></div>
        <div><dt>Dates</dt><dd>{booking.dateLabel}</dd></div>
        <div><dt>Guests</dt><dd>{booking.guestsLabel}</dd></div>
        <div className="twig-trip-host"><dt>Host</dt><dd>{hostName ?? "Host information unavailable"}</dd></div>
        {booking.payment && <div><dt>Paid</dt><dd>{booking.payment.amountLabel}</dd></div>}
        {booking.payment && <div><dt>Payment method</dt><dd>{booking.payment.cardLabel}</dd></div>}
        {booking.payment && <div><dt>Protection</dt><dd>{coverName}</dd></div>}
      </dl>
      {(messageHref || helpHref) && <div className="twig-trip-actions">
        {messageHref && <a className="vac-button" href={messageHref} onClick={(event) => followLink(event, messageHref, onNavigate)}>Message host</a>}
        {helpHref && <a className="vac-button" href={helpHref} onClick={(event) => followLink(event, helpHref, onNavigate)}>Get help</a>}
      </div>}
      <p className="twig-trip-note">
        <svg className="twig-trip-note-icon" viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="10" cy="10" r="8" />
          <path d="M10 9v5" />
          <circle cx="10" cy="6" r="0.7" fill="currentColor" stroke="none" />
        </svg>
        <span>This trip is saved in this browser. No real reservation or payment was made.</span>
      </p>
    </div>
  );
}

export type AccountSettingsViewProps = {
  value: AccountSettingsValue;
  onChange: (value: AccountSettingsValue) => void;
  onSave: () => void;
  saving?: boolean;
  statusMessage?: string | null;
  /** Adds an Identity verification row to Personal details. */
  identity?: AccountIdentity;
  onNavigate?: AccountNavigationHandler;
};

export function AccountSettingsView({
  value,
  onChange,
  onSave,
  saving = false,
  statusMessage,
  identity,
  onNavigate,
}: AccountSettingsViewProps): ReactElement {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSave();
  }
  return (
    <section className="twig-account-page" aria-labelledby="twig-settings-title">
      <h1 id="twig-settings-title">Account settings</h1>
      <p className="twig-account-muted">Review your profile and choose which messages you receive.</p>
      <form className="twig-account-settings" onSubmit={submit}>
        <fieldset>
          <legend>Personal details</legend>
          <dl className="twig-account-static-details">
            <div><dt>Display name</dt><dd>{value.displayName}</dd></div>
            <div><dt>Email</dt><dd>{value.email}</dd></div>
            {identity && (
              <div>
                <dt>Identity verification</dt>
                <dd className="twig-account-identity-row">
                  {identity.verified ? (
                    <span className="twig-verified-status"><VerifiedCheck />Verified</span>
                  ) : (
                    <>
                      <span>Not verified</span>
                      <a className="vac-text-button" href={identity.verifyHref} onClick={(event) => followLink(event, identity.verifyHref, onNavigate)}>Verify</a>
                    </>
                  )}
                </dd>
              </div>
            )}
          </dl>
        </fieldset>
        <fieldset>
          <legend>Messages</legend>
          <label className="twig-account-check"><input type="checkbox" checked={value.tripReminders} onChange={(event) => onChange({ ...value, tripReminders: event.target.checked })} /><span><strong>Trip reminders</strong><small>Important updates about booked stays.</small></span></label>
          <label className="twig-account-check"><input type="checkbox" checked={value.productUpdates} onChange={(event) => onChange({ ...value, productUpdates: event.target.checked })} /><span><strong>News from Twig</strong><small>Occasional product and stay updates.</small></span></label>
        </fieldset>
        <div className="twig-account-settings-actions">
          <button className="vac-button vac-primary" type="submit" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
          <SaveStatus message={statusMessage} />
        </div>
      </form>
    </section>
  );
}
