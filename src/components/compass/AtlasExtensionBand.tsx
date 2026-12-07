import type { CSSProperties } from 'react'
import { HourglassClock } from '@/icons'
import { useFeatureFlag } from '@/context/FeatureFlagContext'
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
 * ⚠ THE DATE IS THE HEAD'S OWN, NOT A SECOND DERIVATION. `endsOn` is the very
 * `Date` the access row above is given, rendered through the identical
 * `toLocaleDateString` call. One deadline, one format, one source — a second
 * date helper here is how the band and the row two rules apart come to
 * disagree by a day.
 *
 * ⚠ THE CTA LEAVES THE LMS. `STORE_URL` — the storefront the card sheet's own
 * Purchase Extension already goes to, imported rather than retyped, because
 * an extension is bought there and "which page sells one" is still open in
 * the `xcel-purchase-extension` handoff.
 *
 * Anatomy is `WhatsNewUpsellBand`'s `card` variant: icon + two-line copy +
 * pill CTA, 16/24 padding — on the course head card's radius 20.
 */
export function AtlasExtensionBand({ endsOn }: { endsOn: Date }) {
  /* Two presentation questions, read here rather than threaded through the
     page: neither changes WHEN the offer is made, only how it looks. Which
     Home draws the band at all is the call site's decision, because the same
     answer also suppresses the head's button. */
  const solid = (useFeatureFlag('atlas-extension-band-style').variant ?? 'quiet') === 'solid'
  const showDate = useFeatureFlag('atlas-extension-band-date').enabled
  const tone = solid ? SOLID : QUIET
  return (
    <div
      style={{ ...BAND, ...tone.band }}
      data-testid="atlas-extension-band"
      data-style={solid ? 'solid' : 'quiet'}
    >
      <span aria-hidden style={{ ...ICON, ...tone.icon }}>
        <HourglassClock size={30} />
      </span>
      <div style={COPY}>
        <p style={{ ...TITLE, ...tone.title }}>
          Need more time to study and complete the course material?
        </p>
        {/* The optional second line. Off by default: the offer stands on its
            own question, and the deadline is already on the access row above
            it — whether repeating it here helps or just crowds the band is
            the thing this arm is for. */}
        {showDate ? (
          <p style={{ ...SUB, ...tone.sub }}>
            Course Access Ends:{' '}
            {endsOn.toLocaleDateString('en-US', {
              month: '2-digit',
              day: '2-digit',
              year: 'numeric',
            })}
          </p>
        ) : null}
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
  gap: 2,
}

const TITLE: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 16,
  fontWeight: 800,
  lineHeight: 1.3,
}

const SUB: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  lineHeight: 1.4,
}

const CTA: CSSProperties = {
  flexShrink: 0,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '10px 22px',
  borderRadius: 'var(--radius-md)',
  borderWidth: 1.5,
  borderStyle: 'solid',
  cursor: 'pointer',
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  fontWeight: 800,
  textDecoration: 'none',
  whiteSpace: 'nowrap',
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
  sub: { color: 'var(--color-compass-page-body)' },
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
  sub: { color: 'var(--color-cta-200)' },
  cta: {
    background: 'transparent',
    borderColor: 'var(--color-text-inverse)',
    color: 'var(--color-text-inverse)',
  },
} satisfies Record<string, CSSProperties>
