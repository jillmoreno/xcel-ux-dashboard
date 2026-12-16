import { useState, type CSSProperties } from 'react'
import { LightbulbOnThin } from '@/icons'
import { atlasSectionEyebrow } from './atlasSectionEyebrow'
import { Modal } from '@/components/ui/Modal'
import { AtlasFlashcardsProductModal, LECTURE_VIDEO_PRODUCT } from './AtlasFlashcardsProductModal'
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

/** `embedded`: inside another panel (the Home's combined course card, 2026-12-15) — no ground, radius or padding of its own. */
export function AtlasAdditionalResourcesBand({ embedded = false }: { embedded?: boolean } = {}) {
  const [openTitle, setOpenTitle] = useState<string | null>(null)
  const open = PRODUCTS.find((p) => p.title === openTitle) ?? null
  return (
    <div data-testid="atlas-additional-resources-band" style={embedded ? { ...BAND, padding: 0, borderRadius: 0, background: 'none' } : BAND}>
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
        <div key={p.title} style={{ display: 'contents' }}>
          <span aria-hidden style={RULE} />
          <div style={PRODUCT}>
            <p style={TITLE}>{p.title}</p>
            <p style={BODY}>
              {p.body}
              {/* Learn More on a line of its own (2026-12-10, Eric: "return the learn more links to the third line") —
                  the shorter copy had let it ride up onto the second. */}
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
