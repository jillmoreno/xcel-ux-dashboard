import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import { FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { LearningPathsPanelProvider } from '@/components/learning/LearningPathsPanelContext'
import { JumpBackInPanelProvider } from '@/components/dashboard/JumpBackInPanelContext'
import { PlatformShell } from '@/components/layout/PlatformShell'

/** My Courses' band to the previous site's login, behind `atlas-previous-site-login-banner` (2026-12-29, Eric). */
afterEach(cleanup)
beforeEach(() => localStorage.clear())

function renderSection(section: string, ff = '') {
  // On `window.location` too: the flag pins are read from there, not from the router.
  const query = `?demo=1&version=eric-atlas-e2e&section=${section}${ff ? `&ff=${ff}` : ''}`
  window.history.replaceState({}, '', `/dashboard-rebrand${query}`)
  return render(
    <MemoryRouter initialEntries={[`/dashboard-rebrand${query}`]}>
      <AccountProvider>
        <FeatureFlagProvider>
          <LearningPathsPanelProvider>
            <JumpBackInPanelProvider>
              <PlatformShell />
            </JumpBackInPanelProvider>
          </LearningPathsPanelProvider>
        </FeatureFlagProvider>
      </AccountProvider>
    </MemoryRouter>,
  )
}
const BAND = 'atlas-my-courses-extension-band'

describe('the previous site login banner', () => {
  it('is on My Courses by default, its button opening the account question in a new tab', () => {
    renderSection('courses')
    expect(screen.getByTestId(BAND).textContent).toContain('Don’t see all your programs here?')
    const link = screen.getByRole('link', { name: 'Login Here' })
    expect(link.getAttribute('href')).toBe('/account-question')
    expect(link.getAttribute('target')).toBe('_blank')
  })

  it('goes when the flag is off, and leaves the page its title', () => {
    renderSection('courses', 'atlas-previous-site-login-banner:off')
    expect(screen.queryByTestId(BAND)).toBeNull()
    expect(screen.getByRole('heading', { name: 'My Courses' })).toBeTruthy()
  })

  it('is on no other page', () => {
    renderSection('certificates')
    expect(screen.queryByTestId(BAND)).toBeNull()
  })
})
