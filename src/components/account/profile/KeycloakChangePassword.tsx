import { useCallback, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { InvitePasswordChecklistV3 } from '@/components/e2e/InvitePasswordChecklistV3'
import { meetsInvitePasswordRulesV3 } from '@/data/invitePasswordRulesV3'
import { ForgotPasswordModal } from './ForgotPasswordModal'
import { PanelFooter } from './profileFormBits'
import { introTextStyle, panelBodyStyle } from './profileFormStyles'

/**
 * KEYCLOAK'S "CHANGE PASSWORD" — 2026-11-12, Afsana. Update Password on the
 * Edit Account Details sheet embeds Keycloak's Change Password widget as its
 * Update Password step, the way Update Email Address sits in the sheet: the
 * account's password lives in Keycloak, so the product hands the change to
 * Keycloak's widget rather than drawing a form of its own. It was behind
 * `account-keycloak-change-password` until that flag was retired, 2026-12-29;
 * the sheet's own step is Archive row `account-pages-before-keycloak`.
 *
 * ⚠ ONE ARM SINCE 2026-11-13 (Afsana: "we do not need side panel (current)
 * and keycloak modal anymore"). The control briefly offered a modal and the
 * old side panel beside this embed; the modal's dialog, logo and scrim are in
 * this file's history (commit 28910263), not in the tree.
 *
 * ⚠ THE RULES AND THE STRENGTH BAR ARE THE INVITE FLOW'S, not the sheet's.
 * Under New Password sits `InvitePasswordChecklistV3`, the block a learner
 * sees the first time they set a password — one policy, drawn the same way
 * wherever a password is set. The sheet's older list (`passwordRequirements`)
 * is left in the repo, unreferenced since the flag was retired.
 *
 * ⚠ THE BUTTONS ARE THE DESIGN SYSTEM'S, not Keycloak's brick (2026-11-13,
 * Afsana: "match the established design system by jill … the update email
 * panel"). It ends in the sheet's own `PanelFooter` on the neutral band, as
 * Update Email Address does — but Cancel first and the primary reading Save
 * Password (2026-11-13, Afsana: "switch the location … change the 'change
 * password' text to 'save password'").
 *
 * ⚠ NO HEADING OF ITS OWN (2026-11-13, Afsana). The sheet's title already
 * says Update Password, so a second "Change Password" and its rule would name
 * the step twice; the lead sits in the sheet step's own size (2026-11-16,
 * Afsana: it now says what to do rather than the old security line).
 *
 * ⚠ NO SIGN-OUT (2026-11-19, Afsana: "we are not logging them out after
 * they have changed their password"). The open item is closed: a change
 * closes the sheet and toasts, and the learner stays signed in. The
 * signed-out card and its `account-password-change-outcome` control are in
 * this file's history, not in the tree.
 *
 * It reads the passwords and never keeps them past close — nothing here
 * stores or logs a value.
 */
export function KeycloakChangePassword({
  email,
  onChanged,
  onCancel,
}: {
  /** The learner's email — what "be different from email" compares against. */
  email: string
  /** Called on a successful change. */
  onChanged: () => void

  onCancel: () => void
}) {
  const id = useId()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [forgotOpen, setForgotOpen] = useState(false)
  const forgotRef = useRef<HTMLButtonElement>(null)
  /* Closing the modal puts focus back on the link that opened it. */
  const closeForgot = useCallback(() => {
    setForgotOpen(false)
    forgotRef.current?.focus()
  }, [])

  /* Keycloak refuses a new password equal to the current one; say so here
     rather than after submit. */
  const sameAsCurrent = next.length > 0 && current.length > 0 && next === current
  const confirmMismatch = confirm.length > 0 && confirm !== next
  const meetsRules = meetsInvitePasswordRulesV3(next, email)
  const canSubmit = current.length > 0 && meetsRules && !sameAsCurrent && confirm === next

  /* SAVE PASSWORD IS ALWAYS ACTIVE (2026-12-18, Afsana: "save changes should be
     in its active state"). A click on a form that is not ready saves nothing:
     from then on each field that is empty or wrong says so under it, clearing
     as it is fixed, and the cursor goes to the first. Before a click the
     errors stay as they were — only what is being typed. */
  const [tried, setTried] = useState(false)
  const currentError = tried && current.length === 0 ? 'Enter your current password' : null
  const nextError = sameAsCurrent
    ? 'Your new password must be different from your current password'
    : tried && next.length === 0
      ? 'Enter a new password'
      : null
  /* Rules not met: the red edge and the cursor, no line of its own (2026-12-24,
     Afsana) — the checklist under the field already says which are missing. */
  const nextInvalid = nextError != null || (tried && !meetsRules)
  const confirmError = confirmMismatch
    ? 'Both passwords must match'
    : tried && confirm.length === 0
      ? 'Confirm your new password'
      : null

  const submit = () => {
    if (!canSubmit) {
      setTried(true)
      requestAnimationFrame(() => {
        document.querySelector<HTMLElement>(`[id^="${id}"][aria-invalid="true"]`)?.focus()
      })
      return
    }
    console.info('account:keycloak-change-password')
    onChanged()
  }

  return (
    <>
      <form
        style={panelBodyStyle}
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <p style={introTextStyle}>
          Enter your current password and create a new one that meets the requirements below.
        </p>

        {/* Forgot password? — 2026-11-19, Afsana: under Current Password as on
            the sheet's own step, but in the invite flow's blue link (`FORGOT`
            in `VerifyEmailModalV3`), not the old step's red, and no lock.
            It opens Reset your password, then Check your email
            (`ForgotPasswordModal`), as Reset 03 and 04 of the design page. */}
        <div style={FIELD_STACK}>
          <PasswordField
            id={`${id}-current`}
            label="Current Password"
            placeholder="Enter current password"
            value={current}
            onChange={setCurrent}
            autoComplete="current-password"
            invalid={currentError != null}
            describedBy={currentError ? `${id}-current-error` : undefined}
          />
          {currentError ? (
            <p id={`${id}-current-error`} role="alert" aria-live="polite" className="cre-acct-err">
              {currentError}
            </p>
          ) : null}
          <button
            ref={forgotRef}
            type="button"
            className="cre-kc-forgot"
            style={FORGOT}
            onClick={() => setForgotOpen(true)}
          >
            Forgot password?
          </button>
        </div>

        <div style={FIELD_STACK}>
          <PasswordField
            id={`${id}-new`}
            label="New Password"
            placeholder="Enter new password"
            value={next}
            onChange={setNext}
            autoComplete="new-password"
            invalid={nextInvalid}
            describedBy={`${id}-new-rules ${id}-new-error`}
          />
          <p id={`${id}-new-error`} role="alert" aria-live="polite" className="cre-acct-err">
            {nextError ?? ''}
          </p>
          <div id={`${id}-new-rules`}>
            <InvitePasswordChecklistV3 password={next} username={email} />
          </div>
        </div>

        <div style={FIELD_STACK}>
          <PasswordField
            id={`${id}-confirm`}
            label="Confirm New Password"
            placeholder="Confirm new password"
            value={confirm}
            onChange={setConfirm}
            autoComplete="new-password"
            invalid={confirmError != null}
            describedBy={`${id}-confirm-error`}
          />
          <p id={`${id}-confirm-error`} role="alert" aria-live="polite" className="cre-acct-err">
            {confirmError ?? ''}
          </p>
        </div>
      </form>
      <PanelFooter
        saveLabel="Save Password"
        saveDisabled={false}
        onSave={submit}
        onCancel={onCancel}
        cancelFirst
      />
      {forgotOpen ? <ForgotPasswordModal accountEmail={email} onClose={closeForgot} /> : null}
    </>
  )
}

/**
 * Keycloak's field: the eye is always there, empty or not, which is where it
 * differs from the sheet's `PasswordInput`. Per-field state, so revealing one
 * field reveals only that one.
 */
function PasswordField({
  id,
  label,
  placeholder,
  value,
  onChange,
  autoComplete,
  invalid,
  describedBy,
}: {
  id: string
  label: string
  placeholder: string
  value: string
  onChange: (v: string) => void
  autoComplete: string
  invalid?: boolean
  describedBy?: string
}) {
  const [shown, setShown] = useState(false)
  /* Caps Lock, read off each key while this field has focus — the design's
     warning state: the edge does not change, a line under the field says so. */
  const [caps, setCaps] = useState(false)
  const readCaps = (e: KeyboardEvent<HTMLInputElement>) => setCaps(e.getModifierState('CapsLock'))
  return (
    <div style={FIELD_GROUP}>
      {/* The field states of the Revised eCommerce Designs' Components & states
          tab (2026-12-18, Afsana) — every one is `.cre-acct-*` in tokens.css. */}
      <label htmlFor={id} className="cre-acct-label" style={{ margin: 0 }}>
        {label}
      </label>
      <div className="cre-acct-pw">
        <input
          id={id}
          type={shown ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={readCaps}
          onKeyUp={readCaps}
          onBlur={() => setCaps(false)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={invalid || undefined}
          aria-describedby={[describedBy, caps ? `${id}-caps` : null].filter(Boolean).join(' ') || undefined}
          className="cre-acct-field"
        />
        <button
          type="button"
          className="cre-acct-eye"
          onClick={() => setShown((v) => !v)}
          aria-label={`${shown ? 'Hide' : 'Show'} ${label}`}
          aria-pressed={shown}
        >
          <KeycloakEye slashed={shown} />
        </button>
      </div>
      {caps ? (
        <p id={`${id}-caps`} className="cre-acct-warn" role="status">
          <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" />
            <path d="M12 9v4M12 17h.01" />
          </svg>
          <span>Caps Lock is on</span>
        </p>
      ) : null}
    </div>
  )
}

/**
 * KEYCLOAK'S EYE, 1:1 (2026-11-19, Afsana: "match the eye icon 1:1 … there
 * is no need for a pupil"). An almond outline round a hollow ring — no filled
 * pupil, which is why it is drawn here rather than taken from `@/icons`
 * (Font Awesome's eye has one). Open while the password is hidden; slashed
 * once it is shown.
 */
function KeycloakEye({ slashed }: { slashed: boolean }) {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" aria-hidden style={{ display: 'block' }}>
      <path
        d="M2 12c2.2-4.4 5.9-7 10-7s7.8 2.6 10 7c-2.2 4.4-5.9 7-10 7s-7.8-2.6-10-7Z"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <circle cx={12} cy={12} r={3.25} stroke="currentColor" strokeWidth={2} />
      {slashed ? <path d="M4 4l16 16" stroke="currentColor" strokeWidth={2} strokeLinecap="round" /> : null}
    </svg>
  )
}

/* ── Styles — Invite Flow V3's field register (`VerifyEmailModalV3`) ────── */

const FIELD_STACK: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 8 }

/* The invite flow's link (`FORGOT` in `VerifyEmailModalV3`), colour and all. */
const FORGOT: CSSProperties = {
  alignSelf: 'flex-start',
  padding: 0,
  border: 'none',
  background: 'none',
  fontFamily: 'var(--font-e2e-avenir)',
  /* Regular weight and underlined (2026-12-18, Afsana: "unbold it and
     underline"); it was 800. The underline is `.cre-kc-forgot` in tokens.css,
     because the app-wide no-underline rule is !important and an inline style
     cannot outrank it. */
  fontWeight: 400,
  fontSize: 13,
  color: '#00539a',
  cursor: 'pointer',
}

const FIELD_GROUP: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }

