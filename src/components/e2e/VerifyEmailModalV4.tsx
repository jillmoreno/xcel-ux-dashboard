import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type CSSProperties,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { useSearchParams } from 'react-router-dom'
import {
  VERIFICATION_CODE_LENGTH,
  codeComplete,
  type VerifiedIdentity,
} from '@/data/inviteVerification'
import { looksLikeEmail } from '@/data/inviteFlows'
import { ArrowLeft, Check, CircleCheckSolid } from '@/icons'
import { PasswordEyeV3 } from '@/components/e2e/PasswordEyeV3'
import { BusyButton, PasswordFieldV4 } from '@/components/e2e/inviteV4Parts'
import { keepTabInside } from '@/components/e2e/useDialogFocusV4'
import { V3_EXPIRED_DEMO_CODE, V3_INVALID_DEMO_CODE, V3_WRONG_DEMO_PASSWORD } from '@/data/inviteFlowsV3'
import { E2E_LEARNER_EMAIL, E2E_LEARNER_FIRST, E2E_LEARNER_LAST } from '@/pages/endToEndDemo'
import { LOADING_HANDOFF_MS } from '@/components/e2e/XcelLoadingPage'
import { XcelLoadingStatus } from '@/components/e2e/XcelLoadingStatus'
import { useV3DialogLayer } from '@/components/e2e/useV3DialogLayer'
import { InvitePasswordChecklistV3 } from '@/components/e2e/InvitePasswordChecklistV3'
import { meetsInvitePasswordRulesV3 } from '@/data/invitePasswordRulesV3'
import '@/pages/inviteFlow.css'
import '@/pages/inviteFlowV4.css'

/**
 * ⚠ V4 — THE ACCESSIBILITY PASS, 2026-12-17 (Afsana). A COPY of
 * `VerifyEmailModalV3`, drawn while `invite-v4-modals` is on
 * (by `InvitedCheckoutPageV4`); V3's file is untouched. Built from the Revised
 * eCommerce Designs page, Invite & Purchase tab, rows 01–04 and 08–11:
 *
 *   - Open Sans throughout, not Avenir; no short grey rule under the title;
 *   - 48px fields with an 8px corner and a visible blue focus ring, a red
 *     edge on error, and a read-only look for the invited address
 *     (`inviteFlowV4.css` — what inline styles cannot do);
 *   - Continue and Confirm stay ON and say what is missing when pressed —
 *     "Enter your email address.", "Enter all 6 digits.", "Enter your legal
 *     first name." — with focus sent to the first thing to fix; V3's are grey until
 *     the step is complete, and say nothing;
 *   - Checking… and Verifying… with a spinner after the press;
 *   - "Send new code" in place of "Resend code"; an expired code says "Code
 *     expired? Send new code" at once, and a sent code says so in a banner;
 *   - Enter your name asks for the LEGAL name (2026-12-23): a blue banner says
 *     to match the government-issued ID, and the fields have no placeholders;
 *   - the new XCEL logo (`InviteXcelLogo` does the same on the checkout behind).
 *
 * Rows 08–10 are `LoginStep` and the two reset steps under it, with their own
 * list of changes. Row 11, Signing you in, is as V3's and now takes focus. The
 * two cards at the end (`KeycloakLogInCardV4`, `ResetPasswordCardV4`) belong
 * to the page's Log In and Reset tabs, which are not built yet.
 *
 * INVITE FLOW V3'S EMAIL CHECK — 2026-10-30, from Afsana's
 * `xcel-b2b2c-email-flow.html` (screens `verify-1`/`verify-2`, then
 * `code-1`/`code-2`). Seven of V3's eight flows open it over the checkout;
 * "QR: Has Atlas: Open Log-In Widget" does not (`inviteFlowsV3.ts`).
 *
 * A FORK OF `VerifyEmailModal`, which V2's "B2B2C verified email" flow keeps
 * unchanged. What the file changes:
 *
 *   - the first step asks for the EMAIL ONLY ("Provide your email address."),
 *     not first name, last name and email; the name is asked at checkout;
 *   - both steps carry the short grey rule under the title;
 *   - 460 wide, with Continue, Confirm and Log in full width, OFF until the
 *     step is complete (V2's are always on and explain on press);
 *   - the code boxes are 54 × 66 and centred. Since 2026-11-03 (Afsana) the
 *     code step carries the XCEL logo over "Verify your email" (was "Enter your one-time code" until 2026-11-13), and
 *     under Confirm: "Didn't receive the code? Resend code in 10:00",
 *     counting down until Resend unlocks, then Use a different email;
 *   - ANY six digits are accepted, as in the file — there is no wrong code and
 *     no demo inbox. V2 checks against `DEMO_VERIFICATION_CODE`.
 *
 * Like V2's: portalled, a fixed scrim, `role="dialog"`, focused on open.
 * ⚠ V4 DRAWS A ✕ THAT DOES NOTHING YET (2026-12-23, Afsana: "make nothing
 * happen for now"). On the live site it goes back to the checkout page. None
 * on Email verified and Signing you in, which pass on their own; none in V3.
 * The file has no "Back to the course", so neither does this.
 *
 * ⚠ THE HAS ATLAS FLOWS GO FURTHER (2026-10-30, `emailCheckV3`): after the
 * address, a learner who already has Atlas either SIGNS IN — "Log in to
 * continue", the address locked, a password (`login-1`/`login-2`) — or gets
 * the code as above; and two of them hold on "Signing you in" (`signing-in`)
 * before the checkout opens. The email step's button reads Continue on every
 * flow (2026-11-02, Afsana) — the file had Confirm on the log-in flows.
 */
export function VerifyEmailModalV4({
  onVerified,
  second = 'code',
  signsIn = false,
  suppliedEmail,
}: {
  /** The check is done — the address is proven, or the learner signed in. */
  onVerified: (identity: VerifiedIdentity) => void
  /** After the address: a code sent to it, a log-in to an account the
   *  learner already has, or nothing — the automatic flows go straight to
   *  "Signing you in" (2026-11-03). `name` skips the code and asks the name:
   *  Direct Email with no Atlas account (2026-12-23, Afsana — "for direct
   *  email invites" the learner no longer enters a code). The step's words are the same either way:
   *  "Your email is verified." stays (Afsana, the same day). */
  second?: 'code' | 'name' | 'login' | 'none'
  /** Hold on "Signing you in" before the checkout. */
  signsIn?: boolean
  /** An address the flow already has — Direct Email's invitation supplied it
   *  (2026-11-04). The email step opens filled with it. Its code step has
   *  "Use a different email" too since 2026-11-23 (Afsana) — until then it
   *  was left off, the partner having named this one. */
  suppliedEmail?: string
}) {
  /* The email step always comes first — filled with a supplied address, so
     nothing is sent and nobody is asked to sign in before the learner says
     where (2026-11-13, Afsana, for the code; 2026-11-18 for Log in, which
     until then opened straight on a supplied address with Atlas). Log in
     keeps its own Email field, filled with what the step was given. */
  const [step, setStep] = useState<'email' | 'code' | 'verified' | 'name' | 'login' | 'signing-in'>('email')
  const layer = useV3DialogLayer()
  const [email, setEmail] = useState(suppliedEmail ?? '')
  /* V4, row 01: Continue stays on, and the error is said when it is pressed
     — "Enter your email address." or "Please enter a valid email address."
     — not as the learner types. Typing a valid address clears it. */
  const [emailError, setEmailError] = useState<string | null>(null)
  /* "Checking…" after Continue, the field read-only, before the next step. */
  const [checking, setChecking] = useState(false)
  /* Direct Email's invited address is read-only (row 01, Pre-filled). */
  const emailLocked = suppliedEmail !== undefined || checking
  /* The green badge: the FORMAT is right, nothing more (2026-12-23, Afsana).
     Not on an address the invitation supplied — nobody typed it. */
  const wellFormed = suppliedEmail === undefined && looksLikeEmail(email)
  /* The name — asked after the code, for a learner with no Atlas account
     (2026-11-13, Afsana); the log-in finds it on the account, so it stays
     empty there. The checkout's student form arrives with it filled. */
  const [first, setFirst] = useState('')
  const [last, setLast] = useState('')
  const identity: VerifiedIdentity = { first, last, email }

  useEffect(() => {
    document.getElementById('verify-email-modal')?.focus()
  }, [])

  /* Rows 03 and 11: Email verified and Signing you in take focus, so a screen
     reader hears them. */
  useEffect(() => {
    if (step === 'verified' || step === 'signing-in') document.getElementById('verify-email-modal')?.focus()
  }, [step])

  /* Email verified holds, then the name (2026-11-13, Afsana). */
  useEffect(() => {
    if (step !== 'verified') return
    const timer = window.setTimeout(() => setStep('name'), VERIFIED_HOLD_MS)
    return () => window.clearTimeout(timer)
  }, [step])

  /* The second step is done: hold on "Signing you in" first where the flow
     has it, the flow's usual three seconds. */
  const done = () => (signsIn ? setStep('signing-in') : onVerified(identity))

  /* Row 01, Submitting: hold on Checking… then go on. */
  useEffect(() => {
    if (!checking) return
    const timer = window.setTimeout(() => {
      setChecking(false)
      if (second === 'none') done()
      else setStep(second)
    }, CHECKING_MS)
    return () => window.clearTimeout(timer)
    // `done` is rebuilt every render; it is read once, when the hold ends.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checking, second])
  useEffect(() => {
    if (step !== 'signing-in') return
    const timer = window.setTimeout(() => onVerified(identity), LOADING_HANDOFF_MS)
    return () => window.clearTimeout(timer)
    // `identity` is rebuilt every render; the address cannot change on this step.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, onVerified])

  return createPortal(
    <div style={{ ...SCRIM, ...layer.scrim }}>
      <div
        id="verify-email-modal"
        role="dialog"
        aria-modal="true"
        /* "Signing you in" has no heading, so it names itself. */
        aria-labelledby={step === 'signing-in' ? undefined : 'verify-email-title'}
        /* The name step's banner is read with its lead. */
        aria-describedby={
          step === 'signing-in'
            ? undefined
            : step === 'name'
              ? 'verify-email-lead verify-name-note'
              : 'verify-email-lead'
        }
        aria-label={step === 'signing-in' ? 'Signing you in' : undefined}
        tabIndex={-1}
        onKeyDown={keepTabInside}
        style={{ ...M_CARD, ...(step === 'verified' || step === 'signing-in' ? null : PAD), ...layer.card }}
      >
        {step === 'email' ? (
          <form
            style={BODY}
            onSubmit={(e) => {
              e.preventDefault()
              if (checking) return
              const field = document.getElementById('verify-email') as HTMLInputElement | null
              if (email.trim() === '') {
                setEmailError('Enter your email address.')
                field?.focus()
                return
              }
              if (!looksLikeEmail(email)) {
                setEmailError('Please enter a valid email address.')
                field?.focus()
                return
              }
              setEmailError(null)
              setChecking(true)
            }}
            noValidate
          >
            <img src="/brand/xcel-logo-new.svg" alt="XCEL Insurance Training by Colibri" style={CODE_LOGO} />
            <div style={HEAD}>
              <h2 id="verify-email-title" style={M_TITLE}>
                Enter your email to continue
              </h2>
              <p id="verify-email-lead" style={M_LEAD}>
                Provide your email address. We will use it to find your existing account or create one.
              </p>
            </div>

            <div style={FIELD_AND_ERROR}>
              <label htmlFor="verify-email" style={FIELD_GROUP}>
                <span style={FIELD_LABEL}>Email</span>
                <span style={{ position: 'relative', display: 'block' }}>
                <input
                  id="verify-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  readOnly={emailLocked}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (emailError && looksLikeEmail(e.target.value)) setEmailError(null)
                  }}
                  aria-invalid={emailError ? true : undefined}
                  aria-describedby={emailError ? 'verify-email-error' : undefined}
                  className={wellFormed ? 'cre-inv4-field has-check' : 'cre-inv4-field'}
                />
                {wellFormed ? <ValidEmailMark /> : null}
                </span>
              </label>
              {emailError ? (
                <p id="verify-email-error" style={INVALID}>
                  {emailError}
                </p>
              ) : null}
            </div>

            <div style={ACTIONS}>
              <BusyButton busy={checking} busyLabel="Checking…">
                Continue
              </BusyButton>
            </div>
            <p role="status" aria-live="polite" style={VISUALLY_HIDDEN}>
              {checking ? 'Checking' : wellFormed ? 'Valid email format' : ''}
            </p>

            {/* The demo fill — the same invisible, labelled corner as V2's
                and as the file's. Email only here. */}
            <button
              type="button"
              aria-label="Fill in the demo learner’s email"
              title="Demo shortcut: fill in the demo learner’s email"
              style={DEMO_FILL}
              onClick={() => {
                setEmail(E2E_LEARNER_EMAIL)
                setEmailError(null)
              }}
            />
          </form>
        ) : step === 'code' ? (
          <CodeStep
            identity={identity}
            onVerified={() => setStep('verified')}
            onChangeEmail={() => setStep('email')}
          />
        ) : step === 'verified' ? (
          <EmailVerified />
        ) : step === 'name' ? (
          <NameStep first={first} last={last} onFirst={setFirst} onLast={setLast} onDone={done} />
        ) : step === 'login' ? (
          /* "Logging in…" on the button is the hold, so the checkout opens
             straight after it (row 08) — V3 goes by way of Signing you in. */
          <LoginStep email={email} onLoggedIn={() => onVerified(identity)} />
        ) : (
          <div style={SIGNING_IN}>
            <img src="/brand/xcel-logo-new.svg" alt="XCEL Insurance Training by Colibri" style={CODE_LOGO} />
            <XcelLoadingStatus message="Signing you in" size={SIGNING_SPINNER} textStyle={M_LEAD} />
          </div>
        )}
        {step !== 'verified' && step !== 'signing-in' ? (
          <button
            type="button"
            /* Not wired — see the note at the top. */
            aria-label="Close"
            className="cre-inv4-close"
            style={MODAL_CLOSE}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
              <path d="M4 4l16 16M20 4L4 20" />
            </svg>
          </button>
        ) : null}
      </div>
    </div>,
    document.body,
  )
}

function CodeStep({
  identity,
  onVerified,
  onChangeEmail,
}: {
  identity: VerifiedIdentity
  onVerified: () => void
  /** Absent when the address was supplied — there is no other to use. */
  onChangeEmail?: () => void
}) {
  const [digits, setDigits] = useState<string[]>(() => Array(VERIFICATION_CODE_LENGTH).fill(''))
  const [resent, setResent] = useState(false)
  /* V4, row 02: Confirm stays on, so a short code is an error too — "Enter
     all 6 digits." — beside V3's wrong and expired codes. Cleared as soon as
     a digit changes. */
  const [codeError, setCodeError] = useState<'short' | 'invalid' | 'expired' | null>(null)
  const invalid = codeError !== null
  /* Verifying… after Confirm, the boxes read-only. */
  const [verifying, setVerifying] = useState(false)
  /* Wrong codes allowed before a new one is needed (2026-11-23, Afsana). A
     new code starts the count again. ⚠ AFTER THE FIFTH IS NOT MOCKED — the
     count stops at 1. */
  const [attemptsLeft, setAttemptsLeft] = useState(CODE_ATTEMPTS)
  /* Send new code unlocks when the code expires — 10 minutes, counted down
     under Confirm, from a deadline so a sleeping tab lands on the right
     second. */
  const [expiresAt, setExpiresAt] = useState(() => Date.now() + RESEND_AFTER_S * 1000)
  const [now, setNow] = useState(() => Date.now())
  const secondsLeft = Math.max(0, Math.ceil((expiresAt - now) / 1000))
  useEffect(() => {
    if (secondsLeft <= 0) return
    const t = window.setTimeout(() => setNow(Date.now()), 1000)
    return () => window.clearTimeout(t)
  }, [now, secondsLeft])
  /* Said once, when the countdown runs out (row 02, Resend available). */
  const announce = secondsLeft === 0 ? 'You can now send a new code.' : ''
  const inputs = useRef<(HTMLInputElement | null)[]>([])
  const entered = digits.join('')
  const ready = codeComplete(entered)

  useEffect(() => {
    inputs.current[0]?.focus()
  }, [])

  useEffect(() => {
    if (!verifying) return
    const timer = window.setTimeout(onVerified, VERIFYING_MS)
    return () => window.clearTimeout(timer)
  }, [verifying, onVerified])

  const setDigit = (i: number, value: string) => {
    const clean = value.replace(/\D/g, '')
    setCodeError(null)
    setDigits((prev) => {
      const next = [...prev]
      /* A paste or an autofill landing in one box spreads from here. */
      if (clean.length > 1) {
        for (let k = 0; k < clean.length && i + k < VERIFICATION_CODE_LENGTH; k++) {
          next[i + k] = clean[k]
        }
      } else {
        next[i] = clean
      }
      return next
    })
    const advanceTo = Math.min(i + Math.max(clean.length, 1), VERIFICATION_CODE_LENGTH - 1)
    if (clean.length > 0) inputs.current[advanceTo]?.focus()
  }

  const onKey = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (verifying) return
    if (/^[0-9]$/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
      /* A typed digit always REPLACES the box and moves on (2026-12-28).
         Left to the browser it was added beside the old one when the caret
         was not selecting it, and typing the digit already there fired no
         change at all, so a new code over a wrong one came out garbled. */
      e.preventDefault()
      setDigit(i, e.key)
    } else if (e.key === 'Backspace' && digits[i] === '' && i > 0) {
      e.preventDefault()
      setDigits((prev) => {
        const next = [...prev]
        next[i - 1] = ''
        return next
      })
      inputs.current[i - 1]?.focus()
    } else if (e.key === 'ArrowLeft' && i > 0) {
      e.preventDefault()
      inputs.current[i - 1]?.focus()
    } else if (e.key === 'ArrowRight' && i < VERIFICATION_CODE_LENGTH - 1) {
      e.preventDefault()
      inputs.current[i + 1]?.focus()
    }
  }

  const onPaste = (i: number, e: ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData('text')
    if (text.replace(/\D/g, '').length > 1) {
      e.preventDefault()
      setDigit(i, text)
    }
  }

  /* Send new code — the same whether the countdown ran out or the code
     expired: a banner, the boxes and the error cleared, five attempts again,
     the countdown back to 10:00, focus on the first box. */
  const sendNewCode = () => {
    setResent(true)
    setCodeError(null)
    setAttemptsLeft(CODE_ATTEMPTS)
    const at = Date.now()
    setNow(at)
    setExpiresAt(at + RESEND_AFTER_S * 1000)
    setDigits(Array(VERIFICATION_CODE_LENGTH).fill(''))
    inputs.current[0]?.focus()
  }

  const message =
    codeError === 'short'
      ? 'Enter all 6 digits.'
      : codeError === 'expired'
        ? `The code has expired. Request another code. ${attemptsLeft} ${attemptsLeft === 1 ? 'attempt' : 'attempts'} left.`
        : codeError === 'invalid'
          ? `Incorrect code. ${attemptsLeft} ${attemptsLeft === 1 ? 'attempt' : 'attempts'} left.`
          : null
  /* An expired code offers a new one at once (2026-12-17, Afsana): "Code
     expired? Send new code", whatever the countdown says. */
  const expired = codeError === 'expired'

  return (
    <form
      style={BODY}
      onSubmit={(e) => {
        e.preventDefault()
        if (verifying) return
        if (!ready) {
          setCodeError('short')
          const k = digits.findIndex((d) => d === '')
          inputs.current[k < 0 ? 0 : k]?.focus()
          return
        }
        /* An expired code is a used attempt too (2026-11-23, Afsana). */
        if (entered === V3_EXPIRED_DEMO_CODE || secondsLeft <= 0) {
          setCodeError('expired')
          setAttemptsLeft((n) => Math.max(n - 1, 1))
          inputs.current[0]?.focus()
        } else if (entered === V3_INVALID_DEMO_CODE) {
          setCodeError('invalid')
          setAttemptsLeft((n) => Math.max(n - 1, 1))
          inputs.current[0]?.focus()
        } else setVerifying(true)
      }}
      noValidate
    >
      <img src="/brand/xcel-logo-new.svg" alt="XCEL Insurance Training by Colibri" style={CODE_LOGO} />
      <div style={HEAD}>
        <h2 id="verify-email-title" style={M_TITLE}>
          Verify your email
        </h2>
        {resent ? (
          <p role="status" style={RESENT_BANNER}>
            <CircleCheckSolid size={16} aria-hidden style={{ flex: 'none' }} />
            <span>A new code has been sent.</span>
          </p>
        ) : null}
        <p id="verify-email-lead" style={M_LEAD}>
          To verify your email address, enter the 6-digit code we sent to{' '}
          <strong style={STRONG}>{identity.email.trim()}</strong>. Be sure to check your spam or junk folders. This
          code will expire in 10 minutes.
        </p>
      </div>

      <div role="group" aria-label="Verification code" style={CODE_GROUP}>
        <div style={CODE_ROW}>
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => {
                inputs.current[i] = el
              }}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={i === 0 ? undefined : 1}
              autoComplete={i === 0 ? 'one-time-code' : 'off'}
              aria-label={`Digit ${i + 1} of ${VERIFICATION_CODE_LENGTH}`}
              value={d}
              readOnly={verifying}
              onChange={(e) => setDigit(i, e.target.value)}
              onKeyDown={(e) => onKey(i, e)}
              onPaste={(e) => onPaste(i, e)}
              onFocus={(e) => e.target.select()}
              /* A click on the box that already has focus drops the selection. */
              onClick={(e) => e.currentTarget.select()}
              aria-invalid={invalid ? true : undefined}
              aria-describedby={invalid ? 'code-invalid' : undefined}
              className="cre-inv4-field cre-inv4-code"
            />
          ))}
        </div>
        {message ? (
          <p id="code-invalid" role="alert" style={INVALID}>
            {message}
          </p>
        ) : null}
      </div>

      <div style={ACTIONS}>
        <BusyButton busy={verifying} busyLabel="Verifying…">
          Confirm
        </BusyButton>
      </div>

      <div style={RESEND_GROUP}>
        <p style={NOTE_ROW}>
          <strong style={NOTE_BOLD}>{expired ? 'Code expired?' : 'Didn’t receive the code?'}</strong>
          {secondsLeft > 0 && !expired ? (
            <span role="timer" aria-live="off">
              Send new code in {formatCountdown(secondsLeft)}
            </span>
          ) : (
            <button type="button" className="cre-inv4-link" onClick={sendNewCode}>
              Send new code
            </button>
          )}
        </p>
        {onChangeEmail ? (
          <button type="button" className="cre-inv4-link" onClick={onChangeEmail}>
            Use a different email
          </button>
        ) : null}
      </div>
      <p role="status" aria-live="polite" style={VISUALLY_HIDDEN}>
        {verifying ? 'Verifying your code' : announce}
      </p>
    </form>
  )
}

/* How long Checking… and Verifying… show — the demo's stand-in for the
   system's answer. */
const CHECKING_MS = 1200
const VERIFYING_MS = 1200

const RESEND_AFTER_S = 10 * 60

/** Wrong codes before a new one is needed (2026-11-23, Afsana). */
const CODE_ATTEMPTS = 5

/* How long Email verified shows before the name step. */
const VERIFIED_HOLD_MS = 2000

/** "Email verified" — 2026-11-13, Afsana, from a reference image: a green
 *  check in a pale green ring, "Email verified", "Thanks! Continuing…". Shown
 *  after a code is accepted, then the modal moves on by itself. The XCEL logo
 *  over a smaller ring since 2026-11-17 (Afsana), as on the other steps. */
function EmailVerified() {
  return (
    <div style={VERIFIED} role="status">
      <img src="/brand/xcel-logo-new.svg" alt="XCEL Insurance Training by Colibri" style={CODE_LOGO} />
      <span aria-hidden style={VERIFIED_RING}>
        {/* The light icon, stroked heavier to match the reference. */}
        <Check size={24} style={{ stroke: 'currentColor', strokeWidth: 28 }} />
      </span>
      <div style={{ ...HEAD, alignItems: 'center', gap: 6 }}>
        <h2 id="verify-email-title" style={V_TITLE}>
          Email verified
        </h2>
        <p id="verify-email-lead" style={{ ...M_LEAD, color: 'var(--color-text-secondary)' }}>
          Thanks! Continuing…
        </p>
      </div>
    </div>
  )
}

/* How long Resend link stays off after a reset link is sent — the demo's
   stand-in for whatever the system allows (2026-11-05). */
const RESEND_LINK_AFTER_S = 30

/** 600 → "10:00", 59 → "0:59". */
/** "Enter your name to continue" — 2026-11-13, Afsana. After the one-time
 *  code, for a learner with no Atlas account: first and last name, both
 *  required, before the checkout. Continue stays off until both are in. */
function NameStep({
  first,
  last,
  onFirst,
  onLast,
  onDone,
}: {
  first: string
  last: string
  onFirst: (value: string) => void
  onLast: (value: string) => void
  onDone: () => void
}) {
  /* V4, row 04: Continue stays on. Pressed with a name missing, each empty
     field gets the red edge and its own line, and focus goes to the first;
     typing in a field clears its error. */
  const [firstMissing, setFirstMissing] = useState(false)
  const [lastMissing, setLastMissing] = useState(false)
  useEffect(() => {
    document.getElementById('verify-first')?.focus()
  }, [])
  return (
    <form
      style={BODY}
      onSubmit={(e) => {
        e.preventDefault()
        const noFirst = first.trim() === ''
        const noLast = last.trim() === ''
        setFirstMissing(noFirst)
        setLastMissing(noLast)
        if (noFirst) document.getElementById('verify-first')?.focus()
        else if (noLast) document.getElementById('verify-last')?.focus()
        else onDone()
      }}
      noValidate
    >
      <img src="/brand/xcel-logo-new.svg" alt="XCEL Insurance Training by Colibri" style={CODE_LOGO} />
      <div style={HEAD}>
        <h2 id="verify-email-title" style={M_TITLE}>
          Enter your name to continue
        </h2>
        <p id="verify-email-lead" style={M_LEAD}>
          Your email is verified. Next, add your legal name to continue to checkout.
        </p>
      </div>

      <div id="verify-name-note" style={INFO_BANNER}>
        <InfoMark />
        <span>
          Enter your name exactly as it appears on your government-issued ID. This is used for your official course
          records.
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={FIELD_AND_ERROR}>
          <label htmlFor="verify-first" style={FIELD_GROUP}>
            <span style={FIELD_LABEL}>Legal first name</span>
            <input
              id="verify-first"
              type="text"
              required
              autoComplete="given-name"
              value={first}
              onChange={(e) => {
                onFirst(e.target.value)
                if (e.target.value.trim() !== '') setFirstMissing(false)
              }}
              aria-invalid={firstMissing ? true : undefined}
              aria-describedby={firstMissing ? 'verify-first-error' : undefined}
              className="cre-inv4-field"
            />
          </label>
          {firstMissing ? (
            <p id="verify-first-error" style={INVALID}>
              Enter your legal first name.
            </p>
          ) : null}
        </div>
        <div style={FIELD_AND_ERROR}>
          <label htmlFor="verify-last" style={FIELD_GROUP}>
            <span style={FIELD_LABEL}>Legal last name</span>
            <input
              id="verify-last"
              type="text"
              required
              autoComplete="family-name"
              value={last}
              onChange={(e) => {
                onLast(e.target.value)
                if (e.target.value.trim() !== '') setLastMissing(false)
              }}
              aria-invalid={lastMissing ? true : undefined}
              aria-describedby={lastMissing ? 'verify-last-error' : undefined}
              className="cre-inv4-field"
            />
          </label>
          {lastMissing ? (
            <p id="verify-last-error" style={INVALID}>
              Enter your legal last name.
            </p>
          ) : null}
        </div>
      </div>

      <div style={ACTIONS}>
        <button type="submit" className="cre-inv4-cta">
          Continue
        </button>
      </div>

      {/* The demo fill — the same invisible, labelled corner as the email
          step's. */}
      <button
        type="button"
        aria-label="Fill in the demo learner’s name"
        title="Demo shortcut: fill in the demo learner’s name"
        style={DEMO_FILL}
        onClick={() => {
          onFirst(E2E_LEARNER_FIRST)
          onLast(E2E_LEARNER_LAST)
          setFirstMissing(false)
          setLastMissing(false)
        }}
      />
    </form>
  )
}

/** The banner's mark: a solid blue disc with a white i. The registry's
 *  `circle-info` is an outline, so this one is drawn here. */
/** The scalloped badge with a white tick — Font Awesome's badge-check outline
 *  (`src/icons/badge-check-thin.svg`), filled. Decorative: the status line
 *  says "Valid email format". */
function ValidEmailMark() {
  return (
    <svg data-valid-email width="18" height="18" viewBox="0 0 512 512" aria-hidden style={VALID_MARK}>
      <path
        fill="currentColor"
        d="M256 0c36.4 0 68.3 19.3 86.1 48.2 33-7.9 69.2 1.1 94.9 26.8s34.7 62 26.8 94.9C492.7 187.7 512 219.6 512 256s-19.3 68.3-48.2 86.1c7.9 33-1.1 69.2-26.8 94.9s-62 34.7-94.9 26.8C324.3 492.7 292.4 512 256 512s-68.3-19.3-86.1-48.2c-33 7.9-69.2-1.1-94.9-26.8s-34.7-62-26.8-94.9C19.3 324.3 0 292.4 0 256s19.3-68.3 48.2-86.1c-7.9-33 1.1-69.2 26.8-94.9s62-34.7 94.9-26.8C187.7 19.3 219.6 0 256 0z"
      />
      <path d="M170 262l60 62 112-140" fill="none" stroke="var(--color-fixed-light)" strokeWidth="50" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function InfoMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: 'none', marginTop: 1 }}>
      <circle cx="12" cy="12" r="11" fill="var(--color-inv4-focus)" />
      <path d="M12 11v6" stroke="var(--color-fixed-light)" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="12" cy="7.5" r="1.4" fill="var(--color-fixed-light)" />
    </svg>
  )
}

function formatCountdown(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

/**
 * "Log in to continue", and the two steps behind Forgot password? — rows 08,
 * 09 and 10 of the design page (2026-12-23, Afsana). What the pass changes
 * from V3's:
 *
 *   - Log in stays ON. Pressed with nothing typed it says "Enter your
 *     password."; the right password turns it into "Logging in…" and then
 *     opens the checkout — no separate Signing you in screen after it.
 *   - A wrong password is an alert over the fields that counts down from five
 *     tries. The fifth locks the account for 15 minutes and Log in goes off.
 *   - "Caps Lock is on" under the field while it is.
 *   - Need help? Contact us sits here rather than on Reset your password.
 *   - Reset your password opens with the address already in, read-only: the
 *     learner gave it on the step before. The button reads "Sending…".
 *   - Check your email says when a new link has gone out.
 *   - The way back is an outlined Back to log in button, and it returns focus
 *     to Forgot password?. V3 has ← Back in the corner.
 *
 * Any other password is accepted, as in V3; `wrong` is the demo's wrong one.
 */
function LoginStep({
  email,
  onLoggedIn,
  title = 'Log in to continue',
  lead = 'Welcome back! Enter your password.',
  onBack,
}: {
  email: string
  onLoggedIn: () => void
  /** The Log In flow's own words (2026-11-20) — the checkout's otherwise. */
  title?: string
  lead?: string
  onBack?: () => void
}) {
  const [view, setView] = useState<'login' | 'request' | 'sent'>('login')
  const [password, setPassword] = useState('')
  const [missing, setMissing] = useState(false)
  const [attemptsLeft, setAttemptsLeft] = useState(LOGIN_ATTEMPTS)
  const [alerted, setAlerted] = useState(false)
  const [loggingIn, setLoggingIn] = useState(false)
  const passwordRef = useRef<HTMLInputElement>(null)
  const forgotRef = useRef<HTMLButtonElement>(null)
  /* Back from the reset steps, focus returns to the link that opened them. */
  const [returned, setReturned] = useState(false)
  const locked = attemptsLeft === 0

  useEffect(() => {
    if (view !== 'login') return
    if (returned) forgotRef.current?.focus()
    else passwordRef.current?.focus()
  }, [view, returned])

  useEffect(() => {
    if (!loggingIn) return
    const timer = window.setTimeout(onLoggedIn, LOGGING_IN_MS)
    return () => window.clearTimeout(timer)
    // `onLoggedIn` is rebuilt every render; it is read once, when the hold ends.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loggingIn])

  /* The lock lifts by itself, with five tries again. */
  useEffect(() => {
    if (!locked) return
    const timer = window.setTimeout(() => {
      setAttemptsLeft(LOGIN_ATTEMPTS)
      setAlerted(false)
    }, LOGIN_LOCK_MS)
    return () => window.clearTimeout(timer)
  }, [locked])

  const backToLogin = () => {
    setReturned(true)
    setView('login')
  }

  if (view === 'request') {
    return <ResetRequestStep email={email} onSent={() => setView('sent')} onBack={backToLogin} />
  }
  if (view === 'sent') return <ResetSentStep email={email} onBack={backToLogin} />

  return (
    <form
      style={BODY}
      onSubmit={(e) => {
        e.preventDefault()
        if (loggingIn || locked) return
        if (password === '') {
          setMissing(true)
          passwordRef.current?.focus()
          return
        }
        if (password === V3_WRONG_DEMO_PASSWORD) {
          setAttemptsLeft((n) => Math.max(n - 1, 0))
          setAlerted(true)
          passwordRef.current?.focus()
          passwordRef.current?.select()
          return
        }
        setAlerted(false)
        setLoggingIn(true)
      }}
      noValidate
    >
      {onBack ? <V4CardBack onBack={onBack} /> : null}
      <img src="/brand/xcel-logo-new.svg" alt="XCEL Insurance Training by Colibri" style={CODE_LOGO} />
      <div style={HEAD}>
        <h2 id="verify-email-title" style={M_TITLE}>
          {title}
        </h2>
        <p id="verify-email-lead" style={M_LEAD}>
          {lead}
        </p>
      </div>

      {/* Keyed on the count, so each wrong try is a new alert and is read. */}
      {alerted ? (
        <div key={attemptsLeft} role="alert" style={ALERT}>
          <AlertMark />
          <div>
            <p style={ALERT_TITLE}>
              {locked
                ? 'Account temporarily locked'
                : attemptsLeft === 1
                  ? 'Last attempt before lockout.'
                  : `${attemptsLeft} of ${LOGIN_ATTEMPTS} attempts remaining.`}
            </p>
            <p id="login-alert-more" style={ALERT_TEXT}>
              {locked
                ? 'For your security, your account has been temporarily locked due to too many unsuccessful login attempts. Please try again in 15 minutes.'
                : 'Check your credentials and try again.'}
            </p>
          </div>
        </div>
      ) : null}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <label htmlFor="login-email" style={FIELD_GROUP}>
          <span style={FIELD_LABEL}>Email</span>
          <input id="login-email" type="email" value={email} readOnly className="cre-inv4-field" />
        </label>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
          <PasswordFieldV4
            id="login-password"
            label="Password"
            placeholder="Enter your password"
            autoComplete="current-password"
            value={password}
            onChange={(value) => {
              setPassword(value)
              setMissing(false)
            }}
            error={missing ? 'Enter your password.' : null}
            warnsCapsLock
            readOnly={loggingIn}
            inputRef={passwordRef}
          />
          <div>
            <button
              ref={forgotRef}
              type="button"
              className="cre-inv4-link"
              disabled={loggingIn}
              onClick={() => setView('request')}
            >
              Forgot password?
            </button>
          </div>
        </div>
      </div>

      <BusyButton
        busy={loggingIn}
        busyLabel="Logging in…"
        disabled={locked}
        /* Off for the wait, and says why. */
        aria-describedby={locked ? 'login-alert-more' : undefined}
      >
        Log in
      </BusyButton>
      <ContactUsLine />
      <p role="status" aria-live="polite" style={VISUALLY_HIDDEN}>
        {loggingIn ? 'Logging in' : ''}
      </p>
    </form>
  )
}

/** Row 09 — "Reset your password": the address, read-only, and Send reset
 *  link. The design's typed-in and "no account for that email" states are
 *  switched off there, since the address is never typed here. */
function ResetRequestStep({ email, onSent, onBack }: { email: string; onSent: () => void; onBack: () => void }) {
  const [sending, setSending] = useState(false)
  useFocusedTitle()
  useEffect(() => {
    if (!sending) return
    const timer = window.setTimeout(onSent, SENDING_MS)
    return () => window.clearTimeout(timer)
    // `onSent` is rebuilt every render; it is read once, when the hold ends.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sending])
  return (
    <form
      style={BODY}
      onSubmit={(e) => {
        e.preventDefault()
        setSending(true)
      }}
      noValidate
    >
      <img src="/brand/xcel-logo-new.svg" alt="XCEL Insurance Training by Colibri" style={CODE_LOGO} />
      <div style={HEAD}>
        <h2 id="verify-email-title" tabIndex={-1} style={FOCUSED_TITLE}>
          Reset your password
        </h2>
        <p id="verify-email-lead" style={M_LEAD}>
          Enter your email and we’ll send you a link to reset your password.
        </p>
      </div>
      <label htmlFor="reset-request-email" style={FIELD_GROUP}>
        <span style={FIELD_LABEL}>Email</span>
        <input id="reset-request-email" type="email" value={email.trim()} readOnly className="cre-inv4-field" />
      </label>
      <BusyButton busy={sending} busyLabel="Sending…">
        Send reset link
      </BusyButton>
      <button type="button" className="cre-inv4-cta2" disabled={sending} onClick={onBack}>
        Back to log in
      </button>
      <p role="status" aria-live="polite" style={VISUALLY_HIDDEN}>
        {sending ? 'Sending' : ''}
      </p>
    </form>
  )
}

/**
 * Row 10 — "Check your email". Resend link waits 30 seconds after every send,
 * the first included; the real wait is the system's.
 *
 * The reset itself is NOT in this modal (2026-11-19, Afsana): the email's link
 * opens Reset your password on a page of its own, in a new tab. For the demo a
 * click anywhere but the buttons — or the demo link — opens it.
 */
function ResetSentStep({ email, onBack }: { email: string; onBack: () => void }) {
  const [wait, setWait] = useState(RESEND_LINK_AFTER_S)
  const [sending, setSending] = useState(false)
  const [resent, setResent] = useState(false)
  useFocusedTitle()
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
  const [params] = useSearchParams()
  const openResetLink = () => {
    const q = new URLSearchParams(params)
    q.set('email', email.trim())
    window.open(`/end-to-end-demo/reset-password?${q.toString()}`, '_blank', 'noopener')
  }
  return (
    <div
      style={{ ...BODY, cursor: 'pointer' }}
      title="Demo: click to follow the reset link"
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest('button')) openResetLink()
      }}
    >
      <img src="/brand/xcel-logo-new.svg" alt="XCEL Insurance Training by Colibri" style={CODE_LOGO} />
      <div style={HEAD}>
        <h2 id="verify-email-title" tabIndex={-1} style={FOCUSED_TITLE}>
          Check your email
        </h2>
        {resent ? (
          <p style={RESENT_BANNER}>
            <CircleCheckSolid size={16} aria-hidden style={{ flex: 'none' }} />
            <span>A new link has been sent.</span>
          </p>
        ) : null}
        <p id="verify-email-lead" style={M_LEAD}>
          We sent a password reset link to <strong style={STRONG}>{email.trim()}</strong>. Follow the instructions in
          the email to reset your password. Be sure to check your spam or junk folders.
        </p>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <BusyButton
          type="button"
          busy={sending}
          busyLabel="Sending…"
          disabled={wait > 0}
          onClick={() => {
            setResent(false)
            setSending(true)
          }}
        >
          Resend link
        </BusyButton>
        {wait > 0 ? (
          <p role="timer" aria-live="off" style={{ ...NOTE, lineHeight: '21px' }}>
            You can resend the link in {formatCountdown(wait)}
          </p>
        ) : null}
      </div>
      <button type="button" className="cre-inv4-cta2" disabled={sending} onClick={onBack}>
        Back to log in
      </button>
      {/* `data-demo-only`: the screenshot scripts hide it, so the pictures
          developers read show the design alone (2026-11-19, Afsana). */}
      <p data-demo-only style={{ ...NOTE, textAlign: 'center' }}>
        Demo:{' '}
        <button type="button" className="cre-inv4-link" onClick={openResetLink}>
          open the reset link in a new tab
        </button>
      </p>
      <p role="status" aria-live="polite" style={VISUALLY_HIDDEN}>
        {sending
          ? 'Sending'
          : wait <= 0
            ? 'You can now resend the link.'
            : resent
              ? 'A new link has been sent.'
              : ''}
      </p>
    </div>
  )
}

/** A step that opens on its heading, so a screen reader starts at the top. */
function useFocusedTitle() {
  useEffect(() => {
    document.getElementById('verify-email-title')?.focus()
  }, [])
}

function AlertMark() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="var(--color-inv4-error)"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      style={{ flex: 'none', marginTop: 1 }}
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 8v4M12 16h.01" />
    </svg>
  )
}

/* Wrong passwords before the account locks, and for how long. */
const LOGIN_ATTEMPTS = 5
const LOGIN_LOCK_MS = 15 * 60 * 1000

/* How long Logging in… and Sending… show — the demo's stand-in for the
   system's answer. */
const LOGGING_IN_MS = 2500
const SENDING_MS = 2200
const RESENDING_MS = 1200

/** KEYCLOAK'S LOG-IN WIDGET, ON A PAGE — 2026-11-20, Afsana: the Log In
 *  flow's Atlas arm. Swati (2026-11-18): it "needs to match the keycloak
 *  widget", so it IS the checkout modal's Log in step — the same form, eye,
 *  wrong password and Forgot password? — on a card of its own, then the
 *  modal's "Signing you in". Like the checkout's, it greets the learner by
 *  name and shows the address given on OCD's page, locked; unlike it, ← Back
 *  in the corner (2026-11-23, Afsana). */
export function KeycloakLogInCardV4({
  email,
  onSignedIn,
  onBack,
}: {
  email: string
  onSignedIn: () => void
  onBack: () => void
}) {
  const [signingIn, setSigningIn] = useState(false)
  useEffect(() => {
    if (!signingIn) return
    const timer = window.setTimeout(onSignedIn, LOADING_HANDOFF_MS)
    return () => window.clearTimeout(timer)
  }, [signingIn, onSignedIn])
  return (
    <section
      aria-labelledby={signingIn ? undefined : 'verify-email-title'}
      aria-label={signingIn ? 'Signing you in' : undefined}
      style={{ ...MODAL, ...PAD, maxHeight: 'none', overflowY: 'visible' }}
    >
      {signingIn ? (
        <V4CardSigningIn />
      ) : (
        /* The checkout's Log in to continue, as Afsana asked on 2026-11-23: a
           welcome line and the address locked in its field — with ← Back
           kept, to change it on the email step. (2026-11-20 to 11-23 it had
           neither.) */
        <LoginStep
          email={email}
          title="Log in"
          lead="Welcome back! Enter your password."
          onBack={onBack}
          onLoggedIn={() => setSigningIn(true)}
        />
      )}
    </section>
  )
}

/** "Need help? Contact us" — XCEL's contact page in a new tab, at the foot
 *  of Log in to continue (2026-12-23; V3's is on Reset your password, 2026-11-23, Afsana; "Can't log in? Contact us"
 *  until the same day, and "Visit our help center", drawn only, on Log in
 *  before that). */
function ContactUsLine() {
  return (
    <p style={{ ...NOTE, fontSize: 16, lineHeight: '24px', textAlign: 'center', alignSelf: 'stretch' }}>
      Need help?{' '}
      <a
        href={XCEL_CONTACT_US}
        target="_blank"
        rel="noopener noreferrer"
        className="cre-inv4-contact"
      >
        Contact us
        <span style={VISUALLY_HIDDEN}> (opens in a new tab)</span>
      </a>
    </p>
  )
}

/** RESET YOUR PASSWORD, ON ITS OWN PAGE — 2026-11-19, Afsana: the reset
 *  link in the email opens a page in a new tab, not a step of the checkout
 *  modal. The card is the modal's card, so the form, the rules and the eyes
 *  are the same ones; `ResetPasswordPageV3` centres it under a header.
 *  Reset password turns the card into Password reset: Email verified's green
 *  check and "Your password has been successfully reset!". No XCEL logo in
 *  either — the page's header carries it. */
export function ResetPasswordCardV4({ email }: { email: string }) {
  const [done, setDone] = useState(false)
  return (
    <section aria-labelledby="verify-email-title" style={{ ...MODAL, ...PAD, maxHeight: 'none', overflowY: 'visible' }}>
      {done ? <PasswordResetDone /> : <ResetPasswordStep email={email} onReset={() => setDone(true)} />}
    </section>
  )
}

/** Password reset — Email verified's layout and check, without its logo
 *  (2026-11-19, Afsana). */
function PasswordResetDone() {
  return (
    <div style={VERIFIED} role="status">
      {/* No logo — the page's header carries it (2026-11-19, Afsana). */}
      <span aria-hidden style={VERIFIED_RING}>
        <Check size={24} style={{ stroke: 'currentColor', strokeWidth: 28 }} />
      </span>
      <h2 id="verify-email-title" style={RESET_DONE_LINE}>
        Your password has been successfully reset!
      </h2>
    </div>
  )
}

/** "Reset your password" — 2026-11-12, Afsana. On its own page since
 *  2026-11-19 (above). The same meter and seven rules as the password
 *  the learner creates at the end of the flow, for continuity; Reset password
 *  stays off until every rule is met and both fields match. */
function ResetPasswordStep({ email, onReset }: { email: string; onReset: () => void }) {
  const [password, setPassword] = useState('')
  const [shown, setShown] = useState(false)
  const [confirm, setConfirm] = useState('')
  const [confirmShown, setConfirmShown] = useState(false)
  /* The mismatch speaks once the second field has something in it. */
  const mismatch = confirm.length > 0 && confirm !== password
  const ready = meetsInvitePasswordRulesV3(password, email.trim()) && confirm === password
  return (
    <form
      style={BODY}
      onSubmit={(e) => {
        e.preventDefault()
        if (ready) onReset()
      }}
      noValidate
    >
      {/* No logo — the page's header carries it (2026-11-19, Afsana). */}
      <div style={HEAD}>
        <h2 id="verify-email-title" style={TITLE}>
          Reset your password
        </h2>
        <p id="verify-email-lead" style={LEAD}>
          Create a new password for <strong style={STRONG}>{email.trim()}</strong>.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <label htmlFor="reset-password" style={FIELD_GROUP}>
          <span style={FIELD_LABEL}>
            New Password <span aria-hidden>*</span>
          </span>
          <span style={{ position: 'relative', display: 'block' }}>
            <input
              id="reset-password"
              type={shown ? 'text' : 'password'}
              required
              autoComplete="new-password"
              placeholder="Enter password..."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="cre-inv4-field"
              style={{ ...FIELD, paddingRight: 40 }}
            />
            <button
              type="button"
              onClick={() => setShown((v) => !v)}
              aria-label={shown ? 'Hide new password' : 'Show new password'}
              aria-pressed={shown}
              style={EYE_ACCOUNT}
            >
              <PasswordEyeV3 slashed={shown} />
            </button>
          </span>
        </label>
        <InvitePasswordChecklistV3 password={password} username={email.trim()} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label htmlFor="reset-confirm" style={FIELD_GROUP}>
            <span style={FIELD_LABEL}>
              Confirm New Password <span aria-hidden>*</span>
            </span>
            <span style={{ position: 'relative', display: 'block' }}>
              <input
                id="reset-confirm"
                type={confirmShown ? 'text' : 'password'}
                required
                autoComplete="new-password"
                placeholder="Re-enter password..."
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                aria-invalid={mismatch}
                aria-describedby={mismatch ? 'reset-mismatch' : undefined}
                className="cre-inv4-field"
                /* No red stroke — the line under it is enough (2026-11-18,
                   Afsana). */
                style={{ ...FIELD, paddingRight: 40 }}
              />
              <button
                type="button"
                onClick={() => setConfirmShown((v) => !v)}
                aria-label={confirmShown ? 'Hide confirm new password' : 'Show confirm new password'}
                aria-pressed={confirmShown}
                style={EYE_ACCOUNT}
              >
                <PasswordEyeV3 slashed={confirmShown} />
              </button>
            </span>
          </label>
          {mismatch ? (
            <p id="reset-mismatch" role="alert" style={INVALID}>
              Passwords do not match.
            </p>
          ) : null}
        </div>
      </div>

      <div style={ACTIONS}>
        <button type="submit" className="cre-inv4-cta" disabled={!ready} aria-disabled={!ready} style={ready ? CTA : CTA_OFF}>
          Reset password
        </button>
      </div>

      {/* The demo fill — the same invisible corner as the ending's. */}
      <button
        type="button"
        aria-label="Fill in a new demo password"
        title="Demo shortcut: fill in a new demo password"
        style={DEMO_FILL}
        onClick={() => {
          setPassword(RESET_DEMO_PASSWORD)
          setConfirm(RESET_DEMO_PASSWORD)
        }}
      />
    </form>
  )
}

/* A valid new password for the demo fill — every rule met. */
const RESET_DEMO_PASSWORD = 'Navarro#2027'

/** XCEL's contact page — the Log In flow's "Need help? Contact us". */
const XCEL_CONTACT_US = 'https://www.xcelsolutions.com/contact-us'

const VISUALLY_HIDDEN: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
}

/* ── Styles — the file's ────────────────────────────────────────────────── */

const SCRIM: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 1000,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 24,
  /* XCEL's charcoal backdrop (2026-11-24). */
  background: 'var(--color-xcel-overlay)',
}

/* 460 wide and the buttons full width: the file's stylesheet overrides its
   own markup's 560 (`[role=dialog] { width: 460px !important }`). */
const MODAL: CSSProperties = {
  boxSizing: 'border-box',
  position: 'relative',
  width: 460,
  maxWidth: 'calc(100vw - 48px)',
  maxHeight: '100%',
  overflowY: 'auto',
  padding: '36px 36px 32px',
  background: 'var(--color-fixed-light)',
  boxShadow: '0 10px 30px var(--color-e2e-form-shadow)',
  borderRadius: 8,
}

/* The modal's card in XCEL's corners and shadow (2026-11-24, Afsana: "card —
   5px corners, stronger shadow over a charcoal backdrop"). The width and
   padding stay; the reset PAGE keeps MODAL as it was. */
const M_CARD: CSSProperties = {
  ...MODAL,
  borderRadius: 5,
  boxShadow: '0 0 12px 2px var(--color-xcel-modal-shadow)',
}

const BODY: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 20,
  width: '100%',
  margin: 0,
}

const MODAL_CLOSE: CSSProperties = { top: 16, right: 16, width: 32, height: 32 }

const VALID_MARK: CSSProperties = {
  position: 'absolute',
  right: 14,
  top: '50%',
  transform: 'translateY(-50%)',
  color: 'var(--color-inv4-valid)',
  pointerEvents: 'none',
}

const HEAD: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 8 }

/* The page cards' title — the reset page and OCD's Log in card. 22 / 30
   until 2026-11-25, then 24 / 28 with the modals (see PAD). */
const TITLE: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontWeight: 800,
  fontSize: 24,
  lineHeight: '28px',
  color: 'var(--color-text-primary)',
}


/* Password reset's line: smaller than a title and not bold (2026-11-19,
   Afsana) — 16px regular, a step above the 14px body. */
const RESET_DONE_LINE: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontWeight: 400,
  fontSize: 16,
  lineHeight: '24px',
  color: 'var(--color-text-primary)',
}

/* THE MODALS' TYPE AND BUTTONS IN XCEL'S (2026-11-24, Afsana): header Avenir
   Heavy 18 / 27, text Avenir Book 14 / 21 (Afsana, the same day: 18 / 27
   read too big in a 460 card, then 16 / 21, then 14 / 21; small notes stay
   13), buttons Avenir Medium
   18 / 25 in
   XCEL red with the lighter red on hover (.cre-xcel-btn — the colour lives in
   the class so the hover can work). Only the modals take these: the reset
   page and the Log In page cards keep TITLE, LEAD and CTA.

   THEN, 2026-11-25 (Afsana) — tried on Enter your email to continue first,
   then on every screen she named: header 24 / 28, button 16 / 24, field
   error 13 / 18, Need help? Contact us 16 / 24, 32px padding on every side.
   The paragraph, field name and field text stay 14. Her list: Enter your
   email, Verify your email, Enter your name, Log in to continue, Reset your
   password (enter email), Check your email, the reset page; on the Log In
   flow, OCD's Log in card, Keycloak's Log in card and its Reset your
   password; and Finish setting up your account (its own file). Email
   verified and Signing you in were not on it, so they keep 18 / 27
   (V_TITLE) and M_CARD's 36 36 32. */
const M_TITLE: CSSProperties = { margin: 0, fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: 24, lineHeight: '28px', color: 'var(--color-inv4-body)' }

/* A heading that takes focus when its step opens: no ring, it is not a stop. */
const FOCUSED_TITLE: CSSProperties = { ...M_TITLE, outline: 'none' }

/* Email verified's title — the 2026-11-24 size, kept (see above). */
const V_TITLE: CSSProperties = { ...M_TITLE, fontSize: 18, lineHeight: '27px' }

/* 32px on every side — the modal steps on her list, and the three cards. */
const PAD: CSSProperties = { padding: 32 }

const M_LEAD: CSSProperties = { margin: 0, fontFamily: 'var(--font-body)', fontWeight: 400, fontSize: 14, lineHeight: '21px', color: 'var(--color-inv4-body)' }

/* Bold inside a lead — the address. */
const STRONG: CSSProperties = { fontWeight: 700, color: 'var(--color-inv4-text)' }

/* V4: the buttons are `.cre-inv4-cta` — 52 tall, 8px corners, Open Sans
   600 16 / 24, red with a darker hover, a blue focus ring, grey only while
   disabled. Nothing inline, so the class's states can show. */

const LEAD: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  lineHeight: '21px',
  color: 'var(--color-text-primary)',
}

const FIELD_GROUP: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
  minWidth: 0,
}

const FIELD_LABEL: CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontWeight: 600,
  fontSize: 14,
  lineHeight: '19px',
  color: 'var(--color-inv4-text)',
}

/* V4: the fields are `.cre-inv4-field` (48 tall, 8px corners, the ring and
   the red edge). Nothing inline but what a field adds for its eye. */
const FIELD: CSSProperties = {}

/* A field the learner cannot change: grey, no lock — the checkout's
   FIELD_DISABLED (2026-11-13, Afsana). */
const FIELD_DISABLED: CSSProperties = {
  background: 'var(--color-inv4-readonly-fill)',
  borderColor: 'var(--color-inv4-readonly-edge)',
  color: 'var(--color-inv4-muted)',
  cursor: 'not-allowed',
}

/* Code resent — light green, the success scale's lightest fill. */
const RESENT_BANNER: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  margin: '4px 0',
  padding: '10px 12px',
  borderRadius: 6,
  border: '1px solid var(--color-inv4-sent-edge)',
  background: 'var(--color-inv4-sent-fill)',
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  lineHeight: '20px',
  color: 'var(--color-inv4-sent-text)',
}

/* The legal-name note over the name fields (2026-12-23). */
const INFO_BANNER: CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: 10,
  padding: '12px 14px',
  borderRadius: 6,
  border: '1px solid var(--color-inv4-info-edge)',
  background: 'var(--color-inv4-info-fill)',
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  lineHeight: '20px',
  color: 'var(--color-inv4-text)',
}

/* A wrong password (row 08). */
const ALERT: CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: 10,
  padding: '14px 16px',
  borderRadius: 8,
  border: '1px solid var(--color-inv4-alert-edge)',
  background: 'var(--color-inv4-alert-fill)',
  fontFamily: 'var(--font-body)',
  color: 'var(--color-inv4-text)',
}
const ALERT_TITLE: CSSProperties = { margin: 0, fontWeight: 600, fontSize: 15, lineHeight: '21px' }
const ALERT_TEXT: CSSProperties = { margin: '2px 0 0', fontSize: 14, lineHeight: '21px' }

/* Smaller than the lead's 14 (2026-11-05, Afsana), in the error red —
   12 / 16 until 2026-11-25, then 13 / 18 (see M_TITLE). */
const INVALID: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontWeight: 500,
  fontSize: 13,
  lineHeight: '18px',
  color: 'var(--color-inv4-error)',
}

const NOTE: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  lineHeight: '24px',
  color: 'var(--color-inv4-muted)',
}

/* "Didn't receive the code?" / "Code expired?" — the bold half of the note,
   then the countdown or the link, wrapping together. */
const NOTE_ROW: CSSProperties = { ...NOTE, display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 6 }
const NOTE_BOLD: CSSProperties = { fontWeight: 600, color: 'var(--color-inv4-text)' }

/* The header's own mark, smaller, centred over the email, code and log-in
   steps' headings and the Signing you in hold (2026-11-03, Afsana). */
/* The new XCEL lockup at the design page's 56 (2026-12-23); V3's is 132 × 42. */
const CODE_LOGO: CSSProperties = { display: 'block', width: 'auto', height: 56, alignSelf: 'center' }

/* Under Confirm: the resend line, then Use a different email. */
const RESEND_GROUP: CSSProperties = { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }

const CODE_GROUP: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 8 }

const CODE_ROW: CSSProperties = { display: 'flex', gap: 12, justifyContent: 'center' }

/* V4: the boxes are `.cre-inv4-field.cre-inv4-code` — 54 × 66, and a red
   line along the bottom of each on an error, from `aria-invalid`. */

/* The fields themselves take no stroke — email, password and confirm show
   only the red line under them (2026-11-18, Afsana). The code boxes keep it. */

/* A field with its error line under it, 6px apart — as the password's. */
const FIELD_AND_ERROR: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6 }

/* The card's buttons, stacked. */
const ACTIONS: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: 14,
  paddingTop: 4,
}

/* The cards' buttons — `.cre-inv4-cta`, as the modal's. */
const CTA: CSSProperties = {}
const CTA_OFF: CSSProperties = {}

const DEMO_FILL: CSSProperties = {
  position: 'absolute',
  right: 0,
  bottom: 0,
  width: 44,
  height: 44,
  padding: 0,
  border: 'none',
  background: 'transparent',
  cursor: 'default',
}

const EYE: CSSProperties = {
  position: 'absolute',
  right: 10,
  top: 10,
  display: 'inline-flex',
  padding: 0,
  border: 'none',
  background: 'none',
  cursor: 'pointer',
}

/* Every password eye in V3 is Keycloak's, as on Change Password in Account
   Details (2026-11-19, Afsana: "all eye icons should match in the password
   fields" … "not supposed to have a pupil") — `PasswordEyeV3`, in the
   secondary text colour, always visible. Centred on the field rather than
   pinned at a top offset, so the 20px drawing sits mid-field. */
const EYE_ACCOUNT: CSSProperties = {
  ...EYE,
  top: '50%',
  transform: 'translateY(-50%)',
  color: 'var(--color-text-secondary)',
}

/* "Signing you in" — the file's: the spinner alone in the dialog, as on
   "Placing your order". */
/* The logo centred over the spinner, as on the email, code and log-in steps
   (2026-11-03, Afsana). */
/* Smaller than the loading page's 72 (2026-11-03, Afsana). */
const SIGNING_SPINNER = 48

const VERIFIED: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 20,
  padding: '16px 0 12px',
  textAlign: 'center',
}

const VERIFIED_RING: CSSProperties = {
  display: 'grid',
  placeItems: 'center',
  width: 56,
  height: 56,
  borderRadius: '50%',
  border: '2px solid var(--color-success-600)',
  background: 'var(--color-e2e-verified-fill)',
  color: 'var(--color-success-600)',
}

const SIGNING_IN: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 28,
  padding: '4px 0 20px',
}

/** The card's title, grey rule and lead, for a card drawn outside this file —
 *  OCD's log-in page on the Log In flow (2026-11-20, Afsana: "add the 'Log in'
 *  header and the grey line under it that exist in the keycloak widget to
 *  maintain consistency"). The same objects, so the two cannot drift. */
export function V4CardHead({ title, lead }: { title: string; lead?: string }) {
  return (
    <div style={HEAD}>
      <h1 style={TITLE}>{title}</h1>
      {lead ? <p style={LEAD}>{lead}</p> : null}
    </div>
  )
}

/** ← Back, in a card's top left corner — the Log In flow's way back to the
 *  email step to change the address (2026-11-20, Afsana). ⚠ ITS OWN ROW, the
 *  first in the card, above the logo — not laid over the logo's row: Afsana,
 *  the same day, "a bit more space between the row that contains the back
 *  link and the row that contains the centered xcel logo". The card's gap is
 *  that space. */
export function V4CardBack({ onBack }: { onBack: () => void }) {
  return (
    <button type="button" onClick={onBack} style={CARD_BACK}>
      <ArrowLeft size={14} aria-hidden />
      Back
    </button>
  )
}

const CARD_BACK: CSSProperties = {
  /* Left, in a column that centres; pulled up and out by its own padding so
     it sits where it did in the corner (20 in from the top and side). */
  alignSelf: 'flex-start',
  margin: '-16px 0 0 -16px',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '4px 6px',
  border: 'none',
  borderRadius: 4,
  background: 'transparent',
  /* The brick of the card's Log in button (2026-11-20, Afsana: "the back
     button with the arrow should be red"). */
  color: 'var(--color-xcel-brick-600)',
  fontFamily: 'var(--font-body)',
  fontWeight: 800,
  fontSize: 14,
  cursor: 'pointer',
}

/** The card's text field — rounded, the light fill, Avenir — for a card drawn
 *  outside this file: OCD's log-in page on the Log In flow (2026-11-20, Afsana:
 *  "the same field design (rounded corners) as the keycloak fields"). `locked`
 *  is the grey of an address already given. */
export function V4CardInput({ locked = false, ...input }: InputHTMLAttributes<HTMLInputElement> & { locked?: boolean }) {
  return (
    <input
      {...input}
      readOnly={locked || input.readOnly}
      className="cre-inv4-field"
      style={locked ? { ...FIELD, ...FIELD_DISABLED } : FIELD}
    />
  )
}

/** The card's primary button — full width, the brick, grey and off until
 *  `ready` — for the same card (2026-11-20, Afsana: Continue "match the
 *  styling of the log in button"). */
export function V4CardSubmit({ ready, children }: { ready: boolean; children: ReactNode }) {
  return (
    <div style={ACTIONS}>
      <button type="submit" className="cre-inv4-cta" disabled={!ready} aria-disabled={!ready} style={ready ? CTA : CTA_OFF}>
        {children}
      </button>
    </div>
  )
}

/** "Signing you in" — the logo over the spinner, as the checkout modal holds
 *  on — for a card drawn outside this file: OCD's, after the right password
 *  on the Log In flow (2026-11-20, Afsana), and Keycloak's above. */
export function V4CardSigningIn() {
  return (
    <div style={SIGNING_IN}>
      <img src="/brand/xcel-logo-new.svg" alt="XCEL Insurance Training by Colibri" style={CODE_LOGO} />
      <XcelLoadingStatus message="Signing you in" size={SIGNING_SPINNER} />
    </div>
  )
}
