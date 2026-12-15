import { isScheduledReminder } from '@/data/scheduledReminders'
import { isTravellingEvent } from '@/data/prdEventNotifications'
import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Bell, Check } from '@/icons'
import { AtlasHeaderMenu } from '@/components/layout/AtlasHeaderMenu'
import { ATLAS_HDR_BADGE } from '@/components/layout/atlasHeaderBadge'
import { NotificationRow } from './NotificationRow'
import { useNotifications } from '@/context/NotificationsContext'
import { useFeatureFlag } from '@/context/FeatureFlagContext'
import { PURCHASE_NOTIFICATION_IDS } from '@/data/purchaseNotifications'
import { unreadBadgeLabel } from '@/data/notificationsFixtures'
import { SURVEY_COURSE_TITLE } from '@/data/surveyNotifications'
import { opensSurveyMock } from '@/data/feedbackSurveyNotifications'
import { SurveyMockModal } from './SurveyMockModal'

/**
 * THE BELL AS A DROPDOWN, ON THE ATLAS HEADER (2026-12-03) —
 * `atlas-header-bell-dropdown`.
 *
 * ## What this is fixing
 *
 * `NotificationsMenu` — the 380px panel with the rows, Mark all read and View
 * all — was built on 2026-09-10 and has ONE call site: `Header.tsx`, gated on
 * `platformNav`. The Atlas header landed on 2026-10-13 as a separate
 * component that `Header` swaps itself for wholesale, so from that day the
 * panel has been unreachable on every Atlas build; its bell was a button with
 * no click at all until 2026-11-18, when Eric asked for "a link to the
 * Notifications page" and it became a navigation. Nobody removed anything —
 * a second header was built beside the first and the panel did not come with
 * it.
 *
 * ## Why this is not a copy of that file
 *
 * The obvious port is to render `NotificationsMenu` in the Atlas utilities
 * cluster. It would work in an hour and it would be the THIRD dropdown
 * implementation in this header row: `AtlasHeaderMenu` already owns open and
 * close, outside-click, Escape and focus return for My Courses and the
 * profile menu, and that file owns the same behaviours again in its own
 * `useEffect`. Two of those drifting apart is how the bell got stranded in
 * the first place.
 *
 * So the SHELL is `AtlasHeaderMenu` — the header's own dropdown, now able to
 * be a `dialog` as well as a `menu` — and the BODY is this file, which is the
 * panel's content and nothing else. `NotificationRow` is the same component
 * the classic panel and the full page both render, so the three surfaces
 * cannot disagree about what a notification looks like.
 *
 * ⚠ `NotificationsMenu` IS NOT TOUCHED and still ships on the classic header.
 * Turning `atlas-header-v2` off still gets you that one, unchanged — which is
 * also the only way to compare the two side by side.
 *
 * ## A feed is a dialog, not a menu
 *
 * Rows carry their own controls — a link, sometimes an action, and the header
 * carries Mark all read — so `role="menu"` would be invalid markup and the
 * arrow-key model would be wrong on top of it. `popup="dialog"` is the half
 * of `AtlasHeaderMenu` added for this: outside-click and Escape still close
 * it, item navigation does not apply, and Tab moves THROUGH the feed rather
 * than out of it.
 *
 * ## Mark read must not close it
 *
 * The panel's close arrives as the `children` render-prop's argument, and
 * this file calls it only when a row actually navigates. A row without an
 * `href` — the instructor message — marks itself read and the panel stays
 * open, which is what makes "read the three new ones" a single gesture
 * rather than three round trips to the bell.
 *
 * ## Only two rows go anywhere, on purpose (2026-12-03)
 *
 * Every row still carries its named action — "Open Study Plan", "See what to
 * review" — and all but two of them are INERT: they mark themselves read and
 * the panel stays open. Only the certificate's **View certificate** and the
 * proposed course-expiry row's **Purchase Extension** actually travel.
 *
 * The reason is that a feed is a claim about the product, and most of those
 * claims have nowhere honest to land yet. "See what to review" would drop a
 * learner on the Readiness section with nothing highlighted; a promo link
 * leaves the app for a catalogue. A destination that disappoints is worse
 * than one that waits, and the two that survive are the two where the thing
 * named is genuinely at the other end — a certificate to open, an extension
 * to buy.
 *
 * It is done HERE rather than by emptying `href` in the fixtures, because
 * those fixtures also feed the full Notifications page, which is not behind
 * this flag and is not this branch's to change.
 *
 * ## Messages does not ride in the bell (2026-12-03)
 *
 * The instructor reply was the one row with nothing behind it — no inbox, no
 * thread, nothing to open. With the rule above in force it would have been a
 * row that marks itself read and is never seen again, which is a message
 * delivered by losing it. The category comes OUT of the feed rather than
 * sitting in it inert; the full Notifications page still carries it, because
 * that page is not this flag's to change.
 *
 * ## Five rows, and the rest on the page (2026-12-04)
 *
 * The panel scrolled. Ten rows averaging 116px made 1,162px of feed inside a
 * 420px window — four of them visible, so a third of the list was reachable
 * without dragging — and the certificates branch takes it to thirteen. A feed
 * nobody reaches the bottom of is one whose last row does not exist, which is
 * fatal for the thing the bell is FOR: the licence row cannot be ninth of
 * thirteen.
 *
 * ⚠ FIVE IS BORROWED, NOT INVENTED. Nielsen Norman publishes no figure for
 * this at all; the one principle of theirs that carries is warning fatigue,
 * which is the argument rather than the number. The design systems that do
 * publish a figure converge tightly: SAP Fiori's launchpad previews the five
 * most recent and keeps the rest in the notification centre, Oracle sends a
 * reader to the full view past five, Internet2 proposes five or ten with a
 * permanent link beside them, SEB caps at twenty and scrolls past six.
 *
 * ⚠ THE CAP IS A PREVIEW, NOT A SHORTER FEED, and the footer is the whole
 * difference: it carries the TOTAL whenever rows are held back. `View all` is
 * a route; `View all (13)` is a route and an admission.
 *
 * ## The action links are ALREADY the account blue, and no rule was added
 *
 * Asked on 2026-12-03 whether the bell should opt into the primary blue the
 * way `.cre-account-actions` does, because `--color-action` resolves to
 * `--color-cta-500`, which on `[data-brand='xcel']` is the Brick red.
 *
 * It does not here. The Atlas palette re-points the WHOLE CTA ramp to the
 * Atlas blue — `--color-cta-500: #3d5a73` — and the bell only ever renders
 * inside the Atlas header, which carries `data-atlas-palette`. The links,
 * `Mark all read`, `View all` and the badge are all #3d5a73 already.
 *
 * ⚠ An opt-in rule was written and then taken out again, which is worth
 * recording so it is not written a second time. `--color-atlas-cta` — the
 * header's own ink, every control beside the bell — reads `--color-cta-500`
 * too. Pinning the panel to `--color-primary-500` would hold it at San Juan
 * if the Atlas palette ever came off, while the header around it went Brick:
 * a rule whose only effect is to break the agreement it was meant to create.
 * The panel follows the ramp with everything else.
 */

/**
 * The only two destinations the bell honours. Everything else is drawn and
 * inert — see the note above, and section 03 of the branch notes.
 */
const LIVE_DESTINATIONS: ReadonlySet<string> = new Set([
  'certificate-ready',
  // The three rungs of the proposed course-expiry event. Only `soon` and
  // `urgent` can still be saved by an extension; `expired` is listed because
  // the purchase is what un-expires it.
  'course-expiring-soon',
  'course-expiring-urgent',
  'course-expired',
])

/**
 * THE THIRD DOOR, BEHIND `bell-receipt-travels` (2026-12-15, Jillienne: yes,
 * View receipt should go to My Purchases). The order and refund rows: the two
 * fixed ids of the default arm, and the `purchase-order-…` ids of the review
 * arm (`purchaseRowId`). My Purchases is a real page and the receipt is on it,
 * so the thing the row names is genuinely at the other end.
 */
function isReceiptRow(id: string): boolean {
  return (
    id === PURCHASE_NOTIFICATION_IDS.receipt ||
    id === PURCHASE_NOTIFICATION_IDS.refund ||
    id.startsWith('purchase-order-')
  )
}

/** Out of the bell, still on the full page. See the note above. */
const SILENT_CATEGORIES: ReadonlySet<string> = new Set(['messages'])

/** How many rows the panel previews. See “Five rows” in the note above. */
const BELL_ROW_CAP = 5

/** The footer, plus a gutter, under the list. */
const FOOTER_ROOM = 60
/** The list never collapses below this, however short the window is. */
const MIN_LIST = 180

/**
 * THE LIST'S CEILING, MEASURED RATHER THAN GUESSED (2026-12-04).
 *
 * `maxHeight` was a flat 420px, which is four of these rows — the number the
 * cap exists to replace — and five of them is nearer 520. A taller fixed
 * number only moves the problem: this panel hangs off a header that sits 260px
 * down on a demo build, so on a 768px laptop window the footer, and with it
 * the “View all (10)” that makes the cap honest, falls off the bottom of the
 * screen. That was already true at 420 and the cap made it worse.
 *
 * A CSS clamp cannot see where the panel opens, so this measures it: how much
 * window is left under the list, less the footer.
 *
 * ⚠ IT WATCHES THE LIST'S OWN SIZE, and that is not over-engineering — it is
 * the only event that happens at the right moment. `AtlasHeaderMenu` renders
 * the panel ALWAYS and hides it with the `hidden` attribute, so the list is in
 * the document from page load with a zero rect, and neither a mount effect nor
 * a callback ref nor a frame after one can see where it will be: all three
 * measure `top: 0`, hand back the whole window as room, and leave the clamp
 * silently off. Two versions of this did exactly that. Opening the panel
 * un-hides it, which is a size change from nothing to something — the one
 * signal there is — and that is what this listens for.
 *
 * Re-measuring cannot loop: the ceiling changes the list's HEIGHT and the
 * measurement reads its TOP, so the second pass computes the same number and
 * React drops the render.
 */
function useRoomBelow() {
  const node = useRef<HTMLUListElement | null>(null)
  const [room, setRoom] = useState<number>()
  const measure = useCallback(() => {
    const el = node.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    // Hidden, so there is nothing to measure yet — a `hidden` panel reports an
    // empty rect, and taking it at face value would write the whole window in
    // as room and then have to take it back.
    if (rect.height === 0) return
    setRoom(Math.max(MIN_LIST, window.innerHeight - rect.top - FOOTER_ROOM))
  }, [])
  const ref = useCallback(
    (el: HTMLUListElement | null) => {
      node.current = el
      if (el) measure()
    },
    [measure],
  )
  useLayoutEffect(() => {
    const el = node.current
    // jsdom has no ResizeObserver, and the tests are about which rows are
    // drawn rather than how tall they are. No observer, no clamp, no failure.
    const observer =
      el && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
    if (el && observer) observer.observe(el)
    window.addEventListener('resize', measure)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [measure])
  return { ref, room }
}

export function AtlasNotificationsMenu() {
  const { items: allItems, markRead, markAllRead } = useNotifications()
  const receiptsTravel = useFeatureFlag('bell-receipt-travels').enabled
  const { ref: listRef, room } = useRoomBelow()
  /* E's survey row opens the mock survey (2026-12-08, Afsana) — the one row
     with somewhere to go that is not a route. */
  const [surveyOpen, setSurveyOpen] = useState(false)
  /* ⚠ VIEW ALL KEEPS THE ADDRESS (2026-12-08, Afsana: the survey row was in
     the bell and gone after View all). It linked to a bare
     `?section=notifications`, which drops `demo=1`, `version` and `?ff=` —
     and leaving demo mode restores the saved flags, discarding every pick made
     on the demo and design bars. The profile menu's Notifications item keeps
     the address (`shell` in `AtlasHeaderConnected`); this now does the same. */
  const [params] = useSearchParams()
  const viewAllHref = (() => {
    const next = new URLSearchParams(params)
    next.delete('coursePage')
    next.delete('session')
    next.set('section', 'notifications')
    return `/dashboard-rebrand?${next.toString()}`
  })()

  /* THE BADGE COUNTS THE WHOLE FEED, INCLUDING ROWS THE CAP HOLDS BACK.
     It read “the count of what the panel will show” until 2026-12-04, when
     the cap made those two numbers able to differ. The alternative — counting
     only the five — would leave an unread row below the cut uncounted, which
     is a notification suppressed rather than queued. The footer's total is
     what keeps the promise honest instead.

     ⚠ NO TEST PINS THIS, because no fixture can reach the case: every unread
     row in the feed today is also one of the newest five (the expired-course
     rung and both receipts are authored `read`). The rule is here, and the
     first unread row that lands old is what will exercise it. */
  const items = allItems.filter((n) => !SILENT_CATEGORIES.has(n.category))
  const unread = items.filter((n) => !n.read).length

  // Newest first — `NotificationsContext` sorted the merge by age, so this is
  // a slice and not a second ordering to keep in step with the first.
  const shown = items.slice(0, BELL_ROW_CAP)
  const held = items.length - shown.length

  return (
    <>
    <AtlasHeaderMenu
      align="right"
      popup="dialog"
      panelLabel="Notifications"
      triggerClassName="cre-atlas-hdr-pill--icon"
      triggerLabel={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
      panelStyle={PANEL}
      trigger={
        <>
          {/* Glyph width (the bell's viewBox is 448×512), not a 22px square —
              the same call `AtlasHeader`'s plain bell makes, so the two are
              the same size when the flag is switched. */}
          <Bell size={22} aria-hidden style={{ width: (22 * 448) / 512 }} />
          {unread > 0 && (
            <span aria-hidden style={ATLAS_HDR_BADGE}>
              {unreadBadgeLabel(unread)}
            </span>
          )}
        </>
      }
    >
      {(close) => (
        <>
          <header style={HEADER}>
            <h2 style={TITLE}>Notifications</h2>
            {/* Mark all read only where there is something to clear — unlike
                the full page's Preferences, which is shown even at zero. No
                close button: Escape, the trigger and a click outside all
                close this, and the Atlas panel is 8px under a bell that is
                still on screen. */}
            {unread > 0 && (
              <button type="button" onClick={markAllRead} className="cre-alert-action" style={CLEAR}>
                <Check size={14} aria-hidden />
                Mark all read
              </button>
            )}
          </header>

          {items.length === 0 ? (
            <div style={EMPTY}>
              <span aria-hidden style={{ color: 'var(--color-neutral-500)' }}>
                <Bell size={28} aria-hidden />
              </span>
              <p style={EMPTY_TITLE}>You&rsquo;re all caught up</p>
              <p style={EMPTY_BODY}>
                Reminders about your study plan, exam readiness and licence renewal will show up
                here.
              </p>
            </div>
          ) : (
            <ul ref={listRef} style={{ ...LIST, maxHeight: room }}>
              {shown.map((n) => {
                // The row keeps its action label and loses its destination
                // unless it is one of the two that travel. `NotificationRow`
                // then renders it as a button rather than an <a href="#">,
                // so nothing in the panel is a dead link in the DOM sense.
                const live =
                  LIVE_DESTINATIONS.has(n.id) ||
                  (receiptsTravel && isReceiptRow(n.id)) ||
                  // The PRD's access, inactivity and completion rows name a
                  // course or certificate that is really there (2026-12-15).
                  isScheduledReminder(n.id) ||
                  isTravellingEvent(n.id)
                const row = live ? n : { ...n, href: undefined }
                return (
                  <li key={n.id}>
                    <NotificationRow
                      notification={row}
                      onOpen={() => {
                        markRead(n.id)
                        // Only a row that GOES somewhere closes the panel.
                        if (row.href) close()
                        // …and the survey rows, which go to their pop-up.
                        /* ⚠ THREE ROWS OPEN THIS, NOT ONE (2026-12-10).
                           `opensSurveyMock` answers for all of them in one
                           place, so a new survey row cannot open the mock on
                           one surface and nothing on the other. */
                        if (opensSurveyMock(n.id)) {
                          close()
                          setSurveyOpen(true)
                        }
                      }}
                    />
                  </li>
                )
              })}
            </ul>
          )}

          {/* Always shown, even on an empty list — a route that appears and
              disappears is one the learner cannot learn.

              ⚠ IT CARRIES A COUNT NOW, AND ONLY WHEN IT HAS TO (2026-12-04).
              The rule used to be no count at all, on the reasoning that the
              trigger two inches up already has one. The cap broke that: the
              badge counts what is UNREAD and this counts what EXISTS, and the
              second number only became worth saying when rows started being
              held back. So it appears exactly when something is hidden, which
              is what makes a short list a preview rather than a lie. */}
          <footer style={FOOTER}>
            <Link
              to={viewAllHref}
              onClick={close}
              className="cre-alert-action"
              style={FOOTER_LINK}
            >
              {held > 0 ? `View all (${items.length})` : 'View all'} &rarr;
            </Link>
          </footer>
        </>
      )}
    </AtlasHeaderMenu>
    <SurveyMockModal open={surveyOpen} onClose={() => setSurveyOpen(false)} courseTitle={SURVEY_COURSE_TITLE} />
    </>
  )
}

/* ─── styles ──────────────────────────────────────────────────────── */

/** Minimum space between the panel and the edge of the frame it renders in. */
const PANEL_GUTTER = 16

/* 380 is the classic panel's width, kept deliberately: it is what the row
   copy was written against, and a narrower Atlas panel would re-wrap every
   body line. The Atlas rule and corner, though — this is that header. */
const PANEL: CSSProperties = {
  width: 380,
  maxWidth: `calc(100vw - ${PANEL_GUTTER * 2}px)`,
  border: '1px solid var(--atlas-hdr-menu-rule)',
  borderRadius: 6,
  overflow: 'hidden',
  display: 'flex',
  flexDirection: 'column',
}

const HEADER: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 8,
  padding: '10px 12px 10px 16px',
  borderBottom: '1px solid var(--atlas-hdr-menu-rule)',
}

const TITLE: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontWeight: 700,
  fontSize: 15,
  color: 'var(--color-text-primary)',
}

const CLEAR: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '6px 8px',
  fontSize: 13,
  fontWeight: 600,
}

const LIST: CSSProperties = {
  margin: 0,
  padding: 0,
  listStyle: 'none',
  /* ⚠ NO maxHeight HERE. It was a flat 420px until 2026-12-04 — four of these
     rows, the number the cap exists to replace. The ceiling is measured at the
     call site now; see `useRoomBelow`. With the cap off — main's arm — that
     measurement is all that holds the list in, and it scrolls as it always
     did, with as much of the window as there actually is. */
  overflowY: 'auto',
}

const FOOTER: CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  padding: 10,
  borderTop: '1px solid var(--atlas-hdr-menu-rule)',
}

const FOOTER_LINK: CSSProperties = {
  fontSize: 13,
  fontWeight: 600,
  textDecoration: 'none',
}

const EMPTY: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 6,
  padding: '32px 24px',
  textAlign: 'center',
}

const EMPTY_TITLE: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontWeight: 700,
  fontSize: 14,
  color: 'var(--color-text-primary)',
}

const EMPTY_BODY: CSSProperties = {
  margin: 0,
  fontSize: 13,
  lineHeight: 1.5,
  color: 'var(--color-text-secondary)',
  maxWidth: 260,
}
