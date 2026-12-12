import type { CSSProperties } from 'react'

/**
 * ⚠ UNWIRED 2026-12-11, KEPT ON PURPOSE — the three grounds `Band style`
 * (`atlas-extension-band-style`) lost to Beige (Jillienne: "same with Band
 * style = Beige"). Nothing reads this file but the test that pins it exists.
 * They were local constants in `AtlasExtensionBand.tsx`, moved here whole
 * with their comments so the losing arms are kept rather than deleted.
 *
 * Re-wiring is the `atlas-extension-band-style` Archive row: pick one of
 * these for `tone` in the band's normal state, and for `solid` also hand
 * `WhiteCourseMeta` `inverse`.
 */

/* QUIET — the band belongs to the page: the emphasis fill on a hairline, the
   page's own heading and body ink, and the CTA in Atlas's crimson on white. */
const QUIET = {
  band: { background: 'var(--color-emphasis-fill)' },
  icon: { color: 'var(--color-atlas-cta)' },
  title: { color: 'var(--color-text-secondary)' },
  cta: {},
  link: {},
  eyebrow: {},
  /* The page's card border, not `ICON_RULE`'s default: `--color-border-subtle`
     is a neutral grey built for white, and on the emphasis fill it is barely
     a line. This was also the band's own outline until that was removed
     (2026-12-08) — the inner rules keep the colour, which is now the only
     place on the quiet arm that line survives. */
  rule: { background: 'var(--color-compass-page-card-border)' },
} satisfies Record<string, CSSProperties>

/* BEIGE (DEEP) — "the darker beige color used in the progress" (2026-12-08,
   Jillienne, pointing at the Course progress dial). That is
   `--color-atlas-nav-rule`, the dial's own track, used here as a GROUND,
   which the token's name does not suggest — so: it is this token and not a
   fill-ramp step because the ask was to match a colour on screen, and this
   is the colour on screen. `--color-atlas-tan-300` is a near-twin (225 221
   210 against 224 219 205) and would read tidier, but near-twin is exactly
   what "matches the progress" rules out.

   ⚠ AND IT WAS ON THE BAR WITHOUT BEING WIRED. `beige-deep` has been a
   variant of `atlas-extension-band-style` since the two beiges were first
   drawn; when the lighter one was dropped that morning the deep colour took
   over the `beige` key and this arm was left pointing at nothing, so picking
   it on the design bar drew the QUIET band — a control that silently does
   something other than what it says. Both arms are real now. */
const BEIGE_DEEP = {
  /* Beige's own ink, written out — this spread `...BEIGE` while the two sat
     in one file. */
  icon: { color: 'var(--color-atlas-cta)' },
  title: { color: 'var(--color-text-secondary)' },
  cta: {},
  link: {},
  eyebrow: {},
  band: { background: 'var(--color-atlas-nav-rule)' },
  rule: { background: 'var(--color-atlas-tan-500)' },
} satisfies Record<string, CSSProperties>

/* SOLID — the band is its own object: the upsell band's plum ground, white
   copy, and the outline CTA that treatment already uses. The icon at 55%
   white is `WhatsNewUpsellBand`'s own, for the same reason — a soft
   affordance on the ground rather than a hard tile. */
const SOLID = {
  band: { background: 'var(--color-cta-700)' },
  icon: { color: 'rgb(255 255 255 / 0.55)' },
  title: { color: 'var(--color-text-inverse)' },
  /* `INLINE_LINK`'s steel is a light-page colour; on CTA 700 the offer would
     be the least readable thing in the band. */
  link: {
    color: 'var(--color-text-inverse)',
    /* ⚠ AND THE HOVER INK WITH IT. `.cre-atlas-band-link` darkens to
       Primary 700 on hover, which on this ground is nearly black on blue —
       the link would vanish at the moment it is being pointed at. White, and
       the underline does the work. */
    '--cre-link-hover-ink': 'var(--color-text-inverse)',
  } as CSSProperties,
  /* `--color-border-subtle` is a light-page hairline; on CTA 700 it is not
     a quieter rule, it is no rule at all. The same translucent white the
     access row's own rules use on this ground. */
  rule: { background: 'rgb(255 255 255 / 0.3)' },
  /* The eyebrow's `--color-compass-page-eyebrow` is a mid grey for a light
     card; on CTA 700 it is the first thing to disappear. */
  eyebrow: { color: 'rgb(255 255 255 / 0.7)' },
  /* ⚠ THE VARIABLE, NOT THE THREE PROPERTIES. `.cre-atlas-home-secondary`
     reads `--color-atlas-home-secondary-ink` for its ink, its border and the
     8% tint it mixes for hover, and it sets `border-color` with `!important`
     — so an inline border on a dark ground would lose, and the hover would
     go on mixing the light-ground steel into a tint that cannot be seen.
     Repointing the variable moves all three together, through the channel
     each brand's skin already uses. */
  cta: { '--color-atlas-home-secondary-ink': 'var(--color-text-inverse)' } as CSSProperties,
} satisfies Record<string, CSSProperties>

export const RETIRED_BAND_GROUNDS = { quiet: QUIET, solid: SOLID, 'beige-deep': BEIGE_DEEP }
