import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { InvitePasswordChecklistV4 } from '@/components/e2e/InvitePasswordChecklistV4'
import { InviteXcelLogo } from '@/components/e2e/InviteXcelLogo'
import { BusyButton, PasswordFieldV4 } from '@/components/e2e/inviteV4Parts'
import { meetsInvitePasswordRulesV3 } from '@/data/invitePasswordRulesV3'
import { Check } from '@/icons'

/**
 * RESET YOUR PASSWORD, V4 — Reset · 01 of the Revised eCommerce and Identity
 * Designs page (2026-12-23, Afsana). V3's card is `ResetPasswordCardV3`; what
 * the pass changes:
 *
 *   - the logo is in the card, since the page has no header strip;
 *   - Open Sans, no grey rule, 48px fields with the blue focus ring, "Caps
 *     Lock is on" while it is;
 *   - Reset password stays ON. Pressed too early it says what to fix, with a
 *     red edge, and goes there. Then "Resetting…", the fields read-only.
 *
 * ⚠ A password that misses a rule gets the red edge and focus but NO line
 * (Afsana, 2026-12-23): the unticked rules say which. Password reset is not drawn either: V3's words and
 * check, in this card.
 */
export function ResetPasswordCardV4({ email }: { email: string }) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [missesRules, setMissesRules] = useState(false)
  const [confirmError, setConfirmError] = useState<string | null>(null)
  const [stage, setStage] = useState<'form' | 'resetting' | 'done'>('form')
  const passwordRef = useRef<HTMLInputElement>(null)
  const confirmRef = useRef<HTMLInputElement>(null)
  const doneRef = useRef<HTMLHeadingElement>(null)
  const resetting = stage === 'resetting'

  useEffect(() => {
    if (stage === 'done') doneRef.current?.focus()
    if (stage !== 'resetting') return
    const timer = window.setTimeout(() => setStage('done'), RESETTING_MS)
    return () => window.clearTimeout(timer)
  }, [stage])

  if (stage === 'done') {
    return (
      <section aria-labelledby="reset-title" className="cre-inv4 cre-inv4-page-card">
        <div style={DONE}>
          <InviteXcelLogo style={LOGO} newHeight={56} />
          <span aria-hidden style={DONE_RING}>
            <Check size={24} style={{ stroke: 'currentColor', strokeWidth: 28 }} />
          </span>
          {/* Focus comes here, so a screen reader reads the line. */}
          <h1 id="reset-title" ref={doneRef} tabIndex={-1} style={DONE_LINE}>
            Your password has been successfully reset!
          </h1>
        </div>
      </section>
    )
  }

  return (
    <section aria-labelledby="reset-title" className="cre-inv4 cre-inv4-page-card">
      <form
        noValidate
        style={BODY}
        onSubmit={(e) => {
          e.preventDefault()
          if (resetting) return
          const badPassword = !meetsInvitePasswordRulesV3(password, email)
          const badConfirm =
            confirm === '' ? UNCONFIRMED : !badPassword && confirm !== password ? MISMATCH : null
          setPasswordError(password === '' ? REQUIRED : null)
          setMissesRules(badPassword && password !== '')
          setConfirmError(badConfirm)
          if (badPassword) passwordRef.current?.focus()
          else if (badConfirm) confirmRef.current?.focus()
          else setStage('resetting')
        }}
      >
        <InviteXcelLogo style={LOGO} newHeight={56} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h1 id="reset-title" style={TITLE}>
            Reset your password
          </h1>
          <p style={LEAD}>
            Create a new password for <strong style={EMAIL}>{email}</strong>.
          </p>
        </div>
        <PasswordFieldV4
          id="reset-password"
          label="New password"
          placeholder="Enter password…"
          autoComplete="new-password"
          value={password}
          onChange={(value) => {
            setPassword(value)
            if (value) setPasswordError(null)
            if (meetsInvitePasswordRulesV3(value, email)) setMissesRules(false)
            if (confirmError === MISMATCH && confirm === value) setConfirmError(null)
          }}
          error={passwordError}
          invalid={missesRules}
          describedBy="reset-rules"
          warnsCapsLock
          readOnly={resetting}
          inputRef={passwordRef}
        />
        <InvitePasswordChecklistV4 id="reset-rules" password={password} username={email} />
        <PasswordFieldV4
          id="reset-confirm"
          label="Confirm new password"
          name="confirm password"
          placeholder="Re-enter password…"
          autoComplete="new-password"
          value={confirm}
          onChange={(value) => {
            setConfirm(value)
            if (value === password || (confirmError === UNCONFIRMED && value)) setConfirmError(null)
          }}
          error={confirmError}
          readOnly={resetting}
          inputRef={confirmRef}
        />
        <BusyButton busy={resetting} busyLabel="Resetting…">
          Reset password
        </BusyButton>
        <p role="status" aria-live="polite" className="cre-sr-only">
          {resetting ? 'Resetting' : ''}
        </p>
        {/* The demo fill — the same invisible, labelled corner as V3's. */}
        <button
          type="button"
          aria-label="Fill in a new demo password"
          title="Demo shortcut: fill in a new demo password"
          disabled={resetting}
          style={DEMO_FILL}
          onClick={() => {
            setPassword(DEMO_PASSWORD)
            setConfirm(DEMO_PASSWORD)
            setPasswordError(null)
            setMissesRules(false)
            setConfirmError(null)
          }}
        />
      </form>
    </section>
  )
}

const REQUIRED = 'Password is required.'
const UNCONFIRMED = 'Please confirm your new password.'
const MISMATCH = 'Passwords do not match.'

/* The demo's stand-in for the reset itself, as the design page times it. */
const RESETTING_MS = 2200

/* V3's demo password, so the same shortcut fills the same value. */
const DEMO_PASSWORD = 'Navarro#2027'

const BODY: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 20, margin: 0 }

const LOGO: CSSProperties = { display: 'block', alignSelf: 'center', objectFit: 'contain' }

const TITLE: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontWeight: 700,
  fontSize: 24,
  lineHeight: '28px',
  color: 'var(--color-inv4-body)',
}

const LEAD: CSSProperties = { margin: 0, fontSize: 14, lineHeight: '21px', color: 'var(--color-inv4-body)' }

/* Allowed to break: a long address would push the card wider. */
const EMAIL: CSSProperties = { fontWeight: 700, color: 'var(--color-inv4-text)', overflowWrap: 'anywhere' }

const DONE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 20,
  padding: '16px 0 12px',
  textAlign: 'center',
}

const DONE_RING: CSSProperties = {
  display: 'grid',
  placeItems: 'center',
  width: 56,
  height: 56,
  borderRadius: '50%',
  border: '2px solid var(--color-success-600)',
  background: 'var(--color-e2e-verified-fill)',
  color: 'var(--color-success-600)',
}

const DONE_LINE: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontWeight: 400,
  fontSize: 16,
  lineHeight: '24px',
  color: 'var(--color-inv4-body)',
  outline: 'none',
}

const DEMO_FILL: CSSProperties = {
  position: 'absolute',
  right: 0,
  bottom: 0,
  width: 28,
  height: 28,
  padding: 0,
  border: 'none',
  background: 'transparent',
  cursor: 'default',
}
