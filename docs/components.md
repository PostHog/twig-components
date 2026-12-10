# Component reference

Import only the pieces you need from `@posthog/twig-components/<path>`. React is a peer dependency: the host supplies React 18 or 19. Import `catalog.css` for Twig views and `lab.css` for the playground. See [integration](integration.md) for styling and update boundaries. All existing and new UI must follow the approved [visual system](design-system.md); this reference does not authorize alternate styling or host overrides.

“Used in Twig” describes the Twig.com integration. Twig.com pins an exact package build (currently its checked-in local brand archive; see the host README), while the PostHog 101 guide integration is still in progress.

`SupportAgent` from `/support-agent` also supports `compact` for guide figures. It keeps the real support header, message layout, typing status, and composer. Pass `draft` for a prepared message, and `onSend` for local interactions. Omit `onSend` for a read-only preview and `onReset` when the host provides Reset. Existing website and lab props keep their behavior.

## Website views and data

| Import path | Export | What it does | Used in Twig / what the host supplies |
| --- | --- | --- | --- |
| `/compact-ai-chat` | `CompactAiChat`, `CompactRecommendedStay` | Fixed compact conversation and controlled saved listing | Host owns scripted messages, local navigation, image rendering, and save state. |
| `/evidence-tabs` | `EvidenceTabs` | Connected keyboard-accessible evidence selector | Host supplies options, selection, optional panel, and disabled state. |
| `/trip-planner` | `TripPlanner`, `TripPlannerProps`, `AiSearchIcon` | Scripted forest → beach → kitchen → city-failure chat, with read-only prefilled prompts, a floating chat window, a compact composer, a short typing state, and reset. | Host supplies `stays`, `renderStayLink`, optional lab-only `scenario`, `accessory`, `inputId`, `hidden`, `windowClassName`, `windowAction`, `launcherLabel`, `canSendMessage`, `onReset`, and `onRequestComplete`. No model calls, persistence, or event capture. See [conversation contract](trip-planner.md). |
| `/trip-planner-lab` | `TripPlannerWalkthrough`, `TripPlannerLabProvider`, `useTripPlannerLab` | Walkthrough: session/trace/generation hierarchy, captured chat, a wrong recommendation, a failing capacity evaluation, investigation, fix, and the same evaluation passing. | Host connects chat completion to `record`, keys chat by `revision`, supplies stays, an optional `renderStayCard` for the actual homepage card, an `onAllLabs` callback for lesson navigation, and optional `onEvaluate(phase)` for a learner running the before/after check. Instructions point learners to the actual Twig controls. Load `lab.css` in the lab theme. |
| `/trip-planner-state` | `replyToTripPlanner`, `initialTripPlannerState`, `tripPlannerSuggestions`, prompts, limits, and types | Pure, bounded conversation rules and catalog-backed responses. | Shared by the planner and regression tests. |
| `/trip-planner-evaluations` | `plannerRegressionDataset`, `plannerCapacityScorer`, `scorePlannerCapacity`, `runPlannerRegression` | Versioned capacity cases and boolean, numeric, and categorical scores for guide comparisons. | Local deterministic checks. No judge, hosted dataset, or SDK upload. N/A is excluded from pass rates. |
| `/trip-planner-records` | `createTripPlannerRequest`, `tripPlannerModel`, request, message, identity, and record types | Builds a catalog-backed answer and a matching PostHog generation with conversation history, token usage, cost, and duration. | Local teaching data only. Caller supplies IDs and start time. No provider call or event upload. |
| `/account` | `SaveStatus`, `saveStatusMs`, `LoginView`, `ProfileMenu`, `AccountLayout`, `ProfileOverview`, `SavedStaysView`, `BookedStaysView`, `AccountSettingsView`, types | Reusable Twig account visuals, accessible profile-menu behavior, traveler profile, empty/populated stay views, and settings form. `SaveStatus` is the saved-change message (cobalt check, clears after four seconds) used by settings, the listing editor, the calendar and payments; errors stay separate. `ProfileOverview` and `AccountSettingsView` take an optional `identity` (`AccountIdentity`): the profile and settings show it as an Identity verification row with Verify, as on Airbnb. `ProfileOverview` also takes `roleLabel` (“Twig host” for hosts). | Host supplies profile content, fixed login email, state, callbacks, routes, images, bookings, persistence, and analytics. |
| `/account` | `TripDetailsView` | Displays trip details when they load (with the payment when the booking has one, or the refund once canceled), or only the recoverable error when they fail. Its Contact support button stays disabled until support is available. `BookedStaysView` places Cancel stay beside Trip details on the booking card. | Host supplies selected booking, host name, error state, retry, and cancellation callbacks. |
| `/hosting` | `HostReservationsView`, `HostStayPicker`, `HostVerificationView`, `HostVerifiedMarker`, `HostProfileView`, `HostListingEditor`, `AvailabilityCalendar`, `HostCalendarView`, `reservationDates` | Host-side views for Woody's demo hosting: Reservations (upcoming reservations across the host’s stays, each card naming its stay, or the empty state), a stay picker that renders only for hosts with two or more stays (the editor and calendar take it as `stayPicker`), a listing editor with field validation, save/saving/error states and Reset to original, and an inline availability calendar: select free days, then Block or Cancel. It confirms each save (“Dec 10 – Dec 15 blocked”), counts upcoming blocked and booked days in its key, and lists upcoming blocked runs with Edit (reselect the days, then Save) and Remove — the only way to change or open a block. The editor can show an Availability row linking to the calendar. `HostVerificationView` steps through ID type, sample photo tiles (no file input; nothing real is collected) and review, shows “Checking…” while the host’s `onSubmit` settles (`verified`, `failed` or `error`), and then shows “Identity verified” with Done (to `returnHref`, the account settings). `HostVerifiedMarker` is an “Identity verified” line (not used on stay pages), and `HostProfileView` is a host’s public profile (bio, identity verification, and the site’s stay cards as children). | Host supplies its stays with saved titles, the chosen stay, reservations (with `stayId`), images, routes, persistence, and the save outcome. The views keep only their form draft and calendar month. |
| `/payments` | `demoCard`, `demoBankAccount`, `demoCardPayment`, `cardLabel`, `moneyLabel`, `shortDateLabel`, `stayDatesLabel`, `payoutDate`, `hostPayouts`, `payoutTotal`, `isBookingPayment`, `isPayoutMethod`, types | Simulated payments. The card and bank account are pre-filled demo values, like the demo logins; a booking keeps only the amount, brand, last four digits and paid/refunded dates. Payouts release the day after check-in, and are held until the host adds a payout method. | Host stores payments with bookings and the payout method in host state; nothing is charged or sent. |
| `/payments-ui` | `CheckoutView`, `PaymentsView`, `HostEarningsView`, `GuestCoverPanel`, `DemoCardFields`, `DemoBankFields`, types | Confirm and pay (trip, read-only demo card, Sticks & Stones panel, price details, Processing…, error), the account Payments section (card, history, and a payout method for hosts), and host Earnings (totals, upcoming and paid payouts including damage reimbursements, Add payout method). | Host supplies the stay, prices, payments, payouts and routes. |
| `/protection` | `coverName`, `hostCoverage`, `claimWindowDays`, `claimReviewMs`, `claimLimits`, `claimDeclineAboveCents`, `damageCategories`, `damageLabel`, `parseClaimAmount`, `claimableReservations`, `recentGuestStays`, `newClaim`, `claimOutcome`, `claimDecisionDue`, `claimReimbursements`, `isDamageCategory`, `isProtectionClaim`, types | Sticks & Stones, simulated guest and host protection, free and automatic like Airbnb’s AirCover: $3M damage and $1M liability for hosts. Hosts claim once per stay that started and ended in the last 14 days; a claim is Under review for four seconds, then approved (or declined above $10,000) and paid out that day. `recentGuestStays` gives two fictional finished stays so a claim can be tried. | Host stores claims in host state and runs the review timer; no insurer, claim or photo leaves the browser. |
| `/messages` | `messageLimits`, `replyDelayMs`, `initialMessagesState`, `cannedReply`, `messageBody`, `messagesReducer`, `visibleMessages`, `nextReplyAt`, `isUnread`, `isChatMessage`, `parseMessagesState`, types | Simulated messaging. Conversations open only after a booking; every reply is canned (keyword-matched host or guest replies) and stored with a future time so it appears after `replyDelayMs`, even after a reload. | Host stores state per signed-in person, builds conversations from bookings, and adds booking notes; nothing is sent. |
| `/support-cases` | `supportAgentName`, `supportTeamName`, `supportReplyDelayMs`, `supportTopics`, `supportTopicLabel`, `isSupportTopic`, `caseLabel`, `openingReply`, `supportReply`, `newSupportCase`, `supportReducer`, `isSupportCase`, `parseSupportState`, `initialSupportState`, types | Simulated human support. The AI support agent answers first; a case opens only when the visitor asks for a person. Cases keep the AI chat, number from 1041, and get canned replies from Robin at Twig Support after `supportReplyDelayMs`. | Host stores state per signed-in person and supplies the AI chat; nothing is sent. |
| `/support-cases-ui` | `SupportEscalation`, types | “Talk to a person” under the AI support agent (or “Sign in to talk to a person”), opening a form: topic radios, booking radios with “Not about a booking”, optional details, a muted note that the AI chat is included, then Send to Twig Support (Sending…) and Cancel. | Host supplies bookings, the preselected booking, `onSubmit` returning the case page, and routes. |
| `/messages-ui` | `InboxView`, `ConversationView`, types | Messages inbox (title and empty title can change, as for Support cases; one row per conversation in a panel, unread name in bold with a cobalt dot, empty state) and a conversation (← Back, other person as title, muted stay and dates, a Messages panel with a transcript, centered muted dated notes, “No messages yet”, “… is typing…”, and a bordered Message box with an always-enabled Send that asks for text when empty). | Host supplies conversations, entries, send and routes. |
| `/protection-ui` | `HostProtectionView`, `HostClaimView`, types | Host Protection (Coverage and Claims panels, File a damage claim) and the four-step claim flow (stay, damage and amount, sample photos, review, Submitting…, Claim submitted). | Host supplies stays, claims, claimable stays, submit and routes. |
| `/host` | `hostReducer`, `initialHostState`, `parseHostState`, `hostListing`, `catalogListing`, `hostAmenityOptions`, `validateListingDraft`, `reservedNights`, `datesBetween`, `blockedRuns`, `hostStays`, `hostCharacter`, types | Pure host demo state: sign-in, saved listing edits by stay, blocked dates saved a selection at a time, and simulated identity verification (`verify-identity`, `reset-identity`, `hostIdTypes`). Edits never change the shared catalog. | Hosting routes in Twig.com. The host stores the state; no data leaves the browser. |
| `/saved-stay` | `SavedStay`, `SavedStayProps` | Controlled save control with signed-out, unsaved, saved, loading, disabled, and error states. Its signed-out label says “Log in to save.” | Host supplies `stayName`, auth state, save state, callbacks, persistence, and analytics. Signed-out hosts pass `onSignIn`; signed-in hosts pass `saved` and `onSavedChange`. |
| `/filters` | `StayFilters`, `staySettings`, `StaySetting` | Controlled Forest/Coast/City filter buttons; calls `onChange` on a click. | `Discover`; pass `value`, `onChange`, and optional CSS classes. The host filters the listings. |
| `/browse-stays` | `BrowseStays`, `TripSearch`, `TripSearchValue` | Real Browse stays controls and matching results from the shared catalog, with optional controlled search/filter disclosure (`controlsExpanded`, `onControlsExpandedChange`). Existing consumers keep expanded controls by default. | `Discover`; pass filter/search state, callbacks, a card renderer, and an optional marker. The host owns tracking and navigation. |
| `/stay-card` | `StayCardContent` | Listing text, location, capacity, and nightly price. | `StayCard`; pass a `stay` and `image`. The host supplies the link or card wrapper; `linked` adds screen-reader-only “View stay” text. |
| `/stay-details` | `StayDetails` | About, stay facts, sleeping arrangements, and amenities. | Stay detail page; pass the selected catalog `stay`. Host/booking sections stay in Twig.com. |
| `/browse-stays-preview` | `BrowseStaysPreview` | Read-only Browse stays excerpt with one selected filter and stay. | Gallery only; intended for PostHog 101. Pass `selected="Forest"`, `"Coast"`, or `"City"`. No click handler or analytics. |
| `/catalog` | `stays`, `characters`, `conciergeContent`, `discoveryCopy`, `filterStays`, `stayLabel`, `nightlyPrice`, types | Fictional catalog content and pure display/filter helpers. | Discover, stay pages, and lab fixtures; the host supplies page layout and navigation. |
| `/trip-dates` | `todayAtStay`, `validateTrip`, types | Date and guest validation for the booking exercise. | Booking flow; pass the visitor’s trip selection. |
| `/date-picker` | `DatePicker`, `addDateDays` | Twig-styled, keyboard-accessible calendar for a controlled ISO date. | Booking form supplies the selected date, earliest allowed date, and change callback. |
| `/guest-picker` | `GuestPicker` | Twig-styled, keyboard-accessible guest menu. | Booking form supplies the selected guest count, stay capacity, and change callback. |

Stay images include their source and credit. `objectPosition` optionally sets the gallery crop's focal point, such as `"center 74%"`; hosts should apply it with `object-fit: cover` so the photo is cropped without distortion. Twig.com currently serves the finished stay images at the catalog's `/twig/stays/...` paths.

```tsx
import { useState } from "react";
import { StayFilters, type StaySetting } from "@posthog/twig-components/filters";
import { filterStays } from "@posthog/twig-components/catalog";
import "@posthog/twig-components/catalog.css";

function Browse() {
  const [setting, setSetting] = useState<StaySetting>("All");
  return <>
    <StayFilters
      value={setting}
      onChange={setSetting}
      className="vac-filters"
      buttonClassName="vac-filter"
    />
    <p>{filterStays(setting).length} stays</p>
  </>;
}
```

`SavedStay` deliberately does not sign users in, store saved stays, navigate, or
send events. The host starts those actions from its callbacks and reflects the
result back through controlled props. Routes and any `posthog.identify`,
`posthog.reset`, or `posthog.capture` calls also stay in the consuming site:

```tsx
import { SavedStay } from "@posthog/twig-components/saved-stay";
import "@posthog/twig-components/catalog.css";

<SavedStay
  stayName="Adiron-shack"
  signedIn
  saved={saved}
  loading={saving}
  errorMessage={saveError}
  onSavedChange={setSaved}
/>;
```

## Account views

`AccountLayout` and `ProfileMenu` reuse the shared dropdown shell and rows, including spacing and typography at every width. The account list stays one column on mobile.

Account components own Twig's visual presentation and interface behavior. They
do not own the session, profile fixture, local storage, booking mutations, or
site routes. A host can use the same views interactively in Twig.com or with
read-only fixtures in an editorial embed.

`LoginView` receives a fixed email and a display-only password mask. Its
`onLogin` callback has no arguments, so a password value is never passed through
the component or emitted as an event.

```tsx
import {
  LoginView,
  ProfileMenu,
  type AccountLink,
} from "@posthog/twig-components/account";
import "@posthog/twig-components/catalog.css";

const links: AccountLink[] = [
  { id: "profile", label: "Profile", href: "/profile" },
  { id: "saved", label: "Saved stays", href: "/profile/saved" },
  { id: "bookings", label: "Booked stays", href: "/profile/bookings" },
  { id: "settings", label: "Account settings", href: "/profile/settings" },
];

<LoginView email="edgar.hogg@fakeemail.com" onLogin={logInLocally} />;

<ProfileMenu
  profile={profile}
  links={links}
  open={profileMenuOpen}
  onOpenChange={setProfileMenuOpen}
  onNavigate={navigate}
  onSignOut={logOutLocally}
/>;
```

The default saved and booked views are empty until their controlled collections
contain data. `SavedStaysView` receives catalog stays after a signed-in visitor
saves them. `BookedStaysView` receives booking summaries after a signed-in
visitor completes a booking.

The profile overview presents traveler details without
repeating the account navigation. Saved-stay cards do not repeat a save control.
Personal details in settings are fixed display values; only message preferences
can change. Populated booking cards offer a `Trip details` button when the host
passes `onViewDetails`; the host supplies the details region with `renderDetails`.
Without that callback, the button stays disabled. Hosts can pass `onBioChange`
to show the About edit control; the host decides whether that draft is temporary
or persisted.
Pass `highlightedTripDetailsBookingId` when `renderDetails` uses `TripDetailsView`
to outline only the selected trip's Host label and value with the same Twig
target pulse used for other lab actions.

## Hosting views

Twig's host side belongs to Woody, the Adiron-shack host, who can also travel. Host state stays apart from guest accounts. `LoginView` takes an optional `title` (“Log in to host”). `AccountLink` accepts other ID sets, so `ProfileMenu` can show host links such as “Switch to traveling”.

Host views reuse the account surfaces: `twig-account-page` titles, `twig-booking-card` rows, `twig-account-settings` fieldsets, `twig-account-check` rows, `twig-account-static-details`, `twig-account-empty`, `twig-trip-error`, and `GuestPicker`. They sit inside `.twig-host-layout`, which shares the account tokens and buttons. `AvailabilityCalendar` is an inline month grid. Blocked days use the date picker's selected day, booked nights use its disabled day, and a two-item key names both. Listing edits and blocked dates are local to Hosting. Guest pages, booking, and labs keep reading the shared catalog.

## Labs and playground

These are **local teaching simulations**. They do not send lab events to PostHog or run an AI model. Twig.com supplies routes, page content, booking state, focus/scroll actions, and navigation callbacks.

For directions that ask the learner to act on Twig, use `LabChecklist` in every lab: one item renders the existing blue-left callout, while two or more sequential items render numbered steps. Keep explanatory prose outside the checklist and avoid repeating the action there. This applies to initial actions, retries, and checks after a simulated fix.

| Import path | Main exports | What it does / host input | Used in Twig |
| --- | --- | --- | --- |
| `/playground` | `playgroundPage`, `labsOnOtherPages`, `selectedTouchpoint`, `touchpointDefinitions`, types | Maps a Twig path to its numbered markers and lists labs that start on other pages. | Playground and site adapters |
| `/playground-controller` | `PlaygroundLabProvider`, `usePlaygroundLab`, `useFilterLab` | Owns selected lab, stage, and filter state; pass `pageKey` and the active lab flags. For cross-page launch, pass `pendingSelection` and clear it with `onPendingSelectionConsumed`. Requires `ReplayProvider` and `StayLabProvider` above it. | Playground / FilterLab |
| `/playground-panels` | `LabDirectory`, `SelectedLabHeader`, `PlaygroundMarker`, `PlaygroundInvitation`, `PlaygroundDock` | Lab directory shows labs on the current page first. A closed menu groups labs elsewhere by PostHog product. Host supplies `onVisitLab` to navigate to a lab's start page, plus dock navigation, guide content, and focus ref. | Playground / FilterLab |
| `/filter-lab-exercise` | `FilterLabIntroduction`, `FilterLabExercise` | Teaches fixed versus clicked filter values; host passes filter state, stage, filter URL, focus, and continuation callbacks. | FilterLab |
| `/filter-inspector` | `FilterInspector` | Compares filter clicks with locally recorded event values; needs state, a filter URL, and practice callback. | FilterLab exercise |
| `/ai-lab-ui` | `AiLabProvider`, `useAiLab`, `useResetAiLab`, `AiIntroduction`, `AiLab` | AI Observability lesson with preset request, response, and timeout; provider holds local state. Host passes stage and planner focus callback. | AiLab |
| `/booking-lab-ui` | `BookingLabProvider`, `useBookingLab`, `BookingLab` | Booking attempt versus confirmed completion lesson; provider holds trip and event state. Host passes stage and booking focus callback. | BookingLab |
| `/error-tracking-lab-ui` | `ErrorTrackingLabProvider`, `useErrorTrackingLab`, `ErrorTrackingLab` | Standalone local booking-to-trip exception, issue grouping, fix, and retry lesson. Host passes stage, page location, and focus callbacks. The provider keeps the new lab booking across Twig page navigation. | ErrorTrackingLab |
| `/stay-lab-ui` | `StayLabProvider`, `useStayLab`, `StayLab` | Connects stay view events to listing IDs; host passes path and renders stay links. | StayLab |
| `/replay-recorder` | `ReplayProvider`, `useReplay` | Records the current tab locally or runs a ghost visit with rrweb; pass `open` and `pathname`. | ReplayLab / Playground |
| `/replay-lab-ui` | `ReplayLab`, `ReplayRecordingBar`, `ReplayLabViewState` | Replay lesson and recording status; host passes stage, replay state, return link, and player. | ReplayLab |
| `/session-player` | `SessionPlayer` | Plays an rrweb recording; pass recorded `events`. | ReplayLab |
| `/lab-navigation` | `LabNavigationView` | Keeps All labs, Previous step, and the optional `returnTo` action visible as text navigation. Twig.com header options open the shared flat reset confirmation; legacy consumers retain their reset entry. | FilterLab adapter |
| `/lab-completion-view` | `LabCompletionView` | Recap for one completed lab; host supplies choose/review actions and heading ref. | LabCompletion |
| `/lab-checklist` | `LabChecklist` | Shared directions for learner interactions, with done/current/upcoming states; pass `label` and `items`. | Lab UI |
| `/lab-choices` | `LabChoices` | Accessible radio choice group; pass `label`, `value`, `options`, and `onChange`. | Lab UI |
| `/finish-lab-button` | `FinishLabButton` | Standard finish action; pass `onClick`. | Lab UI |

The state modules below contain reducers, types, fixtures, and formatting helpers. They have no React UI:

| Import path | Purpose | Used in Twig |
| --- | --- | --- |
| `/filter-lab` | Filter event state, validation, feedback, and example code | FilterLab and filter inspector |
| `/ai-lab` | AI request/response fixtures, event state, checks, and example code | AiLab |
| `/booking-lab` | Booking attempt/completion state and example code | BookingLab |
| `/error-tracking-lab` | Local exception occurrences, issue fingerprint, and fix state | ErrorTrackingLab |
| `/stay-lab` | Stay view event state and example code | StayLab |
| `/replay-lab` | Replay frame types and display helpers | ReplayLab |

## Styles and assets

| Import path | Use |
| --- | --- |
| `/catalog.css` | Twig website views and the read-only preview; uses Twig’s self-hosted DM Sans and Fraunces. Bricolage remains bundled for compatibility, not rendered as part of the approved identity. |
| `/lab.css` | Playground and lab UI; scope it under `.vac-app .vac-developer-theme`. Its PostHog-styled UI uses RoundHog. |
| `/assets/*` | Package font and image files referenced by the styles or explicitly imported by a host. |

Do not apply Twig typography to the PostHog event inspector in the pocket guide. That inspector, the guide prose, and “Explore Twig” links belong to PostHog.com.

The AI walkthrough reuses `LabCompletionView` for its final recap. The view accepts optional `title` and `recap` overrides while retaining the shared completion layout. Hosts own the confetti animation and respect reduced-motion preferences.

`LabCompletionView` only renders its review link and results reminder when `onReview` is provided. The AI lab ends with the recap and Choose another lab button.

## Events and properties

`/events-lab` exports the local lesson reducer, configuration gates, counts, and handoff task. `/events-lab-provider` exports `EventsLabProvider` and `useEventsLab`; the playground controller includes it and resets its state when a learner chooses a lab. A custom host can change the provider's `resetKey` to start a fresh lesson without remounting its children. `/events-lab-ui` exports `EventsLab` and `EventsExperienceSwitch`. The deprecated `EventRecordedNotice` export renders nothing for compatibility. Render the experience switch with host navigation, outside lesson content. One entry offers two complete experiences: an Activity/Trends interface or a simulated coding agent with MCP reads. The toggle preserves recorded events and tracking configuration. The agent shows thinking, tool execution, and a streamed answer, with immediate responses when reduced motion is enabled. The final comparison explains insights and dashboards without adding a duplicate save screen. Hosts send actual destination filter clicks, result counts, and timestamps, and supply navigation callbacks. The lesson never creates clicks on behalf of the learner. Code changes and MCP results are local simulations; no model or network calls occur.


`TripSearch` is a controlled destination/date/guest form using the shared date and guest pickers. Pass `value`, `minDate`, `capacity`, `errors`, `onChange`, and `onSubmit`. Destination, dates, and guests stay visible at every width; only optional setting/amenity filters use a disclosure. On mobile, destination and guests fill the form width, dates share a row, and the full-width submit action follows Filters. The host validates, filters, carries the selection into booking, and records analytics. `BrowseStays.primarySearch` replaces its old inline text search; `results` accepts the host-filtered catalog. Both are optional and preserve existing consumers. `StayCardContent` groups nightly price beside its title and attributes the stay to the existing catalog host by name and species.


Integrated search: pass a render function to `BrowseStays.primarySearch` to receive the existing setting-filter disclosure, then render it in `TripSearch.filters`. `additionalFilters` adds amenity controls and `activeFilterCount` supplies the count. Existing React-node consumers keep their old arrangement. `TripSearch.destinations` provides catalog-location suggestions; `onDestinationSelect` reports a chosen location to the host. Suggestions support arrows, Enter, Escape, and pointer selection. `/filters` also exports `AmenityFilters`, `amenityOptions`, `StayAmenity`, and `matchesStayAmenities`. Multiple selected amenities use AND semantics. Existing setting callbacks, replay labels, and simulated event schemas remain intact.

Replay opens the integrated filter disclosure before its ghost clicks and submits the destination form before opening a stay. It recognizes both `#trip-search-destination` and legacy `#stay-search`, applying the same optional search-text masking to either.


Stay-card host identities show a small circular portrait from the existing character `portrait` field, followed by the existing host name and a separate italic Fraunces species line. Missing portraits leave the circle empty, without requesting an invalid image URL. Character names, species, and artwork remain supplied by the host catalog owner.


The interactive browse section shows only “Browse stays” above its photos. It omits the Explore eyebrow and keeps the changing result count screen-reader-only so filtering remains announced without another visible row.

`AiSearchIcon` is the decorative sparkle beside “AI trip planner”. Keep the text label and the appropriate pressed/expanded state on its control.

## Integrated getaway search

`SearchWorkspace` and `GetawaySearch` are exported from `/trip-planner`. They share the existing sage search surface, Twig type, cobalt controls, and 3px corners. “Search stays” is selected first; the second tab reads “AI trip planner”. AI uses catalog-backed local rules with concise fit explanations, relevant factual limitations, and “Simulated AI responses”. Unknown requirements are not verified. Hosts supply trip preferences, navigation, booking transfer and content-free outcome analytics. The original `TripPlanner` remains unchanged for guided labs. The workbench includes a Getaway search view.

Guests type into the AI search field. Sending opens a non-modal chat window on the left using the existing Twig chat styling. Conversation content stays in that window; collapsing keeps a compact launcher and preserves messages and draft. Switching search modes does not close the chat. The only note reads “Simulated AI responses”. Guided Playground chat retains its existing flow.

Twig views share two typefaces (DM Sans interface, Fraunces display), quiet charcoal facts, sage search surfaces, and the existing cobalt primary actions. SearchWorkspace coordinates 48px desktop controls and a mobile disclosure for optional setting and amenity filters; GetawaySearch retains its editable composer, separate collapsible window, and callbacks. See the Getaway search and Twig views workbench examples. The optional `GetawaySearch.windowClassName` lets the host place the portaled window beside its lab dock; interaction flow is unchanged.

Account components use the same approved charcoal text, sage selections, neutral borders/shadows, and DM Sans/Fraunces hierarchy as the rest of Twig. Saved stay cards reuse `StayCardContent` and share browsing-card rules. Account navigation rows retain 44px targets and consistent height at 320px, including selected labels. See the visual system’s account and full-site verification requirements before changing these components.

## Inspect Twig exploration

`PlaygroundLauncher`, `PlaygroundExplorer`, and the `PlaygroundActivity` type are additive exports from `/playground-panels`. The compact launcher opens the workspace. Explorer composes existing PostHog menu rows, product icons, `LabChecklist`, local activity evidence, and OS buttons; it passes selections, locating, lab starts, and navigation to host callbacks. Existing `LabDirectory`, `PlaygroundInvitation`, and guided lesson APIs remain available. The workbench’s Inspect Twig preview exercises the prototype.

Activity is observed local UI interaction, not captured PostHog events. Hosts must allowlist catalog actions and omit all user-entered content. No shared component sends analytics or records DOM contents.

The earlier review variant used a horizontal right-edge `PlaygroundLauncher` tab and `PlaygroundDock placement="edge"`: a compact PostHog window toolbar, collapse control, and slide-in motion with a reduced-motion alternative. Hosts place the drawer and reserve room for Twig. The original inline dock remains the default for other consumers. Existing product choices, evidence, and guided lessons are unchanged.

The edge launcher label reads horizontally, with logo and expand icon alongside it. Do not rotate text or use vertical writing. Narrow hosts may put the tab in the page flow to avoid obscuring controls.

### Tool rail and element picker preview

Sarah requested a persistent neutral tool rail with the existing PostHog logo/product icons, an inspect cursor, hover/focus labels, and a collapse control. `PlaygroundToolRail` and `PlaygroundPickerHint` are additive `/playground-panels` exports. The rail remains visible beside `PlaygroundDock placement="edge"`. `PlaygroundExplorer selectedId` lets the host select a feature without starting or changing a lesson. The host owns allowlisted element picking, DOM focus restoration, routing, and analytics. Reuse the existing neutral selected states, blue target outline, and product assets. No vertical text, raised launcher, recorded DOM content, or changed lesson copy. This remains a reviewable prototype.

At narrow widths the persistent rail becomes a bottom tool strip, preserving Twig’s full content width. Keep tooltips inside the viewport and chat/replay controls above that strip. The host places those windows; search uses its own width as a container for its established responsive layouts.

The rail uses the exact PostHog `IconCursorBox` glyph. Its logo is the Home button, controlled by `homeOpen` and `onHomeOpened`, with the existing tooltip, selected state, and keyboard focus. `PlaygroundHome` starts the real-interaction onboarding or opens independent inspection through host-owned callbacks. Keep the logo visible on desktop and mobile; there is no question-mark control. The edge workspace retains its rail collapse control. Legacy `helpOpen`, `onHelpOpened`, and `PlaygroundHelp` exports remain available for compatibility.

The logo image is decorative inside the named Home button. `toggleRef` belongs to the separate expand/collapse control. Hosts return focus to the inspect control on mobile.

`PlaygroundInstrumentationTooltip` (`/playground-panels`) takes a `touchpoint` with stable `id`/`tool`, its DOM `anchor`, optional tooltip `id`, and optional pointer enter/leave callbacks. It owns PostHog product presentation and measured viewport placement. `PlaygroundMarker` supplies hover/focus/dismissal and `aria-describedby`; the host picker may reuse it for fixed allowlisted targets. Edge docks and open rails share one neutral surface with only the content/icon-rail divider.

`PlaygroundInspectionView` (`/playground-panels`) is the dedicated Inspect surface. Props: `activity`, optional `selectedId`, `onSelect(id)`, and `choose(id)`. `PlaygroundActivity` supports any `TouchpointId`, with optional `event` for the fixed instrumentation name. It shows selectable interaction history and contextual instrumentation/evidence based on PostHog.com’s pocket-guide source, including syntax-highlighted markup and expandable payload/property trees. Keep the Inspector focused on instrumentation evidence, without a lab CTA or learning prompt. It has no introductory hero, promotional card, or raised CTA. Hosts own observation, filtering, normal site interactions, mode transitions, focus, and analytics. `PlaygroundExplorer` remains the separate product exploration/directory view.

`PlaygroundActivity` optionally supplies `timestamp`, structured `properties`, and a canonical safe `element` snippet. `InstrumentationInspector` is an internal shared primitive, preserving the pocket-guide structure without changing guide embeds. Never pass arbitrary DOM HTML or visitor inputs. The edge header has no collapse button; the rail remains the single collapse control.

Clicking the active Inspect or product tool again collapses its workspace; clicking a different tool switches views. A closed workspace has no pressed tool. Reopening preserves the existing inspection and lesson state. Use the same toggle behavior for pointer and keyboard activation.

The edge dock uses a controlled `open` prop with a reversible 240ms transition in both directions. Keep it mounted through closing; it becomes inert and hidden from assistive technology immediately, then unmounts after exit. Host page-width/mobile-height transitions use the same timing and easing. Reduced motion removes movement. Do not restore an enter-only animation or conditionally remove the dock at the start of closing.

For a dock joined to the permanent rail, pass `joinedBranding` to both components. Keep the single PostHog logo fixed in the desktop rail; the expanded edge header renders only “PostHog Playground”, without a second logo or reserved logo gap. Preserve panel motion and mobile rail controls. Inline consumers retain their existing branding.

Toolbar hover labels use RoundHog, the existing PostHog neutral surface and toolbar border, compact padding, and the directional pointer used by PostHog.com’s Radix tooltip. Keep them flat rather than presenting a second white card. Hover labels have a short delay; keyboard focus is immediate and Escape dismisses them. Associate each label with its tool. Mobile labels stay within the viewport.


## Inspector teaching flow

Keep one narrow, pocket-guide-style evidence frame: Console selection, one concise explanation of what happened, the actual capture call, then expandable event data. Full handlers, the tracking helper, and the autocapture comparison are disclosures. Do not force an Elements section onto non-DOM evidence or show missing-element placeholders. Reuse the existing syntax palette, native disclosures, and neutral borders. Keep explanations short and regular.

Classify records by instrumentation: custom AI-feature usage events remain Product Analytics, `$ai_generation` is AI Observability, `$exception` is Error Tracking, and replay uses recording/masking configuration. Hosts may provide linked product events and local generations with the same optional `operationId`. Related-evidence links select the matching console record. Reuse the existing AIO teaching model and identify simulated generations once. Show model, latency, tokens, cost, and the supplied trace/generation IDs using the existing facts and trace views. Keep visitor messages and preferences out of site observation. The standalone example remains available for consumers without connected evidence.

`PlaygroundInspectionView` accepts optional `describe(activity)` and `contexts` with `InspectionGuide` values. Hosts own exact source excerpts and safe event projection. `inspectionProduct` classifies the event rather than its feature location. `replayInspectionGuide` exposes only current privacy/recording settings; recording contents, prompts, personal details, error messages and stacks stay out of site observation. Existing inspection-selection callbacks cover related-evidence selection and lab entry.


## Shipping toolbar scope

Keep the existing tool rail, 380px dock, motion, branding, and dedicated Inspector. Product icons open one `ProductLabLanding` per product, built from the existing `vac-lab-directory-list` cards and start controls. `labsForProduct(id)` lists every existing lab for that product across all Twig routes, without duplicate per-page entries, nested feature explorers, or live activity on the landing. Keep lesson content and flow untouched.

Instrumentation circles retain their product colors and hover/focus notes. Notes name the actual capture mechanism and useful properties. Clicking a marker opens its existing lab, even from Inspect; hosts may resume the selected lesson instead of resetting it. Do not turn marker clicks into another inspection context-selection step. Existing lab-start/resume and product-selection callbacks cover tracking.

The open edge Playground is one neutral surface with a single divider between the icon rail and content (above the bottom rail on mobile): no outer frame or header separator. Keep the divider below the desktop rail logo in both expanded and collapsed states. Keep borders on content cards, evidence, and controls. Its content scrollbar uses a thin neutral thumb on a transparent track without a reserved gutter; hosts should also keep the page scrollbar track transparent. Closed toolbar boundaries remain unchanged.

The logo opens Home through `onHomeOpened`; pass `homeOpen` for the neutral active state. It remains available on mobile, with the existing Home tooltip and keyboard focus. Selecting Home preserves lesson progress and Inspector history. The toolbar has no question-mark control.

Lab names describe the PostHog concept taught. The six toolbar labs are Events and properties; Breakdowns by property; Funnels and conversion events; Traces, generations, and evaluations; Session playback and masking; and Exceptions and issue resolution. Shared `touchpointDefinitions` owns the names; stable IDs, event names, lesson exercises, and page/action labels stay unchanged.

Inspector disclosures reuse [PostHog.com’s Radix Accordion](https://github.com/PostHog/posthog.com/blob/master/src/components/RadixUI/Accordion.tsx): flat full-width rows, left-aligned labels, and the exact PostHog IconPlus/IconMinus glyphs on the right. Use the shared `InspectorSummary` for code sections, nested setup, payloads, and property objects. Hide browser markers, retain native details keyboard/state semantics, use quiet neutral hover and visible focus, and keep 44px targets. The console is always visible, not a disclosure. Do not apply this change to lesson accordions or add a lab CTA.

`PlaygroundInspectionView` uses one black terminal console above the selected-event Inspector. Its chronological records are the event history: select an earlier event to pin it, or use Follow latest to resume. Clear console removes prior records from the visible console and selection. Controlled `session`/`onSessionChange` retains selection and clearing across routes and toolbar unmounts. Timestamp sits above the left-aligned event name; properties align beneath the name. The console uses PostHog.com’s `borderRadius.sm` (4px) on all corners and clips child rows to that shape. Records retain the black surface without selection outlines or gray shading. The selected event name and related records sharing its `operationId` use the brand palette’s darker yellow (`#E58E00`, [source](https://brand.posthog.com/catalog.json)); unrelated event names and console controls remain neutral. Keep exactly one selected record for the detail view and keyboard focus; highlighting a related record does not select it. Clear console and Follow latest are neutral control buttons in a compact Console header joined directly above the black event area. Use compact borderless controls with the tool rail’s neutral hover/focus treatment. Clear console is a 16px Playground reset icon with an accessible name and tooltip in a 28px button; touch pointers retain 44px targets. Keep the header compact and the controls transparent at rest. The outer console frame owns the shared 4px corners and clips the joined header and event area. Controls stay outside the event output; keep disabled controls readable without underlines or bright accents. Keep the actual capture call and expandable data below. No separate History view, command prompt, duplicated full JSON, or lab CTA.

`GetawaySearch` exposes optional `onReset` when “start over” clears the conversation, so hosts can start a new local AI session. It does not emit an outcome for a reset.

## Selected-event drill-down

The console remains unchanged. `PlaygroundInspectionView` enables the optional `InstrumentationInspector drilldown` presentation beneath it: matching neutral chrome, borders, 4px corners, and 12px alignment. Show the readable interaction title once and its explanation together, without repeating the event name already selected in the console. “How it’s tracked” opens the exact call in a quiet neutral code surface, with a compact filename below it; the full path stays available on the location. Handler & setup and event data remain expandable. Preserve the existing source, data, related-record navigation, native disclosure semantics, and keyboard focus. Scope these rules to `.vac-inspector-drilldown`; standalone examples, lesson evidence, and every console selector retain their existing design. Presentation changes reuse existing tracking.

Drill-down disclosure hover keeps every row transparent, including nested property objects. Keep label text color fixed, including Handler & setup. Signal hover only through the muted-to-ink plus/minus affordance. Preserve the existing focus-visible outline and native expanded state. Do not add hover tiles, selection fills, movement, or console style changes.

“How it’s tracked” preserves multiline source indentation without horizontal scrolling. Soft-wrap long lines at whitespace or identifier separators such as underscores, dots, and slashes; align continuation lines with their original indentation. Use emergency wrapping only for an otherwise unbreakable token at narrow widths. Soft-wrap hints add no characters to copied code. Format actual instrumentation calls with the event name on its own line and one property per line, then regenerate host source excerpts. Product Analytics may lead with a generated equivalent SDK capture, using `InspectionSource.caption=""` to omit the caption and file location. Keep actual file locations with the underlying Twig implementation. Hosts derive it from real event arguments and retain the actual implementation under Handler & setup. Never handwrite a divergent example or mislabel one as a literal source excerpt.

Console-linked inspection uses `additionalProperties` to avoid repeating the feed. One shared preview recipe supplies both the unchanged console text and the omitted/truncated properties. Hide the data disclosure when the console shows everything. Otherwise show “More event data” containing only omitted properties and the complete values of truncated properties; never repeat the event name or timestamp. AI generation previews show model and latency, so their additional inputs, outputs, usage, and trace data remain inspectable. Preserve Recording configuration as product-specific evidence. Standalone inspectors retain their complete payload by default. Existing tracking covers the presentation change.

`InspectionSource.highlightLines` optionally supplies one-based line numbers relative to the source excerpt. Wrapped drill-down sources render these lines with PostHog.com’s subtle yellow wash, preserving code text and original source locations.

`InspectionGuide.instrumentationDescription` optionally explains the capture approach above the primary code example. Generation drill-downs render their metrics in a collapsed Generation details disclosure after the primary source; standalone inspectors retain their original summary placement.

PostHog data tables use `vac-lab-table` from `lab.css`; use `vac-lab-table-key-value` for two-column field/value data. Use semantic row/column headers, wrap full values, and follow the shared table contract in the visual-system guide.


`PlaygroundHome` accepts `onStart` for the first-interaction walkthrough and `onInspect` for independent exploration. `labs={false}` hides “Learn with labs” and `tour={false}` hides “Take a tour”, and `PlaygroundToolRail` takes `products={false}` to drop the four product buttons, for a host without labs (Twig.com). The optional legacy `onSelect` prop remains compatible. `PlaygroundOnboarding` accepts `phase` (`stay`, `filter`, `another-stay`, `history`, `compare`, `compare-again`, `follow`, `reset`, `complete`); it renders the existing action checklist and compact guidance inside the live Inspector. Hosts advance it from observed site instrumentation. The workbench uses explicitly simulated controls.

Pass the tour as `PlaygroundInspectionView guidance`. Use “Tour” as the heading while the tour is active and “Inspector” for independent inspection; guidance replaces its general introduction, without a separate page or milestone heading. Pass `onExitTour` alongside guidance to show the × icon control beside the Tour title. It uses the shared icon control with its light-surface variant, a 44px target, “Exit tour” hover/focus tooltip, and visible keyboard focus. Exiting returns to Playground Home and focuses its workspace heading without clearing event history. The console and source views retain their existing rendering.

Home uses grouped `vac-home-panel` surfaces for its tour starter, Inspector entry, and native product disclosures. Pass `onVisitLab(id, page)` to start a selected concept lab directly; `onSelect` remains a fallback for older consumers. Introductory copy identifies Twig as the demo site and the Playground as its PostHog event/code explorer. Reuses existing neutral menu surfaces and bundled PostHog product icons, with no new visual tokens or captions.

All tour directions, including the final invitation to keep exploring event history, use the shared `LabChecklist` instruction box. Keep explanatory context outside the box.

After three changes to earlier console selections, the tour prompts the play button to resume live tracking. Its actual follow action reveals the reset instruction; resetting then invites a few more site interactions to inspect new events. Repeated clicks on the same entry do not advance the tour. Keep all of these directions in `LabChecklist`; preserve the exit control and ordinary console behavior.

Home follows the [PostHog docs landing page](https://posthog.com/docs) with stacked white panels, using existing neutral borders, the small corner token, and RoundHog. The top card contains only “Take a tour” and an arrow, followed by a separate “Explore on your own” CTA card that opens the Inspector. Keep that card to its label and arrow, without an explanation or separate Inspector label. The labs panel groups Learn with labs, its one-sentence introduction, and full-width neutral product bars with indented lab rows. Keep the 16px panel spacing, 44px interaction targets, and visible focus. Scope this composition to Home; other lab menus and Inspector views keep their established styling.

Home’s Take a tour and Explore on your own cards share one control rule and the same label typography as Learn with labs: 14px / 20px, weight 600. Do not introduce a separate larger tour label. Product disclosure rows keep the shared menu typography.

Twig menus share `twig-dropdown-menu` and `twig-dropdown-item` from `catalog.css`; GuestPicker, destination suggestions and ProfileMenu reuse the same surface and row states. Calendar popovers reuse the surface with their calendar layout.

`AccountLayout` hides its sidebar on narrow single-column layouts. Compose it with the existing header `ProfileMenu` so account destinations remain accessible; the menu starts closed. Desktop retains the sidebar.


Playground lab menus share the approved full-width hover/focus rows and neutral header divider from `lab.css`. ProductMenuPreview in the workbench switches between Home and other-lab menus for pointer and keyboard review. This changes presentation only; public props, lab choices and navigation callbacks are unchanged.

Playground disclosures share `DisclosureIcon` / `PlaygroundSummary` internally, including native nested details. Event rows select data without an icon and show Properties beneath the full event list. Event-table focus spans both columns. No props, lesson flow or tracking changes.

Lesson navigation: LabNavigationView accepts header/footer placement; LessonActionScope suppresses actions from hidden review screens; PlaygroundDock accepts an optional footer. LessonNavigationProvider and LabPrimaryAction preserve real handlers while moving the primary action into that footer. Defaults keep existing consumers inline.

Reset confirmation keeps the lesson mounted while replacing its visible content. Cancel/Escape restores the lesson and trigger focus; only the explicitly labeled Reset Twig data action invokes the host reset callback. Navigation and reset buttons retain the original OSButton proportions with an invisible 44px hit area.

## Playground primitives

| Import | Exports | Use |
| --- | --- | --- |
| `/code-block` | `PlaygroundCodeBlock` | Read-only code with a language header, a source-location caption when applicable, copy control, and full-width yellow line highlights. Pass `code`, `highlightLines` (1-based), and optional `lineNumbers`; existing `<mark>` snippets work as children. |
| `/tooltip` | `PlaygroundTooltip`, `TooltipBubble`, `CopyControl` | Neutral hover/focus hints; successful copy displays `Copied!` for 500ms. No action-confirmation toast. |
| `/wizard-command` | `WizardCommand` | PostHog.com’s dedicated gradient command and attached Learn more tab. Pass the Wizard subcommand (for example `mcp add`). All Wizard commands use this component. |
| `/mcp-composer` | `McpComposer` | Editable local agent message, Enter/Shift+Enter behavior, plain monospace white send arrow, and stop control. `onSend` and `onStop` stay local; no inference or analytics. |

## AI evidence primitives

| Import path | Export | Contract |
| --- | --- | --- |
| `/status` | `PlaygroundStatus`, `PlaygroundStatusValue` | Ready, Running, Failed, Passed text statuses using fixed brand colors; neutral Not applicable for unavailable checks. |
| `/ai-evidence` | `PlaygroundTraceExplorer`, `PlaygroundGeneration`, `PlaygroundEvaluation`, types and generation helpers | Connected trace hierarchy, captured chat evidence, and Expected/Observed evaluation. Hosts supply actual records and callbacks. No service calls. |

`PlaygroundGeneration` accepts `input`/`output` messages, readable `facts`, optional raw `details`, and optional controlled `field`/`onFieldChange`. `PlaygroundTraceExplorer` accepts traces and optional session ID, selection callback, and selected ID; only disclosures use plus/minus. `PlaygroundEvaluation` accepts name, status, expected and observed values. These compose the trip-planner lesson and Inspector. Load `lab.css` inside `.vac-app .vac-developer-theme`.


## Finalized shared evidence controls

| Import path | Exports | Contract |
| --- | --- | --- |
| `/replay-controls` | `ReplayControls`, `RecordingControls`, `replayTime`, `ReplayControlsProps` | Controlled playback in milliseconds: play/pause/replay, seek, fullscreen and disabled states. Recording takes `elapsedMs` and `onStop`. Every icon has a 44px target, shared tooltip and blue focus; responsive geometry and reduced motion live in `lab.css`. |
| `/error-evidence` | `PlaygroundErrorIssue`, `PlaygroundStackTrace` | Connected issue identity/status/count and evidence content. Stack-frame buttons select their source and preserve full-row keyboard focus. |

`/status` also supports Active and Resolved. `/session-player` composes the shared playback transport around the real local rrweb recording. `/replay-recorder` supplies elapsed time to every recording-control consumer. These presentation changes retain existing callbacks, lab gates and tracking; no additional analytics event is needed.


Default `PlaygroundInspectionView` uses plain exploration context, never a checklist. Pass tour directions through `guidance`. Track live events reuses the play icon; selection, live tracking and clearing callbacks are unchanged.

### Finalized Playground states

`PlaygroundCodeBlock` headers use language labels; `codeLanguage(path)` supports source headers while captions retain source identity. `CopyControl` and `WizardCommand` show only transient successful-copy feedback. `McpComposer` sizes from its draft and wrapping, with a fixed right control. `LabCompletionActions` reuses the active shell footer for optional review and choose actions; standalone completions retain an inline footer. See the visual guide for disclosure, checklist, evidence-switch and spacing rules.

The finalized evidence selection pattern is shared by recorded visits and booking attempts. It keeps the same connected tabs and keyboard behavior without changing captured payloads or lesson progression. Compact experience switches use equal-width semibold segments with square inner joins; completion typography must retain its 18px size inside all lab wrappers. AI completion intentionally has no Review results action.

## Compact pocket-guide figures

Use `/compact` (`CompactTwig`, `TwigWordmark`, `CompactStayFilters`) with
`/catalog.css` followed by `/compact.css`. This opt-in surface follows the approved
current Twig palette: warm white, cobalt actions, sage filter group, neutral borders,
DM Sans, and a lowercase wordmark. It does not restyle full-site consumers.

Wrap `StayCardContent compact` in `.twig-compact-stay` for a borderless horizontal
96×72 photo, name, location, and price. `SavedStaysView compact` uses the same cards.
Do not add a result count or extra card background. Keep save controls when the
lesson teaches saving. Login and profile controls retain their existing callbacks.
The host owns simulation state, events, inspector, prose, and reset behavior.

## Shared consumer primitives

`/disclosure` exports `PlaygroundSummary` and `DisclosureIcon` for consistent native disclosures. `/instrumentation-inspector` exports `InstrumentationInspector` and its types for local captured-event views. These are existing learner-facing primitives, now available to external consumers.

`TripPlanner` supports an optional `inline` region and `onRequestSent` callback for contained simulations. Default dialog behavior is unchanged. `PlaygroundTooltip` accepts a React node label for formatted hints.

Authoring editors, draft schemas, validation, rich-text dependencies and publishing UI belong to Learn Studio, not this package. Hosts compose the shared controls and own routing, persistence and analytics.

`GetawaySearch` accepts an optional `portalRoot` for contained chat. DatePicker and GuestPicker use the composed event path to distinguish clicks inside a Shadow DOM from outside clicks. Defaults preserve normal website placement and dismissal.

## `/experience` and `/experience.css`

`TwigExperience` renders the interactive Twig website with local navigation, demo account, search, planner, and booking flows. It uses React and Shadow DOM, never an iframe or Next.js router. Import `catalog.css`, `lab.css`, and `experience.css` once in the host. Give its container a height.

Props: `startingPath` (default `/`), `onReset`, optional `onEvent`, and optional `lab: {content, footer, progress}` to place the host's learner lab in the Playground. Remount with a new React key to restart the preview. Navigation stays inside the component and does not change the host URL. `onEvent` supplies allowlisted event properties only; teaching data never goes to an analytics service.

`/experience-assets` exports `twigExperienceAsset(catalogPath)` resolves catalog photos to packaged assets for compact figures. Demo account persistence uses the existing browser-local `twig:*` keys. Inspector subscriptions are isolated per mounted experience. Instrumentation snippets are reference fixtures from Twig, not source locations in the consuming host.

TwigExperience with a supplied `lab` keeps the shared tool rail available. Inspect, product tools, and Home show their existing panels; Back to lab restores the authored lesson. Collapse/expand preserves it. The host supplies a fixed-height frame; Twig content scrolls independently of its full-height dock and rail.

Authored lab previews can supply `lab.product` and `lab.onProductSelect` to choose the authored product from the tool rail without leaving the editor. Without the callback, product buttons retain their learner behavior.

`PlaygroundDock.headerActions` places host controls alongside the Playground heading. `TwigExperience.lab` forwards `headerActions` and an optional `navigation` node, replacing the default progress count when supplied.

`PlaygroundDock.closeOnEscape` defaults to true. Authored previews set it false so Escape can dismiss nested controls without hiding the editor; explicit rail collapse/expand remains available. Default-prevented Escape events never close a dock.

Contained previews retain the mobile expand control when collapsed so authored labs always have a visible route back to the editor.

## `/pocket-guide-inspector`

`PocketGuideInspector` (default), `InspectorCode`, and `InspectorStatus` reuse the exact PostHog.com pocket-guide inspector source (synced 2026-10-26). Use Elements and Event data sections for guide figures rather than the Playground InstrumentationInspector. Hosts supply captured element, timestamp, count, and event properties. Load `compact.css` and `lab.css` for the portable, scoped website styles and fonts. Existing lab/catalog CSS and APIs are unchanged.

## Support conversations and evaluations

`/support-agent` exports `SupportAgent`, a controlled Twig chat using the approved getaway surface. Outside a lab, it starts empty and accepts typed messages. Pass `guided` only for prepared lab inputs. Supply a fixed `caseId`, optional completed `run`, `onSend(message)`, `onReset`, optional free-chat `conversation`/`pending`, and optional marker `accessory`. The component makes no model calls and never captures analytics.

`/support-evals` exports the demo policy, saved/synthetic/production cases, `createSupportRun`, `evaluateSupportRun`, and local trace/span/generation/evaluation evidence builders. Identities and timestamps come from the host/provider. The policy is a lab fixture, not a published stay policy. The code check executes an exact keyword rule. Judge and sentiment outcomes are scripted, explicitly simulated examples.

`/support-evals-lab` exports `SupportEvalsProvider`, `useSupportEvals`, and `SupportEvalsLab`. Place the provider above the Twig support view and lab panel. Supply `onGeneration`, `onEvaluation`, and `onAction` to connect local inspection and safe host analytics. `SupportEvalsLab` accepts `stage` (0–12), `onStage`, and `onAllLabs`. Keep the provider mounted during navigation and remount on a fresh lab start/reset. All conversation and score state is in memory. The workbench’s Offline and online evaluations view exercises both flows and the regression fix.

Support policy lookups are backend evidence. The customer chat only shows messages. The evaluation lab reveals the captured lookup and returned policy after the learner sends the saved or production request.

The evaluations lab shows backend tool evidence in one read-only call/result panel, matching Figma’s Playground / Tool call and result. Both sections share the existing code surface, neutral divider, and code typography. Do not add copy controls or separate snippet cards.

The evaluations lab introduces enabled online checks before capture, then guides inspection through Code (answer), Sentiment (customer input), and LLM judge (policy correctness) before the regression exercise. It reuses the checklist, result rows, generation tabs, and OS navigation.

The `/tooltip` export `PlaygroundTooltip` accepts `appearance="twig"` for website controls. Import `catalog.css` and use a direct button child so the shared hover, focus, Escape, and `aria-describedby` behavior stays connected. The default appearance remains Playground.

## Compact AI conversations

`@posthog/twig-components/compact-ai-chat` exports `CompactAiChat` and `CompactRecommendedStay`. Load `catalog.css` and `compact.css` inside a Twig styling boundary.

Messages may include `recommendationDescription` for the catalog-backed reason returned by Twig; the default location/capacity summary is preserved. `pending` shows Twig’s existing typing status while the host prepares a reply. `CompactAiChat` takes controlled `messages`, `draft`, `onDraftChange`, `onSend`, `renderImage`, and an optional `onViewStay`. Without `onViewStay`, the recommendation button is disabled and has no hover treatment. Omit `onDraftChange` for a prepared, read-only message. An empty draft disables Send. The window stays fixed with no launcher or collapse control. `CompactRecommendedStay` composes the existing compact catalog card and controlled `SavedStay` bookmark.

The host owns all example state, replies, routing, and PostHog evidence. These views make no network requests, generate no replies, and open no URLs. The workbench’s Twig views section exercises both chat types and local recommendation/save behavior.

`@posthog/twig-components/evidence-tabs` exposes the existing connected `EvidenceTabs` control for host-owned inspectors. Omit children for a selector without a panel; pass `disabled` after saving a review. Existing panel-based usages are unchanged.

For host-controlled conversation animations, `CompactAiChat` and compact `SupportAgent` accept `playback`. This shows their existing composer with the controlled `draft`, keeps input read-only and Send non-interactive, and preserves the normal Send appearance while a draft is present. Hosts animate the draft, append sent messages, and control `pending`; the components do not generate replies or timers.

## Lab introductions

`/lab-navigation` exports `LabIntroduction`. Wrap the opening title, prose, overview, start action, and simulation disclosure in it. It reuses the existing introduction styles and keeps nested `LabPrimaryAction` controls inline even when the lesson has a footer. All later actions keep their existing footer placement and handlers. Direct entry choices, such as Web app and Agent, stay in the introduction.

`/disclosure` exports `LabSimulationDisclosure`. Pass the existing local-simulation explanation as children. It starts collapsed and reuses `PlaygroundSummary`, native details keyboard behavior, and the existing plus/minus icons. Both states use the gray lesson background without a card, border, or copy control.

Replay labs open playback directly when a ghost or manual visit finishes. Returning to the exercise shows recorder setup. Playback transport tooltips use `PlaygroundTooltip hoverOnly`: pointer hover shows the label and moving away hides it even while the button retains focus. Buttons keep accessible names and keyboard focus.

`ReplayProvider` records visits without floating recording controls over Twig. Hosts keep stop/timer controls in the lab using `ReplayRecordingBar` or `RecordingControls`.

Manual visits continue through all Twig routes, including login redirects and account pages, and while the lab is collapsed. Stop recording, reset, and the existing local recording limits end capture. Form fields remain excluded or masked. Page summaries use fixed labels and omit query strings.

`useReplay()` exposes `pendingReview` and `acknowledgeReview()`. A completed capture stays pending while the lesson is unmounted. `ReplayLab` consumes it on stage 1 and opens playback; acknowledging review clears completion messages. Reset, clear, and a new visit clear the pending state. Repeated Stop calls without an active session do not create another review. Hosts keep `ReplayRecordingBar` mounted in every dock view and restore the active replay lesson when review becomes pending. Closing the dock cancels ghost startup as well as an active ghost visit.
