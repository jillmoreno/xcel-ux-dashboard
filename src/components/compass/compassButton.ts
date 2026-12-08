import type { CSSProperties } from 'react'

/* The Compass Design System v5's `.btn.primary` (compassdesignsystemv5.html):
   min-height 40, 11 / 18 padding, 13.5px (at 600 there; 700 here, below), radius 9, an 8px gap, a 1px
   border in the fill's colour. The file's Inter is the product's body font here,
   the same substitution the rest of the Compass pieces make.
   The SIZING is every brand's since 2026-09-30 (the designer's request: the
   Global button's size and type on all brands' course card buttons, Home and
   Overview). The COLOURS stay each brand's own, from `.cre-compass-primary`;
   only Global adds the file's steel / slate, via `.cre-compass-btn-primary`
   in tokens.css. */
export const COMPASS_BUTTON: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  flex: 'none',
  minHeight: 40,
  boxSizing: 'border-box',
  padding: '11px 18px',
  borderRadius: 9,
  border: '1px solid transparent',
  cursor: 'pointer',
  fontFamily: 'var(--font-body)',
  // Bold (700), not the file's 600 — 2026-09-30, the designer's request, to
  // match the Save button.
  fontWeight: 700,
  fontSize: 13.5,
  whiteSpace: 'nowrap',
  transition: 'background-color .15s, color .15s, border-color .15s',
}

/**
 * THE ATLAS COURSE HEAD'S BUTTONS — Course Overview, Begin / Resume, View
 * Certificate, Purchase Extension. `COMPASS_BUTTON` trimmed: no min-height,
 * 5 / 8 in, and the line-height the smaller type needs.
 *
 * ⚠ ONE COPY SINCE 2026-12-08. It was declared, byte for byte, in all three
 * Atlas Homes, and then the extension band was asked to "match the same size
 * and styling as the ctas in the main header component" — which would have
 * made a fourth. The band cannot import it from a Home (the Homes import the
 * band), so it comes here, where `COMPASS_BUTTON` already was.
 */
export const HEADER_BUTTON: CSSProperties = {
  ...COMPASS_BUTTON,
  minHeight: 0,
  padding: '5px 8px',
  fontSize: 13.5,
  lineHeight: '20.25px',
}

/**
 * THE HOME'S INLINE TEXT LINK — a link inside a sentence, not a button: the
 * pace card's "customize your pace here", and the extension band's V3 offer.
 *
 * ⚠ THE UNDERLINE IS LOAD-BEARING EVEN THOUGH IT NEVER DRAWS. The app-wide
 * rule (tokens.css, Eric 2026-11-18) strips every underline with
 * `!important`, so this renders flat — but the SAME block steps a link one
 * weight heavier on hover, and the arm it matches on is
 * `:is(a, button)[style*='text-decoration: underline']`. The declaration is
 * how an inline link announces itself to that rule. Drop it as dead style
 * and the link silently loses its only hover state.
 *
 * ⚠ ONE COPY SINCE 2026-12-08, of two. `AtlasPaceRingCardFigma` imports it
 * from here now; `AtlasPaceRingCard`, the older card it was forked from,
 * keeps its own and is left alone under CLAUDE.md's rule about originals.
 */
export const INLINE_LINK: CSSProperties = {
  display: 'inline',
  padding: 0,
  border: 'none',
  background: 'none',
  font: 'inherit',
  color: 'var(--color-compass-page-button)',
  fontWeight: 700,
  textDecoration: 'underline',
  textUnderlineOffset: 2,
  cursor: 'pointer',
}
