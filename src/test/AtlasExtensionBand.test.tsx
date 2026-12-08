import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import { FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { LearningPathsPanelProvider } from '@/components/learning/LearningPathsPanelContext'
import { JumpBackInPanelProvider } from '@/components/dashboard/JumpBackInPanelContext'
import { PlatformShell } from '@/components/layout/PlatformShell'

/**
 * THE EXTENSION OFFER'S SURFACE — `atlas-extension-offer`, 2026-12-07/08.
 *
 * V1 is what main draws: the course head's own Purchase Extension button.
 * V2 is a standing band under the head, offering from the moment the course
 * has an access date, with the head's pre-expiry button suppressed.
 *
 * ⚠ WHAT THIS FILE IS REALLY FOR IS THE SWAP, NOT THE BAND. Drawing a band is
 * hard to get wrong and easy to see. Getting the offer made TWICE on one
 * screen, or NOT AT ALL, is neither — both render cleanly and neither errors.
 * So every V2 case counts the offers on the page rather than asserting the
 * band exists, and the expired cases are here because that is the state where
 * "not at all" would be worst: nothing else is left to do.
 *
 * ⚠ ALL THREE HOMES, BECAUSE THE CONTROL REACHES ALL THREE. `versionInScope`
 * hands a flag scoped to `eric-atlas-e2e` to Jill/Atlas-Main, whose Home is
 * `AtlasHomeAffidavitJourney` by default and `AtlasHomeJillMain` with the
 * journey off. A mount on one of the three is a control that does nothing on
 * the other two, which is exactly the defect this pins against.
 */
afterEach(cleanup)

function renderHome(search: string) {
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

/** Every Purchase Extension on the page, the head's button and the band's
 *  link alike — the count is the thing under test. */
const offers = () =>
  [...document.querySelectorAll('button, a')]
    .filter((el) => (el.textContent ?? '').trim() === 'Purchase Extension')
    .map((el) => el.tagName)

const band = () => document.querySelector<HTMLElement>('[data-testid="atlas-extension-band"]')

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

  it('V1 is the default, and it draws no band', () => {
    /* The baseline does not move until someone picks V2 — the whole reason
       `defaultVariant` is 'v1' rather than the flag being off. */
    renderHome(at('30'))
    expect(band()).toBeNull()
  })

  it('V2 offers outside the warning window, where V1 offers nothing at all', () => {
    /* The point of the band: 30 days out, V1's head has no button on any of
       the three Homes. */
    renderHome(at('30'))
    expect(offers()).toEqual([])
    cleanup()
    renderHome(at('30', ',atlas-extension-offer:v2'))
    expect(band()).not.toBeNull()
    expect(offers()).toEqual(['A'])
  })

  it('V2 makes the offer ONCE inside the warning window', () => {
    /* ⚠ THE CASE THE FLAG EXISTS FOR. Seven days out the head carries the
       button on the Jill Homes and the band would sit under it — the same
       offer twice on one screen. V2 suppresses the head's. */
    renderHome(at('7', ',atlas-extension-offer:v2'))
    expect(band()).not.toBeNull()
    expect(offers()).toEqual(['A'])
  })

  it('V2 leaves the expired head alone — band gone, button kept', () => {
    /* ⚠ NOT SYMMETRY FOR ITS OWN SAKE. The band offers MORE time, which is
       not what an expired learner is buying, so it goes; the head's primary
       is then the only action on the card and must stay. Suppressing both
       would leave the page with no way forward and nothing would error. */
    renderHome(at('-3', ',atlas-extension-offer:v2'))
    expect(band()).toBeNull()
    expect(offers()).toEqual(['BUTTON'])
  })

  it('V1 keeps the access row in the header', () => {
    renderHome(at('30'))
    const rows = screen.getAllByText(/Course Access End/)
    expect(rows).toHaveLength(1)
    expect(band()).toBeNull()
  })

  it('V2 MOVES the access row into the band — once, not twice', () => {
    /* ⚠ THE COUNT IS THE ASSERTION (2026-12-08, Jillienne: hide it from the
       header area and put it in the band). Rendering it in the band is the
       easy half; the half that breaks quietly is the head going on drawing
       it, which puts one deadline on the screen twice with four rules
       stacked between the title and the buttons and errors nowhere. */
    renderHome(at('30', ',atlas-extension-offer:v2'))
    const rows = screen.getAllByText(/Course Access End/)
    expect(rows).toHaveLength(1)
    expect(band()!.contains(rows[0])).toBe(true)
  })

  it('and it is the head’s row, not a retelling of it', () => {
    /* ⚠ ONE DEADLINE, ONE SOURCE. The band is handed the very props the
       head would have had, so the figures cannot drift: the same date, and
       the same USABLE-day count the pace model plans against. */
    renderHome(at('30', ',atlas-extension-offer:v2'))
    /* ⚠ NO SPACES BETWEEN THE SPANS — the row is a flex line and its `gap`
       does the spacing, so `textContent` reads "29 daysto complete". The
       same trap `AtlasCourseExpiry.test.tsx` documents. */
    const shown = (band()!.textContent ?? '').replace(/\s+/g, ' ')
    expect(shown).toMatch(/Course Access Ends: ?\d{2}\/\d{2}\/\d{4}/)
    expect(shown).toMatch(/29 days ?to complete/)
  })
})

describe('the band’s own arms', () => {
  const v2 = '?demo=1&ff=dashboard-course-expiry:30,atlas-extension-offer:v2'

  it('leads with the deadline and asks the question under it', () => {
    /* 2026-12-08, Jillienne: the row above the copy, one rule. The ORDER is
       the decision — the deadline is the fact and the question is what it
       raises — so this reads positions rather than mere presence. */
    renderHome(v2)
    const text = (band()!.textContent ?? '').replace(/\s+/g, ' ')
    expect(text.indexOf('Course Access Ends')).toBeGreaterThanOrEqual(0)
    expect(text.indexOf('Course Access Ends')).toBeLessThan(text.indexOf('Need more time to study'))
    /* One rule, and it is the bottom one: the row leads, so a top rule would
       only underline the band's own padding.

       ⚠ `borderTopStyle`, NOT `borderTopWidth` AND NOT THE ATTRIBUTE. jsdom
       will not expand a shorthand holding a `var()`, so `borderTopWidth`
       reads empty whether or not the rule is there — which is how the first
       version of this case passed while the line was plainly on screen. And
       `border-top: none` serialises back out as `border-top: medium`, so the
       attribute text is no good either. The style is the one part that
       survives both. */
    const row = screen.getByText(/Course Access End/).closest('div')!
    expect(row.style.borderTopStyle).toBe('none')
    expect(row.style.borderBottom).toMatch(/1px solid/)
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

  it('offers three grounds, quiet by default', () => {
    renderHome(v2)
    expect(band()!.getAttribute('data-style')).toBe('quiet')
    for (const ground of ['solid', 'beige', 'beige-deep'] as const) {
      cleanup()
      renderHome(`${v2},atlas-extension-band-style:${ground}`)
      expect(band()!.getAttribute('data-style')).toBe(ground)
    }
  })

  it('beige is the Course progress panel\u2019s own tan, not a near-enough one', () => {
    /* \u26a0 THE TOKEN, READ OFF THE RENDERED PANEL (2026-12-08). "The Beige
       that matchs the course progress background" is a match or it is
       nothing \u2014 two warm greys a step apart down one page look like a
       rendering fault, not a palette. */
    renderHome(`${v2},atlas-extension-band-style:beige`)
    expect(band()!.style.background).toContain('--color-atlas-tan-100')
    /* And no edge: the panel it matches has none. Transparent, not absent —
       quiet's hairline is part of the band's height, so dropping the border
       outright would make this ground two pixels shorter than the others. */
    expect(band()!.style.border).toBe('1px solid transparent')
    cleanup()
    // And the deep arm is the dial's own track, for the same reason.
    renderHome(`${v2},atlas-extension-band-style:beige-deep`)
    expect(band()!.style.background).toContain('--color-atlas-nav-rule')
  })

  it('and beige keeps the light ground\u2019s ink \u2014 only solid flips the row', () => {
    renderHome(`${v2},atlas-extension-band-style:beige`)
    const row = screen.getByText(/Course Access End/).closest('div')!
    expect(row.style.color).not.toContain('text-inverse')
    /* And the question is the Journey rows' ink, a step below the headings
       (2026-12-08) — not the page heading's, which is the course title's. */
    expect(screen.getByText(/Need more time to study/).style.color)
      .toBe('var(--color-text-secondary)')
  })

  it('flips the access row’s ink on the solid ground, tone and all', () => {
    /* ⚠ THE ROW IS BUILT FOR A LIGHT PAGE. Neutral 700 on CTA 700 is
       unreadable, and so are Warning 700 and Error 600 — so `inverse` moves
       the same three states to the light steps of the same ramps rather than
       dropping the tone, which would lose the urgency cue entirely. */
    renderHome(`${v2},atlas-extension-band-style:solid`)
    const row = screen.getByText(/Course Access End/).closest('div')!
    expect(row.style.color).toContain('text-inverse')
    expect(row.style.borderTopColor).not.toContain('primary-200')
    cleanup()
    // Seven days out, the same row on the same ground wears Warning 300.
    renderHome('?demo=1&ff=dashboard-course-expiry:7,atlas-extension-offer:v2,atlas-extension-band-style:solid')
    expect(screen.getByText(/Course Access End/).closest('div')!.style.color).toContain('warning-300')
  })

  it('wears the head’s own button classes, and paints no ground of its own', () => {
    /* ⚠ TWO DEFECTS, ONE CAUSE (2026-12-08, Jillienne: "hovering over this
       should not change the size, and also there should be no white
       background of the button").

       The CTA was a CLASSLESS anchor with hand-rolled colours. That painted
       Neutral 50 over whichever ground was behind it, and it walked into the
       app-wide text-link rule (tokens.css, Eric 2026-11-18), which steps
       `a:not([class])` from inline 700 to 800 on hover — `:not([class])`
       being its whole test for "this anchor is a text link". The button is
       `nowrap` and its width is its text, so it grew on hover.

       ⚠ SO THE CLASS IS THE ASSERTION, and jsdom cannot check it any other
       way: tokens.css is not loaded here, so `backgroundColor` reads empty
       whether the class would make it transparent or not. What this case can
       see is the two things that were actually wrong — that the anchor is
       classed at all (which is what takes it out of the text-link rule), and
       that no arm re-paints a background inline over the class. */
    for (const ground of ['quiet', 'solid', 'beige', 'beige-deep'] as const) {
      cleanup()
      renderHome(`${v2},atlas-extension-band-style:${ground}`)
      const cta = band()!.querySelector<HTMLElement>('[data-testid="atlas-extension-band-cta"]')!
      expect(cta.className, ground).toBe('cre-compass-secondary cre-atlas-home-secondary')
      expect(cta.style.background, ground).toBe('')
      expect(cta.style.backgroundColor, ground).toBe('')
    }
  })

  it('moves the solid arm’s CTA by the variable, not by three properties', () => {
    /* `.cre-atlas-home-secondary` reads `--color-atlas-home-secondary-ink`
       for ink, border AND the 8% tint it mixes for hover, and it sets
       `border-color` with `!important`. On the dark ground an inline border
       would simply lose, and the hover would go on mixing the light-ground
       steel into a tint invisible against CTA 700. Repointing the variable
       moves all three at once. */
    renderHome(`${v2},atlas-extension-band-style:solid`)
    const cta = band()!.querySelector<HTMLElement>('[data-testid="atlas-extension-band-cta"]')!
    expect(cta.style.getPropertyValue('--color-atlas-home-secondary-ink')).toBe('var(--color-text-inverse)')
    /* And the arm adds no border colour of its own: what is left inline is
       `HEADER_BUTTON`'s shared transparent base, the same on every ground,
       which the class overrides. An inverse border HERE would be the version
       that cannot survive the `!important`. */
    expect(cta.style.borderColor).toBe('transparent')
    cleanup()
    renderHome(`${v2},atlas-extension-band-style:quiet`)
    expect(band()!.querySelector<HTMLElement>('[data-testid="atlas-extension-band-cta"]')!.style.borderColor)
      .toBe('transparent')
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
