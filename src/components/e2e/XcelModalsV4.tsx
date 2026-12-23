import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { PartnerCodeAnswer } from '@/components/e2e/PartnerCodeAsk'
import { SpokenSpinnerV4 } from '@/components/e2e/inviteV4Parts'
import { keepTabInside, useDialogFocusV4 } from '@/components/e2e/useDialogFocusV4'
import { useV3DialogLayer } from '@/components/e2e/useV3DialogLayer'
import '@/pages/inviteFlowV4.css'

/**
 * THE CART'S THREE MODALS, V4 — rows 14, 15 and 16 of the Revised eCommerce
 * and Identity Designs page (2026-12-23, Afsana): "Do you have a Partner
 * Code?", "1 item in your cart is not supported" and "Signing you out". The
 * layout and words are V3's (`XcelModalV3` and the three that use it); the
 * type is Open Sans, the buttons and the ✕ are the V4 modals', and focus
 * moves in when one opens, with what it says read alongside its title.
 */
function XcelModalV4({
  title,
  titleId,
  describedBy,
  onClose,
  onBackdrop,
  children,
}: {
  title: ReactNode
  titleId: string
  describedBy: string
  /** Draws the ✕ and closes on Escape. Without it there is no way out. */
  onClose?: () => void
  onBackdrop?: () => void
  children: ReactNode
}) {
  const layer = useV3DialogLayer()
  const dialog = useRef<HTMLDivElement>(null)
  useDialogFocusV4(dialog)
  useEffect(() => {
    if (!onClose) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return createPortal(
    <div style={{ ...SCRIM, ...layer.scrim }} onClick={onBackdrop}>
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={describedBy}
        tabIndex={-1}
        className="cre-inv4"
        style={{ ...CARD, ...layer.card }}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={keepTabInside}
      >
        <header style={HEADER}>
          <h2 id={titleId} style={TITLE}>
            {title}
          </h2>
        </header>
        {onClose ? (
          <button type="button" aria-label="Close" onClick={onClose} className="cre-inv4-close" style={CLOSE}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M5 5l14 14M19 5L5 19" />
            </svg>
          </button>
        ) : null}
        <div style={CONTENT}>{children}</div>
      </div>
    </div>,
    document.body,
  )
}

/** Row 14. Closing it gives no answer. */
export function PartnerCodeAskModalV4({
  onAnswer,
  onClose,
}: {
  onAnswer: (answer: PartnerCodeAnswer) => void
  onClose: () => void
}) {
  return (
    <XcelModalV4
      titleId="partner-code-v4-title"
      describedBy="partner-code-v4-note"
      title={
        <>
          Do you have a Partner Code?<span aria-hidden>*</span>
        </>
      }
      onClose={onClose}
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20, textAlign: 'center' }}>
        <div style={{ display: 'flex', gap: 30, paddingTop: 6 }}>
          <button type="button" className="cre-inv4-cta" style={CHOICE} onClick={() => onAnswer('yes')}>
            Yes
          </button>
          <button type="button" className="cre-inv4-cta" style={CHOICE} onClick={() => onAnswer('no')}>
            No
          </button>
        </div>
        <span aria-hidden style={RULE} />
        <p id="partner-code-v4-note" style={NOTE}>
          <span aria-hidden>*</span>Partner Code, previously known as a Discount Code, allows access to your company’s
          dedicated Partner Site for exclusive pricing, products and to log in.
        </p>
        <p style={NOTE}>
          Need help?{' '}
          <a href={CONTACT_US} target="_blank" rel="noopener noreferrer" className="cre-inv4-contact">
            Contact Us<span className="cre-sr-only"> (opens in a new tab)</span>
          </a>
        </p>
      </div>
    </XcelModalV4>
  )
}

/** Row 15. The ✕, Escape and a click outside all stay in the cart. */
export function UnsupportedItemDialogV4({
  items,
  onProceed,
  onCancel,
}: {
  items: string[]
  onProceed: () => void
  onCancel: () => void
}) {
  const count = items.length === 1 ? '1 item in your cart is' : `${items.length} items in your cart are`
  return (
    <XcelModalV4
      titleId="unsupported-v4-title"
      describedBy="unsupported-v4-body"
      title={`${count} not supported`}
      onClose={onCancel}
      onBackdrop={onCancel}
    >
      <div id="unsupported-v4-body">
        <p style={{ ...TEXT, marginBottom: 12 }}>
          To support an ongoing platform update, the following will be removed from your cart if you continue to
          checkout:
        </p>
        <ul style={ITEMS}>
          {items.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      </div>
      <button type="button" className="cre-inv4-cta" style={PROCEED} onClick={onProceed}>
        Proceed to checkout
      </button>
    </XcelModalV4>
  )
}

/** Row 16. No ✕: it holds, and the cart owns the timer and what follows. */
export function SigningOutDialogV4() {
  return (
    <XcelModalV4 titleId="signing-out-v4-title" describedBy="signing-out-v4-why" title="Signing you out">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <p id="signing-out-v4-why" style={TEXT}>
          To support an ongoing platform update, we need to sign you out.
        </p>
        <SpokenSpinnerV4 message="Signing you out" messageHidden />
      </div>
    </XcelModalV4>
  )
}

const CONTACT_US = 'https://www.xcelsolutions.com/contact-us'

const SCRIM: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 1000,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 24,
  background: 'var(--color-xcel-overlay)',
}

const CARD: CSSProperties = {
  boxSizing: 'border-box',
  width: 560,
  maxWidth: 'calc(100vw - 48px)',
  background: 'var(--color-fixed-light)',
  borderRadius: 5,
  boxShadow: '0 0 12px 2px var(--color-xcel-modal-shadow)',
  outline: 'none',
}

const HEADER: CSSProperties = {
  /* Room on the right for the ✕. */
  padding: '18px 60px 15px 30px',
  borderBottom: '1px solid var(--color-e2e-card-outline)',
}

const TITLE: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontWeight: 700,
  fontSize: 18,
  lineHeight: '27px',
  color: 'var(--color-inv4-body)',
}

const CLOSE: CSSProperties = { top: 14, right: 18, width: 36, height: 36 }

const CONTENT: CSSProperties = { padding: '20px 30px 30px' }

const TEXT: CSSProperties = { margin: 0, fontSize: 18, lineHeight: '27px' }

const NOTE: CSSProperties = { margin: 0, fontSize: 14, lineHeight: '21px' }

const RULE: CSSProperties = {
  display: 'block',
  width: '72%',
  height: 1,
  margin: '6px 0',
  background: 'var(--color-e2e-form-outline)',
}

const ITEMS: CSSProperties = {
  margin: '0 0 30px',
  paddingLeft: 22,
  fontWeight: 700,
  fontSize: 18,
  lineHeight: '27px',
  listStyleType: 'disc',
}

/* The V4 button sized to its words rather than the card. */
const CHOICE: CSSProperties = { width: 'auto', minWidth: 96, marginTop: 0, padding: '0 24px', textTransform: 'uppercase' }
const PROCEED: CSSProperties = { width: 'auto', margin: '0 auto', padding: '0 30px' }
