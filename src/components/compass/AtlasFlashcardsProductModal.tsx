import { Fragment, type CSSProperties, type ReactNode } from 'react'
import { Modal } from '@/components/ui/Modal'
import { INLINE_LINK } from './compassButton'

/**
 * FLASHCARDS, AS A PRODUCT PAGE IN A POP-UP (2026-12-15, Eric: "have it load the content from that exterior link into a
 * pop-up model using the Single product page layout with the single head C option. Remove the you've been invited
 * banner and change state line of authority. Do not make it a two column layout just keep it as simple one column
 * layout with the sections shown on the live site link and moving the format, education, type, line of authority,
 * language, credit hours down into the appropriate section shown in the single product layout at the bottom" — and
 * "use the content for the model from this link").
 *
 * LAYOUT: `ProductDetailPageV3Multi`'s single-product page, head C — the eyebrow strip over the serif title, a hairline,
 * the price and the CTA far right — then its sections in ONE column (no rail), ending in its "Additional Course
 * Information:" box with the facts in its Course Details column. Its styles are copied BY VALUE here, not imported:
 * that page keeps them as module constants, and this must not move when the page does.
 *
 * CONTENT: xcelsolutions.com/flashcards-life-health-and-accident-insurance-615us040007a00, as it read on 2026-12-15 —
 * the title, $25.00 and Add to Cart, the five facts, and its Description, What's Included, What to Expect and
 * Regulatory Information, in its words. The invite banner and the state / line-of-authority picker are not here.
 *
 * AND THE LIVESTREAM EXAM REVIEW THROUGH THE SAME POP-UP (2026-12-15, Eric: "use the content for this link to create a
 * pop-up model for the recorded live stream exam review learn more button using the styling from the flashcards
 * pop-up") — xcelsolutions.com/livestream-exam-review-life-and-health-615us140005c00, as it read that day. One layout,
 * two products: each is a `ResourceProduct` below, and the pop-up draws whichever it is handed.
 *
 * ⚠ Add to Cart and the licensing-requirements link do nothing yet.
 */
export type ResourceProduct = {
  eyebrow: string
  title: string
  price: string
  cta: string
  description: string
  includedIntro: string
  included: readonly string[]
  expect: string
  regulatory: string
  regulatoryLink: string
  facts: [string, string][]
}

export const FLASHCARDS_PRODUCT: ResourceProduct = {
  eyebrow: 'Study Tools & Reviews',
  title: 'Flashcards - Life, Health, and Accident Insurance',
  price: '$25.00',
  cta: 'Add to Cart',
  description:
    'Online Flashcards are designed to be an additional study tool to supplement your insurance training. Review and test your knowledge of Life, Accident and Health insurance concepts and terms with question/answers, and terms/definitions formats. Online Flashcards are organized by chapter and students can drill into relevant insurance exam-specific content to be more confident on the exam.',
  includedIntro: 'This online study tool:',
  included: [
    'Provides access to 800+ virtual flashcards',
    'Tests your retention of the most important topics and concepts',
    'Allows you to focus on the topics needing additional prep',
  ],
  expect:
    'This study tool allows you to test yourself whenever, wherever. All you need is a device (computer, tablet or smartphone) with internet access.',
  regulatory:
    'Online Flashcards are designed to supplement your training program and help you prepare to pass your state exam. This optional study tool is not approved to replace any required education. You will not receive a course completion certificate or education credit for completion.',
  regulatoryLink: 'View your state’s insurance licensing requirements',
  facts: [
    ['Format:', 'Online Self-Paced'],
    ['Education Type:', 'Study Tools and Reviews'],
    ['Line of Authority:', 'Life and Health'],
    ['Language:', 'English'],
    ['Credit Hours:', '5'],
  ],
}

export const LIVESTREAM_PRODUCT: ResourceProduct = {
  eyebrow: 'Study Tools & Reviews',
  title: 'Livestream Exam Review - Life and Health',
  price: '$50.00',
  cta: 'Add to Cart',
  description:
    'Livestream Exam Review is a 1-day highly focused, advanced review class to help students better understand challenging national topics before taking the Life, Accident & Health Insurance Licensing Exam. It is ideal for those who want a review before their exam or those having difficulty grasping critical topics in their self-studying.',
  includedIntro: 'This Livestream Exam Review provides:',
  included: [
    'A review of the most up-to-date and relevant insurance topics',
    'Convenient classes available weekly on most Fridays',
    'The Opportunity to engage and ask questions with experienced instructors',
    'Helpful tips for passing the exam',
  ],
  expect:
    'This Livestream Exam Review is available most Fridays with Life Insurance topics covered in the morning and Health Insurance topics covered in the afternoon. All you need is a device (computer, tablet or smartphone) with internet access.',
  regulatory:
    'Livestream Exam Review is designed to supplement your training program and help you prepare to pass your state exam. This optional study tool is not approved to replace any required education. You will not receive a course completion certificate or education credit for completion.',
  regulatoryLink: 'View your state’s insurance licensing requirements',
  facts: [
    ['Format:', 'Online Instructor-Led'],
    ['Education Type:', 'Study Tools and Reviews'],
    ['Line of Authority:', 'Life and Health'],
    ['Language:', 'English'],
    ['Credit Hours:', '8'],
  ],
}

export function AtlasFlashcardsProductModal({
  open,
  onClose,
  product = FLASHCARDS_PRODUCT,
  testId = 'atlas-flashcards-product-modal',
}: {
  open: boolean
  onClose: () => void
  product?: ResourceProduct
  testId?: string
}) {
  const noop = (e: { preventDefault: () => void }) => e.preventDefault()
  // The facts in three columns, in their order: 2, 2, 1.
  const factGroups = [product.facts.slice(0, 2), product.facts.slice(2, 4), product.facts.slice(4)]
  return (
    <Modal open={open} onClose={onClose} title={product.title} width={760} hideChrome top={48}>
      <div data-testid={testId} style={PAGE}>
        <button type="button" aria-label="Close" onClick={onClose} style={CLOSE}>
          ×
        </button>

        {/* Head C: the strip and the title, a hairline, the price and the CTA. */}
        <div style={HEAD}>
          <p style={{ ...EYEBROW, gridColumn: 1, gridRow: 1 }}>{product.eyebrow}</p>
          <h2 style={{ ...HEAD_TITLE, gridColumn: 1, gridRow: 2 }}>{product.title}</h2>
          <span aria-hidden style={HEAD_RULE} />
          <div style={HEAD_BUY}>
            <span style={PRICE}>{product.price}</span>
            <button type="button" style={CTA}>
              {product.cta}
            </button>
          </div>
        </div>

        <Section title="Description">
          <p style={BODY}>{product.description}</p>
        </Section>

        {/* What's Included and What to Expect side by side (2026-12-15, Eric: "making the what's included section and
            what to expect section a two column section"). */}
        <div style={TWO_UP}>
          <Section title="What’s Included">
            <p style={BODY}>{product.includedIntro}</p>
            <ul style={LIST}>
              {product.included.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </Section>

          <Section title="What to Expect">
            <p style={BODY}>{product.expect}</p>
          </Section>
        </div>

        <Section title="Regulatory Information">
          <p style={BODY}>
            {product.regulatory}{' '}
            <a href="#" onClick={noop} className="cre-atlas-band-link" style={SITE_LINK}>
              {product.regulatoryLink}
            </a>
          </p>
        </Section>

        {/* The page's bottom box, its Course Details column holding the facts the live page lists by the price. */}
        <section aria-label="Additional course information" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h3 style={INFO_TITLE}>Additional Course Information:</h3>
          {/* No tab and no ground (2026-12-15, Eric: "remove the … title and tab and remove the colored background from the
              details below it then make the details three columns with a single pixel spacer in between"). The five
              facts fill the columns in order, two, two and one, a 1px hairline between each. */}
          <div style={FACT_COLUMNS}>
            {factGroups.map((group, i) => (
              <Fragment key={group[0][0]}>
                {i > 0 ? <span aria-hidden style={FACT_SPACER} /> : null}
                <dl style={FACTS}>
                  {group.map(([label, value]) => (
                    <div key={label}>
                      <dt style={FACT_LABEL}>{label}</dt>
                      <dd style={FACT_VALUE}>{value}</dd>
                    </div>
                  ))}
                </dl>
              </Fragment>
            ))}
          </div>
        </section>
      </div>
    </Modal>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <h3 style={SECTION_TITLE}>{title}</h3>
      {children}
    </section>
  )
}

/* ── The single-product page's styles, by value ─────────────────────────────── */

const AVENIR = 'var(--font-e2e-avenir)'
const HAIRLINE = 'color-mix(in srgb, var(--color-secondary-200), var(--color-secondary-300))'

const PAGE: CSSProperties = {
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  gap: 32, // 8 more between the rows (2026-12-15, Eric); was 24
  padding: '48px 48px 40px',
  color: 'var(--color-text-primary)',
}

const CLOSE: CSSProperties = {
  position: 'absolute',
  top: 12,
  right: 14,
  width: 32,
  height: 32,
  padding: 0,
  border: 'none',
  background: 'none',
  color: 'var(--color-text-secondary)',
  fontFamily: 'var(--font-body)',
  fontSize: 24,
  lineHeight: '32px',
  cursor: 'pointer',
}

/* HEAD_WITH_PACKAGE_C. */
const HEAD: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) auto auto',
  alignItems: 'center',
  columnGap: 32,
  rowGap: 8, // eyebrow to title, 4 tighter twice (2026-12-15, Eric); was 16
}

/* The package strip's PREMIER / STANDARD PACKAGE line. */
const EYEBROW: CSSProperties = {
  margin: 0,
  paddingTop: 2,
  fontFamily: AVENIR,
  fontSize: 14,
  fontWeight: 500,
  lineHeight: '14px',
  letterSpacing: '1.4px',
  textTransform: 'uppercase',
  color: 'var(--color-text-primary)',
}

/* COURSE_HEAD_TITLE's serif in C's dark ink, at Home's step headers' size and weight (2026-12-15, Eric: "the same font
   size and weight as the headers in the steps on the homepage" — 22 / 700; their line is 24, 28 here for two lines).
   Was 32 / 40. */
const HEAD_TITLE: CSSProperties = {
  margin: 0,
  alignSelf: 'end',
  // Home's step-header serif, Playfair today (2026-12-15, Eric: "Yes, use Playfair") — the token, so the Headings
  // dropdown moves it with them. Was the product page's Rockwell.
  fontFamily: 'var(--font-heading-serif)',
  fontWeight: 700,
  fontSize: 30, // 8 up from the step headers' 22 (2026-12-15, Eric: four pixels, then two, then two more)
  lineHeight: '32px', // 2 tighter than 34 (same day, Eric: "decrease the line spacing by two pixels")
  color: 'var(--color-text-primary)',
}

/* HEAD_RULE_C. */
const HEAD_RULE: CSSProperties = { gridColumn: 2, gridRow: '1 / 3', alignSelf: 'stretch', width: 1, background: HAIRLINE }

const HEAD_BUY: CSSProperties = {
  gridColumn: 3,
  gridRow: '1 / 3',
  alignSelf: 'end',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 8,
}

const PRICE: CSSProperties = { fontFamily: AVENIR, fontSize: 22, fontWeight: 500, lineHeight: '26px' }

const CTA: CSSProperties = {
  height: 34,
  padding: '2px 24px 0',
  border: '1px solid var(--color-xcel-brick)',
  borderRadius: 8,
  background: 'var(--color-xcel-brick)',
  color: 'var(--color-fixed-light)',
  fontFamily: AVENIR,
  fontSize: 15,
  fontWeight: 800,
  whiteSpace: 'nowrap',
  cursor: 'pointer',
}

/* Section headlines: Open Sans 16 bold (2026-12-15, Eric); were the page's serif 28 / 36. */
const SECTION_TITLE: CSSProperties = { margin: 0, fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: 16, lineHeight: '22px' }

/* Body copy: Open Sans 13 (2026-12-15, Eric); was the page's Avenir 18 / 27. */
const BODY: CSSProperties = { margin: 0, fontFamily: 'var(--font-body)', fontSize: 13, lineHeight: '19px', textWrap: 'pretty' }

/* Two columns, 32 apart: What to Expect 50 narrower than half (2026-12-15, Eric; 75 first), and What's Included 50
   narrower than what that left it (same day, Eric) — so the pair ends 50 short of the right edge. */
const TWO_UP: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'calc((100% - 32px) / 2) calc((100% - 32px) / 2 - 50px)',
  columnGap: 32,
  alignItems: 'start',
}

/* LEARN_LIST. */
const LIST: CSSProperties = { ...BODY, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 2, listStyle: 'disc' }

/* The site's text link — the Purchase an extension / Learn More style: INLINE_LINK's steel blue at 700, the underline
   left to `.cre-atlas-band-link`'s hover (2026-12-15, Eric: "the standard blue text link style for this site"). Was brick. */
const SITE_LINK: CSSProperties = { ...INLINE_LINK, textDecoration: 'none', textUnderlineOffset: undefined }

/* The bottom section's title. */
const INFO_TITLE: CSSProperties = SECTION_TITLE // a section headline too (2026-12-15); was the page's serif 20 / 24

/* Three columns, each its own share, a 1px hairline between them. */
const FACT_COLUMNS: CSSProperties = { display: 'flex', alignItems: 'stretch', gap: 24 }

const FACT_SPACER: CSSProperties = { flex: 'none', width: 1, background: HAIRLINE }

const FACTS: CSSProperties = { flex: '1 1 0', minWidth: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }

const FACT_LABEL: CSSProperties = { fontFamily: AVENIR, fontSize: 13, fontWeight: 400, lineHeight: '16px' }

const FACT_VALUE: CSSProperties = { margin: 0, fontFamily: AVENIR, fontSize: 13, fontWeight: 800, lineHeight: '16px' }
