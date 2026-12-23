import { useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { InvitePasswordChecklistV4 } from '@/components/e2e/InvitePasswordChecklistV4'
import { PasswordFieldV4 } from '@/components/e2e/inviteV4Parts'
import { meetsInvitePasswordRulesV3 } from '@/data/invitePasswordRulesV3'

/**
 * THE LAST STEP, V4 — rows 06 and 06b of the Revised eCommerce and Identity
 * Designs page (2026-12-23, Afsana). The card on the thank-you page's right
 * half: "Finish setting up your account" for a learner new to Atlas, "Start
 * learning" for one who has an account. V3's are inline in
 * `InvitedConfirmationPageV3`; what the pass changes:
 *
 *   - Open Sans, and no grey rule under the title;
 *   - 48px fields with the blue focus ring, and "Caps Lock is on" while it is;
 *   - Confirm stays ON, and pressing it says what to fix and goes there. V3's
 *     is grey until everything is right.
 */

/** Row 06. */
export function FinishSetupCardV4({ email, onDone }: { email: string; onDone: () => void }) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [passwordError, setPasswordError] = useState<string | null>(null)
  /* A rule is missed: the red edge alone, no line (2026-12-23, Afsana). The
     unticked rules say which. */
  const [missesRules, setMissesRules] = useState(false)
  const [confirmError, setConfirmError] = useState<string | null>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const confirmRef = useRef<HTMLInputElement>(null)
  return (
    <Card>
      <form
        noValidate
        style={BODY}
        onSubmit={(e) => {
          e.preventDefault()
          setConfirmError(null)
          if (!meetsInvitePasswordRulesV3(password, email)) {
            setPasswordError(password === '' ? 'Enter a password.' : null)
            setMissesRules(password !== '')
            passwordRef.current?.focus()
            return
          }
          setPasswordError(null)
          setMissesRules(false)
          if (confirm !== password) {
            setConfirmError(confirm === '' ? 'Re-enter your password.' : 'Passwords do not match.')
            confirmRef.current?.focus()
            return
          }
          onDone()
        }}
      >
        <Head title="Finish setting up your account">
          Create a password to set up your account for <strong style={EMAIL}>{email}</strong>.
        </Head>
        <PasswordFieldV4
          id="last-step-password"
          label="Password"
          placeholder="Enter password…"
          autoComplete="new-password"
          value={password}
          onChange={(value) => {
            setPassword(value)
            if (value) setPasswordError(null)
            if (meetsInvitePasswordRulesV3(value, email)) setMissesRules(false)
            if (confirm === value) setConfirmError(null)
          }}
          error={passwordError}
          invalid={missesRules}
          describedBy="last-step-rules"
          warnsCapsLock
          inputRef={passwordRef}
        />
        <InvitePasswordChecklistV4 id="last-step-rules" password={password} username={email} />
        <PasswordFieldV4
          id="last-step-confirm"
          label="Confirm password"
          name="confirm password"
          placeholder="Re-enter password…"
          autoComplete="new-password"
          value={confirm}
          onChange={(value) => {
            setConfirm(value)
            if (value === password) setConfirmError(null)
          }}
          error={confirmError}
          inputRef={confirmRef}
        />
        <button type="submit" className="cre-inv4-cta">
          Confirm
        </button>
        {/* The demo fill — the same invisible, labelled corner as V3's. */}
        <button
          type="button"
          aria-label="Fill in the demo learner’s password"
          title="Demo shortcut: fill in the demo learner’s password"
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
    </Card>
  )
}

/** Row 06b. */
export function StartLearningCardV4({ onStart }: { onStart: () => void }) {
  return (
    <Card>
      <div style={BODY}>
        <Head title="Start learning">Begin your learning journey today.</Head>
        <button type="button" className="cre-inv4-cta" onClick={onStart}>
          Start Course
        </button>
      </div>
    </Card>
  )
}

function Card({ children }: { children: ReactNode }) {
  return (
    <div className="cre-inv4" style={CARD}>
      {children}
    </div>
  )
}

/* `sign-in` is what the page's section is labelled by. */
function Head({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <p style={EYEBROW}>Last step</p>
      <h2 id="sign-in" style={TITLE}>
        {title}
      </h2>
      <p style={LEAD}>{children}</p>
    </div>
  )
}

/* V3's demo password, so the same shortcut fills the same value. */
const DEMO_PASSWORD = 'Navarro#2026'

const CARD: CSSProperties = {
  position: 'relative',
  boxSizing: 'border-box',
  width: 440,
  maxWidth: '100%',
  padding: 32,
  borderRadius: 6,
  background: 'var(--color-fixed-light)',
  boxShadow: '0 6px 20px var(--color-e2e-form-shadow)',
}

const BODY: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 20, margin: 0 }

const EYEBROW: CSSProperties = {
  margin: '0 0 -8px',
  fontWeight: 700,
  fontSize: 11,
  letterSpacing: '0.1em',
  textTransform: 'uppercase',
  color: 'var(--color-xcel-brick-600)',
}

const TITLE: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontWeight: 700,
  fontSize: 24,
  lineHeight: '28px',
  color: 'var(--color-inv4-body)',
}

const LEAD: CSSProperties = { margin: 0, fontSize: 14, lineHeight: '21px', color: 'var(--color-inv4-body)' }

/* Allowed to break: a long address would push the card wider than 440. */
const EMAIL: CSSProperties = { fontWeight: 700, color: 'var(--color-inv4-text)', overflowWrap: 'anywhere' }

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
