import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CircleCheckSolid } from '@/icons'

/**
 * FORGOT PASSWORD?, FROM UPDATE PASSWORD. Two screens in one modal, drawn to
 * the Revised eCommerce and Identity Designs page, "Reset your password page"
 * tab (2026-12-23, Afsana): Reset 03 "Reset your password", then Reset 04
 * "Check your email". Until then it was a copy of the invite flow V3's pair
 * in Atlas's button blue (2026-11-20); the design's buttons are XCEL red.
 *
 * ONE DIFFERENCE FROM THE DESIGN: NO "BACK TO LOG IN" (2026-12-23, Afsana,
 * "just for this branch"). The learner is already signed in and only wants to
 * change their password, so there is no log-in to go back to. The ✕, Escape and
 * a click outside the modal (2026-12-29, Afsana, as the panel behind it already
 * does) are the way out, back to Update Password.
 *
 * THE EMAIL IS ALREADY IN, READ-ONLY (2026-12-23, Afsana). The learner is
 * signed in, so the address and the account are both known: Send reset link
 * always opens Check your email. The design's typed-in states and its blue
 * "If an account exists…" notice cannot happen here and are not built.
 *
 * It sits over the Sheet, so it takes Escape first (a window capture
 * listener), otherwise one key would close the modal and the panel under it.
 */
export function ForgotPasswordModal({ accountEmail, onClose }: { accountEmail: string; onClose: () => void }) {
  const [sent, setSent] = useState(false)
  const markSent = useCallback(() => setSent(true), [])
  const dialogRef = useRef<HTMLDivElement>(null)
  /* A press that starts in the modal and ends outside it, as when selecting
     the email, is not a click outside. */
  const pressedOutside = useRef(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation()
        e.stopPropagation()
        onClose()
        return
      }
      /* Tab stays in the modal. */
      if (e.key !== 'Tab' || !dialogRef.current) return
      const stops = [...dialogRef.current.querySelectorAll<HTMLElement>('*')].filter((el) =>
        el.matches('button:not(:disabled), input'),
      )
      const first = stops[0]
      const last = stops[stops.length - 1]
      const at = document.activeElement
      const outside = !dialogRef.current.contains(at)
      if (e.shiftKey ? at === first || outside || at === document.getElementById(TITLE_ID) : at === last || outside) {
        e.preventDefault()
        ;(e.shiftKey ? last : first)?.focus()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  return createPortal(
    <div
      className="cre-reset-scrim"
      onMouseDown={(e) => {
        pressedOutside.current = e.target === e.currentTarget
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && pressedOutside.current) onClose()
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={TITLE_ID}
        aria-describedby={LEAD_ID}
        className="cre-reset"
      >
        <button type="button" aria-label="Close" className="cre-reset-close" onClick={onClose}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
        </button>
        {sent ? <CheckYourEmail email={accountEmail} /> : <ResetYourPassword email={accountEmail} onSent={markSent} />}
      </div>
    </div>,
    document.body,
  )
}

/** Reset 03, "Email pre-filled, read-only". The field can still be reached by
 *  Tab and is read out. */
function ResetYourPassword({ email, onSent }: { email: string; onSent: () => void }) {
  const [sending, setSending] = useState(false)

  useEffect(() => {
    if (!sending) return
    const timer = window.setTimeout(onSent, SENDING_MS)
    return () => window.clearTimeout(timer)
  }, [sending, onSent])

  return (
    <form
      className="cre-reset-body"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        setSending(true)
      }}
    >
      <Head title="Reset your password">Enter your email and we’ll send you a link to reset your password.</Head>
      <div className="cre-reset-group">
        <label htmlFor="forgot-password-email">Email</label>
        <input id="forgot-password-email" type="email" value={email} readOnly className="cre-reset-field" />
      </div>
      <SendButton type="submit" sending={sending}>
        Send reset link
      </SendButton>
      <Spoken>{sending ? 'Sending' : ''}</Spoken>
    </form>
  )
}

/** Reset 04. Resend link waits after every send, the first included. */
function CheckYourEmail({ email }: { email: string }) {
  const [wait, setWait] = useState(RESEND_LINK_AFTER_S)
  const [sending, setSending] = useState(false)
  const [resent, setResent] = useState(false)

  useEffect(() => {
    if (wait <= 0) return
    const timer = window.setTimeout(() => setWait((s) => s - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [wait])

  useEffect(() => {
    if (!sending) return
    const timer = window.setTimeout(() => {
      setSending(false)
      setResent(true)
      setWait(RESEND_LINK_AFTER_S)
    }, RESENDING_MS)
    return () => window.clearTimeout(timer)
  }, [sending])

  return (
    <div className="cre-reset-body">
      <Head
        title="Check your email"
        banner={
          resent ? (
            <p className="cre-reset-banner">
              <CircleCheckSolid size={16} aria-hidden style={{ flex: 'none' }} />
              <span>A new link has been sent.</span>
            </p>
          ) : null
        }
      >
        We sent a password reset link to <strong>{email}</strong>. Follow the instructions in the email to reset your
        password. Be sure to check your spam or junk folders.
      </Head>
      <div className="cre-reset-actions">
        <SendButton
          type="button"
          sending={sending}
          disabled={wait > 0}
          onClick={() => {
            setResent(false)
            setSending(true)
          }}
        >
          Resend link
        </SendButton>
        {wait > 0 ? (
          <p role="timer" aria-live="off" className="cre-reset-wait">
            You can resend the link in {formatCountdown(wait)}
          </p>
        ) : null}
      </div>
      <Spoken>
        {sending
          ? 'Sending'
          : wait <= 0
            ? 'You can now resend the link.'
            : resent
              ? 'A new link has been sent.'
              : ''}
      </Spoken>
    </div>
  )
}

/** Logo, title and lead. Each screen opens with focus on its title, so a
 *  screen reader starts at the top. */
function Head({ title, banner, children }: { title: string; banner?: ReactNode; children: ReactNode }) {
  const titleRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    titleRef.current?.focus()
  }, [])
  return (
    <>
      <img src="/brand/xcel-logo-new.svg" alt="XCEL Insurance Training by Colibri" className="cre-reset-logo" />
      <div className="cre-reset-head">
        {/* Colour inline: tokens.css paints every h1–h4 with the brand's ink. */}
        <h2 ref={titleRef} id={TITLE_ID} tabIndex={-1} style={{ color: 'var(--reset-body)' }}>
          {title}
        </h2>
        {banner}
        <p id={LEAD_ID} className="cre-reset-lead">
          {children}
        </p>
      </div>
    </>
  )
}

/** The red button. While sending it keeps its red, shows a spinner and cannot
 *  be pressed again; grey is only for a wait. */
function SendButton({
  sending,
  disabled,
  children,
  ...button
}: { sending: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...button} className="cre-reset-cta" disabled={sending || disabled} aria-busy={sending || undefined}>
      {sending ? (
        <>
          <span className="cre-reset-spin" aria-hidden />
          Sending…
        </>
      ) : (
        children
      )}
    </button>
  )
}

function Spoken({ children }: { children: ReactNode }) {
  return (
    <p role="status" aria-live="polite" className="sr-only">
      {children}
    </p>
  )
}

const TITLE_ID = 'forgot-password-title'
const LEAD_ID = 'forgot-password-lead'

/* The demo's stand-ins for the system's answer and its wait. */
const SENDING_MS = 2000
const RESENDING_MS = 1200
const RESEND_LINK_AFTER_S = 30

function formatCountdown(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}
