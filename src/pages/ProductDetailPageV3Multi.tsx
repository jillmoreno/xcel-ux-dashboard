import { CourseChoiceDialog } from '@/components/e2e/CourseChoiceCard'
import { CourseChoiceDialogV4 } from '@/components/e2e/CourseChoiceV4'
import { InviteXcelLogo } from '@/components/e2e/InviteXcelLogo'
import { useInviteV4 } from '@/data/inviteV4Modals'
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { E2E_ORIGINAL_PRICE, E2E_PARTNER_NAME, E2E_PARTNER_PRICE, useEndToEndDemoParams } from './endToEndDemo'
import { PARTNER_HEADER_HEIGHT, PartnerHeader } from '@/components/e2e/PartnerHeader'
import { AngleDownRegular, AngleDownSolid, ArrowDownSolid, AngleRightSolid, BallotCheckLight, BookThin, CardsBlankThin, ChartLineUpLight, CrownSolid, FaceGrinLight, FileCertificateLight, FileCertificateSolid, RubiMark, RubiWordmark, ShieldCheckSolid } from '@/icons'
import { useFeatureFlag } from '@/context/FeatureFlagContext'
import { StandaloneBrowserChrome } from '@/components/layout/BrowserChromeBar'
import { INVITE_LOA_PARAM, INVITE_STATE_PARAM } from '@/data/inviteMissingDetails'
import { CART_PACKAGE_PARAM } from '@/data/xcelCourseFinder'
import './inviteFlow.css'

/**
 * INVITE FLOW V3'S PRODUCT PAGE — ERIC'S, 2026-11-17. Afsana: "after a user
 * clicks the purchase CTA on any of the variations (that are accessible via
 * the products design control …), have it continue our remaining
 * checkout/invite logic."
 *
 * A COPY of `TwoPackageProductDetailPage.tsx` from Eric's `erics-atlas-primary`
 * @ c9ec0ca2, which is not on main or stage. Everything is his, verbatim, but
 * three things:
 *
 *   - PURCHASE goes into V3's own checkout (`purchase` below): the address
 *     keeps every flag and flow param, and gains the package (`pkg`) and the
 *     state and line the page was showing (`lstate` / `loa`) — the names the
 *     checkout reads (`cartPackage`), so the order is the one picked. Verify
 *     your email, Log in and the rest are the checkout's, per flow.
 *   - ONLY PRODUCTS IS A CONTROL. His Single head and Card Controls flags are
 *     off his design bar; their defaults are fixed here (`SINGLE_HEAD`,
 *     `CARDS`) rather than copied in as flags.
 *   - `ProductDetailPageV3Multi`, not his name, so the two files never collide
 *     when his branch lands — then this copy is the one to retire.
 *
 * It renders on `/end-to-end-demo` while `invite-v3-eric-pdp` is on
 * (`InviteFlowRoutes.tsx`); off, V3's own page (`InvitedProductDetailPageV3`).
 */

/* Eric's defaults for the two settings that are not controls here. */
const SINGLE_HEAD = 'b'
const CARDS = 'none'

/**
 * TWO-PACKAGE PRODUCT DETAIL — `/end-to-end-demo/two-package` (2026-10-27,
 * Eric's request). A sibling of `InvitedProductDetailPage` (copied, not
 * threaded through it — the original is untouched): the same invited PDP, but
 * offering two packages, Standard and Premier.
 *
 *   - THE PACKAGE CARDS at the top — Figma "Atlas UX Design" 542:2125: two
 *     radio cards, the selected one edged 2px in XCEL brick, Premier carrying
 *     the PASS GUARANTEE badge in its corner. Picking one sets the rail's price
 *     card and the Regulatory course name.
 *   - UNDER EACH CARD, what is different about that package.
 *   - BELOW BOTH, everything the two share: What You'll Learn, What's
 *     Included, How It Works.
 *   - THE RIGHT RAIL, for the shorter, technical details they share: the price
 *     card (the selected package's), the state reporting fee card — Figma
 *     542:2304, set for Florida — then At a Glance, What to Expect and
 *     Regulatory Information.
 *
 * Copy is xcelsolutions.com's: the Standard package's as the original page
 * has it; Premier's from its live page
 * (florida-life-and-health-pre-licensing-premier-611fl040002p00).
 *
 * DEMO DATA, INVENTED: Premier's invited price ($97.50, the Standard invite's
 * same share off — $65 of $199), and the Florida reporting fee ($20, the
 * Figma card's Wisconsin figure). Neither is on the live site.
 */
/* The line widths of a text block, top to bottom. */
function lineWidths(el: HTMLElement): number[] {
  const range = document.createRange()
  range.selectNodeContents(el)
  const rows = new Map<number, { l: number; r: number }>()
  for (const rc of range.getClientRects()) {
    const k = Math.round(rc.top)
    const row = rows.get(k) ?? { l: Infinity, r: 0 }
    row.l = Math.min(row.l, rc.left)
    row.r = Math.max(row.r, rc.right)
    rows.set(k, row)
  }
  return [...rows.entries()].sort((a, b) => a[0] - b[0]).map(([, w]) => w.r - w.l)
}

/**
 * EVEN LINES, LAST NEVER LONGER THAN FIRST (2026-10-15, Eric's request) —
 * `text-wrap: balance` evens lines but can still leave the last one longer.
 * This narrows the block, 4px at a time, while it keeps the same number of
 * lines, and keeps the width whose lines are closest in length with the last
 * no longer than the first. Re-run when the room changes, and when the copy
 * does (`content`) — a longer state or line can wrap a sentence that fitted,
 * and a width kept from the longer copy would hold the shorter one at two lines.
 */
function useEvenLines(ref: React.RefObject<HTMLElement | null>, content = '') {
  useLayoutEffect(() => {
    const el = ref.current
    const parent = el?.parentElement
    if (!el || !parent) return
    const fit = () => {
      el.style.maxWidth = ''
      const full = el.getBoundingClientRect().width
      const count = lineWidths(el).length
      if (count < 2) return
      let best: { w: number; spread: number } | null = null
      for (let w = Math.floor(full); w > full / 2; w -= 4) {
        el.style.maxWidth = `${w}px`
        const lines = lineWidths(el)
        if (lines.length !== count) break
        if (lines[lines.length - 1] <= lines[0] + 0.5) {
          const spread = Math.max(...lines) - Math.min(...lines)
          if (!best || spread < best.spread) best = { w, spread }
        }
      }
      el.style.maxWidth = best ? `${best.w}px` : ''
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(parent)
    return () => ro.disconnect()
  }, [ref, content])
}

type PackageId = 'premier' | 'standard'

export function ProductDetailPageV3Multi() {
  /* The accessibility pass's modal in place of V3's (2026-12-23). */
  const ChoiceDialog = useInviteV4() ? CourseChoiceDialogV4 : CourseChoiceDialog
  const navigate = useNavigate()
  const [params] = useSearchParams()
  useEndToEndDemoParams()
  const [chosen, setPicked] = useState<PackageId>('premier')
  /* The design bar's Products (2026-10-28, Eric): the multi-product page, or the single-product one — Premier alone, its card
     the only one and the comparison its own list. Single always has Premier picked, whatever was picked before the switch. */
  /* …and a STANDARD single-product page beside it (2026-11-05, Eric: "Duplicate this page and make it a Standard Product page in
     the product dropdown"): the same page with Standard alone — its card, its own "includes" list (only the rows Standard has), its
     strip without the crown or the guarantee, and no Pass Guarantee in the rail, since Standard does not carry one. The variant
     `single` is the Premier one (labelled "Premier" since the same day). */
  const productsVariant = useFeatureFlag('pdp-products').variant
  // California is the Premier page, written for California (2026-11-06, Eric: "Redo the California page based on the premier page
  // instead" — the multi page first, then Standard's).
  const soloId: PackageId | null =
    productsVariant === 'single' || productsVariant === 'california' ? 'premier' : productsVariant === 'standard' ? 'standard' : null
  const single = soloId !== null
  const california = productsVariant === 'california'
  // Multi-product 2 (2026-11-11, Eric): the multi page duplicated — identical until a change is scoped to it with `multi2`.
  const multi2 = productsVariant === 'multi-2'
  // Multi-product 2's comparison: one row open at a time — opening another closes the last (2026-11-11, Eric; any number at first).
  const [openRow, setOpenRow] = useState<string | null>(null)
  const toggleRow = (key: string) => setOpenRow((prev) => (prev === key ? null : key))
  const standardOnly = soloId === 'standard'
  /* The single page's course head — A, B or C (2026-10-29, Eric; C the default, A and B kept to draw on). */
  const singleHead: string = SINGLE_HEAD
  // D's head shows Premier on both pages — packages[0] is Standard on the multi-product page.
  const PREMIER = PACKAGES.find((p) => p.id === 'premier') ?? PACKAGES[0]
  const STANDARD = PACKAGES.find((p) => p.id === 'standard') ?? PACKAGES[0]
  const picked: PackageId = soloId ?? chosen
  const packages = soloId ? PACKAGES.filter((p) => p.id === soloId) : PACKAGES
  // The course tabs put Premier first (2026-11-06, Eric); the packages themselves keep their order.
  const courseTabPackages = [...packages].sort((a, b) => Number(b.id === 'premier') - Number(a.id === 'premier'))
  // The comparison's rows: all of them across both packages, or on a single page only the ones its package includes.
  // Standard's own list, in its own words (2026-11-12, Eric).
  // …and Premier's (same day, Eric) — not California's, which keeps the shared rows.
  const premierOnly = soloId === 'premier' && !california
  // California's rows are Standard's five too (2026-11-12, Eric).
  const comparison = standardOnly || california ? STANDARD_INCLUDES : premierOnly ? PREMIER_INCLUDES : soloId ? COMPARISON.filter((row) => row[soloId]) : COMPARISON
  /* THE TRAINING STEPS (2026-11-05, Eric: everything the live product pages say that this one did not — "but try to keep them worded
     more concisely"): what each part holds, the score to aim for, the 24-hour tip, what Part 1 unlocks, and the fourth step, Pass
     Your Exam! On the Standard page first, then on Premier and the multi-product page too (same day). */
  const howItWorks = multi2
    ? // Multi-product 2: Parts 1–3 in the staging page's words, Pass Your Exam! kept as it is (2026-11-11, Eric).
      HOW_IT_WORKS.map((step) => STAGING_PARTS[step.number] ?? step)
    : standardOnly || premierOnly
    ? // Standard: the live Standard page's How It Works, whole (2026-11-12, Eric) — Step 4 keeps its icon in the number's place.
      // Premier the same (same day, Eric: "match the standard package").
      STANDARD_STEPS
    : HOW_IT_WORKS.map((step) =>
        // Where Premier's extras come in — the end of Step 2, as on the staging Premier page (same day, Eric). Not on Standard's.
        step.number === '02' ? { ...step, body: `${step.body} Now’s the time for your recorded review class and flashcards.` } : step,
      )
  /* Change state or line: the selector slid open under the heading (2026-10-28, Eric). Nothing opens it now (2026-10-29, Eric: the link
     no longer does), so it stays shut; the panel is kept for when something does. */
  const changeOpen = false
  /* The welcome line's link opens the Invite & Purchase flow's "What are you licensing for?" modal (2026-10-29, Eric) — the same
     component; a pick rewrites the page's state and line. */
  const [optionsOpen, setOptionsOpen] = useState(false)
  /* The state and line of authority the page is written for — the selector's two choices (2026-10-28, Eric). Every "Florida" and
     "Life and Health" on the page follows them; `localize` rewrites the data's own copies (titles, the course name, the specs). */
  /* THE CALIFORNIA PAGE (2026-11-06, Eric: "add a new version of this page to the products design control labeled California") —
     the Premier page written for California: the state starts there instead of Florida, so every "Florida" the page
     localizes reads California. Switching Products to or from it re-points the state; the selector still changes it after. */
  /* V3: a course already picked — the QR code's state and line, or an invitation that named one — is the page's to start
     with (2026-11-17, Afsana); California still starts in California. */
  const [place, setPlace] = useState(productsVariant === 'california' ? 'California' : (params.get(INVITE_STATE_PARAM) || 'Florida'))
  const [lastVariant, setLastVariant] = useState(productsVariant)
  if (lastVariant !== productsVariant) {
    setLastVariant(productsVariant)
    if (productsVariant === 'california' || lastVariant === 'california') setPlace(productsVariant === 'california' ? 'California' : 'Florida')
  }
  const [line, setLine] = useState(params.get(INVITE_LOA_PARAM) || 'Life and Health')
  const localize = (text: string) => text.replaceAll('Florida', place).replaceAll('Life and Health', line)
  /* THE CARDS PIN (2026-10-27, Eric): 40 under the top of the browser, for the rest of the page. The packages ground is three
     stacked pieces — heading, cards, comparison — so the cards can be a direct child of the long column and stay stuck past
     the ground's end. The ground's fade runs over the heading and the cards, so both are measured (offsetHeight ignores the
     pin). Once pinned, a tan backdrop covers from the browser's top to under the cards, so what scrolls up
     disappears there rather than showing beneath them. */
  /* A TEXT LINK THAT WRAPS LOSES ITS CHEVRON (2026-11-06, Eric: "remove the angle right icon from links if the link has to go to two
     lines of text"). Each `.cre-e2e-textlink` is measured — its TEXT only, so hiding the chevron cannot make it fit and flip back —
     and marked `is-multiline` when that text takes more than one line; inviteFlow.css hides the chevron then. Re-measured whenever the
     page resizes, since whether a link wraps depends on its column's width. */
  const pageRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const root = pageRef.current
    if (!root) return
    const measure = () => {
      root.querySelectorAll<HTMLElement>('.cre-e2e-textlink').forEach((link) => {
        const tops = new Set<number>()
        link.childNodes.forEach((node) => {
          if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) return
          const range = document.createRange()
          range.selectNodeContents(node)
          for (const rect of range.getClientRects()) tops.add(Math.round(rect.top))
        })
        // A <br> inside the link is two lines by design.
        link.classList.toggle('is-multiline', tops.size > 1 || !!link.querySelector('br'))
      })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    return () => observer.disconnect()
  })
  const headRef = useRef<HTMLDivElement>(null)
  const cardsRef = useRef<HTMLDivElement>(null)
  const trayRef = useRef<HTMLDivElement>(null)
  const footRef = useRef<HTMLDivElement>(null)
  const [browserTop, setBrowserTop] = useState(0)
  /* The design bar's Course Cards (2026-10-28, Eric; was the on/off Compact cards): Large condense as they pin; Compact are the
     compact layout on the page too; the Top Mini Card Tray leaves the cards on the page, full size and unpinned, and slides a
     full-width tray down from the top of the browser once they have scrolled off. (A Top Compact Card Tray — the compact
     cards in it — was taken out the same day, Eric.) */
  // The card trays OFF whatever the flag holds (2026-10-30, Eric: "turn off the pinned package card trays") — a browser that had one
  // picked keeps it in storage, and the control is off the bar. CARD_TRAYS_OFF = false hands the choice back to the flag.
  const cardsFlag: string = CARDS
  const cardsMode = CARD_TRAYS_OFF ? 'none' : cardsFlag
  // The Top Mini Card Tray draws the page's cards compact too (2026-10-28, Eric), and so does No Card Trays, the default
  // (2026-10-29, Eric) — only Large Cards draws them large.
  const compact = cardsMode === 'compact' || cardsMode === 'tray-mini' || cardsMode === 'tray-mini-bottom' || cardsMode === 'none'
  const topTray = cardsMode === 'tray-mini'
  /* The Bottom Mini Card Tray (2026-10-29, Eric): the same tray, pinned to the bottom of the browser and sliding up from it. */
  const bottomTray = cardsMode === 'tray-mini-bottom'
  const miniTray = topTray || bottomTray
  /* No Card Trays (2026-10-28, Eric): nothing pins and nothing slides down — the full cards scroll away with the page. */
  const unpinned = miniTray || cardsMode === 'none'
  const [trayShown, setTrayShown] = useState(false)
  useLayoutEffect(() => {
    const head = headRef.current
    const cards = cardsRef.current
    if (!head || !cards) return
    // The demo stage's browser chrome is sticky over the page; the "top of the browser" is its bottom edge.
    const chrome = document.querySelector<HTMLElement>('.cre-browser-chrome')
    const browserTop = () => (chrome ? (parseFloat(getComputedStyle(chrome).top) || 0) + chrome.offsetHeight : 0)
    const fit = () => {
      setBrowserTop(browserTop())
    }
    /* THE CONDENSE (2026-10-27, Eric — Figma 548:3477): from the moment the cards pin, the next PIN_CONDENSE px of scroll
       shrink them into the compact layout, scroll-linked, so scrolling back up grows them again. Written straight onto CSS
       variables, not React state, so a scroll re-renders nothing: --p is the progress; --px eases out (the Purchase button
       slides across beside the price first) and --py eases in (then rises into the price's row); --price-w is each card's
       price width, which the button clears. */
    const check = () => {
      // The Top tray: the cards stay on the page, and the tray shows once the last of them is up past the browser's top.
      if (miniTray) setTrayShown(cards.getBoundingClientRect().bottom < browserTop())
      else setTrayShown(false)
      const over = unpinned ? -1 : browserTop() + CARDS_PIN_GAP - head.getBoundingClientRect().bottom
      const p = Math.min(1, Math.max(0, over / PIN_CONDENSE))
      cards.style.setProperty('--pinned', over > 0.5 ? '1' : '0')
      cards.style.setProperty('--p', String(p))
      // The cards' own progress — --p, or 1 throughout when Compact cards is on; the frame round them always follows --p.
      const c = compact ? 1 : p
      cards.style.setProperty('--cp', String(c))
      cards.style.setProperty('--px', String(1 - (1 - c) ** 2))
      cards.style.setProperty('--py', String(c ** 2))
      /* Once the comparison's piece of the ground has scrolled up past the tray's bottom edge, its tan fades out over the next
         FOOT_FADE px of scroll, so none shows through the tray's feathered edges over the white page (2026-10-28, Eric; it went
         at once at first). */
      const tray = trayRef.current
      const foot = footRef.current
      if (unpinned) foot?.style.removeProperty('--foot-fill')
      else if (tray && foot) {
        const past = tray.getBoundingClientRect().bottom - foot.getBoundingClientRect().bottom
        const gone = Math.min(1, Math.max(0, past / FOOT_FADE))
        const left = 1 - gone
        // The tray's side feathering waits for the same moment and comes in over the same scroll (2026-10-28, Eric): against
        // the tan ground beside it a soft side edge only read as a seam.
        cards.style.setProperty('--tray-side-feather', `${(gone * TRAY_FEATHER).toFixed(1)}px`)
        if (left < 1) foot.style.setProperty('--foot-fill', `color-mix(in srgb, var(--color-secondary-100) ${Math.round(left * 100)}%, transparent)`)
        else foot.style.removeProperty('--foot-fill')
      }
      cards.querySelectorAll<HTMLElement>('[data-price-row]').forEach((row) => {
        row.parentElement?.style.setProperty('--price-w', `${row.offsetWidth}px`)
      })
    }
    fit()
    check()
    const ro = new ResizeObserver(() => {
      fit()
      check()
    })
    ro.observe(head)
    ro.observe(cards)
    window.addEventListener('scroll', check, { capture: true, passive: true })
    return () => {
      ro.disconnect()
      window.removeEventListener('scroll', check, { capture: true })
    }
  }, [compact, miniTray, unpinned])
  const welcomeRef = useRef<HTMLParagraphElement>(null)
  useEvenLines(welcomeRef, `${place} ${line}`)
  useEffect(() => {
    const root = document.documentElement
    const before = { palette: root.dataset.atlasPalette, brand: root.dataset.atlasBrand }
    root.dataset.atlasPalette = 'xcel'
    root.dataset.atlasBrand = 'global'
    // The tab's name. A tick later: AccountContext names the tab on mount too,
    // and a parent's effect runs after its child's.
    const titleBefore = document.title
    const titleTimer = window.setTimeout(() => {
      document.title = 'Two-Package Product Detail'
    }, 0)
    return () => {
      window.clearTimeout(titleTimer)
      document.title = titleBefore
      if (before.palette == null) delete root.dataset.atlasPalette
      else root.dataset.atlasPalette = before.palette
      if (before.brand == null) delete root.dataset.atlasBrand
      else root.dataset.atlasBrand = before.brand
    }
  }, [])

  /* Purchase: picks the package, then on to V3's checkout — the flow's own
     email check and endings from there. The package, state and line ride in
     the names the checkout reads, so it sells what was picked here. */
  const purchase = (id: PackageId) => {
    setPicked(id)
    const next = new URLSearchParams(params)
    next.set(CART_PACKAGE_PARAM, id)
    next.set(INVITE_STATE_PARAM, place)
    next.set(INVITE_LOA_PARAM, line)
    navigate(`/end-to-end-demo/checkout?${next.toString()}`)
  }
  /* One package card. */
  /* `left`: copy B's package, set flush left under the title (2026-10-29, Eric). `lift`: copy C's — its price row raised by
     `price` px (position only, so the Purchase stays put) and centred over the Purchase, and no package name (2026-10-29, Eric;
     the name went up 16 first, then went). */
  const renderCard = (p: (typeof PACKAGES)[number], left = false, lift?: { price: number; center?: boolean }, carded: false | 'card' | 'plain' = false) => {
    // Unboxed — the single page's look — on the single page, and wherever a head copy shows it (D on the multi page too).
    // `carded` keeps the multi page's card wherever it is drawn — Single head E's (2026-10-30, Eric). 'plain' keeps its insides
    // only: no tab, hover, edge or padding (2026-10-30, Eric).
    const bare = !carded && (single || !!lift)
    const plain = carded === 'plain'
    /* No card is picked by clicking any more (2026-10-29, Eric): the selected look is a hover, so `on` is false and the resting look
       is every card's; the Purchase buttons keep hovers of their own. */
    const on = false
    // Copy C's (`lift`) both 2 larger (2026-10-29, Eric), its strike sized to the struck price rather than fixed.
    const prices = (
      // Multi-product 2: the cards are one depth, and the shallower one's spare space goes between its copy and its price (2026-11-11, Eric).
      <span data-price-row style={multi2 && !lift && !bare && !plain ? { ...OPTION_PRICE_ROW, marginTop: 'auto' } : OPTION_PRICE_ROW}>
        <span style={lift ? { ...OPTION_PRICE, fontSize: `calc(${OPTION_PRICE.fontSize} + 2px)` } : OPTION_PRICE}>{p.price}</span>
        <span style={lift ? { ...OPTION_WAS, fontSize: `calc(${OPTION_WAS.fontSize} + 2px)` } : OPTION_WAS}>
          <s style={{ textDecoration: 'none' }}>{p.was}</s>
          <img src="/brand/e2e-price-strike.svg" alt="" aria-hidden style={lift ? { ...OPTION_STRIKE, width: 'calc(100% + 4px)' } : OPTION_STRIKE} />
        </span>
      </span>
    )
    /* Each card's own Purchase, under its price (2026-10-27, Eric; was the rail's price card). Premier's is always the brick one and
       Standard's always outlined, whichever card is selected — Premier stays the strongest call. Buying either package picks it
       first. */
    const buy = (style: CSSProperties) => (
      <button
        type="button"
        // The solid Purchase is Premier's beside Standard — and the only package's on a single page, Standard's included (2026-11-05).
        className={`cre-e2e-add-to-cart ${p.id === 'premier' || single ? 'cre-e2e-cta' : `cre-e2e-outline${on ? '' : ' cre-e2e-outline--quiet'}`}`}
        style={{
          ...style,
          ...(p.id === 'premier' || single ? SOLID_BUY_WEIGHT : null),
          // On a single page the label 1 lower (2026-11-06, Eric) — 2 more padding on top in a fixed-height box moves it down 1.
          ...(single ? { paddingTop: 'calc(4px + -2px * var(--cp, 0))' } : null),
        }}
        onClick={(e) => {
          e.stopPropagation()
          purchase(p.id)
        }}
      >
        Purchase {p.short}
      </button>
    )
    // Not clickable now — a hover lifts it (cre-e2e-package-card, inviteFlow.css: the selected ring and shadow); Premier was lifted at rest; Standard had no hover at all (2026-10-29, Eric) — both hover now (2026-10-30).
    return (
      // Single, out of its card: no fill, ring or shadow — the contents on the ground, left (2026-10-29, Eric).
      <div className={bare || plain ? undefined : p.id === 'premier' ? 'cre-e2e-package-card cre-e2e-package-card--on' : 'cre-e2e-package-card'} style={bare || plain ? UNCARDED : multi2 ? { ...OPTION_CARD, flexGrow: 1 } : OPTION_CARD}>
        {/* Standard takes the hover ring too (2026-10-30, Eric). */}
        {/* THE TAB (2026-10-28, Eric; was the eyebrow over the title and PASS GUARANTEE top right): the mini tray's, top left —
            the package's name on tan, behind Premier's brick PASS GUARANTEE. */}
        {/* Gone from the multi-product page's cards (2026-10-29, Eric) — their titles name the package now. The single page wears
            the multi Premier card now too (SINGLE_ACROSS, below), so this and the across body are off; kept for a way back. */}
        {single && SINGLE_ACROSS ? (
          <span style={{ ...MINI_TAB, alignSelf: 'flex-start' }}>
            {p.badge ? <span style={MINI_BADGE}>{p.badge}</span> : null}
            <span style={{ ...MINI_TAB_LABEL, ...(p.badge ? { paddingLeft: 0 } : null) }}>{p.short} package</span>
          </span>
        ) : p.badge && !bare && !plain ? (
          /* Premier's brick PASS GUARANTEE back in its corner (2026-10-29, Eric) — on its own, laid over the card so the two titles
             stay level; the package name stays in the title. */
          <span style={CORNER_BADGE}>{p.badge}</span>
        ) : null}
        {single && SINGLE_ACROSS ? (
          /* THE SINGLE-PRODUCT CARD (2026-10-28, Eric): laid out across, like the mini tray's — the title on the left, the price
             over its Purchase on the right — in the page card's own sizes and spacing, the card the column's width. */
          <span style={SINGLE_BODY}>
            <span style={SINGLE_TITLE}>{`${place} ${localize(p.title)}`}</span>
            <span style={SINGLE_BUY_COLUMN}>
              {prices}
              {buy(SINGLE_BUY)}
            </span>
          </span>
        ) : (
          <span style={bare ? (left ? { ...UNCARDED_BODY, paddingTop: 0, alignItems: 'flex-start', textAlign: 'left' } : UNCARDED_BODY) : { ...OPTION_BODY, paddingTop: 40, paddingBottom: pinLerp(28, 24), alignItems: 'center', textAlign: 'center', ...(multi2 ? { flexGrow: 1 } : null), ...(plain ? { padding: 0, alignItems: 'flex-start', textAlign: 'left' } : null) }}>
            {/* Centred (2026-10-29, Eric). */}
            {/* 40 from the card's top (2026-10-29, Eric: 24 with no tab above it, then 8 more, and 8 more; 20 under the tab). */}
            {/* A card's own title where it has one — Standard's is "Standard Course" (2026-10-29, Eric). */}
            {/* 8 closer to the price (2026-10-29, Eric; all caps, then back). */}
            {/* Single, 4 closer still (2026-10-29, Eric). */}
            {lift ? null : (
              <span style={{ ...OPTION_TITLE, marginBottom: bare ? -12 : -8, ...(p.id === 'premier' ? TITLE_WITH_CROWN : null) }}>
                {/* Premier's crown, 6 left of its name, the line's own height (2026-10-30, Eric). */}
                {p.id === 'premier' ? <CrownSolid aria-hidden style={TITLE_CROWN} /> : null}
                {p.cardTitle ?? `${place} ${localize(p.title)}`}
              </span>
            )}
            {/* Premier's "with Pass Guarantee" as a text link under its name, no chevron (2026-10-30, Eric). Not wired. */}
            {!lift && !bare && p.id === 'premier' ? (
              <button type="button" className="cre-e2e-textlink cre-e2e-textlink--brick" style={{ ...LINK, fontFamily: 'var(--font-e2e-avenir)', marginBottom: plain ? 0 : -8 }}>
                {/* Plain (Single head E), 8 more under it (2026-10-30, Eric). */}
                with Prepared to Pass Promise
              </button>
            ) : null}
            {/* Multi-product 2: what Premier adds, under its promise link (2026-11-11, Eric) — Standard's description's style. */}
            {multi2 && p.id === 'premier' && !lift && !bare && !plain ? <p style={STANDARD_BLURB}>{PREMIER_BLURB_COPY}</p> : null}
            {!lift && !bare && p.id === 'premier' ? null : multi2 && p.id === 'standard' && !lift && !bare && !plain ? (
              /* Multi-product 2: what Standard is, between its name and its price (2026-11-11, Eric; under its Purchase first). */
              <p style={STANDARD_BLURB}>{STANDARD_BLURB_COPY}</p>
            ) : !lift && !bare ? (
              /* Standard keeps the link's line, empty, so the two cards' prices and Purchases stay level (2026-10-30, Eric). */
              <span aria-hidden style={{ ...LINK, fontFamily: 'var(--font-e2e-avenir)', marginBottom: -8, visibility: 'hidden' }}>
                with Prepared to Pass Promise
              </span>
            ) : null}
            {lift ? <span style={{ position: 'relative', top: -lift.price, alignSelf: lift.center ? 'center' : 'flex-start' }}>{prices}</span> : prices}
            {/* The price stacked over its Purchase, the button across the card in the flow (2026-10-29, Eric; it slid beside the
                price as the cards condensed). */}
            {/* Single, 4 less under the price, and only as wide as its label and 24 padding (2026-10-29, Eric). */}
            {/* Plain (Single head E), fit to its label with 32 either side, left like the rest (2026-10-30, Eric). */}
            {buy(bare ? { ...STACKED_BUY, marginTop: -4, alignSelf: left ? 'flex-start' : 'center' } : plain ? { ...STACKED_BUY, alignSelf: 'flex-start', paddingRight: 32, paddingLeft: 32 } : STACKED_BUY)}
          </span>
        )}
        {/* The card's 1 edge drawn again over everything, so its top runs across the tab (2026-10-28, Eric). Not on the
            multi-product Premier card, whose stroke is the CSS's alone, at half strength (2026-10-29, Eric) — two would stack. */}
        {bare ? null : p.id !== 'premier' ? <span aria-hidden style={MINI_EDGE} /> : null}
      </div>
    )
  }

  /* Copies B and C's PREMIER PACKAGE | Includes our Pass Guarantee strip (Figma 573:3972; 2026-10-29, Eric). */
  const packageStripRow = standardOnly ? (
    // Standard's strip: its name alone — no crown, and no guarantee to include (2026-11-05, Eric).
    <div style={PACKAGE_STRIP_ROW_C}>
      <span style={{ ...PACKAGE_STRIP_LABEL_C, color: 'var(--color-text-primary)' }}>Standard package</span>
    </div>
  ) : (
    <div style={PACKAGE_STRIP_ROW_C}>
      {/* A crown at its left, the shield's gap and size (2026-10-29, Eric). */}
      <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'var(--color-text-primary)' }}>
        <CrownSolid size={14} aria-hidden />
        <span style={PACKAGE_STRIP_LABEL_C}>Premier package</span>
      </span>
      <span aria-hidden style={PACKAGE_STRIP_RULE_C} />
      <span style={PACKAGE_STRIP_GUARANTEE_C}>
        <ShieldCheckSolid size={14} aria-hidden />
        <span style={{ paddingTop: 1 }}>Includes our Prepared to Pass Promise</span>
      </span>
    </div>
  )

  const miniCards = packages.map((p) => (
    <MiniCard key={p.id} p={p} on={p.id === picked} title={`${place} ${localize(p.title)}`} onPick={() => setPicked(p.id)} onBuy={() => purchase(p.id)} />
  ))

  return (
    <div ref={pageRef} style={PAGE} data-pdp-page={multi2 ? 'multi-2' : undefined}>
      <StandaloneBrowserChrome />
      {/* THE TOP MINI CARD TRAY (2026-10-28, Eric): full width, sliding down from the top of the browser once the cards on the page have
          scrolled off it, and back up when they return. A zero-height sticky row holds a clip the tray slides out of, so it is
          hidden above the browser's top rather than drawn over the chrome. */}
      {topTray ? (
        <div style={{ ...TOP_TRAY_PIN, top: browserTop }}>
          <div style={TOP_TRAY_CLIP}>
            <div
              role="radiogroup"
              aria-label="Choose your package"
              aria-hidden={!trayShown}
              inert={!trayShown}
              style={{ ...TOP_TRAY, transform: trayShown ? 'none' : 'translateY(-100%)' }}
            >
              {miniCards}
            </div>
          </div>
        </div>
      ) : null}
      {/* ⚠ V3'S OWN CARD, NOT ERIC'S "What are you licensing for?" — 2026-11-18,
          Afsana: Change state/line of authority opens the QR flows' "Select
          your state and line of authority" (`CourseChoiceDialog`), on the
          current choice. */}
      {optionsOpen ? (
        <ChoiceDialog
          initial={{ state: place, lineOfAuthority: line }}
          onChoose={(state, lineOfAuthority) => {
            setPlace(state)
            setLine(lineOfAuthority)
            setOptionsOpen(false)
          }}
          onCancel={() => setOptionsOpen(false)}
        />
      ) : null}
      <PartnerHeader />
      <section aria-label="Personal welcome" style={WELCOME}>
        <div style={WELCOME_CONTENT}>
          <span aria-hidden style={WELCOME_RULE} />
          {/* 8 nearer its copy than the original PDP's 4 gap (2026-10-27, Eric): the gap's 4, less 8. */}
          <h1 style={{ ...WELCOME_TITLE, marginBottom: -8 }}>You’ve been invited</h1>
          {/* The sentence, and on its baseline in a rail-wide box at the band's right edge — so it starts at the rail's left edge
              (2026-10-29, Eric; it was right-aligned to the rail's right edge) — the link, in place of "Choose your
              package below and start learning today!" (2026-10-29, Eric). The page's standard link type with an angle-right; it no
              longer opens the on-page selector. Avenir set here — out of a paragraph, it had inherited the page's default face. */}
          <div style={{ alignSelf: 'stretch', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 24 }}>
            <p ref={welcomeRef} style={WELCOME_BODY}>
              <strong style={{ fontWeight: 800 }}>{E2E_PARTNER_NAME}</strong> has invited
              you to enroll in{' '}
              <strong style={{ fontWeight: 800 }}>
                {place} {line} Pre-licensing
              </strong>
              .
            </p>
            <button
              type="button"
              className="cre-e2e-textlink cre-e2e-textlink--brick"
              aria-haspopup="dialog"
              onClick={() => setOptionsOpen(true)}
              style={{ ...PLAIN_LINK, flex: 'none', width: RAIL_W - 32, textAlign: 'left', // the rail's text starts 32 in
  fontFamily: 'var(--font-e2e-avenir)' }}
            >
              Change state/line of authority
              <AngleRightSolid size={15} aria-hidden style={LINK_CHEVRON} />
            </button>
          </div>
        </div>
      </section>
      {/* THE COURSE HEADER — Figma 544:2970 (2026-10-27), in place of the dark band: the title in brick, a line on the packages,
          then a rule. */}
      {/* The rail's frame starts above the course header now, so the rail can start level with its title (2026-10-27, Eric). */}
      <div style={{ position: 'relative' }}>
      <section aria-label="Course" style={COURSE_HEAD}>
        {/* As wide as the details' left column below — the rail and its gutter kept clear (2026-10-27, Eric). */}
        {/* 32 in either side, so the title and intro line up with "Select package:" in the ground below (2026-10-29, Eric). */}
        {/* Single, no padding either side (2026-10-29, Eric: the left, then the right). Multi, none on the left either — the title,
            "Select package:" and the cards all on the comparison frame's left edge (2026-10-30, Eric). */}
        <div style={{ width: `calc(100% - ${RAIL_W}px - ${RAIL_GUTTER}px)`, boxSizing: 'border-box', paddingRight: single ? 0 : 32, paddingLeft: single || CARDS_ON_WHITE ? 0 : 32, display: 'flex', flexDirection: 'column', gap: 24 }}>
        {/* Single, the package beside the title and intro, on the right — out of the tan ground (2026-10-29, Eric); the title and
            intro narrow to make room. */}
        {/* COPY D (2026-10-29, Eric): C's layout worked further — Single head's D (it sat under C at first). Its own HEAD_WITH_PACKAGE_D / HEAD_PACKAGE_D /
            HEAD_RULE_D to change and compare. */}
        {/* On the multi-product page too, above its own head, for comparison (2026-10-29, Eric) — hidden there (2026-10-30, Eric);
            D_ON_MULTI brings it back. */}
        {(!single && D_ON_MULTI) || (single && singleHead === 'd') ? (
          <div style={single ? HEAD_WITH_PACKAGE_D : { ...HEAD_WITH_PACKAGE_D, marginRight: -32, marginBottom: 48, marginLeft: -32 }}>
            {/* On the multi page, out past the column's 32 side padding to its edges, as on the single page (2026-10-29, Eric). */}
            {/* No "Includes our Pass Guarantee" strip over the title now — the tab over PREMIER PACKAGE says it (2026-10-29, Eric). */}
            {/* The title up at the rule's top, its intro 24 under it at its width (2026-10-29, Eric); the package keeps its place. */}
            <div style={HEAD_TEXT_D}>
              <h2 style={{ ...COURSE_HEAD_TITLE, color: 'var(--color-text-primary)' }}>
                {/* A break after the line of authority (2026-10-29, Eric). */}
                {place} {line}
                <br />
                <span style={{ whiteSpace: 'nowrap' }}>Pre-licensing</span> Package
              </h2>
              {/* At the rail's Pass Guarantee body size, 15 / 21 (2026-10-30, Eric; was 18 / 27). */}
              <p style={{ ...SIDE_BODY, marginBottom: -8 }}>
                Updated every year, our packages make complex insurance concepts simple.{' '}
                <strong style={{ fontWeight: 800 }}>Learn faster</strong> with interactive lessons and quizzes, be exam-ready in as little as 2 weeks,{' '}
              {/* "As little as 2 weeks" on every page but Standard's own description, which says it already (2026-11-05, Eric). */}
              and{' '}
                <strong style={{ fontWeight: 800 }}>pass the {place} exam the first time.</strong>
              </p>
            </div>
            {/* A 1 rule between the title and the packages, the head's full height (2026-10-29, Eric). */}
            {/* Single, the rule down to the intro's last baseline; 32 to the package (2026-10-30, Eric; 8 more, then 8 less). */}
            <span aria-hidden style={single ? { ...HEAD_RULE_D, marginBottom: 0, marginRight: 8 } : HEAD_RULE_D} />
            {/* The packages, one column down the rule's height (2026-10-29, Eric): Standard first on the multi page, a rule, then
                Premier with PASS GUARANTEE hanging from that rule. */}
            {/* Single, 32 in on the right (2026-10-30, Eric; 16, then 16 more). */}
            <div style={{ ...HEAD_PACKAGE_D, ...(single ? { paddingRight: 32 } : null), '--cp': compact ? 1 : 0, '--px': compact ? 1 : 0, '--py': compact ? 1 : 0 } as CSSProperties}>
              {single ? null : (
                <div style={STANDARD_TILE_D}>
                  <span style={{ ...PACKAGE_LABEL_D, position: 'static' }}>
                    <span style={PACKAGE_STRIP_LABEL_C}>Standard package</span>
                  </span>
                  {renderCard(STANDARD, true, { price: 8, center: true })}
                </div>
              )}
              <div style={single ? PREMIER_TILE_D : { ...PREMIER_TILE_D, ...PACKAGE_DIVIDE_D }}>
                {/* PASS GUARANTEE under the rule between the packages, 16 below it (2026-10-29, Eric; hung from it, then 16 down). */}
                <span style={{ ...TOP_BADGE, alignSelf: 'center', marginTop: 16 }}>Prepared to Pass Promise</span>
                {/* 24 under the tab (2026-10-29, Eric; 16, then 8 more). */}
                <span style={{ ...PACKAGE_LABEL_D, position: 'static', marginTop: 24 }}>
                  <CrownSolid size={14} aria-hidden />
                  <span style={PACKAGE_STRIP_LABEL_C}>Premier package</span>
                </span>
                {renderCard(PREMIER, true, { price: 8, center: true })}
              </div>
            </div>
          </div>
        ) : null}
        {!single || singleHead === 'a' ? (
        <div style={single ? HEAD_WITH_PACKAGE : { display: 'contents' }}>
        {/* 2 between the title and its intro (the design's 10, 8 less — 2026-10-27, Eric). */}
        {/* Single, its pieces are the head grid's own: the title beside the package, the intro across under both. */}
        <div style={single ? { display: 'contents' } : { display: 'flex', flexDirection: 'column', gap: COURSE_TITLE_GAP }}>
          {/* Single, centred on the package box beside it (2026-10-29, Eric) — by eye, not by box: the line box has 3 above the
              capitals and 17 below the last baseline, so it drops 7 to centre the cap-top-to-baseline block. */}
          {/* Multi, in the page's dark text rather than brick (2026-10-30, Eric). */}
          <h2 style={single ? { ...COURSE_HEAD_TITLE, alignSelf: 'center', position: 'relative', top: 7 } : { ...COURSE_HEAD_TITLE, color: 'var(--color-text-primary)' }}>
            {multi2 ? (
              // Multi-product 2: the staging page's headline (2026-11-12, Eric; "…Pre-licensing Packages" before it).
              <>Choose Your Life &amp; Health <span style={{ whiteSpace: 'nowrap' }}>Pre-Licensing</span> Package</>
            ) : (
              <>{place} {line} <span style={{ whiteSpace: 'nowrap' }}>Pre-licensing</span> Package</>
            )}
          </h2>
          {/* The concise intro (2026-10-29, Eric), in place of "Our pre-licensing packages are updated annually and designed with a
              simplified approach…". */}
          {multi2 ? (
            // Multi-product 2's intro (2026-11-11, Eric).
            <p style={BODY}>With simple and proven pre-licensing packages, you can easily pick your training and start your course in a few minutes.</p>
          ) : (
          <p style={single ? { ...BODY, gridColumn: '1 / -1' } : BODY}>
            Updated every year, our packages make complex insurance concepts simple.{' '}
            <strong style={{ fontWeight: 800 }}>Learn faster</strong> with interactive lessons and quizzes, be exam-ready in as little as 2 weeks,{' '}
              {/* "As little as 2 weeks" on every page but Standard's own description, which says it already (2026-11-05, Eric). */}
              and{' '}
            <strong style={{ fontWeight: 800 }}>pass the {place} exam the first time.</strong>
          </p>
          )}
        </div>
        {single ? (
          <div style={{ ...HEAD_PACKAGE, '--cp': compact ? 1 : 0, '--px': compact ? 1 : 0, '--py': compact ? 1 : 0 } as CSSProperties}>
            {/* The multi page's card sizes (2026-10-29, Eric): its --cp, so the title, price and button condense the same way. */}
            <span style={{ ...TOP_BADGE, alignSelf: 'center' }}>Prepared to Pass Promise</span>
            {renderCard(packages[0])}
          </div>
        ) : null}
        </div>
        ) : null}
        {/* COPY B (2026-10-29, Eric): the single head again, right under the first, to work changes out on and compare. Its own
            HEAD_WITH_PACKAGE_B / HEAD_PACKAGE_B, so changing it leaves the first as it is. Remove once one is chosen. */}
        {/* B (2026-10-29, Eric): one column — PASS GUARANTEE as a pill over the title, the title the column's full width, then
            the package, price and Purchase under it with no box, then the intro. */}
        {single && singleHead === 'b' ? (
          <div style={HEAD_WITH_PACKAGE_B}>
            {/* C's strip in place of the pill, and C's price block — no package name, the price over the Purchase — straight under
                the title (2026-10-29, Eric). */}
            <div style={PACKAGE_STRIP_C}>{packageStripRow}</div>
            <h2 style={{ ...COURSE_HEAD_TITLE, color: 'var(--color-text-primary)' }}>
              {/* A break after the line of authority (2026-10-29, Eric). In the page's dark text, not brick (2026-10-30, Eric). */}
              {place} {line}
              <br />
              {/* California: "…Pre-licensing With Ethics Premier" (2026-11-10, Eric; "…Package Premier" from 2026-11-06). */}
              {/* Standard: no "Package" after it (2026-11-12, Eric). */}
              <span style={{ whiteSpace: 'nowrap' }}>Pre-licensing</span>
              {/* Premier: "…Pre-licensing Premier" (2026-11-12, Eric; "…Package" before). */}
              {california ? ' With Ethics Premier' : standardOnly ? null : ' Premier'}
            </h2>
            <div style={{ ...HEAD_PACKAGE_B, '--cp': compact ? 1 : 0, '--px': compact ? 1 : 0, '--py': compact ? 1 : 0 } as CSSProperties}>
              {/* The price left, over the Purchase's left edge (2026-10-29, Eric). */}
              {renderCard(packages[0], true, { price: 0 })}
            </div>
            {/* 8 further from the Purchase and 8 nearer the table below (2026-10-29, Eric). */}
            {standardOnly ? (
              /* Standard's own description, shorter than the live page's (2026-11-05, Eric). */
              <p style={{ ...BODY, marginTop: 8, marginBottom: 0 /* 8 more under it on every page (2026-11-06, Eric; was -8) */ }}>
                {/* The live page's words, whole (2026-11-12, Eric; the shorter "A solid foundation without the extras…" before). */}
                Our standard Life &amp; Health Pre-licensing course provides a solid foundation to help you prepare to pass your Life &amp;
                Health licensing exam without all of the extras. This package includes XCEL’s proven 3-part training program with an
                AI-powered study partner that helps you learn, practice, and prepare for your exam with confidence in as little as 2 weeks.
                This package is ideal for those who are self-motivated and will prioritize learning on their own.
              </p>
            ) : california ? (
              /* California's description, word for word and unbolded but its last clause (2026-11-06, Eric: "change this text to this … Do not bold any
                 of it") — the live California Premier copy, "Pass Guarantee" and all. */
              <p style={{ ...BODY, marginTop: 8, marginBottom: 0 }}>
                Our Premier package adds flashcards, a recorded review class, and our Pass Guarantee to the standard package and is ideal
                for those looking to maximize their studying with various learning formats. This package{' '}
                {/* Bold from "includes" to the end (2026-11-17, Eric) — the rest of the description stays unbolded. */}
                <strong style={{ fontWeight: 800 }}>includes the mandatory stand-alone 12-hour California Code and Ethics Course.</strong>
              </p>
            ) : soloId === 'premier' ? (
              /* Premier's own description, as Standard's is (same day, Eric) — the live Premier description, shortened. */
              <p style={{ ...BODY, marginTop: 8, marginBottom: 0 /* 8 more under it on every page (2026-11-06, Eric; was -8) */ }}>
                {/* Eric's copy, unbolded (2026-11-12; "Everything in Standard, plus…" before). */}
                Our Premier package adds flashcards, a recorded review class, and our Pass Guarantee to the standard package and is ideal
                for those looking to maximize their studying with various learning formats.
              </p>
            ) : (
            <p style={{ ...BODY, marginTop: 8, marginBottom: 0 /* 8 more under it on every page (2026-11-06, Eric; was -8) */ }}>
              Updated every year, our packages make complex insurance concepts simple.{' '}
              <strong style={{ fontWeight: 800 }}>Learn faster</strong> with interactive lessons and quizzes, be exam-ready in as little as 2 weeks,{' '}
              {/* "As little as 2 weeks" on every page but Standard's own description, which says it already (2026-11-05, Eric). */}
              and{' '}
              <strong style={{ fontWeight: 800 }}>pass the {place} exam the first time.</strong>
            </p>
            )}
          </div>
        ) : null}
        {/* COPY E (2026-10-30, Eric): B duplicated, the multi page's Premier card for its pricing. */}
        {single && singleHead === 'e' ? (
          <div style={HEAD_WITH_PACKAGE_B}>
            {/* C's strip in place of the pill, and C's price block — no package name, the price over the Purchase — straight under
                the title (2026-10-29, Eric). */}
            {/* No strip over the title in E (2026-10-30, Eric) — the card carries the package and its guarantee. */}
            <h2 style={COURSE_HEAD_TITLE}>
              {/* A break after the line of authority (2026-10-29, Eric). */}
              {place} {line}
              <br />
              <span style={{ whiteSpace: 'nowrap' }}>Pre-licensing</span> Package
            </h2>
            {/* The multi page's Premier card in place of B's price and Purchase, at its size there (2026-10-30, Eric) — its insides only:
                no BEST VALUE, hover, edge or padding (2026-10-30, Eric). */}
            <div style={{ ...HEAD_PACKAGE_B, ...HEAD_CARD_E, '--cp': 1, '--px': 1, '--py': 1 } as CSSProperties}>
              {renderCard(PREMIER, false, undefined, 'plain')}
            </div>
            {/* 8 further from the Purchase and 8 nearer the table below (2026-10-29, Eric). */}
            {standardOnly ? (
              /* Standard's own description, shorter than the live page's (2026-11-05, Eric). */
              <p style={{ ...BODY, marginTop: 8, marginBottom: 0 /* 8 more under it on every page (2026-11-06, Eric; was -8) */ }}>
                {/* The live page's words, whole (2026-11-12, Eric; the shorter "A solid foundation without the extras…" before). */}
                Our standard Life &amp; Health Pre-licensing course provides a solid foundation to help you prepare to pass your Life &amp;
                Health licensing exam without all of the extras. This package includes XCEL’s proven 3-part training program with an
                AI-powered study partner that helps you learn, practice, and prepare for your exam with confidence in as little as 2 weeks.
                This package is ideal for those who are self-motivated and will prioritize learning on their own.
              </p>
            ) : california ? (
              /* California's description, word for word and unbolded but its last clause (2026-11-06, Eric: "change this text to this … Do not bold any
                 of it") — the live California Premier copy, "Pass Guarantee" and all. */
              <p style={{ ...BODY, marginTop: 8, marginBottom: 0 }}>
                Our Premier package adds flashcards, a recorded review class, and our Pass Guarantee to the standard package and is ideal
                for those looking to maximize their studying with various learning formats. This package{' '}
                {/* Bold from "includes" to the end (2026-11-17, Eric) — the rest of the description stays unbolded. */}
                <strong style={{ fontWeight: 800 }}>includes the mandatory stand-alone 12-hour California Code and Ethics Course.</strong>
              </p>
            ) : soloId === 'premier' ? (
              /* Premier's own description, as Standard's is (same day, Eric) — the live Premier description, shortened. */
              <p style={{ ...BODY, marginTop: 8, marginBottom: 0 /* 8 more under it on every page (2026-11-06, Eric; was -8) */ }}>
                {/* Eric's copy, unbolded (2026-11-12; "Everything in Standard, plus…" before). */}
                Our Premier package adds flashcards, a recorded review class, and our Pass Guarantee to the standard package and is ideal
                for those looking to maximize their studying with various learning formats.
              </p>
            ) : (
            <p style={{ ...BODY, marginTop: 8, marginBottom: 0 /* 8 more under it on every page (2026-11-06, Eric; was -8) */ }}>
              Updated every year, our packages make complex insurance concepts simple.{' '}
              <strong style={{ fontWeight: 800 }}>Learn faster</strong> with interactive lessons and quizzes, be exam-ready in as little as 2 weeks,{' '}
              {/* "As little as 2 weeks" on every page but Standard's own description, which says it already (2026-11-05, Eric). */}
              and{' '}
              <strong style={{ fontWeight: 800 }}>pass the {place} exam the first time.</strong>
            </p>
            )}
          </div>
        ) : null}
        {/* COPY C (2026-10-29, Eric): B again, under it, for more comparison — its own HEAD_WITH_PACKAGE_C / HEAD_PACKAGE_C. */}
        {single && singleHead === 'c' ? (
          <div style={HEAD_WITH_PACKAGE_C}>
            {/* Figma 573:3972 (2026-10-29, Eric), in place of the PASS GUARANTEE pill: PREMIER PACKAGE, a rule, then a shield and
                "Includes our Pass Guarantee" in brick, between hairlines above and below. */}
            <div style={{ ...PACKAGE_STRIP_C, gridColumn: 1, gridRow: 1, justifySelf: 'start' }}>{packageStripRow}</div>
            <h2 style={{ ...COURSE_HEAD_TITLE, color: 'var(--color-text-primary)', alignSelf: 'end', gridColumn: 1, gridRow: 2 }}>
              {/* A break after the line of authority (2026-10-29, Eric). */}
              {place} {line}
              <br />
              <span style={{ whiteSpace: 'nowrap' }}>Pre-licensing</span> Package
            </h2>
            {/* A 1 rule between the title and the package, from the pill's top to the Purchase's bottom edge (2026-10-29, Eric). */}
            <span aria-hidden style={HEAD_RULE_C} />
            <div style={{ ...HEAD_PACKAGE_C, gridColumn: 3, gridRow: 2, '--cp': compact ? 1 : 0, '--px': compact ? 1 : 0, '--py': compact ? 1 : 0 } as CSSProperties}>
              {/* No package name; the price row 8 up, centred over the Purchase (2026-10-29, Eric). */}
              {renderCard(packages[0], true, { price: 8, center: true })}
            </div>
            <p style={{ ...BODY, gridColumn: '1 / -1', gridRow: 3, marginTop: 8, marginBottom: -8 }}>
              Updated every year, our packages make complex insurance concepts simple.{' '}
              <strong style={{ fontWeight: 800 }}>Learn faster</strong> with interactive lessons and quizzes, be exam-ready in as little as 2 weeks,{' '}
              {/* "As little as 2 weeks" on every page but Standard's own description, which says it already (2026-11-05, Eric). */}
              and{' '}
              <strong style={{ fontWeight: 800 }}>pass the {place} exam the first time.</strong>
            </p>
          </div>
        ) : null}
        </div>
      </section>
        <aside aria-label="Purchase" style={RAIL}>
          <div style={RAIL_STICKY}>
            <div style={SIDE_BOXES}>
              <div style={SIDE_BOX_PAIR}>
                {/* Course Specs moved to the course information box under the training program (2026-10-29, Eric). */}
                {/* OUR PASS GUARANTEE — Figma 572:3910 (2026-10-29, Eric): the rail's first module at first, its last (2026-10-30, Eric), and FIRST again (2026-11-05, Eric: "move the Pass Guarantee to the top of the right rail"), in the rail's own type (the title in
                    the rail's serif 20 / 24, the copy 15 / 21, the link the page's). Unframed now, like the modules under it, with a
                    rule between (2026-10-29, Eric; it had the design's 1 edge, 8 corners, 32 in). */}
                {standardOnly ? null : (
                <>
                <section style={{ ...SIDE_SECTION, alignItems: 'flex-start' }}>
                  {/* "Prepared to Pass Promise", the name the staging Premier page uses — everywhere this page said "Pass Guarantee" (2026-11-05,
                      Eric: "rename it"). */}
                  <h2 style={SIDE_TITLE}>Prepared to Pass Promise</h2>
                  <p style={SIDE_BODY}>
                    We’ll prepare you to pass your state licensing exam on the first try.
                  </p>
                  {/* Avenir set here, as on the welcome link — outside a paragraph it had inherited the page's default face. */}
                  <button type="button" className="cre-e2e-textlink cre-e2e-textlink--brick" style={{ ...LINK, display: 'block', fontFamily: 'var(--font-e2e-avenir)' }}>
                    Prepared to Pass Promise Policy
                    <AngleRightSolid size={15} aria-hidden style={LINK_CHEVRON} />
                  </button>
                </section>
                <hr aria-hidden style={SIDE_RULE} />
                </>
                )}
                {/* What You'll Learn, in the rail too — the body's list in the rail's type (2026-10-28, Eric). */}
                <section style={SIDE_SECTION}>
                  <h2 style={SIDE_TITLE}>What You'll Learn</h2>
                  <ul style={SIDE_LEARN_LIST}>
                    {WHAT_YOULL_LEARN.map((topic) => (
                      <li key={topic} style={{ position: 'relative' }}>
                        {/* A stroke for the disc (2026-10-30, Eric). */}
                        <span aria-hidden style={LEARN_STROKE} />
                        {topic}
                      </li>
                    ))}
                  </ul>
                </section>
                <hr aria-hidden style={SIDE_RULE} />
                {/* Back in the rail under What You'll Learn (2026-10-29, Eric). */}
                <section style={SIDE_SECTION}>
                  <h2 style={SIDE_TITLE}>What to Expect</h2>
                  {/* 14 between the groups (2026-10-28, Eric; was 18). */}
                  {/* One paragraph now (2026-11-12, Eric). The three points are kept below behind
                      EXPECT_AS_POINTS — "keep the existing content and layout for later use". */}
                  {EXPECT_AS_POINTS ? null : (
                    <p style={SIDE_BODY}>
                      This online self-paced course allows you to study independently, whenever it is convenient for you. All you need is a
                      device (computer, tablet, or smartphone) with internet access. Our 3-Part Training Program prepares you to pass the
                      insurance exam in less than 2 weeks!
                      {/* No "Read our recommended study plan." link after it (same day, Eric). */}
                    </p>
                  )}
                  {EXPECT_AS_POINTS ? (
                  <div style={{ ...SIDE_BODY, display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {WHAT_TO_EXPECT.map(([head, line]) => (
                      <div key={head} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <strong style={{ fontWeight: 800 }}>{noWidow(head)}</strong>
                        <span>{noWidow(line)}</span>
                      </div>
                    ))}
                    {/* No "Recommended study plan" link now (2026-11-09, Eric). */}
                  </div>
                  ) : null}
                </section>
              </div>
            </div>
          </div>
        </aside>
        <main style={DETAILS}>
          <div style={WIDE_COLUMN}>
            {/* THE PACKAGES — two radio cards (Figma 542:2125), each with what sets it apart underneath. */}
            {/* display: contents, so the pinned cards' containing block is the whole column (see the pin, above). */}
            <section aria-label="Choose a package" style={{ display: 'contents' }}>
              {/* The ground's first piece: its top corners, 24 above the heading. The tint fades over this and the cards. */}
              <div ref={headRef} style={single ? { ...PACKAGE_GROUND_HEAD, paddingTop: 0, textAlign: 'center' } : CARDS_ON_WHITE ? { ...PACKAGE_GROUND_HEAD, ...OFF_GROUND } : PACKAGE_GROUND_HEAD}>
                {/* In the rail's At a Glance style — the slab serif at 20 / 24 — inside the ground, 4 above and 16 below
                    (2026-10-27, Eric). */}
                {/* Single, no heading at all (2026-10-29, Eric; was "Your {place} state package:") — the card goes straight in. */}
                {single ? null : (
                  <div style={PACKAGES_HEAD_ROW}>
                    <h2 id="choose-package" style={SIDE_TITLE}>
                      Select package:
                    </h2>
                  </div>
                )}
                {/* THE SELECTOR — Figma 558:3600 (2026-10-28, Eric): slides open between the heading and the cards. A 0fr → 1fr grid row,
                    so it opens to its own height; inert while shut, so its selects are out of the tab order. Not wired: picking
                    changes nothing on the page yet. */}
                <div style={{ ...CHANGE_SLIDE, gridTemplateRows: changeOpen ? '1fr' : '0fr' }}>
                  <div id="change-state-or-line" inert={!changeOpen} style={{ overflow: 'hidden', minHeight: 0 }}>
                    <div style={CHANGE_ROW}>
                      {/* Each select under its own label (2026-10-28, Eric; was one label over both), in Avenir regular. */}
                      <div style={CHANGE_FIELDS}>
                        <div style={CHANGE_COLUMN}>
                          <label htmlFor="change-state" style={CHANGE_LABEL}>
                            Change state:
                          </label>
                          <span style={CHANGE_FIELD}>
                            {/* Defaults to the page's own state and line (2026-10-28, Eric). No .cre-e2e-input: its brick focus ring
                                showed on every click of a select, and was taken off (2026-10-28, Eric). */}
                            <select
                              id="change-state"
                              value={place}
                              onChange={(e) => setPlace(e.target.value)}
                              className="cre-e2e-select"
                              style={CHANGE_SELECT}
                            >
                              {CHANGE_STATES.map((st) => (
                                <option key={st}>{st}</option>
                              ))}
                            </select>
                            <AngleDownSolid size={16} aria-hidden style={CHANGE_CHEVRON} />
                          </span>
                        </div>
                        <div style={CHANGE_COLUMN}>
                          <label htmlFor="change-line" style={CHANGE_LABEL}>
                            Change line of authority:
                          </label>
                          <span style={CHANGE_FIELD}>
                            <select
                              id="change-line"
                              value={line}
                              onChange={(e) => setLine(e.target.value)}
                              className="cre-e2e-select"
                              style={CHANGE_SELECT}
                            >
                              {CHANGE_LINES.map((option) => (
                                <option key={option}>{option}</option>
                              ))}
                            </select>
                            <AngleDownSolid size={16} aria-hidden style={CHANGE_CHEVRON} />
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div
                ref={cardsRef}
                role="group"
                aria-labelledby={single ? undefined : 'choose-package'}
                aria-label={single ? 'Your package' : undefined}
                // Single, the one card at the multi card's width, centred in the ground (2026-10-29, Eric; was the left of two columns).
                style={{ ...PACKAGE_GRID, ...(multi2 ? { alignItems: 'stretch' } : null), ...(CARDS_ON_WHITE ? CARDS_FLUSH : null), ...(single ? { gridTemplateColumns: 'minmax(0, 326px)', justifyContent: 'center' } : null), ...(unpinned ? { position: 'relative' } : { top: `calc(${browserTop + CARDS_PIN_GAP}px - 28px * var(--p, 0))` }) }}
              >
                {/* The cards' piece of the ground, on its own layer so it can go once they pin — the condensed frame is narrower than
                    the column, and this showing either side of it read as a stray edge (2026-10-27, Eric). */}
                <div aria-hidden style={{ ...PIN_LAYER, background: CARDS_ON_WHITE ? 'transparent' : GROUND_FILL, opacity: 'calc(1 - var(--pinned, 0))' }} />
                {/* Pinned, the tan ground shows from the browser's top to under the cards and nothing scrolls visibly beneath. Condensed,
                    it is Figma 548:3477's frame at the column's width — 32 either side of the cards, 12 above (2026-10-28, Eric; was 16), 24 below — square on top, 10 corners below, a shadow along its bottom edge only. */}
                <div
                  aria-hidden
                  ref={trayRef}
                  style={{ ...PIN_BACKDROP, top: `calc(${-(browserTop + CARDS_PIN_GAP)}px + 28px * var(--p, 0))` }}
                />
                {/* Single, the card is up beside the title now (2026-10-29, Eric) — the grid stays, empty, for the pin's measures. */}
                {(single ? [] : packages).map((p) => (
                  <div key={p.id} style={PACKAGE_PANEL}>
                    {/* Figma 544:3250: the card, on the shared ground. */}
                    {renderCard(p)}
                  </div>
                ))}
              </div>
              {/* THE COMPARISON GRID (2026-10-27, Eric's CoWork content) — under both cards, across the ground: each feature, then a
                  120-wide check column per package. Replaces the per-package lists. The ground's last piece, its bottom corners. */}
              {/* Single, the ground is only this piece now, so its top corners round like its bottom ones (2026-10-29, Eric). */}
              {/* Multi, the heading and cards on the white with the title (2026-10-30, Eric) — the ground is this piece alone, 32 under the cards. */}
              <div ref={footRef} style={single ? { ...PACKAGE_GROUND_FOOT, borderTopLeftRadius: 10, borderTopRightRadius: 10 } : CARDS_ON_WHITE ? { ...PACKAGE_GROUND_FOOT, ...FOOT_ALONE } : PACKAGE_GROUND_FOOT}>
                <table style={COMPARE}>
                  {/* In 'Select your package:''s style, 8 in like the column text below it (2026-10-27, Eric). */}
                  <caption style={{ ...SIDE_TITLE, textAlign: 'left', paddingBottom: 20 }}>
                    {/* "Package includes:" on California too again (2026-11-06, Eric — after "Included in this package:" and "Courses included…"). */}
                    {multi2 ? (
                      /* Multi-product 2: the staging page's words over its grid — the title, and what it means under it (2026-11-12, Eric). */
                      <>
                        Unlimited Study Support -
                        <span style={COMPARE_SUBHEAD}>
                          with Rubi, XCEL&rsquo;s AI-powered study partner, gives you instant answers and real-world examples. Included free
                          with every pre-licensing education course.
                        </span>
                      </>
                    ) : standardOnly || premierOnly ? (
                      /* Standard and Premier: "What's Included", and what it is under it (2026-11-12, Eric; "Package includes:" before). */
                      <>
                        What&rsquo;s Included
                        {/* As California's heading row (2026-11-17, Eric: "make this the top row for the standard and premier packages as
                            well") — 800, a rule over it, 20 clear either side. */}
                        <span style={{ ...COMPARE_SUBHEAD, marginTop: 20, paddingTop: 20, borderTop: `1px solid ${COMPARE_RULE}`, fontWeight: 800 }}>
                          XCEL&rsquo;s Proven 3-Part Training Program:
                        </span>
                      </>
                    ) : california ? (
                      /* California: "What's Included", then the course and what it is, over the three tiles (2026-11-12, Eric; "Package
                         includes:" before). */
                      <>
                        What&rsquo;s Included
                        <span style={{ ...COMPARE_SUBHEAD, marginTop: 12, fontWeight: 800 }}>California Life and Health Pre-licensing</span>
                        <span style={{ ...COMPARE_SUBHEAD, marginTop: 4 }}>
                          Our standard Life &amp; Health Pre-licensing course combines XCEL&rsquo;s proven 3-part training program with an
                          AI-powered study partner that helps you learn, practice, and prepare for your exam with confidence in as little as 2
                          weeks.
                        </span>
                      </>
                    ) : single ? 'Package includes:' : 'Compare packages:'}
                    {/* THE CALIFORNIA PACKAGE'S THREE PRODUCTS — Figma 668:1357 (2026-11-06, Eric: "add this below package includes" and
                        retitle it "Included in this package:"). Three tiles across the column: the course itself, then the Code and
                        Ethics course and the flashcards, each a link with its chevron. Not wired.
                        HIDDEN 2026-11-17 (Eric: "remove") — kept; set SHOW_CALIFORNIA_INCLUDED true to bring it back. */}
                    {SHOW_CALIFORNIA_INCLUDED && california ? (
                      <span style={INCLUDED_ROW}>
                        {/* Each tile as wide as its two lines, and the room left over shared out evenly, a rule centred in each gap (same
                            day, Eric: "have the cards fit to the width of their text … to make the spacing look more even"). */}
                        {CALIFORNIA_INCLUDED.map(({ Icon, label, link }, i) => (
                          <Fragment key={label}>
                            {i > 0 ? <span aria-hidden style={INCLUDED_RULE} /> : null}
                            <span style={INCLUDED_TILE} className={link ? 'cre-e2e-included-tile' : undefined}>
                              <Icon aria-hidden style={INCLUDED_ICON} />
                              <span style={INCLUDED_LABEL}>
                                {label.split('\n').map((part, j) => (
                                  <Fragment key={part}>
                                    {j > 0 ? <br /> : null}
                                    {part}
                                  </Fragment>
                                ))}
                              </span>
                              {/* No chevron on the linked tiles now (2026-11-10, Eric). */}
                            </span>
                          </Fragment>
                        ))}
                      </span>
                    ) : null}
                    {/* California: the rows' heading under the tiles, in the course name's size and weight (2026-11-12, Eric). */}
                    {california ? (
                      // A rule over it, the tiles' own (same day, Eric), 20 clear either side.
                      <span style={{ ...COMPARE_SUBHEAD, marginTop: 20, paddingTop: 20, borderTop: `1px solid ${COMPARE_RULE}`, fontWeight: 800 }}>
                        XCEL&rsquo;s Proven 3-Part Training Program:
                      </span>
                    ) : null}
                  </caption>
                  {/* Single, no header row and so no rules over it: one column of checks under "Package includes:" says it
                      (2026-10-28, Eric). */}
                  {single ? null : (
                    <thead>
                      <tr>
                        <th scope="col" style={{ ...COMPARE_HEAD, paddingLeft: 0 }}>Feature</th>
                        {/* Each header is only its name now — the grid no longer follows the picked card, and its headers no longer pick
                            (2026-10-29, Eric). Premier's column is always the shaded one. */}
                        {packages.map((p) => (
                          <th key={p.id} scope="col" style={{ ...COMPARE_HEAD, ...COMPARE_MARK, ...(p.id === 'premier' ? PREMIER_SHADE : null) }}>
                            {p.short}
                          </th>
                        ))}
                      </tr>
                    </thead>
                  )}
                  {multi2 ? (
                    /* MULTI-PRODUCT 2'S COMPARISON — the live staging page's (2026-11-11, Eric: "use the same copy from the link … only
                       the title of a row is visible with an angle icon off to the right of the title line to allow expanding each
                       section to the sub copy"): its rows, its three group headings, and each row's description behind its angle. */
                    <tbody>
                      {COMPARISON_2.map((row, r) => {
                        const last = r === COMPARISON_2.length - 1
                        if ('group' in row) {
                          return (
                            <tr key={row.group}>
                              <th scope="colgroup" colSpan={1 + packages.length} style={COMPARE_GROUP}>
                                {row.group}
                              </th>
                            </tr>
                          )
                        }
                        const open = openRow === row.feature
                        const descId = `compare-2-desc-${r}`
                        return (
                          <tr key={row.feature}>
                            <th scope="row" style={{ ...COMPARE_FEATURE, paddingLeft: 0, ...(last ? { borderBottom: 'none' } : null) }}>
                              <button
                                type="button"
                                className="cre-e2e-compare-toggle"
                                aria-expanded={open}
                                aria-controls={descId}
                                onClick={() => toggleRow(row.feature)}
                                style={COMPARE_TOGGLE}
                              >
                                <AngleDownRegular aria-hidden style={{ ...COMPARE_TOGGLE_ANGLE, transform: open ? 'rotate(180deg)' : 'none' }} />
                                <strong style={{ fontWeight: 800 }}>{row.feature}</strong>
                              </button>
                              <p id={descId} hidden={!open} style={COMPARE_DESC}>
                                {row.detail}
                              </p>
                            </th>
                            {packages.map((p) => {
                              const has = row[p.id]
                              return (
                                <td key={p.id} style={{ ...COMPARE_CELL, ...COMPARE_MARK, verticalAlign: 'top', ...(p.id === 'premier' ? PREMIER_SHADE : null), ...(last ? { borderBottom: 'none' } : null), color: has ? 'var(--color-xcel-brick)' : 'var(--color-neutral-500)' }}>
                                  <span aria-hidden>{has ? '✓' : '—'}</span>
                                  <span className="cre-visually-hidden">{has ? 'Included' : 'Not included'}</span>
                                </td>
                              )
                            })}
                          </tr>
                        )
                      })}
                    </tbody>
                  ) : (
                  <tbody>
                    {comparison.map((row, r) => (
                      <tr key={r}>
                        {/* No rule under the last row (2026-10-27, Eric). */}
                        <th
                          scope="row"
                          style={{
                            ...COMPARE_FEATURE,
                            paddingLeft: 0,
                            ...(r === comparison.length - 1 ? { borderBottom: 'none' } : null),
                            ...(single && r === 0 ? COMPARE_FIRST_RULE : null),
                          }}
                        >
                          <strong style={{ fontWeight: 800 }}>{row.feature}</strong>
                          {row.detail ? <>: {row.detail}</> : null}
                          {/* A text link after the feature, 8 to its right, in the page's link style (2026-10-29, Eric). */}
                          {row.link ? (
                            <button type="button" className="cre-e2e-textlink cre-e2e-textlink--brick" style={{ ...LINK, marginLeft: 8 }}>
                              {row.link}
                              <AngleRightSolid size={15} aria-hidden style={LINK_CHEVRON} />
                            </button>
                          ) : null}
                        </th>
                        {/* Single, no check column (2026-11-05, Eric: "remove the column in the table with the check boxes and allow the
                            left column to expand") — every row is in the one package, so a column of ticks said nothing; the feature
                            takes the full width. */}
                        {single ? null : packages.map((p) => row[p.id]).map((has, i) => (
                          <td key={i} style={{ ...COMPARE_CELL, ...COMPARE_MARK, ...(packages[i].id === 'premier' ? PREMIER_SHADE : null), ...(r === comparison.length - 1 ? { borderBottom: 'none' } : null), ...(single && r === 0 ? COMPARE_FIRST_RULE : null), color: has ? 'var(--color-xcel-brick)' : 'var(--color-neutral-500)' }}>
                            <span aria-hidden>{has ? '✓' : '—'}</span>
                            <span className="cre-visually-hidden">{has ? 'Included' : 'Not included'}</span>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                  )}
                </table>
              </div>
            </section>

            {/* EVERYTHING BOTH PACKAGES SHARE. */}
            <div style={SHARED}>
              {/* What You'll Learn moved to the rail, under At a Glance (2026-10-28, Eric). */}
              <section style={SECTION}>
                {/* Multi-product 2: the staging page's heading and intro for the section (2026-11-11, Eric). */}
                <h2 style={SECTION_TITLE}>
                  {multi2 ? 'What Is XCEL\u2019s Proven 3-Part Training Program?' : standardOnly || premierOnly ? 'How It Works' : 'Earn your license fast with our 3-Part Training Program'}
                </h2>
                {/* The subhead (2026-10-28, Eric). None on Standard, whose How It Works goes straight into its steps (2026-11-12, Eric). */}
                {standardOnly || premierOnly ? null : (
                <div style={SUBHEAD}>
                  {multi2 ? (
                    <p style={{ margin: 0 }}>
                      XCEL offers a clear path to getting licensed with a 3-Part Training Program that teaches you what you need to know and
                      tests your knowledge.
                    </p>
                  ) : (
                  <p style={{ margin: 0 }}>
                    9 out of 10 students say XCEL’s proven 3-Part Training Program left them feeling prepared, and helped them pass their
                    insurance licensing exams on the first try.
                  </p>
                  )}
                </div>
                )}
                {/* Four benefits in tiles — Figma 558:3578 (2026-10-28, Eric). */}
                {/* Hidden (2026-10-29, Eric) — kept whole behind SHOW_BENEFITS, so showing them again is one word. */}
                {SHOW_BENEFITS ? (
                  <ul style={BENEFITS}>
                    {BENEFIT_TILES.map(({ Icon, text, maxWidth, units, viewWidth, scale = 1 }, i) => (
                      <Fragment key={text}>
                        {/* The rule between two, the space either side of it the row's own (space-between). */}
                        {i > 0 ? <li aria-hidden style={BENEFIT_RULE} /> : null}
                        <li style={BENEFIT}>
                          <Icon
                            aria-hidden
                            style={{
                              ...BENEFIT_ICON,
                              height: BENEFIT_ICON_SIZE * scale,
                              width: (viewWidth * BENEFIT_ICON_SIZE * scale) / 512,
                              marginRight: -((viewWidth - units) * BENEFIT_ICON_SIZE * scale) / 512,
                            }}
                          />
                          <span style={{ ...BENEFIT_TEXT, maxWidth }}>{text}</span>
                        </li>
                      </Fragment>
                    ))}
                  </ul>
                ) : null}
                {/* The three parts as xcelsolutions.com's home page draws them (2026-10-28, Eric): the number in brick beside each,
                    a slab-serif title, the copy in grey, a #DDD rule between parts. */}
                <ol style={STEPS}>
                  {howItWorks.map((step, i) => (
                    <li key={step.number} style={i < howItWorks.length - 1 ? STEP : { ...STEP, ...STEP_LAST }}>
                      {/* Step 4 wears a solid file certificate in the number's place and size (2026-11-05, Eric) — the licence it
                          ends with, where 01–03 count the parts. */}
                      {step.number === '04' ? (
                        <FileCertificateSolid aria-hidden style={STEP_ICON} />
                      ) : (
                        <span aria-hidden style={STEP_NUMBER}>{step.number}</span>
                      )}
                      <div style={{ minWidth: 0 }}>
                        <h3 style={STEP_TITLE}>{step.title}</h3>
                        <p style={STEP_BODY}>{step.body}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
              {/* ADDITIONAL COURSE INFORMATION (2026-11-06, Eric) — the California page's tabbed section on every page, replacing the
                  three columns (Course Specifications · Regulatory Information · State Reporting Fee) that sat here since 2026-10-29.
                  California: its two courses. The multi-product page: one tab per package, opening on the package picked. The
                  Premier and Standard pages: their own course, in one tab. */}
              {california ? (
                <CourseInfoTabs courses={CALIFORNIA_COURSES} place="California" abbr="CA" />
              ) : (
                <CourseInfoTabs
                  key={picked}
                  courses={courseTabPackages.map((p) => ({
                    tab: localize(p.courseName),
                    specs: TRAINING_SPECS.map(([term, value]) => [term, localize(value)] as [string, string]),
                    regulatory: [
                      ['Course Provided By:', 'XCEL Solutions LLC.'],
                      ['Course Name:', localize(p.courseName)],
                      ['Approved course ID:', '1191656'],
                    ],
                    fee: STATE_FEE,
                  }))}
                  initial={Math.max(0, courseTabPackages.findIndex((p) => p.id === picked))}
                  place={place}
                  abbr={STATE_ABBR[place] ?? place}
                />
              )}
            </div>
          </div>
        </main>
      </div>
      <footer style={FOOTER}>
        <div style={FOOTER_MAIN}>
          <div style={FOOTER_BRAND}>
            <InviteXcelLogo style={FOOTER_LOGO} newHeight={78} />
            <ul style={SOCIAL}>
              <li>
                <img src="/brand/e2e-linkedin.svg" alt="XCEL on LinkedIn" width={24} height={24} style={{ display: 'block' }} />
              </li>
              <li>
                <img src="/brand/e2e-facebook.svg" alt="XCEL on Facebook" width={24} height={24} style={{ display: 'block' }} />
              </li>
            </ul>
          </div>
          {FOOTER_COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title} style={{ ...FOOTER_COLUMN, width: col.width }}>
              <p style={FOOTER_HEADING}>{col.title}</p>
              <ul style={FOOTER_LINKS}>
                {col.links.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div style={LEGAL_BAR}>
          <ul style={LEGAL_LINKS}>
            <li style={{ color: 'color-mix(in srgb, var(--color-fixed-light) 70%, transparent)' }}>© 2026 XCEL Solutions</li>
            {['Terms of Service', 'Privacy Policy', 'Refund Policy', 'Cookie Policy', 'Manage Cookies'].map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </div>
      </footer>
      {/* THE BOTTOM MINI CARD TRAY (2026-10-29, Eric): the top tray's twin, pinned to the bottom of the browser — a zero-height sticky
          row at the page's end, the tray sliding up out of its clip once the cards on the page have scrolled off the top. */}
      {bottomTray ? (
        <div style={BOTTOM_TRAY_PIN}>
          <div style={BOTTOM_TRAY_CLIP}>
            <div
              role="radiogroup"
              aria-label="Choose your package"
              aria-hidden={!trayShown}
              inert={!trayShown}
              style={{ ...TOP_TRAY, ...BOTTOM_TRAY, transform: trayShown ? 'none' : 'translateY(100%)' }}
            >
              {miniCards}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

/* The two packages, Standard on the left (2026-10-27). Standard's copy is the original page's (the live Standard
   product page); Premier's is its live page's, 2026-10-27. */
/* THE TOP MINI CARD TRAY'S CARD — Figma 560:3783 (2026-10-28, Eric): the package's name as a tan tab in the top-left corner (Premier's
   behind its brick PASS GUARANTEE), then the title, 18 / 24 Heavy, beside the price over its Purchase. Picked, white with a 2 brick
   edge; at rest, 40% white with the 1 #D9D9D9 one. */
function MiniCard({ p, on, title, onPick, onBuy }: {
  p: (typeof PACKAGES)[number]
  on: boolean
  title: string
  onPick: () => void
  onBuy: () => void
}) {
  return (
    <div
      role="radio"
      tabIndex={0}
      aria-checked={on}
      onClick={onPick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onPick()
        }
      }}
      style={{ ...MINI_CARD, ...(on ? MINI_CARD_ON : null) }}
    >
      {/* Picked, over the ring, as the page's badge sits over its card's (2026-10-28, Eric). */}
      <span style={{ ...MINI_TAB, ...(on ? { position: 'relative', zIndex: 1 } : null) }}>
        {p.badge ? <span style={MINI_BADGE}>{p.badge}</span> : null}
        {/* Beside the badge, only the tab's 10 gap — no 16 in from the left (2026-10-28, Eric). */}
        <span style={{ ...MINI_TAB_LABEL, ...(p.badge ? { paddingLeft: 0 } : null) }}>{p.short} package</span>
      </span>
      <span style={MINI_BODY}>
        <span style={MINI_TITLE}>
          {title.split('Pre-licensing').map((part, i) => (
            <Fragment key={i}>
              {i > 0 ? <span style={{ whiteSpace: 'nowrap' }}>Pre-licensing</span> : null}
              {part}
            </Fragment>
          ))}
        </span>
        <span style={MINI_PRICE_COLUMN}>
          <span style={MINI_PRICES}>
            <span style={MINI_PRICE}>
              <span style={MINI_DOLLAR}>$</span>
              {p.price.replace(/^\$/, '')}
            </span>
            <span style={MINI_WAS}>
              <s style={{ textDecoration: 'none' }}>{p.was}</s>
              <img src="/brand/e2e-price-strike.svg" alt="" aria-hidden style={MINI_STRIKE} />
            </span>
          </span>
          <button
            type="button"
            // Premier's brick; Standard's the outline, white with a brick edge and label (Figma 559:3753, 2026-10-28, Eric).
            className={`cre-e2e-add-to-cart ${p.id === 'premier' ? 'cre-e2e-cta' : 'cre-e2e-outline'}`}
            style={{ ...MINI_BUY, ...(p.id === 'premier' ? SOLID_BUY_WEIGHT : null) }}
            onClick={(e) => {
              e.stopPropagation()
              onBuy()
            }}
          >
            Purchase {p.short}
          </button>
        </span>
      </span>
      {/* The edge, over the tab so the tab's corner sits inside it. */}
      <span aria-hidden style={{ ...MINI_EDGE, ...(on ? MINI_EDGE_ON : null) }} />
    </div>
  )
}

const PACKAGES: {
  id: PackageId
  short: string
  title: string
  courseName: string
  price: string
  was: string
  badge?: string
  /** The page card's title, in place of the state and package name. */
  cardTitle?: string
  description: string
  diffTitle: string
  diffs: { title: string; detail: string }[]
}[] = [
  {
    id: 'standard',
    short: 'Standard',
    cardTitle: 'Standard Package', // (2026-10-29, Eric; was Standard Course)
    title: 'Life and Health Pre-licensing Package', // no "Florida" (2026-10-28, Eric)
    courseName: 'Florida Life and Health Pre-licensing',
    price: E2E_PARTNER_PRICE,
    was: E2E_ORIGINAL_PRICE,
    description:
      'Our standard Life & Health Pre-licensing course provides a solid foundation to help you prepare to pass your Life & Health licensing exam without all of the extras. This package is ideal for those who are self-motivated and will prioritize learning on their own.',
    diffTitle: 'Standard includes:',
    diffs: [
      {
        title: 'XCEL’s proven 3-part training program',
        detail: 'With an AI-powered study partner that helps you learn, practice, and prepare for your exam with confidence in as little as 2 weeks.',
      },
    ],
  },  {
    id: 'premier',
    short: 'Premier',
    cardTitle: 'Premier Package', // (2026-10-29, Eric)
    title: 'Life and Health Pre-licensing Package',
    courseName: 'Florida Life and Health Pre-licensing Premier',
    price: '$97.50', // DEMO DATA — see the header
    was: '$299.00',
    badge: 'Best Value', // (2026-10-30, Eric; was 'Pass Guarantee')
    description:
      'Our Premier package adds flashcards, a recorded review class, and our Prepared to Pass Promise to the standard package and is ideal for those looking to maximize their studying with various learning formats.',
    diffTitle: 'Everything in Standard plus:',
    diffs: [
      {
        title: 'Recorded Livestream Exam Review - Life and Health English',
        detail: 'Play, pause, fast-forward, and rewind a recorded version of our 1-day Exam Review class.',
      },
      { title: 'Flashcards - Life, Health, and Accident Insurance', detail: '800+ flashcards to test & reinforce your knowledge of fundamentals.' },
      { title: 'Prepared to Pass Promise', detail: 'Our Prepared to Pass Promise comes with the Premier package.' },
    ],
  }
]

/* The comparison grid — Eric's CoWork table, 2026-10-27, verbatim. */
const COMPARISON: { feature: ReactNode; detail?: ReactNode; standard: boolean; premier: boolean; link?: string }[] = [
  // First since 2026-11-03 (Eric), and "Prepared 2 Pass" — a Learn more link after it (2026-10-29, Eric).
  { feature: 'Prepared to Pass Promise', /* (2026-11-05, Eric; was 'Pass Guarantee (Prepared 2 Pass Promise)') */ standard: false, premier: true, link: 'Learn More' },
  // The 3-part training program row is gone (2026-10-29, Eric) — its three parts are the rows that follow.
  { feature: 'Pre-licensing Course', detail: 'Online, self-paced fundamentals course that satisfies any state requirement' /* the live pages' claim (2026-11-05, Eric; was 'meets all') */, standard: true, premier: true },
  { feature: 'Prep Review Course', detail: 'Condensed review of key material, weighted to the state exam outline', standard: true, premier: true },
  { feature: 'Exam Simulators', detail: '3 simulators weighted by topic, unlimited retakes, weighted by topic to match the state exam' /* (2026-11-06, Eric) */, standard: true, premier: true },
  {
    feature: 'Extended Access',
    detail: '30 days for the Pre-licensing Course, then 30 days for the Prep Review Course and simulators',
    standard: true,
    premier: true,
  },
  {
    // The Rubi mark and wordmark in place of 'Rubi™', at the text's 15 (2026-10-27, Eric); the label keeps the name for screen readers.
    feature: (
      <span role="img" aria-label="Rubi™ AI Study Partner" style={{ whiteSpace: 'nowrap' }}>
        {/* The wordmark at the capitals' height (11 at 15px Avenir) on the baseline, 6 after it; the mark 2 larger (13), centred on
            the wordmark (1 below its baseline), 4 before it. */}
        <RubiMark width={12} height={13} aria-hidden style={{ verticalAlign: '-1px', marginRight: 4 }} />
        <RubiWordmark height={11} width={30} aria-hidden style={{ verticalAlign: '0px', marginRight: 6 }} />
        <span aria-hidden>AI Study Partner</span>
      </span>
    ),
    detail: 'Built-in AI tutor with real-time guidance and answers', standard: true, premier: true },
  {
    feature: 'Recorded Livestream Exam Review (Life and Health, English)',
    // What it is for, from the staging Premier page, shorter (2026-11-05, Eric; was 'Recording of a one-day exam review class with
    // playback controls').
    detail: 'Our one-day review class, recorded — for the Life and Health topics students find hardest',
    standard: false,
    premier: true,
  },
  { feature: 'Flashcards (Life, Health, and Accident Insurance)', detail: '800+ cards covering fundamentals', standard: false, premier: true, link: 'Learn More' }, // (2026-10-29, Eric)
]

/* THE STANDARD PAGE'S "PACKAGE INCLUDES:" — Eric's copy, 2026-11-12, verbatim: each item's name, then what it is. */
const STANDARD_INCLUDES: typeof COMPARISON = [
  { feature: 'Pre-licensing Course', detail: 'Online self-study course providing fundamentals and satisfies any state requirements.', standard: true, premier: true },
  { feature: 'Prep Review Course', detail: 'Scaled down content focusing on the most important material weighted to match your state exam outline.', standard: true, premier: true },
  { feature: 'Exam Simulator', detail: 'The three exam simulators with unlimited retakes are weighted by topic to match the state exam.', standard: true, premier: true },
  { feature: 'Extended Access', detail: '30-day access to the Pre-licensing course & then 30 days for the prep review course & exam simulators.', standard: true, premier: true },
  {
    feature: 'AI-Powered Study Partner, Rubi\u2122',
    detail: 'Study smarter with an AI-powered tutor built into your course that delivers real-time guidance, instant answers, and personalized support every step of the way.',
    standard: true,
    premier: true,
  },
]

/* THE STANDARD PAGE'S HOW IT WORKS — Eric's copy, 2026-11-12, verbatim; Step 4's title only, its icon where the number would be. */
const STANDARD_STEPS: { number: string; title: string; body: string }[] = [
  {
    number: '01',
    title: 'Complete the Pre-Licensing Course',
    body: 'The pre-licensing course provides a solid foundation for preparing to pass your exam and satisfies any state pre-licensing education requirements. It contains keywords, streamlined content, bite-size intro/summary videos, review notes, and chapter exams. Along the way, you can use Rubi\u2122, our AI-powered study partner, to better understand concepts, generate additional practice opportunities, and get instant answers to course-related questions. We recommend obtaining a 70% or better on course exams.',
  },
  {
    number: '02',
    title: 'Take the Prep Review Course',
    body: 'Upon completion of Part 1, you gain access to the Prep Review Course (Part 2) and Exam Simulator (Part 3) \u2013 the sections we hear students value the most. XCEL\u2019s Prep Review Course scales down content to focus solely on the most important material with weighted sections identical to the state exam. We recommend obtaining an 80% or better on the chapter exams.',
  },
  {
    number: '03',
    title: 'Finish with the Exam Simulators',
    body: 'There are three exam simulators. Each simulator is weighted by topic to match the state exam, allows for unlimited retakes, and can only be unlocked by completing the previous exam. We recommend obtaining an 85% or better on the exams. Revisit the simulators at least 24 hours before your state exam to keep the information in the front of your mind.',
  },
  {
    number: '04',
    title: 'Pass Your Exam!',
    body: 'After successfully completing the 3-part training program in its entirety, you will have learned all the material needed to pass your exam on the first attempt.',
  },
]

/* THE PREMIER PAGE'S "WHAT'S INCLUDED" — Eric's copy, 2026-11-12, verbatim: Standard's five, then Premier's two extras; the
   flashcards' name links to their product page on xcelsolutions.com. */
const PREMIER_INCLUDES: typeof COMPARISON = [
  ...STANDARD_INCLUDES,
  {
    feature: 'Recorded Livestream Exam Review - Life and Health English',
    detail: 'Play, pause, fast-forward, and rewind a recorded version of our 1-day Exam Review class.',
    standard: false,
    premier: true,
  },
  {
    feature: (
      <a
        href="https://www.xcelsolutions.com/flashcards-life-health-and-accident-insurance-615us040007a00"
        target="_blank"
        rel="noreferrer"
        className="cre-e2e-textlink cre-e2e-textlink--brick"
        style={{ font: 'inherit', textDecoration: 'none' }}
      >
        Flashcards - Life, Health, and Accident Insurance
      </a>
    ),
    detail: '800+ flashcards to test & reinforce your knowledge of fundamentals.',
    standard: false,
    premier: true,
  },
]

/* MULTI-PRODUCT 2'S THREE PARTS — verbatim from the live staging page, mcstaging.xcelsolutions.com/insurance-license/life-and-health
   (2026-11-11, Eric: "update the content in the sections from the attached link … ignore the last section, Pass Your Exam"). */
const STAGING_PARTS: Record<string, { number: string; title: string; body: string }> = {
  '01': {
    number: '01',
    title: 'Build Your Foundation & Meet Requirements',
    body: 'Our state-specific insurance licensing classes put you on the path to passing your exams with expert-led instruction, bite-size videos, and more to help you meet your licensing requirements. Our AI study partner, Rubi\u2122, is built into each lesson, so you can ask questions, get instant explanations and examples (in multiple languages) and stay on track from the start.',
  },
  '02': {
    number: '02',
    title: 'Focus on What Matters Most',
    body: 'After completing Part 1, you\u2019ll unlock the Prep Review Course with more streamlined content that lines up with what will be on the exam, so you can focus on the most important material. Rubi\u2122 continues to be by your side, helping you break down difficult concepts, reinforce weak areas, and feel confident heading into exam day.',
  },
  '03': {
    number: '03',
    title: 'Test Your Knowledge',
    body: 'There are three exam simulators. Each simulator is weighted by topic to match the state exam, allows for unlimited retakes, and can only be unlocked by completing the previous exam. We recommend completing these the 24 hours before your state exam to keep the information in the front of your mind.',
  },
}

/* MULTI-PRODUCT 2'S COMPARISON — verbatim from the live staging page, mcstaging.xcelsolutions.com/insurance-license/life-and-health
   (2026-11-11, Eric): its rows in its order, its three group headings, and the description each row opens to. Which package has
   which row is read off that page's grid. */
type Compare2Row = { feature: string; detail: string; standard: boolean; premier: boolean } | { group: string }
const COMPARISON_2: Compare2Row[] = [
  {
    feature: 'Pass Guarantee',
    detail:
      'We\u2019re confident our 3-part training program will prepare you to pass \u2014 so confident that if you don\u2019t pass your state exam on the first try, we\u2019ll refund your Premier package price and provide extra support to help you succeed the next time.',
    standard: false,
    premier: true,
  },
  {
    feature: 'Rubi, XCEL\u2019s AI-Powered Study Partner',
    detail:
      'Rubi is XCEL\u2019s AI-powered study partner, built into every lesson to give you instant answers and 24/7 support. Rubi breaks down complex topics into simple explanations, generates unlimited practice questions on what you find toughest, and can translate into multiple languages so you can study in whichever language you know best.',
    standard: true,
    premier: true,
  },
  {
    feature: 'Extended Access',
    detail:
      'Extended Access gives you more time to study: 30 days of access to the Pre-licensing Course, then another 30 days for the Prep Review Course and Exam Simulators, so you can move through the 3-part program at your own pace.',
    standard: false,
    premier: true,
  },
  { group: 'XCEL\u2019s Proven 3-Part Training Program' },
  {
    feature: 'Pre-licensing Course',
    detail:
      'An online self-study course providing the fundamentals you need and satisfying your state\u2019s education requirements. It includes streamlined content, bite-size videos, review notes, and chapter exams, with Rubi on hand to help concepts click faster.',
    standard: true,
    premier: true,
  },
  {
    feature: 'Prep Review Course',
    detail:
      'Scaled-down content that focuses on the most important material, weighted to match your state exam outline. This is where students say they get the most value as they narrow in on exactly what the exam will cover.',
    standard: true,
    premier: true,
  },
  {
    feature: 'Exam Simulator',
    detail:
      'Three exam simulators with unlimited retakes, each weighted by topic to match your state exam. Every simulator unlocks only after you\u2019ve completed the one before it, building your confidence step by step until you\u2019re ready for test day.',
    standard: true,
    premier: true,
  },
  { group: 'State-Specific Courses' },
  {
    feature: 'Code & Ethics (if required by state)',
    detail:
      'California requires a separate Code & Ethics course, often including anti-fraud training, before you can get licensed. Where it applies, this course is included in your package so you satisfy the requirement without enrolling separately.',
    standard: true,
    premier: true,
  },
  { group: 'Study Tools & Reviews' },
  {
    feature: 'Recorded Livestream Exam Review',
    detail:
      'A recorded version of our Exam Review class, included with Premier. Play, pause, rewind, and fast-forward on your own schedule to revisit key topics as many times as you need before your exam.',
    standard: false,
    premier: true,
  },
  {
    feature: 'Flashcards',
    detail:
      '800+ flashcards covering the key concepts from your course, included with Premier. Test and reinforce what you\u2019ve learned as you study, helping key terms and concepts stick before exam day.',
    standard: false,
    premier: true,
  },
]

/* Florida's reporting fee — DEMO DATA, see the header. */
// The reporting fee line reads `${abbreviation} fee due at checkout: $20` for whichever state is chosen. DEMO: one invented fee
// for every state.
const STATE_FEE = '$20'
// All fifty, in order — the selector's states are its keys (2026-10-28, Eric; was five).
const STATE_ABBR: Record<string, string> = {
  Alabama: 'AL',
  Alaska: 'AK',
  Arizona: 'AZ',
  Arkansas: 'AR',
  California: 'CA',
  Colorado: 'CO',
  Connecticut: 'CT',
  Delaware: 'DE',
  Florida: 'FL',
  Georgia: 'GA',
  Hawaii: 'HI',
  Idaho: 'ID',
  Illinois: 'IL',
  Indiana: 'IN',
  Iowa: 'IA',
  Kansas: 'KS',
  Kentucky: 'KY',
  Louisiana: 'LA',
  Maine: 'ME',
  Maryland: 'MD',
  Massachusetts: 'MA',
  Michigan: 'MI',
  Minnesota: 'MN',
  Mississippi: 'MS',
  Missouri: 'MO',
  Montana: 'MT',
  Nebraska: 'NE',
  Nevada: 'NV',
  'New Hampshire': 'NH',
  'New Jersey': 'NJ',
  'New Mexico': 'NM',
  'New York': 'NY',
  'North Carolina': 'NC',
  'North Dakota': 'ND',
  Ohio: 'OH',
  Oklahoma: 'OK',
  Oregon: 'OR',
  Pennsylvania: 'PA',
  'Rhode Island': 'RI',
  'South Carolina': 'SC',
  'South Dakota': 'SD',
  Tennessee: 'TN',
  Texas: 'TX',
  Utah: 'UT',
  Vermont: 'VT',
  Virginia: 'VA',
  Washington: 'WA',
  'West Virginia': 'WV',
  Wisconsin: 'WI',
  Wyoming: 'WY',
}

/* The design's columns, at its widths (each column's left edge to the next). */
const FOOTER_COLUMNS: { title: string; width: number | string; links: string[] }[] = [
  { title: 'Training', width: 246.27, links: ['Get License', 'Continuing Education', 'Study Tools & Reviews', 'Securities Courses'] },
  { title: 'Resources', width: 214.14, links: ['Resource Center', 'State Requirements', 'Salary Guide'] },
  { title: 'Company', width: 214.14, links: ['About XCEL', 'Careers', 'Why Choose XCEL', 'Become a Partner'] },
  { title: 'Support', width: 'auto', links: ['Customer Support', 'Contact Us'] },
]

/* The design's copy, verbatim. */

/* The live product page's What You'll Learn (2026-10-15). */
const WHAT_YOULL_LEARN = [
  'Basic principles of insurance',
  'Health insurance providers',
  'Life insurance and annuity policy types',
  'Types of health and accident insurance',
  'Life and health insurance policy provisions, options, and riders',
  'Retirement and Social Security concepts',
  'Insurance premiums, beneficiaries, and underwriting',
  'Laws and rules related to life and health Insurance',
]

/* Each step's number and label (in Heavy), then its copy — trimmed about a
   third (2026-10-15, Eric's request) with every fact kept: the three parts,
   Rubi™, what unlocks what, the 70 / 80 / 85% marks, the 24-hour revisit. */
/* The selector's choices (2026-10-28, Eric). States: all fifty (was Florida and four others at random). Lines: what xcelsolutions.com's course finder offers for Florida with Get License chosen. */
const CHANGE_STATES = Object.keys(STATE_ABBR)
const CHANGE_LINES = ['Life and Health', 'Life', 'Health', 'Property and Casualty', 'Personal Lines']

/* The four benefit tiles under the training program's subhead (Figma 558:3578). Their copy is xcelsolutions.com's list. */
/* The benefit tiles under the 3-Part Training Program subhead — hidden (2026-10-29, Eric). */
const SHOW_BENEFITS = false
const BENEFIT_TILES: { Icon: typeof FaceGrinLight; text: string; maxWidth: number; units: number; viewWidth: number; scale?: number }[] = [
  // Each label's width is its first line's, so every one sets on two lines as in the design and the row has room for its rules
  // — "Access 800+ practice / exam questions" on two, not the design's three (2026-10-28, Eric). On one line each, the four
  // run wider than the column.
  //
  // `units` is how wide each glyph's drawing is in Font Awesome's 512-high grid, so every icon gets the same scale and its box ends
  // where its drawing does — and the 12 to the label is the same 12 in all four (2026-10-28, Eric). The certificate's viewBox is
  // 576 wide but its drawing stops at 512, so its box is trimmed to 512.
  // face-grin, not the design's clipboard-list (2026-10-28, Eric; face-smile first).
  { Icon: FaceGrinLight, text: 'Eliminate test anxiety', maxWidth: 73, units: 512, viewWidth: 512 },
  { Icon: ChartLineUpLight, text: 'Track your study progress', maxWidth: 87, units: 512, viewWidth: 512 },
  { Icon: BallotCheckLight, text: 'Access 800+ practice exam questions', maxWidth: 112, units: 384, viewWidth: 384 },
  // The certificate draws the full 512 across and its ribbon hangs 32 below the grid, so at the shared scale it read larger and
  // heavier than the other three; it is drawn at 91.5% — 24 x 25 (2026-10-28, Eric; 88% first).
  { Icon: FileCertificateLight, text: 'Become licensed in a few weeks', maxWidth: 89, units: 512, viewWidth: 576, scale: 0.915 },
]


/* The four steps (2026-11-05, Eric) — the live product pages' How It Works, shortened: each part's contents, its target score, the
   24-hour tip, what Part 1 unlocks, and Step 4. They replaced the three in xcelsolutions.com's home-page words (2026-10-28), which
   ran: 01 Pre-License Education Builds a Solid Foundation, 02 Exam-Focused Prep That Gets You Ready to Pass, 03 Take Unlimited
   Practice Exams — git has their copy. */
const HOW_IT_WORKS: { number: string; title: string; body: string }[] = [
  {
    number: '01',
    title: 'Pre-License Education Builds a Solid Foundation',
    body: 'Keywords, streamlined lessons, short videos, review notes and chapter exams — with Rubi™ for instant answers along the way. Aim for 70% or better on the course exams.',
  },
  {
    number: '02',
    title: 'Exam-Focused Prep That Gets You Ready to Pass',
    body: 'Finishing Part 1 unlocks the Prep Review Course and the exam simulators — the parts students value most. The review keeps only what matters, weighted like the state exam. Aim for 80% or better.',
  },
  {
    number: '03',
    title: 'Take Unlimited Practice Exams',
    body: 'Three simulators, weighted like the state exam, with unlimited retakes — each unlocks the next. Aim for 85% or better, and revisit them at least 24 hours before your exam.',
  },
  {
    number: '04',
    title: 'Pass Your Exam!',
    body: 'Finish all three parts and you’ll know everything you need to pass on your first attempt.',
  },
]

const PAGE: CSSProperties = {
  minHeight: '100vh',
  background: 'var(--color-fixed-light)',
}

/* The personal welcome: a Secondary 200 band, 40 above and below, 240 in from
   each side, its copy behind a 6px brick rule. */
const WELCOME: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  // 24 top, 16 bottom on this page (2026-10-27, Eric's requests: 32 / 32, then 8 and 16 less; the original PDP's 48 / 40).
  padding: '24px 240px 16px',
  background: 'var(--color-secondary-200)',
}

const WELCOME_CONTENT: CSSProperties = {
  flex: '1 0 0',
  minWidth: 1,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  // 4 between the title and its copy (2026-10-14, Eric's request; the
  // design's 12).
  gap: 4,
  position: 'relative',
  // The 6 rule, then 24 to the copy (2026-10-15, Eric's request; the
  // design's 22).
  paddingLeft: 30,
}

const WELCOME_RULE: CSSProperties = {
  position: 'absolute',
  left: 0,
  // Centred on the copy's ink, not its line boxes (2026-10-15, Eric's
  // requests): the title's letters start 2 below the box and the last line's
  // baseline sits 8 above it, so the rule moves up 3 — about 5 of rule beyond
  // the letters at each end, its length unchanged.
  top: -3,
  bottom: 3,
  width: 6,
  borderRadius: 3,
  background: 'var(--color-xcel-brick)',
}

const WELCOME_TITLE: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-e2e-serif)',
  fontWeight: 700,
  fontSize: 30,
  lineHeight: '38px',
  color: 'var(--color-text-primary)',
}

const WELCOME_BODY: CSSProperties = {
  margin: 0,
  // Avenir Roman, its bold runs Heavy (800).
  fontFamily: 'var(--font-e2e-avenir)',
  fontSize: 18,
  lineHeight: 1.5,
  color: 'var(--color-neutral-950)',
  // Lines of about equal length, never a long last line under a short first
  // (2026-10-15, Eric's request) — `useEvenLines` sets the width.
}

/* The course header's top padding — also where the rail starts. */
const COURSE_HEAD_TOP = 56 // 16 more below the welcome band (2026-10-27, Eric; was 40)

/* The course header (Figma 544:2970): 40 down (the design's 32, 8 more — 2026-10-27, Eric), 240 in, 24 to the rule. */
const COURSE_HEAD: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 24, padding: `${COURSE_HEAD_TOP}px 240px 0` }

/* Roboto Slab Bold 45 / 55 in the design — the page's slab serif token (Rockwell, then Roboto Slab) — in XCEL brick. */
/* Between the course title and its intro. */
const COURSE_TITLE_GAP = 2
const COURSE_HEAD_TITLE: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-e2e-serif)',
  fontWeight: 700,
  fontSize: 38, // halfway between the H2's 45 / 55 and an H3's 32 / 40, on both pages (2026-10-29, Eric)
  lineHeight: '48px',
  color: 'var(--color-xcel-brick)',
}


/* The rail and the gutter beside it (2026-10-27, Eric: the left column 42 wider and the gutter 48 — the gutter's 32 back
   plus 10 off the rail; were 350 and 80). */
const RAIL_W = 340
const RAIL_GUTTER = 48

/* The details' top padding: 24 on this page (2026-10-27, Eric; the original's 40). */
const DETAILS_TOP = 24

/* THE RIGHT RAIL: 240 in from the right, beside the details, from their first line down
   to the details' end. */
const RAIL: CSSProperties = {
  position: 'absolute',
  // Level with the course title's top (2026-10-27, Eric): COURSE_HEAD's 40 top padding. Only where the rail starts —
  // RAIL_STICKY still pins it as before.
  top: COURSE_HEAD_TOP,
  // The rail stops 40 above the footer (2026-10-15, Eric's request).
  bottom: 40,
  // The text's own column, 32 in from each side of the old 340 (2026-10-29, Eric: its modules' side padding gone, the rail pushed
  // over to keep the text where it was). RAIL_W stays 340 for the column and the gutter the rest of the page measures by.
  right: 240 + 32,
  width: RAIL_W - 64,
  zIndex: 1,
}

/* What rides it: sticks 24 below the pinned partner header (2026-10-15,
   Eric's requests: 40, then 60 from the window's top, before the header was
   pinned over it). */
const RAIL_STICKY: CSSProperties = {
  position: 'sticky',
  top: PARTNER_HEADER_HEIGHT + 24,
  display: 'flex',
  flexDirection: 'column',
  gap: 24,
}

/* The rail's boxes, 24 apart (the price card moved into the package cards, 2026-10-27). */
/* No widowed words (2026-10-15, Eric's request): the last two words are
   joined by a no-break space, so a wrap always carries two words down. */
function noWidow(text: string): string {
  const i = text.lastIndexOf(' ')
  return i > 0 && text.indexOf(' ') !== i ? `${text.slice(0, i)}\u00a0${text.slice(i + 1)}` : text
}

/* At a Glance (was Training Specs) — the course facts, label then value. */
const TRAINING_SPECS: [string, string][] = [
  ['Format:', 'Online Self-Paced'],
  ['Education Type:', 'Pre-licensing Education'],
  ['Line of Authority:', 'Life and Health'],
  ['Language:', 'English'],
  ['Credit Hours:', '60'],
]

/* What to Expect as the three points below (true), or as one paragraph (false, 2026-11-12, Eric). The points are kept for later. */
const EXPECT_AS_POINTS = false
/* What to Expect, as three points (Figma 432:3165). */
const WHAT_TO_EXPECT: [string, string][] = [
  ['Online and Self-paced', "Study when and where you'd like."],
  ['Computer, Tablet, Smartphone', 'All you need is a device with internet access.'],
  ['Pass in 2 weeks or less!', 'Our 3-part training program will prepare you to pass fast!'],
]

const SIDE_BOXES: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 24,
}

/* What to Expect and Regulatory Information: the price card's 10 corners, no
   stroke, Secondary 100 (the Invited banner's 200 at first), 32 in; titles
   18 / 22, copy 16 / 22. */
const SIDE_BOX: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  // 18 below the header: 10, then 8 more (2026-10-15, Eric).
  gap: 18,
  // 32 in (2026-10-15, Eric's requests: 24, then 8 more).
  padding: 32,
  borderRadius: 10,
  // Secondary 100, a level lighter than the banner's 200 (2026-10-15, Eric).
  background: 'var(--color-secondary-100)',
}





/* The solid brick Purchase buttons a weight up — Heavy, Avenir's next weight after Medium (2026-10-29, Eric). The outlined ones stay Medium. */
const SOLID_BUY_WEIGHT: CSSProperties = { fontWeight: 800 }
const ADD_TO_CART: CSSProperties = {
  height: 55,
  borderRadius: 5,
  /* ⚠ THE CLASS OWNS THIS — an inline fill would outrank the stylesheet
     and the hover would never fire. See `inviteFlow.css`. */
  borderWidth: 1,
  borderStyle: 'solid',
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 500,
  fontSize: 18,
  lineHeight: '24.59px',
  cursor: 'pointer',
}

/* The course details: 40 below the band, 240 in, a 640 column. Sections 40
   apart, each title 15 above its copy, paragraphs 20 apart (the design's). */
// 24 above on this page (2026-10-27, Eric; the original's 40), 40 below.
const DETAILS: CSSProperties = { padding: `${DETAILS_TOP}px 240px 40px` }


const SECTION: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 15 }

const SECTION_TITLE: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-e2e-serif)',
  fontWeight: 700,
  fontSize: 28,
  lineHeight: '36px',
  color: 'var(--color-text-primary)',
}

/* The side boxes' titles: the section serif at 18 / 22 (2026-10-15, Eric:
   14, 16, then 18). */
/* A box's contents without the box — the two in SIDE_BOX_PAIR. */
const SIDE_SECTION: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 14 } // 14 under each heading (2026-10-28, Eric; was 18)

/* The shared frame: 32 either side of the rule, as at its edges. */
// White with the state fee card's 1px #DDD edge (2026-10-27, Eric; was Secondary 100).
// No edge now (2026-10-27, Eric).
// …and no top or bottom padding (2026-10-27, Eric); 32 at the sides still.
// No side padding (2026-10-29, Eric) — the rail narrows by the 64 instead (RAIL), so the text stays where it was.
const SIDE_BOX_PAIR: CSSProperties = { ...SIDE_BOX, gap: 32, background: 'var(--color-fixed-light)', padding: 0 }

const SIDE_RULE: CSSProperties = {
  margin: 0,
  height: 1,
  border: 'none',
  // Secondary 300 (2026-10-15, Eric; first 200).
  background: 'var(--color-secondary-300)',
}


// 20 on 24 (2026-10-15, Eric's request: 2 up from 18/22).
// The three-column Other Course Information (OTHER_INFO, OTHER_INFO_GROUND, OTHER_INFO_HR) gave way to CourseInfoTabs on 2026-11-06.
// A "Secondary 250" — halfway between 200 and 300, which the palette has no token for (2026-10-29, Eric).
const SECONDARY_250 = 'color-mix(in srgb, var(--color-secondary-200), var(--color-secondary-300))'
const SIDE_TITLE: CSSProperties = { ...SECTION_TITLE, fontSize: 20, lineHeight: '24px' }


const BODY: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-e2e-avenir)',
  fontSize: 18,
  lineHeight: '27px',
  color: 'var(--color-text-primary)',
  // No one-word last lines in running copy (2026-10-15, Eric's request).
  textWrap: 'pretty',
}

/* The side boxes' copy: 16 / 22 (2026-10-15, Eric's requests). */
// 15 on 21 in every rail box (2026-10-15, Eric's request; was 16/22).
/* THE THREE PARTS — xcelsolutions.com's (2026-10-28, Eric): each a row, the number 31 wide and 23 clear of its title; the slab
   serif for both; the copy in grey, 15 under its title; 30 under the copy, a 1 #DDD rule, 30 to the next
   part. The last has no rule. */
// A rule over the first part too, 38 above it like the rules between parts (2026-10-28, Eric).
// The training program's rules are a step lighter than the cards' #DDD: Neutral 100, #ECECEC (2026-10-28, Eric).
const STEPS: CSSProperties = {
  margin: 0,
  padding: 0,
  paddingTop: 30, // 8 less (2026-11-12, Eric; was 38)
  borderTop: '1px solid var(--color-neutral-100)',
  listStyle: 'none',
}
const STEP: CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: 23,
  paddingBottom: 22, // 8 less (2026-11-12, Eric; was 30)
  marginBottom: 30, // 30 under the rule (2026-11-12, Eric: 8 less; 38 since 2026-10-28, the site's 30)
  borderBottom: '1px solid var(--color-neutral-100)',
}
const STEP_LAST: CSSProperties = { marginBottom: 0 } // keeps its rule underneath now (2026-10-29, Eric; was none)
// Number and title in the rail's heading size, 20 / 24 (2026-10-28, Eric; the site's 28 / 34); the copy back in BODY's 18 / 27.
const STEP_NUMBER: CSSProperties = { ...SIDE_TITLE, flex: 'none', color: 'var(--color-xcel-brick)' }
const STEP_TITLE: CSSProperties = SIDE_TITLE
/* Step 4's icon: the numbers' brick, 20 tall centred on the title's 24 line, in a box as wide as a two-digit number (25.2) so its
   title starts where 01–03's do (2026-11-05, Eric). */
// 4 higher than centred (same day, Eric's requests: up 7, then back down 3) — marginTop -2, from 2.
const STEP_ICON: CSSProperties = { flex: 'none', width: 25.2, height: 20, marginTop: -2, color: 'var(--color-xcel-brick)' }
const STEP_BODY: CSSProperties = { ...BODY, fontSize: 16, lineHeight: '24px', marginTop: 7, color: 'var(--color-text-secondary)' } // 16 / 24 (2026-11-12, Eric; BODY's 18 / 27) // 7 under the title (2026-10-28, Eric: 11, then 4 less; the site's 15)

/* Figma 558:3578, then opened up (2026-10-28, Eric): no fills, a 1 #DDD rule over the row like the one under it, and a 1 rule
   between the four (the outer ends flush with the column). Each 8 / 16 in; a Font Awesome icon (34 Thin in the design) in the
   darker brick (Primary 600, #7B1618), 12 from its label in Avenir Medium 11 / 14. */
// Each benefit as wide as its content, no padding; the row spreads them with the rules between (2026-10-28, Eric).
const BENEFITS: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  margin: 0,
  padding: 0,
  paddingTop: 15, // the section's gap, as below the row
  borderTop: '1px solid var(--color-neutral-100)',
  listStyle: 'none',
}
const BENEFIT: CSSProperties = { flex: 'none', display: 'flex', alignItems: 'center', gap: 12 }
const BENEFIT_RULE: CSSProperties = { flex: 'none', width: 1, alignSelf: 'stretch', background: 'var(--color-neutral-100)' }
// A 34 square, as Font Awesome sizes a glyph (1em). A 34 x 52 box fitted every icon to whichever side ran out first, so the narrow
// 384-wide clipboard and ballot drew 45 tall beside a 34 chart and a 30 certificate (2026-10-28).
// 26 high — the design's 34, 15% smaller, then 10% more (2026-10-28, Eric) — in Font Awesome Light, a step up from the design's
// Thin; each icon's width follows its drawing (BENEFIT_TILES). Overflow shows,
// as Font Awesome's does, so a glyph that runs past its grid (the certificate's ribbon) is not clipped.
const BENEFIT_ICON_SIZE = 26
const BENEFIT_ICON: CSSProperties = {
  flex: 'none',
  height: BENEFIT_ICON_SIZE,
  overflow: 'visible',
  color: 'color-mix(in srgb, var(--color-xcel-brick) 80%, black)', // #7B1618
}
const BENEFIT_TEXT: CSSProperties = {
  // 2 lower against its icon (2026-10-28, Eric: 3, then 1 back) — nudged, so the row's height and centring are untouched.
  position: 'relative',
  top: 2,
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 800, // Heavy, a step up from Medium — Avenir has nothing between (2026-10-28, Eric)
  fontSize: 11,
  lineHeight: '14px',
  color: 'var(--color-text-primary)',
}

/* A section's subhead: the course intro's own type — BODY, 18 / 27 Avenir (2026-10-28, Eric; was 20 / 30 Medium) — its two lines 8
   apart. */
const SUBHEAD: CSSProperties = { ...BODY, display: 'flex', flexDirection: 'column', gap: 8, marginTop: -4, paddingBottom: 12 } // 12 more to the steps (2026-10-28, Eric: 8, 8, 4, then 8 less); 11 under its heading (the section's 15, less 8, then 4 back)

const SIDE_BODY: CSSProperties = { ...BODY, fontSize: 15, lineHeight: '21px' }


/* What You'll Learn: a plain disc list in the body type. */
const LEARN_LIST: CSSProperties = {
  ...BODY,
  margin: 0,
  paddingLeft: 22,
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
  listStyle: 'disc',
}

/* The same list in the rail: its 15 / 21 body, the disc 18 in, the At a Glance rows' 8 apart. */
// Plain wrapping, not BODY's `pretty`: a lone last word is fine here (2026-10-28, Eric) — `pretty` was pulling a second word down
// and breaking the items early.
const SIDE_LEARN_LIST: CSSProperties = { ...LEARN_LIST, ...SIDE_BODY, paddingLeft: 18, gap: 8, textWrap: 'wrap', listStyle: 'none' }
// The disc's stand-in (2026-10-30, Eric): an 8 square with 3 corners in Secondary 500 (5 with 3, then 6 with 2), centred on the
// first line — 6.5 down its 21; 8 from the text. It was a 3 × 13 stroke, round-ended, cap top to baseline (brick, then Secondary
// 200, 400, 500).
const LEARN_STROKE: CSSProperties = {
  position: 'absolute',
  left: -17, // 9 from the text (2026-10-30, Eric; was 8)
  top: 5.5, // 1 above the line's centre (2026-10-30, Eric)
  width: 8,
  height: 8,
  borderRadius: 2, // (2026-10-30, Eric; was 3)
  background: 'var(--color-secondary-400)', // one lighter (2026-10-30, Eric; was 500)
}


/* Each heading, 3 to its checked line, 15 to the next heading; the intro
   line 20 above the first. */



const LINK: CSSProperties = {
  padding: 0,
  // Left-aligned when it wraps (a button centres its lines by default).
  textAlign: 'left',
  border: 'none',
  background: 'none',
  // 14 / 18 (2026-10-28, Eric; was the rail's 15 / 21 by inheritance, then 13 / 18) — longhands, so nothing here is reset by a
  // `font` shorthand.
  fontFamily: 'inherit',
  fontSize: 14,
  lineHeight: '18px',
  // Avenir Heavy, the next face up from Medium — Avenir has no 600 or 700, so those draw Heavy anyway (2026-10-28, Eric; was 500).
  fontWeight: 800,
  // No underline at rest (2026-10-28, Eric) — the class's hover underline still shows, as nothing inline outranks it.
  cursor: 'pointer',
}

/* The angle-right after each of the rail's links (2026-10-28, Eric): 15, the size of Change state or line's angle-down, its drawing 4
   clear of the text and centred on it — the drawing is 6.6 wide in a 15 square, so most of the square is air (measured). */
const LINK_CHEVRON: CSSProperties = { marginLeft: -0.65, verticalAlign: '-3px' }

/* The packages heading's Change state or line — LINK, now that LINK itself has no underline (2026-10-28, Eric). */
const PLAIN_LINK: CSSProperties = LINK

/* The footer: a 2px #666 rule on top; 40 above the logo and the column
   headings, 240 in each side; the legal bar 284 down. */
const FOOTER: CSSProperties = {
  borderTop: '2px solid var(--color-e2e-footer-rule)',
  background: 'var(--color-fixed-light)',
}

const FOOTER_MAIN: CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  height: 284,
  boxSizing: 'border-box',
  padding: '40px 240px 0',
}

/* The logo's 214 plus the 140 to the first column. */
const FOOTER_BRAND: CSSProperties = {
  width: 354.14,
  flex: 'none',
  display: 'flex',
  flexDirection: 'column',
  gap: 20,
}

const FOOTER_LOGO: CSSProperties = { display: 'block', width: 214.14, height: 78.57, objectFit: 'contain' }

const SOCIAL: CSSProperties = { listStyle: 'none', margin: 0, padding: 0, display: 'flex', gap: 15 }

const FOOTER_COLUMN: CSSProperties = {
  flex: 'none',
  display: 'flex',
  flexDirection: 'column',
  gap: 21,
  fontFamily: 'var(--font-e2e-avenir)',
  fontSize: 18,
  lineHeight: '27px',
  color: 'var(--color-text-primary)',
}

const FOOTER_HEADING: CSSProperties = { margin: 0, fontWeight: 800, textTransform: 'uppercase' }

const FOOTER_LINKS: CSSProperties = {
  listStyle: 'none',
  margin: 0,
  padding: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  whiteSpace: 'nowrap',
}

/* 61 tall in the link blue; the row 20 down and 184 in, items 50 apart. */
const LEGAL_BAR: CSSProperties = {
  height: 61,
  boxSizing: 'border-box',
  padding: '20px 184px 0',
  background: 'var(--color-e2e-footer-bar)',
}

const LEGAL_LINKS: CSSProperties = {
  listStyle: 'none',
  margin: 0,
  padding: 0,
  display: 'flex',
  gap: 50,
  fontFamily: 'var(--font-e2e-avenir)',
  fontSize: 14,
  lineHeight: '21px',
  color: 'var(--color-fixed-light)',
  whiteSpace: 'nowrap',
}

/* THE PACKAGE CARDS AND THE SHARED SECTIONS (2026-10-27). */

/* The main column beside the rail: everything left of its 350 and an 80 gap. */
// 40 between the packages and the shared frame (2026-10-27, Eric; was 56).
const WIDE_COLUMN: CSSProperties = { width: `calc(100% - ${RAIL_W}px - ${RAIL_GUTTER}px)`, display: 'flex', flexDirection: 'column', gap: 0 } // no gap under the packages (2026-10-27, Eric); the details' own 40 padding is the space now

/* Two cards side by side, wrapping to one column when narrow. */
/* Figma 544:3250: both packages on one Secondary 100 ground, 32 in, 10 corners, the columns 40 apart. */
/* The single page's card laid across — title left, price over Purchase right (2026-10-28, Eric). Off since 2026-10-29: the single
   page wears the multi page's Premier card, at its multi size. true brings the across card back. */
const SINGLE_ACROSS = false
/* The single page's course head: the title, the package on its right with its badge on top, and the intro across the full width
   under both (2026-10-29, Eric). The package as wide as its Purchase, which fits its label, no padding either side (2026-10-29, Eric; 270, then 222), 32 past a
   Secondary 250 rule — so the rule sits further right and the title widens. */
const HEAD_WITH_PACKAGE: CSSProperties = { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', alignItems: 'start', columnGap: 72, rowGap: 24 } // 72 to the box, enough to set the title in 3 lines (2026-10-29, Eric; was 32)
const HEAD_PACKAGE: CSSProperties = {
  gridColumn: 2,
  gridRow: 1,
  alignSelf: 'center', // its own height, centred on the title (2026-10-29, Eric), so the rule runs the panel's full height (2026-10-29, Eric; was to the title's baseline)
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'stretch',
  // A rounded box in place of the rule (2026-10-29, Eric): the cards' 1 outline and 10 corners, 32 at the sides, 16 at the bottom, none
  // on top, so the badge hangs from its top edge.
  paddingTop: 0,
  paddingRight: 32, // 32 at the sides (2026-10-29, Eric; was 24)
  paddingBottom: 16, // 16 under the Purchase (2026-10-29, Eric; was 24)
  paddingLeft: 32,
  borderRadius: 10,
  boxShadow: 'inset 0 0 0 1px var(--color-e2e-card-outline)',
}
/* Copy B of the single head (2026-10-29, Eric) — the design bar's Single head picks A, B or C (pdp-single-head). */
const HEAD_WITH_PACKAGE_B: CSSProperties = { display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 16 }
// 10 nearer the title (2026-10-29, Eric).
const HEAD_PACKAGE_B: CSSProperties = { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', marginTop: -10 }
/* Copy C (2026-10-29, Eric) — B's, to start; change these to compare. */
// C (2026-10-29, Eric): the pill across, then the title with the package far right beside it, then the intro across.
const HEAD_WITH_PACKAGE_C: CSSProperties = { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto auto', alignItems: 'center', columnGap: 32, rowGap: 16 }
// At the row's foot with the title, then lifted 17 — the title's last baseline above its line box's bottom — so the Purchase's
// bottom edge sits on "Package"'s baseline (2026-10-29, Eric; was centred on the title). Lifted by position, not margin, so the
// row keeps its height and the title stays put.
const HEAD_PACKAGE_C: CSSProperties = { ...HEAD_PACKAGE_B, justifySelf: 'end', alignSelf: 'end', position: 'relative', top: -17 }
/* Figma 573:3972: 2 top and bottom and 2 again round the row; Avenir Medium 14. */
const PACKAGE_STRIP_C: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  paddingTop: 2,
  paddingBottom: 10, // 8 more under it (2026-10-29, Eric; was 2)
  // No hairlines above and below (2026-10-29, Eric; the design's Secondary 300 pair).
}
// Over D's price: centred, and 12 under it to clear the price row's 8 lift with 4 to spare. Raised 20.5 on its own so its
// baseline is "Includes our Pass Guarantee"'s, across the rule (2026-10-29, Eric; measured).
const PACKAGE_LABEL_D: CSSProperties = { alignSelf: 'center', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 12, position: 'relative', top: -20.5, color: 'var(--color-text-primary)' }
const PACKAGE_STRIP_ROW_C: CSSProperties = { display: 'flex', alignItems: 'center', gap: 10, paddingTop: 2, paddingBottom: 2 }
// One line at its own width — the design's fixed 148 wraps it in our Avenir.
const PACKAGE_STRIP_LABEL_C: CSSProperties = {
  position: 'relative',
  top: 1, // 1 lower (2026-10-29, Eric)
  whiteSpace: 'nowrap',
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 500,
  fontSize: 14,
  lineHeight: '14px',
  letterSpacing: 1.4,
  textTransform: 'uppercase',
  color: 'var(--color-text-primary)',
}
const PACKAGE_STRIP_RULE_C: CSSProperties = { alignSelf: 'stretch', width: 1, background: 'var(--color-secondary-300)' }
const PACKAGE_STRIP_GUARANTEE_C: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 5,
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 500,
  fontSize: 15, // 1 up (2026-10-29, Eric; the design's 14)
  lineHeight: '12px',
  whiteSpace: 'nowrap',
  color: 'var(--color-xcel-brick)',
}
// The rule's own column between the title and the package, down both rows; its foot lifted 17 like the package's, to the
// Purchase's bottom edge.
// 8 left of the gap's middle (2026-10-29, Eric), the title and package staying put.
const HEAD_RULE_C: CSSProperties = { gridColumn: 2, gridRow: '1 / 3', alignSelf: 'stretch', width: 1, marginBottom: 17, position: 'relative', left: -8, background: SECONDARY_250 }
/* Copy D (2026-10-29, Eric) — C's, to start; Single head's D. */
// Copy D above the multi page's own head — off (2026-10-30, Eric: "hide this"); true shows it again.
const D_ON_MULTI = false
// No pinned cards, top tray or bottom tray, whatever pdp-course-cards holds (2026-10-30, Eric).
const CARD_TRAYS_OFF: boolean = true
// Single head E: the multi page's Premier card, its width there (2026-10-30, Eric).
// 8 less above it (2026-10-30, Eric; was 8).
const HEAD_CARD_E: CSSProperties = { width: 358, marginTop: 0, alignItems: 'stretch' }
const HEAD_WITH_PACKAGE_D: CSSProperties = { ...HEAD_WITH_PACKAGE_C }
// The packages' column, the row's full height so PASS GUARANTEE sits at the rule's foot (2026-10-29, Eric).
const HEAD_PACKAGE_D: CSSProperties = { gridColumn: 3, gridRow: 1, alignSelf: 'stretch', justifySelf: 'end', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }
const PREMIER_TILE_D: CSSProperties = { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', marginBottom: 16 }
// Between Standard and Premier: a 1 Secondary 250 rule, 32 above it (2026-10-29, Eric; 16, then 8 more, then 8 more); PASS GUARANTEE hangs
// from it.
const PACKAGE_DIVIDE_D: CSSProperties = { marginTop: 32, borderTop: `1px solid ${SECONDARY_250}` }
// The title and its intro, in the first column, from the top. 8 between them (2026-10-29, Eric; 24, then 16 less).
const HEAD_TEXT_D: CSSProperties = { gridColumn: 1, gridRow: 1, alignSelf: 'start', display: 'flex', flexDirection: 'column', gap: 8 }
// Its foot at Purchase Premier's bottom edge (2026-10-29, Eric). 32 from the package options, 40 from the title (2026-10-29, Eric; 24, then 8 more; C's is 24 from the title, 40 from the options).
const HEAD_RULE_D: CSSProperties = { ...HEAD_RULE_C, gridRow: 1, marginBottom: 16, left: 8, marginRight: 8 }
// D's Standard tile on the multi page, at the column's top.
const STANDARD_TILE_D: CSSProperties = { display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }
const PACKAGE_GRID: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
  // The two cards side by side; they pin (the comparison table is the ground's next piece now).
  // Pinned, the cards widen: 24 at the sides like the frame's bottom, and 24 between them (2026-10-28, Eric). On the page, 32 and
  // 32, in line with the comparison below.
  columnGap: 24, // pinned too (2026-10-28, Eric; was 40, then 32 / 24, then 24 / 16)
  rowGap: 32,
  alignItems: 'start',
  paddingRight: pinLerp(32, 24, 'p'),
  paddingLeft: pinLerp(32, 24, 'p'),
  position: 'sticky',
  zIndex: 2,
}


/* The packages heading and its links on one baseline, the links right-aligned; 4 above, 16 below (the heading's own were). */
const PACKAGES_HEAD_ROW: CSSProperties = {
  display: 'flex',
  alignItems: 'baseline',
  justifyContent: 'space-between',
  gap: 16,
  paddingTop: 4,
  paddingBottom: 16,
}

/* The state / line selector (Figma 558:3600): the label in Avenir Heavy 13 / 21, then two white 35-high selects, a 0.5 Neutral 400
   edge and 4 corners, Avenir Medium 12, a 16 solid angle-down in brick 16 in from the right; 16 between, left-aligned, 16 to the cards. */
const CHANGE_SLIDE: CSSProperties = { display: 'grid', transition: 'grid-template-rows 0.3s ease' }
// The label over the two selects, 6 above them (2026-10-28, Eric; the design sets it beside them), all left-aligned with the heading.
const CHANGE_ROW: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: 6,
  paddingTop: 12, // 4 more over the label (2026-10-28, Eric)
  paddingBottom: 8, // (2026-10-28, Eric; was 24, then 16)
  // No fill and no side padding — a 1 #DDD rule above it only, square, flush with the column (2026-10-28, Eric; was a tinted, then
  // outlined, 10-cornered box, then ruled above and below) — and 16 clear of the cards under it.
  borderTop: '1px solid var(--color-e2e-card-outline)',
  marginBottom: 16,
}
const CHANGE_COLUMN: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }
const CHANGE_LABEL: CSSProperties = {
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 400, // regular (2026-10-28, Eric; the design's Heavy)
  fontSize: 13,
  lineHeight: '21px',
  color: 'var(--color-text-primary)',
  whiteSpace: 'nowrap',
}
// Two equal columns, each as wide as the wider select — the state select takes the line of authority's width (2026-10-28, Eric).
const CHANGE_FIELDS: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }
const CHANGE_FIELD: CSSProperties = { position: 'relative', display: 'flex' }
const CHANGE_SELECT: CSSProperties = {
  appearance: 'none',
  width: '100%',
  height: 35,
  margin: 0,
  paddingTop: 1,
  paddingRight: 44, // 16 + the chevron's 16 + 12
  paddingBottom: 0,
  paddingLeft: 16,
  borderWidth: 0.5,
  borderStyle: 'solid',
  // The edge's colour is .cre-e2e-select's (inviteFlow.css): Neutral 400, two steps darker on focus.
  borderRadius: 4,
  background: 'var(--color-fixed-light)',
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 500,
  fontSize: 12,
  lineHeight: '14px',
  color: 'var(--color-text-primary)',
  cursor: 'pointer',
}
const CHANGE_CHEVRON: CSSProperties = {
  position: 'absolute',
  right: 16,
  top: '50%',
  transform: 'translateY(-50%)',
  color: 'var(--color-xcel-brick)',
  pointerEvents: 'none',
}

/* The ground the heading, cards and grid sit on, in three pieces (the pin): 32 in (24 on top), 10 corners. The heading's and the
   cards' fill is the fade, set inline. */
/* THE PACKAGES GROUND (2026-10-29, Eric): for a while no fill and a 1 Secondary 200 outline instead of the tan fade; now a flat
   Secondary 100 fill and no outline. */
// Filled again, Secondary 100 (2026-10-29, Eric: half, then all of it) — and no edge now, the fill alone (GROUND_EDGE unused).
const GROUND_FILL = 'var(--color-secondary-100)'
const PACKAGE_GROUND_HEAD: CSSProperties = {
  paddingTop: 24, // 8 less than the sides, above the heading (2026-10-27, Eric)
  paddingRight: 32,
  paddingLeft: 32,
  borderTopLeftRadius: 10,
  borderTopRightRadius: 10,
  background: GROUND_FILL,
}
// Multi, "Select package:" and the two cards off the tan, on the white with the title (2026-10-30, Eric). The pinned frame is unchanged.
const CARDS_ON_WHITE = true
// 24 from the subhead to "Select package:" (2026-10-30, Eric: 40 less than the 52 it had, then 8 more, then 4 — no padding, and 4 into the main's 24).
const OFF_GROUND: CSSProperties = { background: 'transparent', borderTopLeftRadius: 0, borderTopRightRadius: 0, paddingTop: 0, marginTop: -4, paddingRight: 0, paddingLeft: 0 }
// The cards flush with the comparison frame's sides on the page (2026-10-30, Eric); pinned, 24 in as before.
const CARDS_FLUSH: CSSProperties = { paddingRight: pinLerp(0, 24, 'p'), paddingLeft: pinLerp(0, 24, 'p') }
const FOOT_ALONE: CSSProperties = { marginTop: 32, borderTopLeftRadius: 10, borderTopRightRadius: 10 }
const PACKAGE_GROUND_FOOT: CSSProperties = {
  paddingTop: 32,
  paddingRight: 32,
  paddingBottom: 32,
  paddingLeft: 32,
  borderBottomLeftRadius: 10,
  borderBottomRightRadius: 10,
  background: GROUND_FILL,
}

/* The cards pin this far under the top of the browser (2026-10-27, Eric). */
const CARDS_PIN_GAP = 40
/* Pinned, the ground's tan behind the cards — its fade and its 10 corners — from the browser's top (set inline) to 8 under
   the cards (2026-10-27, Eric; was the page's white, to 16 under them). Behind the cards, over the cards' own fill. */
const PIN_BACKDROP: CSSProperties = {
  position: 'absolute',
  // The column's full width, condensed too (2026-10-27, Eric; it came in 8 a side) — 32 either side of the cards, 24 below.
  left: 0,
  right: 0,
  bottom: pinLerp(-8, -24, 'p'), // 8 under the cards (2026-10-27, Eric)
  zIndex: -1,
  borderRadius: '0 0 10px 10px',
  background: 'linear-gradient(to bottom, var(--color-secondary-200), var(--color-secondary-100))',
  // No shadow: the left, right and bottom edges feather out over 15 instead (2026-10-28, Eric; was a bottom-edge shadow, then 20). The
  // two masks intersect, so a corner fades both ways.
  maskImage:
    'linear-gradient(to right, transparent, #000 var(--tray-side-feather, 0px), #000 calc(100% - var(--tray-side-feather, 0px)), transparent), linear-gradient(to bottom, #000 calc(100% - 15px), transparent)',
  maskComposite: 'intersect',
  // ⚠ NO TRANSITION. The cards' own piece of the ground switches off the instant they pin (PIN_LAYER), so a fade-in here left
  // 150ms with neither layer fully there — the tray's background blinked as it appeared (2026-10-28, Eric).
  opacity: 'var(--pinned, 0)',
  pointerEvents: 'none',
}
/* A layer behind the cards, inside their sticky row. */
const PIN_LAYER: CSSProperties = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: -1, pointerEvents: 'none' }
/* The tray's feathered edge, at its widest. */
const TRAY_FEATHER = 15
/* The scroll over which the comparison's tan fades once it is up past the tray. */
const FOOT_FADE = 80 // (2026-10-28, Eric; was 40)
/* The scroll over which pinned cards condense. */
const PIN_CONDENSE = 160

/* The Top Mini Card Tray (2026-10-28, Eric): a zero-height row stuck at the browser's top (set inline), over the page's pinned header but
   under the browser chrome; the clip under it hides the tray until it slides down. */
const TOP_TRAY_PIN: CSSProperties = { position: 'sticky', zIndex: 20, height: 0 }
const TOP_TRAY_CLIP: CSSProperties = { position: 'absolute', top: 0, right: 0, left: 0, overflow: 'hidden', paddingBottom: 12, pointerEvents: 'none' }
/* The bottom tray's row and clip: the top's, turned over — stuck to the browser's bottom, the clip's room for the shadow above. */
const BOTTOM_TRAY_PIN: CSSProperties = { position: 'sticky', bottom: 0, zIndex: 20, height: 0 }
const BOTTOM_TRAY_CLIP: CSSProperties = { position: 'absolute', right: 0, bottom: 0, left: 0, overflow: 'hidden', paddingTop: 12, pointerEvents: 'none' }
// Its shadow cast up, onto the page above it.
const BOTTOM_TRAY: CSSProperties = { boxShadow: '0 -6px 10px -8px rgb(0 0 0 / 0.3)' }
/* Figma 560:3783: the browser’s full width (in Secondary 100 now; the design’s 200), 16 above and below, the two cards 552 wide and 24 apart, centred. */
const TOP_TRAY: CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'stretch',
  gap: 24,
  paddingTop: 12, // 12 above (2026-10-28, Eric: 8, then 4 more; the design's 16)
  paddingRight: 24,
  paddingBottom: 16,
  paddingLeft: 24,
  // The packages ground's fade flipped, Secondary 100 at the top to 200 at the bottom (2026-10-28, Eric; was 200 to 100, then flat 100,
  // the design's flat 200).
  background: 'linear-gradient(to bottom, var(--color-secondary-100), var(--color-secondary-200))',
  boxShadow: '0 6px 10px -8px rgb(0 0 0 / 0.3)', // 30% (2026-10-28, Eric; was 20)
  transition: 'transform 0.3s ease',
  pointerEvents: 'auto',
}

/* Figma 560:3858 (2026-10-28, Eric): each card as wide as its content — the 244 title, 26, the price — not 552. */
const MINI_CARD: CSSProperties = {
  position: 'relative',
  flex: 'none',
  overflow: 'hidden',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  borderRadius: 10,
  background: 'color-mix(in srgb, var(--color-fixed-light) 60%, transparent)', // 60% white at rest (2026-10-28, Eric; the design's 40)
  cursor: 'pointer',
}
// Picked, the page's selected card's ring and shadow (OPTION_ON — 2026-10-28, Eric; was the design's 2 brick edge): the shadow on the
// card, the rings on its edge layer, over the tab.
const MINI_CARD_ON: CSSProperties = { background: 'var(--color-fixed-light)', boxShadow: '0 4px 8px -2px rgb(0 0 0 / 0.3)' }
const MINI_EDGE: CSSProperties = {
  position: 'absolute',
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  borderRadius: 10,
  boxShadow: 'inset 0 0 0 1px var(--color-e2e-card-outline)',
  pointerEvents: 'none',
}
const MINI_EDGE_ON: CSSProperties = { boxShadow: 'inset 0 0 0 1px var(--color-e2e-card-outline), inset 0 0 0 7px var(--color-secondary-200)' }
/* The tab: Secondary 200, an 8 corner bottom right, 25 tall; Premier's brick badge 148 wide at its left. */
const MINI_TAB: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  height: 21, // 11 / 13 of the design's 25, with the type (2026-10-29, Eric)
  paddingRight: 16,
  borderBottomRightRadius: 8,
  background: 'var(--color-secondary-200)',
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 800,
  fontSize: 11, // every card's eyebrow 11 (2026-10-29, Eric; the design's 13)
  textTransform: 'uppercase',
  whiteSpace: 'nowrap',
}
const MINI_BADGE: CSSProperties = {
  alignSelf: 'stretch',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 125, // 11 / 13 of the design's 148, with the type (2026-10-29, Eric)
  paddingTop: 3, // 1 lower than centred (2026-10-28, Eric: 1 down, 1 more, then 1 back up on 10-29; centred, 2 moves it 1)
  background: 'var(--color-xcel-brick)',
  color: 'var(--color-fixed-light)',
}
/* The multi-product card's badge alone, centred on its top edge (2026-10-29, Eric; top left, then top right): the tab's type
   and the badge's brick, both bottom corners 8. */
const CORNER_BADGE: CSSProperties = {
  ...MINI_TAB,
  ...MINI_BADGE,
  position: 'absolute',
  top: 0,
  left: '50%',
  transform: 'translateX(-50%)',
  // Fit to its text, 16 either side; the text 1 higher (2026-10-30, Eric; was 125 wide, 3 over the text).
  width: 'auto',
  paddingRight: 16,
  paddingLeft: 16,
  paddingTop: 1,
  borderBottomRightRadius: 8,
  borderBottomLeftRadius: 8,
  color: 'var(--color-fixed-light)',
}
/* The single page's badge, in the flow at the ground's top-left (2026-10-29, Eric). */
const TOP_BADGE: CSSProperties = { ...CORNER_BADGE, position: 'static', transform: 'none', display: 'inline-flex' }
const MINI_TAB_LABEL: CSSProperties = { paddingTop: 5, // 1 lower (2026-10-28, Eric; was 3 — centred, 2 more moves it 1)
  paddingLeft: 16, color: 'var(--color-xcel-brick)' }
/* Figma 560:3858: the title and the price centred on each other, 26 apart; 16 under them, 20 either side. */
const MINI_BODY: CSSProperties = {
  alignSelf: 'stretch',
  display: 'flex',
  alignItems: 'center',
  gap: 26,
  paddingRight: 20,
  paddingBottom: 16,
  paddingLeft: 20,
}
// 204 wide, 10 down from the row's centre line — "Pre-licensing" kept whole, so it breaks before it as the design does. 40 nearer
// the price (2026-10-29, Eric; the design's 244 left 78 between the title's text and the price).
const MINI_TITLE: CSSProperties = {
  position: 'relative',
  top: 4, // 4 lower (2026-10-29, Eric), moved like the price
  flex: 'none',
  width: 204,
  paddingTop: 10,
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 800,
  fontSize: 18,
  lineHeight: '24px',
  color: 'var(--color-text-primary)',
}
// 4 higher (2026-10-29, Eric: 8, then 4 back) — moved, not resized, so the card keeps its height.
const MINI_PRICE_COLUMN: CSSProperties = { position: 'relative', top: -4, flex: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 } // 6 less to the button (2026-10-29, Eric; the design's 8)
const MINI_PRICES: CSSProperties = { display: 'flex', alignItems: 'baseline', gap: 6, whiteSpace: 'nowrap' }
const MINI_PRICE: CSSProperties = { fontFamily: 'var(--font-e2e-avenir)', fontWeight: 500, fontSize: 22, lineHeight: '26px', color: 'var(--color-text-primary)' }
/* The dollar sign raised and smaller, 14.19 — the design's superscript. */
const MINI_DOLLAR: CSSProperties = { fontSize: 14.19, verticalAlign: '0.45em', lineHeight: 0 }
const MINI_WAS: CSSProperties = { position: 'relative', fontFamily: 'var(--font-e2e-avenir)', fontWeight: 400, fontSize: 14, lineHeight: '26px', color: 'var(--color-neutral-500)' }
const MINI_STRIKE: CSSProperties = { position: 'absolute', left: -2, top: '50%', width: 53, height: 1, transform: 'translateY(-50%) rotate(-7.43deg)' }
const MINI_BUY: CSSProperties = {
  ...ADD_TO_CART,
  height: 34,
  paddingTop: 0,
  paddingRight: 16,
  paddingBottom: 0,
  paddingLeft: 16,
  borderRadius: 6,
  fontSize: 16,
  whiteSpace: 'nowrap',
}

/* A length from the full card (a) to the condensed one (b), by the cards' progress — --cp, or one of its eased forms — or, for
   the frame round them, the pin's own --p. */
function pinLerp(a: number, b: number, v: 'p' | 'cp' | 'px' | 'py' = 'cp'): string {
  return `calc(${a}px + ${b - a}px * var(--${v}, 0))`
}

/* A card on the shared ground. */
const PACKAGE_PANEL: CSSProperties = { display: 'flex', flexDirection: 'column', minWidth: 0 }

/* Figma 542:2930: a 10-cornered card, its edge drawn inset (1px #DDD at rest, 2px brick selected) so selecting moves nothing and
   the corner badge sits flush on the edge. The strip along the top, then the body 28 in. */
const OPTION_CARD: CSSProperties = {
  position: 'relative',
  overflow: 'hidden',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'stretch',
  padding: 0,
  textAlign: 'left',
  border: 'none',
  borderRadius: 10,
  boxShadow: 'inset 0 0 0 1px var(--color-e2e-card-outline)',
  // At rest, 40% of the tan ground shows through (2026-10-27, Eric: 20, then 20 more); selected is solid white (OPTION_ON).
  background: 'color-mix(in srgb, var(--color-fixed-light) 60%, transparent)',
  font: 'inherit',
}
// The selected look — the 1 #DDD edge, a 6 Secondary 200 ring inside it, a small 30% shadow, white — is the cards' hover now
// (.cre-e2e-package-card:hover, inviteFlow.css; 2026-10-29, Eric).

// 4 less above the package name (2026-10-27, Eric; was 28 all round).
// Condensed (Figma 548:3477): 14 above, 10 between. The Purchase button sits in the bottom padding — 28, plus its 39 and the 20
// over it until the condense lifts it into the price's row.
const OPTION_BODY: CSSProperties = {
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: pinLerp(20, 10),
  paddingTop: 0, // 24 less on the page, 14 less condensed (2026-10-27, Eric; was 24 / 14) — the label sits right under the strip
  paddingRight: 28,
  paddingBottom: pinLerp(87, 20, 'py'), // 20 condensed (2026-10-27, Eric; was the design's 28)
  paddingLeft: 28,
}
/* The single page's Premier, out of its card (2026-10-29, Eric): the contents straight on the ground, left, at the card's width. */
const UNCARDED: CSSProperties = { position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }
// Centred (2026-10-29, Eric; was left).
// No side padding (2026-10-29, Eric; 24 either side for a moment).
// 16 above the title (2026-10-29, Eric; 24, then 4 less, and 4 less again).
const UNCARDED_BODY: CSSProperties = { ...OPTION_BODY, paddingTop: 16, paddingRight: 0, paddingBottom: 0, paddingLeft: 0, alignItems: 'center', textAlign: 'center' }

// Premier's title with its crown before it: 6 apart, the crown 80% of the title's line (2026-10-30, Eric; the full line, then 20% less).
const TITLE_WITH_CROWN: CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 6 }
const TITLE_CROWN: CSSProperties = { width: 'auto', height: `calc(${pinLerp(34, 26)} * 0.8)`, flexShrink: 0, position: 'relative', top: -1 } // 1 up (2026-10-30, Eric)
const OPTION_TITLE: CSSProperties = {
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 800,
  fontSize: pinLerp(24, 20), // 20 / 26 compact (2026-10-28, Eric; the design's 18 / 24)
  lineHeight: pinLerp(34, 26),
  color: 'var(--color-text-primary)',
}

// Condensed, as tall as the button beside it, the old price a space from the new.
// The two prices on one baseline (2026-10-27, Eric); wrap only so align-content can still centre that line in the row.
const OPTION_PRICE_ROW: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'baseline',
  alignContent: 'center',
  gap: pinLerp(16, 6),
  minHeight: pinLerp(32, 34),
}
/* Avenir Book. Condensed, 20 and 12 with a 46 strike — under the design's 22 / 14 / 53 so the Purchase labels keep 8 either side
   in a 322 card (2026-10-27, Eric). */
const OPTION_PRICE: CSSProperties = { fontFamily: 'var(--font-e2e-avenir)', fontWeight: 500, // Medium, a step up from Book (2026-10-27, Eric)
   fontSize: pinLerp(28, 20), lineHeight: pinLerp(32, 26), color: 'var(--color-text-primary)' }
const OPTION_WAS: CSSProperties = { position: 'relative', fontFamily: 'var(--font-e2e-avenir)', fontWeight: 400, fontSize: pinLerp(18, 12), lineHeight: pinLerp(32, 26), color: 'var(--color-neutral-600)' } // a step darker (2026-10-27, Eric)
/* The brick strike, 68 long at -7.43°, 1 thick (2026-10-27, Eric; was 2.15 — the SVG stretches to fit). */
const OPTION_STRIKE: CSSProperties = { position: 'absolute', left: -2, top: '50%', width: pinLerp(68, 46), height: 1, transform: 'translateY(-50%) rotate(-7.43deg)' }


/* The single-product card's body (2026-10-28, Eric): OPTION_BODY's padding and type, laid across — the title, then the price over its
   Purchase at the right, their bottoms level. The Purchase sits in the flow here, so the bottom padding is only the button's own 28 / 20. */
const SINGLE_BODY: CSSProperties = {
  ...OPTION_BODY,
  flexDirection: 'row',
  alignItems: 'flex-end',
  justifyContent: 'space-between',
  gap: 32,
  paddingTop: 20, // under the tab, which now carries the package's name (2026-10-28, Eric: 12, then 8 more)
  paddingBottom: pinLerp(36, 28), // 8 more under the title and the Purchase (2026-10-28, Eric)
}
/* A step up from the card's title (2026-10-28, Eric): 24 / 30 compact, 28 / 36 full — the page's next size up. */
const SINGLE_TITLE: CSSProperties = { ...OPTION_TITLE, minWidth: 0, fontSize: pinLerp(28, 24), lineHeight: pinLerp(36, 30) }
const SINGLE_BUY_COLUMN: CSSProperties = { flex: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: pinLerp(6, 2) } // 4 less over the Purchase (2026-10-28, Eric)
const SINGLE_BUY: CSSProperties = {
  ...ADD_TO_CART,
  height: pinLerp(39, 34),
  borderRadius: pinLerp(5, 8),
  fontSize: pinLerp(18, 15),
  whiteSpace: 'nowrap',
  paddingTop: pinLerp(2, 0),
  paddingRight: 24,
  paddingBottom: 0,
  paddingLeft: 24,
}

/* The page cards' Purchase under the price, across the card (2026-10-29, Eric). */
const STACKED_BUY: CSSProperties = { ...SINGLE_BUY, alignSelf: 'stretch' }
// Multi-product 2's Standard description (2026-11-11, Eric: "just in regular body weight").
const STANDARD_BLURB: CSSProperties = { ...SIDE_BODY, fontSize: 13, lineHeight: '17px', fontWeight: 400, paddingTop: 8, textAlign: 'center', alignSelf: 'stretch' }
const PREMIER_BLURB_COPY =
  'Adds flashcards, a recorded review class, and our Pass Guarantee to the standard package. Ideal for those looking to maximize their studying with various learning formats.'
const STANDARD_BLURB_COPY =
  'Includes XCEL\u2019s proven 3-part training system that has been carefully designed to cover every topic of the exam while preparing you to pass in as little as 2 weeks.'

/* Under each card: its description, then what sets it apart. */

/* The shared sections in a frame: no fill, the resting package card's 1px #DDD edge (2026-10-27, Eric; was a Secondary 100 band). */
// No edge now either (2026-10-27, Eric).
// 32 on the left (2026-10-28, Eric; was 40, then 0), in line with the cards and the comparison above.
const SHARED: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 40,
  paddingTop: 48, // 8 more above (2026-10-28, Eric)
  paddingRight: 32, // as the left (2026-10-28, Eric)
  paddingBottom: 40,
  paddingLeft: 32,
  borderRadius: 10,
}

const SHARED_EYEBROW: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 800,
  fontSize: 14,
  lineHeight: '18px',
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: 'var(--color-xcel-brick)',
}

/* THE COMPARISON TABLE: across the ground under the cards, the feature column taking what the two 120 mark columns leave. */
// 8 in on each side, so its rules run only as wide as the text (2026-10-27, Eric); the cells' outer padding is taken off to match.
// Flush with the ground's 32, so the grid lines up with the cards and "Select your Florida package:" above (2026-10-28, Eric;
// it sat 8 further in).
const COMPARE: CSSProperties = { width: '100%', margin: 0, borderCollapse: 'collapse', tableLayout: 'fixed' }
/* The comparison's row rules: 40% of the way from Secondary 200 to 300 (2026-10-29, Eric; 300, then 200). */
const COMPARE_RULE = 'color-mix(in srgb, var(--color-secondary-300) 40%, var(--color-secondary-200))'
const COMPARE_HEAD: CSSProperties = {
  ...SHARED_EYEBROW,
  color: 'var(--color-text-secondary)',
  fontSize: 12,
  textAlign: 'left',
  // A rule above as well as below, 10 clear of each (2026-10-27, Eric). Longhands, so the Feature column's paddingLeft: 0 holds —
  // React drops a longhand mixed with the `padding` shorthand.
  paddingTop: 10,
  paddingBottom: 10,
  paddingLeft: 8,
  paddingRight: 8,
  borderTop: `1px solid ${COMPARE_RULE}`,
  borderBottom: `1px solid ${COMPARE_RULE}`,
}
const COMPARE_MARK: CSSProperties = { width: 120, textAlign: 'center' }
/* Premier's column, header included, in flat Secondary 100 (2026-10-29, Eric: 200, then 100; it was the PICKED package's column,
   fading from 200 down the rows, and moved with each click on a card). */
// On the Secondary 100 ground now, so 60% of the way to 200 to show (2026-10-29, Eric: 30%, 50%, then 60%).
const PREMIER_SHADE: CSSProperties = { background: 'color-mix(in srgb, var(--color-secondary-200) 60%, var(--color-secondary-100))' }
const COMPARE_FEATURE: CSSProperties = {
  ...SIDE_BODY,
  fontWeight: 400,
  textAlign: 'left',
  verticalAlign: 'top',
  // 4 shorter rows, then 1 back on top (2026-10-27, Eric; was 12). Longhands, so the outer columns' paddingLeft / paddingRight: 0 hold.
  paddingTop: 11,
  paddingBottom: 10,
  paddingLeft: 8,
  paddingRight: 8,
  borderBottom: `1px solid ${COMPARE_RULE}`,
}
/* Multi-product 2's comparison (2026-11-11, Eric): the row's title a button across the feature column, its angle at the right end
   of the title line, and the description under it when open; the group headings in the header row's eyebrow. */
const COMPARE_TOGGLE: CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'flex-start',
  gap: 8, // the angle left of the title, 8 from it (2026-11-11, Eric; was at the right end of the line)
  width: '100%',
  padding: 0,
  border: 'none',
  background: 'none',
  font: 'inherit',
  color: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
}
const COMPARE_TOGGLE_ANGLE: CSSProperties = { flex: 'none', width: 14, height: 14, marginTop: 3, color: 'var(--color-xcel-brick)', transition: 'transform 200ms ease' }
const COMPARE_DESC: CSSProperties = { margin: 0, paddingTop: 6, paddingLeft: 22, paddingRight: 8, fontWeight: 500 /* one up from 400 (2026-11-12, Eric) */, fontSize: 13, lineHeight: '19px' /* 2 more (2026-11-12, Eric; was 17) */, color: 'var(--color-text-secondary)' }
const COMPARE_SUBHEAD: CSSProperties = { ...SIDE_BODY, display: 'block', marginTop: 8, fontWeight: 400 }
const COMPARE_GROUP: CSSProperties = { ...COMPARE_HEAD, paddingLeft: 0, paddingTop: 20, borderTop: 'none' }
/* Single, with no header row, the rule over the first item stays (2026-10-28, Eric). */
const COMPARE_FIRST_RULE: CSSProperties = { borderTop: `1px solid ${COMPARE_RULE}` }
/* California's three included products — Figma 668:1357 (2026-11-06, Eric): three 220 tiles 8 apart across the 676 column, each a
   1 Secondary-tan edge (#E7E0D6) and 10 corners, 13 / 16 / 12 / 16 in; a 24 Font Awesome Thin icon in the darker brick (#7B1618),
   12 from its label in Avenir Medium 11 / 14; the linked two end in a Regular angle-right in the same brick. 21 under the title. */
const CALIFORNIA_INCLUDED: { Icon: typeof BookThin; label: string; link: boolean }[] = [
  // Without "California" (same day, Eric's request) — the page's title says the state, and at 13 the labels then stay on two lines.
  // Each label broken where it reads best (same day), so its tile is as wide as its longer line — the design's own breaks.
  { Icon: BookThin, label: 'Life and Health\nPre-licensing course', link: false },
  { Icon: BookThin, label: 'Code and Ethics\nPre-licensing course', link: true },
  { Icon: CardsBlankThin, label: 'Flashcards - Life, Health,\nand Accident Insurance', link: true },
]
const INCLUDED_DARK_BRICK = 'color-mix(in srgb, var(--color-xcel-brick) 80%, black)' // #7B1618, as BENEFIT_ICON
/* Unboxed (same day, Eric's request): no edge and no inset round each, a vertical rule in the tile edge's tan between them instead —
   16 either side of it, the first tile flush left and the last flush right; the icons at the top of their text, the chevrons still
   centred on the tile. */
// The tiles at their text's width and the rules between them as items of their own, all spread with space-between — so the space
// either side of each rule is the same everywhere (same day; equal thirds left the gaps uneven round shorter labels).
// A rule over them, the table's own (same day, Eric's request): 16 under the title and 20 over the tiles (16, then 4 more).
const INCLUDED_ROW: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'stretch',
  marginTop: 16,
  paddingTop: 20,
  borderTop: `1px solid ${COMPARE_RULE}`,
}
// 12 either side of the rules and 8 from icon to text to chevron (same day, Eric: every label on two lines at most — at 16 and 12 the
// Code and Ethics label took three in a 631 column).
const INCLUDED_TILE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  flex: 'none',
}
const INCLUDED_RULE: CSSProperties = { flex: 'none', width: 1, background: '#E7E0D6' }
// Centred on the tile again, and 4 more to its right — 12 to the text (same day, Eric's request).
// 28 (same day, Eric: "about the same height as the two lines of text based off of the tallest icon", then "just a visual height
// of the text"): the labels' ink runs 29 from the first line's ascenders to the second's descenders (the 32 is the line boxes), and the
// cards glyph — the taller, overhanging its box by 4% — is 29 at 28; the book takes the same size. 24, then 31, first.
// 1 above centre (same day, Eric's request), nudged so the row's height is untouched.
const INCLUDED_ICON: CSSProperties = { flex: 'none', alignSelf: 'center', position: 'relative', top: -1, marginRight: 4, width: 28, height: 28, color: INCLUDED_DARK_BRICK }
const INCLUDED_LABEL: CSSProperties = {
  flex: 'none',
  alignSelf: 'flex-start', // the text's top on the icon's, whatever its line count (same day)
  whiteSpace: 'nowrap', // the label's own break only
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 500,
  fontSize: 13, // 13 / 16 (same day, Eric's request; the design's 11 / 14)
  lineHeight: '16px',
  color: 'var(--color-text-primary)',
  textAlign: 'left',
}
const COMPARE_CELL: CSSProperties = {
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 800,
  fontSize: 18,
  lineHeight: '21px',
  verticalAlign: 'middle', // centred in the row, however many lines its feature runs to (2026-10-27, Eric)
  // 4 shorter rows, then 1 back on top (2026-10-27, Eric; was 12). Longhands, so the outer columns' paddingLeft / paddingRight: 0 hold.
  paddingTop: 11,
  paddingBottom: 10,
  paddingLeft: 8,
  paddingRight: 8,
  borderBottom: `1px solid ${COMPARE_RULE}`,
}

/* CALIFORNIA'S ADDITIONAL COURSE INFORMATION — Figma 673:2003 (2026-11-06, Eric). On the California page it replaces the three
   columns above: one tab per course in the package, each opening that course's details, regulatory info and state fee in three
   columns 28 either side of a 1 Secondary 100 rule. Nunito Sans and Roboto Slab in the design are the page's Avenir and serif.
   The tab's state is its weight alone, one step heavier when chosen (Eric: "simply increase the text weight by one"). */
type CourseTab = { tab: string | [string, string]; specs: [string, string][]; regulatory: [string, string][]; fee: string }
const CALIFORNIA_COURSES: CourseTab[] = [
  {
    tab: ['California Life and Health Pre-', 'licensing with Ethics Premier'],
    specs: TRAINING_SPECS,
    regulatory: [
      ['Course Provided By:', 'XCEL Solutions LLC.'],
      ['Course Name:', 'California Life and Health Pre-licensing Premier'],
      ['Approved course ID:', '383034'],
    ],
    fee: '$6.00',
  },
  {
    // Not in the design — the second course's facts are PLACEHOLDERS (12 hours is the course's own; the fee is invented; the ID is Eric's).
    tab: ['California Code and', 'Ethics Pre-licensing'],
    specs: [
      ['Format:', 'Online Self-Paced'],
      ['Education Type:', 'Pre-licensing Education'],
      ['Line of Authority:', 'Code and Ethics'],
      ['Language:', 'English'],
      ['Credit Hours:', '12'],
    ],
    regulatory: [
      ['Course Provided By:', 'XCEL Solutions LLC.'],
      ['Course Name:', 'California Code and Ethics Pre-licensing'],
      ['Approved course ID:', '386934'],
    ],
    fee: '$6.00',
  },
]
// Strokes as style / width / colour longhands: `border` beside `borderTop: 'none'` loses its other three sides in React.
const CI_TAB: CSSProperties = {
  padding: '14px 32px 8px', borderStyle: 'solid', borderWidth: '1px 1px 0', borderColor: 'var(--color-secondary-100)', borderRadius: '10px 10px 0 0', cursor: 'pointer',
  fontFamily: 'var(--font-e2e-avenir)', fontSize: 13, lineHeight: '17px', color: 'var(--color-text-primary)', textAlign: 'left',
}
const CI_PANEL: CSSProperties = {
  background: 'var(--color-secondary-100)', borderStyle: 'solid', borderWidth: '0 1px 1px', borderColor: 'var(--color-secondary-200)', borderRadius: '0 10px 10px 10px', padding: '24px 32px 32px',
}
// Headers and columns on one grid, so each header sits over its column: 165 / 1 / 165 / 1 / 165, 28 either side of the rules.
// The California package's three product tiles under What's Included — hidden 2026-11-17 (Eric), built and kept.
const SHOW_CALIFORNIA_INCLUDED = false
const CI_GRID: CSSProperties = { display: 'grid', gridTemplateColumns: '1fr 1px 1fr 1px 1fr', columnGap: 28 }
const CI_TEXT: CSSProperties = { fontFamily: 'var(--font-e2e-avenir)', fontSize: 13, color: 'var(--color-text-primary)' }
const CI_HEAD: CSSProperties = { ...CI_TEXT, margin: 0, lineHeight: '18px', display: 'flex', alignItems: 'center', gap: 6 }
const CI_ARROW: CSSProperties = { width: 9, height: 9, color: 'var(--color-secondary-500)', marginBottom: 2 }
const CI_RULE: CSSProperties = { background: 'var(--color-secondary-200)' } // 200 on the panel's 100 (300, then back a level)
const CI_DL: CSSProperties = { ...CI_TEXT, lineHeight: '16px', margin: 0, display: 'flex', flexDirection: 'column', gap: 16 }
const CI_LINK: CSSProperties = { ...CI_TEXT, lineHeight: '18px', fontWeight: 800, color: 'var(--color-xcel-brick)', padding: 0, background: 'none', border: 0, textAlign: 'left', cursor: 'pointer' }

function CourseFacts({ rows, valueWeight = 800 }: { rows: [string, string][]; valueWeight?: number }) {
  return (
    <dl style={CI_DL}>
      {rows.map(([term, value]) => (
        <div key={term} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <dt>{term}</dt>
          <dd style={{ margin: 0, fontWeight: valueWeight }}>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function CourseInfoTabs({ courses, place, initial = 0 }: { courses: CourseTab[]; place: string; abbr: string; initial?: number }) {
  const [active, setActive] = useState(initial)
  const course = courses[active] ?? courses[0]
  return (
    <section aria-label="Additional course information" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <h2 style={{ ...SIDE_TITLE, margin: 0 }}>Additional Course Information:</h2>
      <div>
        <div role="tablist" aria-label="Courses in this package" style={{ display: 'flex', gap: 4 }}>
          {courses.map((c, i) => (
            <button
              key={typeof c.tab === 'string' ? c.tab : c.tab.join(' ')}
              type="button"
              role="tab"
              aria-selected={i === active}
              onClick={() => setActive(i)}
              style={{
                ...CI_TAB,
                // Reversed (same day, Eric): the chosen tab in the panel's Secondary 100, the other white on a Secondary 200 edge.
                ...(i === active
                  ? { background: 'var(--color-secondary-100)', borderColor: 'var(--color-secondary-200)' } // always set, or a switch clears it
                  : { background: 'white', borderColor: 'var(--color-secondary-200)' }),
                fontWeight: i === active ? 500 : 400,
              }}
            >
              {typeof c.tab === 'string' ? (
                c.tab
              ) : (
                <>
                  {c.tab[0]}
                  <br />
                  {c.tab[1]}
                </>
              )}
            </button>
          ))}
        </div>
        <div role="tabpanel" style={CI_PANEL}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={CI_GRID}>
              {/* State Reporting Fee REMOVED (2026-11-17, Eric's request) — its third column stays in CI_GRID, empty,
                  so the two to its left keep their width rather than spreading into the space. */}
              {['Course Details', 'Regulatory Info'].map((h, i) => (
                <p key={h} style={{ ...CI_HEAD, gridColumn: i * 2 + 1 }}>
                  {h}
                  <ArrowDownSolid aria-hidden style={CI_ARROW} />
                </p>
              ))}
            </div>
            <div aria-hidden style={{ ...CI_RULE, height: 1 }} />
          </div>
          <div style={{ ...CI_GRID, marginTop: 16, alignItems: 'start' }}>
            <CourseFacts rows={course.specs} />
            <div aria-hidden /> {/* the rule's 1 kept, unruled (same day, Eric), so each column stays under its heading */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <CourseFacts rows={course.regulatory} />
              <button type="button" className="cre-e2e-textlink cre-e2e-textlink--brick" style={CI_LINK}>
                {place} Insurance Licensing Requirements
              </button>
            </div>
            {/* The State Reporting Fee column (fee due at checkout + "100% transparent pricing") was here; removed
                2026-11-17 at Eric's request. The grid's third column is left empty on purpose. */}
          </div>
        </div>
      </div>
    </section>
  )
}
