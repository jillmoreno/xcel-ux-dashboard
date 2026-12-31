import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AccountProvider } from '@/context/AccountContext'
import { FeatureFlagProvider } from '@/context/FeatureFlagContext'
import {
  InvitedCheckoutRoute,
  InvitedConfirmationRoute,
  InvitedProductDetailRoute,
} from '@/pages/InviteFlowRoutes'
import { ResetPasswordPageV3 } from '@/pages/ResetPasswordPageV3'
import { CourseChoiceDialogV4 } from '@/components/e2e/CourseChoiceV4'
import { LoadingDialogV4 } from '@/components/e2e/LoadingDialogV4'
import { PartnerCodeAskModalV4, SigningOutDialogV4, UnsupportedItemDialogV4 } from '@/components/e2e/XcelModalsV4'
import { PartnerHeader } from '@/components/e2e/PartnerHeader'

/**
 * INVITE FLOW V4's MODALS, ROWS 05–16 — 2026-12-23, Afsana. The rest of the
 * Invite & Purchase tab (rows 01–04 are `InviteModalsV4.test.tsx`): Placing
 * your order, the last step, Log in and its reset steps, the state and line of
 * authority picker, and the cart's three modals.
 */

const CHECKOUT = '/end-to-end-demo/checkout'
const PRODUCT = '/end-to-end-demo'
const CONFIRMATION = '/end-to-end-demo/confirmation'
const NEW = 'invite-flow-version:v3,invite-v3-model:b2b,invite-v3-flow-b2b:qr,invite-v3-email-account:no-atlas'
const HAS_ATLAS = 'invite-flow-version:v3,invite-v3-model:b2b,invite-v3-flow-b2b:qr,invite-v3-email-account:atlas'

function renderAt(path: string, ff: string) {
  /* `?ff=` is read from `window.location.search`, not the router — set both. */
  window.history.replaceState({}, '', `${path}?ff=${ff}`)
  return render(
    <MemoryRouter initialEntries={[`${path}?ff=${ff}`]}>
      <AccountProvider>
        <FeatureFlagProvider>
          <Routes>
            <Route path={PRODUCT} element={<InvitedProductDetailRoute />} />
            <Route path={CHECKOUT} element={<InvitedCheckoutRoute />} />
            <Route path={CONFIRMATION} element={<InvitedConfirmationRoute />} />
          </Routes>
        </FeatureFlagProvider>
      </AccountProvider>
    </MemoryRouter>,
  )
}

const tick = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))
/* Timers chained through a re-render (a countdown) need a render per step. */
const seconds = async (n: number) => {
  for (let i = 0; i < n; i++) await tick(1000)
}
let user: ReturnType<typeof userEvent.setup>

beforeEach(() => {
  sessionStorage.clear()
  vi.useFakeTimers({ shouldAdvanceTime: true })
  user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
})
afterEach(() => vi.useRealTimers())

async function toLogin() {
  renderAt(CHECKOUT, HAS_ATLAS)
  const first = screen.getByRole('dialog', { name: 'Enter your email to continue' })
  await user.type(within(first).getByLabelText('Email'), 'jordan@example.com')
  await user.click(within(first).getByRole('button', { name: 'Continue' }))
  await tick(1500)
  return within(screen.getByRole('dialog', { name: 'Log in to continue' }))
}
const dialog = (name: string) => within(screen.getByRole('dialog', { name }))

describe('row 08 — Log in to continue', () => {
  it('opens on Password, with the email read-only and no asterisks', async () => {
    const d = await toLogin()
    expect(d.getByLabelText('Password')).toHaveFocus()
    expect(d.getByLabelText('Email')).toHaveAttribute('readonly')
    expect(d.queryByText('*')).not.toBeInTheDocument()
    expect(d.getByRole('link', { name: /Contact us/ })).toHaveAttribute('href', 'https://www.xcelsolutions.com/contact-us')
  })

  it('keeps Log in on, and asks for a password when there is none', async () => {
    const d = await toLogin()
    await user.click(d.getByRole('button', { name: 'Log in' }))
    const field = d.getByLabelText('Password')
    expect(field).toHaveAccessibleDescription('Enter your password.')
    expect(field).toHaveFocus()
    await user.type(field, 'x')
    expect(field).not.toHaveAttribute('aria-invalid')
  })

  it('counts wrong passwords down, then locks the account for 15 minutes', async () => {
    const d = await toLogin()
    const logIn = d.getByRole('button', { name: 'Log in' })
    await user.type(d.getByLabelText('Password'), 'wrong')
    for (const left of [4, 3, 2]) {
      await user.click(logIn)
      expect(d.getByRole('alert')).toHaveTextContent(`${left} of 5 attempts remaining.Check your credentials and try again.`)
    }
    /* An alert, not a field error: the field keeps its normal edge. */
    expect(d.getByLabelText('Password')).not.toHaveAttribute('aria-invalid')
    await user.click(logIn)
    expect(d.getByRole('alert')).toHaveTextContent('Last attempt before lockout.')
    await user.click(logIn)
    expect(d.getByRole('alert')).toHaveTextContent('Account temporarily locked')
    expect(logIn).toBeDisabled()
    expect(logIn).toHaveAccessibleDescription(/try again in 15 minutes/)
    await tick(15 * 60 * 1000)
    expect(logIn).toBeEnabled()
    expect(d.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('says Logging in… on the button, then opens the checkout with no Signing you in after it', async () => {
    const d = await toLogin()
    await user.type(d.getByLabelText('Password'), 'Navarro#2026')
    await user.click(d.getByRole('button', { name: 'Log in' }))
    expect(d.getByRole('button', { name: 'Logging in…' })).toHaveAttribute('aria-busy', 'true')
    expect(d.getByLabelText('Password')).toHaveAttribute('readonly')
    await tick(2600)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows and hides the password, and warns while Caps Lock is on', async () => {
    const d = await toLogin()
    const field = d.getByLabelText('Password')
    await user.click(d.getByRole('button', { name: 'Show password' }))
    expect(field).toHaveAttribute('type', 'text')
    expect(d.getByRole('button', { name: 'Hide password' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.keyDown(field, { key: 'A', modifierCapsLock: true })
    expect(d.getByText('Caps Lock is on')).toBeInTheDocument()
    fireEvent.blur(field)
    expect(d.queryByText('Caps Lock is on')).not.toBeInTheDocument()
  })
})

describe('rows 09 and 10 — the reset steps', () => {
  it('sends to the address already given, waits, resends, and comes back to Forgot password?', async () => {
    const d = await toLogin()
    await user.click(d.getByRole('button', { name: 'Forgot password?' }))
    const ask = dialog('Reset your password')
    expect(ask.getByRole('heading')).toHaveFocus()
    expect(ask.getByLabelText('Email')).toHaveValue('jordan@example.com')
    expect(ask.getByLabelText('Email')).toHaveAttribute('readonly')
    await user.click(ask.getByRole('button', { name: 'Send reset link' }))
    expect(ask.getByRole('button', { name: 'Sending…' })).toBeDisabled()
    expect(ask.getByRole('button', { name: 'Back to log in' })).toBeDisabled()
    await tick(2300)

    const sent = dialog('Check your email')
    expect(sent.getByRole('heading')).toHaveFocus()
    expect(sent.getByRole('button', { name: 'Resend link' })).toBeDisabled()
    expect(sent.getByRole('timer')).toHaveTextContent(/You can resend the link in 0:(30|29)/)
    await seconds(31)
    expect(sent.getByRole('status')).toHaveTextContent('You can now resend the link.')
    await user.click(sent.getByRole('button', { name: 'Resend link' }))
    expect(sent.getByRole('button', { name: 'Sending…' })).toBeDisabled()
    await tick(1300)
    expect(sent.getAllByText('A new link has been sent.')).toHaveLength(2)
    expect(sent.getByRole('button', { name: 'Resend link' })).toBeDisabled()

    await user.click(sent.getByRole('button', { name: 'Back to log in' }))
    expect(dialog('Log in to continue').getByRole('button', { name: 'Forgot password?' })).toHaveFocus()
  })
})

describe('Reset · 01 — the Reset your password page', () => {
  const open = () => {
    const path = '/end-to-end-demo/reset-password'
    window.history.replaceState({}, '', `${path}?ff=${HAS_ATLAS}`)
    render(
      <MemoryRouter initialEntries={[`${path}?email=jordan@example.com`]}>
        <AccountProvider>
          <FeatureFlagProvider>
            <ResetPasswordPageV3 />
          </FeatureFlagProvider>
        </AccountProvider>
      </MemoryRouter>,
    )
    return {
      password: screen.getByLabelText('New password'),
      confirm: screen.getByLabelText('Confirm new password'),
      reset: screen.getByRole('button', { name: 'Reset password' }),
    }
  }

  it('has no header strip and no grey rule: the logo is in the card', () => {
    open()
    expect(screen.queryByRole('banner')).not.toBeInTheDocument()
    const card = within(screen.getByRole('region', { name: 'Reset your password' }))
    expect(card.getByAltText('XCEL Insurance Training by Colibri')).toBeInTheDocument()
    expect(card.getByRole('heading').nextElementSibling).toHaveTextContent(
      'Create a new password for jordan@example.com.',
    )
  })

  it('stays on, and says what to fix when pressed too early', async () => {
    const { password, confirm, reset } = open()
    expect(reset).toBeEnabled()
    await user.click(reset)
    expect(password).toHaveFocus()
    expect(password).toHaveAccessibleDescription(/Password is required\./)
    expect(confirm).toHaveAccessibleDescription('Please confirm your new password.')

    await user.type(confirm, 'N')
    expect(confirm).not.toHaveAttribute('aria-invalid')
    await user.type(password, 'Navarro')
    expect(password).not.toHaveAttribute('aria-invalid')
    await user.click(reset)
    expect(password).toHaveFocus()
    /* The red edge alone: no line for a missed rule (2026-12-23). */
    expect(password).toHaveAttribute('aria-invalid', 'true')
    expect(screen.queryByText(/meets all the requirements/)).not.toBeInTheDocument()

    await user.type(password, '#2027')
    expect(password).not.toHaveAttribute('aria-invalid')
    /* Nothing about the mismatch until the button is pressed. */
    expect(screen.queryByText('Passwords do not match.')).not.toBeInTheDocument()
    await user.click(reset)
    expect(confirm).toHaveFocus()
    expect(confirm).toHaveAccessibleDescription('Passwords do not match.')
    await user.type(confirm, 'avarro#2027')
    expect(confirm).not.toHaveAttribute('aria-invalid')
  })

  it('says Resetting…, then Password reset, with focus on the line', async () => {
    const { password, confirm, reset } = open()
    await user.type(password, 'Navarro#2027')
    await user.type(confirm, 'Navarro#2027')
    await user.click(reset)
    expect(screen.getByRole('button', { name: 'Resetting…' })).toBeDisabled()
    expect(password).toHaveAttribute('readonly')
    expect(confirm).toHaveAttribute('readonly')
    await tick(2300)
    expect(screen.getByRole('heading', { name: 'Your password has been successfully reset!' })).toHaveFocus()
  })
})

describe('rows 05 and 07 — the loading dialogs', () => {
  it('takes focus and reads its line once', async () => {
    render(<LoadingDialogV4 message="Placing your order" />)
    const d = screen.getByRole('dialog', { name: 'Placing your order' })
    expect(d).toHaveFocus()
    expect(within(d).getByRole('status')).toBeEmptyDOMElement()
    await tick(200)
    expect(within(d).getByRole('status')).toHaveTextContent('Placing your order…')
  })
})

describe('row 06 — Finish setting up your account', () => {
  it('keeps Confirm on, says what to fix one field at a time, and opens Setting up your account', async () => {
    renderAt(CONFIRMATION, NEW)
    const confirm = screen.getByRole('button', { name: 'Confirm' })
    const password = screen.getByLabelText('Password')
    const again = screen.getByLabelText('Confirm password')
    await user.click(confirm)
    expect(screen.getByText('Enter a password.')).toBeInTheDocument()
    expect(password).toHaveFocus()

    await user.type(password, 'jordan2026')
    await user.click(confirm)
    /* The red edge alone: no line for a missed rule (2026-12-23). */
    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.queryByText(/meets all the requirements/)).not.toBeInTheDocument()

    await user.clear(password)
    await user.type(password, 'Navarro2026!')
    expect(password).not.toHaveAttribute('aria-invalid')
    await user.click(confirm)
    expect(again).toHaveAccessibleDescription('Re-enter your password.')
    await user.type(again, 'Navarro2025!')
    /* Nothing is judged while typing — only on the press. */
    expect(screen.queryByText('Passwords do not match.')).not.toBeInTheDocument()
    await user.click(confirm)
    expect(again).toHaveAccessibleDescription('Passwords do not match.')
    expect(again).toHaveFocus()
    await user.clear(again)
    await user.type(again, 'Navarro2026!')
    expect(again).not.toHaveAttribute('aria-invalid')
    await user.click(confirm)
    expect(screen.getByRole('dialog', { name: 'Setting up your account' })).toHaveFocus()
  })

  it('is Start learning for a learner who has an account (06b)', async () => {
    renderAt(CONFIRMATION, HAS_ATLAS)
    expect(screen.getByRole('heading', { name: 'Start learning' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Start Course' }))
    expect(screen.getByRole('dialog', { name: 'Setting up your account' })).toBeInTheDocument()
  })

  it('is V3’s own card with the flag off', () => {
    renderAt(CONFIRMATION, `${NEW},invite-v4-modals:off`)
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled()
  })
})

describe('row 13 — the state and line of authority card on the page', () => {
  it('says both things that are missing at once, with the list shut and focus in State', async () => {
    /* Eric's product page measures text jsdom cannot, so V3's own follows. */
    renderAt(PRODUCT, `${NEW},invite-v3-eric-pdp:off`)
    const state = screen.getByRole('combobox', { name: 'State' })
    expect(state).toHaveAttribute('placeholder', 'Start typing a state')
    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    expect(state).toHaveAccessibleDescription('Choose a state from the list.')
    expect(screen.getByRole('radiogroup')).toHaveAccessibleDescription('Choose a line of authority.')
    expect(state).toHaveFocus()
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()

    await user.type(state, 'Flo')
    await user.click(screen.getByRole('option', { name: 'Florida' }))
    expect(state).toHaveValue('Florida')
    expect(state).not.toHaveAttribute('aria-invalid')
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    const first = screen.getByRole('radio', { name: 'Life and Health' })
    expect(first).toHaveFocus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('radio', { name: 'Life' })).toBeChecked()
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.queryByRole('heading', { name: 'Select your state and line of authority' })).not.toBeInTheDocument()
  })
})

describe('row 12 — the same card as a modal', () => {
  const open = () => {
    const onChoose = vi.fn()
    const onCancel = vi.fn()
    render(
      <CourseChoiceDialogV4
        initial={{ state: 'California', lineOfAuthority: 'Life and Health' }}
        onChoose={onChoose}
        onCancel={onCancel}
      />,
    )
    return { onChoose, onCancel }
  }

  it('takes focus on the current course, and Tab goes State, the i, the pills once, Continue, ✕ and round again', async () => {
    const { onChoose } = open()
    expect(screen.getByRole('dialog', { name: 'Select your state and line of authority' })).toHaveFocus()
    const stops = [
      screen.getByRole('combobox', { name: 'State' }),
      screen.getByRole('button', { name: 'What is a line of authority?' }),
      screen.getByRole('radio', { name: 'Life and Health' }),
      screen.getByRole('button', { name: 'Continue' }),
      screen.getByRole('button', { name: 'Close' }),
      screen.getByRole('combobox', { name: 'State' }),
    ]
    for (const stop of stops) {
      await user.tab()
      expect(stop).toHaveFocus()
    }
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    expect(onChoose).toHaveBeenCalledWith('California', 'Life and Health')
  })

  it('Escape closes the tip or the list first, and the modal only after', async () => {
    const { onCancel } = open()
    const help = screen.getByRole('button', { name: 'What is a line of authority?' })
    await user.click(help)
    expect(screen.getByRole('tooltip')).toBeVisible()
    expect(help).toHaveAccessibleDescription(/the type of insurance your license will let you sell/)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    await user.click(screen.getByRole('combobox', { name: 'State' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(onCancel).not.toHaveBeenCalled()
    await user.keyboard('{Escape}')
    expect(onCancel).toHaveBeenCalledOnce()
  })
})

describe('rows 14, 15 and 16 — the cart’s modals', () => {
  it('Partner Code takes focus, is read with its note, and closes without an answer', async () => {
    const onAnswer = vi.fn()
    const onClose = vi.fn()
    render(<PartnerCodeAskModalV4 onAnswer={onAnswer} onClose={onClose} />)
    const d = screen.getByRole('dialog', { name: 'Do you have a Partner Code?' })
    expect(d).toHaveFocus()
    expect(d).toHaveAccessibleDescription(/^Partner Code, previously known as a Discount Code/)
    await user.click(screen.getByRole('button', { name: 'No' }))
    expect(onAnswer).toHaveBeenCalledWith('no')
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('the unsupported item is read with the title', async () => {
    const onProceed = vi.fn()
    render(<UnsupportedItemDialogV4 items={['New York Life and Health Flashcards']} onProceed={onProceed} onCancel={() => {}} />)
    const d = screen.getByRole('dialog', { name: '1 item in your cart is not supported' })
    expect(d).toHaveFocus()
    expect(d).toHaveAccessibleDescription(
      /^To support an ongoing platform update, the following will be removed from your cart if you proceed: New York Life and Health Flashcards/,
    )
    await user.click(screen.getByRole('button', { name: 'Proceed' }))
    expect(onProceed).toHaveBeenCalledOnce()
  })

  it('Signing you out has no way out, and says why', () => {
    render(<SigningOutDialogV4 />)
    const d = screen.getByRole('dialog', { name: 'Signing you out' })
    expect(d).toHaveFocus()
    expect(d).toHaveAccessibleDescription('To support an ongoing platform update, we need to sign you out.')
    expect(within(d).queryByRole('button')).not.toBeInTheDocument()
  })
})

describe('the new logo on the shared header', () => {
  const src = (ff: string) => {
    window.history.replaceState({}, '', `/?ff=${ff}`)
    const { unmount } = render(
      <AccountProvider>
        <FeatureFlagProvider>
          <PartnerHeader />
        </FeatureFlagProvider>
      </AccountProvider>,
    )
    const at = screen.getByAltText('XCEL Insurance Training by Colibri').getAttribute('src')
    unmount()
    return at
  }
  it('is V3’s only — V1 and V2 keep the old one', () => {
    expect(src('invite-flow-version:v3')).toBe('/brand/xcel-logo-new.svg')
    expect(src('invite-flow-version:v2')).toBe('/brand/xcel-logo.webp')
    expect(src('invite-flow-version:v3,invite-v4-modals:off')).toBe('/brand/xcel-logo.webp')
  })

  /* 2026-12-30, Afsana: no "Sunrise Bank | Official Partner of", the logo on the left. */
  it('is alone and on the left in V4; the others keep the partner lockup on the right', () => {
    const header = (ff: string) => {
      window.history.replaceState({}, '', `/?ff=${ff}`)
      const { unmount } = render(
        <AccountProvider>
          <FeatureFlagProvider>
            <PartnerHeader />
          </FeatureFlagProvider>
        </AccountProvider>,
      )
      const el = screen.getByRole('banner')
      const at = { text: el.textContent, side: el.style.justifyContent }
      unmount()
      return at
    }
    expect(header('invite-flow-version:v3,invite-v4-modals:on')).toEqual({ text: '', side: 'flex-start' })
    for (const ff of ['invite-flow-version:v2', 'invite-flow-version:v3,invite-v4-modals:off']) {
      expect(header(ff).text).toContain('Official Partner of')
      expect(header(ff).side).toBe('flex-end')
    }
  })
})
