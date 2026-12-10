import type { CSSProperties } from 'react'

/**
 * THE HAIRLINE BESIDE AN ICON — a vertical rule that takes the row's height
 * and stops a few pixels short at each end (the inset is the call site's, so
 * it can follow whatever the row's own padding is).
 *
 * ⚠ ONE COPY, DELIBERATELY, BECAUSE "THE SAME AS" IS THE REQUIREMENT. It was
 * the Study Pace card's (Figma 593:729) until 2026-12-08, when Jillienne
 * asked that the extension band "better follow what we did with the steady
 * pace UI". Two surfaces that are meant to read as one pattern cannot each
 * keep their own idea of the rule's colour — the first revision to either
 * would quietly make them two patterns, and nothing would fail.
 *
 * In its own module rather than exported from the pace card: that file holds
 * components, and `react-refresh/only-export-components` refuses a style
 * export beside them.
 */
export const ICON_RULE: CSSProperties = {
  alignSelf: 'stretch',
  width: 1,
  flexShrink: 0,
  background: 'var(--color-border-subtle)',
}

/** The inset the pace card uses at each end: 3, under the row's own padding. */
export const ICON_RULE_INSET: CSSProperties = { marginTop: 3, marginBottom: 3 }
