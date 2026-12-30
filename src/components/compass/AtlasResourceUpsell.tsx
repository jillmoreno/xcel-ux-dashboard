import { useId, useState, type CSSProperties, type ReactNode } from 'react'
import { AngleDownRegular, LightbulbOnLight, LightbulbSolid } from '@/icons'
import { atlasSectionEyebrow } from './atlasSectionEyebrow'
import {
  FLASHCARDS_PRODUCT,
  LECTURE_VIDEO_PRODUCT,
  RESOURCE_CART_PARAM,
  RESOURCE_CART_PATH,
  type ResourceProduct,
} from './AtlasFlashcardsProductModal'
import { useFeatureFlag } from '@/context/FeatureFlagContext'
import { INLINE_LINK } from './compassButton'

/**
 * MY COURSES' RESOURCE UPSELL (2026-12-17, Eric): "Additional Resources" at the foot of the Florida Life and Health card,
 * and Flashcards and On-demand Lecture Videos as cards in the Course Details sheet it opens. Brought to its own branch
 * from erics-atlas-primary on 2026-12-30, behind `atlas-courses-resource-upsell`.
 *
 * ⚠ THE SHEET'S CARDS ONLY. On erics-atlas-primary they are the `vertical cards` arm of `AtlasAdditionalResourcesBand`;
 * Home's band, the other arm, is on feat/hp-extension-band-alt.
 */

/** The one card that carries it — Florida Life and Health (2026-12-17, Eric: "for this card only"). */
export const RESOURCE_UPSELL_COURSE = 'xcel-ny-producer-prelicensing'

const PRODUCTS: readonly { title: string; body: string; product: ResourceProduct }[] = [
  { title: 'Flashcards', body: '800+ flashcards for your course.', product: FLASHCARDS_PRODUCT },
  { title: 'On-demand Lecture Videos', body: 'Revisit topics as needed before your exam.', product: LECTURE_VIDEO_PRODUCT },
]

/** The card's link, in its Certificate link's place and style. Opens the same sheet as Details. */
export function AtlasResourcesLink({ onOpen, style }: { onOpen: () => void; style: CSSProperties }) {
  return (
    <button
      type="button"
      className="cre-atlas-card-review"
      onClick={(e) => {
        e.stopPropagation()
        onOpen()
      }}
      style={style}
      data-testid="card-additional-resources-link"
    >
      <LightbulbOnLight size={17} aria-hidden style={{ margin: '0 -0.5px 0 -2.5px' }} />
      Additional Resources
    </button>
  )
}

/** The sheet's cards: the head on the sheet's own ground, then each product, one open at a time (2026-12-17, Eric). */
export function AtlasResourceCards() {
  const [expandedTitle, setExpandedTitle] = useState<string | null>(null)
  return (
    <div data-testid="atlas-additional-resources-cards" style={CARDS}>
      <p style={{ ...BOX_HEAD, color: atlasSectionEyebrow('left').color }}>
        <LightbulbSolid size={15} aria-hidden style={{ flex: 'none', color: 'var(--color-atlas-cta)' }} />
        Additional resources
      </p>
      {PRODUCTS.map((p) => (
        <ExpandableProductCard
          key={p.title}
          title={p.title}
          body={p.body}
          product={p.product}
          expanded={expandedTitle === p.title}
          onToggle={() => setExpandedTitle((t) => (t === p.title ? null : p.title))}
        />
      ))}
    </div>
  )
}

/**
 * The resource card with a third column: the angle opens the card downward onto the product pop-up's content, in one
 * column at the subtitle's 13 / 18 (2026-12-17, Eric). Title and subtitle, then the price and Add to Cart, then the angle,
 * a rule between the first two.
 */
function ExpandableProductCard({
  title,
  body,
  product,
  expanded,
  onToggle,
}: {
  title: string
  body: string
  product: ResourceProduct
  /** Open or shut — the list holds it, so only one card is open at a time. */
  expanded: boolean
  onToggle: () => void
}) {
  const panelId = useId()
  const cartOn = useFeatureFlag('atlas-resources-cart').enabled
  return (
    <div style={EXPAND_CARD} data-testid="atlas-resource-expandable-card">
      <div style={EXPAND_ROW}>
        <div style={{ ...PRODUCT, flex: '1 1 auto' }}>
          <p style={TITLE}>{title}</p>
          <p style={BODY}>{body}</p>
        </div>
        <span aria-hidden style={PRICE_RULE} />
        <div style={{ ...PRICE_COLUMN, paddingRight: 0 }}>
          <p style={PRICE}>{product.price}</p>
          {/* Add to Cart in Learn More's place (2026-12-17, Eric) — the product pop-up's own: the cart, in a new tab, with
              this product in it. Inert with `atlas-resources-cart` off, as the pop-up's is. The sheet's outlined button
              (Course Overview's), a size down for the column. */}
          {cartOn && product.cartKey ? (
            <a
              href={`${RESOURCE_CART_PATH}?${new URLSearchParams({ [RESOURCE_CART_PARAM]: product.cartKey }).toString()}`}
              target="_blank"
              rel="noopener noreferrer"
              className="cre-atlas-card-outline"
              style={CART_BUTTON}
              data-testid="atlas-resource-card-add-to-cart"
            >
              {product.cta}
            </a>
          ) : (
            <button type="button" className="cre-atlas-card-outline" style={CART_BUTTON} data-testid="atlas-resource-card-add-to-cart">
              {product.cta}
            </button>
          )}
        </div>
        {/* No rule before the angle (2026-12-17, Eric: "remove the divider to the left of the chevron"). */}
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          aria-controls={panelId}
          aria-label={`${expanded ? 'Hide' : 'Show'} ${title} details`}
          className="cre-atlas-band-link"
          style={EXPAND_TOGGLE}
          data-testid="atlas-resource-expand"
        >
          <AngleDownRegular
            size={16}
            aria-hidden
            style={{ transition: 'transform 200ms ease', transform: expanded ? 'rotate(180deg)' : undefined }}
          />
        </button>
      </div>
      {expanded ? (
        <div id={panelId} style={EXPAND_PANEL} data-testid="atlas-resource-expanded">
          <ExpandSection title="Description">
            <p style={EXPAND_TEXT}>{product.description}</p>
          </ExpandSection>
          <ExpandSection title="What’s Included">
            <p style={EXPAND_TEXT}>{product.includedIntro}</p>
            <ul style={{ ...EXPAND_TEXT, margin: 0, paddingLeft: 18, listStyle: 'disc' }}>
              {product.included.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </ExpandSection>
          <ExpandSection title="What to Expect">
            <p style={EXPAND_TEXT}>{product.expect}</p>
          </ExpandSection>
          <ExpandSection title="Regulatory Information">
            <p style={EXPAND_TEXT}>
              {product.regulatory}{' '}
              <a href="#" onClick={(e) => e.preventDefault()} className="cre-atlas-band-link" style={LINK}>
                {product.regulatoryLink}
              </a>
            </p>
          </ExpandSection>
          <ExpandSection title="Additional Course Information">
            <dl style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {product.facts.map(([label, value]) => (
                <div key={label} style={{ display: 'flex', gap: 6 }}>
                  <dt style={{ ...EXPAND_TEXT, fontWeight: 700, color: 'var(--color-text-primary)' }}>{label}</dt>
                  <dd style={{ ...EXPAND_TEXT, margin: 0 }}>{value}</dd>
                </div>
              ))}
            </dl>
          </ExpandSection>
        </div>
      ) : null}
    </div>
  )
}

function ExpandSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <h4 style={TITLE}>{title}</h4>
      {children}
    </section>
  )
}

/* The resource card's fill and corners, as a column: the three-up row, then the opened content under it. */
const EXPAND_CARD: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  // 400 at most when open (500 first); the content under the rule scrolls (2026-12-17, Eric).
  maxHeight: 400,
  boxSizing: 'border-box',
  padding: '14px 0 14px 16px',
  borderRadius: 9,
  background: 'var(--color-atlas-upsell-ground)',
}
const EXPAND_ROW: CSSProperties = { display: 'flex', alignItems: 'stretch', gap: 16 }
/* The third column: 44 wide, the angle centred in it. */
const EXPAND_TOGGLE: CSSProperties = {
  flex: '0 0 44px',
  alignSelf: 'center',
  marginLeft: -16,
  display: 'grid',
  placeItems: 'center',
  height: 32,
  padding: 0,
  border: 'none',
  background: 'none',
  cursor: 'pointer',
  color: 'var(--color-compass-page-button)',
}
/* The pop-up's content, one column: 14 under a hairline, 16 in from the right like the left. */
const EXPAND_PANEL: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  // The scrolling part: the rule (this box's top border) stays put while the sections scroll under it.
  flex: '1 1 auto',
  minHeight: 0,
  overflowY: 'auto',
  gap: 14,
  marginTop: 14,
  paddingTop: 14,
  paddingRight: 16,
  borderTop: '1px solid var(--color-atlas-tan-300)',
}
/* The sheet's outlined button — Primary 500 edge and ink on white, 9 corners, 700 — at 28 tall and 12 for the column. */
const CART_BUTTON: CSSProperties = {
  // 2 under the price (2026-12-17, Eric: 4 less than the 6 it started at).
  marginTop: 2,
  height: 28,
  paddingLeft: 10,
  paddingRight: 10,
  boxSizing: 'border-box',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  border: '1px solid var(--color-primary-500)',
  borderRadius: 9,
  background: 'var(--color-fixed-light, #fff)',
  color: 'var(--color-primary-500)',
  fontFamily: 'var(--font-body)',
  fontSize: 12,
  fontWeight: 700,
  lineHeight: '16px',
  textDecoration: 'none',
  cursor: 'pointer',
  whiteSpace: 'nowrap',
}

/* The card's subtitle size (13 / 18), in its ink. */
const EXPAND_TEXT: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  lineHeight: '18px',
  fontWeight: 500,
  color: 'var(--color-text-secondary)',
}

/* The sheet's deadline-box head (`BOX_HEAD` in the card's file). */
const BOX_HEAD: CSSProperties = { margin: 0, display: 'inline-flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: '20px', fontWeight: 700 }

/* The cards layout: no frame of its own — the head on the sheet, then the cards 8 apart. */
const CARDS: CSSProperties = { display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 8 }
/* The band's Tan 300 hairline, standing the card's content height. */
const PRICE_RULE: CSSProperties = { flex: 'none', width: 1, background: 'var(--color-atlas-tan-300)' }
/* 88 wide from the rule to the card's edge (PRICE_COLUMN), the price centred in it — the product title's type, a size up. */
/* Learn More straight under the price, and 16 to their right (2026-12-17, Eric — 8 between, then 4, then none; 8 to the
   right, then 16). 104 wide with that padding, so Learn More keeps to one line. */
const PRICE_COLUMN: CSSProperties = {
  flex: '0 0 104px',
  whiteSpace: 'nowrap',
  paddingRight: 16,
  alignSelf: 'center',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 0,
  fontFamily: 'var(--font-body)',
}
const PRICE: CSSProperties = {
  margin: 0,
  textAlign: 'center',
  // The product pop-up's price face, Avenir (2026-12-17, Eric).
  fontFamily: 'var(--font-e2e-avenir)',
  fontSize: 16,
  // 600, one below the title's 700 (2026-12-17, Eric).
  fontWeight: 600,
  lineHeight: '22px',
  color: 'var(--color-text-primary)',
}

const PRODUCT: CSSProperties = { flex: '0 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }

/* Home's "When is your exam?". */
const TITLE: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  fontWeight: 700,
  lineHeight: '18px',
  color: 'var(--color-text-primary)',
}

/* The subtitle, at the Outline rows' 13 / 18 (2026-12-17, Eric). */
const BODY: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  fontWeight: 500,
  lineHeight: '18px',
  color: 'var(--color-text-secondary)',
}

/* Purchase an extension's link: `INLINE_LINK` with its underline handed to `.cre-atlas-band-link`'s hover. */
const LINK: CSSProperties = { ...INLINE_LINK, textDecoration: 'none', textUnderlineOffset: undefined }
