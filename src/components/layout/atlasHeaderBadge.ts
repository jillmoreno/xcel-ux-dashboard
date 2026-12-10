/**
 * THE ATLAS HEADER'S UNREAD BADGE (2026-12-03) — the red pip over the bell.
 *
 * Its own module because TWO components draw it now: `AtlasHeader`'s plain
 * bell button, and `AtlasNotificationsMenu`'s trigger when the bell is a
 * dropdown. It lived as a `const BADGE` inside `AtlasHeader.tsx` until the
 * second caller appeared, and it cannot be exported from there — that file
 * exports a component, so a value export beside it trips
 * `react-refresh/only-export-components`.
 *
 * ⚠ MOVED VERBATIM. Nothing here changed in the move; if the badge looks
 * different from the way it did on 2026-12-02, this file is not the cause.
 *
 * `left: 16` rather than a right offset because the bell's glyph is drawn at
 * its viewBox width (448/512 of 22px), not in a 22px square — see the call
 * site. The 2px border is the header surface showing through, which is what
 * keeps the pip legible where it overlaps the glyph.
 */
export const ATLAS_HDR_BADGE = {
  position: 'absolute',
  top: -1,
  left: 16,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  minWidth: 16,
  height: 16,
  padding: '0 1px',
  fontFamily: 'var(--font-body)',
  fontSize: 10,
  lineHeight: '16px',
  fontWeight: 700,
  color: 'var(--atlas-hdr-surface)',
  background: 'var(--atlas-hdr-badge)',
  border: '2px solid var(--atlas-hdr-surface)',
  borderRadius: 9999,
} as const
