import { useEffect, useRef, useState, type CSSProperties } from 'react'

/**
 * Non-component helpers + shared styles for the stakeholder **demo bar** pattern
 * — the always-visible navy banner of dropdown pills that lets a reviewer drive
 * a prototype without opening the hidden robot menu. Consumed by the components
 * in [`DemoBar.tsx`](src/components/prototype/DemoBar.tsx) and both concrete bars
 * ([`DemoControlsBar`](src/components/prototype/DemoControlsBar.tsx) /
 * [`OnboardingDemoBar`](src/components/onboarding/OnboardingDemoBar.tsx)).
 *
 * Kept in a `.ts` module (no component exports) so the components file stays
 * Fast-Refresh clean — mirrors the `platformNav.ts` / `v4/sharedUtil.ts` splits.
 */

/**
 * One-open-at-a-time dropdown state for a demo bar, plus the outside-click /
 * Escape dismiss wiring. Returns the open menu id, a `toggle`, a `close`, and
 * the `barRef` to attach to the bar root (dismiss ignores clicks inside it).
 */
export function useDemoMenus() {
  const [openId, setOpenId] = useState<string | null>(null)
  const barRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!openId) return
    const onClick = (e: MouseEvent) => {
      if (!barRef.current?.contains(e.target as Node)) setOpenId(null)
    }
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenId(null)
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onEsc)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onEsc)
    }
  }, [openId])

  return {
    openId,
    toggle: (id: string) => setOpenId((cur) => (cur === id ? null : id)),
    close: () => setOpenId(null),
    barRef,
  }
}

/* ─── shared styles (tokens + translucent-white overlays on the navy bar) ──── */

export const DEMO_WHITE = 'var(--color-text-inverse)'
export const DEMO_FAINT_FILL = 'rgb(255 255 255 / 0.06)'
export const DEMO_HOVER_FILL = 'rgb(255 255 255 / 0.14)'
const DEMO_BORDER = '1px solid rgb(255 255 255 / 0.24)'

/* ⚠ THE CANVAS BAR'S LOOK — 2026-12-14, ported from Compass (2026-12-13,
   Jillienne there: "how can we make this styling better match the other
   prototype that we added from claude design"). A flat charcoal ground, not
   navy; sentence-case names beside controls at a readable size; a control
   row 30 tall.
   ⚠ THAT REVERSES 2026-10-16's "reduce font sizes", ON PURPOSE: right for a
   bar with five controls, not for one with twenty.
   ⚠ THE COLOURED RULE AND DOT STAY. They are the only tell between the
   stakeholder's bar and the designer's. */
export const DEMO_BAR: CSSProperties = {
  background: 'var(--color-fixed-dark)',
  borderBottom: '3px solid var(--color-secondary-600)',
  color: DEMO_WHITE,
  fontFamily: 'var(--font-body)',
}

export const DEMO_INNER: CSSProperties = {
  maxWidth: 1440,
  margin: '0 auto',
  padding: '10px 24px',
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: 10,
}

/**
 * THE DESIGN BAR'S ACCENT — light cyan, 2026-10-05, the direct ask.
 *
 * ⚠ ONE PAIR, FOUR PLACES. The rule under the bar, the bar's leading dot, the
 * "Design" pill's dot in the prototype bar, and Lo-fi's on-state all have to be
 * the same colour or the bar stops being identifiable by it — and the colour is
 * the ONLY tell distinguishing the designer's bar from the locked stakeholder
 * one. Named here so there is a single place to change it.
 *
 * ⚠ THE RULE IS A STOP DARKER THAN THE DOT, mirroring the demo bar's
 * `secondary-600` / `secondary-500` pairing. A 3px rule at the dot's lightness
 * glares against the navy; a dot at the rule's reads muddy.
 */
export const DESIGN_RULE = 'var(--color-info-500)'
export const DESIGN_ACCENT = 'var(--color-info-400)'

export const DEMO_DOT: CSSProperties = {
  width: 8,
  height: 8,
  borderRadius: '50%',
  background: 'var(--color-secondary-500)',
  boxShadow: '0 0 0 3px rgb(255 255 255 / 0.14)',
  flexShrink: 0,
}

/* 9.5, down from 11 (2026-10-16, "reduce font sizes" with both bars' titles
   selected). It names the bar; it is not a control on it, and at 11 it was
   competing with the controls for the eye on a bar that had grown to three
   rows. Shared, so both bars shrink together — they are a pair and one of
   them left larger would read as the louder bar. */
export const DEMO_TAG_LABEL: CSSProperties = {
  /* The canvas bar's "PROTOTYPE": small caps, tracked, and quieter than the
     controls it names. */
  fontSize: 11,
  fontWeight: 600,
  letterSpacing: '0.12em',
  textTransform: 'uppercase',
  color: 'rgb(255 255 255 / 0.62)',
  marginRight: 4,
}

export const DEMO_TRIGGER: CSSProperties = {
  border: DEMO_BORDER,
  background: DEMO_FAINT_FILL,
  color: DEMO_WHITE,
  padding: '7px 12px',
  borderRadius: 999,
  fontSize: 13,
  fontWeight: 600,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 7,
  transition: 'background .15s',
}

export const DEMO_TRIGGER_EYEBROW: CSSProperties = {
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: '0.04em',
  textTransform: 'uppercase',
  color: 'rgb(255 255 255 / 0.55)',
}

export const DEMO_COUNT_BADGE: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  minWidth: 18,
  height: 18,
  padding: '0 5px',
  borderRadius: 999,
  background: 'var(--color-secondary-600)',
  color: DEMO_WHITE,
  fontSize: 11,
  fontWeight: 700,
}

export const DEMO_PANEL: CSSProperties = {
  position: 'absolute',
  top: 'calc(100% + 8px)',
  left: 0,
  background: 'var(--color-surface-card)',
  border: '1px solid var(--color-border-subtle)',
  borderRadius: 'var(--radius-lg)',
  boxShadow: 'var(--shadow-popover)',
  padding: 6,
  zIndex: 60,
  // Never exceed the viewport — keeps a wide panel (e.g. the Persona menu) from
  // overflowing horizontally on smaller devices; a wider min-width still reduces
  // description wrapping, so the menu stays shorter without a sideways scroll.
  maxWidth: 'calc(100vw - 24px)',
}

/**
 * The "work in progress" dot on a design-site dropdown — 2026-09-24.
 *
 * Amber, not the bar's teal or secondary: those two already mean "active" and
 * "how many", and a third meaning on a familiar colour is worse than a new one.
 * Sized to sit beside the chevron without moving it.
 *
 * ⚠ It carries NO meaning on its own — `DemoDropdown` pairs it with visually
 * hidden words. See the note there.
 */
export const DEMO_WIP_DOT: CSSProperties = {
  display: 'inline-block',
  width: 6,
  height: 6,
  borderRadius: 999,
  background: 'var(--color-warning-400)',
  /* Sits tight to the label, clear of the chevron's own gap. */
  marginInlineStart: -2,
}

/** Visually hidden, still announced. The bar's only screen-reader-only text. */
export const SR_ONLY: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
}

/* ── ANJANI'S CONTROL SHAPE, shared by both bars ─────────────────────────
   The design bar took these from `xcel-compass-nudge-journey.html` on
   2026-10-16; the demo bar joined it the same day ("update these tools to
   match the UI updates we made for Design tools"). Kept here rather than in
   either bar so the two cannot drift. */

/** The height of one control on the bar, and so of one row of them. */
export const CONTROL_ROW = 30

/** A square trigger: the one shape every dropdown and switch on the bar has. */
export const SQUARE_TRIGGER: CSSProperties = {
  borderRadius: 8,
  fontSize: 12.5,
  minHeight: CONTROL_ROW,
  padding: '0 10px',
  gap: 6,
}

/** The control's NAME, outside the control — her `.lbl`. */
export const SQUARE_LABEL: CSSProperties = {
  fontSize: 12.5,
  fontWeight: 600,
  color: 'rgb(255 255 255 / 0.86)',
  marginRight: 2,
  whiteSpace: 'nowrap',
  flex: 'none',
}

/** Label + control, as one item in the bar's row. */
export const SQUARE_GROUP: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
}

/**
 * ⚠ THE RULE BETWEEN GROUPS IS CSS, NOT A RENDERED SIBLING — and it has to
 * be. The demo bar's controls are conditionally rendered and several return
 * null (`hidden`), so a separator element placed between them in JSX would
 * draw beside controls that are not there. An adjacent-sibling rule only
 * sees what actually reached the DOM. `tokens.css` carries it; this is the
 * hook it keys on.
 */
export const SQUARE_GROUP_CLASS = 'cre-bar-group'
