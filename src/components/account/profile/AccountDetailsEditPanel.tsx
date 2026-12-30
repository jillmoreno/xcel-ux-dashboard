import { useId, useState, type CSSProperties } from 'react'
import { ArrowLeft, Lock, X } from '@/icons'
import { Sheet } from '@/components/ui/Sheet'
import { Toast } from '@/components/ui/Toast'
import { ActionRow, ActionRowGroup } from '@/components/ui/ActionRow'
import { KeycloakChangePassword } from './KeycloakChangePassword'
import { Field, InlineError, PanelFooter, TextInput } from './profileFormBits'
import { introTextStyle, panelBodyStyle } from './profileFormStyles'

/**
 * The Account Details pencil — a hub-and-detail sheet replacing the blank
 * `ProfileEditStubPanel` for this one card.
 *
 * ONE SHEET, THREE VIEWS (`choose` → `password` / `email`). It is the shape
 * `CourseDetailsPanel` already uses for its two-view sheet, and the reason is
 * the same: closing one container and opening another reads as "that failed,
 * here is something else", and the second sheet animates in from the edge the
 * first just left.
 *
 * ⚠ EVERY DISMISS GESTURE INSIDE A SUB-STEP GOES BACK, NOT OUT. Escape, the
 * backdrop and the header button all resolve to the same handler, so a learner
 * halfway through changing a password cannot land back on the Profile page by
 * pressing Escape once. Only Cancel in the footer closes outright — it is the
 * control that says so in words. See `dismiss` below.
 *
 * State is local and non-persistent, the pattern `InterestsCard` established:
 * a saved email updates the card immediately via `onEmailSaved` and is gone on
 * reload. There is no backend.
 */

export type AccountDetailsStep = 'choose' | 'password' | 'email'
type Step = AccountDetailsStep

type Props = {
  open: boolean
  onClose: () => void
  /** The email shown on the card — the "current" value both steps read. */
  currentEmail: string
  /** Lifts a saved email up to `AccountDetailsCard`'s local state. */
  onEmailSaved: (email: string) => void
  /** Where the sheet opens. The Profile page always opens on the chooser;
   *  `/account-panels` (the dev team's isolated link) opens on a step. */
  initialStep?: Step
}

export function AccountDetailsEditPanel({
  open,
  onClose,
  currentEmail,
  onEmailSaved,
  initialStep = 'choose',
}: Props) {
  const [step, setStep] = useState<Step>(initialStep)
  const [toast, setToast] = useState<{ title: string; body: string } | null>(null)

  /*
   * Reopening always starts at the chooser (or `initialStep`) — without this the sheet reopens on
   * whichever sub-step it was closed from, which looks like it never closed.
   *
   * ADJUSTED DURING RENDER, not in an effect. React's own "adjusting state when
   * a prop changes" pattern: comparing against the previous `open` and setting
   * state in the render body makes React re-render immediately, BEFORE anything
   * paints, so the chooser is the first thing drawn. The `useEffect` version
   * this replaces painted the stale sub-step for a frame first, and tripped
   * `react-hooks/set-state-in-effect` for exactly that reason.
   */
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setStep(initialStep)
  }

  const dismiss = step === 'choose' ? onClose : () => setStep('choose')

  const title =
    step === 'password'
      ? 'Update Password'
      : step === 'email'
        ? 'Update Email Address'
        : 'Edit Account Details'

  const closeWithToast = (t: { title: string; body: string }) => {
    setToast(t)
    onClose()
  }

  return (
    <>
      <Sheet open={open} onClose={dismiss} title={title}>
        {/* `display: contents` so the wrapper carries the token override
            without becoming a flex item of the Sheet's panel — the header,
            divider, body and footer stay direct children as before. The class
            has to live in here rather than on the Profile page, because a Sheet
            portals to document.body and inherits nothing from that tree. */}
        <div className="cre-account-actions" style={{ display: 'contents' }}>
        <header style={headerStyle}>
          <button
            type="button"
            aria-label={step === 'choose' ? 'Close Edit Account Details panel' : 'Back to Edit Account Details'}
            onClick={dismiss}
            className="cre-sheet-close cre-sheet-close--underline"
            style={closeButtonStyle}
          >
            {step === 'choose' ? <X size={14} aria-hidden /> : <ArrowLeft size={14} aria-hidden />}
            {/* The word in its own span so the hover underline (2026-12-18,
                Afsana: "'close' should be underlined"; Back too, the same
                day) sits under the word and not under the ✕ or the arrow. */}
            <span className="cre-sheet-close__label">{step === 'choose' ? 'Close' : 'Back'}</span>
          </button>
          <h2 style={titleStyle}>{title}</h2>
        </header>
        <div aria-hidden style={{ height: 1, background: 'var(--color-border-subtle)' }} />

        {step === 'choose' && <ChooserStep onPick={setStep} />}
        {/* Keycloak's Change Password (2026-11-12, Afsana), embedded in the
            sheet the way Update Email Address sits in it. The sheet's own
            `PasswordStep` went when `account-keycloak-change-password` was
            retired, 2026-12-29 — Archive row `account-pages-before-keycloak`. */}
        {step === 'password' && (
          <KeycloakChangePassword
            email={currentEmail}
            onCancel={onClose}
            onChanged={() =>
              closeWithToast({ title: 'Password updated', body: 'Your password has been changed.' })
            }
          />
        )}
        {step === 'email' && (
          <EmailStep
            currentEmail={currentEmail}
            onCancel={onClose}
            onSaved={(email) => {
              onEmailSaved(email)
              closeWithToast({ title: 'Email updated', body: `Your account email is now ${email}.` })
            }}
          />
        )}
        </div>
      </Sheet>

      {/* OUTSIDE the Sheet, and the panel stays mounted while `open` flips —
          the toast has to outlive the sheet that produced it. */}
      <Toast
        open={toast != null}
        onClose={() => setToast(null)}
        tone="success"
        title={toast?.title ?? ''}
        duration={3500}
      >
        {toast?.body ?? ''}
      </Toast>
    </>
  )
}

/* ─── Step 1 · chooser ─────────────────────────────────────────────────── */

/**
 * Rows, not tiles. Two square tiles side by side are the original mockup and
 * they do not reflow — at the sheet's narrow end they either shrink below a
 * comfortable tap target or stack into two big squares. A full-width row with
 * a detail line stacks natively and has room to say what each option does.
 */
/*
 * ⚠ NO UPDATE EMAIL ADDRESS (2026-12-14, Afsana: "in account details, remove
 * the 'update email address' option"). Update Password is the one row.
 * `EmailStep` below is kept and still reachable as a step — `/account-panels`
 * opens on it. The two-row chooser went with `account-keycloak-change-password`,
 * retired 2026-12-29 — Archive row `account-pages-before-keycloak`.
 */
function ChooserStep({ onPick }: { onPick: (s: Step) => void }) {
  return (
    <div style={panelBodyStyle}>
      <p style={introTextStyle}>What would you like to do?</p>
      <ActionRowGroup>
        <ActionRow
          Icon={Lock}
          label="Update Password"
          detail="Change the password you sign in with"
          onClick={() => onPick('password')}
          last
        />
      </ActionRowGroup>
    </div>
  )
}

/* ─── Step 3 · Update Email Address ────────────────────────────────────── */

/** Deliberately permissive — `something@something.tld` with no spaces. A
 *  prototype that rejects a real address is worse than one that accepts an
 *  implausible one, and the authority on an email's validity is the
 *  confirmation mail this prototype does not send. */
function looksLikeEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())
}

function EmailStep({
  currentEmail,
  onCancel,
  onSaved,
}: {
  currentEmail: string
  onCancel: () => void
  onSaved: (email: string) => void
}) {
  const id = useId()
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')

  const trimmed = next.trim()
  const shapeBad = next.length > 0 && !looksLikeEmail(next)
  const sameAsCurrent =
    next.length > 0 && trimmed.toLowerCase() === currentEmail.trim().toLowerCase()
  const nextError = shapeBad
    ? 'Enter a valid email address.'
    : sameAsCurrent
      ? 'This is already the email on your account.'
      : null
  const confirmMismatch = confirm.length > 0 && confirm.trim() !== trimmed

  const canSave =
    looksLikeEmail(next) && !sameAsCurrent && confirm.length > 0 && confirm.trim() === trimmed

  return (
    <>
      <div style={panelBodyStyle}>
        <div>
          <span style={currentEmailLabelStyle}>Current Email Address</span>
          <p style={currentEmailValueStyle}>{currentEmail}</p>
        </div>

        <div>
          <Field label="New Email Address" htmlFor={`${id}-new`}>
            <TextInput
              id={`${id}-new`}
              type="email"
              value={next}
              onChange={setNext}
              placeholder="New email address"
              invalid={nextError != null}
              describedBy={`${id}-new-error`}
            />
          </Field>
          <InlineError id={`${id}-new-error`} message={nextError} />
        </div>

        <div>
          <Field label="Confirm New Email Address" htmlFor={`${id}-confirm`}>
            <TextInput
              id={`${id}-confirm`}
              type="email"
              value={confirm}
              onChange={setConfirm}
              placeholder="Confirm new email address"
              invalid={confirmMismatch}
              describedBy={`${id}-confirm-error`}
            />
          </Field>
          <InlineError
            id={`${id}-confirm-error`}
            message={confirmMismatch ? 'Both email addresses must match.' : null}
          />
        </div>
      </div>
      <PanelFooter
        saveLabel="Save Email"
        saveDisabled={!canSave}
        onSave={() => {
          console.info('account:update-email')
          onSaved(trimmed)
        }}
        onCancel={onCancel}
        cancelFirst
      />
    </>
  )
}

/* ─── styles (tokens only) ─────────────────────────────────────────────── */

const headerStyle: CSSProperties = {
  padding: '20px 24px 12px',
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
}

const closeButtonStyle: CSSProperties = {
  alignSelf: 'flex-start',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  background: 'transparent',
  border: 'none',
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  fontWeight: 600,
  lineHeight: '20px',
  cursor: 'pointer',
  padding: 0,
}

const titleStyle: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-heading)',
  fontWeight: 600,
  fontSize: 22,
  lineHeight: '28px',
  color: 'var(--color-text-primary)',
}

const currentEmailLabelStyle: CSSProperties = {
  display: 'block',
  marginBottom: 4,
  fontFamily: 'var(--font-body)',
  fontWeight: 700,
  fontSize: 13,
  color: 'var(--color-text-primary)',
}

const currentEmailValueStyle: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  lineHeight: '20px',
  color: 'var(--color-text-secondary)',
}
