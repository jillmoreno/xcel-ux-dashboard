import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { FeatureFlagProvider, useFeatureFlags } from '@/context/FeatureFlagContext'
import { AccountDetailsEditPanel } from '@/components/account/profile/AccountDetailsEditPanel'

/**
 * KEYCLOAK'S CHANGE PASSWORD — 2026-11-12, Afsana. Update Password on the Edit
 * Account Details sheet embeds Keycloak's widget as the sheet's step, with the
 * invite flow's strength bar and rules under New Password.
 */

const EMAIL = 'learner@example.com'

function Flags({ set }: { set: Record<string, { enabled?: boolean; variant?: string }> }) {
  const { setEnabled, setVariant } = useFeatureFlags()
  useEffect(() => {
    for (const [key, v] of Object.entries(set)) {
      if (v.enabled != null) setEnabled(key, v.enabled)
      if (v.variant != null) setVariant(key, v.variant)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on mount
  }, [])
  return null
}

/* Open until it is closed, as on the Profile page, so "closes" is observable. */
function Panel() {
  const [open, setOpen] = useState(true)
  return (
    <AccountDetailsEditPanel open={open} onClose={() => setOpen(false)} currentEmail={EMAIL} onEmailSaved={() => {}} />
  )
}

function renderPanel(set: Record<string, { enabled?: boolean; variant?: string }> = {}) {
  return render(
    <MemoryRouter>
      <FeatureFlagProvider>
        <Flags set={set} />
        <Panel />
      </FeatureFlagProvider>
    </MemoryRouter>,
  )
}

function fill(current: string, next: string, confirm: string) {
  fireEvent.change(screen.getByLabelText('Current Password'), { target: { value: current } })
  fireEvent.change(screen.getByLabelText('New Password'), { target: { value: next } })
  fireEvent.change(screen.getByLabelText('Confirm New Password'), { target: { value: confirm } })
}

const save = () => screen.getByRole('button', { name: 'Save Password' }) as HTMLButtonElement

afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe('Keycloak change password', () => {
  it('embeds the widget as the sheet\'s step, with no heading of its own', () => {
    renderPanel()
    fireEvent.click(screen.getByText('Update Password'))
    expect(screen.queryByRole('dialog', { name: 'Change Password' })).toBeNull()
    /* The sheet's title names the step; the widget adds no heading of its own. */
    expect(screen.getByRole('heading', { name: 'Update Password' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Change Password' })).toBeNull()
    expect(screen.getByText(/Enter your current password and create a new one that meets the requirements below/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Back to Edit Account Details' })).toBeTruthy()
    expect(screen.getByRole('meter', { name: 'Password strength' })).toBeTruthy()
    expect(screen.getByText('Password must:')).toBeTruthy()
    expect(screen.queryByText('Password Requirements')).toBeNull()
    expect(screen.getByRole('button', { name: 'Forgot password?' })).toBeTruthy()
  })

  it('puts Cancel first and Save Password second', () => {
    renderPanel()
    fireEvent.click(screen.getByText('Update Password'))
    const footer = save().closest('footer') as HTMLElement
    const labels = Array.from(footer.querySelectorAll('button')).map((b) => b.textContent)
    expect(labels).toEqual(['Cancel', 'Save Password'])
    expect(screen.queryByRole('button', { name: 'Change Password' })).toBeNull()
  })

  it('has no Update Email Address on the chooser — Update Password is the one row', () => {
    renderPanel()
    expect(screen.getByText('Update Password')).toBeTruthy()
    expect(screen.queryByText('Update Email Address')).toBeNull()
  })

  it('Update Email Address puts Cancel first and Save Email second (Keycloak off, where the row still is)', () => {
    renderPanel({ 'account-keycloak-change-password': { enabled: false } })
    fireEvent.click(screen.getByText('Update Email Address'))
    const footer = screen.getByRole('button', { name: 'Save Email' }).closest('footer') as HTMLElement
    const labels = Array.from(footer.querySelectorAll('button')).map((b) => b.textContent)
    expect(labels).toEqual(['Cancel', 'Save Email'])
  })

  /* 2026-12-18, Afsana: "save changes should be in its active state". Save
     Password is never greyed out; a click on a form that is not ready saves
     nothing and says what is wrong under each field. */
  it('keeps Save Password active, and a click on an unready form shows the errors instead of saving', () => {
    renderPanel()
    fireEvent.click(screen.getByText('Update Password'))
    expect(save().disabled).toBe(false)
    expect(screen.queryByText('Enter your current password.')).toBeNull()
    fireEvent.click(save())
    expect(screen.getByLabelText('Current Password')).toBeTruthy()
    expect(screen.getByText('Enter your current password.')).toBeTruthy()
    expect(screen.getByText('Enter a new password.')).toBeTruthy()
    expect(screen.getByText('Confirm your new password.')).toBeTruthy()
    expect(screen.getByLabelText('Current Password').getAttribute('aria-invalid')).toBe('true')
    fill('OldPass1!', 'weak', 'weak')
    expect(screen.queryByText('Enter your current password.')).toBeNull()
    expect(screen.getByText('Your new password does not meet the requirements below.')).toBeTruthy()
    fill('OldPass1!', 'NewPass12!', 'NewPass12?')
    expect(screen.getByText('Both passwords must match.')).toBeTruthy()
    fireEvent.click(save())
    expect(screen.queryByText('Password updated')).toBeNull()
    fill('NewPass12!', 'NewPass12!', 'NewPass12!')
    expect(screen.getByText(/must be different from your current password/)).toBeTruthy()
    fill('OldPass1!', 'NewPass12!', 'NewPass12!')
    expect(screen.queryAllByRole('alert').map((a) => a.textContent).join('')).toBe('')
    fireEvent.click(save())
    expect(screen.getByText('Password updated')).toBeTruthy()
  })

  it('stay signed in: closes and toasts', () => {
    renderPanel()
    fireEvent.click(screen.getByText('Update Password'))
    fill('OldPass1!', 'NewPass12!', 'NewPass12!')
    fireEvent.click(save())
    expect(screen.queryByLabelText('New Password')).toBeNull()
    expect(screen.getByText('Password updated')).toBeTruthy()
  })

  it('Forgot password? opens Reset your password, then Check your email; Escape leaves the panel open', () => {
    renderPanel()
    fireEvent.click(screen.getByText('Update Password'))
    fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }))
    expect(screen.getByRole('heading', { name: 'Reset your password' })).toBeTruthy()
    const send = screen.getByRole('button', { name: 'Send reset link' }) as HTMLButtonElement
    expect(send.disabled).toBe(true)
    expect(screen.queryByText('Forgot Email?')).toBeNull()
    const help = screen.getByRole('link', { name: 'Contact us' }) as HTMLAnchorElement
    expect(help.href).toBe('https://www.xcelsolutions.com/contact-us')
    expect(help.target).toBe('_blank')
    expect(help.closest('p')?.textContent).toBe('Need help? Contact us')
    fireEvent.change(screen.getByLabelText(/^Email/), { target: { value: EMAIL } })
    expect(send.disabled).toBe(false)
    fireEvent.click(send)
    expect(screen.getByRole('heading', { name: 'Check your email' })).toBeTruthy()
    expect(screen.getByText(EMAIL)).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Resend link' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('heading', { name: 'Check your email' })).toBeNull()
    expect(screen.getByLabelText('Current Password')).toBeTruthy()
  })

  it('the ✕ closes the modal on both steps, and only the modal', () => {
    renderPanel()
    fireEvent.click(screen.getByText('Update Password'))
    const dialog = () => screen.queryByRole('dialog', { name: /Reset your password|Check your email/ })
    fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }))
    expect(within(dialog()!).queryByRole('button', { name: 'Back to sign in' })).toBeNull()
    fireEvent.click(within(dialog()!).getByRole('button', { name: 'Close' }))
    expect(dialog()).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }))
    fireEvent.change(screen.getByLabelText(/^Email/), { target: { value: EMAIL } })
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }))
    expect(within(dialog()!).queryByRole('button', { name: 'Back to sign in' })).toBeNull()
    fireEvent.click(within(dialog()!).getByRole('button', { name: 'Close' }))
    expect(dialog()).toBeNull()
    expect(screen.getByLabelText('Current Password')).toBeTruthy()
  })

  it('off: the sheet\'s own Update Password step, as before', () => {
    renderPanel({ 'account-keycloak-change-password': { enabled: false } })
    fireEvent.click(screen.getByText('Update Password'))
    expect(screen.getByText('Password Requirements')).toBeTruthy()
  })
  /* 2026-12-18, Afsana: "when a user hovers over 'x close', 'close' should be
     underlined". jsdom draws no :hover, so this pins the two halves the look
     rests on: the word in its own span, and the rule that underlines it
     overriding the app-wide no-underline block. */
  it('on: Close underlines on hover — the word, not the ✕', () => {
    renderPanel()
    const close = screen.getByRole('button', { name: 'Close Edit Account Details panel' })
    expect(close.classList.contains('cre-sheet-close--underline')).toBe(true)
    const label = close.querySelector('.cre-sheet-close__label')
    expect(label?.textContent).toBe('Close')
    expect(label?.querySelector('svg')).toBeNull()
    const css = readFileSync(resolve(__dirname, '../styles/tokens.css'), 'utf8')
    const rule = css.lastIndexOf('.cre-sheet-close--underline:is(:hover, :focus-visible) .cre-sheet-close__label')
    expect(rule).toBeGreaterThan(css.indexOf('TEXT LINKS, APP-WIDE'))
    expect(css.slice(rule, css.indexOf('}', rule))).toContain('text-decoration-line: underline !important')
  })

  it('on: Back on Update Password underlines on hover too — the word, not the arrow', () => {
    renderPanel()
    fireEvent.click(screen.getByText('Update Password'))
    const back = screen.getByRole('button', { name: 'Back to Edit Account Details' })
    expect(back.classList.contains('cre-sheet-close--underline')).toBe(true)
    const label = back.querySelector('.cre-sheet-close__label')
    expect(label?.textContent).toBe('Back')
    expect(label?.querySelector('svg')).toBeNull()
  })

  it('Forgot password? is regular weight and underlined', () => {
    renderPanel()
    fireEvent.click(screen.getByText('Update Password'))
    const forgot = screen.getByRole('button', { name: 'Forgot password?' })
    expect(forgot.style.fontWeight).toBe('400')
    expect(forgot.classList.contains('cre-kc-forgot')).toBe(true)
    const css = readFileSync(resolve(__dirname, '../styles/tokens.css'), 'utf8')
    const rule = css.lastIndexOf('.cre-kc-forgot.cre-kc-forgot')
    expect(rule).toBeGreaterThan(css.indexOf('TEXT LINKS, APP-WIDE'))
    expect(css.slice(rule, css.indexOf('}', rule))).toContain('text-decoration-line: underline !important')
  })

  /* 2026-12-18, Afsana: the field states of the Revised eCommerce Designs'
     Components & states tab. jsdom draws no :hover or :focus, so this pins
     the hooks the stylesheet hangs each state on, and that tokens.css has a
     rule for every one. */
  it('draws the design\'s field states: the field, the eye, the error and the Caps Lock warning', () => {
    renderPanel()
    fireEvent.click(screen.getByText('Update Password'))
    const current = screen.getByLabelText('Current Password')
    expect(current.classList.contains('cre-acct-field')).toBe(true)
    const eye = screen.getByRole('button', { name: 'Show Current Password' })
    expect(eye.classList.contains('cre-acct-eye')).toBe(true)
    expect(eye.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(eye)
    expect(current.getAttribute('type')).toBe('text')
    expect(screen.getByRole('button', { name: 'Hide Current Password' }).getAttribute('aria-pressed')).toBe('true')

    fireEvent.keyDown(current, { key: 'A', modifierCapsLock: true })
    expect(screen.getByText('Caps Lock is on')).toBeTruthy()
    expect(current.getAttribute('aria-invalid')).toBeNull()
    fireEvent.keyUp(current, { key: 'A', modifierCapsLock: false })
    expect(screen.queryByText('Caps Lock is on')).toBeNull()

    fireEvent.click(save())
    expect(current.getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByText('Enter your current password.').classList.contains('cre-acct-err')).toBe(true)

    const css = readFileSync(resolve(__dirname, '../styles/tokens.css'), 'utf8')
    for (const rule of [
      '.cre-acct-field::placeholder',
      '.cre-acct-field:hover',
      '.cre-acct-field:focus',
      ".cre-acct-field[aria-invalid='true']",
      ".cre-acct-field[aria-invalid='true']:focus",
      '.cre-acct-field[readonly]',
      '.cre-acct-eye:hover',
      '.cre-acct-eye:focus-visible',
      '.cre-acct-warn',
      '.cre-acct-err',
    ]) {
      expect(css.includes(`${rule} {`), rule).toBe(true)
    }
  })

  it('off: Close keeps the app-wide look, no underline', () => {
    renderPanel({ 'account-keycloak-change-password': { enabled: false } })
    const close = screen.getByRole('button', { name: 'Close Edit Account Details panel' })
    expect(close.classList.contains('cre-sheet-close--underline')).toBe(false)
  })
})
