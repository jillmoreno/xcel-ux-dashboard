import type { AlertTone } from '@/components/ui/alertTones'
import type { Brand } from '@/context/AccountContext'
import { certificateForCourse, certificatePdfUrl } from './certificateFixtures'

/**
 * The notification centre's data — what sits behind the header bell.
 *
 * ## A notification is not a toast, and that distinction is the whole model
 *
 * Both render the same card (see [`alertTones`](../components/ui/alertTones.ts)),
 * which is why the Figma draws them as one component and why it is easy to
 * conclude they are one thing. They are not:
 *
 * - A **toast** is feedback on something YOU JUST DID. "Statement saved."
 *   "Enrollment confirmed." It is transient because its job ends the moment
 *   you have seen it — you already knew, you are just being told it worked.
 * - A **notification** is a record of something that happened TO YOU WHILE
 *   YOU WERE NOT LOOKING. Your instructor replied. Three tasks went overdue.
 *   Your licence expires in six weeks. It is durable because the learner has
 *   not seen it yet, and might not for days.
 *
 * **Only the second kind belongs in the bell.** Pipe the toast stream into it
 * and within a session it fills with "Statement saved" — a list of things the
 * learner already acknowledged, which is how a notification centre becomes
 * the thing nobody opens twice. `raisesToast` marks the overlap: an event may
 * legitimately do both (a certificate is issued → toast now, and it is still
 * there tomorrow), but the default is one or the other.
 *
 * ## Timestamps are anchored, like every other fixture here
 *
 * Ages are authored in HOURS BEFORE `NOTIFICATIONS_NOW`, not as literal dates.
 * A hardcoded date would age into "8 months ago" and make the whole list read
 * as abandoned; a relative offset renders "2h ago" forever. Same reason
 * `FIXTURE_TODAY` and `STUDY_CALENDAR_TODAY` exist, arrived at from the other
 * direction.
 */

/** The clock this list is told against. Matches `FIXTURE_TODAY` (2026-05-11),
 *  the app-wide anchor, at mid-morning so "3h ago" is still the same day. */
export const NOTIFICATIONS_NOW = new Date(2026, 4, 11, 10, 30)

/**
 * What a notification is ABOUT — the axis the preferences switch on.
 *
 * **Deliberately not the tone.** "3 tasks are overdue" and "your licence
 * renews in 45 days" are both `warning`, and a learner plainly wants to mute
 * the first without muting the second: one is study nagging, the other is a
 * state deadline. Tone is how a notification LOOKS; category is what it is
 * about, and only the second is a thing anybody would want a switch for.
 *
 * Keeping them separate also means the preferences cannot silently re-colour
 * the feed — a category can gain a tone, or lose one, without touching this.
 */
export type NotificationCategory =
  | 'study-plan'
  | 'readiness'
  | 'licence'
  /**
   * THE SIXTH, 2026-12-03 — orders, refunds and anything else that happened
   * to the ACCOUNT rather than to the studying.
   *
   * \u26a0 IT IS NOT `offers`, AND THE DIFFERENCE IS THE WHOLE RULE ABOVE. A
   * promotion is somebody selling to you and a receipt is a record of what
   * you already bought; they look alike (both are money, both come from
   * billing) and nobody who mutes the first wants to lose the second. A
   * learner who switches off discount emails and then cannot find the refund
   * confirmation has been failed by a category, not by a preference.
   */
  | 'purchases'
  | 'messages'
  /** Optional surveys on finished courses — 2026-12-08, Afsana (`surveyNotifications`). */
  | 'feedback'
  | 'offers'

export type NotificationChannel = 'in-app' | 'email'

export type NotificationCategoryDef = {
  id: NotificationCategory
  label: string
  description: string
  /**
   * True ⇒ the IN-APP switch is locked on.
   *
   * Only `licence` is. A learner who mutes their renewal deadline and then
   * misses it has a real-world problem — a lapsed licence, a state late fee —
   * that no other category here can cause. This is the one place the product
   * is entitled to overrule the preference, and saying so in the sheet is
   * better than quietly ignoring the toggle.
   *
   * The EMAIL switch stays adjustable even here: "do not email me" is a
   * reasonable ask about a channel; "never tell me at all" is the one being
   * refused.
   */
  requiredInApp?: boolean
}

/**
 * The six categories, in the order the sheet lists them: the two about the
 * work, then the two about your standing and your account, then the two that
 * are other people talking to you. Offers is last because it is the one most
 * people are looking for the switch for.
 *
 * `purchases` joined on 2026-12-03 and sits beside `licence` rather than
 * beside `offers` \u2014 see the note on the type.
 */
export const NOTIFICATION_CATEGORIES: NotificationCategoryDef[] = [
  {
    id: 'study-plan',
    label: 'Study plan',
    description: 'Tasks due, overdue nudges, and pacing against your exam date.',
  },
  {
    id: 'readiness',
    label: 'Exam readiness',
    description: 'Practice and simulator results, and changes to your readiness score.',
  },
  {
    id: 'licence',
    label: 'Licence & renewals',
    description: 'CE hour totals and state renewal deadlines.',
    requiredInApp: true,
  },
  {
    id: 'purchases',
    label: 'Purchases & receipts',
    description: 'Orders, refunds and extensions on your account.',
    /* \u26a0 ADJUSTABLE, UNLIKE `licence`, and it was close. The argument for
       locking it is that a refund is money; the argument against is that the
       record does not depend on the notification \u2014 every order is on My
       Purchases whether or not the bell mentioned it, so muting this loses a
       reminder rather than the fact. `licence` is locked because a missed
       renewal has a consequence nothing else can undo. */
  },
  {
    id: 'messages',
    label: 'Messages',
    description: 'Replies from your instructor or support.',
  },
  {
    /* THE SEVENTH — 2026-12-08, Afsana, with the survey's bell variation.
       ⚠ SWITCHABLE ON BOTH CHANNELS: the survey is optional, so its
       reminder must be too. Before Offers, which stays last. */
    id: 'feedback',
    label: 'Course feedback',
    description: 'Optional surveys about courses you’ve finished.',
  },
  {
    id: 'offers',
    label: 'Offers & promotions',
    description: 'Discounts on packages and renewal bundles.',
  },
]

/** Channel × category, as the sheet holds it. */
export type NotificationPrefs = Record<
  NotificationCategory,
  Record<NotificationChannel, boolean>
>

/**
 * Everything on by default, which is what the shipped product does and what
 * makes the sheet demonstrate anything — a reviewer opening a sheet of
 * already-off switches learns nothing about the control.
 */
export function defaultNotificationPrefs(): NotificationPrefs {
  return Object.fromEntries(
    NOTIFICATION_CATEGORIES.map((c) => [c.id, { 'in-app': true, email: true }]),
  ) as NotificationPrefs
}

/**
 * The feed, with muted categories removed.
 *
 * **The in-app switches really filter this list**, and that is the point
 * rather than a flourish: the Preferences card that stood here before said
 * "not designed yet" precisely so it would not ship toggles that control
 * nothing — the Membership Plan card's defect. Wiring them to the feed is
 * how that promise gets kept rather than reversed.
 *
 * A `requiredInApp` category is never filtered, whatever the stored value
 * says. The switch is locked in the UI, so the two can only disagree if a
 * stale value is loaded, and the answer then is still "show it".
 */
export function visibleNotifications(
  items: Notification[],
  prefs: NotificationPrefs,
): Notification[] {
  const required = new Set(
    NOTIFICATION_CATEGORIES.filter((c) => c.requiredInApp).map((c) => c.id),
  )
  return items.filter(
    (n) => required.has(n.category) || prefs[n.category]?.['in-app'] !== false,
  )
}

export type NotificationId = string

export type Notification = {
  id: NotificationId
  /** Drives the card's border, glyph and accessible tone word. */
  tone: AlertTone
  /** What it is ABOUT — the axis the preferences switch on. See the type. */
  category: NotificationCategory
  title: string
  body: string
  /** Hours before `NOTIFICATIONS_NOW`. Authored, not derived — see above. */
  hoursAgo: number
  read: boolean
  /** Where the row goes when clicked. In-app only — a notification promises
   *  it is about YOUR account, so it must not leave for a marketing site. */
  href?: string
  /** Label for the primary CTA. Omitted ⇒ the whole row is the affordance,
   *  which is the default: most notifications have exactly one destination
   *  and a button beside a clickable row is the same door twice. */
  actionLabel?: string
  /** For `message` — who it is from, shown above the body. */
  from?: string
  /**
   * True when this event ALSO fires a transient toast at the moment it
   * happens. Documentation rather than behaviour today (nothing in the demo
   * generates events live), but it is the field that stops the two systems
   * being conflated the next time someone wires one up.
   */
  raisesToast?: boolean
}

/**
 * XCEL's learner notifications — Jordan Navarro, Florida 2-15 Life & Health.
 *
 * The content is XCEL's own, not the Figma's. The design ships lorem ipsum
 * and a real-estate promo; what a notification centre is actually judged on
 * is whether the eight things in it are the eight things this learner would
 * care about, and lorem cannot answer that. Ordered newest first — the list
 * renders in array order, so this is the order, not a sort key.
 */
/**
 * THE MVP FEED (2026-12-09) — Jillienne, naming the four events the prototype
 * shows: the certificate's Action Required, the certificate expiring or
 * expired, the affidavit awaiting a signature, and course access running
 * soon, urgent or out. Everything else "should be marked as possible
 * follow-up notifications, but not MVP".
 *
 * So this list is down to two authored rows — the certificate that is ready
 * (kept by name: "except the Certificate Ready, add that one") and the
 * extension that landed. The other five families are below, in
 * `FOLLOW_UP_NOTIFICATIONS`, and the rest of the MVP set is derived:
 * `CERTIFICATE_NOTIFICATIONS` here, `affidavitNotifications` and
 * `courseExpiryNotifications` in their own files.
 *
 * ⚠ EVERY MVP ROW IS `licence`. That is not a rule, it is what the four
 * families turned out to have in common — each one is a credential or an
 * access window, which is why `study-plan`, `readiness`, `messages`,
 * `offers`, `purchases` and `feedback` now have no rows in the default feed
 * while their preference switches remain. See the Archive row.
 */
const XCEL_NOTIFICATIONS: Notification[] = [
  {
    id: 'certificate-ready',
    category: 'licence',
    tone: 'success',
    title: 'Certificate ready — Ethics for Insurance Professionals',
    body: 'Your completion certificate has been filed and is ready to download.',
    hoursAgo: 74,
    read: true,
    href: '/dashboard-rebrand?section=certificates',
    actionLabel: 'View certificate',
    raisesToast: true,
  },
  {
    /* THE EXTENSION LANDED (2026-12-09) — Jillienne, scoping the feed to an
       MVP: "Also add a Congrats, you have received additional course access
       to study." The one piece of good news in the access story, which until
       now only ever told a learner what was running out.

       ⚠ IT CARRIES NO DATE, DELIBERATELY. Every other access row is derived
       from `courseExpiryTier` and prints the product's own arithmetic; an
       authored row with a new end date in it would be a figure nobody
       computed. The course card is where the extended date renders, and this
       row's job is to say that it happened and send her to look.

       ⚠ AND IT DOES NOT TRAVEL. The bell honours two destinations — View
       certificate, and Purchase Extension on the row that is still selling
       one. An extension already bought has nothing left to sell, so this row
       keeps its label and stays put, like almost every row in the feed. */
    id: 'access-extended',
    category: 'licence',
    tone: 'success',
    title: 'More time on Florida Life and Health Pre-licensing',
    body: 'Congratulations — your extension has been applied, so there is more time to finish the coursework.',
    hoursAgo: 3,
    read: false,
    actionLabel: 'Open My Courses',
  },
]

/**
 * THE FOLLOW-UP ROWS (2026-12-09) — not deleted, not shipped. Each one is a
 * notification the product could raise and does not, scoped out of the MVP
 * rather than argued against: study tasks overdue, an instructor's reply, the
 * two readiness events and the failed attempt, the licence renewal, and the CE
 * promotion.
 *
 * ⚠ NOTHING RENDERS THIS. It is exported so `MvpNotificationFeed.test.ts`
 * can hold the decision — the only thing that reads it is the test that
 * asserts none of it reaches the feed. The archive convention applied to data rather
 * than to a file — bringing one back is moving it up into
 * `XCEL_NOTIFICATIONS`, not writing it again. `ARCHIVED_ITEMS` carries the row
 * that says so.
 *
 * ⚠ THE LICENCE RENEWAL IS THE ONE TO READ TWICE. It is `licence`, like
 * every MVP row, and it is still out: the four families are about THIS
 * course's credential and access, and a state licence renewal 45 days out is
 * a different clock.
 */
export const FOLLOW_UP_NOTIFICATIONS: Notification[] = [
  {
    id: 'tasks-overdue',
    category: 'study-plan',
    tone: 'warning',
    title: '3 study tasks are overdue',
    body: 'Chapters 6 and 7 were due Friday. Your plan still gets you to exam day if you clear them this week.',
    hoursAgo: 2,
    read: false,
    href: '/dashboard-rebrand?section=study-plan',
    actionLabel: 'Open Study Plan',
  },
  {
    id: 'instructor-reply',
    category: 'messages',
    tone: 'message',
    title: 'Re: Annuity suitability question',
    body: 'Good question — suitability is judged at the point of sale, so the answer turns on what the client disclosed then. I have added a short note to Chapter 7.',
    from: 'Dana Whitfield, Instructor',
    hoursAgo: 5,
    read: false,
  },
  {
    id: 'readiness-moved',
    category: 'readiness',
    tone: 'info',
    title: 'Your exam readiness moved to 64%',
    body: 'Two more chapters answered correctly. Health insurance basics is still your weakest section.',
    hoursAgo: 20,
    read: false,
    href: '/dashboard-rebrand?section=readiness',
    actionLabel: 'See what to review',
  },
  {
    id: 'simulator-scored',
    category: 'readiness',
    tone: 'success',
    title: 'Exam Simulator 2 scored 78%',
    body: 'Above the 70% pass mark. Your review list has been updated with the questions you missed.',
    hoursAgo: 26,
    read: true,
    href: '/dashboard-rebrand?section=readiness',
    raisesToast: true,
  },
  {
    id: 'licence-expiring',
    category: 'licence',
    tone: 'warning',
    title: 'Your Florida licence renews in 45 days',
    body: 'You have 6 of 24 required CE hours. Renewals filed after the deadline carry a state late fee.',
    hoursAgo: 52,
    read: true,
    href: '/dashboard-rebrand?section=courses',
  },
  {
    id: 'ce-promo',
    category: 'offers',
    tone: 'promo',
    title: '20% off your CE renewal package',
    body: 'Renewal season pricing on the Florida 2-15 CE bundle. Use code RENEW20 at checkout before 06/30/2026.',
    hoursAgo: 98,
    read: true,
    href: '/dashboard-rebrand?section=catalog',
    actionLabel: 'Browse CE packages',
  },
  {
    id: 'attempt-not-saved',
    category: 'readiness',
    tone: 'error',
    title: "We couldn't save your last practice attempt",
    body: 'Your connection dropped partway through Practice Exam 1. Nothing was scored, and the attempt does not count against you.',
    hoursAgo: 120,
    read: true,
    href: '/dashboard-rebrand?section=readiness',
    raisesToast: true,
  },
]

/**
 * THE CERTIFICATE NOTIFICATIONS (2026-12-03, two added 2026-12-04) — the five
 * the Certificates & Transcript page's own statuses earn, behind
 * `transcript-notifications`.
 *
 * **A SIBLING LIST, NOT AN EDIT.** `XCEL_NOTIFICATIONS` above is untouched and
 * is exactly what main holds; with the flag off, `notificationsFor` returns it
 * alone and the badge is 3, as the `notification-state` variant label says.
 * The house rule for product work, applied to a fixture: the original is never
 * changed out from under a reviewer, the flag chooses at the call site.
 *
 * ## Why these five
 *
 * Four statuses (`CertificateStatus`), but a notification is a record of
 * something that happened TO YOU WHILE YOU WERE NOT LOOKING — so the axis is
 * not the status, it is whether the status CHANGED WITHOUT HER:
 *
 *   · `valid`           the certificate exists. Silent as a standing state,
 *                       but ARRIVING at it is the event — see `ISSUED` below —
 *                       and its window closing is the second, the 22-day cue.
 *   · `action-required` SHE IS BEING ASKED FOR SOMETHING. The clearest case.
 *   · `expired`         it lapsed on a date, with nobody watching.
 *   · `none-issued`     the completion is the event, not the absence.
 *
 * ⚠ `none-issued` WAS RULED OUT HERE UNTIL 2026-12-04, and this is the reversal
 * rather than a quiet re-write. The argument was: "an unregulated state never
 * had a certificate to lose; telling her so is a fact about the page, not an
 * event. Texas would get a row saying nothing happened." Two things were wrong
 * with it. The first is that something DID happen — she finished a 20-hour
 * course. The second is the one that matters: when no certificate is coming,
 * the transcript row IS the record, and it is the only proof she has. A
 * learner who finishes a Texas course and is told nothing has to work out for
 * herself that the silence is the answer. The row says it, and points at the
 * record. (2026-12-04, Jillienne, setting the MVP: "when a course is completed
 * and there is no certificate, will bring them to their transcript page".)
 *
 * ⚠ `ISSUED` IS A TRANSITION, NOT A STATUS, which is why it reads the
 * CERTIFICATE model rather than this one. `certificateStatus` answers "what is
 * true of this row today", and twelve-odd rows are `valid` right now; emitting
 * one each would make the bell a filing cabinet. The event is the certificate
 * coming into existence, and `certificateFixtures` records exactly that —
 * `status: 'completed'` with a `completedDate`. The newest is the row below.
 *
 * ## The rows are real, and so are the figures
 *
 * Each one names a row a reviewer can go and look at, and every date and count
 * below is what `certificateStatusLabel` renders for that row at
 * `FIXTURE_TODAY` — NOT prose written beside the model:
 *
 *   `t-xcel-pl-ga-lh`  Georgia   → Action Required (the home-address arm)
 *   `t-xcel-pl-oh-lh`  Ohio      → Valid · Until 6/2/2026 · 22 days
 *   `t-xcel-pl-in-lh`  Indiana   → Expired 12/20/2025
 *
 * ⚠ THEY WILL DRIFT IF THE RULES MOVE. `OhioExpiryCue` /
 * `IndianaExpired` in `CertificateNotifications.test.ts` assert the number and
 * the date in the copy against the functions, so a change to Ohio's 180 days
 * or Indiana's six months fails there rather than shipping a bell that
 * contradicts the table two clicks away.
 *
 * ## Tone follows the PAGE, not the dictionary
 *
 * `TranscriptsPanelV2` colours Action Required amber and gives Expired NO
 * alarm colour at all — a lapsed certificate is a fact, the owed step is the
 * thing that wants her. So: `warning` for Georgia, and `info` for Indiana
 * rather than the `error` its words suggest. Ohio is `warning` even though the
 * page draws it green, because the notification exists ONLY because of the
 * countdown; the green is the status, the cue is the reason.
 *
 * ## Both live ones are unread, and that moves the badge
 *
 * Georgia and Ohio are things she owes or is losing TODAY; the other three are
 * records rather than demands and are READ, so the badge reads 5 with the flag
 * on and 3 with it off — unchanged by the two added on 12-04, which is the
 * point of them being read. `notification-state`'s "Unread · 3" is left alone
 * because it stays true of what main ships. Indiana, the issued row and the
 * Texas row all render as dates through `formatAge`'s oldest branch, which
 * nothing in the eight exercises — the list's longest age was 120h.
 */
/**
 * WHERE THE ISSUED CERTIFICATE OPENS — the helper, never a path of our own.
 *
 * `certificatePdfUrl` is the product's SINGLE placeholder for "the certificate
 * document": the Atlas Home course-head CTA and `CertificateActionPanel` both
 * go through it, and it returns the certificates list until the credentialing
 * service has an endpoint to return instead. Routing this row through it means
 * the bell inherits the real PDF on the day that lands, with nothing here to
 * remember. (2026-12-04, Jillienne: the issued row "will bring them directly
 * to their certificate PDF".)
 *
 * ⚠ THE FALLBACK IS UNREACHABLE TODAY and is here so the type is honest:
 * `certificatePdfUrl` returns `null` for a certificate that is not issued, and
 * `cert-xcel-lh-prelicense` is `status: 'completed'`. A test pins that, so if
 * the fixture is ever re-cut to action-required this fails rather than
 * silently sending her to the list.
 */
const ISSUED_CERTIFICATE_HREF =
  certificatePdfUrl(certificateForCourse('xcel', 'mc-xcel-lh-prelicense')) ??
  '/dashboard-rebrand?section=certificates'

const CERTIFICATE_NOTIFICATIONS: Notification[] = [
  {
    id: 'certificate-action-required',
    category: 'licence',
    tone: 'warning',
    title: 'Your Georgia certificate is waiting on your home address',
    body: 'Georgia asks for a home address before it issues a certificate. Your Life & Health hours are complete and recorded — the certificate is the only thing held.',
    hoursAgo: 9,
    read: false,
    href: '/dashboard-rebrand?section=certificates',
    actionLabel: 'Complete the missing step',
  },
  {
    id: 'certificate-expiring',
    category: 'licence',
    tone: 'warning',
    title: 'Your Ohio certificate expires in 22 days',
    body: 'Ohio certificates run 180 days from the day you finish. Yours is valid until 6/2/2026 — after that the course has to be taken again.',
    hoursAgo: 30,
    read: false,
    href: '/dashboard-rebrand?section=certificates',
  },
  {
    /* ISSUED — the newest certificate that actually exists, read off
       `certificateFixtures` rather than off a transcript status. Life & Health
       Pre-Licensing, filed 4/10/2026 and reported to Florida on 4/13/2026;
       both dates are the record's own and a test reads them back out.

       ⚠ READ, AT THIRTY-ONE DAYS. The newest issuance in the fixtures is a
       month old, so an unread badge on it would be the same lie the purchase
       receipts refused to tell. The row is correct and quiet. Making it land
       unread needs a fresher certificate in the fixtures, which is a data
       decision rather than a copy one — on the branch notes as the open
       question it is. */
    id: 'certificate-issued',
    category: 'licence',
    tone: 'success',
    title: 'Your Life & Health Pre-Licensing certificate has been issued',
    body: 'Filed 4/10/2026 and reported to Florida on 4/13/2026. It is yours to download and keep.',
    hoursAgo: 744,
    read: true,
    href: ISSUED_CERTIFICATE_HREF,
    actionLabel: 'Open your certificate',
  },
  {
    /* NONE ISSUED — the reversal of 2026-12-04, argued in the block comment
       above. Texas is unregulated, so no certificate was ever coming and the
       transcript row is the whole record; the row's job is to say so and point
       at it.

       ⚠ IT NAMES THE P&C ROW, NOT PERSONAL LINES, and the choice is load-
       bearing. `t-xcel-personal-lines` is `none-issued` on the transcript
       while `cert-xcel-personal-lines` is `status: 'completed'` in
       `certificateFixtures` — same title, same state, same 1/24/2026 — so a
       row saying "no certificate" would be contradicted by the certificates
       page one click away. `t-xcel-pl-tx-pc` has no certificate record at all,
       which is the only Texas row the two files agree about. The disagreement
       is real and is on the branch notes; this row routes around it rather
       than resolving it. */
    id: 'certificate-none-issued',
    category: 'licence',
    tone: 'info',
    title: 'No certificate for your Texas Property & Casualty course',
    body: 'Texas does not issue one for this course. Your 20 hours are recorded on your transcript, completed 1/24/2026 — that record is the proof.',
    hoursAgo: 2568,
    read: true,
    href: '/dashboard-rebrand?section=transcripts',
    actionLabel: 'See it on your transcript',
  },
  {
    /* NO `actionLabel`, and that is the in-app rule biting rather than an
       omission: the row's own answer to an expired certificate is Retake the
       Course, which goes to MAGENTO (`magentoRetakeUrl`) — off-site. A
       notification claims to be about your account, so its `href` is
       same-origin and a test pins that. The row lands on the page; the
       storefront link is one click further, where it belongs. */
    id: 'certificate-expired',
    category: 'licence',
    tone: 'info',
    title: 'Your Indiana certificate has expired',
    body: 'Indiana certificates run six months from completion. Yours expired 12/20/2025. Your hours are still on your transcript — it is the certificate that lapsed.',
    hoursAgo: 3408,
    read: true,
    href: '/dashboard-rebrand?section=certificates',
  },
]

/**
 * Demo states for the `notification-state` flag. The bell's whole visual
 * argument is the unread badge, so the states are about UNREAD COUNT rather
 * than about content — swapping the eight items per state would be authoring
 * four lists to demonstrate one control.
 *
 * `empty` is here because it is the state a new learner actually sees, and an
 * empty state is the half of a notification centre that never gets designed.
 */
export type NotificationState = 'unread' | 'all-read' | 'empty'

export const NOTIFICATION_PICKER: { value: NotificationState; label: string }[] = [
  { value: 'unread', label: 'Unread · 3' },
  { value: 'all-read', label: 'All caught up' },
  { value: 'empty', label: 'Nothing yet' },
]

/**
 * The list for a brand in a given demo state.
 *
 * Takes `brand` it does not branch on today, deliberately: every other fixture
 * in `src/data` is brand-keyed, and a notification list is obviously
 * brand-specific content (these are Florida insurance notifications). Taking
 * the parameter now means adding a brand is an edit here rather than a
 * signature change at every call site — the same seam the one-member `Brand`
 * union exists to hold open.
 */
export function notificationsFor(
  brand: Brand,
  state: NotificationState = 'unread',
  withCertificates = false,
): Notification[] {
  void brand
  if (state === 'empty') return []
  /* MERGED BY AGE, NOT APPENDED (2026-12-03). The list renders in array order
     — the fixture's note above says so — so tacking the five on the end would
     put a 9-hour-old notification under a 5-day-old one and make the feed read
     as unsorted. `hoursAgo` is the sort key the authored order already follows,
     and it is stable: no two of the thirteen share an age. */
  const items = withCertificates
    ? [...XCEL_NOTIFICATIONS, ...CERTIFICATE_NOTIFICATIONS].sort((a, b) => a.hoursAgo - b.hoursAgo)
    : XCEL_NOTIFICATIONS
  if (state === 'all-read') return items.map((n) => ({ ...n, read: true }))
  return items
}

export function unreadCount(items: Notification[]): number {
  return items.filter((n) => !n.read).length
}

/**
 * "2h ago" / "Yesterday" / "May 6" — the age of a notification, told against
 * the anchored clock.
 *
 * Deliberately coarse. A notification centre that says "2 hours and 14
 * minutes ago" is answering a question nobody asked; what the learner is
 * sorting on is "today / not today / a while back".
 */
export function formatAge(hoursAgo: number, now: Date = NOTIFICATIONS_NOW): string {
  if (hoursAgo < 1) return 'Just now'
  if (hoursAgo < 24) return `${Math.round(hoursAgo)}h ago`
  const days = Math.floor(hoursAgo / 24)
  if (days === 1) return 'Yesterday'
  if (days < 7) return `${days} days ago`
  const then = new Date(now.getTime() - hoursAgo * 3600_000)
  return then.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

/**
 * The badge's text. Caps at "9+" — past a point the exact number stops being
 * information and starts being a scold, and the badge is 18px wide.
 */
export const UNREAD_BADGE_CAP = 9

export function unreadBadgeLabel(count: number): string {
  return count > UNREAD_BADGE_CAP ? `${UNREAD_BADGE_CAP}+` : String(count)
}
