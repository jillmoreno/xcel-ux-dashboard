import { describe, expect, it, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { AccountProvider } from '@/context/AccountContext'
import { FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { NotificationsProvider } from '@/context/NotificationsContext'
import { AtlasNotificationsMenu } from '@/components/notifications/AtlasNotificationsMenu'
import { notificationsFor, unreadCount } from '@/data/notificationsFixtures'

/**
 * THE ATLAS BELL AS A DROPDOWN (2026-12-03).
 *
 * The panel is `AtlasHeaderMenu` in its new `dialog` mode, so these tests are
 * as much about that mode as about the feed: a dialog must NOT behave like
 * the My Courses menu beside it.
 */

function seed(flags: Record<string, unknown> = {}) {
  window.localStorage.setItem(
    'cgp.featureFlags',
    JSON.stringify({
      'notification-state': { enabled: true, variant: 'unread' },
      /* Off by default IN THIS SUITE. These tests are about the panel — what
         opens it, what closes it, what travels — and the course-expiry rows
         are derived from the demo day, so leaving them on would make every
         count here depend on a date. The rung that travels has its own test
         below, which turns the flag on deliberately. */
      'course-expiry-notifications': { enabled: false },
      /* The certificates stay ON (2026-12-09). They were pinned off for half
         an hour when main's feed arrived, which was the wrong instinct: after
         the MVP scope they are not a distraction from the feed, they ARE most
         of it. Two authored rows cannot fill a five-row cap. */
      'transcript-notifications': { enabled: true },
      ...flags,
    }),
  )
}

function renderMenu() {
  return render(
    <MemoryRouter>
      <AccountProvider>
        <FeatureFlagProvider>
          <NotificationsProvider>
            <AtlasNotificationsMenu />
          </NotificationsProvider>
        </FeatureFlagProvider>
      </AccountProvider>
    </MemoryRouter>,
  )
}

/**
 * What the BELL shows, which is not the whole fixture list: Messages does not
 * ride in the panel (2026-12-03), so every count here is taken after the
 * category is dropped rather than from `notificationsFor` raw.
 */
const inTheBell = (state: 'unread' | 'all-read' = 'unread') =>
  notificationsFor('xcel', state, true).filter((n) => n.category !== 'messages')

const bell = () => screen.getByRole('button', { name: /^Notifications/ })
const panel = () => screen.getByRole('dialog', { name: 'Notifications' })
/** How many rows the panel actually drew — the cap's one measurable. */
const rowCount = () => panel().querySelectorAll('.cre-notification-row').length

beforeEach(() => window.localStorage.clear())

describe('the trigger', () => {
  it('carries the unread count in its NAME, not only in the badge', () => {
    // A coloured pip is colour-and-position alone, which announces nothing.
    seed()
    renderMenu()
    expect(bell()).toHaveAccessibleName(`Notifications, ${unreadCount(inTheBell())} unread`)
    /* ⚠ THE SECOND HALF OF THIS CASE IS GONE (2026-12-09). It used to assert
       the count was genuinely FEWER than the fixture holds, so the Messages
       filter could not stop working unnoticed. The MVP feed has no `messages`
       row for it to drop, so the two numbers are equal now by scope rather
       than by accident. Restore the assertion with the instructor reply —
       `FOLLOW_UP_NOTIFICATIONS`. */
    expect(unreadCount(inTheBell())).toBe(unreadCount(notificationsFor('xcel', 'unread', true)))
  })

  it('drops the count from the name when there is nothing unread', () => {
    seed({ 'notification-state': { enabled: true, variant: 'all-read' } })
    renderMenu()
    expect(bell()).toHaveAccessibleName('Notifications')
  })

  it('says it opens a DIALOG, not a menu — the feed is not a list of destinations', () => {
    seed()
    renderMenu()
    expect(bell()).toHaveAttribute('aria-haspopup', 'dialog')
    expect(bell()).toHaveAttribute('aria-expanded', 'false')
  })
})

describe('opening and closing', () => {
  it('opens on click and closes on a second one', async () => {
    seed()
    renderMenu()
    await userEvent.click(bell())
    expect(bell()).toHaveAttribute('aria-expanded', 'true')
    expect(panel()).toBeVisible()
    await userEvent.click(bell())
    expect(bell()).toHaveAttribute('aria-expanded', 'false')
  })

  it('Escape closes it AND returns focus to the bell', async () => {
    seed()
    renderMenu()
    await userEvent.click(bell())
    await userEvent.keyboard('{Escape}')
    expect(bell()).toHaveAttribute('aria-expanded', 'false')
    expect(bell()).toHaveFocus()
  })

  it('a click outside closes it', async () => {
    seed()
    renderMenu()
    await userEvent.click(bell())
    await userEvent.click(document.body)
    expect(bell()).toHaveAttribute('aria-expanded', 'false')
  })

  it('Tab does NOT close it — a dialog is tabbed THROUGH, unlike the menu beside it', async () => {
    // The menu mode closes on Tab, which is right for a list of destinations
    // and wrong here: the rows carry their own links and actions.
    seed()
    renderMenu()
    await userEvent.click(bell())
    await userEvent.tab()
    expect(bell()).toHaveAttribute('aria-expanded', 'true')
  })
})

describe('the feed inside it', () => {
  it('draws the five NEWEST rows, through the same row the full page uses', async () => {
    /* It drew all of them until 2026-12-04 — see the cap block at the foot of
       this file. The authored rows are the newest five on this seed (the
       purchase rows are weeks old and the expiry flag is off above), so the
       fixture list in age order is still the right thing to read it against. */
    seed()
    renderMenu()
    await userEvent.click(bell())
    expect(rowCount()).toBe(5)
    const list = inTheBell()
    expect(list.length).toBeGreaterThan(5)
    for (const n of list.slice(0, 5)) {
      expect(within(panel()).getByText(n.title)).toBeInTheDocument()
    }
    for (const n of list.slice(5)) {
      expect(within(panel()).queryByText(n.title)).toBeNull()
    }
  })

  it('leaves MESSAGES out of the panel — there is no inbox behind it', async () => {
    // 2026-12-03, Jillienne. With every row but two inert, an instructor
    // reply in the bell would be a message delivered by losing it. The full
    // Notifications page still carries the category.
    seed()
    renderMenu()
    await userEvent.click(bell())
    /* ⚠ SCOPE-BLOCKED SINCE 2026-12-09, and left standing on purpose. The
       instructor reply was the only `messages` row and it is in
       `FOLLOW_UP_NOTIFICATIONS` now, so what this case can still say is that
       none reaches the panel — true, and true for the wrong reason. Put the
       reply back in `XCEL_NOTIFICATIONS` and this is a real test again with
       no other line changing. */
    const messages = notificationsFor('xcel', 'unread', true).filter((n) => n.category === 'messages')
    for (const n of messages) {
      expect(within(panel()).queryByText(n.title)).toBeNull()
    }
    for (const row of panel().querySelectorAll('.cre-notification-row')) {
      expect(row.textContent).not.toMatch(/Annuity suitability/)
    }
  })

  it('MARKING READ DOES NOT CLOSE IT — only a row that goes somewhere does', async () => {
    // An inert row marks itself read in place. This is the whole reason the
    // panel takes a close render-prop instead of closing on any click, the
    // way the menu mode does — and since 2026-12-03 it covers nearly every
    // row in the feed rather than only the one without an href.
    seed()
    renderMenu()
    await userEvent.click(bell())
    const before = unreadCount(inTheBell())
    await userEvent.click(
      within(panel()).getByRole('button', { name: /More time on Florida Life and Health/ }),
    )
    expect(bell()).toHaveAttribute('aria-expanded', 'true')
    expect(bell()).toHaveAccessibleName(`Notifications, ${before - 1} unread`)
  })

  it('ONLY the certificate row travels — every other row is drawn and inert', async () => {
    // 2026-12-03, Jillienne: the only destinations the bell honours are View
    // certificate and (once it is built) Purchase Extension. The rest keep
    // their action label and go nowhere, because a destination that
    // disappoints is worse than one that waits.
    seed()
    renderMenu()
    await userEvent.click(bell())
    const links = within(panel())
      .getAllByRole('link')
      .filter((el) => !/View all/.test(el.textContent ?? ''))
    expect(links).toHaveLength(1)
    expect(links[0]).toHaveAccessibleName(/Certificate ready/)
  })

  it('the course-expiry row travels too — it is the second live door', async () => {
    // Purchase Extension is the other destination the bell honours. With the
    // flag on there are two links in the feed, not one.
    // ⚠ THE CAP COMES OFF HERE. This is about which rows TRAVEL, and the
    // expiry rung is older than the five the panel previews.
    seed({
      'course-expiry-notifications': { enabled: true },
      'notification-bell-cap': { enabled: false },
    })
    renderMenu()
    await userEvent.click(bell())
    const links = within(panel())
      .getAllByRole('link')
      .filter((el) => !/View all/.test(el.textContent ?? ''))
    expect(links).toHaveLength(2)
    expect(within(panel()).getByText(/Purchase Extension/)).toBeInTheDocument()
  })

  it('the receipt row does NOT travel, even though My Purchases is a real page', async () => {
    /* \u26a0 THE RULE IS TWO DOORS, NOT "a destination that exists" (2026-12-03,
       Jillienne: only View Certificate and Purchase Extension travel, the
       rest stay dead links for now). The purchase rows carry a working
       `href` \u2014 `PurchaseNotifications.test.ts` pins it, and the full
       Notifications page uses it \u2014 and the BELL drops it. This is the
       first row built since the rule where the destination is genuinely
       there, which is why it is pinned here rather than assumed. */
    // ⚠ Cap off, as above — the receipts are weeks old and sit below the cut.
    seed({
      'purchase-notifications': { enabled: true },
      'notification-bell-cap': { enabled: false },
    })
    renderMenu()
    await userEvent.click(bell())
    // Both rows: the order and the refund.
    expect(within(panel()).getAllByText(/View receipt/)).toHaveLength(2)
    const links = within(panel())
      .getAllByRole('link')
      .filter((el) => !/View all/.test(el.textContent ?? ''))
    expect(links).toHaveLength(1)
    expect(links[0]).toHaveAccessibleName(/Certificate ready/)
  })

  it('an inert row KEEPS its action label — drawn, not wired', async () => {
    // "Open Study Plan" still reads as the named door. Taking the label away
    // too would hide the proposal rather than park it.
    seed()
    renderMenu()
    await userEvent.click(bell())
    expect(within(panel()).getByText(/Open My Courses/)).toBeInTheDocument()
    expect(
      within(panel()).getByRole('button', { name: /More time on Florida Life and Health/ }),
    ).toBeInTheDocument()
  })

  it('Mark all read clears the badge and then takes itself away', async () => {
    seed()
    renderMenu()
    await userEvent.click(bell())
    await userEvent.click(within(panel()).getByRole('button', { name: /Mark all read/ }))
    expect(bell()).toHaveAccessibleName('Notifications')
    expect(within(panel()).queryByRole('button', { name: /Mark all read/ })).toBeNull()
  })

  it('keeps View all on an EMPTY list — a route that comes and goes cannot be learned', async () => {
    seed({ 'notification-state': { enabled: true, variant: 'empty' } })
    renderMenu()
    await userEvent.click(bell())
    expect(within(panel()).getByText(/all caught up/i)).toBeInTheDocument()
    expect(within(panel()).getByRole('link', { name: /View all/ })).toHaveAttribute(
      'href',
      '/dashboard-rebrand?section=notifications',
    )
  })

  it('View all carries no count while nothing is hidden', async () => {
    /* The rule was no count at all until 2026-12-04, on the reasoning that
       the trigger two inches up already has one. It is conditional now: the
       badge counts what is UNREAD and the footer counts what EXISTS, and the
       second is only worth saying once rows are being held back. With the cap
       off, nothing is. */
    seed({ 'notification-bell-cap': { enabled: false } })
    renderMenu()
    await userEvent.click(bell())
    expect(within(panel()).getByRole('link', { name: /View all/ }).textContent).not.toMatch(/\d/)
  })
})

/**
 * FIVE ROWS, AND THE REST ON THE PAGE (2026-12-04) — `notification-bell-cap`.
 *
 * The panel held ten rows averaging 116px in a 420px scroller: four visible,
 * a third of the list reachable without dragging. Five is where the design
 * systems that publish a figure land — Fiori previews the five most recent,
 * Oracle sends a reader to the full view past five — and Nielsen Norman
 * publishes none at all.
 */
describe('the five-row cap', () => {
  it('draws five however many the feed holds, and says how many there are', async () => {
    seed()
    renderMenu()
    await userEvent.click(bell())
    expect(rowCount()).toBe(5)
    // The feed is genuinely longer than the panel — otherwise the cap is
    // being tested against a list it would never have trimmed.
    const total = Number(
      within(panel())
        .getByRole('link', { name: /View all/ })
        .textContent?.match(/\((\d+)\)/)?.[1],
    )
    expect(total).toBeGreaterThan(5)
  })

  it('the row it keeps is the NEWEST, and the one it drops is the oldest', async () => {
    seed()
    renderMenu()
    await userEvent.click(bell())
    const list = inTheBell()
    expect(within(panel()).getByText(list[0].title)).toBeInTheDocument()
    expect(within(panel()).queryByText(list[list.length - 1].title)).toBeNull()
  })

  it('a preview, not a shorter feed — the page still has every row', async () => {
    // The cap lives in this component alone. `notificationsFor` is what the
    // full Notifications page reads, and it is untouched by the flag.
    seed()
    renderMenu()
    await userEvent.click(bell())
    expect(inTheBell().length).toBeGreaterThan(rowCount())
  })

  it('off is main\u2019s panel again — every row, and no count on View all', async () => {
    seed({ 'notification-bell-cap': { enabled: false } })
    renderMenu()
    await userEvent.click(bell())
    expect(rowCount()).toBeGreaterThan(5)
    for (const n of inTheBell()) {
      expect(within(panel()).getByText(n.title)).toBeInTheDocument()
    }
    expect(within(panel()).getByRole('link', { name: /View all/ }).textContent).not.toMatch(/\d/)
  })

  it('an empty feed keeps View all, and still carries no count', async () => {
    // Nothing is held back from nothing. The route stays, as it always has.
    seed({ 'notification-state': { enabled: true, variant: 'empty' } })
    renderMenu()
    await userEvent.click(bell())
    expect(rowCount()).toBe(0)
    expect(within(panel()).getByRole('link', { name: /View all/ }).textContent).not.toMatch(/\d/)
  })
})
