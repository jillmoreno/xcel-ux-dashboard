import { useContext } from 'react'
import { AccountContext, type Brand } from '@/context/AccountContext'
import { useAtlasSkin, type AtlasBrandSkin } from '@/components/layout/atlasBrandSkin'

/**
 * Multi-brand logo. Reads the active brand from AccountContext (or accepts
 * an explicit `brand` prop — used inside the Switch Account panel where we
 * preview the target brand's mark, not the active one).
 *
 *  - 'default' variant — horizontal mark + wordmark.
 *  - 'mark' variant — square mark only, used inside the cert viewer.
 *
 * **XCEL ships the real lockup as of 2026-09-09** (`/brand/xcel-logo-new.svg`).
 * It rendered the text wordmark until then; the wordmark is still the fallback
 * for any variant with no artwork — see `IMAGE_SOURCES` and `WORDMARK_LABEL`.
 *
 * KNOWN GAP — the DARK header. The lockup is full-colour: charcoal wordmark
 * (#3a3a3a) over a red knight (#9a1b1e), which measures 11.37:1 and 8.24:1 on
 * white and **1.33:1 and 1.84:1** on the rebrand shell's dark header
 * (#152833). It is effectively invisible there.
 *
 * That is NOT a regression this introduced — the text wordmark it replaced sat
 * on `--color-brand`, which is #2d5872 in dark, i.e. **1.99:1** on the same
 * header. Dark mode has never had a legible logo; the lockup makes an existing
 * hole marginally deeper rather than digging a new one, which is why it is
 * recorded here instead of being papered over.
 *
 * The fix is the WHITE variation the brand library ships, dropped in as the
 * `dark` source below — the mechanism is already built and needs no code. Do
 * NOT recolour the full-colour file to approximate it: that is authoring brand
 * artwork, and an official white lockup already exists.
 */
type LogoProps = {
  variant?: 'default' | 'mark'
  /** Height in px. Width auto-scales for the image variant; the text
   *  wordmark variant scales font-size against this. */
  height?: number
  className?: string
  /** Override brand. Defaults to the active brand from AccountContext. */
  brand?: Brand
}

type ImageSource = {
  src: string
  alt: string
  nativeWidth: number
  nativeHeight: number
  /**
   * Defaults to `'creWidth'` — render at the same width as CRE's lockup so
   * taller-aspect logos like McKissock visually balance with CRE. Set to
   * `'height'` for compact-aspect logos (like STC's 2.29:1) where width-
   * matching makes them blow out fixed-height surfaces like the 72px header.
   */
  sizeBy?: 'creWidth' | 'height'
  /**
   * Multiplies the rendered size (2026-10-09). For a very wide lockup that,
   * at the shared height, reads much bigger than its neighbours — CRE's.
   */
  scale?: number
  /**
   * Optional white/light lockup for dark surfaces. When present, the Logo
   * renders BOTH this and the default mark and CSS swaps them on the applied
   * `[data-theme='dark']` (set only by the Dashboard Rebrand shell), so the
   * swap tracks the *rendered* theme — not the global preference, which may be
   * `dark` while a non-rebrand page still renders light.
   */
  dark?: { src: string; nativeWidth: number; nativeHeight: number }
}

const IMAGE_SOURCES: Partial<
  Record<Brand, Partial<Record<'default' | 'mark', ImageSource>>>
> = {
  xcel: {
    // The approved 2024 lockup, `XCEL24_Logo_RGB_45px-2x` from the Colibri
    // Logo Library — the @2x export of the 45px web size, so 248×91 here is
    // twice the intended render. Only the ratio is read (see `dims`).
    //
    // A RASTER webp, not an SVG, because that is the export that exists. It is
    // 2.3KB and crisp to ~124px wide, which covers every call site; the vector
    // is worth swapping in if the lockup ever needs to go large.
    //
    // NOTE the `mark` variant is deliberately absent. It is the standalone
    // "White Knight" icon, a different piece of artwork that is not in the
    // repo — and the record is Partial precisely so the lockup could land
    // without one. A `variant="mark"` render falls through to the text
    // wordmark; nothing in this repo asks for it today.
    default: {
      // The new lockup since 2026-12-10 on erics-atlas-primary (Figma 757:2138, an SVG at 144 × 65); the 248 × 91
      // webp described above stays in public/brand/ for the way back.
      src: '/brand/xcel-logo-new.svg',
      alt: 'XCEL Insurance Training by Colibri',
      nativeWidth: 144,
      nativeHeight: 65,
      // `height`, NOT `creWidth` — this is exactly the case the `sizeBy` doc
      // warns about. At the header's 52px, width-matching CRE would render
      // this 304×112, three-and-a-half times the 72px header's own height.
      // Sizing by height gives 142×52, which also clears the brand guide's
      // 95px minimum WIDTH. See the note on the mobile height in `Header`.
      sizeBy: 'height',
    },
  },
}

/**
 * The other Colibri brands' lockups, for the Atlas BRAND SKIN only (the Demo
 * Controls' Brand control, 2026-09-29 — see atlasBrandSkin.ts). Restored
 * verbatim from before 431ec3e: same files, same native sizes, same sizing
 * rules. They are NOT `Brand` entries — the product is still XCEL's; only the
 * Atlas pages change clothes.
 */
/* ⚠ KEYED BY `AtlasBrandSkin`, NOT BY THE WHOLE UNION — changed 2026-10-08
   when four PALETTE skins joined. They are colours with no company behind them
   and no lockup to show, so they are not absent from this map by oversight;
   they are a different kind of thing. The narrow key is what keeps both halves
   honest: a new BRAND skin fails to compile until its artwork is here, and a
   new palette one never has to be excluded by name. */
const SKIN_LOGOS: Record<AtlasBrandSkin, ImageSource> = {
  // Reduced to sit with McKissock (132 × 36) and Elite (115 × 36) in the
  // header (2026-10-09, Eric's request): it rendered 210 × 36 — a 5.8:1
  // lockup at their height reads far larger. 23px tall → 134 wide.
  cre: {
    src: '/brand/colibri-real-estate.svg',
    alt: 'Colibri Real Estate',
    nativeWidth: 233.75,
    nativeHeight: 40,
    sizeBy: 'height',
    scale: 23 / 36,
  },
  // The teal "McKissock Learning by Colibri" lockup from MCK Phase 1 (Figma
  // jEfY9UYbFYEvchHgwNaIf0, node 9695:6443) since 2026-10-09 (Eric's request),
  // sized by HEIGHT like Elite so it sits in the header at the other logos'
  // 36px — the PNG it replaced, width-matched to CRE, ran 69px tall and
  // overflowed. The PNG stays in public/brand/, unreferenced.
  mckissock: {
    src: '/brand/mckissock-learning-teal.svg',
    alt: 'McKissock Learning',
    nativeWidth: 247,
    nativeHeight: 67.1667,
    sizeBy: 'height',
  },
  elite: {
    src: '/brand/elite-learning.svg',
    alt: 'Elite Learning',
    nativeWidth: 229,
    nativeHeight: 72,
    sizeBy: 'height',
    dark: { src: '/brand/elite-learning-white.svg', nativeWidth: 229, nativeHeight: 72 },
  },
}

/**
 * Width-reference aspect ratio for `sizeBy: 'creWidth'`.
 *
 * The LMS sized width-matched lockups against CRE's own (233.75 × 40), so a
 * taller-aspect mark rendered at the same WIDTH as CRE rather than the same
 * height. CRE's entry is gone with the other five brands, but the ratio it
 * supplied was the layout constant — inlining it keeps a future XCEL lockup
 * sizing exactly as it would have, instead of silently changing scale the day
 * the asset lands. Rename the `sizeBy` value if that reference ever moves.
 */
const REFERENCE_LOCKUP_ASPECT = 233.75 / 40

const WORDMARK_LABEL: Record<Brand, string> = {
  // The full-colour lockup landed 2026-09-09, so this is now the FALLBACK
  // rather than what XCEL renders — reached only by a variant with no artwork
  // (today: `mark`).
  //
  // TODO(brand): two of the three approved assets are still missing, both in
  // the Logo Library at brand.colibrigroup.com/d/gViDk8vkfnm2/logo-library:
  //   - the WHITE variation, which goes in as the `dark` source and is what
  //     fixes the dark header (see the file header's KNOWN GAP);
  //   - the standalone "White Knight" icon, which goes in as `mark` and which
  //     the guide also blesses as a watermark.
  // The 95px minimum WIDTH from that guide is already load-bearing — it is why
  // `MOBILE_LOGO_HEIGHT` in Header is 35 and not 34. Clearspace = the height
  // of "Insurance Training".
  xcel: 'XCEL',
}

/** The Global skin's Compass mark + wordmark — off since 2026-10-01; see Logo. */
const GLOBAL_COMPASS_LOCKUP = false

export function Logo({ variant = 'default', height = 40, className, brand: brandProp }: LogoProps) {
  // Logo is a leaf consumer rendered in many contexts (Header, modals,
  // cert viewer prints). Read context directly so isolated tests that
  // mount Logo without an AccountProvider fall back to CRE rather than
  // throw. App code always has the provider; only test mounts skip it.
  const account = useContext(AccountContext)
  const brand = brandProp ?? account?.brand ?? 'xcel'

  // An Atlas brand skin swaps the default lockup only when no explicit brand
  // was asked for (the Switch Account preview passes one).
  const skin = useAtlasSkin()
  // GLOBAL has no brand lockup: it shows the Compass Design System v5 mark
  // (public/brand/compass-mark.svg, lifted verbatim from the file's `compass`
  // symbol) beside a "Compass" wordmark, the way the file's own nav brands
  // itself. The wordmark is set in the page's heading face and the steel
  // token — the file's fonts are deliberately not used.
  // UNWIRED 2026-10-01 (the designer's request): Global shows the XCEL logo,
  // at the size the XCEL pages show it, in place of this Compass lockup. The
  // lockup is kept, switched off, so restoring it is flipping the constant.
  if (GLOBAL_COMPASS_LOCKUP && !brandProp && variant === 'default' && skin === 'global') {
    const mark = Math.round(height * 0.62)
    return (
      <span
        className={className}
        role="img"
        aria-label="Compass"
        style={{ display: 'inline-flex', alignItems: 'center', gap: Math.round(height * 0.22), height }}
      >
        {/* Nudged up 3px (2026-09-30, the designer's request) so the mark sits
            on the wordmark's optical centre rather than its box. */}
        <img
          src="/brand/compass-mark.svg"
          alt=""
          width={mark}
          height={mark}
          style={{ display: 'block', position: 'relative', top: -3 }}
        />
        <span
          aria-hidden
          style={{
            fontFamily: 'var(--font-heading-serif)',
            fontSize: Math.round(height * 0.5),
            lineHeight: 1,
            color: 'var(--color-atlas-cta, var(--color-brand))',
            whiteSpace: 'nowrap',
          }}
        >
          Compass
        </span>
      </span>
    )
  }
  const imageSet = IMAGE_SOURCES[brand]
  /* ⚠ `in SKIN_LOGOS` RATHER THAN A LIST OF EXCLUSIONS — 2026-10-08. The test
     used to be `skin !== 'xcel' && skin !== 'global'`, which meant "any skin
     that is not one of these two HAS a logo". That stopped being true when the
     four palette skins arrived: they are colours only, and the old test would
     have indexed the map with a key it does not hold and rendered nothing at
     all. Asking the map directly is the version of this that cannot go stale —
     a skin shows its own lockup when it has one, and keeps the page's otherwise. */
  const entry =
    !brandProp && variant === 'default' && skin && skin in SKIN_LOGOS
      ? SKIN_LOGOS[skin as AtlasBrandSkin]
      : imageSet?.[variant]
  // A brand may ship the lockup and not the square mark (XCEL does). Falling
  // through to the text wordmark for the missing variant is deliberate — the
  // alternative, pointing `mark` at the lockup, would silently render a wide
  // horizontal logo everywhere a square one was asked for.
  if (entry) {
    const { src, alt, sizeBy = 'creWidth', dark, scale = 1 } = entry
    // Rendered px for a given native size, honoring `sizeBy`:
    //  - 'height' → honor `height` literally (compact lockups like STC/Elite);
    //  - 'creWidth' → match CRE's rendered width so taller-aspect marks
    //    (McKissock) don't shrink next to CRE in the same surface.
    const dims = (nw: number, nh: number) => {
      const aspect = nw / nh
      const h0 = height * scale
      if (sizeBy === 'height') return { w: Math.round(aspect * h0), h: Math.round(h0) }
      const w = Math.round(REFERENCE_LOCKUP_ASPECT * h0)
      return { w, h: Math.round(w / aspect) }
    }
    const light = dims(entry.nativeWidth, entry.nativeHeight)

    // Brands with a dark lockup (Elite) render both; CSS swaps them on the
    // applied `[data-theme='dark']`. `cre-logo--light` carries inline
    // display:block (whitespace-free) and is hidden in dark; `cre-logo--dark`
    // is hidden by default and shown in dark.
    if (dark) {
      const d = dims(dark.nativeWidth, dark.nativeHeight)
      const cls = (mod: string) => (className ? `${mod} ${className}` : mod)
      return (
        <>
          <img
            src={src}
            alt={alt}
            width={light.w}
            height={light.h}
            className={cls('cre-logo--light')}
            style={{ display: 'block' }}
          />
          <img
            src={dark.src}
            alt={alt}
            width={d.w}
            height={d.h}
            className={cls('cre-logo--dark')}
          />
        </>
      )
    }

    return (
      <img
        src={src}
        alt={alt}
        width={light.w}
        height={light.h}
        className={className}
        style={{ display: 'block' }}
      />
    )
  }

  // Text wordmark — the fallback for a variant with no artwork. XCEL's
  // `default` ships a real lockup above; only `mark` reaches this now.
  const label = WORDMARK_LABEL[brand]
  // Scale the type roughly to the requested height. 0.6 keeps the line
  // height shorter than the bounding box so the wordmark visually centers.
  const fontSize = Math.round(height * 0.6)
  return (
    <span
      className={className}
      aria-label={label}
      role="img"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        height,
        fontFamily: 'var(--font-heading)',
        fontWeight: 700,
        fontSize,
        lineHeight: 1,
        color: 'var(--color-brand)',
        letterSpacing: 'normal',
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </span>
  )
}
