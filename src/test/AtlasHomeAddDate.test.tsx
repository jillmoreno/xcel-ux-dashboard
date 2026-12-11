import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import { FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { LearningPathsPanelProvider } from '@/components/learning/LearningPathsPanelContext'
import { JumpBackInPanelProvider } from '@/components/dashboard/JumpBackInPanelContext'
import { PlatformShell } from '@/components/layout/PlatformShell'
import { clearExamDate, readExamDate, writeExamDate } from '@/data/examDateStore'
import { FIXTURE_TODAY } from '@/data/myCoursesFixtures'
import { formatPaceDateLong, isoPlusDays } from '@/lib/studyPace'

/**
 * ADD DATE, WIRED — 2026-10-20, Jillienne: "now wire the add date button on the
 * jill version".
 *
 * ⚠ WHAT IS PINNED IS THE ROUND TRIP, not the calendar. `main`'s Home accepts an
 * exam date and refuses to act on it, because it owns neither prompt and a date
 * it cannot show or clear dead-ends the pace card. This version earns the date
 * back by being able to take it, print it and remove it — so the cases below
 * are exactly those three plus the consequence, and a regression in any one of
 * them puts the baseline's bug back on a page that now has no excuse for it.
 */
afterEach(() => {
  cleanup()
  clearExamDate()
})
beforeEach(clearExamDate)

/* ⚠ THE RING CARD IS PINNED — 2026-12-11. `atlas-home-pacing` is ON on its
   branch (the flag rule), and it swaps the column this file reads for
   `AtlasPaceDatesColumn` and moves the ring into the head. The ring card
   still exists behind the flag's off side and is still what main draws, so
   the pin says "this file is about the ring card", not "ignore the default".
   The pacing column has its own file, `AtlasHomePacing.test.tsx`. */
const PACING_OFF = 'atlas-home-pacing:off'
function renderHome(version = 'jill-atlas-main', ff = '') {
  const pins = ff ? ff.replace('ff=', `ff=${PACING_OFF},`) : `&ff=${PACING_OFF}`
  window.history.replaceState({}, '', `/dashboard-rebrand?demo=1&version=${version}${pins}`)
  return render(
    <MemoryRouter initialEntries={[`/dashboard-rebrand?demo=1&version=${version}`]}>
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

describe('the Add Date prompt on Jill/Atlas-Main', () => {
  /* ⚠ THE CARD IS THE DEFAULT PROMPT HERE (2026-10-20) — no `?journey=full`,
     and no pill above the steps. Both were true a few hours earlier; the mock
     put the whole exam question inside Step 2. */
  it('asks inside Step 2, on a bare route', () => {
    renderHome()
    expect(screen.getByText('When is your exam?')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Add Date' })).toBeTruthy()
    expect(screen.queryByText('Do you know your state exam date?')).toBeNull()
  })

  it('opens the Figma calendar — on the DEMO clock, not the wall clock', () => {
    renderHome()
    fireEvent.click(screen.getByRole('button', { name: 'Add Date' }))
    /* `AtlasExamCalendar`'s footer, which is how we know it is that grid and
       not `ExamScheduleWidget`'s ("Save exam date"). */
    expect(screen.getByRole('button', { name: 'Set Exam Date' })).toBeTruthy()
    /* ⚠ THE CASE THE MOCK COULD NOT SHOW, and the reason the clock is a prop.
       The calendar defaults to `new Date()` — Eric's card still does — and on
       this page that opened October 2026 over a pace model anchored to May. */
    const month = FIXTURE_TODAY.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    expect(screen.getByRole('grid', { name: month })).toBeTruthy()
  })

  it('writes the picked day to the store, and prints it back', () => {
    /* ⚠ 14 DAYS, SO IT IS IN THE MONTH THE PICKER OPENS ON. It seeds from
       `today` (the fixture, 2026-05-11), so anything past May would need the
       month arrows first — a different test from this one, which is about the
       round trip to the store. */
    const iso = isoPlusDays(FIXTURE_TODAY, 14)
    renderHome()
    fireEvent.click(screen.getByRole('button', { name: 'Add Date' }))
    /* ⚠ THE LABEL IS BUILT FROM PARTS HERE, and importing a `longDate` is the
       trap this comment exists to mark. The picker labels a day "Monday, May
       25, 2026" using its OWN local `longDate` (`ExamScheduleWidget`, built
       from `iso.split('-')`, per the rule `examDateStore` and `studyPace` both
       state). The exported `longDate` in `learningPathsHomeUtil` does
       `new Date(value)`, which parses ISO as UTC and renders the day BEFORE in
       any western timezone — so matching with it picked the cell one to the
       left and this test failed with '2026-05-24' against '2026-05-25',
       looking exactly like an off-by-one in the wiring. It was not. */
    const [yy, mm, dd] = iso.split('-').map(Number)
    const label = new Date(yy, mm - 1, dd).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
    /* ⚠ `gridcell`, NOT `button`. `AtlasExamCalendar` gives each day
       `role="gridcell"` inside a `role="grid"` — the Figma card's own
       accessibility shape, which `ExamScheduleWidget`'s picker does not use. */
    const day = screen.getByRole('gridcell', { name: label })
    fireEvent.click(day)
    fireEvent.click(screen.getByRole('button', { name: 'Set Exam Date' }))
    expect(readExamDate()).toBe(iso)
    /* The third screen: the prompt becomes a finished STOP on Step 2. */
    expect(screen.getByText('Scheduled')).toBeTruthy()
    /* Split across two spans like the pace row — the date, then the count. */
    expect(
      screen.getByText(
        (_t, el) => /\|\s+\d+ Days$/.test(el?.textContent?.trim() ?? '') &&
          (el?.textContent ?? '').startsWith(label),
      ),
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Edit' })).toBeTruthy()
  })

  /* ⚠ ONE SUBTRACTION, PRINTED TWICE — the defect visible inside the mock,
     where one date read "29 Days" in Step 2 and "18 days" on the pace card
     because the two were counted off different clocks. */
  it('counts the days once, for both places that print them', () => {
    writeExamDate(isoPlusDays(FIXTURE_TODAY, 18))
    renderHome()
    expect(screen.getByText(/\|\s+18 Days/)).toBeTruthy()
    expect(screen.getByText(/FLORIDA STATE EXAM/)).toBeTruthy()
    /* ⚠ TWO LINES NOW, NOT A ` · ` PAIR — 2026-10-20, when the figure rows
       were split to the two edges and the note moved under the figure
       ("the (days remaining) small text underneath the date"). This read the
       joined string, which the separator is what made readable; the SUBJECT
       is unchanged — one subtraction reaching both places — so it matches
       the figure block that holds the pair instead. */
    const date = formatPaceDateLong(isoPlusDays(FIXTURE_TODAY, 18))
    const figure = screen.getByText(date).parentElement!
    /* ⚠ "(in 18 days)" SINCE 2026-10-20 ("change them both to (in ## days)"),
       which is also when Estimated completion gained a count of its own. The
       parentheses are the point: the line is a gloss on the date above it,
       not a second figure. The SUBJECT is still one subtraction reaching
       both places — Step 2's stop and this row. */
    expect(figure.textContent).toBe(`${date}(in 18 days)`)
  })

  /**
   * BOTH FIGURES COUNT, AND IN ONE VOICE (2026-10-20, Jillienne: "add the
   * days underneath this section too. change them both to (in ## days)").
   *
   * ⚠ THE PHRASING IS THE SUBJECT, not the arithmetic — the case above
   * already pins that the exam's count is the page's one subtraction. What
   * can drift here is the two rows falling back into two voices, which is
   * the state this replaces: a bare "18 days" under the exam and nothing at
   * all under the completion date.
   */
  it('counts under the completion date too, in the same parenthesised form', () => {
    renderHome()
    const completion = screen.getByText('Estimated completion').parentElement!
    expect(completion.textContent).toMatch(/\(in \d+ days?\)$/)
  })

  it('says "(today)" rather than "(in 0 days)" on the day itself', () => {
    /* Reachable only on the exam row — a reviewer can type today's date, and
       `paceFit.days` never lands on zero. */
    /* ⚠ `isoPlusDays(FIXTURE_TODAY, 0)`, NOT `FIXTURE_TODAY` — the fixture
       is a Date and the store takes `YYYY-MM-DD`, so writing it directly
       fails the regex, stores nothing, and the case passes or fails on a
       page with no exam date at all. */
    writeExamDate(isoPlusDays(FIXTURE_TODAY, 0))
    renderHome()
    expect(screen.getByText('(today)')).toBeTruthy()
    expect(screen.queryByText('(in 0 days)')).toBeNull()
  })

  it('keeps the singular at one day out', () => {
    writeExamDate(isoPlusDays(FIXTURE_TODAY, 1))
    renderHome()
    expect(screen.getByText('(in 1 day)')).toBeTruthy()
  })

  /* ⚠ THE CASE THAT ENTITLES THE PAGE TO READ THE DATE AT ALL. Without Remove
     this Home would be acting on an input it cannot undo, which is the whole of
     the bug `main`'s copy was fixed for — so this is not a convenience test. */
  /* ⚠ REMOVE LIVES IN THE CALENDAR'S FOOTER since 2026-10-20 ("move 'remove'
     to the left side of this line, make it a red link cta"), so the way out is
     Edit → Remove. One click deeper than it was, and still the thing that
     entitles this page to let an exam date drive the pace model. */
  it('removes it again, via Edit, and the prompt comes back', () => {
    writeExamDate(isoPlusDays(FIXTURE_TODAY, 40))
    renderHome()
    expect(screen.queryByRole('button', { name: 'Remove' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(readExamDate()).toBeNull()
    expect(screen.getByRole('button', { name: 'Add Date' })).toBeTruthy()
  })

  it('…and Remove is not offered while a first date is being set', () => {
    renderHome()
    fireEvent.click(screen.getByRole('button', { name: 'Add Date' }))
    expect(screen.getByRole('button', { name: 'Set Exam Date' })).toBeTruthy()
    /* Nothing to destroy yet — a red control that does nothing is worse than
       no control. */
    expect(screen.queryByRole('button', { name: 'Remove' })).toBeNull()
  })

  /* ⚠ AND THE CONSEQUENCE, WHICH IS CORRECT HERE AND WRONG ON MAIN. An exam
     inside the review buffer means no pace fits, and this page may say so
     because Remove is sitting beside the date that caused it. The same input on
     `eric-atlas-e2e` is refused — see `AtlasHomeExamDate.test.tsx`. */
  it('lets a too-close exam bind the pace card — with a way out two clicks off', () => {
    writeExamDate(isoPlusDays(FIXTURE_TODAY, 8))
    renderHome()
    expect(screen.getByText(/complete the coursework in the time remaining/)).toBeTruthy()
    /* ⚠ THE WAY OUT IS WALKED, NOT ASSERTED PRESENT. Since Remove moved into
       the calendar's footer, "a dead end" and "a way out" differ only by
       whether Edit opens the calendar — so the case clicks it. If Edit ever
       stops opening the calendar, the pace card becomes the dead end `main`'s
       copy was fixed for and this is what says so. */
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(readExamDate()).toBeNull()
    expect(screen.queryByText(/complete the coursework in the time remaining/)).toBeNull()
  })

  it('…while the End-to-End Demo still refuses the same date', () => {
    writeExamDate(isoPlusDays(FIXTURE_TODAY, 8))
    renderHome('eric-atlas-e2e')
    expect(screen.queryByText(/complete the coursework in the time remaining/)).toBeNull()
    expect(screen.getByText(/Week Goal/)).toBeTruthy()
  })

  /* ⚠ THE PILL IS NOT ON THIS VERSION ANY MORE, and is not deleted either — it
     is Eric's position, exported and unreferenced, one line from returning.
     `AtlasCompassSeam.test.tsx` is what guards it where it still draws. */
  it('does not also ask in the pill above the steps', () => {
    renderHome()
    expect(screen.queryByRole('button', { name: /Not Yet/ })).toBeNull()
  })

  /* ⚠ THE JOURNEY IS ONE TREATMENT, NOT THREE CHANGES — 2026-10-20, after
     Jillienne caught Step 3. Making Step 2 draw the exam card unconditionally
     left Step 3 and the State Requirements button on `?journey=full`, so a bare
     visit got the walk's Step 2 beside the non-walk Step 3 — a shape neither
     the demo nor either mock has ever had. These two cases are the halves that
     have to move together. */
  it('draws the walk’s Step 3 — a stop, not a recitation', () => {
    renderHome()
    /* ⚠ SCOPED TO THE STEP. "Applying for a License" is also a Quick Links
       row, so an unscoped query matches two and tells you nothing about which
       shape Step 3 is in. */
    const step3 = within(screen.getByRole('region', { name: 'Get Licensed in Florida' }))
    expect(step3.getByText('Applying for a License')).toBeTruthy()
    expect(step3.queryByText(/Apply online, then submit/)).toBeNull()
    /* ⚠ THE JOURNEY'S BUTTON IS STATE-PREFIXED ("Florida State
       Requirements"); Quick Links carries a plain "State Requirements" row
       that stays either way. A loose matcher catches the wrong one and the
       case can never pass. */
    expect(screen.queryByRole('button', { name: 'Florida State Requirements' })).toBeNull()
  })

  it('…while the End-to-End Demo keeps the recitation on a bare route', () => {
    // The "150 scored" line is the exam-date step's to replace when it is on.
    renderHome('eric-atlas-e2e', '&ff=atlas-exam-date-step:off')
    const step3 = within(screen.getByRole('region', { name: 'Get Licensed in Florida' }))
    expect(step3.getByText(/Apply online, then submit/)).toBeTruthy()
    expect(screen.getByText(/150 scored questions/)).toBeTruthy()
  })
})
