import type { CSSProperties } from 'react'
import { AngleRightRegular, LockRegular } from '@/icons'

/**
 * ARCHIVED 2026-12-29 (Eric) — nothing imports this. Home Step 2's Flashcards and On-demand Lecture Videos were drawn three
 * ways, chosen by `atlas-optional-purchases` on the design bar; Version 3 won and is `OptionalPurchaseRow` in
 * `AtlasHomeAffidavitJourney.tsx`. These are the other two. Commit e78c55d1 has all three wired, flag and tests included.
 *
 * VERSION 2, the pill — below, whole. To restore: render `OptionalPurchasePillRow` where Step 2 maps `purchases`; its fill,
 * ink and hover are still `.cre-atlas-optional-pill` in `tokens.css`.
 *
 * VERSION 1, text only — a `JourneyRow` titled `${name} (Optional Purchase)`, `status: 'not-started'`, with a `purchase` prop
 * that drew `BagShoppingPlusRegular` at 13 in the Home's icon colour for its ring and made the title a button. To restore:
 * put that prop back on `JourneyRow`, from the same commit.
 */
export function OptionalPurchasePillRow({ name, last, onOpen }: { name: string; last: boolean; onOpen: () => void }) {
  return (
    <li style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4, paddingTop: 2 }}>
      <button type="button" className="cre-atlas-optional-pill" onClick={onOpen} style={OPTIONAL_PILL}>
        <LockRegular size={13} aria-hidden style={{ flex: 'none', width: 14, height: 13 }} />
        {/* Up 1 on the lock (2026-12-29, Eric) — the text alone, so the pill keeps its height. */}
        <span className="cre-atlas-journey-label" style={{ position: 'relative', top: -1, fontSize: 13, lineHeight: '18px', fontWeight: 600 }}>
          {name}{' '}
          {/* Reads "- Learn More »" under the pointer or keyboard focus — the words and the swap are in tokens.css
              (2026-12-29, Eric). The double chevron is two of the registry's angle-right, set at angles-right's pitch. */}
          <span style={{ fontWeight: 400 }}>
            <span className="cre-atlas-optional-rest">(Optional)</span>
            <span className="cre-atlas-optional-more">
              <AngleRightRegular size={12} aria-hidden style={{ width: 6, height: 12, verticalAlign: '-1.5px' }} />
              <AngleRightRegular size={12} aria-hidden style={{ width: 6, height: 12, marginLeft: -1.5, verticalAlign: '-1.5px' }} />
            </span>
          </span>
        </span>
      </button>
      {last ? null : (
        <span aria-hidden style={{ width: 14, height: 16, display: 'flex', justifyContent: 'center' }}>
          <span style={{ ...SPINE, flex: 'none' }} />
        </span>
      )}
    </li>
  )
}

const BODY_TEXT: CSSProperties = { fontFamily: 'var(--font-body)' }

const SPINE: CSSProperties = {
  flex: '1 1 0',
  minHeight: 1,
  width: 0,
  borderLeft: '1.5px solid var(--color-border-subtle)',
}

/* Figma 876:3668: 24 tall, 8 / 12 in, 4 to the lock. */
const OPTIONAL_PILL: CSSProperties = {
  ...BODY_TEXT,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  minHeight: 24,
  boxSizing: 'border-box',
  padding: '2px 12px 1px 8px',
  border: 'none',
  borderRadius: 'var(--radius-pill)',
  cursor: 'pointer',
  textAlign: 'left',
}
