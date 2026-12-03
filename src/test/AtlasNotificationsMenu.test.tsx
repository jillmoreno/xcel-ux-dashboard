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
  notificationsFor('xcel', state).filter((n) => n.category !== 'messages')

const bell = () => screen.getByRole('button', { name: /^Notifications/ })
const panel = () => screen.getByRole('dialog', { name: 'Notifications' })

beforeEach(() => window.localStorage.clear())

describe('the trigger', () => {
  it('carries the unread count in its NAME, not only in the badge', () => {
    // A coloured pip is colour-and-position alone, which announces nothing.
    seed()
    renderMenu()
    expect(bell()).toHaveAccessibleName(`Notifications, ${unreadCount(inTheBell())} unread`)
    // And it is genuinely fewer than the fixture holds — the filter is doing
    // something, so this test cannot pass by accident if it ever stops.
    expect(unreadCount(inTheBell())).toBeLessThan(
      unreadCount(notificationsFor('xcel', 'unread')),
    )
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
  it('renders every visible notification, through the SAME row the full page uses', async () => {
    seed()
    renderMenu()
    await userEvent.click(bell())
    const rows = within(panel()).getAllByText(/./, { selector: '.cre-notification-row *' })
    expect(rows.length).toBeGreaterThan(0)
    for (const n of inTheBell()) {
      expect(within(panel()).getByText(n.title)).toBeInTheDocument()
    }
  })

  it('leaves MESSAGES out of the panel — there is no inbox behind it', async () => {
    // 2026-12-03, Jillienne. With every row but two inert, an instructor
    // reply in the bell would be a message delivered by losing it. The full
    // Notifications page still carries the category.
    seed()
    renderMenu()
    await userEvent.click(bell())
    const messages = notificationsFor('xcel', 'unread').filter((n) => n.category === 'messages')
    expect(messages.length).toBeGreaterThan(0)
    for (const n of messages) {
      expect(within(panel()).queryByText(n.title)).toBeNull()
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
      within(panel()).getByRole('button', { name: /3 study tasks are overdue/ }),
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
    seed({ 'course-expiry-notifications': { enabled: true } })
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
    seed({ 'purchase-notifications': { enabled: true } })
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
    expect(within(panel()).getByText(/Open Study Plan/)).toBeInTheDocument()
    expect(
      within(panel()).getByRole('button', { name: /3 study tasks are overdue/ }),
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

  it('View all carries no count — the trigger two inches up already has one', async () => {
    seed()
    renderMenu()
    await userEvent.click(bell())
    expect(within(panel()).getByRole('link', { name: /View all/ }).textContent).not.toMatch(/\d/)
  })
})
