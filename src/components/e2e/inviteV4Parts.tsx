import { useEffect, useState, type CSSProperties, type ReactNode, type Ref } from 'react'
import { PasswordEyeV3 } from '@/components/e2e/PasswordEyeV3'
import { XcelLoadingStatus } from '@/components/e2e/XcelLoadingStatus'
import '@/pages/inviteFlowV4.css'

/**
 * THE V4 MODALS' SHARED PARTS — 2026-12-23. What more than one row of the
 * Revised eCommerce and Identity Designs page draws: the password field with
 * its eye and Caps Lock warning, the red line under a field, the button that
 * says it is busy, and the spinner that is read out once.
 */

/** The red line under a field that needs fixing. */
export function FieldErrorV4({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} style={ERROR}>
      {children}
    </p>
  )
}

/** Every V4 modal's ✕ (2026-12-29, Afsana): a 24px icon in a 40px target,
 *  8px from the corner. `inHeader` is for a modal with a ruled header, where
 *  it sits 12px down so it lines up with the title. */
export function CloseV4({ onClick, inHeader = false }: { onClick?: () => void; inHeader?: boolean }) {
  return (
    <button
      type="button"
      aria-label="Close"
      onClick={onClick}
      className={inHeader ? 'cre-inv4-close is-in-header' : 'cre-inv4-close'}
    >
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
        <path d="M5 5l14 14M19 5L5 19" />
      </svg>
    </button>
  )
}

/** A full-width red button that turns into "Checking…" or "Sending…" with a
 *  spinner once pressed — `aria-busy`, and disabled so a second press does
 *  nothing. */
export function BusyButton({
  busy,
  busyLabel,
  children,
  ...button
}: {
  busy: boolean
  busyLabel: string
  children: ReactNode
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="submit"
      {...button}
      className="cre-inv4-cta"
      disabled={busy || button.disabled}
      aria-busy={busy || undefined}
    >
      {busy ? (
        <>
          <span className="cre-inv4-spin" aria-hidden />
          {busyLabel}
        </>
      ) : (
        children
      )}
    </button>
  )
}

/**
 * A password field: the label, the field, its eye (always there, a 36px
 * target that says whether the password is shown), "Caps Lock is on" while it
 * is, and the error.
 */
export function PasswordFieldV4({
  id,
  label,
  name = 'password',
  placeholder,
  value,
  onChange,
  autoComplete,
  error,
  invalid = false,
  describedBy,
  warnsCapsLock = false,
  readOnly = false,
  inputRef,
}: {
  id: string
  label: string
  /** What the eye shows and hides: "Show password", "Show confirm password". */
  name?: string
  placeholder: string
  value: string
  onChange: (value: string) => void
  autoComplete: 'current-password' | 'new-password'
  error?: string | null
  /** The red edge with no line under it: the rules below say what is wrong. */
  invalid?: boolean
  /** Anything else that describes the field, such as the password rules. */
  describedBy?: string
  warnsCapsLock?: boolean
  /** Read-only, and the eye off — while the button is busy. */
  readOnly?: boolean
  inputRef?: Ref<HTMLInputElement>
}) {
  const [shown, setShown] = useState(false)
  const [caps, setCaps] = useState(false)
  const errorId = `${id}-error`
  const readCaps = (e: React.KeyboardEvent) => {
    if (warnsCapsLock) setCaps(e.getModifierState('CapsLock'))
  }
  return (
    <div style={FIELD_GROUP}>
      <label htmlFor={id} style={LABEL}>
        {label}
      </label>
      <div style={{ position: 'relative' }}>
        <input
          ref={inputRef}
          id={id}
          type={shown ? 'text' : 'password'}
          required
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          readOnly={readOnly}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={readCaps}
          onKeyUp={readCaps}
          onBlur={() => setCaps(false)}
          aria-invalid={error || invalid ? true : undefined}
          aria-describedby={[error ? errorId : null, describedBy].filter(Boolean).join(' ') || undefined}
          className="cre-inv4-field has-eye"
        />
        <button
          type="button"
          className="cre-inv4-eye"
          disabled={readOnly}
          aria-label={`${shown ? 'Hide' : 'Show'} ${name}`}
          aria-pressed={shown}
          onClick={() => setShown((v) => !v)}
        >
          <PasswordEyeV3 slashed={shown} />
        </button>
      </div>
      {/* The status stays mounted, so its words are read when they arrive. */}
      <div role="status" style={caps ? undefined : VISUALLY_HIDDEN}>
        {caps ? (
          <p style={WARNING}>
            <WarningMark />
            <span>Caps Lock is on</span>
          </p>
        ) : null}
      </div>
      {error ? <FieldErrorV4 id={errorId}>{error}</FieldErrorV4> : null}
    </div>
  )
}

function WarningMark() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      style={{ flex: 'none', marginTop: 1 }}
    >
      <path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" />
      <path d="M12 9v4M12 17h.01" />
    </svg>
  )
}

/**
 * The flow's spinner and its line, as V3 draws them, said to a screen reader
 * ONCE and a moment after the dialog takes focus: a live region that arrives
 * already filled is often not read at all.
 */
export function SpokenSpinnerV4({
  message,
  size = 48,
  messageHidden = false,
}: {
  message: string
  size?: number
  messageHidden?: boolean
}) {
  const [said, setSaid] = useState('')
  useEffect(() => {
    const timer = window.setTimeout(() => setSaid(`${message}…`), 150)
    return () => window.clearTimeout(timer)
  }, [message])
  return (
    <>
      <div aria-hidden>
        <XcelLoadingStatus message={message} size={size} messageHidden={messageHidden} />
      </div>
      <p role="status" aria-live="polite" style={VISUALLY_HIDDEN}>
        {said}
      </p>
    </>
  )
}

/* Hidden from sight, not from a screen reader. */
const VISUALLY_HIDDEN: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  margin: 0,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
}

const FIELD_GROUP: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }

const LABEL: CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontWeight: 600,
  fontSize: 14,
  lineHeight: '19px',
  color: 'var(--color-inv4-text)',
}

const ERROR: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontWeight: 500,
  fontSize: 13,
  lineHeight: '18px',
  color: 'var(--color-inv4-error)',
}

const WARNING: CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: 6,
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontWeight: 500,
  fontSize: 13,
  lineHeight: '18px',
  color: 'var(--color-inv4-warning)',
}
