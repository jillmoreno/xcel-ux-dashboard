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
    JSON.stringify({ 'notification-state': { enabled: true, variant: 'unread' }, ...flags }),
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

const bell = () => screen.getByRole('button', { name: /^Notifications/ })
const panel = () => screen.getByRole('dialog', { name: 'Notifications' })

beforeEach(() => window.localStorage.clear())

describe('the trigger', () => {
  it('carries the unread count in its NAME, not only in the badge', () => {
    // A coloured pip is colour-and-position alone, which announces nothing.
    seed()
    renderMenu()
    expect(bell()).toHaveAccessibleName(
      `Notifications, ${unreadCount(notificationsFor('xcel', 'unread'))} unread`,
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
    for (const n of notificationsFor('xcel', 'unread')) {
      expect(within(panel()).getByText(n.title)).toBeInTheDocument()
    }
  })

  it('MARKING READ DOES NOT CLOSE IT — only a row that goes somewhere does', async () => {
    // The instructor message has no href, so clicking it marks read in place.
    // This is the whole reason the panel takes a close render-prop instead of
    // closing on any click, the way the menu mode does.
    seed()
    renderMenu()
    await userEvent.click(bell())
    const before = unreadCount(notificationsFor('xcel', 'unread'))
    await userEvent.click(within(panel()).getByRole('button', { name: /^Message:/ }))
    expect(bell()).toHaveAttribute('aria-expanded', 'true')
    expect(bell()).toHaveAccessibleName(`Notifications, ${before - 1} unread`)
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
