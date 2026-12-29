import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { FEATURE_FLAGS, FeatureFlagProvider, useFeatureFlags } from '@/context/FeatureFlagContext'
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

  /* The chooser has no row for it; the step is still there for `/account-panels`,
     which opens the sheet on it. */
  it('Update Email Address puts Cancel first and Save Email second (opened on its step)', () => {
    render(
      <MemoryRouter>
        <FeatureFlagProvider>
          <AccountDetailsEditPanel open onClose={() => {}} currentEmail={EMAIL} onEmailSaved={() => {}} initialStep="email" />
        </FeatureFlagProvider>
      </MemoryRouter>,
    )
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
    expect(screen.queryByText('Enter your current password')).toBeNull()
    fireEvent.click(save())
    expect(screen.getByLabelText('Current Password')).toBeTruthy()
    expect(screen.getByText('Enter your current password')).toBeTruthy()
    expect(screen.getByText('Enter a new password')).toBeTruthy()
    expect(screen.getByText('Confirm your new password')).toBeTruthy()
    expect(screen.getByLabelText('Current Password').getAttribute('aria-invalid')).toBe('true')
    fill('OldPass1!', 'weak', 'weak')
    expect(screen.queryByText('Enter your current password')).toBeNull()
    /* Rules not met: the red edge and the checklist, no line of its own (2026-12-24, Afsana). */
    expect(screen.queryByText(/does not meet the requirements/)).toBeNull()
    expect(screen.getByLabelText('New Password').getAttribute('aria-invalid')).toBe('true')
    expect(screen.getAllByText('— not yet met', { exact: false }).length).toBeGreaterThan(0)
    fill('OldPass1!', 'NewPass12!', 'NewPass12?')
    expect(screen.getByText('Both passwords must match')).toBeTruthy()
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

  /* Forgot password? is Reset 03 and 04 of the design page (2026-12-23,
     Afsana), without its Back to log in. */
  describe('Forgot password?', () => {
    const wait = (ms: number) => {
      /* A second at a time: each tick of the countdown sets the next. */
      for (let left = ms; left > 0; left -= 1000) act(() => void vi.advanceTimersByTime(Math.min(left, 1000)))
    }
    const dialog = () => screen.queryByRole('dialog', { name: /Reset your password|Check your email/ })
    const modal = () => within(dialog()!)
    const email = () => modal().getByLabelText('Email') as HTMLInputElement
    const button = (name: string) => modal().getByRole('button', { name }) as HTMLButtonElement
    const send = () => fireEvent.click(button('Send reset link'))
    beforeEach(() => {
      vi.useFakeTimers()
      renderPanel()
      fireEvent.click(screen.getByText('Update Password'))
      fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }))
    })
    afterEach(() => vi.useRealTimers())

    it('opens on its title, with Send reset link on and no Back to log in or Contact us', () => {
      expect(document.activeElement).toBe(modal().getByRole('heading', { name: 'Reset your password' }))
      expect(button('Send reset link').disabled).toBe(false)
      expect(modal().queryByText(/Back to/)).toBeNull()
      expect(modal().queryByText(/Need help/)).toBeNull()
      expect(modal().getByRole('img', { name: /XCEL/ }).getAttribute('src')).toBe('/brand/xcel-logo-new.svg')
    })

    it('has the account\'s email already in, read-only', () => {
      expect(email().value).toBe(EMAIL)
      expect(email().readOnly).toBe(true)
    })

    it('Send reset link: Sending…, then Check your email, never the "If an account exists" notice; its Resend link waits and says a new link went out', () => {
      send()
      expect(button('Sending…').disabled).toBe(true)
      wait(2000)
      expect(modal().queryByText(/If an account exists/)).toBeNull()
      expect(document.activeElement).toBe(modal().getByRole('heading', { name: 'Check your email' }))
      expect(modal().getByText(EMAIL)).toBeTruthy()
      expect(modal().queryByText(/Back to/)).toBeNull()
      expect(button('Resend link').disabled).toBe(true)
      expect(modal().getByRole('timer').textContent).toBe('You can resend the link in 0:30')
      wait(30000)
      expect(modal().queryByRole('timer')).toBeNull()
      expect(modal().getByRole('status').textContent).toBe('You can now resend the link.')
      fireEvent.click(button('Resend link'))
      expect(button('Sending…').disabled).toBe(true)
      wait(1200)
      expect(modal().getAllByText('A new link has been sent.').length).toBeGreaterThan(0)
      expect(button('Resend link').disabled).toBe(true)
    })

    it('✕ and Escape close only the modal, on both steps, and focus returns to Forgot password?', () => {
      const closed = () => {
        expect(dialog()).toBeNull()
        expect(screen.getByLabelText('Current Password')).toBeTruthy()
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Forgot password?' }))
      }
      fireEvent.click(button('Close'))
      closed()
      fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }))
      send()
      wait(2000)
      expect(modal().getByRole('heading', { name: 'Check your email' })).toBeTruthy()
      fireEvent.keyDown(document, { key: 'Escape' })
      closed()
    })

    /* 2026-12-29, Afsana: "Yes, close them". */
    it('a click outside closes only the modal, on both steps; one inside, or dragged out of it, does not', () => {
      const click = (down: Element, up: Element, on: Element) => {
        fireEvent.mouseDown(down)
        fireEvent.mouseUp(up)
        fireEvent.click(on)
      }
      const outside = () => dialog()!.parentElement!
      const closed = () => {
        expect(dialog()).toBeNull()
        expect(screen.getByLabelText('Current Password')).toBeTruthy()
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Forgot password?' }))
      }
      click(dialog()!, dialog()!, dialog()!)
      click(email(), outside(), outside())
      expect(dialog()).not.toBeNull()
      click(outside(), outside(), outside())
      closed()
      fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }))
      send()
      wait(2000)
      expect(modal().getByRole('heading', { name: 'Check your email' })).toBeTruthy()
      click(outside(), outside(), outside())
      closed()
    })

    it('Tab stays in the modal', () => {
      button('Send reset link').focus()
      fireEvent.keyDown(document.activeElement!, { key: 'Tab' })
      expect(document.activeElement).toBe(button('Close'))
      fireEvent.keyDown(document.activeElement!, { key: 'Tab', shiftKey: true })
      expect(document.activeElement).toBe(button('Send reset link'))
    })
  })

  /* `account-keycloak-change-password` was retired at the 2026-12-29 ship:
     Keycloak's widget is the step. Archive row `account-pages-before-keycloak`. */
  it('has no flag to turn it back: the sheet\'s own Update Password step is gone', () => {
    expect(FEATURE_FLAGS.some((f) => f.key === 'account-keycloak-change-password')).toBe(false)
    renderPanel()
    fireEvent.click(screen.getByText('Update Password'))
    expect(screen.queryByText('Password Requirements')).toBeNull()
    expect(screen.getByText('Password must:')).toBeTruthy()
  })
  /* 2026-12-18, Afsana: "when a user hovers over 'x close', 'close' should be
     underlined". jsdom draws no :hover, so this pins the two halves the look
     rests on: the word in its own span, and the rule that underlines it
     overriding the app-wide no-underline block. */
  it('Close underlines on hover — the word, not the ✕', () => {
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
    expect(screen.getByText('Enter your current password').classList.contains('cre-acct-err')).toBe(true)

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
})
