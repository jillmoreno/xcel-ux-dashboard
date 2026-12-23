import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import { FEATURE_FLAGS, FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { NotificationsProvider } from '@/context/NotificationsContext'
import { AtlasHeader } from '@/components/layout/AtlasHeader'
import { AtlasHeaderConnected } from '@/components/layout/AtlasHeaderConnected'
import { PROFILE_NAV_ROWS } from '@/components/account/profileNavRows'

/**
 * THE HEADER'S NAV PILLS WITHOUT THEIR OUTLINE (2026-12-01, Jillienne: "remove
 * the outline for these buttons in the header") — `navOutline={false}` on
 * `AtlasHeader`, which `AtlasHeaderConnected` sets from
 * `atlas-header-nav-borderless`, on by default; off draws the outlined pills
 * of 2026-11-19.
 */
afterEach(cleanup)

const user = { name: 'Jordan Navarro', email: 'jordan.navarro@gmail.com' }
const courses = [{ id: 'a', title: 'Course A' }]

function renderConnected(query = '') {
  window.history.replaceState({}, '', `/dashboard-rebrand?demo=1${query}`)
  return render(
    <MemoryRouter initialEntries={[`/dashboard-rebrand?demo=1${query}`]}>
      <AccountProvider>
        <FeatureFlagProvider>
          <NotificationsProvider>
            <AtlasHeaderConnected />
          </NotificationsProvider>
        </FeatureFlagProvider>
      </AccountProvider>
    </MemoryRouter>,
  )
}

describe('the header nav without an outline', () => {
  it('draws the borderless class only when asked, on the outlined pills', () => {
    render(<AtlasHeader user={user} courses={courses} outlinedNav navOutline={false} />)
    expect(screen.getByRole('link', { name: 'Home' }).className).toContain('cre-atlas-hdr-pill--borderless')
    cleanup()
    render(<AtlasHeader user={user} courses={courses} outlinedNav />)
    expect(screen.getByRole('link', { name: 'Home' }).className).toContain('cre-atlas-hdr-pill--nav')
    expect(screen.getByRole('link', { name: 'Home' }).className).not.toContain('borderless')
  })

  it('is on by default in the shell’s header: Home and My Courses borderless, their icons kept', () => {
    expect(FEATURE_FLAGS.find((f) => f.key === 'atlas-header-nav-borderless')!.defaultEnabled).toBe(true)
    renderConnected()
    for (const name of ['Home', 'My Courses']) {
      const pill = screen.getByRole('link', { name })
      expect(pill.className).toContain('cre-atlas-hdr-pill--borderless')
      expect(pill.querySelector('svg')).toBeTruthy()
    }
  })

  it('off, the shell’s header draws the outlined pills', () => {
    renderConnected('&ff=atlas-header-nav-borderless:off')
    const pill = screen.getByRole('link', { name: 'Home' })
    expect(pill.className).toContain('cre-atlas-hdr-pill--nav')
    expect(pill.className).not.toContain('borderless')
  })
})

/* 2026-12-23, Afsana: the account menu's picture is the initials, as on the Profile card. */
describe('the account menu’s picture', () => {
  const openMenu = () =>
    fireEvent.click(screen.getByRole('button', { name: /^Account menu for/ }), { detail: 1 })

  it('is the learner’s initials', () => {
    renderConnected()
    openMenu()
    expect(screen.getByText('JN')).toBeTruthy()
  })

  it('off, is the photo', () => {
    renderConnected('&ff=account-keycloak-change-password:off')
    openMenu()
    expect(screen.queryByText('JN')).toBeNull()
  })
})

/* 2026-12-23, Afsana: "match the icon on the left menu". */
describe('Certificates & Transcript and My Purchases take the left menu’s icons', () => {
  const pathIn = (el: Element) => el.querySelector('path')!.getAttribute('d')
  const leftMenu = (id: string) => {
    const { container, unmount } = render(<>{PROFILE_NAV_ROWS.find((r) => r.id === id)!.icon}</>)
    const d = pathIn(container)
    unmount()
    return d
  }
  const menuRow = (name: string) => pathIn(screen.getByRole('menuitem', { name }))
  // Compared in JS: jsdom's selector engine finds nothing for a quoted `&`.
  const phoneRow = (label: string) =>
    pathIn(
      [...document.querySelectorAll('.cre-quick-link-label')]
        .find((l) => l.getAttribute('data-label')?.startsWith(label))!
        .closest('[role="menuitem"], a, button')!,
    )

  it('in the account menu, under the left menu’s name — flag off, its own', () => {
    const [certs, purchases] = [leftMenu('transcripts'), leftMenu('purchases')]
    for (const [query, same] of [['', true], ['&ff=account-keycloak-change-password:off', false]] as const) {
      cleanup()
      renderConnected(query)
      fireEvent.click(screen.getByRole('button', { name: /^Account menu for/ }), { detail: 1 })
      expect(menuRow(same ? 'Certificates & Transcript' : 'Certificates & Transcripts') === certs).toBe(same)
      expect(menuRow('My Purchases') === purchases).toBe(same)
    }
  })

  it('in the phone menu', () => {
    const [certs, purchases] = [leftMenu('transcripts'), leftMenu('purchases')]
    renderConnected('&version=jill-atlas-main')
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }))
    expect(phoneRow('Certificates & Transcript')).toBe(certs)
    expect(phoneRow('My Purchases')).toBe(purchases)
  })
})

describe('the phone menu lists the desktop’s items (2026-12-01)', () => {
  const labels = () => [...document.querySelectorAll('.cre-quick-link-label')].map((l) => l.getAttribute('data-label'))

  it('is on by default: Home, My Courses, then the profile menu’s four pages and Logout, in the desktop’s order', () => {
    expect(FEATURE_FLAGS.find((f) => f.key === 'atlas-phone-menu-desktop-items')!.defaultEnabled).toBe(true)
    renderConnected('&version=jill-atlas-main')
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }))
    expect(labels().map((l) => l?.replace(/ \(\d+\)$/, ''))).toEqual([
      'Home',
      'My Courses',
      'Profile',
      'Notifications',
      'Certificates & Transcript',
      'My Purchases',
      'Logout',
    ])
  })

  it('off, draws the earlier menu — My Certificates and the three information pages', () => {
    renderConnected('&version=jill-atlas-main&ff=atlas-phone-menu-desktop-items:off')
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }))
    expect(labels().map((l) => l?.replace(/ \(\d+\)$/, ''))).toEqual([
      'Home',
      'My Courses',
      'My Certificates',
      'Exam Information',
      'Applying for a License',
      'State Requirements',
    ])
  })
})
