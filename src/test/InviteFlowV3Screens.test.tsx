import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { AccountProvider } from '@/context/AccountContext'
import { FeatureFlagProvider, useFeatureFlags } from '@/context/FeatureFlagContext'
import {
  InvitedCheckoutRoute,
  InviteEmailRoute,
  InvitedConfirmationRoute,
  InvitedProductDetailRoute,
  QrInviteRoute,
} from '@/pages/InviteFlowRoutes'
import { XcelCartPage } from '@/pages/XcelCartPage'
import { XcelPackagesPage } from '@/pages/XcelPackagesPage'
import { InviteFlowEntrySync } from '@/pages/EndToEndPageSync'
import { LOADING_HANDOFF_MS } from '@/components/e2e/XcelLoadingPage'
import { E2E_LEARNER_EMAIL } from '@/pages/endToEndDemo'
import { SETTING_UP_MS } from '@/pages/InvitedConfirmationPageV3'
import { ResetPasswordPageV3 } from '@/pages/ResetPasswordPageV3'
import {
  INVITE_FLOWS_V3,
  emailCheckV3,
  entryPathV3,
  inviteEndingV3,
  inviteV3Surface,
  SIGNING_OUT_MS,
  ocdCartFlowV3,
  qrFlowV3,
  signedInFlowV3,
  verifiesEmailFirst,
} from '@/data/inviteFlowsV3'

/**
 * INVITE FLOW V3, THE B2B OPENING SCREENS — 2026-10-30, from Afsana's
 * `xcel-b2b2c-email-flow.html`: the QR code, step 2 ("Select your state and
 * line of authority"), then the product page with "Showing the course for";
 * the email check over the checkout (`VerifyEmailModalV3`), with the Has Atlas
 * log-in and "Signing you in"; the B2C cart's Partner Code question; and the
 * endings (`InvitedConfirmationPageV3`).
 */

function renderAt(path: string, flags: string) {
  /* These are V3's own modals: `invite-v4-modals` (on on this branch) would
     swap in the accessibility pass's copies, which `InviteModalsV4.test.tsx`
     covers. Pinned off unless a test names it. */
  /* Before any `&…` a test tacks on (`&partner=no`), so it joins `ff`. */
  const [ffPart, ...rest] = flags.split('&')
  const ff = flags.includes('invite-v4-modals') ? flags : [`${ffPart},invite-v4-modals:off`, ...rest].join('&')
  /* `?ff=` is read from `window.location.search`, not the router — set both. */
  window.history.replaceState({}, '', `${path}?ff=${ff}`)
  return render(
    <MemoryRouter initialEntries={[`${path}?ff=${ff}`]}>
      <AccountProvider>
        <FeatureFlagProvider>
          <Routes>
            <Route path="/end-to-end-demo/email" element={<InviteEmailRoute />} />
            <Route path="/end-to-end-demo/qr" element={<QrInviteRoute />} />
            <Route path="/end-to-end-demo" element={<InvitedProductDetailRoute />} />
            <Route path="/end-to-end-demo/checkout" element={<InvitedCheckoutRoute />} />
            <Route path="/end-to-end-demo/confirmation" element={<InvitedConfirmationRoute />} />
          </Routes>
          <Where />
        </FeatureFlagProvider>
      </AccountProvider>
    </MemoryRouter>,
  )
}

function Where() {
  const { pathname, search } = useLocation()
  return <output data-testid="where">{pathname + search}</output>
}

/* B2B's QR Code flow, no Atlas account. Direct Email is B2B's default since
   2026-11-03, so the QR screens name QR Code; a test that wants the Atlas
   walk adds `invite-v3-email-account:atlas` after it. */
const V3_B2B = 'invite-flow-version:v3,invite-v3-model:b2b,invite-v3-flow-b2b:qr,invite-v3-email-account:no-atlas'

describe('Invite Flow V3 — B2B opening screens', () => {
  it('draws the QR code alone on V3, and the phone card on V2', () => {
    const v3 = renderAt('/end-to-end-demo/qr', V3_B2B)
    expect(screen.getByRole('button', { name: /QR code for/ })).toBeInTheDocument()
    expect(screen.queryByText('Scan to start your licensing course')).not.toBeInTheDocument()
    v3.unmount()

    renderAt('/end-to-end-demo/qr', 'invite-flow-version:v2,invite-flow-journey:qr-social')
    expect(screen.getByText('Scan to start your licensing course')).toBeInTheDocument()
  })

  it('scanning opens step 2 on its own screen, not a modal', async () => {
    renderAt('/end-to-end-demo/qr', V3_B2B)
    await userEvent.click(screen.getByRole('button', { name: /Scan the code/ }))
    expect(screen.getByRole('heading', { name: 'Select your state and line of authority' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Get licensed with Sunrise Bank' })).toBeInTheDocument()
  })

  it('keeps Continue off until a real state and a line of authority are chosen', async () => {
    renderAt('/end-to-end-demo', V3_B2B)
    const go = screen.getByRole('button', { name: 'Continue' })
    expect(go).toBeDisabled()
    await userEvent.type(screen.getByRole('combobox', { name: /State/ }), 'Flor')
    await userEvent.click(screen.getByRole('radio', { name: 'Life and Health' }))
    expect(go).toBeDisabled()
    await userEvent.type(screen.getByRole('combobox', { name: /State/ }), 'ida')
    expect(go).toBeEnabled()
  })

  it('labels the fields State and Line of authority, and lists the states under the field', async () => {
    renderAt('/end-to-end-demo', V3_B2B)
    const field = screen.getByRole('combobox', { name: /State/ })
    expect(field).toHaveAttribute('placeholder', 'Select State')
    expect(screen.getByRole('radiogroup', { name: 'Line of authority' })).toBeInTheDocument()
    expect(screen.queryByText(/Choose your state|Pick your line of authority/)).not.toBeInTheDocument()
    await userEvent.click(field)
    expect(within(screen.getByRole('listbox')).getAllByRole('option')).toHaveLength(50)
    await userEvent.type(field, 'ari')
    const list = screen.getByRole('listbox')
    expect(within(list).getAllByRole('option').map((o) => o.textContent)).toEqual(['Arizona'])
    await userEvent.click(within(list).getByRole('option', { name: 'Arizona' }))
    expect(field).toHaveValue('Arizona')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('Continue shows the chosen course, and Change can update it — V3’s own product page', async () => {
    /* The course band and Change are V3's own page's; Eric's page stands in
       for it while `invite-v3-eric-pdp` is on (2026-11-17). */
    renderAt('/end-to-end-demo', `${V3_B2B},invite-v3-eric-pdp:off`)
    await userEvent.type(screen.getByRole('combobox', { name: /State/ }), 'florida')
    await userEvent.click(screen.getByRole('radio', { name: 'Life and Health' }))
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))

    expect(screen.getByTestId('where').textContent).toContain('lstate=Florida')
    expect(screen.getByText('Showing the course for')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Change' }))
    const dialog = screen.getByRole('dialog', { name: 'Change your course' })
    expect(dialog).toBeInTheDocument()
    await userEvent.click(screen.getByRole('radio', { name: 'Life' }))
    await userEvent.click(screen.getByRole('button', { name: 'Update course' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByTestId('where').textContent).toMatch(/loa=Life(&|$)/)
  })
})

const CHECKOUT = '/end-to-end-demo/checkout'

describe('Invite Flow V3 — Eric’s product page (2026-11-17)', () => {
  /* His page is pinned ON here (2026-12-03): the flag is off on main since the ship's flag review (Jillienne left it off), and
     this describe is the spec of the page itself. */
  const DIRECT = 'invite-flow-version:v3,invite-v3-model:b2b,invite-v3-flow-b2b:direct-email'
  /* His page measures wrapped lines with `Range.getClientRects`, which jsdom
     does not implement — no lines is "fits on one", which is all these need. */
  const original = Range.prototype.getClientRects
  beforeAll(() => {
    Range.prototype.getClientRects = () => [] as unknown as DOMRectList
  })
  afterAll(() => {
    Range.prototype.getClientRects = original
  })

  it('asks the QR code’s course first, then opens Eric’s page on it', async () => {
    renderAt('/end-to-end-demo', `${V3_B2B},invite-v3-eric-pdp:on`)
    await userEvent.type(screen.getByRole('combobox', { name: /State/ }), 'texas')
    await userEvent.click(screen.getByRole('radio', { name: 'Life and Health' }))
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getAllByRole('button', { name: /^Purchase / }).length).toBeGreaterThan(0)
    expect(screen.queryByText('Showing the course for')).not.toBeInTheDocument()
    expect(screen.getAllByText(/Texas/).length).toBeGreaterThan(0)
  })

  for (const [products, pkg] of [
    ['multi-2', 'standard'],
    ['multi', 'premier'],
    ['single', 'premier'],
    ['standard', 'standard'],
    ['california', 'premier'],
  ] as const) {
    it(`Purchase on Products ${products} goes on into V3’s checkout with ${pkg}`, async () => {
      renderAt('/end-to-end-demo', `${DIRECT},pdp-products:${products},invite-v3-eric-pdp:on`)
      const buttons = screen.getAllByRole('button', { name: new RegExp(`^Purchase ${pkg}`, 'i') })
      await userEvent.click(buttons[0])
      const where = screen.getByTestId('where').textContent!
      expect(where).toMatch(/^\/end-to-end-demo\/checkout\?/)
      expect(where).toContain(`pkg=${pkg}`)
      expect(where).toContain(`lstate=${products === 'california' ? 'California' : 'Florida'}`)
      expect(where).toContain('invite-v3-flow-b2b%3Adirect-email')
    })
  }

  it('opens on Standard — Products’ default in V3', () => {
    renderAt('/end-to-end-demo', `${DIRECT},invite-v3-eric-pdp:on`)
    expect(screen.getAllByRole('button', { name: /^Purchase standard/i }).length).toBeGreaterThan(0)
    expect(screen.queryByRole('button', { name: /^Purchase premier/i })).not.toBeInTheDocument()
  })

  it('Direct Email: Purchase Standard opens the checkout’s email step', async () => {
    renderAt('/end-to-end-demo', `${DIRECT},pdp-products:standard,invite-v3-eric-pdp:on`)
    await userEvent.click(screen.getAllByRole('button', { name: /^Purchase standard/i })[0])
    expect(screen.getByRole('dialog', { name: /email/i })).toBeInTheDocument()
  })

  it('Change state/line of authority opens the QR step’s card, on the current course', async () => {
    renderAt('/end-to-end-demo', `${DIRECT},invite-v3-eric-pdp:on`)
    await userEvent.click(screen.getByRole('button', { name: /Change state\/line of authority/ }))
    const dialog = screen.getByRole('dialog', { name: 'Select your state and line of authority' })
    expect(screen.queryByRole('dialog', { name: 'What are you licensing for?' })).not.toBeInTheDocument()
    const field = within(dialog).getByRole('combobox', { name: /State/ })
    expect(field).toHaveValue('Florida')
    expect(within(dialog).getByRole('radio', { name: 'Life and Health' })).toHaveAttribute('aria-checked', 'true')
    await userEvent.clear(field)
    await userEvent.type(field, 'Texas')
    await userEvent.click(within(dialog).getByRole('radio', { name: 'Life' }))
    await userEvent.click(within(dialog).getByRole('button', { name: 'Continue' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getAllByText(/Texas Life Pre-licensing/).length).toBeGreaterThan(0)
  })

  it('Change state/line of authority closes on the ✕ without changing the course', async () => {
    renderAt('/end-to-end-demo', `${DIRECT},invite-v3-eric-pdp:on`)
    await userEvent.click(screen.getByRole('button', { name: /Change state\/line of authority/ }))
    const dialog = screen.getByRole('dialog', { name: 'Select your state and line of authority' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getAllByText(/Florida Life and Health Pre-licensing/).length).toBeGreaterThan(0)
  })
})

describe('Invite Flow V3 — the Direct Email invitation', () => {
  const DIRECT = 'invite-flow-version:v3,invite-v3-model:b2b,invite-v3-flow-b2b:direct-email'

  it('says who invited them and why to open it — no name, prices or eyebrow', () => {
    renderAt('/end-to-end-demo/email', DIRECT)
    expect(screen.getByRole('heading', { level: 1, name: 'You’re Invited to Get Licensed' })).toBeInTheDocument()
    const letter = screen.getByRole('article')
    expect(letter).toHaveTextContent('Hi there,')
    expect(letter).toHaveTextContent(
      'Sunrise Bank has invited you to begin your licensing journey. Open your invitation to access your discount!',
    )
    expect(letter).toHaveTextContent('Official partner of')
    expect(screen.getByText('CodyMcClintock@tampa.com')).toBeInTheDocument()
    expect(screen.queryByText('support@xcelsolutions.com')).not.toBeInTheDocument()
    expect(letter).not.toHaveTextContent(/Sent for|This is an example/)
    expect(letter).not.toHaveTextContent(/\$65|\$199|saves you|Opens the|Invitation/)

    /* The ending's red Start Course button, not V2's navy pill. */
    expect(within(letter).getByRole('button', { name: 'View invitation' })).toHaveClass('cre-e2e-cta')
  })

  it('after Purchase, asks for the email first when the supplied address has no Atlas, then sends the code', async () => {
    renderAt(CHECKOUT, `${DIRECT},invite-v3-email-account:no-atlas`)
    /* No code goes out until the learner says where (2026-11-13). */
    expect(screen.queryByRole('dialog', { name: 'Verify your email' })).not.toBeInTheDocument()
    const ask = screen.getByRole('dialog', { name: 'Enter your email to continue' })
    expect(ask).toHaveAccessibleDescription('Provide your email address. We will use it to find your existing account or create one.')
    /* Filled with the invitation's address. */
    expect(within(ask).getByLabelText(/^Email\s*\*?$/)).toHaveValue(E2E_LEARNER_EMAIL)
    await userEvent.click(within(ask).getByRole('button', { name: 'Continue' }))
    const dialog = screen.getByRole('dialog', { name: 'Verify your email' })
    expect(dialog).toHaveTextContent(E2E_LEARNER_EMAIL)
    /* Use a different email under Didn't receive the code?, here too since
       2026-11-23 — back to the email step, the address still in it. */
    const resend = within(dialog).getByText('Didn’t receive the code?')
    const change = within(dialog).getByRole('button', { name: 'Use a different email' })
    expect(resend.compareDocumentPosition(change) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    await userEvent.click(change)
    const back = screen.getByRole('dialog', { name: 'Enter your email to continue' })
    expect(within(back).getByLabelText(/^Email\s*\*?$/)).toHaveValue(E2E_LEARNER_EMAIL)
  })

  it('leaves the checkout’s email plain until the check is done, then locks it', async () => {
    renderAt(CHECKOUT, `${DIRECT},invite-v3-email-account:no-atlas`)
    /* Behind the check: no lock, no grey, no address. */
    expect(screen.queryByAltText('Locked')).not.toBeInTheDocument()
    expect(screen.queryAllByDisplayValue(E2E_LEARNER_EMAIL).filter((el) => el.closest('[role="dialog"]') === null)).toHaveLength(0)
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
    const dialog = screen.getByRole('dialog', { name: 'Verify your email' })
    await userEvent.type(within(dialog).getByLabelText('Digit 1 of 6'), '111111')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Confirm' }))
    await screen.findByRole('dialog', { name: 'Enter your name to continue' }, { timeout: 3000 })
    await userEvent.type(screen.getByLabelText(/First name/), 'Jordan')
    await userEvent.type(screen.getByLabelText(/Last name/), 'Navarro')
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
    /* Grey, no lock icon (2026-11-13). */
    expect(screen.queryByAltText('Locked')).not.toBeInTheDocument()
    expect(screen.getByDisplayValue(E2E_LEARNER_EMAIL)).toBeDisabled()
    expect(screen.getByText('This is the address you verified. Your account will be created with it.')).toBeInTheDocument()
  })

  it('says nothing under the locked email after a password log-in', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      renderAt(CHECKOUT, `${DIRECT},invite-v3-email-account:atlas`)
      await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
      await userEvent.type(screen.getByLabelText(/^Password/), 'anything')
      await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
      await act(() => vi.advanceTimersByTimeAsync(LOADING_HANDOFF_MS))
      expect(screen.getByDisplayValue(E2E_LEARNER_EMAIL)).toBeDisabled()
      expect(screen.queryByText(/This is the address you verified/)).not.toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('after Purchase, asks for the email first when the address has Atlas, then Log in', async () => {
    renderAt(CHECKOUT, `${DIRECT},invite-v3-email-account:atlas`)
    /* The email step first, filled with the invitation's address — as without
       Atlas (2026-11-18). */
    expect(screen.queryByRole('dialog', { name: 'Log in to continue' })).not.toBeInTheDocument()
    const ask = screen.getByRole('dialog', { name: 'Enter your email to continue' })
    expect(within(ask).getByLabelText(/^Email\s*\*?$/)).toHaveValue(E2E_LEARNER_EMAIL)
    await userEvent.click(within(ask).getByRole('button', { name: 'Continue' }))
    const dialog = screen.getByRole('dialog', { name: 'Log in to continue' })
    /* Log in keeps its design: the line, and the address pre-filled in the
       Email field — locked, the checkout's grey, no lock icon (2026-11-18). */
    expect(dialog).toHaveAccessibleDescription('Welcome back! Enter your password.')
    const field = within(dialog).getByLabelText(/^Email\s*\*?$/)
    expect(field).toHaveValue(E2E_LEARNER_EMAIL)
    expect(field).toBeDisabled()
    expect(field.style.background).toBe('var(--color-e2e-form-locked-v3)')
    expect(within(dialog).queryByAltText('Locked')).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Verify your email' })).not.toBeInTheDocument()
  })
})

describe('Invite Flow V3 — the email check', () => {
  it('gives every flow the same line on the email step, whatever the account', () => {
    const b2c = 'invite-flow-version:v3,invite-v3-model:b2c,invite-v3-flow-b2c:xcel-signed-out'
    for (const ff of [
      V3_B2B,
      `${V3_B2B},invite-v3-email-account:atlas`,
      `invite-flow-version:v3,invite-v3-model:b2b,invite-v3-flow-b2b:direct-email,invite-v3-email-account:no-atlas`,
      `${b2c},invite-v3-email-account:no-atlas,partner-code-ask:modal&partner=no`,
      `${b2c},invite-v3-email-account:atlas,partner-code-ask:modal&partner=no`,
    ]) {
      const { unmount } = renderAt(CHECKOUT, ff)
      expect(screen.getByRole('dialog', { name: 'Enter your email to continue' })).toHaveAccessibleDescription(
        'Provide your email address. We will use it to find your existing account or create one.',
      )
      unmount()
    }
  })

  it('asks for the email only, and keeps Continue off until it is an address', async () => {
    renderAt(CHECKOUT, V3_B2B)
    const dialog = screen.getByRole('dialog', { name: 'Enter your email to continue' })
    expect(dialog).toHaveAccessibleDescription('Provide your email address. We will use it to find your existing account or create one.')
    expect(screen.queryByLabelText(/First name/)).not.toBeInTheDocument()
    /* The checkout behind says nothing about an address nobody has given yet. */
    expect(screen.queryByDisplayValue(/@/)).not.toBeInTheDocument()
    expect(screen.queryByText(/This is the address you verified/)).not.toBeInTheDocument()
    const go = screen.getByRole('button', { name: 'Continue' })
    expect(go).toBeDisabled()
    /* An empty field says nothing; a half-typed one says why Continue is off. */
    expect(screen.queryByText('Please enter a valid email address')).not.toBeInTheDocument()
    const field = within(screen.getByRole('dialog')).getByLabelText(/^Email\s*\*?$/)
    await userEvent.type(field, 'sam@example')
    expect(go).toBeDisabled()
    expect(field).toHaveAccessibleDescription('Please enter a valid email address')
    expect(field).toHaveAttribute('aria-invalid', 'true')
    /* The line is enough — no red stroke under the field (2026-11-18). */
    expect(field.style.boxShadow).toBe('')
    await userEvent.type(field, '.com')
    expect(go).toBeEnabled()
    expect(screen.queryByText('Please enter a valid email address')).not.toBeInTheDocument()
  })

  it('carries an address changed on the email step into Direct Email’s locked log-in field, with no help-center line', async () => {
    renderAt(CHECKOUT, 'invite-flow-version:v3,invite-v3-model:b2b,invite-v3-flow-b2b:direct-email,invite-v3-email-account:atlas')
    const ask = screen.getByRole('dialog', { name: 'Enter your email to continue' })
    const given = within(ask).getByLabelText(/^Email\s*\*?$/)
    await userEvent.clear(given)
    await userEvent.type(given, 'jordan@example.com')
    await userEvent.click(within(ask).getByRole('button', { name: 'Continue' }))
    const dialog = screen.getByRole('dialog', { name: 'Log in to continue' })
    const field = within(dialog).getByLabelText(/^Email\s*\*?$/)
    expect(field).toHaveValue('jordan@example.com')
    expect(field).toBeDisabled()
    /* "Can't log in? Visit our help center" went on 2026-11-23. */
    expect(dialog).not.toHaveTextContent('Can’t log in?')
  })

  it('shows the one-time code step with the logo, and unlocks Resend after 10 minutes', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      renderAt(CHECKOUT, V3_B2B)
      await userEvent.type(within(screen.getByRole('dialog')).getByLabelText(/^Email\s*\*?$/), 'sam@example.com')
      await userEvent.click(screen.getByRole('button', { name: 'Continue' }))

      const dialog = screen.getByRole('dialog')
      expect(within(dialog).getByAltText(/XCEL/)).toBeInTheDocument()
      /* The expiry ends the lead (2026-11-23; under the boxes from 11-13). */
      expect(within(dialog).getByText(/^We sent a 6-digit code to/)).toHaveTextContent(
        'We sent a 6-digit code to sam@example.com. Be sure to check your spam or junk folders. The code expires in 10 minutes.',
      )
      expect(within(dialog).getByText('sam@example.com').tagName).toBe('STRONG')
      expect(dialog).toHaveTextContent('Didn’t receive the code? Resend code in 10:00')
      expect(within(dialog).queryByRole('button', { name: 'Resend code' })).not.toBeInTheDocument()
      expect(within(dialog).getByRole('button', { name: 'Use a different email' })).toBeInTheDocument()

      for (let i = 0; i < 600; i++) await act(() => vi.advanceTimersByTimeAsync(1000))
      await userEvent.click(within(dialog).getByRole('button', { name: 'Resend code' }))
      /* A light green banner over the lead, not a line under the countdown. */
      const banner = within(dialog).getByRole('status')
      expect(banner).toHaveTextContent(/^A new code has been sent\.$/)
      expect(banner.compareDocumentPosition(within(dialog).getByText(/^We sent a 6-digit code/)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect(dialog).not.toHaveTextContent('We sent a new code')
      expect(dialog).toHaveTextContent('Resend code in 10:00')
    } finally {
      vi.useRealTimers()
    }
  })

  it('takes any six digits, then locks the verified address on the checkout', async () => {
    renderAt(CHECKOUT, V3_B2B)
    await userEvent.type(within(screen.getByRole('dialog')).getByLabelText(/^Email\s*\*?$/), 'sam@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))

    expect(screen.getByRole('heading', { name: 'Verify your email' })).toBeInTheDocument()
    const confirm = screen.getByRole('button', { name: 'Confirm' })
    expect(confirm).toBeDisabled()
    await userEvent.type(screen.getByLabelText('Digit 1 of 6'), '111111')
    expect(confirm).toBeEnabled()
    await userEvent.click(confirm)

    /* Email verified holds for two seconds, then moves on by itself (2026-11-13). */
    const verified = screen.getByRole('dialog', { name: 'Email verified' })
    expect(verified).toHaveAccessibleDescription('Thanks! Continuing…')
    expect(within(verified).queryByRole('button')).not.toBeInTheDocument()
    expect(within(verified).getByAltText('XCEL Insurance Training by Colibri')).toBeInTheDocument()

    /* No Atlas account: the name is asked before the checkout (2026-11-13). */
    const named = await screen.findByRole('dialog', { name: 'Enter your name to continue' }, { timeout: 3000 })
    const go = within(named).getByRole('button', { name: 'Continue' })
    expect(go).toBeDisabled()
    await userEvent.type(within(named).getByLabelText(/First name/), 'Sam')
    expect(go).toBeDisabled()
    await userEvent.type(within(named).getByLabelText(/Last name/), 'Rivera')
    expect(go).toBeEnabled()
    await userEvent.click(go)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByTestId('where').textContent).toContain('verified=1')
    expect(screen.getByDisplayValue('sam@example.com')).toBeDisabled()
    expect(screen.getByText(/This is the address you verified/)).toBeInTheDocument()
    /* The checkout arrives with the name filled — not asked twice — and
       disabled, like the address (2026-11-13). */
    expect(screen.getByDisplayValue('Sam')).toBeDisabled()
    expect(screen.getByDisplayValue('Rivera')).toBeDisabled()
  })

  it('never asks for the name after a log-in — the account has it', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      renderAt(CHECKOUT, `${V3_B2B},invite-v3-email-account:atlas`)
      await userEvent.type(within(screen.getByRole('dialog')).getByLabelText(/^Email\s*\*?$/), 'sam@example.com')
      await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
      await userEvent.type(screen.getByLabelText(/^Password/), 'anything')
      await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
      expect(screen.queryByRole('dialog', { name: 'Enter your name to continue' })).not.toBeInTheDocument()
      await act(() => vi.advanceTimersByTimeAsync(LOADING_HANDOFF_MS))
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('turns down the demo’s wrong code under the boxes, and clears it when a digit changes', async () => {
    renderAt(CHECKOUT, V3_B2B)
    await userEvent.type(within(screen.getByRole('dialog')).getByLabelText(/^Email\s*\*?$/), 'sam@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
    await userEvent.type(screen.getByLabelText('Digit 1 of 6'), '000000')
    await userEvent.click(screen.getByRole('button', { name: 'Confirm' }))

    /* Red text under the boxes, the attempts counted down (2026-11-23). */
    const error = screen.getByRole('alert')
    expect(error).toHaveTextContent('Incorrect code. 4 attempts left.')
    expect(error.style.color).toBe('var(--color-error-600)')
    expect(screen.getByRole('heading', { name: 'Verify your email' })).toBeInTheDocument()
    expect(screen.getByLabelText('Digit 1 of 6')).toHaveAttribute('aria-describedby', 'code-invalid')
    /* The red stroke along the bottom of every box. */
    for (let i = 1; i <= 6; i++) {
      expect(screen.getByLabelText(`Digit ${i} of 6`).style.boxShadow).toBe('inset 0 -2px 0 var(--color-error-600)')
    }
    expect(screen.getByTestId('where').textContent).not.toContain('verified=1')

    await userEvent.type(screen.getByLabelText('Digit 6 of 6'), '1')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('counts the attempts down with each wrong code — 4, 3, 2, then 1 attempt', async () => {
    renderAt(CHECKOUT, V3_B2B)
    await userEvent.type(within(screen.getByRole('dialog')).getByLabelText(/^Email\s*\*?$/), 'sam@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
    for (const left of ['4 attempts', '3 attempts', '2 attempts', '1 attempt']) {
      await userEvent.type(screen.getByLabelText('Digit 1 of 6'), '000000')
      await userEvent.click(screen.getByRole('button', { name: 'Confirm' }))
      expect(screen.getByRole('alert')).toHaveTextContent(`Incorrect code. ${left} left.`)
    }
  })

  it('says an expired code has expired — the demo’s 999999, or any code after the 10 minutes', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      renderAt(CHECKOUT, V3_B2B)
      await userEvent.type(within(screen.getByRole('dialog')).getByLabelText(/^Email\s*\*?$/), 'sam@example.com')
      await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
      await userEvent.type(screen.getByLabelText('Digit 1 of 6'), '999999')
      await userEvent.click(screen.getByRole('button', { name: 'Confirm' }))
      /* An expired code is a used attempt (2026-11-23). */
      expect(screen.getByRole('alert')).toHaveTextContent('The code has expired. Request another code. 4 attempts left.')
      expect(screen.getByLabelText('Digit 1 of 6').style.boxShadow).toBe('inset 0 -2px 0 var(--color-error-600)')

      /* A good code after the countdown has run out is expired too. */
      await userEvent.type(screen.getByLabelText('Digit 6 of 6'), '1')
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      for (let i = 0; i < 600; i++) await act(() => vi.advanceTimersByTimeAsync(1000))
      await userEvent.click(screen.getByRole('button', { name: 'Confirm' }))
      expect(screen.getByRole('alert')).toHaveTextContent('The code has expired. Request another code. 3 attempts left.')

      /* Resend clears it and starts a fresh 10 minutes. */
      await userEvent.click(screen.getByRole('button', { name: 'Resend code' }))
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('turns down the demo’s wrong password on Log in, and clears it when the password changes', async () => {
    renderAt(CHECKOUT, `${V3_B2B},invite-v3-email-account:atlas`)
    await userEvent.type(within(screen.getByRole('dialog')).getByLabelText(/^Email\s*\*?$/), 'jordan@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
    const password = screen.getByLabelText(/^Password/)
    await userEvent.type(password, 'wrong')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(screen.getByRole('alert')).toHaveTextContent('We couldn’t log you in. Please try again.')
    expect(screen.getByRole('heading', { name: 'Log in to continue' })).toBeInTheDocument()
    expect(password).toHaveAttribute('aria-describedby', 'login-failed')
    /* The line is enough — no red stroke under the field (2026-11-18). */
    expect(password.style.boxShadow).toBe('')

    await userEvent.type(password, '!')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  /* Forgot password? asks for the address first (2026-11-19, Afsana). */
  async function requestReset(address: string) {
    await userEvent.click(screen.getByRole('button', { name: 'Forgot password?' }))
    const ask = screen.getByRole('dialog', { name: 'Reset your password' })
    await userEvent.type(within(ask).getByLabelText(/^Email\s*\*?$/), address)
    await userEvent.click(within(ask).getByRole('button', { name: 'Send reset link' }))
  }

  it('Forgot password? asks for an email first; Send reset link waits for a valid one; Back to sign in returns', async () => {
    renderAt(CHECKOUT, `${V3_B2B},invite-v3-email-account:atlas`)
    await userEvent.type(within(screen.getByRole('dialog')).getByLabelText(/^Email\s*\*?$/), 'jordan@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
    await userEvent.click(screen.getByRole('button', { name: 'Forgot password?' }))

    const dialog = screen.getByRole('dialog', { name: 'Reset your password' })
    expect(within(dialog).getByAltText('XCEL Insurance Training by Colibri')).toBeInTheDocument()
    expect(dialog).toHaveTextContent('Enter your email and we’ll send you a link to reset your password.')
    /* ← Back first, then Send reset link and "Need help? Contact us" —
       Forgot Email? and Back to sign in went on 2026-11-23. */
    expect(within(dialog).queryByText('Forgot Email?')).not.toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: 'Back to sign in' })).not.toBeInTheDocument()
    const contact = within(dialog).getByRole('link', { name: /Contact us/ })
    expect(contact.closest('p')).toHaveTextContent(/^Need help\? Contact us/)
    expect(dialog).not.toHaveTextContent('Can’t log in?')
    expect(contact).toHaveAttribute('href', 'https://www.xcelsolutions.com/contact-us')
    expect(contact).toHaveAttribute('target', '_blank')
    const order = [...dialog.querySelectorAll('button:not([aria-label]), a')].map((e) =>
      e.textContent?.replace(' (opens in a new tab)', ''),
    )
    expect(order).toEqual(['Back', 'Send reset link', 'Contact us'])
    const field = within(dialog).getByLabelText(/^Email\s*\*?$/)
    expect(field).toHaveValue('')
    expect(field).toBeEnabled()
    const send = within(dialog).getByRole('button', { name: 'Send reset link' })
    expect(send).toBeDisabled()
    await userEvent.type(field, 'jordan@')
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Please enter a valid email address')
    expect(send).toBeDisabled()

    await userEvent.click(within(dialog).getByRole('button', { name: 'Back' }))
    expect(screen.getByRole('heading', { name: 'Log in to continue' })).toBeInTheDocument()
  })

  it('Send reset link says a reset link went to the address; Resend link waits; ← Back returns', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      renderAt(CHECKOUT, `${V3_B2B},invite-v3-email-account:atlas`)
      await userEvent.type(within(screen.getByRole('dialog')).getByLabelText(/^Email\s*\*?$/), 'jordan@example.com')
      await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
      await requestReset('pat@example.com')

      const dialog = screen.getByRole('dialog', { name: 'Check your email' })
      expect(dialog).toHaveTextContent(
        'We sent a password reset link to pat@example.com. Follow the instructions in the email to reset your password. Be sure to check your spam or junk folders.',
      )
      /* The address the learner typed, not the log-in's. */
      expect(within(dialog).getByText('pat@example.com').tagName).toBe('STRONG')
      expect(within(dialog).queryByLabelText(/^Password/)).not.toBeInTheDocument()
      /* No Email field — the lead names it (2026-11-19). */
      expect(within(dialog).queryByLabelText(/^Email/)).not.toBeInTheDocument()

      /* A link just went out, so Resend link waits, counting down under the
         button — and again after each resend. */
      const resend = within(dialog).getByRole('button', { name: 'Resend link' })
      expect(resend).toBeDisabled()
      expect(within(dialog).getByRole('timer')).toHaveTextContent('You can resend the link in 0:30')
      await act(() => vi.advanceTimersByTimeAsync(1000))
      expect(within(dialog).getByRole('timer')).toHaveTextContent('You can resend the link in 0:29')
      for (let i = 0; i < 29; i++) await act(() => vi.advanceTimersByTimeAsync(1000))
      expect(resend).toBeEnabled()
      expect(within(dialog).queryByRole('timer')).not.toBeInTheDocument()
      await userEvent.click(resend)
      expect(resend).toBeDisabled()
      expect(within(dialog).getByRole('timer')).toHaveTextContent('You can resend the link in 0:30')
      expect(within(dialog).queryByRole('status')).not.toBeInTheDocument()

      expect(within(dialog).queryByRole('button', { name: 'Back to sign in' })).not.toBeInTheDocument()
      await userEvent.click(within(dialog).getByRole('button', { name: 'Back' }))
      expect(screen.getByRole('heading', { name: 'Log in to continue' })).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('a click on Check your email opens the reset page in a new tab; the checkout tab stays put', async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null)
    try {
      renderAt(CHECKOUT, `${V3_B2B},invite-v3-email-account:atlas`)
      await userEvent.type(within(screen.getByRole('dialog')).getByLabelText(/^Email\s*\*?$/), 'jordan@example.com')
      await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
      await requestReset('pat@example.com')

      /* Its buttons keep their jobs: ← Back still goes back. */
      await userEvent.click(screen.getByRole('button', { name: 'Back' }))
      expect(screen.getByRole('heading', { name: 'Log in to continue' })).toBeInTheDocument()
      await requestReset('pat@example.com')
      expect(open).not.toHaveBeenCalled()

      /* Anywhere else on the modal — or its demo link — stands in for the
         email's link: the reset page, in a new tab, for that address. */
      await userEvent.click(screen.getByText(/We sent a password reset link/))
      await userEvent.click(screen.getByRole('button', { name: 'open the reset link in a new tab' }))
      expect(open).toHaveBeenCalledTimes(2)
      const [url, target] = open.mock.calls[0]
      expect(String(url)).toMatch(/^\/end-to-end-demo\/reset-password\?/)
      expect(new URLSearchParams(String(url).split('?')[1]).get('email')).toBe('pat@example.com')
      expect(target).toBe('_blank')

      /* This tab stays on Check your email; no reset here, and no banner on
         Log in afterwards (2026-11-19). */
      expect(screen.getByRole('dialog', { name: 'Check your email' })).toBeInTheDocument()
      await userEvent.click(screen.getByRole('button', { name: 'Back' }))
      expect(within(screen.getByRole('dialog', { name: 'Log in to continue' })).queryByRole('status')).not.toBeInTheDocument()
    } finally {
      open.mockRestore()
    }
  })

  it('the checkout modals take XCEL’s type, buttons and card; the reset page keeps its own (2026-11-24)', async () => {
    renderAt(CHECKOUT, `${V3_B2B},invite-v3-email-account:atlas`)
    const dialog = screen.getByRole('dialog')
    const title = within(dialog).getByRole('heading', { name: 'Enter your email to continue' })
    /* Avenir Heavy (800 in the system Avenir family) — 24 / 28 since
       2026-11-25. */
    expect([title.style.fontWeight, title.style.fontSize, title.style.lineHeight]).toEqual(['800', '24px', '28px'])
    const lead = dialog.querySelector<HTMLElement>('#verify-email-lead')!
    expect([lead.style.fontWeight, lead.style.fontSize, lead.style.lineHeight]).toEqual(['400', '14px', '21px'])
    const cont = within(dialog).getByRole('button', { name: 'Continue' })
    /* The red and its hover live in the class; only "off" is inline. */
    expect(cont).toHaveClass('cre-xcel-btn')
    expect([cont.style.fontWeight, cont.style.fontSize, cont.style.lineHeight]).toEqual(['500', '16px', '24px'])
    expect(dialog.style.padding).toBe('32px')
    const field = within(dialog).getByLabelText(/^Email\s*\*?$/)
    await userEvent.type(field, 'jordan@')
    const error = within(dialog).getByRole('alert')
    expect([error.style.fontSize, error.style.lineHeight]).toEqual(['13px', '18px'])
    await userEvent.clear(field)
    await userEvent.type(field, 'jordan@example.com')
    expect(cont.style.background).toBe('')
    expect(dialog.style.borderRadius).toBe('5px')
    expect(dialog.style.boxShadow).toBe('0 0 12px 2px var(--color-xcel-modal-shadow)')
    expect((dialog.parentElement as HTMLElement).style.background).toBe('var(--color-xcel-overlay)')
  })

  it('the reset page keeps its card and button, with the 2026-11-25 sizes', () => {
    window.history.replaceState({}, '', '/end-to-end-demo/reset-password?ff=invite-v4-modals:off&email=jordan@example.com')
    render(
      <MemoryRouter initialEntries={['/end-to-end-demo/reset-password?email=jordan@example.com']}>
        <FeatureFlagProvider>
          <ResetPasswordPageV3 />
        </FeatureFlagProvider>
      </MemoryRouter>,
    )
    const card = screen.getByRole('region', { name: 'Reset your password' })
    expect(card.style.borderRadius).toBe('8px')
    expect(card.style.padding).toBe('32px')
    const title = within(card).getByRole('heading', { name: 'Reset your password' })
    expect([title.style.fontSize, title.style.lineHeight]).toEqual(['24px', '28px'])
    const button = within(card).getByRole('button', { name: 'Reset password' })
    /* XCEL red and its lighter hover, from the class (2026-11-25). */
    expect(button).toHaveClass('cre-xcel-btn')
    expect([button.style.fontSize, button.style.lineHeight]).toEqual(['16px', '24px'])
  })

  it('the reset page: header logo, the card centred, the rules and eyes, then Password reset', async () => {
    window.history.replaceState({}, '', '/end-to-end-demo/reset-password?ff=invite-v4-modals:off&email=jordan@example.com')
    render(
      <MemoryRouter initialEntries={['/end-to-end-demo/reset-password?email=jordan@example.com']}>
        <FeatureFlagProvider>
          <ResetPasswordPageV3 />
        </FeatureFlagProvider>
      </MemoryRouter>,
    )
    expect(within(screen.getByRole('banner')).getByAltText('XCEL Insurance Training by Colibri')).toBeInTheDocument()
    const card = screen.getByRole('region', { name: 'Reset your password' })
    /* The logo is the header's alone (2026-11-19). */
    expect(within(card).queryByAltText('XCEL Insurance Training by Colibri')).not.toBeInTheDocument()
    expect(within(card).getByText('jordan@example.com').tagName).toBe('STRONG')
    expect(within(card).getByRole('meter', { name: 'Password strength' })).toHaveAttribute('aria-valuenow', '0')
    expect(within(card).getByText(/^be different from email/)).toBeInTheDocument()
    const reset = within(card).getByRole('button', { name: 'Reset password' })
    expect(reset).toBeDisabled()

    expect(within(card).getByLabelText(/^New Password/)).toHaveAttribute('id', 'reset-password')
    /* The eye is Keycloak's — an outline and a hollow ring, no filled pupil,
       no slash while hidden — not an image (2026-11-19). */
    const eye = within(card).getByRole('button', { name: 'Show new password' })
    expect(eye.querySelector('img')).toBeNull()
    expect(eye.querySelector('svg')).toHaveAttribute('fill', 'none')
    expect(eye.querySelector('svg circle')).not.toHaveAttribute('fill')
    expect(eye.querySelectorAll('svg path')).toHaveLength(1)
    await userEvent.click(eye)
    expect(within(card).getByRole('button', { name: 'Hide new password' }).querySelectorAll('svg path')).toHaveLength(2)
    await userEvent.click(within(card).getByRole('button', { name: 'Hide new password' }))
    await userEvent.type(card.querySelector<HTMLInputElement>('#reset-password')!, 'Navarro#2027')
    await userEvent.type(within(card).getByLabelText(/^Confirm New Password/), 'Navarro#20')
    expect(within(card).getByRole('alert')).toHaveTextContent('Passwords do not match.')
    expect(reset).toBeDisabled()
    expect(within(card).getByLabelText(/^Confirm New Password/).style.boxShadow).toBe('')
    await userEvent.type(within(card).getByLabelText(/^Confirm New Password/), '27')
    expect(reset).toBeEnabled()

    await userEvent.click(reset)
    const done = screen.getByRole('status')
    expect(within(done).getByRole('heading', { name: 'Your password has been successfully reset!' })).toBeInTheDocument()
    expect(within(done).queryByAltText('XCEL Insurance Training by Colibri')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reset password' })).not.toBeInTheDocument()
  })

  it('asks after the partner question on a B2C flow, never both at once', async () => {
    renderAt(CHECKOUT, 'invite-flow-version:v3,invite-v3-model:b2c,invite-v3-flow-b2c:xcel-signed-out,partner-code-ask:modal')
    expect(screen.queryByRole('dialog', { name: 'Enter your email to continue' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /^no$/i }))
    expect(screen.getByRole('dialog', { name: 'Enter your email to continue' })).toBeInTheDocument()
  })

})

describe('Invite Flow V3 — the checkout', () => {
  const VERIFIED = CHECKOUT
  const FF = V3_B2B

  function renderVerified() {
    /* `verified=1` — past the email check, on the checkout itself. */
    window.history.replaceState({}, '', `${VERIFIED}?ff=${FF},invite-v4-modals:off&verified=1`)
    return render(
      <MemoryRouter initialEntries={[`${VERIFIED}?ff=${FF},invite-v4-modals:off&verified=1`]}>
        <AccountProvider>
          <FeatureFlagProvider>
            <Routes>
              <Route path="/end-to-end-demo/checkout" element={<InvitedCheckoutRoute />} />
            </Routes>
          </FeatureFlagProvider>
        </AccountProvider>
      </MemoryRouter>,
    )
  }

  it('drops the "Secure" tag beside 2. Payment', () => {
    renderVerified()
    expect(screen.getByRole('heading', { name: '2. Payment' })).toBeInTheDocument()
    expect(screen.queryByText('Secure')).not.toBeInTheDocument()
  })

  it('places the order in a dialog over the checkout, not on a page of its own', async () => {
    renderVerified()
    await userEvent.click(screen.getByRole('button', { name: /demo learner/i }))
    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }))
    /* The card form's own fill — the first of its click-to-fill fields. */
    await userEvent.click(screen.getAllByRole('button', { name: /click to fill/i })[0])
    await userEvent.click(screen.getByRole('button', { name: 'Confirm Payment Method' }))
    await userEvent.click(screen.getByRole('button', { name: 'Place your order' }))

    expect(screen.getByRole('dialog', { name: 'Placing your order' })).toBeInTheDocument()
    expect(screen.getByText('Secure Checkout')).toBeInTheDocument()
  })
})

describe('Invite Flow V3 — the endings', () => {
  const CONFIRMATION = '/end-to-end-demo/confirmation'

  it('asks a new learner to create a password, gated on the rules', async () => {
    renderAt(CONFIRMATION, V3_B2B)
    expect(screen.getByRole('heading', { name: 'Thank you for your order, Jordan!' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Finish setting up your account' })).toBeInTheDocument()
    const save = screen.getByRole('button', { name: 'Confirm' })
    expect(save).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: /demo learner’s password/ }))
    expect(save).toBeEnabled()
  })

  it('asks for the password twice, and holds Save until they match', async () => {
    renderAt(CONFIRMATION, V3_B2B)
    const save = screen.getByRole('button', { name: 'Confirm' })
    await userEvent.type(screen.getByPlaceholderText('Enter password...'), 'Navarro#2026')
    expect(save).toBeDisabled()
    const confirm = screen.getByPlaceholderText('Re-enter password...')
    await userEvent.type(confirm, 'Navarro#20')
    expect(screen.getByRole('alert')).toHaveTextContent('Passwords do not match.')
    expect(save).toBeDisabled()
    /* The text is enough — no red outline on the field (2026-11-18). */
    expect(confirm.parentElement!.style.border).not.toContain('error')
    await userEvent.type(confirm, '26')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(save).toBeEnabled()
  })

  it('lists V3’s seven rules under "Password must:", with a strength meter', async () => {
    renderAt(CONFIRMATION, V3_B2B)
    expect(screen.getByText('Password must:')).toBeInTheDocument()
    expect(screen.queryByText('Password requirements')).not.toBeInTheDocument()
    expect(screen.getByText(/^be 9-15 characters/)).toBeInTheDocument()
    expect(screen.getByText(/^use only the following special characters !@#\$%\^&\*\._-/)).toBeInTheDocument()
    expect(screen.getByText(/^be different from email/)).toBeInTheDocument()
    const meter = screen.getByRole('meter', { name: 'Password strength' })
    expect(meter).toHaveAttribute('aria-valuenow', '0')
    await userEvent.click(screen.getByRole('button', { name: /demo learner’s password/ }))
    expect(meter).not.toHaveAttribute('aria-valuenow', '0')
  })

  it('frames the password step as finishing the account, with the address in bold', () => {
    renderAt(CONFIRMATION, V3_B2B)
    expect(screen.getByRole('heading', { name: 'Finish setting up your account' })).toBeInTheDocument()
    const line = screen.getByText(/^Create a password to set up your account for/)
    expect(line.querySelector('strong')).toHaveTextContent(/@/)
    expect(screen.queryByAltText('Locked')).not.toBeInTheDocument()
  })

  it('sends a learner who already has Atlas straight to their course', () => {
    renderAt(CONFIRMATION, 'invite-flow-version:v3,invite-v3-model:b2c,invite-v3-flow-b2c:xcel-signed-out,invite-v3-email-account:atlas')
    expect(screen.getByRole('heading', { name: 'Start learning' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Start Course' })).toBeInTheDocument()
    expect(screen.queryByLabelText(/Password/)).not.toBeInTheDocument()
  })

  it('opens "Setting up your account" from Start Course and Confirm; a click outside closes it', async () => {
    for (const [ff, cta] of [
      ['invite-flow-version:v3,invite-v3-model:b2c,invite-v3-flow-b2c:xcel-signed-out,invite-v3-email-account:atlas', 'Start Course'],
      [V3_B2B, 'Confirm'],
    ] as const) {
      const { unmount } = renderAt(CONFIRMATION, ff)
      if (cta === 'Confirm') await userEvent.click(screen.getByRole('button', { name: /demo learner’s password/ }))
      await userEvent.click(screen.getByRole('button', { name: cta }))
      const dialog = screen.getByRole('dialog', { name: 'Setting up your account' })
      expect(within(dialog).getByRole('status')).toHaveTextContent('Setting up your account…')
      expect(within(dialog).getByAltText('XCEL Insurance Training by Colibri')).toBeInTheDocument()
      /* It replaced "Taking you to your course" (2026-11-11) — never both. */
      expect(screen.queryByRole('dialog', { name: 'Taking you to your course' })).not.toBeInTheDocument()
      /* A click inside keeps it loading; only the scrim closes it. */
      await userEvent.click(within(dialog).getByRole('status'))
      expect(screen.getByRole('dialog', { name: 'Setting up your account' })).toBeInTheDocument()
      await userEvent.click(dialog.parentElement!)
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      unmount()
    }
  })

  it('lands on Atlas learner Home after the demo’s four seconds of Setting up your account', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      renderAt(CONFIRMATION, V3_B2B)
      await userEvent.click(screen.getByRole('button', { name: /demo learner’s password/ }))
      await userEvent.click(screen.getByRole('button', { name: 'Confirm' }))
      await act(() => vi.advanceTimersByTimeAsync(SETTING_UP_MS - 500))
      expect(screen.getByTestId('where')).toHaveTextContent('/end-to-end-demo/confirmation')
      await act(() => vi.advanceTimersByTimeAsync(600))
      expect(screen.getByTestId('where')).toHaveTextContent(/^\/dashboard-rebrand\?demo=1&.*journey=full/)
    } finally {
      vi.useRealTimers()
    }
  })

  it('draws V2 guest checkout’s light receipt', () => {
    renderAt(CONFIRMATION, V3_B2B)
    const receipt = screen.getByRole('region', { name: 'Thank you for your order, Jordan!' })
    for (const term of ['Confirmation number', 'Product', 'Order total']) {
      expect(within(receipt).getByText(term)).toBeInTheDocument()
    }
    expect(within(receipt).getByText('XL00186764')).toBeInTheDocument()
  })

  it('never shows V2’s "Confirm your email" ending on V3', () => {
    for (const account of ['no-atlas', 'atlas']) {
      const { unmount } = renderAt(CONFIRMATION, `${V3_B2B},invite-v3-email-account:${account}`)
      expect(screen.queryByText(/Confirm your email|Check your email/)).not.toBeInTheDocument()
      unmount()
    }
  })
})

describe('Invite Flow V3 — the Has Atlas sign-in', () => {
  it('logs in on the log-in widget flow, holds on Signing you in, and fills the checkout', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      renderAt(CHECKOUT, `${V3_B2B},invite-v3-email-account:atlas`)
      await userEvent.type(within(screen.getByRole('dialog')).getByLabelText(/^Email\s*\*?$/), 'jordan@example.com')
      await userEvent.click(screen.getByRole('button', { name: 'Continue' }))

      expect(screen.getByRole('heading', { name: 'Log in to continue' })).toBeInTheDocument()
      /* The address in a locked Email field under Welcome back — every flow
         since 2026-11-18; the password is the one thing to type. */
      const dialog = screen.getByRole('dialog')
      expect(dialog).toHaveTextContent('Welcome back! Enter your password.')
      expect(within(dialog).getByLabelText(/^Email\s*\*?$/)).toHaveValue('jordan@example.com')
      expect(within(dialog).getByLabelText(/^Email\s*\*?$/)).toBeDisabled()
      const logIn = screen.getByRole('button', { name: 'Log in' })
      expect(logIn).toBeDisabled()
      await userEvent.type(screen.getByLabelText(/^Password/), 'anything')
      await userEvent.click(logIn)

      expect(screen.getByRole('dialog', { name: 'Signing you in' })).toBeInTheDocument()
      await act(() => vi.advanceTimersByTimeAsync(LOADING_HANDOFF_MS))
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(screen.getByDisplayValue('Jordan')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('holds on Signing you in after Log in on every log-in flow, then fills the checkout', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      renderAt(CHECKOUT, 'invite-flow-version:v3,invite-v3-model:b2c,invite-v3-flow-b2c:xcel-signed-out,invite-v3-email-account:atlas,partner-code-ask:modal&partner=no')
      await userEvent.type(within(screen.getByRole('dialog')).getByLabelText(/^Email\s*\*?$/), 'jordan@example.com')
      await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
      await userEvent.type(screen.getByLabelText(/^Password/), 'anything')
      await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
      expect(screen.getByRole('dialog', { name: 'Signing you in' })).toBeInTheDocument()
      await act(() => vi.advanceTimersByTimeAsync(LOADING_HANDOFF_MS))
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(screen.getByDisplayValue('Jordan')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('asks every flow’s email, and knows which sign in', () => {
    /* The OCD flows' check depends on the cart — see their own tests. Log In
       buys nothing, so it has no checkout to check an email over
       (`LogInFlowV3.test.tsx`). */
    const checksOut = (id: string) => id !== 'xcel-signed-in' && id !== 'xcel-signed-out' && id !== 'xcel-log-in'
    for (const flow of INVITE_FLOWS_V3.filter((f) => checksOut(f.id))) {
      expect(verifiesEmailFirst(flow)).toBe(true)
    }
    const qr = INVITE_FLOWS_V3.find((f) => f.id === 'qr')!
    expect(emailCheckV3(qrFlowV3(qr, 'atlas'))).toEqual({ second: 'login', signsIn: true, accountKnown: true })
    expect(emailCheckV3(qrFlowV3(qr, 'no-atlas'))).toEqual({ second: 'code', signsIn: false, accountKnown: false })
    const ocd = INVITE_FLOWS_V3.find((f) => f.id === 'xcel-signed-out')!
    expect(emailCheckV3(ocdCartFlowV3(ocd, 'targeted', 'atlas'))).toEqual({ second: 'login', signsIn: false, accountKnown: true })
    expect(emailCheckV3(ocdCartFlowV3(ocd, 'targeted', 'no-atlas'))).toEqual({ second: 'code', signsIn: false, accountKnown: false })
  })
})

describe('Invite Flow V3 — the B2C cart', () => {
  it('starts B2B at the QR code and B2C at the cart', () => {
    expect(entryPathV3(INVITE_FLOWS_V3.find((f) => f.id === 'qr')!)).toBe('/end-to-end-demo/qr')
    expect(entryPathV3(INVITE_FLOWS_V3.find((f) => f.id === 'xcel-signed-out')!)).toBe('/end-to-end-demo/cart')
  })

  it('asks the Partner Code question over the cart, then opens the checkout', async () => {
    const path = '/end-to-end-demo/cart'
    const ff = 'invite-flow-version:v3,invite-v3-model:b2c,invite-v3-flow-b2c:xcel-signed-out'
    const search = `?ff=${ff}&lstate=Arizona&loa=Health&pkg=premier`
    window.history.replaceState({}, '', `${path}${search}`)
    render(
      <MemoryRouter initialEntries={[`${path}${search}`]}>
        <AccountProvider>
          <FeatureFlagProvider>
            <Routes>
              <Route path="/end-to-end-demo/cart" element={<XcelCartPage />} />
              <Route path="/end-to-end-demo/checkout" element={<p>Checkout page</p>} />
            </Routes>
            <Where />
          </FeatureFlagProvider>
        </AccountProvider>
      </MemoryRouter>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Checkout' }))
    expect(screen.getByRole('dialog')).toHaveTextContent('Do you have a Partner Code?')
    expect(screen.getByTestId('where').textContent).toContain('/end-to-end-demo/cart')
    await userEvent.click(screen.getByRole('button', { name: /^no$/i }))
    expect(screen.getByText('Checkout page')).toBeInTheDocument()
    expect(screen.getByTestId('where').textContent).toContain('partner=no')
  })

  it('closes the Partner Code question with its ✕, staying on the cart', async () => {
    const path = '/end-to-end-demo/cart'
    const search = '?ff=invite-flow-version:v3,invite-v3-model:b2c,invite-v3-flow-b2c:xcel-signed-out&lstate=Arizona&loa=Health&pkg=premier'
    window.history.replaceState({}, '', `${path}${search}`)
    render(
      <MemoryRouter initialEntries={[`${path}${search}`]}>
        <AccountProvider>
          <FeatureFlagProvider>
            <XcelCartPage />
          </FeatureFlagProvider>
        </AccountProvider>
      </MemoryRouter>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Checkout' }))
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Your cart' })).toBeInTheDocument()
  })
})

describe('Invite Flow V3 — dialogs leave the bars usable', () => {
  /* The scrim sits under the bars' menus (60) and sheets (100), not at the
     1000 that covered them (`useBelowDemoBars`). */
  it('layers the email check under the Demo and Design bars’ menus', () => {
    renderAt(CHECKOUT, V3_B2B)
    const scrim = screen.getByRole('dialog', { name: 'Enter your email to continue' }).parentElement!
    expect(scrim.style.zIndex).toBe('55')
  })

  /* The file's stylesheet: every dialog 460 wide, its gated button full width. */
  it('draws the email check 460 wide with a full-width button', () => {
    renderAt(CHECKOUT, V3_B2B)
    const dialog = screen.getByRole('dialog', { name: 'Enter your email to continue' })
    expect(dialog.style.width).toBe('460px')
    expect(screen.getByRole('button', { name: 'Continue' }).style.width).toBe('100%')
  })

  it('centres the dialog in the simulated browser window and holds the page still', () => {
    /* A stand-in for the Demo frame's window, on screen at 200–800 × 40–1240. */
    const stage = document.createElement('div')
    stage.className = 'cre-demo-stage-window'
    stage.getBoundingClientRect = () =>
      ({ top: 200, bottom: 800, left: 40, right: 1240, width: 1200, height: 600 }) as DOMRect
    document.body.appendChild(stage)
    const { unmount } = renderAt(CHECKOUT, V3_B2B)
    const scrim = screen.getByRole('dialog', { name: 'Enter your email to continue' }).parentElement!
    expect(scrim.style.top).toBe('200px')
    expect(scrim.style.left).toBe('40px')
    expect(scrim.style.width).toBe('1200px')
    expect(scrim.style.justifyContent).toBe('center')
    expect(document.documentElement.style.overflow).toBe('hidden')
    stage.remove()
    unmount()
    expect(document.documentElement.style.overflow).toBe('')
  })
})

describe('Invite Flow V3 — every B2C flow starts at the cart', () => {
  function arriveAt(path: string, ff: string) {
    window.history.replaceState({}, '', `${path}?ff=${ff}`)
    return render(
      <MemoryRouter initialEntries={[`${path}?ff=${ff}`]}>
        <AccountProvider>
          <FeatureFlagProvider>
            <InviteFlowEntrySync />
            <Where />
          </FeatureFlagProvider>
        </AccountProvider>
      </MemoryRouter>,
    )
  }

  for (const from of ['/end-to-end-demo/find', '/end-to-end-demo/qr', '/end-to-end-demo/email']) {
    it(`sends a B2C walk arriving at ${from} to the filled cart`, () => {
      arriveAt(from, 'invite-flow-version:v3,invite-v3-model:b2c,invite-v3-flow-b2c:xcel-signed-out')
      const where = screen.getByTestId('where').textContent!
      expect(where).toMatch(/^\/end-to-end-demo\/cart\?/)
      expect(where).toContain('lstate=Arizona')
      expect(where).toContain('pkg=premier')
    })
  }

  it('sends a B2B walk arriving at the cart to the QR code', () => {
    arriveAt('/end-to-end-demo/cart', 'invite-flow-version:v3,invite-v3-model:b2b,invite-v3-flow-b2b:qr')
    expect(screen.getByTestId('where').textContent).toMatch(/^\/end-to-end-demo\/qr\?/)
  })

  it('leaves V2’s guest walk on the public homepage', () => {
    arriveAt('/end-to-end-demo/find', 'invite-flow-version:v2,invite-flow-journey:b2c-guest')
    expect(screen.getByTestId('where').textContent).toMatch(/^\/end-to-end-demo\/find\?/)
  })
})

describe('Invite Flow V3 — not signed into XCEL (OCD)', () => {
  const SIGNED_OUT = 'invite-flow-version:v3,invite-v3-model:b2c,invite-v3-flow-b2c:xcel-signed-out'
  const base = INVITE_FLOWS_V3.find((f) => f.id === 'xcel-signed-out')!

  it('walks as the signed-in flow, a guest throughout and never signed out', () => {
    for (const cart of ['targeted', 'mixed'] as const) {
      const flow = ocdCartFlowV3(base, cart, 'no-atlas')
      expect(flow.base).toBe('b2c-guest')
      expect(flow.screens).not.toContain('signing-out')
      expect(flow.screens.slice(0, 2)).toEqual(['cart', 'pc-modal'])
    }
    /* Nothing targeted ends at the cart (2026-11-18). */
    expect(ocdCartFlowV3(base, 'none', 'atlas').screens).toEqual(['cart'])
    expect(ocdCartFlowV3(base, 'mixed', 'atlas').screens).toContain('drop-notice')
    expect(emailCheckV3(ocdCartFlowV3(base, 'targeted', 'atlas'))).toEqual({ second: 'login', signsIn: false, accountKnown: true })
    expect(emailCheckV3(ocdCartFlowV3(base, 'mixed', 'atlas')).accountKnown).toBe(true)
    expect(emailCheckV3(ocdCartFlowV3(base, 'targeted', 'no-atlas')).accountKnown).toBe(false)
    expect(emailCheckV3(ocdCartFlowV3(base, 'targeted', 'no-atlas')).second).toBe('code')
    expect(verifiesEmailFirst(ocdCartFlowV3(base, 'none', 'atlas'))).toBe(false)
    /* Its controls are the signed-in flow's. */
    expect(inviteV3Surface('b2c', 'xcel-signed-out')).toBe(inviteV3Surface('b2c', 'xcel-signed-in'))
  })

  function cartAt(cart: string) {
    const search = `?ff=${SIGNED_OUT},invite-v3-cart:${cart}&lstate=Arizona&loa=Health&pkg=premier`
    window.history.replaceState({}, '', `/end-to-end-demo/cart${search}`)
    return render(
      <MemoryRouter initialEntries={[`/end-to-end-demo/cart${search}`]}>
        <AccountProvider>
          <FeatureFlagProvider>
            <Routes>
              <Route path="/end-to-end-demo/cart" element={<XcelCartPage />} />
              <Route path="/end-to-end-demo/checkout" element={<p>Checkout page</p>} />
            </Routes>
            <Where />
          </FeatureFlagProvider>
        </AccountProvider>
      </MemoryRouter>,
    )
  }

  it('shows Log In, not My Training', () => {
    cartAt('targeted')
    expect(screen.getByText('Log In')).toBeInTheDocument()
    expect(screen.queryByText('My Training')).not.toBeInTheDocument()
  })

  it('goes straight to the checkout on No — no Signing you out', async () => {
    cartAt('targeted')
    await userEvent.click(screen.getByRole('button', { name: 'Checkout' }))
    await userEvent.click(screen.getByRole('button', { name: /^no$/i }))
    expect(screen.queryByRole('dialog', { name: 'Signing you out' })).not.toBeInTheDocument()
    expect(screen.getByText('Checkout page')).toBeInTheDocument()
    expect(screen.getByTestId('where').textContent).toContain('partner=no')
    expect(screen.getByTestId('where').textContent).not.toContain('signedout=1')
  })

  it('tells a mixed cart what will be dropped, then drops it on the way — no sign-out', async () => {
    cartAt('mixed')
    expect(screen.getByText('New York Life and Health Flashcards')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Checkout' }))
    await userEvent.click(screen.getByRole('button', { name: /^no$/i }))
    expect(screen.getByRole('dialog', { name: /not supported/ })).toHaveTextContent('New York Life and Health Flashcards')
    await userEvent.click(screen.getByRole('button', { name: 'Proceed to checkout' }))
    expect(screen.queryByRole('dialog', { name: 'Signing you out' })).not.toBeInTheDocument()
    expect(screen.getByText('Checkout page')).toBeInTheDocument()
    expect(screen.getByTestId('where').textContent).toContain('dropped=1')
  })

  it('does nothing at Checkout when nothing is targeted — not even the Partner Code question', async () => {
    for (const account of ['no-atlas', 'atlas']) {
      const { unmount } = cartAt(`none,invite-v3-email-account:${account}`)
      await userEvent.click(screen.getByRole('button', { name: 'Checkout' }))
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(screen.queryByText('Checkout page')).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Checkout' })).toBeInTheDocument()
      unmount()
    }
  })

  it('does nothing on Yes, as when signed in', async () => {
    cartAt('targeted')
    await userEvent.click(screen.getByRole('button', { name: 'Checkout' }))
    await userEvent.click(screen.getByRole('button', { name: /^yes$/i }))
    expect(screen.queryByRole('dialog', { name: 'Enter your Partner Code' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^yes$/i })).toBeInTheDocument()
    expect(screen.queryByText('Checkout page')).not.toBeInTheDocument()
  })
})

describe('Invite Flow V3 — the packages page', () => {

  function walkFrom(ff: string) {
    const search = `?ff=${ff}&lstate=Arizona&loa=Health&pkg=premier`
    window.history.replaceState({}, '', `/end-to-end-demo/packages${search}`)
    return render(
      <MemoryRouter initialEntries={[`/end-to-end-demo/packages${search}`]}>
        <AccountProvider>
          <FeatureFlagProvider>
            <Routes>
              <Route path="/end-to-end-demo/packages" element={<XcelPackagesPage />} />
              <Route path="/end-to-end-demo/cart" element={<XcelCartPage />} />
              <Route path="/end-to-end-demo/checkout" element={<p>Checkout page</p>} />
            </Routes>
            <Where />
          </FeatureFlagProvider>
        </AccountProvider>
      </MemoryRouter>,
    )
  }

  /* The Go to Cart alternative, which opened here on “Added to your cart”,
     was archived on 2026-11-05 — every B2C flow adds by hand. */
  it('never opens on “Added to your cart”', () => {
    walkFrom('invite-flow-version:v3,invite-v3-model:b2c,invite-v3-flow-b2c:xcel-signed-out')
    expect(screen.queryByRole('dialog', { name: 'Added to your cart' })).not.toBeInTheDocument()
  })
})

describe('Invite Flow V3 — picking another flow restarts the walk', () => {
  function Pick({ flag, value }: { flag: string; value: string }) {
    const { setVariant } = useFeatureFlags()
    return (
      <button type="button" onClick={() => setVariant(flag, value)}>
        pick {value}
      </button>
    )
  }

  function midWalk(path: string, ff: string, flag: string, value: string) {
    window.history.replaceState({}, '', `${path}?ff=${ff}`)
    return render(
      <MemoryRouter initialEntries={[`${path}?ff=${ff}&lstate=Florida&loa=Life+and+Health&verified=1`]}>
        <AccountProvider>
          <FeatureFlagProvider>
            <InviteFlowEntrySync />
            <Pick flag={flag} value={value} />
            <Where />
          </FeatureFlagProvider>
        </AccountProvider>
      </MemoryRouter>,
    )
  }

  it('B2B: from the checkout to the new flow’s QR code, with nothing carried over', async () => {
    midWalk(CHECKOUT, 'invite-flow-version:v3,invite-v3-model:b2b', 'invite-v3-flow-b2b', 'qr')
    expect(screen.getByTestId('where').textContent).toMatch(/^\/end-to-end-demo\/checkout/)
    await userEvent.click(screen.getByRole('button', { name: 'pick qr' }))
    const where = screen.getByTestId('where').textContent!
    expect(where).toMatch(/^\/end-to-end-demo\/qr\?/)
    expect(where).not.toContain('verified=1')
    expect(where).not.toContain('lstate=Florida')
  })

  it('B2C: from the checkout to the new flow’s filled cart', async () => {
    midWalk(CHECKOUT, 'invite-flow-version:v3,invite-v3-model:b2c', 'invite-v3-flow-b2c', 'xcel-signed-in')
    await userEvent.click(screen.getByRole('button', { name: 'pick xcel-signed-in' }))
    const where = screen.getByTestId('where').textContent!
    expect(where).toMatch(/^\/end-to-end-demo\/cart\?/)
    expect(where).toContain('pkg=premier')
  })
})

describe('Invite Flow V3 — the OCD flows’ checkout after an Atlas log-in', () => {
  for (const id of ['xcel-signed-out', 'xcel-signed-in']) {
    it(`${id}: fills the learner’s details and locks the email`, async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
      try {
        renderAt(
          CHECKOUT,
          `invite-flow-version:v3,invite-v3-model:b2c,invite-v3-flow-b2c:${id},invite-v3-cart:targeted,invite-v3-email-account:atlas`,
        )
        /* The cart answers the partner question on a real walk; here, No. */
        const no = screen.queryByRole('button', { name: /^no$/i })
        if (no) await userEvent.click(no)
        await userEvent.type(within(screen.getByRole('dialog')).getByLabelText(/^Email\s*\*?$/), 'sam@example.com')
        await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
        await userEvent.type(screen.getByLabelText(/^Password/), 'anything')
        await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
        expect(screen.getByRole('dialog', { name: 'Signing you in' })).toBeInTheDocument()
        await act(() => vi.advanceTimersByTimeAsync(LOADING_HANDOFF_MS))
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
        expect(screen.getByDisplayValue('Jordan')).toBeInTheDocument()
        expect(screen.getByDisplayValue('sam@example.com')).toBeDisabled()
        /* Grey says it — no lock icon (2026-11-13). */
        expect(screen.queryByAltText('Locked')).not.toBeInTheDocument()
        /* The phone too, so payment is open — nothing left to fill. */
        expect(screen.getByDisplayValue('555 010 0199')).toBeInTheDocument()
        expect(screen.queryByText(/Complete your student information/)).not.toBeInTheDocument()
      } finally {
        vi.useRealTimers()
      }
    })
  }

  /* B2C's Log in, as Direct Email's: "Welcome back…" and the address in a
     locked Email field, the checkout's grey (2026-11-18). */
  for (const [id, cart] of [
    ['xcel-signed-out', 'targeted'],
    ['xcel-signed-out', 'mixed'],
    ['xcel-signed-in', 'targeted'],
    ['xcel-signed-in', 'mixed'],
  ]) {
    it(`${id}, ${cart}: Log in shows the given address locked under Welcome back`, async () => {
      renderAt(
        CHECKOUT,
        `invite-flow-version:v3,invite-v3-model:b2c,invite-v3-flow-b2c:${id},invite-v3-cart:${cart},invite-v3-email-account:atlas`,
      )
      const no = screen.queryByRole('button', { name: /^no$/i })
      if (no) await userEvent.click(no)
      await userEvent.type(within(screen.getByRole('dialog')).getByLabelText(/^Email\s*\*?$/), 'sam@example.com')
      await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
      const dialog = screen.getByRole('dialog', { name: 'Log in to continue' })
      expect(dialog).toHaveAccessibleDescription('Welcome back! Enter your password.')
      const field = within(dialog).getByLabelText(/^Email\s*\*?$/)
      expect(field).toHaveValue('sam@example.com')
      expect(field).toBeDisabled()
      expect(field.style.background).toBe('var(--color-e2e-form-locked-v3)')
    })
  }

  it('QR Code’s Log in matches: Welcome back, and the address locked', async () => {
    renderAt(CHECKOUT, 'invite-flow-version:v3,invite-v3-model:b2b,invite-v3-flow-b2b:qr,invite-v3-email-account:atlas')
    await userEvent.type(within(screen.getByRole('dialog')).getByLabelText(/^Email\s*\*?$/), 'sam@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
    const dialog = screen.getByRole('dialog', { name: 'Log in to continue' })
    expect(dialog).toHaveAccessibleDescription('Welcome back! Enter your password.')
    const field = within(dialog).getByLabelText(/^Email\s*\*?$/)
    expect(field).toHaveValue('sam@example.com')
    expect(field).toBeDisabled()
  })
})

describe('Invite Flow V3 — signed into XCEL (OCD)', () => {
  const SIGNED_IN = 'invite-flow-version:v3,invite-v3-model:b2c,invite-v3-flow-b2c:xcel-signed-in'
  const base = INVITE_FLOWS_V3.find((f) => f.id === 'xcel-signed-in')!

  it('routes each cart and email to its own walk', () => {
    const none = signedInFlowV3(base, 'none', 'atlas', false)
    expect(verifiesEmailFirst(none)).toBe(false)
    expect(none.base).toBe('xcel-signed-in')

    const atlas = signedInFlowV3(base, 'targeted', 'atlas', true)
    /* Logged in to Atlas: the checkout arrives filled (2026-11-04). */
    expect(emailCheckV3(atlas)).toEqual({ second: 'login', signsIn: false, accountKnown: true })
    expect(emailCheckV3(signedInFlowV3(base, 'targeted', 'no-atlas', true)).accountKnown).toBe(false)
    expect(inviteEndingV3(atlas)).toBe('ready')
    expect(atlas.base).toBe('b2c-guest')

    const noAtlas = signedInFlowV3(base, 'mixed', 'no-atlas', true)
    expect(emailCheckV3(noAtlas).second).toBe('code')
    expect(inviteEndingV3(noAtlas)).toBe('create-password')

    /* Signed in until Checkout signs them out. */
    expect(signedInFlowV3(base, 'targeted', 'atlas', false).base).toBe('xcel-signed-in')
  })

  function cartAt(ff: string) {
    const search = `?ff=${ff}&lstate=Arizona&loa=Health&pkg=premier`
    window.history.replaceState({}, '', `/end-to-end-demo/cart${search}`)
    return render(
      <MemoryRouter initialEntries={[`/end-to-end-demo/cart${search}`]}>
        <AccountProvider>
          <FeatureFlagProvider>
            <Routes>
              <Route path="/end-to-end-demo/cart" element={<XcelCartPage />} />
              <Route path="/end-to-end-demo/checkout" element={<p>Checkout page</p>} />
            </Routes>
            <Where />
          </FeatureFlagProvider>
        </AccountProvider>
      </MemoryRouter>,
    )
  }

  it('shows My Training, not Log In, while signed in', () => {
    cartAt(`${SIGNED_IN},invite-v3-cart:targeted`)
    expect(screen.getByText('My Training')).toBeInTheDocument()
    expect(screen.queryByText('Log In')).not.toBeInTheDocument()
  })

  it('asks the Partner Code question before anything else', () => {
    for (const cart of ['targeted', 'mixed'] as const) {
      const flow = signedInFlowV3(base, cart, 'no-atlas', false)
      expect(flow.screens.slice(0, 2)).toEqual(['cart', 'pc-modal'])
    }
    expect(signedInFlowV3(base, 'none', 'no-atlas', false).screens).toEqual(['cart'])
    expect(signedInFlowV3(base, 'mixed', 'atlas', false).screens).toContain('drop-notice')
    expect(signedInFlowV3(base, 'targeted', 'atlas', false).screens).not.toContain('drop-notice')
  })

  it('keeps both items in a mixed cart until Checkout drops one', () => {
    cartAt(`${SIGNED_IN},invite-v3-cart:mixed`)
    expect(screen.getByText('Arizona Health Pre-licensing Premier')).toBeInTheDocument()
    expect(screen.getByText('New York Life and Health Flashcards')).toBeInTheDocument()
    expect(screen.queryByText(/have been removed from your cart/)).not.toBeInTheDocument()
  })

  it('does nothing on Yes, whatever targeted cart it holds — no code to enter', async () => {
    for (const cart of ['targeted', 'mixed']) {
      const { unmount } = cartAt(`${SIGNED_IN},invite-v3-cart:${cart}`)
      await userEvent.click(screen.getByRole('button', { name: 'Checkout' }))
      await userEvent.click(screen.getByRole('button', { name: /^yes$/i }))
      expect(screen.queryByRole('dialog', { name: 'Enter your Partner Code' })).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: /^yes$/i })).toBeInTheDocument()
      expect(screen.queryByRole('dialog', { name: 'Signing you out' })).not.toBeInTheDocument()
      expect(screen.queryByText('Checkout page')).not.toBeInTheDocument()
      unmount()
    }
  })

  async function answerNo(cart: string) {
    cartAt(`${SIGNED_IN},invite-v3-cart:${cart}`)
    await userEvent.click(screen.getByRole('button', { name: 'Checkout' }))
    expect(screen.getByRole('dialog')).toHaveTextContent('Do you have a Partner Code?')
    await userEvent.click(screen.getByRole('button', { name: /^no$/i }))
  }

  async function expectSignedOutToCheckout() {
    expect(screen.getByRole('dialog', { name: 'Signing you out' })).toHaveTextContent('ongoing platform update')
    /* Held for 4 seconds — still there just before. */
    await act(() => vi.advanceTimersByTimeAsync(SIGNING_OUT_MS - 100))
    expect(screen.getByRole('dialog', { name: 'Signing you out' })).toBeInTheDocument()
    await act(() => vi.advanceTimersByTimeAsync(100))
    expect(screen.getByText('Checkout page')).toBeInTheDocument()
    expect(screen.getByTestId('where').textContent).toContain('signedout=1')
    expect(screen.getByTestId('where').textContent).toContain('partner=no')
  }

  it('signs a targeted cart out on No, then goes to the checkout', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      await answerNo('targeted')
      await expectSignedOutToCheckout()
    } finally {
      vi.useRealTimers()
    }
  })

  it('tells a mixed cart what will be dropped on No, and signs out only if they proceed', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      await answerNo('mixed')
      const notice = screen.getByRole('dialog', { name: /not supported/ })
      expect(notice).toHaveTextContent('New York Life and Health Flashcards')
      /* An ✕ in the corner, no Cancel under the button. */
      expect(within(notice).queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument()
      await userEvent.click(within(notice).getByRole('button', { name: 'Close' }))
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

      await userEvent.click(screen.getByRole('button', { name: 'Checkout' }))
      await userEvent.click(screen.getByRole('button', { name: /^no$/i }))
      await userEvent.click(screen.getByRole('button', { name: 'Proceed to checkout' }))
      await expectSignedOutToCheckout()
    } finally {
      vi.useRealTimers()
    }
  })

  it('ends a cart with nothing targeted at the checkout — Place your order goes nowhere', async () => {
    const ff = `${SIGNED_IN},invite-v3-cart:none,invite-v4-modals:off`
    window.history.replaceState({}, '', `${CHECKOUT}?ff=${ff}`)
    render(
      <MemoryRouter initialEntries={[`${CHECKOUT}?ff=${ff}&lstate=Arizona&loa=Health&pkg=premier`]}>
        <AccountProvider>
          <FeatureFlagProvider>
            <Routes>
              <Route path="/end-to-end-demo/checkout" element={<InvitedCheckoutRoute />} />
            </Routes>
          </FeatureFlagProvider>
        </AccountProvider>
      </MemoryRouter>,
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByText(/This is the email on your XCEL account/)).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }))
    await userEvent.click(screen.getAllByRole('button', { name: /click to fill/i })[0])
    await userEvent.click(screen.getByRole('button', { name: 'Confirm Payment Method' }))
    await userEvent.click(screen.getByRole('button', { name: 'Place your order' }))
    expect(screen.queryByRole('dialog', { name: 'Placing your order' })).not.toBeInTheDocument()
  })

  it('asks a signed-out cart with nothing targeted for its email once — no Re-enter field', async () => {
    const ff = 'invite-flow-version:v3,invite-v3-model:b2c,invite-v3-flow-b2c:xcel-signed-out,invite-v3-cart:none,invite-v4-modals:off'
    window.history.replaceState({}, '', `${CHECKOUT}?ff=${ff}`)
    render(
      <MemoryRouter initialEntries={[`${CHECKOUT}?ff=${ff}&lstate=Arizona&loa=Health&pkg=premier&partner=no`]}>
        <AccountProvider>
          <FeatureFlagProvider>
            <Routes>
              <Route path="/end-to-end-demo/checkout" element={<InvitedCheckoutRoute />} />
            </Routes>
          </FeatureFlagProvider>
        </AccountProvider>
      </MemoryRouter>,
    )
    expect(screen.getByText('Email address')).toBeInTheDocument()
    expect(screen.queryByText('Re-enter email address')).not.toBeInTheDocument()
    expect(screen.queryByText(/Your order confirmation will be sent here|Enter it twice/)).not.toBeInTheDocument()
  })

  it('does nothing at Checkout when nothing is targeted, Atlas or not', async () => {
    for (const account of ['no-atlas', 'atlas']) {
      const { unmount } = cartAt(`${SIGNED_IN},invite-v3-cart:none,invite-v3-email-account:${account}`)
      await userEvent.click(screen.getByRole('button', { name: 'Checkout' }))
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(screen.queryByText('Checkout page')).not.toBeInTheDocument()
      expect(screen.getByTestId('where').textContent).not.toContain('signedout=1')
      unmount()
    }
  })
})
