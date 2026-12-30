import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import { FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { LearningPathsPanelProvider } from '@/components/learning/LearningPathsPanelContext'
import { JumpBackInPanelProvider } from '@/components/dashboard/JumpBackInPanelContext'
import { PlatformShell } from '@/components/layout/PlatformShell'
import { courseExpiryTier, usableDaysLeft } from '@/data/courseExpiry'
import { EXPIRY_PICKER, resolveExpiry } from '@/data/courseFixtures'
import { FEATURE_FLAGS } from '@/context/FeatureFlagContext'
import { FIXTURE_TODAY } from '@/data/myCoursesFixtures'
import { isoPlusDays } from '@/lib/studyPace'

/**
 * THE COURSE CARD'S EXPIRATION WARNINGS — 2026-10-20, Jillienne, bringing to
 * the Atlas Home the treatment `hybrid-course-expiry` proved on Hybrid —
 * Pacing Exploration on 2026-10-07.
 *
 * ⚠ TWO SUBJECTS, AND THE FIRST IS THE ONE THAT BIT. The tiers are easy to
 * see; the OFF-BY-ONE underneath them was not. The header counted days until
 * the access date while `resolveCeiling` has always planned against the last
 * USABLE day (expiry minus one) — so "30 days to complete" sat directly above
 * a study plan built on 29, and "under seven days" would have warned a day
 * before the figure beside it justified. Both read `usableDaysLeft` now.
 */
afterEach(cleanup)

/* ⚠ NO PINS ANY MORE — 2026-12-11. This file pinned `atlas-extension-offer:v1`
   (2026-12-08) and `atlas-home-pacing:off` (2026-12-11) so it could go on
   reading the HEAD's access row and button and the RING CARD under it. Both
   flags were decided and retired on 2026-12-11 — V3 and On — so neither arm
   is drawn. The V1 pin said what to do when that happened: "these cases
   should be rewritten or retired, not re-pinned". So:

     - the access row and the offer are read in `AtlasExtensionBand`, which
       is where they are drawn; the tiers are the same four;
     - the dial is read in the course head, where the pacing Home puts it;
     - the ring card's expired arrangement — "Progress paused", the "You
       completed 36%…" message above the dial, the hairline under it — is
       not on this Home, and its four cases are gone. They are named at the
       describe they left, and in the `atlas-home-pacing` Archive row. */
function renderHome(rawSearch: string) {
  /* `atlas-upsell-band` off (2026-12-30): these cases read the Course Access band it stands in for; `AtlasUpsellBand.test.tsx` reads it on. */
  const search = rawSearch.includes('ff=') ? rawSearch.replace('ff=', 'ff=atlas-upsell-band:off,') : `${rawSearch}&ff=atlas-upsell-band:off`
  /* ⚠ THE SEARCH HAS TO BE ON `window.location`, NOT ONLY ON THE ROUTER
     ENTRY. The demo controls read the real address, so a `replaceState` that
     drops the query renders the 30-day default and every pinned case quietly
     tests the same thing. */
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

/** The whole meta row, whitespace-insensitive — it is built from six spans. */
/* ⚠ THE SPANS CARRY NO SPACES BETWEEN THEM — the row is a flex line and its
   `gap` does the spacing, so `textContent` reads "29 daysto complete". One
   space is inserted at every element boundary here rather than writing
   `\\s*` into each assertion, which is how a test comes to pass on
   "29 daysto" and nobody notices the line is unreadable. */
const band = () => screen.getByTestId('atlas-extension-band')
const bandIcon = () => band().querySelector('[data-icon]')!.getAttribute('data-icon')
const courseHead = () => screen.getByTestId('atlas-course-head')
const metaRow = () => {
  /* The band, since 2026-12-11 — it draws the head's own `WhiteCourseMeta`
     under a Course access eyebrow, so the wording is "Ends on:". */
  const row = band()
  return [...row.querySelectorAll('*')]
    .filter((el) => el.children.length === 0)
    .map((el) => el.textContent ?? '')
    .join(' ')
    .replace(/\s+/g, ' ')
    .replace(/ ,/g, ',')
    .trim()
}

describe('one definition of the last usable day', () => {
  it('is expiry minus one, and it is SIGNED', () => {
    /* ⚠ THE SIGN IS LOAD-BEARING, not an oversight. `resolveCeiling` feeds
       this straight into `daysToCeiling` and `hardEndIso`; clamping at zero
       would put an expired course's hard end at today and tell
       `noPaceMessage` the deadline is still ahead. Printing clamps; the
       model does not. */
    expect(usableDaysLeft(isoPlusDays(FIXTURE_TODAY, 30), FIXTURE_TODAY)).toBe(29)
    expect(usableDaysLeft(isoPlusDays(FIXTURE_TODAY, 1), FIXTURE_TODAY)).toBe(0)
    expect(usableDaysLeft(isoPlusDays(FIXTURE_TODAY, -3), FIXTURE_TODAY)).toBe(-4)
    expect(usableDaysLeft(undefined, FIXTURE_TODAY)).toBeNull()
  })

  it('is what the pace model already used, so the two cannot drift again', async () => {
    /* The point of moving it: `resolveCeiling` now reads the same function
       the header prints from. Asserted through the model's own output rather
       than by reading its source. */
    const { resolveCeiling } = await import('@/lib/studyPace')
    const { daysToCeiling } = resolveCeiling({
      today: FIXTURE_TODAY,
      hoursRemaining: 20,
      accessExpiresAt: isoPlusDays(FIXTURE_TODAY, 30),
    })
    expect(daysToCeiling).toBe(usableDaysLeft(isoPlusDays(FIXTURE_TODAY, 30), FIXTURE_TODAY))
  })
})

describe('the four tiers', () => {
  const at = (days: number) =>
    courseExpiryTier({ status: 'in-progress', expiresAt: isoPlusDays(FIXTURE_TODAY, days) }, FIXTURE_TODAY)

  it('counts in USABLE days, not days until the date', () => {
    /* 8 days until the date is 7 usable — inside the week, so it warns. 9 is
       8 usable and does not. Off by one here is the whole bug this carries
       the fix for. */
    expect(at(9)).toBe('normal')
    expect(at(8)).toBe('soon')
  })

  it('steps soon → urgent → expired at 7, 2 and 0', () => {
    expect(at(8)).toBe('soon')
    expect(at(4)).toBe('soon')
    expect(at(3)).toBe('urgent')
    expect(at(1)).toBe('urgent')
    // The date IS the day access dies, so reaching it is already expired.
    expect(at(0)).toBe('expired')
    expect(at(-3)).toBe('expired')
  })

  it('never warns a learner who has finished — ruling 5', () => {
    /* The same ruling `courseExpiryState` checks first, for the same reason:
       the deadline was met, so the date is irrelevant. */
    expect(
      courseExpiryTier({ status: 'completed', expiresAt: isoPlusDays(FIXTURE_TODAY, 1) }, FIXTURE_TODAY),
    ).toBe('normal')
  })

  it('says nothing when there is no date at all', () => {
    expect(courseExpiryTier({ status: 'in-progress' }, FIXTURE_TODAY)).toBe('normal')
  })
})

describe('what the Atlas Home course card prints', () => {
  it('counts the usable days, not the days until the date', () => {
    /* The visible half of the off-by-one: this row read "30 days to
       complete" against a 30-day window until 2026-10-20. */
    renderHome('?demo=1&ff=dashboard-course-expiry:30')
    expect(metaRow()).toMatch(/29 days to complete/)
    expect(metaRow()).not.toMatch(/30 days to complete/)
  })

  it('warns inside the week, and the icon comes with it', () => {
    renderHome('?demo=1&ff=dashboard-course-expiry:7')
    /* ⚠ "LEFT to complete" ON THE WARNING TIERS (2026-10-21, the direct ask).
       The unwarned row says "29 days to complete" — a quantity to plan
       against; once it is being warned about, the sentence is about what
       REMAINS, and the word carries that without a second colour. The
       unwarned wording is asserted in the case above, so both survive. */
    expect(metaRow()).toMatch(/6 days left to complete/)
    /* ⚠ THE ICON IS PART OF THE STATE, not decoration — it is the cue that
       survives a greyscale screen, where the tone alone says nothing. In the
       band it is the BAND's own mark that changes (the row inside goes in
       `plain`); in the head it was a 13px mark on the row. */
    expect(band().getAttribute('data-style')).toBe('amber')
    expect(bandIcon()).toBe('calendar-exclamation')
  })

  it('does not say "0 days" on the last day', () => {
    /* A literal "0 days to complete" reads as a bug rather than as urgency,
       and the row has to carry the one state where the count runs out. */
    renderHome('?demo=1&ff=dashboard-course-expiry:1')
    expect(metaRow()).toMatch(/Today is the last day/)
    expect(metaRow()).not.toMatch(/0 days/)
  })

  it('leaves the 30-day default unwarned', () => {
    // The shipped default must not open on an amber card.
    renderHome('?demo=1')
    expect(band().getAttribute('data-style')).toBe('beige')
    expect(bandIcon()).toBe('hourglass-clock')
  })
})

describe('Expired is a row on the Expires control', () => {
  it('is offered, as a NEGATIVE day count rather than a new concept', () => {
    /* A signed number flows through `chosenExpiryDays` and the access-date
       arithmetic untouched; a string sentinel would need a branch in every
       consumer. Three days past is the figure `hybrid-course-expiry` used. */
    const row = EXPIRY_PICKER.find((o) => o.label === 'Expired')
    expect(row, 'Expired should be on the picker').toBeTruthy()
    expect(row!.value).toBe(-3)
    expect(resolveExpiry('-3')).toBe(-3)
  })

  it('leads the list — the rows run most urgent to least', () => {
    expect(EXPIRY_PICKER[0].label).toBe('Expired')
    expect(EXPIRY_PICKER[1].label).toBe('1 day')
  })

  it('exists in the CATALOG too, not only in the dropdown', () => {
    /* ⚠ THE TRAP THIS SUITE EXISTS FOR, and it has bitten twice on this axis
       already: the row lives in `EXPIRY_PICKER` (what renders) AND in the
       flag's `variants` (the catalog's copy). In one and not the other, the
       control offers a value its own catalog does not know. */
    const flag = FEATURE_FLAGS.find((f) => f.key === 'dashboard-course-expiry')!
    const catalog = (flag.variants ?? []).map((v) => v.value)
    for (const row of EXPIRY_PICKER) {
      expect(catalog, `${row.label} should be in the catalog`).toContain(String(row.value))
    }
  })
})

describe('Purchase Extension', () => {
  /* ⚠ THE BAND MAKES THE OFFER, IN EVERY TIER — decided 2026-12-11. These
     cases were about the course HEAD's button (V1 of `atlas-extension-offer`):
     absent unwarned, to the left of Course Overview from a week out, outlined
     in the tier's own amber then red, primary and alone once expired. The
     head is never handed that button now. What is pinned is the same ladder
     where it is drawn: a link in the sentence, an outline button, a filled
     one. `AtlasExtensionBand.test.tsx` has the band's own detail. */
  const ctas = () =>
    [...document.querySelectorAll('button, a')]
      .map((b) => (b.textContent ?? '').trim())
      .filter((t) => /^(Purchase Extension|Purchase an extension|Course Overview|Begin Course|Resume Course)$/.test(t))
  const headButtons = () => [...courseHead().querySelectorAll('button')].map((b) => (b.textContent ?? '').trim())
  const offer = () => screen.getByTestId('atlas-extension-band-cta')

  it('is a link in the band’s sentence while there is no warning', () => {
    renderHome('?demo=1&ff=dashboard-course-expiry:30')
    expect(headButtons()).not.toContain('Purchase Extension')
    expect(offer().tagName).toBe('A')
    expect(offer().textContent).toBe('Purchase an extension')
    expect(offer().className).toBe('cre-atlas-band-link')
  })

  it('becomes a button from a week out — in the band, never in the head', () => {
    renderHome('?demo=1&ff=dashboard-course-expiry:7')
    expect(headButtons()).not.toContain('Purchase Extension')
    expect(band().contains(offer())).toBe(true)
    expect(offer().textContent).toBe('Purchase Extension')
    expect(ctas().filter((t) => /^Purchase/.test(t))).toEqual(['Purchase Extension'])
  })

  it('keeps the brand’s outline on the amber ground, not the tier’s colour', () => {
    /* ⚠ INVERTED from "wears the tier's own colour, not the brand's". The
       head's button was built from `warning-700`; the band's is the Home's
       own secondary, because an amber outline on an amber ground stops
       reading as something to press. */
    renderHome('?demo=1&ff=dashboard-course-expiry:7')
    expect(offer().className).toMatch(/cre-compass-secondary/)
    expect(offer().style.color).toBe('')
  })

  it('stays amber through the urgent tier', () => {
    /* ⚠ INVERTED from "turns red with the urgent tier". The band has one
       warning ground for the whole last week; red is kept for the row's own
       words and for nothing at all until access has gone. */
    renderHome('?demo=1&ff=dashboard-course-expiry:1')
    expect(band().getAttribute('data-tier')).toBe('urgent')
    expect(band().getAttribute('data-style')).toBe('amber')
    expect(offer().className).toMatch(/cre-compass-secondary/)
  })

  it('is the ONLY cta once access has ended, and it is the primary', () => {
    /* ⚠ THE TWO HALVES ARE ONE DECISION (2026-10-20, Jillienne: "when
       expired, keep it the primary color — because when expired, the other
       cta will not be visible on the card", then "course overview will also
       not be available bc they will not have access any longer"). Extend is
       primary BECAUSE nothing else is left: there is no course to begin and
       no overview to open. In the band since 2026-12-11, and above the head. */
    renderHome('?demo=1&ff=dashboard-course-expiry:-3')
    expect(ctas()).toEqual(['Purchase Extension'])
    expect(headButtons()).toEqual([])
    expect(offer().className).toMatch(/cre-compass-primary/)
    expect(offer().style.color).toBe('')
  })

  it('drops the count entirely past the date', () => {
    renderHome('?demo=1&ff=dashboard-course-expiry:-3')
    expect(metaRow()).toMatch(/Your course access ended on: \d{2}\/\d{2}\/\d{4}/)
    expect(metaRow()).not.toMatch(/to complete/)
  })
})

describe('Complete Coursework once access has ended', () => {
  const journeyList = () =>
    [...document.querySelectorAll('ol')].find((o) => /Pre-Licensing/.test(o.textContent ?? ''))!

  it('marks every stop with the calendar-exclamation, not a ring', () => {
    /* 2026-10-20, Jillienne: "the Complete coursework section will also need
       to be shown as Calendar-exclamation icon instead of the open circles
       that they could select." The rings are spans with no glyph, so an icon
       on every row is the assertion — one each, never two. */
    /* ⚠ COLORADO IS PINNED so Step 1 is its four rows (2026-12-03). The
       stages are per state now and the Affidavit row goes in a state that
       signs nothing after the exam — the count below is a sanity guard on
       the list this case reads, not the subject of it. */
    renderHome('?demo=1&ff=dashboard-course-expiry:-3,affidavit-v2-state:CO')
    const rows = [...journeyList().children]
    expect(rows.length).toBeGreaterThan(3)
    for (const li of rows) {
      expect(li.querySelectorAll('svg').length, li.textContent ?? '').toBe(1)
    }
  })

  it('stops inviting a click on the live stop', () => {
    /* ⚠ THE HALF THAT WOULD HAVE LOOKED LIKE A BUG. The current row's title
       carries `cre-atlas-journey-link` — blue, underlined on hover — so an
       unavailable row would have been the one thing left asking to be
       clicked, right beside the icon saying it cannot be. */
    renderHome('?demo=1&ff=dashboard-course-expiry:-3')
    expect(journeyList().querySelectorAll('.cre-atlas-journey-link').length).toBe(0)
  })

  it('flattens the live stop to match the rows under it', () => {
    /* 2026-10-20, Jillienne: "make the title not bold so it matches all the
       things below". SemiBold and the primary ink are how that row says
       "you are here"; with the window closed nobody is anywhere, and one
       bold dark line over five grey ones reads as a live stop. Weight AND
       colour — either alone still stands out. */
    renderHome('?demo=1&ff=dashboard-course-expiry:-3')
    const titles = [...journeyList().children].map((li) => li.children[1] as HTMLElement)
    const weights = new Set(titles.map((t) => t.style.fontWeight))
    const colors = new Set(titles.map((t) => t.style.color))
    expect(weights, 'every row should carry one weight').toEqual(new Set(['400']))
    expect(colors.size, 'every row should carry one colour').toBe(1)
  })

  it('keeps the live stop emphasised while access remains', () => {
    // The guard on the guard: the flattening is expiry's, not everyone's.
    renderHome('?demo=1')
    const titles = [...journeyList().children].map((li) => li.children[1] as HTMLElement)
    expect(titles[0].style.fontWeight).toBe('600')
    expect(new Set(titles.slice(1).map((t) => t.style.fontWeight))).toEqual(new Set(['400']))
  })

  it('leaves the rings alone while access remains', () => {
    // The guard: this treatment must not leak into the ordinary card.
    renderHome('?demo=1')
    const rows = [...journeyList().children]
    for (const li of rows) {
      expect(li.querySelectorAll('svg').length, li.textContent ?? '').toBe(0)
    }
    expect(journeyList().querySelectorAll('.cre-atlas-journey-link').length).toBe(1)
  })
})

describe('the expired card loses the brand blue', () => {
  /* ⚠ FIND THE CARD, NOT "ANY DIV WITH THIS TOKEN". The first guard here did
     the latter and failed the moment the expired card adopted
     `--color-atlas-tan-100`: the LEFT COLUMN is drawn on that token in every
     state, so the search found the column and reported the ordinary card as
     grey. The course card is the panel the access line sits inside. */
  /* `atlas-course-head` IS the card — the padded, radiused panel. It was
     found by walking up from the access line until 2026-12-11, when that
     line left the head for the band. */
  const courseCard = () => courseHead()

  it('grounds the card in the Course Progress card’s own material', () => {
    /* 2026-10-20, Jillienne: "lets change the background color of that
       container when expired to be a lighter gray style", then "have it
       match the same background as the course progress". Primary 100 is the
       brand's "this is your live course" ground and a closed window should
       not wear it; Neutral 100 stood here for a few minutes and read as a
       different surface above the column rather than the same card in
       another state. */
    renderHome('?demo=1&ff=dashboard-course-expiry:-3')
    expect(courseCard().style.background).toContain('atlas-tan-100')
  })

  it('says when access ended once, in the band, ahead of the card', () => {
    /* ⚠ INVERTED from "keeps the access line under the title, where it has
       always been" — which pinned the head's ruled meta row after a grey
       header strip was tried and reverted (2026-10-20). The band carries the
       line now, and once access has gone it leads the page (2026-12-08:
       "when expired, move this to the top of the page"). Still exactly once. */
    renderHome('?demo=1&ff=dashboard-course-expiry:-3')
    expect(screen.getAllByText(/Course Access End|access ended on/i).length).toBe(1)
    expect(band().textContent).toMatch(/^Your course access ended on: /)
    expect(band().compareDocumentPosition(courseHead()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('renames the eyebrow to Expired', () => {
    /* 2026-10-20, Jillienne, on "CURRENT COURSE": "lets make that change to
       Expired". It is the card's first line, and the last label still
       claiming the course is live. */
    renderHome('?demo=1&ff=dashboard-course-expiry:-3')
    expect(screen.getByText('Expired')).toBeTruthy()
    expect(screen.queryByText('Current course')).toBeNull()
  })

  it('keeps the section’s landmark name, which is a place and not a state', () => {
    /* ⚠ `aria-label` STAYS "Current course". Renaming a landmark by its
       contents' state makes the page's structure change shape under a
       screen-reader user mid-session. The visible eyebrow is the state. */
    renderHome('?demo=1&ff=dashboard-course-expiry:-3')
    expect(screen.getByLabelText('Current course')).toBeTruthy()
  })

  it('leaves the ordinary card blue', () => {
    renderHome('?demo=1')
    expect(courseCard().style.background).toContain('primary-100')
    expect(metaRow()).toMatch(/29 days to complete/)
    expect(band().compareDocumentPosition(courseHead()) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy()
    expect(screen.getByText('Current course')).toBeTruthy()
  })
})

describe('an expired course has been studied', () => {
  it('shows real progress rather than a learner who never began', () => {
    /* 2026-10-20, Jillienne: "when expired, lets show some sort of progress
       as most users would have at least started the course before
       expiration." */
    renderHome('?demo=1&ff=dashboard-course-expiry:-3')
    expect(screen.getByLabelText(/Course progress \d+% complete/).getAttribute('aria-label')).not.toMatch(/ 0% /)
  })

  it('moves the RUNG, so the journey agrees with the dial', () => {
    /* ⚠ THE FAILURE THIS RULES OUT. Nudging the ring alone would print 36%
       over a lesson row still reading "0 of 36" and a journey with nothing
       ticked — three figures from one state, disagreeing. The substitution
       is at `progressPick`, so every reader of it moves together. */
    renderHome('?demo=1&ff=dashboard-course-expiry:-3')
    expect(screen.getByText(/Pre-Licensing Education \(\d+ of 36 completed\)/).textContent).not.toMatch(/\(0 of 36/)
  })

  it('leaves an unexpired course at whatever Progress says', () => {
    // The guard: expiry supplies a default, it does not overrule the axis.
    renderHome('?demo=1')
    expect(screen.getByLabelText('Course progress 0% complete')).toBeTruthy()
  })

  it('does not overrule an explicit Progress pick', () => {
    /* Only the DEFAULT rung is substituted. A reviewer who has chosen a
       state keeps it, expired or not. */
    /* ⚠ ONE `ff`, COMMA-SEPARATED — the parser reads `get('ff')` and splits
       on commas, so a second `ff=` in the query is silently dropped and the
       case would test the default rung instead of a picked one. */
    /* ⚠ AND THE AFFIDAVIT JOURNEY PINNED OFF (2026-12-01,
       `feat/atlas-affidavit-stages`). That flag defaults ON on its branch —
       the rule for product work — and its Home reads its own six-stage
       ladder rather than `atlas-v3-progress`, so on the branch build this
       case pinned a rung the Home on screen does not read and landed back on
       the default. The case is about THIS Home's Progress axis, so it names
       the Home it is about. `AtlasAffidavitJourney.test.tsx` carries the
       same guarantee for the fork's own ladder. */
    renderHome('?demo=1&ff=dashboard-course-expiry:-3,atlas-v3-progress:milestone,atlas-affidavit-journey:off')
    expect(screen.getByLabelText('Course progress 75% complete')).toBeTruthy()
  })
})

describe('the column goes once access has ended, and the dial stays', () => {
  /* ⚠ REWRITTEN 2026-12-11, when `atlas-home-pacing` was decided ON. This
     was "the column stops at the dial once access has ended": on the ring
     card the dial lived IN the column, so expiry cut the column off under it
     and rearranged what was left — the eyebrow became "Progress paused", a
     "You completed 36% of this course before your access ended…" message
     went above the dial, and the hairline under it went. The pacing Home
     keeps the dial in the course head, so the column has nothing left to
     show and goes whole. Four cases about that arrangement went with it
     (the message above the dial, its wording, the eyebrow rename, the
     hairline while access remains); the greyed arc and the dropped plan are
     still pinned, where they are now drawn. */
  const visibleSections = () =>
    [...document.querySelectorAll('section[aria-label]')]
      .filter((s) => !s.closest('[style*="display: none"]'))
      .map((s) => s.getAttribute('aria-label'))
  const arc = () =>
    screen.getByRole('img', { name: /^Course progress/ }).querySelectorAll('circle')[1] as SVGCircleElement

  it('drops the plan — pace, projected finish, goal date, performance', () => {
    /* 2026-10-20, Jillienne: "when expired, all of the other things below
       the Course progress will not show". Everything in the column describes
       a PLAN, and there is none once the window has closed. */
    renderHome('?demo=1&ff=dashboard-course-expiry:-3,atlas-readiness-section:on')
    expect(visibleSections()).not.toContain('Study pace')
    expect(visibleSections().some((n) => /Performance score/.test(n ?? ''))).toBe(false)
    expect(screen.queryByText(/Not enough access left/)).toBeNull()
    expect(screen.queryByText(/Exam readiness/i)).toBeNull()
  })

  it('keeps the dial, which is the argument for the extension', () => {
    renderHome('?demo=1&ff=dashboard-course-expiry:-3')
    const dial = screen.getByLabelText(/Course progress 36% complete/)
    expect(courseHead().contains(dial)).toBe(true)
  })

  it('greys the arc, and does not rename anything', () => {
    /* 2026-10-20, Jillienne: "change the progress color to a dark gray color
       instead of the blue". The blue is the brand's live-and-moving colour;
       the figure has stopped. The "Progress paused" eyebrow that came with
       it was the ring card's and is not drawn. */
    renderHome('?demo=1&ff=dashboard-course-expiry:-3')
    expect(arc().style.stroke).toContain('neutral-800')
    expect(screen.queryByText('Progress paused')).toBeNull()
    expect(screen.queryByText(/before your access ended/)).toBeNull()
  })

  it('leaves the brand arc alone while access remains', () => {
    renderHome('?demo=1')
    expect(arc().style.stroke).toContain('compass-page-button')
  })

  it('leaves the whole plan standing while access remains', () => {
    /* The 11 December column's own labels, so its flag arm is pinned
       (2026-12-29, `atlas-home-pacing-kpis`). */
    renderHome('?demo=1&ff=atlas-readiness-section:on,atlas-home-pacing-kpis:off')
    expect(visibleSections()).toContain('Study pace')
    expect(screen.getByText('Projected finish')).toBeTruthy()
    expect(screen.getByText('Your goal date')).toBeTruthy()
  })
})
