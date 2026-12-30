import { useState, type CSSProperties } from 'react'
import { LightbulbOnThin } from '@/icons'
import { atlasSectionEyebrow } from './atlasSectionEyebrow'
import { AtlasFlashcardsProductModal, FLASHCARDS_PRODUCT, LECTURE_VIDEO_PRODUCT, type ResourceProduct } from './AtlasFlashcardsProductModal'
import { INLINE_LINK } from './compassButton'
import { ICON_RULE, ICON_RULE_INSET } from './compassRules'

/**
 * ADDITIONAL RESOURCES — THE UPSELL BAND (2026-12-10, Eric, on the Course Access band: "duplicate this band … to be used
 * for up selling some supporting products. So it does not need the course expiration, days to complete or the purchase
 * extension. Change the course access text in it to read additional resources"). Brought to its own branch from
 * erics-atlas-primary on 2026-12-30, behind `atlas-upsell-band`; each Home draws it in `AtlasExtensionBand`'s place.
 *
 * The lightbulb-on in the thinnest cut at 41, the eyebrow on two lines, and two products, each after a divider: a title
 * in Home's "When is your exam?" type (13 / 18, 700), a line at the band's question size (11 / 1.3, 500), and Learn More
 * in the Purchase an extension link style. Learn More opens the product's pop-up, the one Step 2's rows open.
 *
 * ⚠ NO `cartKey`, SO Add to Cart IS INERT, as it is from Step 2's rows on main. The key makes the button a link to
 * `/resource-cart`, and that route is on feat/atlas-resources-cart. When the cart ships, pass the products whole.
 *
 * ⚠ THE BAND ONLY. On erics-atlas-primary this file also draws the My Courses sheet's vertical cards; they stay there.
 */
const PRODUCTS: readonly { title: string; body: string; product: ResourceProduct }[] = [
  {
    title: 'Flashcards',
    body: '800+ flashcards for your course.',
    product: { ...FLASHCARDS_PRODUCT, cartKey: undefined },
  },
  {
    title: 'On-demand Lecture Videos',
    body: 'Revisit topics as needed before your exam.',
    product: { ...LECTURE_VIDEO_PRODUCT, cartKey: undefined },
  },
]

export function AtlasAdditionalResourcesBand() {
  const [openTitle, setOpenTitle] = useState<string | null>(null)
  return (
    <div data-testid="atlas-additional-resources-band" style={BAND}>
      <div style={ICON_GROUP}>
        <span aria-hidden style={ICON}>
          <LightbulbOnThin size={41} />
        </span>
        <p style={EYEBROW}>
          Additional
          <br />
          resources
        </p>
      </div>
      {PRODUCTS.map((p) => (
        <div key={p.title} style={DIVIDED}>
          <span aria-hidden style={RULE} />
          <div style={PRODUCT}>
            <p style={TITLE}>{p.title}</p>
            <p style={BODY}>
              {p.body}
              <br />
              <button
                type="button"
                onClick={() => setOpenTitle(p.title)}
                className="cre-atlas-band-link"
                style={LINK}
                aria-label={`Learn more about ${p.title}`}
              >
                Learn More
              </button>
            </p>
          </div>
          <AtlasFlashcardsProductModal
            open={openTitle === p.title}
            onClose={() => setOpenTitle(null)}
            product={p.product}
            testId="atlas-upsell-product-modal"
          />
        </div>
      ))}
    </div>
  )
}

const BAND: CSSProperties = {
  display: 'flex',
  // Wraps when narrow, as the Course Access band does.
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: 12,
  // 8 under the course head (2026-12-10, Eric); the Course Access band this stands in for sits at 16.
  marginTop: -8,
  padding: '17px 24px',
  borderRadius: 16,
  // The course head's fill (2026-12-10, Eric).
  background: 'var(--color-atlas-upsell-ground)',
}

const ICON_GROUP: CSSProperties = { display: 'flex', alignItems: 'center', gap: 12, flex: 'none' }

const ICON: CSSProperties = {
  flexShrink: 0,
  display: 'grid',
  placeItems: 'center',
  color: 'var(--color-atlas-cta)',
}

const EYEBROW: CSSProperties = { ...atlasSectionEyebrow('left'), alignSelf: 'auto', margin: 0 }

/* The Course Access band's hairline: stretched to the row, 3 short at each end, 32 either side (the 12 gap + 20). */
const RULE: CSSProperties = {
  ...ICON_RULE,
  ...ICON_RULE_INSET,
  marginLeft: 20,
  marginRight: 20,
  background: 'var(--color-atlas-tan-300)',
}

/* A product and the hairline before it, so a wrap keeps the two together. */
const DIVIDED: CSSProperties = { display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }

const PRODUCT: CSSProperties = { flex: '0 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }

const TITLE: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  fontWeight: 700,
  lineHeight: '18px',
  color: 'var(--color-text-primary)',
}

const BODY: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 11,
  fontWeight: 500,
  lineHeight: 1.3,
  color: 'var(--color-text-secondary)',
}

/* Purchase an extension's link: `INLINE_LINK` with its underline handed to `.cre-atlas-band-link`'s hover. */
const LINK: CSSProperties = { ...INLINE_LINK, textDecoration: 'none', textUnderlineOffset: undefined }
