import { cleanup, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import { FEATURE_FLAGS, FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { LearningPathsPanelProvider } from '@/components/learning/LearningPathsPanelContext'
import { JumpBackInPanelProvider } from '@/components/dashboard/JumpBackInPanelContext'
import { NotificationsProvider } from '@/context/NotificationsContext'
import { PlatformShell } from '@/components/layout/PlatformShell'
import { Bell, BookLight, HouseLight, User } from '@/icons'

/**
 * THE PROFILE PAGES' NAV TITLED BY THE PAGE (2026-11-30, Jillienne: the pages
 * the profile dropdown reaches "should not be in the left nav with the divider
 * line … it inherits the title of the item selected"). `AtlasProfileNavV2`
 * behind `atlas-account-nav-page-title`, on by default; off draws the
 * 2026-11-19 nav with "My Account" and the title in the body.
 */
afterEach(cleanup)

function renderSection(query: string) {
  window.history.replaceState({}, '', `/dashboard-rebrand?demo=1&${query}`)
  return render(
    <MemoryRouter initialEntries={[`/dashboard-rebrand?demo=1&${query}`]}>
      <AccountProvider>
        <FeatureFlagProvider>
          <LearningPathsPanelProvider>
            <JumpBackInPanelProvider>
              {/* Notifications reads its provider; the other three pages do not mind it. */}
              <NotificationsProvider>
                <PlatformShell />
              </NotificationsProvider>
            </JumpBackInPanelProvider>
          </LearningPathsPanelProvider>
        </FeatureFlagProvider>
      </AccountProvider>
    </MemoryRouter>,
  )
}

const nav = () => document.querySelector<HTMLElement>('.cre-profile-nav')!

describe('the flag', () => {
  it('is in the catalog, on by default, under Navigation', () => {
    const flag = FEATURE_FLAGS.find((f) => f.key === 'atlas-account-nav-page-title')!
    expect(flag.defaultEnabled).toBe(true)
    expect(flag.group).toBe('Navigation')
  })
})

describe('the nav titled by the page', () => {
  it('heads the list with the current page’s name, as the page’s one title', () => {
    renderSection('section=transcripts')
    const title = screen.getByTestId('account-nav-title')
    expect(title.tagName).toBe('H1')
    expect(title.textContent).toBe('Certificates & Transcript')
    expect(nav().contains(title)).toBe(true)
    expect(title.style.minHeight).toBe('68px') // two lines of 34, so the list does not move between pages (2026-12-01)
    expect(screen.getAllByRole('heading', { level: 1, name: 'Certificates & Transcript' }).length).toBe(1)
    expect(screen.queryByText('My Account')).toBeNull()
    // The section pages' path crumb over the title (2026-12-01): Home, then the page you are on.
    const crumb = within(nav()).getByRole('navigation', { name: 'Breadcrumb' })
    expect(crumb.textContent?.replace(/\s+/g, '')).toBe('Home/Certificates&Transcript')
    expect(within(crumb).getByRole('button', { name: 'Home' })).toBeTruthy()
  })

  it('names each page as the dropdown does', () => {
    for (const [section, label] of [
      ['profile', 'Profile'],
      ['notifications', 'Notifications'],
      ['purchases', 'My Purchases'],
    ] as const) {
      cleanup()
      renderSection(`section=${section}`)
      expect(screen.getByTestId('account-nav-title').textContent).toBe(label)
    }
  })

  /* 2026-12-23, Afsana: the bell for Notifications, "profile should also be the person icon not the home". */
  it('draws the person for Profile and the bell for Notifications — flag off, the house and the book', () => {
    const glyph = (icon: React.ReactNode) => {
      const { container, unmount } = render(<>{icon}</>)
      const d = container.querySelector('path')!.getAttribute('d')
      unmount()
      return d
    }
    const rowGlyph = (name: string) =>
      within(nav()).getByRole('button', { name }).querySelector('path')!.getAttribute('d')
    const [person, bell, house, book] = [<User />, <Bell />, <HouseLight />, <BookLight />].map(glyph)
    expect(new Set([person, bell, house, book]).size).toBe(4)

    renderSection('section=purchases')
    expect(rowGlyph('Profile')).toBe(person)
    expect(rowGlyph('Notifications')).toBe(bell)
    cleanup()
    renderSection('section=purchases&ff=account-keycloak-change-password:off')
    expect(rowGlyph('Profile')).toBe(house)
    expect(rowGlyph('Notifications')).toBe(book)
  })

  it('keeps the four rows, the current one marked', () => {
    renderSection('section=transcripts')
    const list = within(nav()).getByRole('navigation', { name: 'My Account' })
    expect(within(list).getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Profile',
      'Notifications',
      'Certificates & Transcript',
      'My Purchases',
    ])
    expect(within(list).getByRole('button', { name: 'Certificates & Transcript' }).getAttribute('aria-current')).toBe('page')
  })

  it('draws no rule and no fill of its own', () => {
    renderSection('section=transcripts')
    expect(nav().style.borderRight).toBe('')
    expect(nav().style.background).toBe('')
  })

  it('on a phone, puts the crumb and the title across the top and drops the list (the three-bar menu carries it)', () => {
    renderSection('section=transcripts&ff=home-breakpoint:mobile')
    const title = screen.getByTestId('account-nav-title')
    expect(title.textContent).toBe('Certificates & Transcript')
    expect(screen.queryByRole('navigation', { name: 'My Account' })).toBeNull()
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeTruthy()
    const aside = title.closest('aside')!
    expect(aside.getAttribute('data-phone')).toBe('true')
    expect(aside.style.width).toBe('100%')
    // The body — the card list — sits under it, not beside it.
    expect(aside.parentElement!.style.flexDirection).toBe('column')
    expect(screen.getByTestId('transcripts-phone-list')).toBeTruthy()
  })

  it('off, draws the 2026-11-19 nav — "My Account", the rule, and the title in the body', () => {
    renderSection('section=transcripts&ff=atlas-account-nav-page-title:off')
    expect(screen.getByText('My Account')).toBeTruthy()
    expect(nav().style.borderRight).toContain('1px solid')
    expect(screen.queryByTestId('account-nav-title')).toBeNull()
    const h1 = screen.getByRole('heading', { level: 1, name: 'Certificates & Transcript' })
    expect(nav().contains(h1)).toBe(false)
  })
})
