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
 */
export function AtlasNotificationsMenu() {
  const { items, unread, markRead, markAllRead } = useNotifications()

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
              {items.map((n) => (
                <li key={n.id}>
                  <NotificationRow
                    notification={n}
                    onOpen={() => {
                      markRead(n.id)
                      // Only a row that GOES somewhere closes the panel.
                      if (n.href) close()
                    }}
                  />
                </li>
              ))}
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
