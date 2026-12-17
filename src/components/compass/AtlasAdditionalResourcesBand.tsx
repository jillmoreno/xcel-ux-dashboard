import { useState, type CSSProperties } from 'react'
import { LightbulbSolid, LightbulbOnThin } from '@/icons'
import { atlasSectionEyebrow } from './atlasSectionEyebrow'
import { Modal } from '@/components/ui/Modal'
import { AtlasFlashcardsProductModal, FLASHCARDS_PRODUCT, LECTURE_VIDEO_PRODUCT } from './AtlasFlashcardsProductModal'
import { INLINE_LINK } from './compassButton'
import { ICON_RULE, ICON_RULE_INSET } from './compassRules'

/**
 * ADDITIONAL RESOURCES (2026-12-10, Eric, on the Course Access band: "duplicate this band eight pixels right below it
 * to be used for up selling some supporting products. So it does not need the course expiration, days to complete or
 * the purchase extension. Change the course access text in it to read additional resources").
 *
 * `AtlasExtensionBandAlt`'s frame, by value — the Tan 100 ground, the 16 corner, 17 / 32 in, its 34px icon in the
 * CTA ink, the column eyebrow, its Tan 300 hairlines 32 either side — holding the supporting products instead of the
 * access window. Its own component because it reads no course.
 *
 * Then, the same day (Eric): the lightbulb-on for the hourglass — Thin, the lightest cut, at 41 (the band's 34 + 20%); the eyebrow on two lines; and two products,
 * each after a divider — a title in Home's "When is your exam?" type (13 / 18, 700), a line at the band's question
 * size (11 / 1.3, 500), and Learn More in the Purchase an extension link style.
 *
 * LEARN MORE OPENS A CENTRED POP-UP (2026-12-10, Eric: "use the centered pop-up model for the learn more buttons …
 * to display their content and additional details I'll be adding") — the shared `Modal`, set as the course-complete
 * survey sets it (no header rule, 180 down), titled with the product. Its body is `details`, one paragraph a string:
 * add the copy there. It is a button now, not an `href="#"` link, because it opens something on the page.
 */
// Flashcards first since the same day (Eric: "swap the order of the recorded live stream and flashcards").
/* `page`: Learn More opens that product's own page pop-up instead of the `details` one (Flashcards, 2026-12-15, Eric —
   the xcelsolutions.com flashcards page in the single-product layout, AtlasFlashcardsProductModal; it opened that page
   in a new tab for an hour before). */
type Product = { title: string; body: string; details: readonly string[]; page?: 'flashcards' | 'livestream' }
const PRODUCTS: readonly Product[] = [
  {
    title: 'Flashcards',
    body: '800+ flashcards for your course.',
    page: 'flashcards',
    // PLACEHOLDER — Eric is writing this copy.
    details: ['800+ flashcards of the key concepts from your course.', 'More details coming soon.'],
  },
  {
    title: 'On-demand Lecture Videos',
    body: 'Revisit topics as needed before your exam.',
    page: 'livestream',
    // PLACEHOLDER — Eric is writing this copy.
    details: ['Revisit topics as needed before your exam.', 'More details coming soon.'],
  },
]

/** `embedded`: inside another panel (the Home's combined course card, 2026-12-15) — no ground, radius or padding of its own.
 *  `vertical`: stacked for a narrow column — the My Courses card's sheet (2026-12-17, Eric: "rework it vertically instead of
 *  in three columns"): the icon and eyebrow on one row, each product under a horizontal hairline. */
/* `onLearnMore`: the host shows the product's pop-up itself — the sheet closes behind it and reopens after (2026-12-17,
   Eric). Without it, the band opens its own. */
export function AtlasAdditionalResourcesBand({
  embedded = false,
  vertical = false,
  cards = false,
  onLearnMore,
}: {
  embedded?: boolean
  vertical?: boolean
  /** With `vertical`: the head out on the sheet's own ground, left with its content, and each product a card of its own
   *  below it in the band's fill (2026-12-17, Eric: a duplicate of the box set up that way). */
  cards?: boolean
  onLearnMore?: (page: 'flashcards' | 'livestream') => void
} = {}) {
  const [openTitle, setOpenTitle] = useState<string | null>(null)
  const open = PRODUCTS.find((p) => p.title === openTitle) ?? null
  const learnMore = (p: Product) => (
    <button
      type="button"
      onClick={() => (onLearnMore && p.page ? onLearnMore(p.page) : setOpenTitle(p.title))}
      className="cre-atlas-band-link"
      style={LINK}
      aria-label={`Learn more about ${p.title}`}
    >
      Learn More
    </button>
  )
  return (
    <div
      data-testid={vertical ? (cards ? 'atlas-additional-resources-cards' : 'atlas-additional-resources-box') : 'atlas-additional-resources-band'}
      style={vertical ? (cards ? CARDS : BOX) : embedded ? { ...BAND, padding: 0, borderRadius: 0, background: 'none' } : BAND}
    >
      {vertical ? (
        /* The deadline box's head above it — "Access ends in 5 days": a 15 Solid icon, 8 to the text, 14 / 20 Bold — in
           this box's own colours, the CTA ink and the eyebrow's (2026-12-17, Eric). */
        <p style={{ ...BOX_HEAD, color: EYEBROW.color }}>
          <LightbulbSolid size={15} aria-hidden style={{ flex: 'none', color: 'var(--color-atlas-cta)' }} />
          Additional resources
        </p>
      ) : (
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
      )}
      {PRODUCTS.map((p) => (
        <div key={p.title} style={{ display: 'contents' }}>
          {vertical && cards ? null : <span aria-hidden style={vertical ? RULE_ACROSS : RULE} />}
          <div style={vertical && cards ? PRODUCT_CARD : { display: 'contents' }}>
          <div style={vertical && cards ? { ...PRODUCT, flex: '1 1 auto' } : PRODUCT}>
            <p style={TITLE}>{p.title}</p>
            <p style={vertical ? { ...BODY, ...BODY_SHEET } : BODY}>
              {p.body}
              {/* Learn More on a line of its own (2026-12-10, Eric: "return the learn more links to the third line") —
                  the shorter copy had let it ride up onto the second. In the cards it sits under the price instead. */}
              {vertical && cards ? null : (
                <>
                  <br />
                  {learnMore(p)}
                </>
              )}
            </p>
          </div>
          {vertical && cards ? (
            /* A rule, then the price centred between it and the card's right edge (2026-12-17, Eric). */
            <>
              <span aria-hidden style={PRICE_RULE} />
              {/* Learn More straight under the price (2026-12-17, Eric). */}
              <div style={PRICE_COLUMN}>
                <p style={PRICE}>{p.page === 'flashcards' ? FLASHCARDS_PRODUCT.price : LECTURE_VIDEO_PRODUCT.price}</p>
                <span style={BODY_SHEET}>{learnMore(p)}</span>
              </div>
            </>
          ) : null}
          </div>
        </div>
      ))}
      <AtlasFlashcardsProductModal open={open?.page === 'flashcards'} onClose={() => setOpenTitle(null)} />
      {/* The livestream review through the same pop-up, its own page's content (2026-12-15, Eric). */}
      <AtlasFlashcardsProductModal
        open={open?.page === 'livestream'}
        onClose={() => setOpenTitle(null)}
        product={LECTURE_VIDEO_PRODUCT}
        testId="atlas-livestream-product-modal"
      />
      <Modal open={open !== null && !open.page} onClose={() => setOpenTitle(null)} title={open?.title ?? ''} width={460} hideHeaderDivider top={180}>
        {/* The Modal leaves the body's padding to its caller; 20 matches its header. */}
        <div data-testid="atlas-additional-resources-modal" style={MODAL_BODY}>
          {open?.details.map((d) => (
            <p key={d} style={MODAL_TEXT}>
              {d}
            </p>
          ))}
        </div>
      </Modal>
    </div>
  )
}

const BAND: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  /* 24 at the sides, was the copied band's 32 (2026-12-10, Eric: room for "Recorded Livestream Exam Review" (now "On-demand Lecture Videos", 2026-12-16) on one
     line). */
  padding: '17px 24px',
  borderRadius: 16,
  // The course head's fill since 2026-12-10 (Eric), after #f2f3f1, #dee2db and #f8f0ed; was Tan 100, the copied band's.
  background: 'var(--color-atlas-upsell-ground)',
}

/* The vertical box: the band's ground in the sheet's deadline-box frame (14 / 16 in, 9 corners), one column. */
const BOX: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'stretch',
  gap: 12,
  padding: '14px 16px',
  borderRadius: 9,
  background: 'var(--color-atlas-upsell-ground)',
}

/* The sheet's deadline-box head (`BOX_HEAD` in AtlasCourseCardFigmaV2). */
const BOX_HEAD: CSSProperties = { margin: 0, display: 'inline-flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: '20px', fontWeight: 700 }

/* The cards layout: no frame of its own — the head on the sheet, then the cards 8 apart. */
const CARDS: CSSProperties = { display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 8 }
/* Each product as a card: the box's fill, corners and padding. */
const PRODUCT_CARD: CSSProperties = {
  display: 'flex',
  alignItems: 'stretch',
  gap: 16,
  padding: '14px 0 14px 16px',
  borderRadius: 9,
  background: 'var(--color-atlas-upsell-ground)',
}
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

/* The band's Tan 300 hairline, laid across the column. */
const RULE_ACROSS: CSSProperties = { display: 'block', height: 1, background: 'var(--color-atlas-tan-300)' }

const ICON_GROUP: CSSProperties = { display: 'flex', alignItems: 'center', gap: 12, flex: 'none' }

const ICON: CSSProperties = {
  flexShrink: 0,
  display: 'grid',
  placeItems: 'center',
  // The CTA ink, as the copied band has it (#b86b49 was tried and reverted, 2026-12-10).
  color: 'var(--color-atlas-cta)',
}

const EYEBROW: CSSProperties = { ...atlasSectionEyebrow('left'), alignSelf: 'auto', margin: 0 }

/* The band's hairline: stretched to the row, 3 short at each end — 32 either side (the band's 12 gap + 20). It went
   32 → 24 for the one-line title, then 8 back on each side the same day (2026-12-10, Eric: "add an additional eight
   pixels of padding on each side of the dividers"), which the shorter Flashcards copy has room for. */
const RULE: CSSProperties = {
  ...ICON_RULE,
  ...ICON_RULE_INSET,
  marginLeft: 20,
  marginRight: 20,
  background: 'var(--color-atlas-tan-300)',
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

/* The band's "Need more time to complete your course?". */
const BODY: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 11,
  fontWeight: 500,
  lineHeight: 1.3,
  color: 'var(--color-text-secondary)',
}

/* In the sheet, the Outline rows' size — 13 / 18 (2026-12-17, Eric); Learn More inherits it. */
const BODY_SHEET: CSSProperties = { fontSize: 13, lineHeight: '18px' }

/* Purchase an extension's link: `INLINE_LINK` with its underline handed to `.cre-atlas-band-link`'s hover. */
const LINK: CSSProperties = { ...INLINE_LINK, textDecoration: 'none', textUnderlineOffset: undefined }

const MODAL_BODY: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 12, padding: '12px 20px 20px' }

/* The survey pop-up's body copy: 14 / 21 in the primary ink. */
const MODAL_TEXT: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  lineHeight: '21px',
  color: 'var(--color-text-primary)',
}
