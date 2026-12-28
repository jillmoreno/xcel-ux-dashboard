import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AccountProvider } from '@/context/AccountContext'
import { FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { InvitedCheckoutRoute } from '@/pages/InviteFlowRoutes'

/**
 * INVITE FLOW V4's MODALS — 2026-12-17, Afsana. `invite-v4-modals` swaps V3's
 * email check for its accessibility-pass copy (`VerifyEmailModalV4`), built
 * from the Revised eCommerce Designs page, Invite & Purchase tab. Rows 01–04:
 * Enter your email, Verify your email, Email verified, Enter your name.
 *
 * What these pin is what the page asks of each row: buttons that stay ON and
 * say what is missing when pressed, focus sent to the first thing to fix,
 * Checking… / Verifying… after the press, "Send new code" in place of
 * "Resend code", and the flag still bringing V3 back when off.
 */

const CHECKOUT = '/end-to-end-demo/checkout'
const QR = 'invite-flow-version:v3,invite-v3-model:b2b,invite-v3-flow-b2b:qr,invite-v3-email-account:no-atlas'
const DIRECT = 'invite-flow-version:v3,invite-v3-model:b2b,invite-v3-flow-b2b:direct-email,invite-v3-email-account:no-atlas'

function renderAt(ff: string) {
  /* `?ff=` is read from `window.location.search`, not the router — set both. */
  window.history.replaceState({}, '', `${CHECKOUT}?ff=${ff}`)
  return render(
    <MemoryRouter initialEntries={[`${CHECKOUT}?ff=${ff}`]}>
      <AccountProvider>
        <FeatureFlagProvider>
          <Routes>
            <Route path={CHECKOUT} element={<InvitedCheckoutRoute />} />
          </Routes>
        </FeatureFlagProvider>
      </AccountProvider>
    </MemoryRouter>,
  )
}

/* The checkout behind has its own Email field and Continue — ask the dialog. */
const emailDialog = () => screen.getByRole('dialog', { name: 'Enter your email to continue' })
const emailField = () => within(emailDialog()).getByLabelText('Email')
const emailDialogButton = (name: string) => within(emailDialog()).getByRole('button', { name })

afterEach(() => {
  vi.useRealTimers()
})

/** Through row 01 with a valid address, past Checking…, onto the code. */
async function toCodeStep(user: ReturnType<typeof userEvent.setup>) {
  await user.type(emailField(), 'jordan@example.com')
  await user.click(emailDialogButton('Continue'))
  await act(() => vi.advanceTimersByTimeAsync(1500))
  return screen.getByRole('dialog', { name: 'Verify your email' })
}

describe('Invite modals V4 — the switch', () => {
  it('draws the V4 copy by default on this branch, and V3’s own with the flag off', () => {
    const { unmount } = renderAt(QR)
    const v4 = emailDialogButton('Continue')
    expect(v4).toHaveClass('cre-inv4-cta')
    expect(v4).toBeEnabled()
    unmount()

    renderAt(`${QR},invite-v4-modals:off`)
    const v3 = emailDialogButton('Continue')
    expect(v3).toHaveClass('cre-xcel-btn')
    expect(v3).toBeDisabled()
  })
})

describe('Invite modals V4 — the logo', () => {
  const logos = () => screen.getAllByAltText('XCEL Insurance Training by Colibri').map((i) => i.getAttribute('src'))
  it('is the new one on the modal and the checkout behind, and the old one on both with the flag off', () => {
    const { unmount } = renderAt(QR)
    expect(logos()).toEqual(['/brand/xcel-logo-new.svg', '/brand/xcel-logo-new.svg'])
    unmount()

    renderAt(`${QR},invite-v4-modals:off`)
    expect(logos()).toEqual(['/brand/xcel-logo.webp', '/brand/xcel-logo.webp'])
  })
})

describe('Invite modals V4 — row 01, Enter your email to continue', () => {
  it('keeps Continue on, and says what is missing when it is pressed', async () => {
    const user = userEvent.setup()
    renderAt(QR)
    const field = emailField()
    await user.click(emailDialogButton('Continue'))
    expect(screen.getByText('Enter your email address.')).toBeInTheDocument()
    expect(field).toHaveAttribute('aria-invalid', 'true')
    expect(field).toHaveAccessibleDescription('Enter your email address.')
    expect(field).toHaveFocus()

    await user.type(field, 'jordan@')
    /* Nothing is judged while typing — only on the press. */
    expect(screen.getByText('Enter your email address.')).toBeInTheDocument()
    await user.click(emailDialogButton('Continue'))
    expect(screen.getByText('Please enter a valid email address.')).toBeInTheDocument()

    /* A valid address clears it as it is typed. */
    await user.type(field, 'example.com')
    expect(screen.queryByText('Please enter a valid email address.')).not.toBeInTheDocument()
    expect(field).not.toHaveAttribute('aria-invalid')
  })

  it('shows Checking… with the field read-only, then opens Verify your email', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    renderAt(QR)
    await user.type(emailField(), 'jordan@example.com')
    await user.click(emailDialogButton('Continue'))
    const busy = emailDialogButton('Checking…')
    expect(busy).toHaveAttribute('aria-busy', 'true')
    expect(busy).toBeDisabled()
    expect(emailField()).toHaveAttribute('readonly')
    await act(() => vi.advanceTimersByTimeAsync(1500))
    expect(screen.getByRole('dialog', { name: 'Verify your email' })).toBeInTheDocument()
  })

  it('opens Direct Email with the invited address read-only', () => {
    renderAt(DIRECT)
    const field = emailField()
    expect(field).toHaveValue('jordan.navarro@gmail.com')
    expect(field).toHaveAttribute('readonly')
  })

  it('draws no asterisk and no grey rule, in Open Sans', () => {
    renderAt(QR)
    const dialog = screen.getByRole('dialog', { name: 'Enter your email to continue' })
    expect(within(dialog).queryByText('*')).not.toBeInTheDocument()
    expect(dialog.querySelector('[aria-hidden][style*="22%"]')).toBeNull()
    expect(within(dialog).getByRole('heading', { name: 'Enter your email to continue' }).getAttribute('style')).toContain(
      'var(--font-body)',
    )
  })
})

describe('Invite modals V4 — row 02, Verify your email', () => {
  it('says the new lead, with the address bold, and counts down to Send new code', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    renderAt(QR)
    const dialog = await toCodeStep(user)
    expect(dialog).toHaveAccessibleDescription(
      'To verify your email address, enter the 6-digit code we sent to jordan@example.com. Be sure to check your spam or junk folders. This code will expire in 10 minutes.',
    )
    expect(within(dialog).getByText('jordan@example.com').tagName).toBe('STRONG')
    expect(within(dialog).getByRole('timer')).toHaveTextContent(/^Send new code in \d+:\d\d$/)
    expect(within(dialog).queryByText(/Resend code/)).not.toBeInTheDocument()

    for (let i = 0; i < 600; i++) await act(() => vi.advanceTimersByTimeAsync(1000))
    expect(within(dialog).getByRole('button', { name: 'Send new code' })).toBeInTheDocument()
    expect(within(dialog).getByText('You can now send a new code.')).toBeInTheDocument()
  })

  it('keeps Confirm on: a short code says “Enter all 6 digits.” and focuses the first empty box', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    renderAt(QR)
    const dialog = await toCodeStep(user)
    await user.type(within(dialog).getByLabelText('Digit 1 of 6'), '482')
    await user.click(within(dialog).getByRole('button', { name: 'Confirm' }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Enter all 6 digits.')
    expect(within(dialog).getByLabelText('Digit 4 of 6')).toHaveFocus()
    expect(within(dialog).getByLabelText('Digit 1 of 6')).toHaveAttribute('aria-invalid', 'true')
  })

  it('offers “Code expired? Send new code” at once for an expired code, and a banner once sent', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    renderAt(QR)
    const dialog = await toCodeStep(user)
    await user.type(within(dialog).getByLabelText('Digit 1 of 6'), '999999')
    await user.click(within(dialog).getByRole('button', { name: 'Confirm' }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent('The code has expired. Request another code. 4 attempts left.')
    expect(within(dialog).getByText('Code expired?')).toBeInTheDocument()
    expect(within(dialog).queryByRole('timer')).not.toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Send new code' }))
    expect(within(dialog).getByText('A new code has been sent.')).toBeInTheDocument()
    expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument()
    expect(within(dialog).getByText('Didn’t receive the code?')).toBeInTheDocument()
    expect(within(dialog).getByRole('timer')).toHaveTextContent('Send new code in 10:00')
    expect(within(dialog).getByLabelText('Digit 1 of 6')).toHaveValue('')
    expect(within(dialog).getByLabelText('Digit 1 of 6')).toHaveFocus()
  })

  it('replaces the old code when a new one is typed over it, wherever the caret is', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    renderAt(QR)
    const dialog = await toCodeStep(user)
    const boxes = within(dialog).getAllByRole<HTMLInputElement>('textbox')
    const code = () => boxes.map((b) => b.value).join('')
    await user.click(boxes[0])
    await user.keyboard('999999')
    await user.click(within(dialog).getByRole('button', { name: 'Confirm' }))

    /* The caret beside the old digit, as a click on the focused box leaves it. */
    boxes[0].setSelectionRange(1, 1)
    await user.keyboard('123456')
    expect(code()).toBe('123456')

    /* A digit that matches the one already there still moves on. */
    await user.click(boxes[0])
    await user.keyboard('193556')
    expect(code()).toBe('193556')
  })

  it('shows Verifying… with the boxes read-only, then Email verified takes focus (row 03)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    renderAt(QR)
    const dialog = await toCodeStep(user)
    await user.type(within(dialog).getByLabelText('Digit 1 of 6'), '482913')
    await user.click(within(dialog).getByRole('button', { name: 'Confirm' }))
    expect(within(dialog).getByRole('button', { name: 'Verifying…' })).toHaveAttribute('aria-busy', 'true')
    expect(within(dialog).getByLabelText('Digit 1 of 6')).toHaveAttribute('readonly')
    await act(() => vi.advanceTimersByTimeAsync(1500))
    const verified = screen.getByRole('dialog', { name: 'Email verified' })
    expect(verified).toHaveFocus()
  })
})

describe('Invite modals V4 — row 04, Enter your name to continue', () => {
  async function toNameStep(user: ReturnType<typeof userEvent.setup>) {
    const dialog = await toCodeStep(user)
    await user.type(within(dialog).getByLabelText('Digit 1 of 6'), '482913')
    await user.click(within(dialog).getByRole('button', { name: 'Confirm' }))
    await act(() => vi.advanceTimersByTimeAsync(1500))
    await act(() => vi.advanceTimersByTimeAsync(2500))
    return screen.getByRole('dialog', { name: 'Enter your name to continue' })
  }

  it('asks for the legal name, with the government-issued ID banner and no placeholders', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    renderAt(QR)
    const dialog = await toNameStep(user)
    expect(dialog).toHaveAccessibleDescription(
      'Your email is verified. Next, add your legal name to continue to checkout. Enter your name exactly as it appears on your government-issued ID. This is used for your official course records.',
    )
    expect(within(dialog).getByLabelText('Legal first name')).not.toHaveAttribute('placeholder')
    expect(within(dialog).getByLabelText('Legal last name')).not.toHaveAttribute('placeholder')
  })

  it('marks each empty name on Continue, focuses the first, and clears as it is typed', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    renderAt(QR)
    const dialog = await toNameStep(user)
    const first = within(dialog).getByLabelText('Legal first name')
    const last = within(dialog).getByLabelText('Legal last name')

    await user.click(within(dialog).getByRole('button', { name: 'Continue' }))
    expect(first).toHaveAccessibleDescription('Enter your legal first name.')
    expect(last).toHaveAccessibleDescription('Enter your legal last name.')
    expect(first).toHaveFocus()

    await user.type(first, 'Jordan')
    expect(first).not.toHaveAttribute('aria-invalid')
    await user.click(within(dialog).getByRole('button', { name: 'Continue' }))
    expect(last).toHaveAttribute('aria-invalid', 'true')
    expect(last).toHaveFocus()

    await user.type(last, 'Navarro')
    await user.click(within(dialog).getByRole('button', { name: 'Continue' }))
    expect(screen.queryByRole('dialog', { name: 'Enter your name to continue' })).not.toBeInTheDocument()
  })
})

describe('Invite modals V4 — the valid-email badge', () => {
  const badge = () => emailDialog().querySelector('[data-valid-email]')
  it('shows while the format is right, and says so', async () => {
    const user = userEvent.setup()
    renderAt(QR)
    await user.type(emailField(), 'jordan@example')
    expect(badge()).toBeNull()
    await user.type(emailField(), '.com')
    expect(badge()).not.toBeNull()
    expect(within(emailDialog()).getByRole('status')).toHaveTextContent('Valid email format')
    await user.clear(emailField())
    expect(badge()).toBeNull()
  })

  it('is not on the address an invitation supplied', () => {
    renderAt(DIRECT)
    expect(emailField()).toHaveValue('jordan.navarro@gmail.com')
    expect(badge()).toBeNull()
  })
})

describe('Invite modals V4 — Direct Email', () => {
  it('goes from the email straight to the name, with no code and the same words', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    renderAt(DIRECT)
    await user.click(emailDialogButton('Continue'))
    await act(() => vi.advanceTimersByTimeAsync(1500))
    expect(screen.queryByRole('dialog', { name: 'Verify your email' })).not.toBeInTheDocument()
    const name = screen.getByRole('dialog', { name: 'Enter your name to continue' })
    expect(name).toHaveTextContent('Your email is verified. Next, add your legal name to continue to checkout.')
    expect(within(name).getByLabelText('Legal first name')).toHaveFocus()
    await user.type(within(name).getByLabelText('Legal first name'), 'Sam')
    await user.type(within(name).getByLabelText('Legal last name'), 'Lee')
    await user.click(within(name).getByRole('button', { name: 'Continue' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getAllByDisplayValue('Sam')[0]).toHaveAttribute('readonly')
    expect(screen.getByText('This is the address you verified. Your account will be created with it.')).toBeInTheDocument()
  })

  it('still logs in when the address has an Atlas account', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    renderAt(DIRECT.replace('no-atlas', 'atlas'))
    await user.click(emailDialogButton('Continue'))
    await act(() => vi.advanceTimersByTimeAsync(1500))
    expect(screen.getByRole('dialog', { name: 'Log in to continue' })).toBeInTheDocument()
  })
})

describe('Invite modals V4 — the ✕', () => {
  it('is drawn on the email and code steps and does nothing yet; V3 has none', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const { unmount } = renderAt(QR)
    await user.click(emailDialogButton('Close'))
    await user.keyboard('{Escape}')
    expect(emailDialog()).toBeInTheDocument()
    const code = await toCodeStep(user)
    await user.click(within(code).getByRole('button', { name: 'Close' }))
    expect(code).toBeInTheDocument()
    unmount()
    renderAt(`${QR},invite-v4-modals:off`)
    expect(within(emailDialog()).queryByRole('button', { name: 'Close' })).not.toBeInTheDocument()
  })
})
