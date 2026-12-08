import type { CSSProperties } from 'react'
import { HourglassClock } from '@/icons'
import { useFeatureFlag } from '@/context/FeatureFlagContext'
import { WhiteCourseMeta } from './WhiteCourseMeta'
import { HEADER_BUTTON } from './compassButton'
import type { CourseExpiryTier } from '@/data/courseExpiry'
import { STORE_URL } from './AtlasCourseCardFigmaV2'

/**
 * THE STANDING EXTENSION OFFER — a band under the course head on the
 * End-to-End Demo's Home, offering to buy more time OUTSIDE the seven-day
 * window the offer lives in today.
 *
 * ⚠ IT REPLACES THE HEAD'S BUTTON, IT DOES NOT STAND BESIDE IT (2026-12-07,
 * Jillienne: "I want the band to simply replace the logic in the course
 * head"). `atlas-extension-offer` picks between the two:
 *
 *   V1 — today. No band; the head's `onPurchaseExtension` arm draws the
 *        button, on this Home at one usable day or fewer.
 *   V2 — this band, standing from the moment the course has an access date,
 *        and the head's pre-expiry button suppressed at the call site.
 *
 * The comparison is the point: V1 offers an extension only at the very end,
 * V2 offers it all along. Both are drawn from one deadline.
 *
 * ⚠ V2 DOES NOT TOUCH THE EXPIRED HEAD. Once access has gone this band is not
 * drawn (there is no more time to extend the course into — the learner is
 * buying it back), and the head's expired arm keeps its primary Purchase
 * Extension. Suppressing that one too would leave the one state where the
 * offer is the only thing left to do with no offer at all.
 *
 * ⚠ THE BAND CARRIES THE ACCESS ROW ITSELF — 2026-12-08, Jillienne: under V2
 * the row comes out of the header area and goes in here. Not a copy of it:
 * `WhiteCourseMeta`, the same component the head draws, handed the same
 * props. That is why the old Band date toggle is gone — it drew a second,
 * lesser version of a line this now owns whole, and two switches for one line
 * is one more than the question needs.
 *
 * ⚠ SO THE HEAD MUST NOT STILL BE DRAWING IT. Each Home passes `meta`
 * conditionally: V2 hands it here and gives the head nothing. Getting that
 * half wrong puts the deadline on the screen twice, four rules in a stack,
 * and nothing errors.
 *
 * ⚠ THE CTA LEAVES THE LMS. `STORE_URL` — the storefront the card sheet's own
 * Purchase Extension already goes to, imported rather than retyped, because
 * an extension is bought there and "which page sells one" is still open in
 * the `xcel-purchase-extension` handoff.
 *
 * Anatomy is `WhatsNewUpsellBand`'s `card` variant: icon + two-line copy +
 * pill CTA, 16/24 padding — on the course head card's radius 20.
 */
export function AtlasExtensionBand({
  endsOn,
  days,
  tier,
  complete = false,
}: {
  /** The access row's props, exactly as the course head would have had them —
   *  the band is drawing the head's row, not one of its own. */
  endsOn: Date
  days: number
  tier: CourseExpiryTier
  complete?: boolean
}) {
  /* One presentation question, read here rather than threaded through the
     page: it does not change WHEN the offer is made, only how it looks.
     Which Home draws the band at all is the call site's decision, because
     the same answer also suppresses the head's button and its access row. */
  const ground = useFeatureFlag('atlas-extension-band-style').variant ?? 'quiet'
  /* ⚠ ONLY `solid` IS A DARK GROUND, and that is the only thing the rest of
     the band needs to know: it decides the icon's opacity trick and whether
     the access row flips its ink. Beige is a light ground like quiet, so it
     borrows quiet's ink wholesale and changes only what it sits on. */
  const solid = ground === 'solid'
  const tone = solid ? SOLID : ground === 'beige' ? BEIGE : ground === 'beige-deep' ? BEIGE_DEEP : QUIET
  return (
    <div
      style={{ ...BAND, ...tone.band }}
      data-testid="atlas-extension-band"
      data-style={ground}
    >
      <span aria-hidden style={{ ...ICON, ...tone.icon }}>
        <HourglassClock size={30} />
      </span>
      <div style={COPY}>
        {/* THE ACCESS ROW LEADS (2026-12-08): the deadline is the fact, and
            the line under it is the question that fact raises. `inverse` on
            the solid arm only — the row's ink is built for a light page. */}
        <WhiteCourseMeta
          endsOn={endsOn}
          days={days}
          tier={tier}
          complete={complete}
          inverse={solid}
          rule="bottom"
        />
        <p style={{ ...TITLE, ...tone.title }}>
          Need more time to study and complete the course material?
        </p>
      </div>
      {/* "Purchase Extension", the course head's own label, unchanged — the
          two are the same offer and a learner comparing builds should not have
          to work out whether they are. */}
      <a
        href={STORE_URL}
        target="_blank"
        rel="noopener noreferrer"
        style={{ ...CTA, ...tone.cta }}
        data-testid="atlas-extension-band-cta"
      >
        Purchase Extension
      </a>
    </div>
  )
}

const BAND: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: 18,
  padding: '16px 24px',
  // The course head card's 20, so the band reads as the same object's second
  // storey rather than a card that happens to sit under it.
  borderRadius: 20,
}

const ICON: CSSProperties = {
  flexShrink: 0,
  display: 'grid',
  placeItems: 'center',
}

const COPY: CSSProperties = {
  flex: 1,
  minWidth: 240,
  display: 'flex',
  flexDirection: 'column',
  // 8, not the 2 this had when the two lines were both copy — there is a rule
  // between them now, and 2 put the question hard against it.
  gap: 8,
}

const TITLE: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  /* 14 — 2026-12-08, Jillienne: "this should be normal body text size". 16
     is the document's base, not this surface's body: the Home sets its own
     scale and reads at 13–14 throughout (the journey rows 13, the head's
     buttons 13.5, the membership band's own sub 14). At 16 the question was
     the largest text in the band by a step. */
  fontSize: 14,
  /* 500 — 2026-12-08, Jillienne: "reduce weight, doesnt need to be bold". It
     was 800, inherited from `WhatsNewUpsellBand`, whose title is a PITCH that
     has to carry the band on its own. This one is a question with the access
     row and the CTA under it, and at 800 it was competing with the course
     title two rules above rather than answering it. */
  fontWeight: 500,
  lineHeight: 1.3,
}

/* ⚠ THE COURSE HEAD'S OWN BUTTON — 2026-12-08, Jillienne: "this cta should
   match the same size and styling as the ctas in the main header component".
   `HEADER_BUTTON`, imported rather than approximated, so the band's offer and
   the head's cannot end up two sizes of the same thing. It was 14px/800 at
   10 / 22 on a `radius-md`, which read a size larger than everything it sat
   under. Only the colours are the band's, and they have to be: each arm's
   ground decides what can be seen on it.

   `textDecoration` because this one is an anchor — it leaves for the store,
   where the head's are buttons wired to nothing. */
const CTA: CSSProperties = {
  ...HEADER_BUTTON,
  textDecoration: 'none',
}

/* QUIET — the band belongs to the page: the emphasis fill on a hairline, the
   page's own heading and body ink, and the CTA in Atlas's crimson on white. */
const QUIET = {
  band: {
    background: 'var(--color-emphasis-fill)',
    border: '1px solid var(--color-compass-page-card-border)',
  },
  icon: { color: 'var(--color-atlas-cta)' },
  title: { color: 'var(--color-compass-page-heading)' },
  cta: {
    background: 'var(--color-neutral-50)',
    borderColor: 'var(--color-atlas-cta)',
    color: 'var(--color-atlas-cta)',
  },
} satisfies Record<string, CSSProperties>

/* BEIGE — the Course progress panel's ground (2026-12-08, Jillienne: "the
   Beige that matchs the course progress background"), which is
   `--color-atlas-tan-100` and nothing else; read off the rendered panel
   rather than guessed, so the band and the card down the page are the same
   colour by construction. Quiet's ink throughout — it is a light ground.

   ⚠ NO HAIRLINE (2026-12-08, Jillienne: "drop the hairline"). It had a tan
   one, and the panel it is matching has none — an edge the panel does not
   have is the band failing to be the same object. Transparent rather than
   `none`, as on the solid arm: quiet's 1px border is part of the band's
   height, and a ground that quietly measured two pixels shorter than the
   other two would move the page when you switch between them. */
const BEIGE = {
  band: {
    background: 'var(--color-atlas-tan-100)',
    border: '1px solid transparent',
  },
  icon: { color: 'var(--color-atlas-cta)' },
  title: { color: 'var(--color-compass-page-heading)' },
  cta: {
    background: 'var(--color-neutral-50)',
    borderColor: 'var(--color-atlas-cta)',
    color: 'var(--color-atlas-cta)',
  },
} satisfies Record<string, CSSProperties>

/* BEIGE, DEEP — "the darker beige color used in the progress" (2026-12-08,
   Jillienne, pointing at the Course progress dial). That is
   `--color-atlas-nav-rule`, the dial's own track, and it is used here as a
   GROUND, which its name does not suggest — so: it is this token and not a
   fill-ramp step because the ask was to match a colour on screen, and this
   is the colour on screen. `--color-atlas-tan-300` is a near-twin (225 221
   210 against 224 219 205) and would have been the tidier-sounding choice,
   but near-twin is exactly what "matches the progress" rules out.

   Still a light ground, so still quiet's ink, and no edge, as beige. */
const BEIGE_DEEP = {
  band: {
    background: 'var(--color-atlas-nav-rule)',
    border: '1px solid transparent',
  },
  icon: { color: 'var(--color-atlas-cta)' },
  title: { color: 'var(--color-compass-page-heading)' },
  cta: {
    background: 'var(--color-neutral-50)',
    borderColor: 'var(--color-atlas-cta)',
    color: 'var(--color-atlas-cta)',
  },
} satisfies Record<string, CSSProperties>

/* SOLID — the band is its own object: the upsell band's plum ground, white
   copy, and the outline CTA that treatment already uses. The icon at 55%
   white is `WhatsNewUpsellBand`'s own, for the same reason — a soft
   affordance on the ground rather than a hard tile. */
const SOLID = {
  band: {
    background: 'var(--color-cta-700)',
    border: '1px solid transparent',
  },
  icon: { color: 'rgb(255 255 255 / 0.55)' },
  title: { color: 'var(--color-text-inverse)' },
  cta: {
    background: 'transparent',
    borderColor: 'var(--color-text-inverse)',
    color: 'var(--color-text-inverse)',
  },
} satisfies Record<string, CSSProperties>
