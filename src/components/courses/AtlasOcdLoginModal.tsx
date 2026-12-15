import { useState, type CSSProperties, type FormEvent } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Eye, EyeSlash } from '@/icons'

/**
 * OCD LOGIN (2026-12-15, Eric: "capture the model the user is presented with if they click yes, for the question 'Do
 * you have an XCEL account' … make that model what the user is presented with … when the user clicks the OCD login
 * button"). The pop-up xcelsolutions.com opens from /customer/account/question on Yes: Username, Password, Log in,
 * Forgot your password?
 *
 * RESTYLED THE SAME DAY to the Revised eCommerce / Keycloak designs (Eric: "change the styles of this model to match
 * the new styles shown in the revised e-commerce designs/key cloak designs. Also replace the Excel logo shown with
 * the new Excel logo") — the artifact on the Hub's Design board, its "Revised OCD Log In page" tab, step 02 "Log in
 * to continue", AFTER column: one white rounded card on the dimmed page, the new logo centred over a left-aligned
 * heading, sans labels over 44px rounded fields, the password's eye, a brick "Forgot password?", a full-width brick
 * Log in, and "Need help? Contact us" under it. Measured off a screenshot; the artifact is a cross-origin frame.
 *
 * The fields stay Username and Password — this is still OCD's own login, not the email-first Keycloak flow.
 *
 * FORGOT PASSWORD? SWAPS THE CARD (2026-12-15, Eric: "change the forgot password styling to the blue underline styling
 * in the revised e-commerce design file and upon clicking it change the model to the forgot password model shown in
 * the same file") — the link in the file's blue, underlined; a click turns this card into the file's "Log In · 03 Reset
 * your password" AFTER: logo, ×, heading, "Enter your email and we'll send you a link …", Email, a brick Send reset
 * link and an outlined Back to log in. Back to log in turns it back; closing always reopens on Log in. The file's
 * Email is pre-filled from step 01, which OCD's username login has no email to do, so here it starts empty.
 *
 * ⚠ A PROTOTYPE OF A FORM, NOT A FORM. Nothing is sent anywhere: the submit is swallowed and the fields keep nothing.
 * Log in, Send reset link and Contact us do nothing yet.
 */
export function AtlasOcdLoginModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [showPassword, setShowPassword] = useState(false)
  const [view, setView] = useState<'login' | 'forgot'>('login')
  const swallow = (e: FormEvent) => e.preventDefault()
  const noop = (e: { preventDefault: () => void }) => e.preventDefault()
  const close = () => {
    setView('login')
    setShowPassword(false)
    onClose()
  }
  const help = (
    <p style={HELP}>
      Need help?{' '}
      <a href="#" onClick={noop} style={CONTACT}>
        Contact us
      </a>
    </p>
  )
  return (
    <Modal
      open={open}
      onClose={close}
      title={view === 'forgot' ? 'Reset your password' : 'Log in'}
      width={440}
      hideChrome
      top={96}
    >
      <div className="cre-ocd-login" data-testid="atlas-ocd-login-modal" data-view={view} style={CARD}>
        <button type="button" aria-label="Close" onClick={close} style={CLOSE}>
          ×
        </button>
        <img src="/brand/xcel-logo-new.svg" alt="XCEL Insurance Training" style={LOGO} />
        {view === 'forgot' ? (
          <>
            <h2 style={{ ...HEADING, marginBottom: 6 }}>Reset your password</h2>
            <p style={INTRO}>Enter your email and we’ll send you a link to reset your password.</p>
            <form onSubmit={swallow} autoComplete="off" style={FORM}>
              <label style={LABEL}>
                Email
                <input
                  type="email"
                  name="ocd-reset-email"
                  autoComplete="off"
                  placeholder="Enter your email"
                  style={FIELD}
                />
              </label>
              <button type="submit" style={LOG_IN}>
                Send reset link
              </button>
              <button type="button" onClick={() => setView('login')} style={BACK}>
                Back to log in
              </button>
            </form>
            {help}
          </>
        ) : (
          <>
            <h2 style={HEADING}>Log in</h2>
            <form onSubmit={swallow} autoComplete="off" style={FORM}>
              <label style={LABEL}>
                Username
                <input
                  type="text"
                  name="ocd-username"
                  autoComplete="off"
                  placeholder="Enter your username"
                  style={FIELD}
                />
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label style={LABEL}>
                  Password
                  <span style={{ position: 'relative', display: 'flex' }}>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="ocd-password"
                      autoComplete="off"
                      placeholder="Enter your password"
                      style={{ ...FIELD, flex: 1, paddingRight: 44 }}
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((v) => !v)}
                      style={EYE}
                    >
                      {showPassword ? <EyeSlash size={16} /> : <Eye size={16} />}
                    </button>
                  </span>
                </label>
                <button type="button" onClick={() => setView('forgot')} className="cre-ocd-login-link" style={FORGOT}>
                  Forgot password?
                </button>
              </div>
              <button type="submit" style={LOG_IN}>
                Log in
              </button>
            </form>
            {help}
          </>
        )}
      </div>
    </Modal>
  )
}

const CARD: CSSProperties = {
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  padding: '32px 32px 28px',
  background: 'var(--color-fixed-light)',
}

const CLOSE: CSSProperties = {
  position: 'absolute',
  top: 10,
  right: 12,
  width: 32,
  height: 32,
  padding: 0,
  border: 'none',
  background: 'none',
  color: 'var(--color-text-secondary)',
  fontFamily: 'var(--font-body)',
  fontSize: 24,
  lineHeight: '32px',
  cursor: 'pointer',
}

const LOGO: CSSProperties = {
  alignSelf: 'center',
  width: 96,
  height: 'auto',
  marginBottom: 24,
}

/* 24 / 700 (2026-12-15, Eric: "the same weight and size as shown in the revised e-commerce designs", the AFTER cards) —
   measured: the file's "Log in to continue" runs 216px, which Open Sans makes at 24 / 700. Was 22 / 600. */
const HEADING: CSSProperties = {
  margin: '0 0 20px',
  fontFamily: 'var(--font-body)',
  fontSize: 24,
  fontWeight: 700,
  lineHeight: '32px',
  color: 'var(--color-text-primary)',
}

const FORM: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
}

const LABEL: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  fontWeight: 500,
  lineHeight: '18px',
  color: 'var(--color-text-primary)',
}

const FIELD: CSSProperties = {
  height: 44,
  padding: '0 12px',
  border: '1px solid var(--color-ocd-login-field)',
  borderRadius: 'var(--radius-md)',
  background: 'var(--color-fixed-light)',
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  fontWeight: 400,
  color: 'var(--color-text-primary)',
}

const EYE: CSSProperties = {
  position: 'absolute',
  top: 0,
  right: 0,
  width: 44,
  height: 44,
  display: 'grid',
  placeItems: 'center',
  padding: 0,
  border: 'none',
  background: 'none',
  color: 'var(--color-text-secondary)',
  cursor: 'pointer',
}

/* The file's link: blue, underlined, at rest (2026-12-15, Eric) — was brick. A button, since it changes the card. */
const FORGOT: CSSProperties = {
  alignSelf: 'flex-start',
  padding: 0,
  border: 'none',
  background: 'none',
  cursor: 'pointer',
  fontFamily: 'var(--font-body)',
  fontSize: 12,
  color: 'var(--color-ocd-login-link)',
  textDecoration: 'underline',
  textUnderlineOffset: 2,
}

const INTRO: CSSProperties = {
  margin: '0 0 20px',
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  lineHeight: '19px',
  color: 'var(--color-text-primary)',
}

/* The reset card's second action: Log in's size, outlined in brick. */
const BACK: CSSProperties = {
  height: 44,
  border: '1px solid var(--color-xcel-brick)',
  borderRadius: 'var(--radius-md)',
  background: 'var(--color-fixed-light)',
  color: 'var(--color-xcel-brick)',
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  fontWeight: 600,
  cursor: 'pointer',
}

const LOG_IN: CSSProperties = {
  marginTop: 8,
  height: 44,
  border: 'none',
  borderRadius: 'var(--radius-md)',
  background: 'var(--color-xcel-brick)',
  color: 'var(--color-fixed-light)',
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  fontWeight: 600,
  cursor: 'pointer',
}

const HELP: CSSProperties = {
  margin: '20px 0 0',
  textAlign: 'center',
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  color: 'var(--color-text-primary)',
}

const CONTACT: CSSProperties = {
  color: 'var(--color-xcel-brick)',
  fontWeight: 700,
  textDecoration: 'none',
}
