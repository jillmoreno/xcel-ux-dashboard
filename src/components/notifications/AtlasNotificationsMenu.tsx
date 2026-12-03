import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Bell, Check } from '@/icons'
import { AtlasHeaderMenu } from '@/components/layout/AtlasHeaderMenu'
import { ATLAS_HDR_BADGE } from '@/components/layout/atlasHeaderBadge'
import { NotificationRow } from './NotificationRow'
import { useNotifications } from '@/context/NotificationsContext'
import { unreadBadgeLabel } from '@/data/notificationsFixtures'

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

/** Out of the bell, still on the full page. See the note above. */
const SILENT_CATEGORIES: ReadonlySet<string> = new Set(['messages'])

export function AtlasNotificationsMenu() {
  const { items: allItems, markRead, markAllRead } = useNotifications()

  // The count on the bell has to be the count of what the panel will show —
  // a badge that promises five and opens on four is the defect this whole
  // surface exists to avoid.
  const items = allItems.filter((n) => !SILENT_CATEGORIES.has(n.category))
  const unread = items.filter((n) => !n.read).length

  return (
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
            <ul style={LIST}>
              {items.map((n) => {
                // The row keeps its action label and loses its destination
                // unless it is one of the two that travel. `NotificationRow`
                // then renders it as a button rather than an <a href="#">,
                // so nothing in the panel is a dead link in the DOM sense.
                const live = LIVE_DESTINATIONS.has(n.id)
                const row = live ? n : { ...n, href: undefined }
                return (
                  <li key={n.id}>
                    <NotificationRow
                      notification={row}
                      onOpen={() => {
                        markRead(n.id)
                        // Only a row that GOES somewhere closes the panel.
                        if (row.href) close()
                      }}
                    />
                  </li>
                )
              })}
            </ul>
          )}

          {/* Always shown, even on an empty list — a route that appears and
              disappears is one the learner cannot learn. And it carries no
              count: the trigger two inches up already has one. */}
          <footer style={FOOTER}>
            <Link
              to="/dashboard-rebrand?section=notifications"
              onClick={close}
              className="cre-alert-action"
              style={FOOTER_LINK}
            >
              View all &rarr;
            </Link>
          </footer>
        </>
      )}
    </AtlasHeaderMenu>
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
  maxHeight: 420,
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
