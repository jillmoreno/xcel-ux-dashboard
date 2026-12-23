import { useRef, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { SpokenSpinnerV4 } from '@/components/e2e/inviteV4Parts'
import { keepTabInside, useDialogFocusV4 } from '@/components/e2e/useDialogFocusV4'
import { useV3DialogLayer } from '@/components/e2e/useV3DialogLayer'

/**
 * "PLACING YOUR ORDER" AND "SETTING UP YOUR ACCOUNT" — rows 05 and 07 of the
 * Revised eCommerce and Identity Designs page (2026-12-23, Afsana): "stays
 * the same as today". The card, spinner and words are V3's
 * (`PlacingOrderDialog`, `TakingYouToCourseDialog`) with the new logo; what
 * changes is that focus moves in when it opens and the line is read out.
 */
export function LoadingDialogV4({ message, onClose }: { message: string; onClose?: () => void }) {
  const layer = useV3DialogLayer()
  const card = useRef<HTMLDivElement>(null)
  useDialogFocusV4(card)
  return createPortal(
    <div
      style={{ ...SCRIM, ...layer.scrim }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-label={message}
        tabIndex={-1}
        onKeyDown={keepTabInside}
        style={{ ...CARD, ...layer.card }}
      >
        <img src="/brand/xcel-logo-new.svg" alt="XCEL Insurance Training by Colibri" style={LOGO} />
        <SpokenSpinnerV4 message={message} />
      </div>
    </div>,
    document.body,
  )
}

const SCRIM: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 1000,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 24,
  background: 'var(--color-e2e-scrim)',
}

const CARD: CSSProperties = {
  boxSizing: 'border-box',
  width: 460,
  maxWidth: 'calc(100vw - 48px)',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 28,
  padding: '32px 32px 44px',
  background: 'var(--color-fixed-light)',
  boxShadow: '0 10px 30px var(--color-e2e-form-shadow)',
  borderRadius: 8,
  outline: 'none',
}

const LOGO: CSSProperties = { display: 'block', width: 'auto', height: 56 }
