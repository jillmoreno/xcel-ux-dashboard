import type { CSSProperties } from 'react'

/**
 * THE COURSE-ACCESS ROW'S STYLES — split off `WhiteCourseMeta.tsx` on
 * 2026-12-08 for a dull reason worth writing down: exporting a constant from
 * a file that also exports a component trips `react-refresh/only-export-
 * components`, five times over. A plain module keeps the row's component file
 * component-only, and these are still the one copy the Home and the row share.
 */

export const META_ROW: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '6px 0',
  borderTop: '1px solid var(--color-primary-100)',
  borderBottom: '1px solid var(--color-primary-100)',
  fontFamily: 'var(--font-body)',
  fontSize: 11,
  lineHeight: '14px',
  whiteSpace: 'nowrap',
}
export const META_PAIR: CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 4 }
// Primary 200, a step darker than the rules above and below (2026-10-13, Eric's request).
export const META_DIVIDER: CSSProperties = { width: 1, alignSelf: 'stretch', flex: 'none', background: 'var(--color-primary-200)' }
export const META_LABEL: CSSProperties = { fontWeight: 500, color: 'var(--color-neutral-700)' }
export const META_VALUE: CSSProperties = { fontWeight: 600, color: 'var(--color-text-primary)' }
