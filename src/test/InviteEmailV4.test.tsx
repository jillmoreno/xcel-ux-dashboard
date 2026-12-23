import { expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { AccountProvider } from '@/context/AccountContext'
import { FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { InviteEmailRoute } from '@/pages/InviteFlowRoutes'

/* INVITE FLOW V4's EMAIL — the agency invitation, Version A (2026-12-23). */

function Landed() {
  const { pathname, search } = useLocation()
  return <p>{`Landed ${pathname}${decodeURIComponent(search)}`}</p>
}

it('is the agency invitation, and View invitation opens the flow’s next page', async () => {
  const at = '/end-to-end-demo/email?ff=invite-flow-version:v3,invite-v4-modals:on'
  window.history.replaceState({}, '', at)
  render(
    <MemoryRouter initialEntries={[at]}>
      <AccountProvider>
        <FeatureFlagProvider>
          <Routes>
            <Route path="/end-to-end-demo/email" element={<InviteEmailRoute />} />
            <Route path="/end-to-end-demo" element={<Landed />} />
          </Routes>
        </FeatureFlagProvider>
      </AccountProvider>
    </MemoryRouter>,
  )
  expect(
    screen.getByRole('heading', { level: 1, name: 'Sunrise Bank has invited you to begin your licensing journey' }),
  ).toBeInTheDocument()
  const letter = screen.getByRole('article')
  for (const words of [
    'You’re invited to begin your licensing journey!',
    'Hi there,',
    'Sunrise Bank has invited you to begin your licensing journey with XCEL. Open your invitation to choose your course and get started.',
    'Button not working? Copy and paste this link into your browser:',
    'XCEL Solutions | 218 Liberty St., Warren, PA 16365',
    'support@xcelsolutions.com',
  ])
    expect(letter).toHaveTextContent(words)
  /* What V3's letter said and this one does not: a discount, and an office. */
  expect(letter).not.toHaveTextContent(/discount|Tampa Office|Official partner/)
  /* The template's own logos — red circles, not the site footer's glyphs. */
  expect(within(letter).getByRole('img', { name: 'LinkedIn' })).toHaveAttribute('src', '/brand/email-linkedin.png')
  expect(within(letter).getByRole('img', { name: 'Facebook' })).toHaveAttribute('src', '/brand/email-facebook.png')
  await userEvent.click(within(letter).getByRole('button', { name: 'View invitation' }))
  expect(screen.getByText(/^Landed \/end-to-end-demo\?.*invite-v4-modals:on/)).toBeInTheDocument()
})
