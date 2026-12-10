"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ChangeEvent,
  type ReactNode,
} from "react";
import { addDateDays } from "./DatePicker.js";
import { GuestPicker } from "./GuestPicker.js";
import { DefaultAvatarIcon, SaveStatus } from "./Account.js";
import type { Stay } from "./catalog.js";
import {
  blockedRuns,
  datesBetween,
  hostListingLimits,
  listingDraft,
  sameListing,
  validateListingDraft,
  type HostListingDraft,
  type HostListingErrors,
  type HostListingFields,
  type BlockedRun,
  type HostIdSide,
  type HostIdType,
  type HostReservation,
  type HostVerification,
  hostIdType,
  hostIdTypes,
} from "./host.js";

export type HostNavigationHandler = (href: string) => void;

function follow(event: MouseEvent<HTMLAnchorElement>, href: string, onNavigate?: HostNavigationHandler) {
  if (!onNavigate) return;
  event.preventDefault();
  onNavigate(href);
}

function dateLabel(value: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
}

export function reservationDates(checkIn: string, checkOut: string): string {
  const short = { month: "short", day: "numeric", year: "numeric" } as const;
  return `${dateLabel(checkIn, short)} – ${dateLabel(checkOut, short)}`;
}

function guestsLabel(count: number): string {
  return `${count} ${count === 1 ? "guest" : "guests"}`;
}

function CalendarIcon(): ReactElement {
  return <svg viewBox="0 0 24 24" focusable="false"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4m10-4v4M3 10h18" /></svg>;
}

/** One of the host's stays, with its saved listing title. */
export type HostStaySummary = { stay: Stay; title: string };

export type HostStayPickerProps = {
  stays: readonly HostStaySummary[];
  value: string;
  onChange: (stayId: string) => void;
};

/** Chooses which stay a host page shows. Renders nothing for a host with one stay. */
export function HostStayPicker({ stays, value, onChange }: HostStayPickerProps): ReactElement | null {
  const id = useId();
  if (stays.length < 2) return null;
  return (
    <div className="twig-host-stay-picker">
      <label htmlFor={id}>Stay</label>
      <select id={id} value={value} onChange={(event: ChangeEvent<HTMLSelectElement>) => onChange(event.target.value)}>
        {stays.map(({ stay, title }) => <option key={stay.id} value={stay.id}>{title}</option>)}
      </select>
    </div>
  );
}

function stayTitle({ stay, title }: HostStaySummary): string {
  return title || stay.title || `${stay.setting} stay`;
}

export type HostReservationsViewProps = {
  /** Every stay the host runs, for each reservation's photo and title. */
  stays: readonly HostStaySummary[];
  reservations: readonly HostReservation[];
  renderImage: (stay: Stay) => ReactNode;
  calendarHref: string;
  /** The conversation with a reservation's guest. */
  messageHref?: (reservation: HostReservation) => string;
  /** Support for this reservation; starts with the AI support agent. */
  helpHref?: (reservation: HostReservation) => string;
  onNavigate?: HostNavigationHandler;
};

/** The host's first page: reservations across their stays that have not ended, soonest first. */
export function HostReservationsView({
  stays,
  reservations,
  renderImage,
  calendarHref,
  messageHref,
  helpHref,
  onNavigate,
}: HostReservationsViewProps): ReactElement {
  const byId = new Map(stays.map((summary) => [summary.stay.id, summary]));
  const shown = reservations.filter((reservation) => byId.has(reservation.stayId));
  return (
    <section className="twig-host-layout twig-account-page" aria-labelledby="twig-host-reservations-title">
      <h1 id="twig-host-reservations-title">Reservations</h1>
      {shown.length ? (
        <div className="twig-booking-list">
          {shown.map((reservation) => {
            const summary = byId.get(reservation.stayId)!;
            return (
            <article className="twig-booking-card" key={reservation.id}>
              <div className="twig-booking-image">{renderImage(summary.stay)}</div>
              <div className="twig-booking-body">
                <span className="twig-booking-status">Upcoming</span>
                <h2>{reservation.guestName}</h2>
                <p>{stayTitle(summary)}</p>
                <dl>
                  <div><dt>Dates</dt><dd>{reservationDates(reservation.checkIn, reservation.checkOut)}</dd></div>
                  <div><dt>Guests</dt><dd>{guestsLabel(reservation.guests)}</dd></div>
                </dl>
                {(messageHref || helpHref) && (
                  <div className="twig-booking-actions">
                    {messageHref && <a className="vac-button" href={messageHref(reservation)} onClick={(event) => follow(event, messageHref(reservation), onNavigate)}>Message guest</a>}
                    {helpHref && <a className="vac-button" href={helpHref(reservation)} onClick={(event) => follow(event, helpHref(reservation), onNavigate)}>Get help</a>}
                  </div>
                )}
              </div>
            </article>
            );
          })}
        </div>
      ) : (
        <div className="twig-account-empty">
          <span className="twig-account-empty-icon" aria-hidden="true"><CalendarIcon /></span>
          <h2>No upcoming reservations</h2>
          <p>New bookings will appear here.</p>
          <a className="vac-button vac-primary" href={calendarHref} onClick={(event) => follow(event, calendarHref, onNavigate)}>Open calendar</a>
        </div>
      )}
    </section>
  );
}

export type HostListingEditorProps = {
  stay: Stay;
  /** The saved listing. The editor keeps its own draft until Save. */
  listing: HostListingFields;
  /** The catalog version, used to offer Reset to original. */
  original: HostListingFields;
  amenityOptions: readonly string[];
  onSave: (listing: HostListingFields) => void;
  onReset: () => void;
  saving?: boolean;
  saveError?: string | null;
  statusMessage?: string | null;
  /** Called when the visitor edits a field, so the host can clear a stale status. */
  onEdit?: () => void;
  /** Upcoming blocked days and the calendar route, shown as an Availability row. */
  availability?: { blockedDays: number; calendarHref: string };
  onNavigate?: HostNavigationHandler;
  /** A HostStayPicker, shown under the title. */
  stayPicker?: ReactNode;
};

export function HostListingEditor({
  stay,
  listing,
  original,
  amenityOptions,
  onSave,
  onReset,
  saving = false,
  saveError,
  statusMessage,
  onEdit,
  availability,
  onNavigate,
  stayPicker,
}: HostListingEditorProps): ReactElement {
  const id = useId();
  const [draft, setDraft] = useState<HostListingDraft>(() => listingDraft(listing));
  const [errors, setErrors] = useState<HostListingErrors>({});
  const savedDraft = listingDraft(listing);
  const changed = JSON.stringify(normalize(draft)) !== JSON.stringify(normalize(savedDraft));
  const edited = !sameListing(listing, original);
  const firstError = useRef<HTMLElement | null>(null);

  // A save or reset elsewhere replaces the draft with what is now stored.
  const listingKey = JSON.stringify(listing);
  useEffect(() => {
    setDraft(listingDraft(listing));
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listingKey]);

  function update(next: Partial<HostListingDraft>) {
    setDraft((current) => ({ ...current, ...next }));
    const cleared = { ...errors };
    for (const key of Object.keys(next)) delete cleared[key as keyof HostListingErrors];
    setErrors(cleared);
    onEdit?.();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateListingDraft(draft);
    setErrors(result.errors);
    if (!result.listing) {
      const first = (["title", "description", "capacity", "nightlyRate"] as const).find((key) => result.errors[key]);
      if (first) document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    onSave(result.listing);
  }

  const describe = (key: keyof HostListingErrors) => errors[key] ? `${id}-${key}-error` : undefined;
  const fieldError = (key: keyof HostListingErrors) => errors[key]
    ? <p id={`${id}-${key}-error`} className="twig-account-error">{errors[key]}</p>
    : null;

  return (
    <section className="twig-host-layout twig-account-page" aria-labelledby="twig-host-listing-title">
      <h1 id="twig-host-listing-title">Listing</h1>
      {stayPicker}
      <form className="twig-account-settings twig-host-form" onSubmit={submit} noValidate>
        <fieldset>
          <legend>Details</legend>
          <div className="twig-host-field">
            <label htmlFor={`${id}-title`}>Title</label>
            <input id={`${id}-title`} value={draft.title} maxLength={hostListingLimits.titleLength} aria-invalid={errors.title ? true : undefined} aria-describedby={describe("title")} onChange={(event) => update({ title: event.target.value })} />
            {fieldError("title")}
          </div>
          <div className="twig-host-field">
            <label htmlFor={`${id}-description`}>Description</label>
            <textarea id={`${id}-description`} rows={6} value={draft.description} maxLength={hostListingLimits.descriptionLength} aria-invalid={errors.description ? true : undefined} aria-describedby={describe("description")} onChange={(event) => update({ description: event.target.value })} />
            {fieldError("description")}
          </div>
        </fieldset>
        <fieldset>
          <legend>Basics</legend>
          <div className="twig-host-field-row">
            <div className="twig-host-field">
              <label htmlFor={`${id}-capacity`}>Guests</label>
              <GuestPicker id={`${id}-capacity`} value={draft.capacity} capacity={hostListingLimits.maxCapacity} invalid={!!errors.capacity} describedBy={describe("capacity")} onChange={(capacity) => update({ capacity })} />
              {fieldError("capacity")}
            </div>
          </div>
        </fieldset>
        <fieldset>
          <legend>Pricing</legend>
          <div className="twig-host-field-row">
            <div className="twig-host-field">
              <label htmlFor={`${id}-nightlyRate`}>Nightly rate (USD)</label>
              <input id={`${id}-nightlyRate`} inputMode="numeric" value={draft.nightlyRate} aria-invalid={errors.nightlyRate ? true : undefined} aria-describedby={describe("nightlyRate")} onChange={(event) => update({ nightlyRate: event.target.value })} />
              {fieldError("nightlyRate")}
            </div>
          </div>
        </fieldset>
        <fieldset>
          <legend>Amenities</legend>
          {amenityOptions.map((amenity) => (
            <label className="twig-account-check" key={amenity}>
              <input
                type="checkbox"
                checked={draft.amenities.includes(amenity)}
                onChange={(event) => update({
                  amenities: event.target.checked
                    ? [...draft.amenities, amenity]
                    : draft.amenities.filter((item) => item !== amenity),
                })}
              />
              <span><strong>{amenity}</strong></span>
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>Location</legend>
          <dl className="twig-account-static-details">
            <div><dt>Location</dt><dd>{stay.location ?? "Not set"}</dd></div>
            <div><dt>Setting</dt><dd>{stay.setting}</dd></div>
          </dl>
        </fieldset>
        {availability && (
          <fieldset>
            <legend>Availability</legend>
            <dl className="twig-account-static-details">
              <div><dt>Blocked days</dt><dd>{availability.blockedDays}</dd></div>
            </dl>
            <a className="vac-button twig-host-availability-link" href={availability.calendarHref} onClick={(event) => follow(event, availability.calendarHref, onNavigate)}>Open calendar</a>
          </fieldset>
        )}
        {saveError && (
          <div className="twig-trip-error" role="alert">
            <h3>Your changes weren’t saved</h3>
            <p>{saveError}</p>
          </div>
        )}
        <div className="twig-account-settings-actions">
          <button className="vac-button vac-primary" type="submit" disabled={saving || !changed}>{saving ? "Saving…" : saveError ? "Try again" : "Save changes"}</button>
          {edited && !changed && <button className="vac-text-button" type="button" onClick={onReset}>Reset to original</button>}
          <SaveStatus message={changed ? null : statusMessage} />
        </div>
      </form>
    </section>
  );
}

function normalize(draft: HostListingDraft): HostListingDraft {
  return { ...draft, amenities: [...draft.amenities].sort() };
}

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function monthStart(value: string): string {
  return `${value.slice(0, 7)}-01`;
}

function moveMonth(value: string, amount: number): string {
  const date = new Date(`${monthStart(value)}T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + amount);
  return date.toISOString().slice(0, 10);
}

export type AvailabilityCalendarProps = {
  /** Earliest date a host can change, normally today at the stay. */
  minDate: string;
  blockedDates: readonly string[];
  bookedDates: readonly string[];
  /** Saves the selected days as blocked or open. Return false when they couldn't be stored. */
  onSave: (dates: readonly string[], blocked: boolean) => boolean | void;
  label?: string;
  /** The stay's name, shown as the panel's heading. */
  title?: string;
};

function shortDate(value: string): string {
  return dateLabel(value, { month: "short", day: "numeric" });
}

function rangeLabel(start: string, end: string): string {
  return start === end ? shortDate(start) : `${shortDate(start)} – ${shortDate(end)}`;
}

function daysLabel(count: number): string {
  return `${count} ${count === 1 ? "day" : "days"}`;
}

/**
 * An inline month calendar that adds blocks: select a day, or a first and last day, then Block.
 * Existing blocks and booked nights can't be selected; the Blocked dates list beside it is the
 * one place to change a block (Edit) or open it (Remove).
 */
export function AvailabilityCalendar({
  minDate,
  blockedDates,
  bookedDates,
  onSave,
  label: calendarLabel = "Availability",
  title,
}: AvailabilityCalendarProps): ReactElement {
  const [cursor, setCursor] = useState(minDate);
  const [selection, setSelection] = useState<{ start: string; end: string | null } | null>(null);
  const [status, setStatus] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  // The block being changed, while its days are back on the calendar.
  const [editing, setEditing] = useState<BlockedRun | null>(null);
  const moved = useRef(false);
  const grid = useRef<HTMLDivElement>(null);
  const listTitle = useId();
  const first = monthStart(cursor);
  const offset = new Date(`${first}T00:00:00Z`).getUTCDay();
  const gridStart = addDateDays(first, -offset);
  const month = first.slice(0, 7);
  const dayCount = Math.ceil((offset + Number(addDateDays(moveMonth(first, 1), -1).slice(-2))) / 7) * 7;
  const blocked = new Set(blockedDates);
  const booked = new Set(bookedDates);
  const monthTitle = dateLabel(first, { month: "long", year: "numeric" });
  // Past days can't change, so the key counts only days from minDate on.
  const blockedCount = blockedDates.filter((date) => date >= minDate).length;
  const bookedCount = bookedDates.filter((date) => date >= minDate).length;
  const [rangeStart, rangeEnd] = selection
    ? [selection.start, selection.end ?? selection.start].sort()
    : ["", ""];
  // The calendar only adds blocks. Booked nights and other blocks can't be selected; Edit unlocks its own block's days.
  const editingDays = new Set(editing?.dates ?? []);
  const locked = (date: string) => booked.has(date) || (blocked.has(date) && !editingDays.has(date));
  const selected = selection ? datesBetween(rangeStart, rangeEnd).filter((date) => date >= minDate && !locked(date)) : [];
  const selectedSet = new Set(selected);
  const runs = blockedRuns(blockedDates, minDate);

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    grid.current?.querySelector<HTMLButtonElement>(`.vac-date-day[data-date="${cursor}"]`)?.focus();
  }, [cursor]);

  function go(next: string, focus = true) {
    moved.current = focus;
    setCursor(next < minDate ? minDate : next);
  }

  function choose(date: string) {
    // A range can't run across booked or blocked nights: picking past one starts a new range there.
    const extending = selection && !selection.end && !datesBetween(...([selection.start, date].sort() as [string, string])).some(locked);
    setSelection(extending ? { start: selection.start, end: date } : { start: date, end: null });
    setStatus(null);
  }

  function clear() {
    setSelection(null);
    setEditing(null);
  }

  function edit(run: BlockedRun) {
    setEditing(run);
    setSelection({ start: run.start, end: run.end });
    setStatus(null);
    go(run.start);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected.length) return;
    const label = rangeLabel(rangeStart, rangeEnd);
    if (editing) {
      // Block the new days first, then open the old days the new range leaves out.
      const left = editing.dates.filter((date) => !selectedSet.has(date));
      if (onSave(selected, true) === false || (left.length && onSave(left, false) === false)) {
        setStatus({ tone: "error", text: "Your changes weren’t saved. Try again." });
        return;
      }
      setStatus({ tone: "success", text: `Block changed to ${label}` });
      clear();
      return;
    }
    if (onSave(selected, true) === false) {
      setStatus({ tone: "error", text: "Your changes weren’t saved. Try again." });
      return;
    }
    setStatus({ tone: "success", text: `${label} blocked` });
    clear();
  }

  function remove(start: string, end: string, dates: readonly string[]) {
    const label = rangeLabel(start, end);
    if (editing?.start === start) clear();
    setStatus(onSave(dates, false) === false ? { tone: "error", text: "Your changes weren’t saved. Try again." } : { tone: "success", text: `${label} open` });
  }

  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && selection) {
      event.preventDefault();
      clear();
      return;
    }
    const weekday = new Date(`${cursor}T00:00:00Z`).getUTCDay();
    const next = event.key === "ArrowLeft" ? addDateDays(cursor, -1)
      : event.key === "ArrowRight" ? addDateDays(cursor, 1)
      : event.key === "ArrowUp" ? addDateDays(cursor, -7)
      : event.key === "ArrowDown" ? addDateDays(cursor, 7)
      : event.key === "Home" ? addDateDays(cursor, -weekday)
      : event.key === "End" ? addDateDays(cursor, 6 - weekday)
      : event.key === "PageUp" ? moveMonth(cursor, -1)
      : event.key === "PageDown" ? moveMonth(cursor, 1)
      : null;
    if (!next) return;
    event.preventDefault();
    go(next);
  }

  // Keep one day in the tab order even when the cursor lands on a booked or past day.
  const tabbable = (() => {
    for (let index = 0; index < dayCount; index++) {
      const date = addDateDays(gridStart, index);
      if (date === cursor && date.slice(0, 7) === month && date >= minDate && !locked(date)) return date;
    }
    for (let index = 0; index < dayCount; index++) {
      const date = addDateDays(gridStart, index);
      if (date.slice(0, 7) === month && date >= minDate && !locked(date)) return date;
    }
    return null;
  })();

  return (
    <div className="twig-availability">
      {title && (
        <header className="twig-availability-header">
          <h2>{title}</h2>
          <p className="twig-account-muted">Select a day or range to block it.</p>
        </header>
      )}
      <div className="twig-availability-body">
      <div className="twig-availability-calendar" role="group" aria-label={calendarLabel}>
        <div className="vac-date-heading">
          <button type="button" aria-label="Previous month" disabled={moveMonth(first, -1).slice(0, 7) < minDate.slice(0, 7)} onClick={() => go(moveMonth(first, -1), false)}>‹</button>
          <strong aria-live="polite">{monthTitle}</strong>
          <button type="button" aria-label="Next month" onClick={() => go(moveMonth(first, 1), false)}>›</button>
        </div>
        <div ref={grid} className="vac-date-grid" aria-label={monthTitle} onKeyDown={keyboard}>
          {weekdays.map((day) => <span key={day} className="vac-date-weekday" aria-hidden="true">{day}</span>)}
          {Array.from({ length: dayCount }, (_, index) => {
            const date = addDateDays(gridStart, index);
            const current = date.slice(0, 7) === month;
            const isBooked = booked.has(date);
            const isSelected = current && selectedSet.has(date);
            const full = dateLabel(date, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
            const state = isBooked ? ", booked" : blocked.has(date) ? ", blocked" : "";
            return (
              <button
                key={date}
                type="button"
                className="vac-date-day"
                data-date={date}
                data-booked={isBooked && current ? "true" : undefined}
                data-selected={isSelected ? "true" : undefined}
                disabled={!current || date < minDate || locked(date)}
                aria-label={`${full}${state}${isSelected ? ", selected" : ""}`}
                aria-pressed={current && !isBooked ? blocked.has(date) : undefined}
                tabIndex={date === tabbable ? 0 : -1}
                onFocus={() => { if (current) setCursor(date); }}
                onClick={() => choose(date)}
              >
                {Number(date.slice(-2))}
              </button>
            );
          })}
        </div>
        <ul className="twig-calendar-key">
          <li><span className="twig-calendar-swatch" data-state="blocked" aria-hidden="true" />Blocked ({blockedCount})</li>
          <li><span className="twig-calendar-swatch" data-state="booked" aria-hidden="true" />Booked ({bookedCount})</li>
        </ul>
        {selection && (
          <form className="twig-account-settings twig-calendar-selection" onSubmit={save}>
            <p className="twig-calendar-selection-range">{rangeLabel(rangeStart, rangeEnd)}</p>
            {!selection.end ? <p className="twig-account-muted">Select another day to choose a range.</p>
              : editing && <p className="twig-account-muted">Select new days to change this block.</p>}
            <div className="twig-account-settings-actions">
              <button type="submit" className="vac-button vac-primary" disabled={!selected.length}>{editing ? "Save" : "Block"}</button>
              <button type="button" className="vac-text-button" onClick={clear}>Cancel</button>
            </div>
          </form>
        )}
        <SaveStatus className="twig-calendar-status" message={status?.tone === "success" ? status.text : null} />
        {status?.tone === "error" && <p className="twig-account-error twig-calendar-status" role="alert">{status.text}</p>}
      </div>
      <section className="twig-host-blocks" aria-labelledby={listTitle}>
        <h3 id={listTitle}>Blocked dates</h3>
        {runs.length ? (
          <ul className="twig-host-block-list">
            {runs.map((run) => (
              <li key={run.start} aria-current={editing?.start === run.start ? "true" : undefined}>
                <span><strong>{rangeLabel(run.start, run.end)}</strong><small>{daysLabel(run.dates.length)}</small></span>
                <span className="twig-host-block-actions">
                  <button type="button" className="vac-text-button" aria-label={`Edit block ${rangeLabel(run.start, run.end)}`} onClick={() => edit(run)}>Edit</button>
                  <button type="button" className="vac-text-button" aria-label={`Remove block ${rangeLabel(run.start, run.end)}`} onClick={() => remove(run.start, run.end, run.dates)}>Remove</button>
                </span>
              </li>
            ))}
          </ul>
        ) : <p className="twig-account-muted">No blocked dates.</p>}
      </section>
      </div>
    </div>
  );
}

export type HostCalendarViewProps = Omit<AvailabilityCalendarProps, "label"> & {
  listingTitle: string;
  /** A HostStayPicker, shown under the title. */
  stayPicker?: ReactNode;
};

export function HostCalendarView({ listingTitle, stayPicker, ...calendar }: HostCalendarViewProps): ReactElement {
  return (
    <section className="twig-host-layout twig-account-page" aria-labelledby="twig-host-calendar-title">
      <h1 id="twig-host-calendar-title">Calendar</h1>
      {stayPicker}
      <AvailabilityCalendar {...calendar} title={listingTitle} label={`${listingTitle} availability`} />
    </section>
  );
}

function CheckIcon(): ReactElement {
  return <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>;
}

function IdCardIcon(): ReactElement {
  return <svg viewBox="0 0 48 32" focusable="false" aria-hidden="true"><rect x="1" y="1" width="46" height="30" rx="3" /><circle cx="14" cy="14" r="5" /><path d="M6 26c1.5-4 4.5-6 8-6s6.5 2 8 6M28 10h13M28 16h13M28 22h8" /></svg>;
}

export type HostVerifiedMarkerProps = { label?: string };

/** Shown to guests under a verified host's name. */
export function HostVerifiedMarker({ label = "Identity verified" }: HostVerifiedMarkerProps): ReactElement {
  return <p className="twig-host-verified"><CheckIcon />{label}</p>;
}

const sideLabel: Record<HostIdSide, string> = { front: "Front of ID", back: "Back of ID" };
const sidePhrase: Record<HostIdSide, string> = { front: "front of ID", back: "back of ID" };

type IdPhotoTileProps = { side: HostIdSide; added: boolean; onAdd: () => void; onRemove: () => void; disabled?: boolean };

/** A placeholder for one side of the ID. A sample image stands in for a real photo. */
function IdPhotoTile({ side, added, onAdd, onRemove, disabled }: IdPhotoTileProps): ReactElement {
  return (
    <div className="twig-id-tile" data-added={added ? "true" : undefined}>
      <span className="twig-id-tile-image"><IdCardIcon />{added && <span className="twig-id-tile-check"><CheckIcon /></span>}</span>
      <strong>{sideLabel[side]}</strong>
      {added
        ? <button type="button" className="vac-text-button" aria-label={`Remove ${sidePhrase[side]}`} disabled={disabled} onClick={onRemove}>Remove</button>
        : <button type="button" className="vac-button" aria-label={`Add sample photo, ${sidePhrase[side]}`} disabled={disabled} onClick={onAdd}>Add sample photo</button>}
    </div>
  );
}

/** The outcome of a simulated check: verified, the ID wasn't accepted, or the result couldn't be stored. */
export type HostVerificationResult = "verified" | "failed" | "error";

export type HostVerificationViewProps = {
  verification: HostVerification;
  /** Runs the simulated check. The view shows “Checking…” until it settles. */
  onSubmit: (idType: HostIdType) => Promise<HostVerificationResult> | HostVerificationResult;
  /** Where Cancel and Done go: the account settings that link here. */
  returnHref: string;
  onNavigate?: HostNavigationHandler;
};

type VerificationStep = "type" | "photos" | "review";

export function HostVerificationView({ verification, onSubmit, returnHref, onNavigate }: HostVerificationViewProps): ReactElement {
  const id = useId();
  const [step, setStep] = useState<VerificationStep>("type");
  const [idType, setIdType] = useState<HostIdType | null>(null);
  const [photos, setPhotos] = useState<readonly HostIdSide[]>([]);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const moved = useRef(false);
  const type = idType ? hostIdType(idType) : null;
  const sides: readonly HostIdSide[] = type?.sides ?? [];
  const stepNumber = step === "type" ? 1 : step === "photos" ? 2 : 3;

  // Moves focus to the new step's first control so keyboard and screen reader users follow along.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    form.current?.querySelector<HTMLElement>("input:not(:disabled), button:not(:disabled)")?.focus();
  }, [step]);

  function go(next: VerificationStep) {
    moved.current = true;
    setStep(next);
  }

  function cancel() {
    if (onNavigate) onNavigate(returnHref);
    else window.location.assign(returnHref);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step === "type") { if (idType) { setError(null); go("photos"); } return; }
    if (step === "photos") { if (sides.every((side) => photos.includes(side))) { setError(null); go("review"); } return; }
    if (!idType || checking) return;
    setChecking(true);
    setError(null);
    const result = await onSubmit(idType);
    setChecking(false);
    if (result === "failed") {
      setPhotos([]);
      setError("We couldn’t verify this ID. Add new photos and try again.");
      go("photos");
    } else if (result === "error") {
      setError("Your verification wasn’t saved. Try again.");
    }
  }

  if (verification.status === "verified") {
    return (
      <section className="twig-host-layout twig-account-page" aria-labelledby={`${id}-title`}>
        <h1 id={`${id}-title`}>Identity verified</h1>
        <a className="vac-button vac-primary twig-host-verification-done" href={returnHref} onClick={(event) => follow(event, returnHref, onNavigate)}>Done</a>
      </section>
    );
  }

  return (
    <section className="twig-host-layout twig-account-page" aria-labelledby={`${id}-title`}>
      <h1 id={`${id}-title`}>Verify your identity</h1>
      <p className="twig-account-muted twig-host-verification-step">Step {stepNumber} of 3</p>
      <form ref={form} className="twig-account-settings twig-host-form twig-host-verification" onSubmit={submit} aria-busy={checking || undefined}>
        {error && <div className="twig-trip-error" role="alert"><p>{error}</p></div>}
        {step === "type" && (
          <fieldset>
            <legend>Choose an ID</legend>
            {hostIdTypes.map((option) => (
              <label className="twig-account-check" key={option.id}>
                <input type="radio" name={`${id}-type`} checked={idType === option.id} onChange={() => { setIdType(option.id); setPhotos([]); }} />
                <span><strong>{option.label}</strong></span>
              </label>
            ))}
          </fieldset>
        )}
        {step === "photos" && type && (
          <fieldset>
            <legend>Add photos of your {type.phrase}</legend>
            <div className="twig-id-tiles">
              {sides.map((side) => (
                <IdPhotoTile
                  key={side}
                  side={side}
                  added={photos.includes(side)}
                  onAdd={() => { setPhotos((current) => [...current, side]); setError(null); }}
                  onRemove={() => setPhotos((current) => current.filter((item) => item !== side))}
                />
              ))}
            </div>
          </fieldset>
        )}
        {step === "review" && type && (
          <fieldset>
            <legend>Review</legend>
            <dl className="twig-account-static-details">
              <div><dt>ID</dt><dd>{type.label}</dd></div>
              <div><dt>Photos</dt><dd>{sides.map((side) => sideLabel[side]).join(", ")}</dd></div>
            </dl>
          </fieldset>
        )}
        <div className="twig-account-settings-actions">
          <button
            type="submit"
            className="vac-button vac-primary"
            disabled={checking || (step === "type" && !idType) || (step === "photos" && !sides.every((side) => photos.includes(side)))}
          >
            {step === "review" ? (checking ? "Checking…" : "Submit") : "Continue"}
          </button>
          {step === "type"
            ? <button type="button" className="vac-text-button" onClick={cancel}>Cancel</button>
            : <button type="button" className="vac-text-button" disabled={checking} onClick={() => { setError(null); go(step === "review" ? "photos" : "type"); }}>Back</button>}
        </div>
        <p className="twig-account-muted twig-calendar-status" role="status">{checking ? "Checking your ID…" : ""}</p>
      </form>
    </section>
  );
}

export type HostProfileViewProps = {
  name: string;
  species?: string | null;
  biography?: string | null;
  /** Shown as an Identity verification row when the host's identity check passed. */
  verified?: boolean;
  /** The host's stay cards, rendered by the site. */
  children?: ReactNode;
};

/** A host's public profile, opened from “Your host” on a stay. */
export function HostProfileView({ name, species, biography, verified = false, children }: HostProfileViewProps): ReactElement {
  const id = useId();
  return (
    <section className="twig-host-layout twig-account-page twig-profile-page twig-host-profile" aria-labelledby={`${id}-title`}>
      <h1 id={`${id}-title`}>{name}</h1>
      <div className="twig-profile-card">
        <div className="twig-profile-card-intro">
          <DefaultAvatarIcon className="twig-profile-avatar-large" />
          <div>
            <span className="vac-eyebrow">Twig host</span>
            <h2>{name}</h2>
            {species && <p className="twig-host-profile-species">{species}</p>}
          </div>
        </div>
        {biography && (
          <div className="twig-profile-bio">
            <div className="twig-profile-bio-header"><h2>About</h2></div>
            <p>{biography}</p>
          </div>
        )}
        {verified && (
          <dl className="twig-profile-facts">
            <div><dt>Identity verification</dt><dd><span className="twig-verified-status"><CheckIcon />Verified</span></dd></div>
          </dl>
        )}
      </div>
      {children && (
        <section className="twig-host-profile-stays" aria-labelledby={`${id}-stays`}>
          <h2 id={`${id}-stays`}>{name}’s stays</h2>
          {children}
        </section>
      )}
    </section>
  );
}
