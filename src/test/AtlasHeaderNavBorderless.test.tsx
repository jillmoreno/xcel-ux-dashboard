import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import { FEATURE_FLAGS, FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { NotificationsProvider } from '@/context/NotificationsContext'
import { AtlasHeader } from '@/components/layout/AtlasHeader'
import { AtlasHeaderConnected } from '@/components/layout/AtlasHeaderConnected'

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
