import { useId, useState, type FormEvent, type MouseEvent, type ReactElement, type ReactNode } from "react";
import type { Stay } from "./catalog.js";
import { SaveStatus } from "./Account.js";
import type { HostStaySummary } from "./Hosting.js";
import { coverName } from "./protection.js";
import {
  cardLabel,
  demoBankAccount,
  demoCard,
  moneyLabel,
  payoutTotal,
  shortDateLabel,
  stayDatesLabel,
  type HostPayout,
  type PayoutMethod,
} from "./payments.js";

/** Simulated payment views. Card and bank fields are read-only demo values, like the demo logins. */

export type PaymentNavigationHandler = (href: string) => void;

function follow(event: MouseEvent<HTMLAnchorElement>, href: string, onNavigate?: PaymentNavigationHandler) {
  if (!onNavigate) return;
  event.preventDefault();
  onNavigate(href);
}

const shortDate = shortDateLabel;
const stayDates = stayDatesLabel;

function DemoHint({ children }: { children: ReactNode }): ReactElement {
  return (
    <p className="twig-login-hint twig-account-muted">
      <svg className="twig-login-hint-icon" viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="8" />
        <path d="M10 9v5" />
        <circle cx="10" cy="6" r="0.7" fill="currentColor" stroke="none" />
      </svg>
      <span>{children}</span>
    </p>
  );
}

/** The pre-filled demo card. Nothing can be typed, so no real card details reach the page. */
export function DemoCardFields({ holder }: { holder: string }): ReactElement {
  const id = useId();
  return (
    <div className="twig-payment-fields">
      <DemoHint>Use the pre-filled demo card</DemoHint>
      <label htmlFor={`${id}-name`}>Name on card</label>
      <input id={`${id}-name`} type="text" value={holder} readOnly />
      <label htmlFor={`${id}-number`}>Card number</label>
      <input id={`${id}-number`} type="text" value={demoCard.number} readOnly />
      <div className="twig-payment-row">
        <div>
          <label htmlFor={`${id}-expiry`}>Expiration</label>
          <input id={`${id}-expiry`} type="text" value={demoCard.expiry} readOnly />
        </div>
        <div>
          <label htmlFor={`${id}-cvc`}>CVC</label>
          <input id={`${id}-cvc`} type="text" value={demoCard.cvcMask} aria-label="CVC, masked" readOnly />
        </div>
      </div>
      <label htmlFor={`${id}-postal`}>ZIP code</label>
      <input id={`${id}-postal`} type="text" value={demoCard.postalCode} readOnly />
    </div>
  );
}

/** The pre-filled demo bank account for payouts. */
export function DemoBankFields({ holder }: { holder: string }): ReactElement {
  const id = useId();
  return (
    <div className="twig-payment-fields">
      <DemoHint>Use the pre-filled demo bank account</DemoHint>
      <label htmlFor={`${id}-holder`}>Account holder</label>
      <input id={`${id}-holder`} type="text" value={holder} readOnly />
      <label htmlFor={`${id}-bank`}>Bank</label>
      <input id={`${id}-bank`} type="text" value={demoBankAccount.bank} readOnly />
      <label htmlFor={`${id}-routing`}>Routing number</label>
      <input id={`${id}-routing`} type="text" value={demoBankAccount.routing} readOnly />
      <label htmlFor={`${id}-account`}>Account number</label>
      <input id={`${id}-account`} type="text" value={demoBankAccount.accountMask} aria-label="Account number, masked" readOnly />
    </div>
  );
}

export type CheckoutPriceLine = { label: string; detail?: string; amountCents: number };

export type CheckoutViewProps = {
  stay: Stay;
  stayTitle: string;
  renderImage: (stay: Stay) => ReactNode;
  dateLabel: string;
  guestsLabel: string;
  lines: readonly CheckoutPriceLine[];
  totalCents: number;
  /** The signed-in traveler's name, shown on the demo card. */
  holder: string;
  processing?: boolean;
  errorMessage?: string;
  onPay: () => void;
  backHref: string;
  onNavigate?: PaymentNavigationHandler;
};

export function CheckoutView({
  stay,
  stayTitle,
  renderImage,
  dateLabel,
  guestsLabel,
  lines,
  totalCents,
  holder,
  processing = false,
  errorMessage,
  onPay,
  backHref,
  onNavigate,
}: CheckoutViewProps): ReactElement {
  const id = useId();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!processing) onPay();
  }
  return (
    <section className="twig-host-layout twig-account-page twig-checkout" aria-labelledby={`${id}-title`}>
      <a className="vac-text-button twig-checkout-back" href={backHref} onClick={(event) => follow(event, backHref, onNavigate)}>← Back</a>
      <h1 id={`${id}-title`}>Confirm and pay</h1>
      <div className="twig-checkout-grid">
        <form className="twig-account-settings twig-checkout-main" onSubmit={submit} aria-describedby={errorMessage ? `${id}-error` : undefined}>
          <fieldset>
            <legend>Your trip</legend>
            <dl className="twig-account-static-details">
              <div><dt>Dates</dt><dd>{dateLabel}</dd></div>
              <div><dt>Guests</dt><dd>{guestsLabel}</dd></div>
            </dl>
          </fieldset>
          <fieldset>
            <legend>Pay with</legend>
            <DemoCardFields holder={holder} />
          </fieldset>
          <GuestCoverPanel />
          {errorMessage && <p id={`${id}-error`} className="twig-account-error" role="alert">{errorMessage}</p>}
          <button className="vac-button vac-primary twig-checkout-pay" type="submit" disabled={processing} aria-busy={processing || undefined}>
            {processing ? "Processing…" : "Confirm and pay"}
          </button>
          <p className="twig-account-muted" role="status">{processing ? "Processing your payment…" : ""}</p>
        </form>
        <aside className="twig-account-settings twig-checkout-summary" aria-label="Price details">
          <fieldset>
            <legend>Price details</legend>
            <div className="twig-checkout-stay">
              <div className="twig-checkout-image">{renderImage(stay)}</div>
              <div>
                <p className="twig-checkout-stay-title">{stayTitle}</p>
                <p className="twig-account-muted">{stay.location}</p>
              </div>
            </div>
            <dl className="twig-checkout-price">
              {lines.map((line) => (
                <div key={line.label}>
                  <dt>{line.label}{line.detail && <span>{line.detail}</span>}</dt>
                  <dd>{moneyLabel(line.amountCents)}</dd>
                </div>
              ))}
              <div className="twig-checkout-total">
                <dt>Total</dt>
                <dd>{moneyLabel(totalCents)}</dd>
              </div>
            </dl>
          </fieldset>
        </aside>
      </div>
    </section>
  );
}

export type PaymentHistoryItem = {
  id: string;
  stayTitle: string;
  checkIn: string;
  checkOut: string;
  amountCents: number;
  paidOn: string;
  refundedOn?: string;
};

export type PaymentsViewProps = {
  holder: string;
  payments: readonly PaymentHistoryItem[];
  /** Hosts also manage where payouts go. Leave out for travelers. */
  payout?: {
    method: PayoutMethod | null;
    /** Each returns false when the change wasn't saved. */
    onAdd: () => boolean;
    onRemove: () => boolean;
  };
};

export function PaymentsView({ holder, payments, payout }: PaymentsViewProps): ReactElement {
  const id = useId();
  const [adding, setAdding] = useState(false);
  const [status, setStatus] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!payout) return;
    if (!payout.onAdd()) {
      setStatus({ tone: "error", text: "Your payout method wasn’t saved. Try again." });
      return;
    }
    setAdding(false);
    setStatus({ tone: "success", text: "Payout method added" });
  }

  function remove() {
    if (!payout) return;
    setStatus(payout.onRemove()
      ? { tone: "success", text: "Payout method removed" }
      : { tone: "error", text: "Your change wasn’t saved. Try again." });
  }

  return (
    <section className="twig-account-page twig-payments" aria-labelledby={`${id}-title`}>
      <h1 id={`${id}-title`}>Payments</h1>
      <div className="twig-account-settings">
        <fieldset>
          <legend>Payment method</legend>
          <dl className="twig-account-static-details">
            <div><dt>Card</dt><dd>{cardLabel(demoCard)}</dd></div>
            <div><dt>Expires</dt><dd>{demoCard.expiry}</dd></div>
          </dl>
        </fieldset>
        <fieldset>
          <legend>Payment history</legend>
          {payments.length ? (
            <ul className="twig-money-list">
              {payments.map((payment) => (
                <li key={payment.id}>
                  <span className="twig-money-item"><strong>{payment.stayTitle}</strong><small>{stayDates(payment.checkIn, payment.checkOut)}</small></span>
                  <span className="twig-money-amount">
                    <strong>{moneyLabel(payment.amountCents)}</strong>
                    <small>{payment.refundedOn ? `Refunded ${shortDate(payment.refundedOn)}` : `Paid ${shortDate(payment.paidOn)}`}</small>
                  </span>
                </li>
              ))}
            </ul>
          ) : <p className="twig-account-muted twig-pay-empty">No payments yet.</p>}
        </fieldset>
        {payout && (
          <fieldset>
            <legend>Payout method</legend>
            {payout.method ? (
              <>
                <dl className="twig-account-static-details">
                  <div><dt>Bank</dt><dd>{payout.method.bank}</dd></div>
                  <div><dt>Account</dt><dd>Ending in {payout.method.last4}</dd></div>
                </dl>
                <div className="twig-account-settings-actions">
                  <button type="button" className="vac-text-button" onClick={remove}>Remove payout method</button>
                  <SaveStatus message={status?.tone === "success" ? status.text : null} />
                </div>
              </>
            ) : adding ? (
              <form className="twig-pay-form" onSubmit={add}>
                <DemoBankFields holder={holder} />
                <div className="twig-account-settings-actions">
                  <button type="submit" className="vac-button vac-primary">Save</button>
                  <button type="button" className="vac-text-button" onClick={() => setAdding(false)}>Cancel</button>
                </div>
              </form>
            ) : (
              <div className="twig-account-settings-actions">
                <button type="button" className="vac-button vac-primary" onClick={() => { setAdding(true); setStatus(null); }}>Add payout method</button>
                <SaveStatus message={status?.tone === "success" ? status.text : null} />
              </div>
            )}
            {status?.tone === "error" && <p className="twig-account-error" role="alert">{status.text}</p>}
          </fieldset>
        )}
      </div>
    </section>
  );
}

function MoneyIcon(): ReactElement {
  return <svg viewBox="0 0 24 24" focusable="false"><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M7 9.5v5m10-5v5" /></svg>;
}

const payoutStatus = {
  upcoming: (payout: HostPayout) => `Pays ${shortDate(payout.payoutOn)}`,
  held: () => "On hold",
  paid: (payout: HostPayout) => `Paid ${shortDate(payout.payoutOn)}`,
} as const;

const coveredEvents = ["Your host cancels", "You can’t check in", "The stay isn’t as listed"] as const;

/** Sticks & Stones comes with every booking; guests don't buy or opt in. */
export function GuestCoverPanel(): ReactElement {
  return (
    <fieldset className="twig-cover">
      <legend>{coverName}</legend>
      <p className="twig-cover-note">Free. We’ll rebook or refund you if:</p>
      <ul className="twig-cover-list">
        {coveredEvents.map((item) => (
          <li key={item}><svg viewBox="0 0 24 24" focusable="false" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>{item}</li>
        ))}
      </ul>
    </fieldset>
  );
}

export type HostEarningsViewProps = {
  stays: readonly HostStaySummary[];
  payouts: readonly HostPayout[];
  hasPayoutMethod: boolean;
  /** Where the host adds a payout method. */
  payoutMethodHref: string;
  onNavigate?: PaymentNavigationHandler;
};

export function HostEarningsView({ stays, payouts, hasPayoutMethod, payoutMethodHref, onNavigate }: HostEarningsViewProps): ReactElement {
  const id = useId();
  const titles = new Map(stays.map(({ stay, title }) => [stay.id, title || stay.title || `${stay.setting} stay`]));
  const shown = payouts.filter((payout) => titles.has(payout.stayId));
  const open = shown.filter((payout) => payout.status !== "paid");
  const paid = shown.filter((payout) => payout.status === "paid");
  const row = (payout: HostPayout) => (
    <li key={payout.id}>
      <span className="twig-money-item">
        <strong>{payout.kind === "reimbursement" ? "Damage reimbursement" : payout.guestName}</strong>
        <span>{payout.kind === "reimbursement" ? `${titles.get(payout.stayId)}, ${payout.guestName}` : titles.get(payout.stayId)}</span>
        <small>{stayDates(payout.checkIn, payout.checkOut)}</small>
      </span>
      <span className="twig-money-amount">
        <strong>{moneyLabel(payout.amountCents)}</strong>
        <small data-status={payout.status}>{payoutStatus[payout.status](payout)}</small>
      </span>
    </li>
  );
  return (
    <section className="twig-host-layout twig-account-page twig-earnings" aria-labelledby={`${id}-title`}>
      <h1 id={`${id}-title`}>Earnings</h1>
      {!hasPayoutMethod && (
        <div className="twig-earnings-setup">
          <p>Add a payout method to get paid.</p>
          <a className="vac-button vac-primary" href={payoutMethodHref} onClick={(event) => follow(event, payoutMethodHref, onNavigate)}>Add payout method</a>
        </div>
      )}
      {shown.length ? (
        <>
          <dl className="twig-account-static-details twig-earnings-totals">
            <div><dt>Upcoming</dt><dd>{moneyLabel(payoutTotal(shown, ["upcoming", "held"]))}</dd></div>
            <div><dt>Paid out</dt><dd>{moneyLabel(payoutTotal(shown, ["paid"]))}</dd></div>
          </dl>
          <div className="twig-account-settings">
            <fieldset>
              <legend>Upcoming</legend>
              {open.length ? <ul className="twig-money-list">{open.map(row)}</ul> : <p className="twig-account-muted twig-pay-empty">No upcoming payouts.</p>}
            </fieldset>
            <fieldset>
              <legend>Paid</legend>
              {paid.length ? <ul className="twig-money-list">{paid.map(row)}</ul> : <p className="twig-account-muted twig-pay-empty">No payouts yet.</p>}
            </fieldset>
          </div>
        </>
      ) : (
        <div className="twig-account-empty">
          <span className="twig-account-empty-icon" aria-hidden="true"><MoneyIcon /></span>
          <h2>No earnings yet</h2>
          <p>Payouts appear here once guests book.</p>
        </div>
      )}
    </section>
  );
}
