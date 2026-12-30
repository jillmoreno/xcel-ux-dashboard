import { cleanup, render, screen } from '@testing-library/react'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import { FEATURE_FLAGS, FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { LearningPathsPanelProvider } from '@/components/learning/LearningPathsPanelContext'
import { JumpBackInPanelProvider } from '@/components/dashboard/JumpBackInPanelContext'
import { PlatformShell } from '@/components/layout/PlatformShell'
import { ATLAS_SECTION_EYEBROW } from '@/components/compass/atlasSectionEyebrow'
import { accessDateLabel } from '@/components/compass/atlasCourseAccess'
import { RETIRED_BAND_GROUNDS } from '@/components/compass/atlasExtensionBandRetiredGrounds'

/**
 * THE EXTENSION OFFER — the standing band under the course head, with the
 * offer written into its sentence.
 *
 * ⚠ DECIDED 2026-12-11 (Jillienne: "band link offer was decided. we need to
 * set as default, remove other options, same with Band style = Beige"). This
 * file compared three arms of `atlas-extension-offer` — V1 the head's own
 * button, V2 the band with a button, V3 the band with a link — and four
 * grounds of `atlas-extension-band-style`. Both flags are retired: V3 on
 * Beige is drawn with no flag. So:
 *
 *   - every V1 case is INVERTED to "a stale `:v1` cannot bring the head's
 *     button back", or gone where it only described V1;
 *   - every "v2 and v3 both…" loop is one case;
 *   - the quiet, solid and deep-beige cases are gone; the constants they
 *     read are `RETIRED_BAND_GROUNDS` beside the component, and the two Archive
 *     rows list the cases by name so a restore knows what to bring back.
 *
 * ⚠ WHAT THIS FILE IS STILL REALLY FOR IS THE COUNT. Getting the offer made
 * TWICE on one screen, or NOT AT ALL, both render cleanly and neither errors.
 * So the cases count the offers on the page rather than asserting the band
 * exists, and the expired cases are here because that is the state where
 * "not at all" would be worst: nothing else is left to do.
 *
 * ⚠ ALL THREE HOMES. Jill/Atlas-Main's Home is `AtlasHomeAffidavitJourney`
 * by default and `AtlasHomeJillMain` with the journey off; the End-to-End
 * Demo is `AtlasHomeEricE2E`. The band is mounted on each.
 */
afterEach(cleanup)

function renderHome(rawSearch: string) {
  /* `atlas-upsell-band` off (2026-12-30): these cases read the Course Access band it stands in for; `AtlasUpsellBand.test.tsx` reads it on. */
  const search = rawSearch.includes('ff=') ? rawSearch.replace('ff=', 'ff=atlas-upsell-band:off,') : `${rawSearch}&ff=atlas-upsell-band:off`
  /* The demo controls read the real address, not the router entry — see the
     same note in `AtlasCourseExpiry.test.tsx`. */
  window.history.replaceState({}, '', `/dashboard-rebrand${search}`)
  return render(
    <MemoryRouter initialEntries={[`/dashboard-rebrand${search}`]}>
      <AccountProvider>
        <FeatureFlagProvider>
          <LearningPathsPanelProvider>
            <JumpBackInPanelProvider>
              <PlatformShell />
            </JumpBackInPanelProvider>
          </LearningPathsPanelProvider>
        </FeatureFlagProvider>
      </AccountProvider>
    </MemoryRouter>,
  )
}

/** Every extension offer on the page, however it is worded: the head's
 *  button, V2's band button, V3's inline link. The COUNT is the thing under
 *  test, so this has to recognise all three.
 *
 *  ⚠ V3'S LABEL IS NOT THE OTHERS'. "Purchase an extension" reads as a
 *  sentence because it is inside one. Matched on the exact two labels rather
 *  than on /Purchase/, which would also catch the expired head's copy and
 *  the pace card's grace-period sentence and quietly turn every count in
 *  this file into a different number. */
const OFFER_LABELS = ['Purchase Extension', 'Purchase an extension']
const offers = () =>
  [...document.querySelectorAll('button, a')]
    .filter((el) => OFFER_LABELS.includes((el.textContent ?? '').trim()))
    .map((el) => el.tagName)

const band = () => document.querySelector<HTMLElement>('[data-testid="atlas-extension-band"]')

/** Every access-row label on the page, in whichever words its surface uses.
 *
 *  ⚠ FOUND BY CLASS, NOT BY TEXT, SINCE 2026-12-08. The head says "Course
 *  Access Ends:" and the band says "Ends on:" under its own COURSE ACCESS
 *  eyebrow — and the cases below COUNT these to catch the head going on
 *  drawing a row the band owns. A text matcher that knew only one wording
 *  would have gone on passing while the page drew two rows, which is the one
 *  defect this file exists for. `cre-atlas-meta-label` is on exactly one span
 *  per row, in both wordings. */
const accessLabels = () => [...document.querySelectorAll<HTMLElement>('.cre-atlas-meta-label')]
const accessRow = () => accessLabels()[0]!.closest('div')!

/* The three Homes the control reaches. The journey arm picks between
   Jill/Atlas-Main's two; the End-to-End Demo is its own version. */
const HOMES = [
  { name: 'Jill/Atlas-Main (affidavit journey)', q: '?demo=1' },
  { name: 'Jill/Atlas-Main (journey off)', q: '?demo=1&ff=atlas-affidavit-journey:off' },
  { name: 'End-to-End Demo', q: '?demo=1&version=eric-atlas-e2e' },
] as const

describe.each(HOMES)('$name', ({ q }) => {
  const at = (days: string, extra = '') =>
    `${q}${q.includes('ff=') ? ',' : '&ff='}dashboard-course-expiry:${days}${extra}`

  it('draws the band, and the offer is in the sentence', () => {
    renderHome(at('30'))
    expect(band()).not.toBeNull()
    expect(band()!.querySelector('a.cre-atlas-band-link')).not.toBeNull()
  })

  it('does not go back to the head’s button for a stale `:v1` or `:v2`', () => {
    /* INVERTED from "draws no band on V1, which is what main still draws"
       and "V1 still keeps the expired head's own button". A saved link from
       the week the arms were being compared must land on the decided band. */
    for (const arm of ['v1', 'v2'] as const) {
      renderHome(at('30', `,atlas-extension-offer:${arm}`))
      expect(band()!.querySelector('a.cre-atlas-band-link'), arm).not.toBeNull()
      expect(offers(), arm).toEqual(['A'])
      cleanup()
      renderHome(at('-3', `,atlas-extension-offer:${arm}`))
      expect(band(), arm).not.toBeNull()
      expect(offers(), arm).toEqual(['A'])
      cleanup()
    }
  })

  it('offers outside the warning window', () => {
    /* The point of the band: 30 days out the head has no button on any of
       the three Homes, and never did. */
    renderHome(at('30'))
    expect(offers()).toEqual(['A'])
  })

  it('makes the offer ONCE inside the warning window', () => {
    /* ⚠ THE CASE THE BAND EXISTS FOR. Seven days out the head used to carry
       the button on the Jill Homes and the band would sit under it — the
       same offer twice on one screen. The head is never handed it now. */
    renderHome(at('7'))
    expect(band()).not.toBeNull()
    expect(offers()).toEqual(['A'])
  })

  it('stands once access has gone, and still offers exactly once', () => {
    /* ⚠ THIS REVERSED 2026-12-07, which had the band stand down here and the
       head keep its primary. The band carries the deadline, the state's own
       sentence and the offer, which in this state are the three things the
       page has to say — and taking it away would leave an expired learner
       no offer at all. An anchor: it leaves for the store, where the head's
       button was wired to nothing. */
    renderHome(at('-3'))
    expect(band()).not.toBeNull()
    expect(offers()).toEqual(['A'])
  })

  it('MOVES the access row into the band — once, not twice', () => {
    /* ⚠ THE COUNT IS THE ASSERTION (2026-12-08, Jillienne: hide it from the
       header area and put it in the band). Rendering it in the band is the
       easy half; the half that breaks quietly is the head going on drawing
       it, which puts one deadline on the screen twice with four rules
       stacked between the title and the buttons and errors nowhere. */
    renderHome(at('30'))
    const rows = accessLabels()
    expect(rows).toHaveLength(1)
    expect(band()!.contains(rows[0])).toBe(true)
  })

  it('and it is the head’s row, not a retelling of it', () => {
    /* ⚠ ONE DEADLINE, ONE SOURCE. The band is handed the very props the
       head would have had, so the figures cannot drift: the same date, and
       the same USABLE-day count the pace model plans against. */
    renderHome(at('30'))
    /* ⚠ NO SPACES BETWEEN THE SPANS — the row is a flex line and its `gap`
       does the spacing, so `textContent` reads "29 daysto complete". The
       same trap `AtlasCourseExpiry.test.tsx` documents. */
    const shown = (band()!.textContent ?? '').replace(/\s+/g, ' ')
    expect(shown).toMatch(/Ends on: ?\d{2}\/\d{2}\/\d{4}/)
    expect(shown).toMatch(/29 days ?to complete/)
  })
})

describe('the band’s own arms', () => {
  /* Named `v2` from when this block pinned that arm; it is simply the 30-day Home now. */
  const v2 = '?demo=1&ff=dashboard-course-expiry:30'

  it('leads with the deadline and asks the question under it', () => {
    /* 2026-12-08, Jillienne: the row above the copy, one rule. The ORDER is
       the decision — the deadline is the fact and the question is what it
       raises — so this reads positions rather than mere presence. */
    renderHome(v2)
    const text = (band()!.textContent ?? '').replace(/\s+/g, ' ')
    expect(text.indexOf('Ends on:')).toBeGreaterThanOrEqual(0)
    expect(text.indexOf('Ends on:')).toBeLessThan(text.indexOf('Need more time'))
    /* NO RULE AT ALL now (2026-12-08, Jillienne: "remove the divider
       line") — it went top-and-bottom, then bottom only, then none. Two
       short lines inside one band were being divided from each other when
       the band's own edge is already the frame.

       ⚠ `none` HAS TO BE WRITTEN, NOT OMITTED, AND THAT IS WHAT THIS PINS.
       `META_ROW` carries rules of its own, so leaving the override out does
       not clear the line — it shows the paler one underneath. The band
       would look very nearly right and no other case would see it.

       ⚠ AND IT IS READ AS A STYLE, NOT A WIDTH OR THE ATTRIBUTE. jsdom will
       not expand a shorthand holding a `var()`, so `borderBottomWidth` reads
       empty whether or not the rule is there — how an earlier version of
       this case passed over a line plainly on screen — and `border: none`
       serialises back out as `medium`. */
    const row = accessRow()
    expect(row.style.borderTopStyle).toBe('none')
    expect(row.style.borderBottomStyle).toBe('none')
  })

  it('is the Study Pace card’s row: icon, hairline, deadline, hairline, question', () => {
    /* 2026-12-08, Jillienne: "have the icon and the Course Access Ends UI
       better follow what we did with the steady pace UI, and then have a
       divider line on the right showing the Need more time...text."

       ⚠ THE ORDER IS THE WHOLE DESIGN, so this reads the band's children in
       sequence rather than counting hairlines. Two rules present but both on
       one side of the deadline is a different band that looks almost right. */
    renderHome(v2)
    const kids = [...band()!.children]
    const rule = (el: Element) => (el as HTMLElement).style.width === '1px'
    expect(kids[0].querySelector('svg')).not.toBeNull()
    expect(rule(kids[1])).toBe(true)
    expect(kids[2].textContent).toMatch(/Ends on:/)
    expect(rule(kids[3])).toBe(true)
    expect(kids[4].textContent).toMatch(/Need more time/)
  })

  it('gives every ground a hairline it can actually be seen on', () => {
    /* ⚠ THE SHAPE IS SHARED, THE COLOUR IS NOT, and leaving the colour alone
       is the failure this pins. `ICON_RULE` carries the pace card's geometry
       and its `--color-border-subtle`, a neutral 217 217 217 built for a
       white card. On beige (224 219 205) that is seven units of a COOLER
       grey — it renders as nothing, and the band looks like it simply has no
       dividers rather than like anything is broken. */
    /* Beige alone since 2026-12-11 — quiet, deep beige and solid each had
       a row here and are retired. */
    for (const [ground, ink] of [
      /* ⚠ THE RULE MOVES WITH THE GROUND (2026-12-08). Tan 300 on Tan 100:
         about 25 units down from what it sits on. */
      ['beige', 'var(--color-atlas-tan-300)'],
    ] as const) {
      cleanup()
      renderHome(`${v2},atlas-extension-band-style:${ground}`)
      const rules = [...band()!.children].filter((el) => (el as HTMLElement).style.width === '1px')
      expect(rules, ground).toHaveLength(2)
      for (const r of rules) {
        expect((r as HTMLElement).style.background, ground).toBe(ink)
        /* ⚠ AND MORE AIR AFTER THE RULE THAN BEFORE IT (2026-12-08: "add a bit more padding to the right of the
           dividers in this section"). The band's `gap` sets both sides equally, so this asymmetry only exists while
           something adds to it — and a rule sitting equidistant between its two neighbours is the thing being
           corrected, which no test about COLOUR would catch. */
        expect((r as HTMLElement).style.marginRight, ground).toBe('8px')
      }
    }
  })

  it('keeps the question as the only segment that may give way', () => {
    /* ⚠ BASIS 0, NOT `auto`. The icon and hairlines are fixed, the deadline
       is `nowrap` and V2's offer is a button — the question is the only
       thing that can yield. On `flex: 1 1 auto` it claimed its whole
       max-content width while the line filled, which put the row eight
       pixels over and threw the BUTTON onto a second line, left aligned
       under the icon. Eight pixels is narrow enough to miss at one window
       size and find at another, which is why this is pinned rather than
       eyeballed. */
    renderHome(v2)
    const q = screen.getByText(/Need more time/)
    expect(q.style.flex).toBe('1 1 0%')
    expect(q.style.minWidth).toBe('0px')
  })

  it('labels the deadline with the column’s own eyebrow, not a lookalike', () => {
    /* 2026-12-08, Jillienne: "add a Course Access eyebrow style text",
       selecting the Course progress one.

       ⚠ COMPARED AGAINST THE SHARED CONSTANT, NOT AGAINST 11px AND 0.16em.
       Study pace, Course progress and Exam readiness all take their eyebrow
       from `atlasSectionEyebrow`; the failure worth catching is someone
       later typing those numbers in here instead, which looks identical on
       the day and stops following the column the first time that measure is
       revised. Written out, this case would pass through exactly that. */
    renderHome(v2)
    const eyebrow = screen.getByText(/^Course access$/i)
    expect(eyebrow.style.fontSize).toBe(`${ATLAS_SECTION_EYEBROW.fontSize}px`)
    expect(eyebrow.style.letterSpacing).toBe(ATLAS_SECTION_EYEBROW.letterSpacing)
    expect(eyebrow.style.lineHeight).toBe(ATLAS_SECTION_EYEBROW.lineHeight)
    expect(eyebrow.style.textTransform).toBe('uppercase')
    /* Left, as all four of the column's are — the shared constant centres
       by default, which is the Course progress dial's arrangement. */
    expect(eyebrow.style.textAlign).toBe('left')
    /* And it is INSIDE the deadline segment, above the row it names: a
       sibling of the segment would read as a label for the whole band. */
    const kids = [...band()!.children]
    const segment = kids.find((el) => el.contains(eyebrow))!
    expect(segment.textContent).toMatch(/Ends on:/)
    expect(kids.indexOf(segment)).toBe(2)
  })

  it('says something different in each state', () => {
    /* 2026-12-08, Jillienne: "work on the different variants possible for
       expired, expiring soon etc."

       ⚠ THE ROW ALREADY ESCALATED AND THE SENTENCE DID NOT. The deadline
       goes amber at seven usable days and red at two, while the question
       under it said the same mild thing in all four states — the band
       shouting and murmuring at once. What this pins is that the four are
       DISTINCT, not what any of them says: the copy is a first pass, the
       escalation is the proposal.

       ⚠ AND THAT BOTH ARMS SAY IT. V2 and V3 differ in how the offer is
       made, never in what is being asked — one table feeds both, and a
       rewording landing on one arm is the drift this catches. */
    const seen = new Map<string, string>()
    /* ⚠ THE FOUR VALUES ARE THE DEMO CONTROL'S, NOT THE TIER BOUNDARIES.
       `dashboard-course-expiry` offers -3, 1, 7, 15, 30, 90, 120, 400 and
       nothing else; a value it does not know falls back to the default
       silently, which is how an earlier draft of this case tested `2` and
       got the NORMAL copy back while reporting on urgent. 1 day is usable 0,
       which is urgent; 7 days is usable 6, which is soon. */
    /* ⚠ EXPIRED IS NOT IN THIS LIST ANY MORE (2026-12-08, Jillienne,
       selecting the question on the red band: "remove"). Its eyebrow had
       just taken the whole sentence — "YOUR COURSE ACCESS ENDED ON:
       05/08/2026" — and the question beside it said the same thing again.
       Three states ask a question now; the fourth states a fact. The case
       below pins that the band says it exactly once there. */
    for (const [days, state] of [['30', 'normal'], ['7', 'soon'], ['1', 'urgent']] as const) {
      cleanup()
      renderHome(`?demo=1&ff=dashboard-course-expiry:${days}`)
      const p = band()!.querySelector('p:not([style*="letter-spacing"])')!
      /* The offer ends the normal state's sentence, so read the lead only. */
      const lead = (p.textContent ?? '').replace(/\s+/g, ' ').replace(/ ?Purchase an extension\.$/, '')
      seen.set(state, lead)
    }
    expect(seen.size).toBe(3)
    /* Three states, three sentences — no two alike. */
    expect(new Set(seen.values()).size).toBe(3)
  })

  it('sets ONE type size for the whole band', () => {
    /* 2026-12-08, Jillienne: "have the font sizes match the same as the
       course acess ends font size". The question is read OFF THE ROW rather
       than compared to the literal 11, so the two cannot drift apart if the
       row's own size is ever revised — which is the whole content of the
       instruction. */
    renderHome(v2)
    const row = accessRow()
    expect(screen.getByText(/Need more time/).style.fontSize).toBe(row.style.fontSize)
  })

  it('insets its content 32 like the cards below — 31 of padding and its border', () => {
    /* ⚠ 31 IS NOT A TYPO, AND IT IS THE ONLY REASON THIS CASE EXISTS
       (2026-12-08, Jillienne: the icon "should be lined up vertically in the
       same line" as the Study Pace and Course progress icons). Those cards
       are inset 32 and their icons sit flush at the inset; the band shares
       their left edge, so its icon has to start at 32 from that edge too.
       The band carries a 1px border on EVERY ground — transparent on three
       of them, so switching grounds cannot change its height — and that
       border is the 32nd pixel. Round the padding up to 32 "for consistency"
       and the icon moves one pixel right of the column, which nothing
       catches by eye and no other test would see. */
    renderHome(v2)
    expect(band()!.style.padding).toBe('16px 31px')
    expect(band()!.style.borderWidth || band()!.style.border).toMatch(/1px/)
  })

  it('is beige, and a stale style value cannot make it anything else', () => {
    /* ⚠ INVERTED from "offers four grounds, beige by default" — decided
       2026-12-11. Beige had been the default since the ship of 2026-12-09;
       now it is the only ground while nothing is wrong, and a link shared
       against `:solid`, `:quiet` or `:beige-deep` lands on it. */
    renderHome(v2)
    expect(band()!.getAttribute('data-style')).toBe('beige')
    expect(FEATURE_FLAGS.find((f) => f.key === 'atlas-extension-band-style')).toBeUndefined()
    expect(FEATURE_FLAGS.find((f) => f.key === 'atlas-extension-offer')).toBeUndefined()
    for (const ground of ['quiet', 'solid', 'beige-deep'] as const) {
      cleanup()
      renderHome(`${v2},atlas-extension-band-style:${ground}`)
      expect(band()!.getAttribute('data-style'), ground).toBe('beige')
    }
  })

  it('beige is the Course progress panel’s own fill, and has no edge', () => {
    /* ⚠ TAN 100 (2026-12-08: dropped in the morning for reading as a warm
       white, asked for again that evening — "try Tan 100"). The assertion is
       the token, not the argument. The deep beige this case used to compare
       it against (`--color-atlas-nav-rule`, the dial's track) is retired. */
    renderHome(v2)
    expect(band()!.style.background).toContain('--color-atlas-tan-100')
    /* And no edge. Transparent, NOT absent: that pixel is the 32nd of the
       31 + 1 inset that lines the icon up with the cards below, so deleting
       it shifts the band a pixel out of the column. */
    expect(band()!.style.border).toBe('1px solid transparent')
  })

  it('keeps the unused grounds in the file, unwired', () => {
    /* The archive convention: the losing arms are kept, not deleted. */
    expect(Object.keys(RETIRED_BAND_GROUNDS).sort()).toEqual(['beige-deep', 'quiet', 'solid'])
  })

  it('and beige keeps the light ground’s ink — only solid flips the row', () => {
    renderHome(v2)
    const row = accessRow()
    expect(row.style.color).not.toContain('text-inverse')
    /* And the question is the Journey rows' ink, a step below the headings
       (2026-12-08) — not the page heading's, which is the course title's. */
    expect(screen.getByText(/Need more time/).style.color)
      .toBe('var(--color-text-secondary)')
  })

  it('wears the head’s own button classes once it is a button, and paints no ground of its own', () => {
    /* ⚠ TWO DEFECTS, ONE CAUSE (2026-12-08, Jillienne: "hovering over this
       should not change the size, and also there should be no white
       background of the button"). The CTA was a CLASSLESS anchor with
       hand-rolled colours: it painted Neutral 50 over the ground, and it
       walked into the app-wide text-link rule, which steps `a:not([class])`
       from 700 to 800 on hover — so the button grew.

       ⚠ SO THE CLASS IS THE ASSERTION; tokens.css is not loaded here.

       ⚠ AT SEVEN DAYS SINCE 2026-12-11. The button was V2's offer in every
       state; with V3 decided it is drawn only once the band escalates, so
       that is where this reads it. */
    renderHome('?demo=1&ff=dashboard-course-expiry:7')
    const cta = band()!.querySelector<HTMLElement>('[data-testid="atlas-extension-band-cta"]')!
    expect(cta.className).toBe('cre-compass-secondary cre-atlas-home-secondary')
    expect(cta.style.background).toBe('')
    expect(cta.style.backgroundColor).toBe('')
    expect(cta.style.borderColor).toBe('transparent')
  })

  it('asks the question, then makes the offer in the same sentence', () => {
    /* It was "asks both arms the SAME question" while V2 and V3 were being
       compared (2026-12-08: "Yes, match them"). One arm now; the wording is
       what is left to pin. */
    renderHome(v2)
    const text = (screen.getByText(/Need more time/).textContent ?? '').replace(/\s+/g, ' ')
    expect(text).toBe('Need more time to complete your course? Purchase an extension.')
  })

  it('V3 writes the offer into the question, and draws no button', () => {
    /* 2026-12-08, Jillienne: "a V3 of this banner that uses a text link style
       cta. The 2nd line would read: Need more time to complete your course?
       Purchase an extension." Her wording, and shorter than V2's on purpose
       — the offer has to fit inside the sentence.

       ⚠ THE SENTENCE IS ONE ELEMENT. The link is INSIDE the question's `<p>`,
       not a sibling beside it: lift it out and it still reads correctly in a
       screenshot while wrapping as its own block at every width below the
       widest, which no count or presence check would notice. */
    renderHome(`${v2.replace('offer:v2', 'offer:v3')}`)
    const q = screen.getByText(/Need more time to complete your course/)
    const link = band()!.querySelector<HTMLAnchorElement>('[data-testid="atlas-extension-band-cta"]')!
    expect(q.contains(link)).toBe(true)
    expect(link.tagName).toBe('A')
    expect(link.textContent).toBe('Purchase an extension')
    /* The full stop is the SENTENCE'S, not the link's — the pace card's
       "customize your pace here." puts it outside too. */
    expect((q.textContent ?? '').replace(/\s+/g, ' '))
      .toBe('Need more time to complete your course? Purchase an extension.')
    /* And V2's button is gone: the offer is made once. */
    expect(offers()).toEqual(['A'])
    expect(band()!.querySelector('.cre-compass-secondary')).toBeNull()
  })

  it('V3’s link darkens and underlines on hover — and does NOT change weight', () => {
    /* 2026-12-08, Jillienne: "hovering over this link should darken the blue
       and have an underline effect, not get larger".

       ⚠ TWO HALVES, AND BOTH ARE INVISIBLE IN A SCREENSHOT. jsdom loads no
       stylesheet, so neither the darkening nor the underline can be read
       here — what CAN be read is the two things that decide whether they
       happen at all:

       1. The CLASS. `.cre-atlas-band-link` is the rule that darkens to
          Primary 700 and underlines — shared with the transcript links,
          which were given this exact behaviour on 2026-12-01 in the same
          words.
       2. NO INLINE `text-decoration: underline`. That declaration is what
          the app-wide block matches on to step a link's WEIGHT by 100, and
          it is `INLINE_LINK`'s default, so it arrives here unless it is
          taken away. 700 to 800 on a line whose width is its text is the
          "get larger" she is describing.

       Keep the class and leave the declaration in and the link both darkens
       AND bolds, which looks deliberate and is not. */
    renderHome(`${v2.replace('offer:v2', 'offer:v3')}`)
    const link = band()!.querySelector<HTMLAnchorElement>('[data-testid="atlas-extension-band-cta"]')!
    expect(link.className).toBe('cre-atlas-band-link')
    expect(link.style.textDecoration).not.toBe('underline')
    expect(link.getAttribute('style')).not.toContain('text-decoration: underline')
    /* The offset belongs to the rule too (3, so it clears the descenders);
       an inline one would silently win. */
    expect(link.style.textUnderlineOffset).toBe('')
    expect(link.style.display).toBe('inline')
  })

  it('leaves for the storefront, where the card sheet’s own extension goes', () => {
    /* ⚠ THE SAME CONSTANT, NOT THE SAME STRING. `STORE_URL` is imported from
       the card sheet so the two cannot drift once product decides which page
       actually sells an extension. */
    renderHome(v2)
    const cta = band()!.querySelector('[data-testid="atlas-extension-band-cta"]') as HTMLAnchorElement
    expect(cta.getAttribute('href')).toBe('https://www.xcelsolutions.com/')
    expect(cta.getAttribute('target')).toBe('_blank')
    expect(cta.getAttribute('rel')).toContain('noopener')
  })
})

/**
 * THE STATE'S OWN GROUND — 2026-12-08, Jillienne: "when the expiration is 7
 * days or less, I want the UI to shift completely to an amber themed block
 * with a secondary style cta … when it is expired, i wnat the ui to shift to
 * the red ui block, with a primary cta button."
 *
 * ⚠ THREE THINGS MOVE TOGETHER AND EACH ONE CAN FAIL ALONE: the ground, the
 * CTA's weight, and whether V3's link survives. A band that turns amber but
 * keeps a text link, or goes red without the fill, is a band that looks
 * almost right in a screenshot and is wrong in the only states anyone is
 * looking at it for.
 *
 * ⚠ AND THE COUNT STILL HAS TO BE ONE. Every case here re-reads `offers()`,
 * because an escalation is a new way for the swap to come apart: these are
 * exactly the tiers where the heads used to draw a button of their own.
 */
describe('the ground the state picks', () => {
  const SECONDARY = 'cre-compass-secondary cre-atlas-home-secondary'
  const PRIMARY = 'cre-compass-primary cre-compass-btn-primary'
  const cta = () => document.querySelector<HTMLElement>('[data-testid="atlas-extension-band-cta"]')!
  const at = (days: string, arm: string, ground = '') =>
    /* `arm` and `ground` are ignored since 2026-12-11 — both flags are retired — except that a ground is still
       put on the URL, as a stale value the band must not obey. */
    `?demo=1&version=eric-atlas-e2e&ff=dashboard-course-expiry:${days}${arm && ground ? `,atlas-extension-band-style:${ground}` : ''}`

  for (const arm of ['v3'] as const) {
    it(`${arm}: seven usable days or fewer is amber, on an outline CTA`, () => {
      /* ⚠ BOTH TIERS INSIDE THE SEVEN, NOT JUST `soon`. `urgent` is the last
         two days of the same window, and it keeps the amber GROUND while the
         row inside it goes red on its own — that is the escalation that still
         has somewhere to go when the band has already changed colour. Spend a
         second ground at two days and the expired state has nothing left. */
      for (const days of ['7', '1']) {
        cleanup()
        renderHome(at(days, arm))
        expect(band()!.getAttribute('data-style')).toBe('amber')
        expect(band()!.style.background).toContain('--color-warning-100')
        expect(cta().className).toBe(SECONDARY)
        expect(offers()).toEqual(['A'])
      }
    })

    it(`${arm}: expired is the course card's grey, on a filled CTA`, () => {
      /* ⚠ THE GROUND IS THE CARD'S, NOT THE ERROR RAMP'S (2026-12-08,
         Jillienne: "change this to the gray background color used in expired
         course cards"). It was Error 100 for about an hour. `--color-primary-100`
         is the token `WHITE_COURSE_HEAD` is drawn on, so the band and the
         card under it are one material — asserted on the token, because a
         hand-matched hex is exactly how the two would come apart.

         The RED IS STILL HERE, in the icon and the hairline: the state cue
         moved off the ground rather than leaving. */
      renderHome(at('-3', arm))
      expect(band()!.getAttribute('data-style')).toBe('expired')
      expect(band()!.style.background).toContain('--color-primary-100')
      expect(band()!.innerHTML).toContain('--color-error-600')
      expect(band()!.innerHTML).toContain('--color-error-300')
      expect(cta().className).toBe(PRIMARY)
      /* Still once — and this is the tier where the head kept a button of
         its own until this morning. */
      expect(offers()).toEqual(['A'])
    })
  }

  it('V3 keeps its link only while nothing is wrong', () => {
    /* ⚠ THE ARMS CONVERGE AS THE URGENCY RISES, and that is the decision, not
       a shortcut: link → outline → fill. V3 starts a rung below V2 and they
       meet. A text link under the loudest ground in the set would be the
       quietest offer in it — and V3's own sentence, which ENDS in the link,
       is a normal-state sentence the escalated copy does not write. */
    renderHome(at('30', 'v3'))
    expect(cta().className).toBe('cre-atlas-band-link')
    expect(cta().tagName).toBe('A')
    for (const days of ['7', '1', '-3']) {
      cleanup()
      renderHome(at(days, 'v3'))
      expect(cta().className).not.toBe('cre-atlas-band-link')
    }
  })

  it('the state picks the ground, and nothing else does', () => {
    /* ⚠ IT WAS "the state outranks the style flag": quiet, beige and solid
       each held at 30 days and each gave way at one day and at expired. With
       Beige decided (2026-12-11) the normal state has one ground, and the
       stale values a saved link might carry move none of the three. */
    for (const ground of ['', 'quiet', 'solid'] as const) {
      cleanup()
      renderHome(at('30', 'v2', ground))
      expect(band()!.getAttribute('data-style'), ground).toBe('beige')
      cleanup()
      renderHome(at('1', 'v2', ground))
      expect(band()!.getAttribute('data-style'), ground).toBe('amber')
      cleanup()
      renderHome(at('-3', 'v2', ground))
      expect(band()!.getAttribute('data-style'), ground).toBe('expired')
    }
  })

  it('every escalated ground is light, and the row never flips', () => {
    /* ⚠ `inverse` IS THE SOLID ARM'S ALONE. It exists to make the row
       legible on CTA 700 — white ink and translucent rules — and on Warning
       100 or Error 100 that is white on a pale tint. The guard is
       `ground === 'solid' && !escalation`; drop the second half and the one
       combination a designer is most likely to try (set solid, then wind the
       clock down) renders a date nobody can read. */
    renderHome(at('1', 'v2', 'solid'))
    const shown = (band()!.textContent ?? '').replace(/\s+/g, ' ')
    expect(shown).toMatch(/Ends on:/)
    expect(band()!.innerHTML).not.toContain('--color-text-inverse')
  })

  it('leaves the words in the normal variant’s ink on every ground', () => {
    /* 2026-12-08, Jillienne, selecting the eyebrow, the row's label and the
       question together on the amber band: "keep this text the black font
       from normal variant".
     *
     * ⚠ THE THREE SHE SELECTED, AND THE ROW'S FIGURE WITH THEM. An earlier
       pass ran every element down the state's own ramp — ground, icon,
       rules, eyebrow, question, row — and the band came out brown. This
       pins the half that must NOT move: whatever a state does to the block,
       the words in it are the words from the quiet band.
     *
     * ⚠ ASSERTED AGAINST QUIET'S OWN RENDER, not against the token names,
       so a change to what "normal" means moves both sides together and this
       case goes on asking the only question worth asking. */
    const inks = () => {
      const b = band()!
      /* ⚠ THE INK, NOT THE WHOLE STYLE ATTRIBUTE. Read as the full string
         this case also pinned every other declaration on these elements — so
         the expired eyebrow going bold (2026-12-08) failed a test about
         COLOUR, for a reason the name gives no hint of. The weight is the
         expired arm's to change; the ink is not. */
      return {
        eyebrow: b.querySelector('p')!.style.color,
        /* ⚠ NULL ONCE ACCESS HAS GONE, like the row above — the expired band
           draws no question either. */
        question: b.querySelector<HTMLElement>('p[style*="flex"]')?.style.color ?? null,
        /* ⚠ UNDEFINED ONCE ACCESS HAS GONE, not missing — the expired band
           draws no row at all; its eyebrow carries the date instead. Read as
           `accessRow()` flat this threw rather than failed, which says
           nothing about ink. */
        row: accessLabels().length ? accessRow().style.color : null,
      }
    }
    renderHome(at('30', 'v2'))
    const normal = inks()
    expect(normal.row).toBe('')
    for (const days of ['7', '1', '-3']) {
      cleanup()
      renderHome(at(days, 'v2'))
      const here = inks()
      expect(here.eyebrow).toBe(normal.eyebrow)
      if (here.question !== null) expect(here.question).toBe(normal.question)
      if (here.row !== null) expect(here.row).toBe(normal.row)
    }
  })
})

/**
 * THE MARK, AND THE ONE PLACE IT IS DRAWN — 2026-12-08, Jillienne: the
 * "hourglass icon, when in amber style/expiring soon should update to the
 * month-exclamation point icon, and this smaller icon should be removed,
 * follow that same logic for the actual expired card too".
 *
 * ⚠ TWO CHANGES THAT ONLY MAKE SENSE TOGETHER. Dropping the 13px tier mark
 * is safe ONLY because the 34px icon has taken the job on; land one without
 * the other and the escalated band either says it twice at two sizes or
 * stops saying it at all. Each case below asserts both ends.
 *
 * ⚠ AND THE HEAD KEEPS ITS OWN. `WhiteCourseMeta` is the head's component,
 * drawn by three surfaces; `mark` defaults to ON and the band is the only
 * caller turning it off. The last case here is what stops that default from
 * being "tidied" into the band's answer.
 */
describe('the band’s mark', () => {
  const at = (days: string, arm = 'v2') =>
    `?demo=1&version=eric-atlas-e2e&ff=dashboard-course-expiry:${days}${arm ? '' : ''}`
  const icon = () => document.querySelector<HTMLElement>('[data-testid="atlas-extension-band"] [data-icon]')!

  it('is an hourglass while there is time, and a flagged date once there is not', () => {
    /* ⚠ THE ATTRIBUTE AND THE GLYPH. `data-icon` alone would pass if the
       label were right and the wrong component rendered under it, which is
       exactly the mistake a swap like this makes. The `viewBox` is the
       cheapest thing that differs between the two cuts — 576 wide for the
       hourglass, 448 for the calendar — and it cannot be set by accident. */
    renderHome(at('30'))
    expect(icon().getAttribute('data-icon')).toBe('hourglass-clock')
    expect(icon().querySelector('svg')!.getAttribute('viewBox')).toBe('0 0 576 512')
    for (const days of ['7', '1', '-3']) {
      cleanup()
      renderHome(at(days))
      expect(icon().getAttribute('data-icon')).toBe('calendar-exclamation')
      expect(icon().querySelector('svg')!.getAttribute('viewBox')).toBe('0 0 448 512')
    }
  })

  it('draws exactly one icon in the band, in every state and both arms', () => {
    /* ⚠ THE COUNT IS THE POINT, the same way `offers()` is. The row used to
       carry a 13px triangle at seven days and a 13px calendar at two and
       once expired — so the states where the big icon now says it are the
       states that had a second one. One, always, on either arm. */
    for (const arm of ['v3'] as const) {
      for (const days of ['30', '7', '1', '-3']) {
        cleanup()
        renderHome(at(days, arm))
        expect(band()!.querySelectorAll('svg')).toHaveLength(1)
      }
    }
  })

  it('carries the row unmarked — the band’s icon is the only mark', () => {
    /* ⚠ INVERTED from "leaves the head's own row alone", which read V1 at
       seven days: no band, and the head's row with its own 13px triangle.
       The head draws no row while the band stands now, so what is left to
       pin is the other half — the band's copy goes in `plain`. */
    renderHome(at('7'))
    expect(band()).not.toBeNull()
    expect(accessRow().querySelectorAll('svg')).toHaveLength(0)
    expect(band()!.querySelectorAll('svg')).toHaveLength(1)
  })
})

/**
 * WHERE THE BAND SITS, AND WHAT IT CALLS THE DATE — 2026-12-08, Jillienne,
 * on the red band: "when expired, move this to the top of the page", and on
 * the amber one's label: 'Change this to "Ends on:"'.
 */
describe('the head’s padding survives a switch between the arms', () => {
  /* 2026-12-08, Jillienne, on the head with V1 picked: "fix padding on this when v1 is selected". The head sat at 40
     a side with ZERO top and bottom — but only after SWITCHING to V1 on the design bar. Loaded straight from the
     URL it drew correctly, which is how it survived a morning of that control being used.

     `HEAD_PAD_WHEN_BAND` overrides the top and bottom while a band arm is on. React, diffing
     `{padding, paddingTop, paddingBottom}` down to `{padding}`, REMOVES the two longhands and never re-applies the
     shorthand they were covering. Four longhands and there is nothing left to re-apply.

     ⚠ THIS READS THE SOURCE, WHICH IS NOT HOW THE REST OF THIS FILE WORKS, and it is the second choice. The
     failure needs a RE-RENDER with a different flag value, and these cases mount `PlatformShell` while the design
     controls that switch the arm live in `AppLayout` above it — there is no control in this tree to click, and a
     fresh mount per arm is exactly the case that always passed. Pinning the rule that makes the bug impossible
     catches it in all three Homes; pinning nothing was the alternative.

     ⚠ ALL THREE, BECAUSE ONLY ONE WAS WRONG. Both Jill Homes have had these longhands since 2026-11-10 with a
     comment saying why; the End-to-End Demo was the file that still carried the shorthand. A rule two files out of
     three already follow is the one that comes back. */
  const HOMES_SRC = ['AtlasHomeEricE2E', 'AtlasHomeJillMain', 'AtlasHomeAffidavitJourney']
  for (const name of HOMES_SRC) {
    it(`${name} writes the course head’s padding as longhands`, async () => {
      /* `process.cwd()` and not `import.meta.url`: vitest rewrites the module's own URL, and the relative read
         resolved to the filesystem root. The suite always runs from the repo root (`npx vitest run`). */
      const src = await readFile(resolve(process.cwd(), `src/components/compass/${name}.tsx`), 'utf8')
      const from = src.indexOf('const WHITE_COURSE_HEAD')
      expect(from, name).toBeGreaterThan(-1)
      const head = src.slice(from, src.indexOf('\n}', from))
      for (const side of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft']) {
        expect(head, `${name} ${side}`).toContain(`${side}: WHITE_HEAD_PAD`)
      }
      // …and NO shorthand beside them: one `padding:` here is the whole bug.
      expect(head.includes('\n  padding:'), `${name} shorthand`).toBe(false)
    })
  }
})

describe('the expired band leads the page', () => {
  /* ⚠ THE `ff=` JOIN, THE SAME ONE `describe.each` USES ABOVE. One of the
     three Homes is reached by a flag of its own, so its query already
     carries `ff=` — appending a second one does not add flags, it replaces
     them, which here drew no band at all on a Home that should have had
     one. Comma when there is already an `ff=`, `&ff=` when there is not. */
  const at = (days: string, q = '?demo=1&version=eric-atlas-e2e') =>
    `${q}${q.includes('ff=') ? ',' : '&ff='}dashboard-course-expiry:${days}`
  /* ⚠ THE HEAD WRAPPER ITSELF, not a control inside it. This read Course
     Overview first, which is on the End-to-End head in every tier but is not
     on all three Homes once access has gone — so the all-Homes case below
     failed on a missing button rather than on a misplaced band. The wrapper
     is the line the band actually moves across, and it carries a testid for
     exactly that. */
  const head = () => document.querySelector<HTMLElement>('[data-testid="atlas-course-head"]')!
  const leads = () =>
    Boolean(band()!.compareDocumentPosition(head()) & Node.DOCUMENT_POSITION_FOLLOWING)

  it('sits under the head in every state but expired', () => {
    /* ⚠ BOTH HALVES, OR THIS PINS NOTHING. Asserting only that the expired
       band leads would pass just as well if the band led in all four states
       — and that is the likelier mistake, since the move is one flag read at
       one call site. The band belongs under the title that names the course
       while the course can still be worked on. */
    for (const days of ['30', '7', '1']) {
      cleanup()
      renderHome(at(days))
      expect(leads()).toBe(false)
    }
  })

  it('closes the gap to the head, on whichever side the head faces it', () => {
    /* 2026-12-08, Jillienne, on the head and the band together: "reduce padding between these". The head's own
       `marginBottom: 8` was set for the PROGRESS ROW below it; with the section's 24 that put 32 between two panels
       about one course. 8 comes back off, leaving 16.
     *
     * ⚠ THE SIDE IS THE WHOLE POINT. The band changes places when access runs out, and a margin pinned to the
       bottom would then be closing a gap the band has left — pulling the PROGRESS row up by 8 while the band sat
       32 clear at the top. Both placements, in one case, or this pins half a rule. */
    renderHome(at('30'))
    expect(head().style.marginBottom).toBe('-8px')
    expect(head().style.marginTop).toBe('')
    cleanup()
    renderHome(at('-3'))
    expect(head().style.marginTop).toBe('-8px')
    // …and the 8 the progress row was given is still there, untouched.
    expect(head().style.marginBottom).toBe('8px')
  })

  it('leads the page once access has gone', () => {
    /* It stops being the course's own business and becomes the reason
       nothing else on the page can be done. A learner who scrolls past a
       disabled Begin Course to find out why has been told in the wrong
       order. */
    renderHome(at('-3'))
    expect(leads()).toBe(true)
    /* And it leads the CARD from inside it — a direct child of the section
       the course head is in, so it takes that column's own width rather
       than needing a second set of margins. */
    const section = band()!.closest('section')!
    expect(section.getAttribute('aria-label')).toBe('Current course')
    expect(band()!.parentElement).toBe(section)
  })

  it('moves on all three Homes, and is still drawn once', () => {
    for (const { q } of HOMES) {
      cleanup()
      renderHome(at('-3', q))
      expect(document.querySelectorAll('[data-testid="atlas-extension-band"]')).toHaveLength(1)
      /* ⚠ ABOVE THE HEAD, NOT ABOVE EVERYTHING. The Jill Homes draw a
         CourseBoxes picker as the section's first child, and the band goes
         BELOW it — that strip chooses which course the page is about, and an
         expiry notice above it would be answering before the question. So
         this reads the band against the head, which is the line that moved,
         rather than against the section's first child, which is not. */
      expect(leads()).toBe(true)
      /* ⚠ AND THE OFFER IS STILL MADE ONCE. Moving a node is the kind of
         edit that gets made twice — added at the top, not removed below —
         and two bands would each carry a Purchase Extension. */
      expect(offers()).toEqual(['A'])
    }
  })

  it('says "Ends on:" in the band and "Course Access Ends:" in the head', () => {
    /* ⚠ THE EYEBROW IS THE REASON, so the two have to be read together. The
       band puts a COURSE ACCESS eyebrow directly over this row; the head has
       nothing above it but the course title, and "Ends on: 05/18/2026" alone
       under a course name does not say what ends. One row, two surfaces, two
       jobs — which is why this is a prop and not a rewording. */
    renderHome(at('30'))
    expect(accessLabels()).toHaveLength(1)
    expect(accessLabels()[0].textContent).toBe('Ends on:')
    expect(band()!.contains(accessLabels()[0])).toBe(true)
    cleanup()
    /* The head still draws its own row where the band stands down — a
       finished course. It was V1 that showed this until 2026-12-11. */
    renderHome('?demo=1&ff=atlas-affidavit-stage:complete')
    expect(band()).toBeNull()
    expect(accessLabels()[0].textContent).toBe('Course Access Ends:')
  })

  it('gives the phone the same words as the screen', () => {
    /* ⚠ `data-short` IS WHAT THE PHONE DRAWS — the mobile breakpoint hides
       the label and renders `attr(data-short)` in its place. Add a wording
       arm and forget it and the label vanishes on a phone, which no desktop
       case would catch. On this arm there is no shorter way to say it, so
       the two strings match; that is the assertion, not an accident.

       ⚠ THE PAST-TENSE ARM IS NOT ASSERTED HERE, and cannot be: since the
       expired band collapsed to its eyebrow (below) nothing draws this row
       expired, so `ends-on`'s "Ended on:" is unreachable. It stays in
       `WhiteCourseMeta` because a wording arm with only a present tense
       would say "Ends on:" about a date that has gone the moment anything
       draws the row expired again. This is the note to read if it does. */
    renderHome(at('30'))
    const label = accessLabels()[0]
    expect(label.textContent).toBe('Ends on:')
    expect(label.getAttribute('data-short')).toBe('Ends on:')
  })

  it('collapses to the eyebrow once access has gone, date and all', () => {
    /* 2026-12-08, Jillienne: "just show the eyebrow text but update it to
       Your Course Access Ended on: mmddyyyy".
     *
     * ⚠ THE ROW HAS TO BE GONE, not merely quiet. Everywhere else this
       segment is a label over a figure; expired there is no count to put
       under the date — `WhiteCourseMeta` already drops it — so the row was
       a date on a line of its own under a label naming the same thing. The
       count here is the assertion: no row, one line, the date in it. */
    renderHome(at('-3'))
    expect(accessLabels()).toHaveLength(0)
    const eyebrow = band()!.querySelector('p')!
    expect(eyebrow.textContent).toBe('Your course access ended on: 05/08/2026')
    /* ⚠ AND THE DATE IS THE ROW'S OWN FORMAT, read off `accessDateLabel`
       rather than written again here. A second `toLocaleDateString` with its
       own options is how one surface comes to read 05/08/2026 and the next
       May 8, 2026 — the drift `WhiteCourseMeta` exists to prevent, one level
       down. */
    expect(eyebrow.textContent).toContain(accessDateLabel(new Date(2026, 4, 8)))
    /* Still the eyebrow, not a sentence wearing its own styles: uppercase and
       tracked, the way the column's four labels are. */
    expect(eyebrow.getAttribute('style')).toContain('uppercase')
    expect(eyebrow.getAttribute('style')).toContain(`letter-spacing: ${ATLAS_SECTION_EYEBROW.letterSpacing}`)
  })

  it('says it once: no question beside the eyebrow', () => {
    /* 2026-12-08, Jillienne, selecting the question on the red band:
       "remove". The eyebrow said "YOUR COURSE ACCESS ENDED ON: 05/08/2026"
       and the paragraph beside it said "Your course access has ended." — the
       same thing twice in a row, in two type treatments.
     *
     * ⚠ AND THE HAIRLINE WITH IT, which is not a second decision: it is
       there to divide the deadline from the question about it, so with the
       question gone it would be a line between a sentence and a button. One
       `<p>`, one rule, the CTA still at the right-hand edge. */
    renderHome(at('-3'))
    expect(band()!.querySelectorAll('p')).toHaveLength(1)
    expect(band()!.textContent).not.toMatch(/has ended/)
    expect(band()!.querySelectorAll('span[aria-hidden]')).toHaveLength(2)
    /* ⚠ THE CTA IS STILL PUSHED RIGHT. `TITLE`'s `flex: 1 1 0%` was what
       did that; with the question gone the deadline segment takes the basis
       over. Dropped, the button walks back up the band to sit against the
       sentence — which renders perfectly cleanly and is plainly wrong. */
    const deadline = band()!.querySelector('div')!
    expect(deadline.style.flex).toBe('1 1 0%')
  })

  it('still asks a question in every other state', () => {
    /* The other half of the case above: `expired` is the only tier the
       question leaves, and a guard written one tier too wide would strip it
       from the two states where the band's whole job is to ask. */
    for (const days of ['30', '7', '1']) {
      cleanup()
      renderHome(at(days))
      expect(band()!.querySelectorAll('p')).toHaveLength(2)
      expect(band()!.querySelectorAll('span[aria-hidden]')).toHaveLength(3)
    }
  })

  it('bolds that sentence, and only that one', () => {
    /* 2026-12-08, Jillienne, selecting the expired eyebrow: "make this a
       bold".
     *
     * ⚠ BOTH HALVES. In every other state this is a LABEL over the date it
       names, and it is 400 because the four eyebrows down the column beside
       it are — a label outweighing its own figure emphasises the wrong
       thing. Expired it is the whole of what the segment says, with nothing
       under it. Asserting only the bold would pass just as well if every
       eyebrow in the band had gone heavy. */
    renderHome(at('-3'))
    expect(band()!.querySelector('p')!.style.fontWeight).toBe('700')
    for (const days of ['30', '7', '1']) {
      cleanup()
      renderHome(at(days))
      expect(band()!.querySelector('p')!.style.fontWeight).toBe('')
    }
  })
})
