import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import { FEATURE_FLAGS, FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { LearningPathsPanelProvider } from '@/components/learning/LearningPathsPanelContext'
import { JumpBackInPanelProvider } from '@/components/dashboard/JumpBackInPanelContext'
import { DashboardRebrandPage } from '@/pages/DashboardRebrandPage'
import { AtlasTopNav } from '@/components/layout/AtlasTopNav'
import { END_TO_END_VERSION } from '@/pages/endToEndDemo'

/**
 * THE ATLAS↔COMPASS SEAM (2026-10-16) — Course Overview on the Atlas course
 * card opens Anjani's Compass on the End-to-End row's walk, and ONLY there.
 *
 * ⚠ THE THREE CASES ARE ONE DECISION, so they live together. Jillienne's ask
 * came with a condition — "still allow eric to play with those pages on his
 * branch, but not promote it to the prototype" — which means the seam is
 * worthless if it is bought by removing anything of his. The third case is
 * what holds that: his overview must still render. If a later change unwires
 * his pages to tidy this up, that case fails and says why.
 *
 * `?journey=full` is the row marker; `endToEndDemo.ts` says why it is a URL
 * param and not a flag (one flag value per build, two rows on that build).
 */

const DASH = '/dashboard-rebrand'

function Probe() {
  const { search } = useLocation()
  return <span data-testid="search">{search}</span>
}

/* ⚠ V1, PINNED — 2026-12-08, when `atlas-extension-offer` took V3 as its
   default ("set this as the default when the course access is more then 7
   days"). V3 moves the access row and the Purchase Extension button OUT of
   the course head and into the standing band, which is most of what this
   file reads. Pinning the arm here keeps these cases about the HEAD's own
   arrangement — which still exists, behind V1, and is still what main
   draws. The band has its own file.

   ⚠ NOT A WORKAROUND FOR A BROKEN DEFAULT. If the head stops being drawn
   at all, these cases should be rewritten or retired, not re-pinned — the
   pin says "this file is about V1", not "ignore the default". */
const OFFER_V1 = 'atlas-extension-offer:v1'
const withV1 = (search: string) =>
  search.includes('atlas-extension-offer')
    ? search
    : search.includes('ff=')
      ? search.replace('ff=', `ff=${OFFER_V1},`)
      : `${search}${search.includes('?') ? '&' : '?'}ff=${OFFER_V1}`

/* ⚠ THE SEAM IS OFF ON MAIN SINCE 2026-12-10, so every case that is ABOUT
   the seam has to ask for it. Jillienne, on the Prototypes card's link:
   "literally rip out the compass course experience side. This link needs to
   be ALL Atlas only." The behaviour did not go anywhere — the three flags
   did, to off — so these cases turn them back on rather than being deleted.
   That is the point of keeping them: the seam still has to WORK, it just no
   longer happens by default on the one link that gets handed out. */
const SEAM_ON =
  'e2e-course-overview-opens-compass:on,e2e-begin-opens-compass-session:on,e2e-pace-here-opens-compass:on'
const withSeam = (search: string) =>
  search.includes('ff=') ? search.replace('ff=', `ff=${SEAM_ON},`) : `${search}&ff=${SEAM_ON}`

/* ⚠ THE RING CARD IS PINNED — 2026-12-11. `atlas-home-pacing` is ON on its
   branch (the flag rule), and it swaps the column this file reads for
   `AtlasPaceDatesColumn` and moves the ring into the head. The ring card
   still exists behind the flag's off side and is still what main draws, so
   the pin says "this file is about the ring card", not "ignore the default".
   The pacing column has its own file, `AtlasHomePacing.test.tsx`. */
const PACING_OFF = 'atlas-home-pacing:off'
function renderDashboard(rawSearch: string) {
  const search = withV1(rawSearch).replace('ff=', `ff=${PACING_OFF},`)
  window.history.replaceState({}, '', `${DASH}${search}`)
  return render(
    <MemoryRouter initialEntries={[`${DASH}${search}`]}>
      <AccountProvider>
        <FeatureFlagProvider>
          <LearningPathsPanelProvider>
            <JumpBackInPanelProvider>
              <Probe />
              {/* The header's nav is mounted BESIDE the page, as the shell
                  mounts it — the round trip needs both halves: Course
                  Overview lives on the page, Home lives up here. */}
              <div data-testid="header">
                <AtlasTopNav />
              </div>
              <div data-testid="page">
                <Routes>
                  <Route path={DASH} element={<DashboardRebrandPage />} />
                </Routes>
              </div>
            </JumpBackInPanelProvider>
          </LearningPathsPanelProvider>
        </FeatureFlagProvider>
      </AccountProvider>
    </MemoryRouter>,
  )
}

/* ⚠ TWO BUTTONS SAY "COURSE OVERVIEW" once the header is mounted — the Atlas
   course CARD's, which is this suite's subject, and the Top Nav's pill, which
   is Eric's and goes to his page by design. They are told apart by WHICH HALF
   of the shell they are in, not by order: a `getAllByRole(...)[0]` picked the
   nav's and turned the first case green against the wrong button. */
async function clickCourseOverview() {
  const button = within(screen.getByTestId('page')).getAllByRole('button', { name: 'Course Overview' })[0]
  await act(async () => {
    fireEvent.click(button)
  })
}

/** Begin Course sits beside Course Overview on the card. */
async function clickBeginCourse() {
  const page = within(screen.getByTestId('page'))
  const button =
    page.queryAllByRole('button', { name: 'Begin Course' })[0] ??
    page.getAllByRole('button', { name: 'Resume Course' })[0]
  await act(async () => {
    fireEvent.click(button)
  })
}

/** Home lives in the header half. */
async function clickHome() {
  const home = within(screen.getByTestId('header')).getByRole('button', { name: 'Home' })
  await act(async () => {
    fireEvent.click(home)
  })
}

const sectionNow = () => new URLSearchParams(screen.getByTestId('search').textContent ?? '').get('section')

afterEach(cleanup)

describe('Course Overview on the End-to-End row’s walk', () => {
  it('the flag is OFF in the committed baseline — main\u2019s link is Atlas only', () => {
    /* 2026-12-10. It was ON from 2026-10-16 until Jillienne asked for the
       handed-out link to be "ALL Atlas only". If this ever reads `true`
       again, the Prototypes card's one link walks into Compass. */
    const flag = FEATURE_FLAGS.find((f) => f.key === 'e2e-course-overview-opens-compass')
    expect(flag).toBeDefined()
    expect(flag?.defaultEnabled).toBe(false)
  })

  it('and the button is drawn, not removed — it simply does nothing', async () => {
    renderDashboard(`?demo=1&version=${END_TO_END_VERSION}&journey=full`)
    const before = sectionNow()
    await clickCourseOverview()
    expect(sectionNow(), 'the default walk stays on Atlas').toBe(before)
  })

  it('opens Compass Learning, and keeps the walk’s marker on the address', async () => {
    renderDashboard(withSeam(`?demo=1&version=${END_TO_END_VERSION}&journey=full`))
    await clickCourseOverview()
    expect(sectionNow(), 'Anjani’s Compass, not Eric’s Atlas overview').toBe('compass')
    const params = new URLSearchParams(screen.getByTestId('search').textContent ?? '')
    expect(params.get('journey'), 'the rest of the walk is still the walk').toBe('full')
    // A stale course page must not ride along into Compass.
    expect(params.get('coursePage')).toBeNull()
  })

  it('does NOT change Eric’s Atlas Learning tile — no journey marker, no seam', async () => {
    // The tile that is not Jillienne's renders the same component. This is the
    // case that fails if the seam is ever widened into a build-wide flag.
    /* ⚠ ERIC'S TILE IS NAMED BY ITS LITERAL ID, twice over — 2026-10-20. These
   three cases said
   `?demo=1&section=dashboard` and relied on the bare route resolving to HIS
   version, which it did while `eric-atlas-e2e` was the brand default. It is
   not: Jill/Atlas-Main took the default that day, so a bare route now draws
   HER Home and this file was quietly asserting against the wrong page — the
   pill case failed, and the other two passed on a page they were not written
   for, which is worse. The version is spelled out now, which is what a file
   about Eric's tile should have done from the start. */
    renderDashboard('?demo=1&section=dashboard&version=eric-atlas-e2e')
    const before = screen.getByTestId('search').textContent
    await clickCourseOverview()
    expect(screen.getByTestId('search').textContent, 'Eric’s tile is untouched').toBe(before)
  })

  /* ── THE WAY BACK ─────────────────────────────────────────────────
   * Home in Compass returns to Atlas Home. This ALREADY WORKED when the seam
   * went in — `AtlasTopNav`'s Home copies the address and deletes `section`,
   * so the marker rides home with it — and that is exactly why it is pinned
   * here: it works by a property of code that has nothing to do with this
   * seam, and would break silently if that nav ever rebuilt its params
   * instead of copying them. The round trip is the feature; one half of it
   * being incidental is not a reason to leave it unheld.
   *
   * `?journey=full` SURVIVING is the half that matters most. Lose it and the
   * reviewer is returned to a dashboard that behaves like Eric's tile, and
   * Course Overview goes dead again — the walk quietly stops being the walk,
   * with nothing on screen to say so.
   */
  it('Home in Compass returns to Atlas Home, carrying the walk with it', async () => {
    renderDashboard(`?demo=1&version=${END_TO_END_VERSION}&journey=full&section=compass`)
    await clickHome()
    const params = new URLSearchParams(screen.getByTestId('search').textContent ?? '')
    expect(params.get('section'), 'back out of Compass').toBeNull()
    expect(params.get('journey'), 'and still on the walk — Course Overview must still reach Compass').toBe('full')
  })

  it('the round trip is closed: Course Overview out, Home back, Course Overview out again', async () => {
    // Walking it twice is the point — a one-way marker would pass the two
    // cases above and still strand a reviewer on the second lap.
    renderDashboard(withSeam(`?demo=1&version=${END_TO_END_VERSION}&journey=full`))
    await clickCourseOverview()
    expect(sectionNow()).toBe('compass')

    await clickHome()
    expect(sectionNow()).toBeNull()

    await clickCourseOverview()
    expect(sectionNow(), 'the second lap must work exactly like the first').toBe('compass')
  })

  it('off: the walk’s button is inert again, as it was before the seam', async () => {
    renderDashboard(`?demo=1&version=${END_TO_END_VERSION}&journey=full&ff=e2e-course-overview-opens-compass:off`)
    await clickCourseOverview()
    expect(sectionNow()).not.toBe('compass')
  })
})

/**
 * BEGIN COURSE — the second half of the seam (2026-10-16, Jillienne with the
 * button selected: "make this button go into the compass course").
 *
 * ⚠ IT LANDS SOMEWHERE DIFFERENT FROM COURSE OVERVIEW, and that is the whole
 * reason it is its own flag rather than a widening of the first: Course
 * Overview opens Anjani's DASHBOARD, Begin Course opens a LESSON. Two buttons
 * side by side, two destinations, two promotion decisions.
 */
describe('Begin Course on the End-to-End row’s walk', () => {
  it('the flag is OFF in the committed baseline, and is its own key', () => {
    const flag = FEATURE_FLAGS.find((f) => f.key === 'e2e-begin-opens-compass-session')
    expect(flag).toBeDefined()
    expect(flag?.defaultEnabled).toBe(false)
    // Not folded into the Course Overview flag — see the describe note.
    expect(FEATURE_FLAGS.find((f) => f.key === 'e2e-course-overview-opens-compass')).toBeDefined()
  })

  it('opens the Compass SESSION, not Anjani’s dashboard and not Eric’s course page', async () => {
    renderDashboard(withSeam(`?demo=1&version=${END_TO_END_VERSION}&journey=full`))
    await clickBeginCourse()
    const params = new URLSearchParams(screen.getByTestId('search').textContent ?? '')
    expect(params.get('section')).toBe('compass')
    // The lesson view — this param is what separates it from Course Overview,
    // which lands on the same section with no session.
    expect(params.get('session'), 'the lesson, not the dashboard').toBe('1')
    // …and not Eric's Atlas Course page, which is where it went before.
    expect(params.get('coursePage'), 'a stale course page must not ride along').toBeNull()
    expect(params.get('journey'), 'still on the walk').toBe('full')
  })

  it('the two buttons land in DIFFERENT places', async () => {
    // If these ever agree, one of the two flags has quietly absorbed the other
    // and a reviewer has lost a destination with no error to say so.
    renderDashboard(withSeam(`?demo=1&version=${END_TO_END_VERSION}&journey=full`))
    await clickCourseOverview()
    const overview = new URLSearchParams(screen.getByTestId('search').textContent ?? '')
    expect(overview.get('section')).toBe('compass')
    expect(overview.get('session'), 'Course Overview is the dashboard, not a lesson').toBeNull()
  })

  it('does NOT change Eric’s Atlas Learning tile', async () => {
    renderDashboard('?demo=1&section=dashboard&version=eric-atlas-e2e')
    const before = screen.getByTestId('search').textContent
    await clickBeginCourse()
    expect(screen.getByTestId('search').textContent, 'Eric’s tile is untouched').toBe(before)
  })

  it('off: the walk’s Begin Course is inert again', async () => {
    renderDashboard(
      `?demo=1&version=${END_TO_END_VERSION}&journey=full&ff=e2e-begin-opens-compass-session:off`,
    )
    await clickBeginCourse()
    expect(
      new URLSearchParams(screen.getByTestId('search').textContent ?? '').get('session'),
    ).toBeNull()
  })
})

/**
 * THE WAY HOME FROM A LESSON (2026-10-16, Jillienne: "this course needs to
 * have a header that matches Atlas header so user can get back to HOME").
 *
 * Begin Course puts a reviewer INSIDE a Compass lesson, and the session's
 * shipped arm takes the whole screen with no Home in its own bar — so the
 * walk ended somewhere with no way back. On the walk the session takes the
 * in-shell arm instead, which is Anjani's own control borrowed, not
 * re-pointed: `full-screen` is still what ships and still what her tile opens.
 */
describe('the walk’s lesson keeps a way home', () => {
  it('the flag is on in the committed baseline, and does NOT move Anjani’s default', () => {
    const ours = FEATURE_FLAGS.find((f) => f.key === 'e2e-session-keeps-atlas-header')
    expect(ours?.defaultEnabled).toBe(true)
    // Hers is untouched — the arm is her decision, on her surface.
    const hers = FEATURE_FLAGS.find((f) => f.key === 'compass-session-chrome')
    expect(hers?.defaultVariant, 'full-screen is still what ships').toBe('full-screen')
    expect(hers?.owner).toBe('anjani')
  })

  /* ⚠ A STALE `session` IS THE BUG THIS FOUND, and it is the kind that reads
   * as someone else's fault. Home dropped `section` and `coursePage` but not
   * `session`, so going Home LOOKED right and then the next pick of Compass
   * re-entered the lesson — from the Start control or the header — because
   * the lesson's param was still on the address. Unreachable until Begin
   * Course started putting reviewers in sessions, which is why it had never
   * bitten. Found by walking it, not by reading it. */
  it('Home drops the lesson’s session param, so Compass opens the dashboard next', async () => {
    renderDashboard(`?demo=1&version=${END_TO_END_VERSION}&journey=full&section=compass&session=1`)
    await clickHome()
    const params = new URLSearchParams(screen.getByTestId('search').textContent ?? '')
    expect(params.get('section'), 'out of Compass').toBeNull()
    expect(params.get('session'), 'and out of the lesson — not just out of the section').toBeNull()
    expect(params.get('journey'), 'still on the walk').toBe('full')
  })
})

/**
 * THE WALK'S STUDY JOURNEY STEPS (2026-10-16, Jillienne, selecting them one at
 * a time). Step 2 asks about the exam date instead of reciting figures, Step 3
 * loses its detail, and the State Requirements button goes.
 *
 * ⚠ THE PROMPT IS MOVED, NOT COPIED, and the count below is what holds that.
 * It used to stand above the steps; if a later change puts it back there
 * without taking it out of Step 2, the same question is on screen twice and
 * nothing else would complain.
 */
describe('the walk’s Study Journey steps', () => {
  it('is on in the committed baseline', () => {
    expect(FEATURE_FLAGS.find((f) => f.key === 'e2e-walk-journey-steps')?.defaultEnabled).toBe(true)
  })

  it('prompts for the exam date in place of the figures, exactly once', () => {
    /* ⚠ IT ASKS NOTHING SINCE 2026-10-19. The line was "Do you know your
       state exam date?" with Yes / Not Yet. It is "When is your exam?" now,
       with one filled Add Date beside it and Exam Information as a second
       stop under it. The COUNT is what this case is really for and is
       unchanged: the prompt is moved into Step 2, not copied there. */
    /* ⚠ COLORADO IS PINNED (2026-12-03). The affidavit journey defaults on
       for this version, and since the stages became per-state the Affidavit
       row belongs to the states that sign AFTER the exam — the State
       control's default is Florida, which does not. Pinning the state keeps
       this case about the shared ORDER, which is what it is for;
       `AtlasAffidavitLadder.test.ts` owns the per-state rule. */
    renderDashboard(`?demo=1&version=${END_TO_END_VERSION}&journey=full&ff=affidavit-v2-state:CO`)
    const page = within(screen.getByTestId('page'))
    expect(page.queryByText(/150 scored questions/)).toBeNull()
    expect(page.queryByText(/Apply online, then submit/)).toBeNull()
    expect(page.getAllByText('When is your exam?')).toHaveLength(1)
    expect(page.getAllByRole('button', { name: 'Add Date' })).toHaveLength(1)
    // The question's two answers went with the question.
    expect(page.queryByText('Do you know your state exam date?')).toBeNull()
    expect(page.queryByRole('button', { name: /Not Yet/ })).toBeNull()
    /* The second stop opens the SAME sheet Quick Links' own Exam Information
       opened — two of them on the page until 2026-11-18, when the rail's row
       went (Eric). One now: the step's. */
    expect(page.getAllByRole('button', { name: 'Exam Information' })).toHaveLength(1)
    /* Step 3 gained the same shape on 2026-10-19 — "add a circle link
       option, blue style, under this that is: Applying for a License" — and
       it opens the rail's sheet — one of these now too, the rail's row gone (2026-11-18). */
    expect(page.getAllByRole('button', { name: 'Applying for a License' })).toHaveLength(1)
    expect(document.querySelector('[data-cta-id="home.state-requirements"]')).toBeNull()
    /* ⚠ THE JOURNEY'S ORDER AND NAMES ARE SHARED, AND DELIBERATELY SO
       (2026-10-19, Jillienne: "Order should be: Pre-Licensing Education >
       Certification Exam > Prep Review > State Exam Simulators > Affidavit >
       Survey & Certificate"). The sequence of the coursework is a fact about
       the COURSE, not something one Prototypes row believes and another does
       not — and the Progress ladder's rungs NAME these rows, so a tile with
       the old order would have a dropdown promising to tick rows that are
       not there. Both surfaces of this component draw it; the tile case
       below asserts the same list.

       It absorbed the "Affidavit" rename, which was gated to the walk for
       the hour between the two asks. */
    expect(page.getByText('Affidavit')).toBeInTheDocument()
    expect(page.queryByText('Study-manual Notice Affidavit')).toBeNull()
    expect(page.getByText(/Pre-Licensing Education/)).toBeInTheDocument()
    expect(page.getByText('Certification Exam')).toBeInTheDocument()
    // Eric's pill is HIS position's, not this one's — the case below.
    expect(page.queryByText('Do you know your state exam date?')).toBeNull()
  })

  it('leaves Eric’s Atlas Learning tile exactly as he promoted it', async () => {
    /* With `atlas-exam-date-step` OFF — the tile as promoted. ON (the
       branch default since 2026-10-19), Step 2 carries Set Exam Date instead;
       the next case pins that. */
    renderDashboard('?demo=1&section=dashboard&version=eric-atlas-e2e&ff=atlas-exam-date-step:off')
    const page = within(screen.getByTestId('page'))
    expect(page.getByText(/150 scored questions/)).toBeInTheDocument()
    expect(page.getByText(/Apply online, then submit/)).toBeInTheDocument()
    expect(document.querySelector('[data-cta-id="home.state-requirements"]')).not.toBeNull()
    /* ⚠ THE JOURNEY IS NOT PART OF THIS SEAM ANY MORE — 2026-10-19. His
       tile draws the SAME six rows in the same order as the walk, because
       the order is the course's and the Progress ladder names those rows on
       both. What this case guards is everything AROUND the journey: the step
       details, the State Requirements button, and his exam-date pill. */
    expect(page.getByText('Certification Exam')).toBeInTheDocument()
    expect(page.queryByText('Study-manual Notice Affidavit')).toBeNull()
    /* ⚠ AND HIS EXAM-DATE PILL, WHICH THIS ONCE LOST (2026-10-19). The walk's
       rewrites of the prompt — "When is your exam?", the card, Add Date, the
       Exam Information stop — reached this position too, because one
       component served both. `ExamDateQuestionPill` is the split that fixed
       it, and these four lines are what would have caught it: everything
       else about his tile passed while the prompt inside it changed. */
    expect(page.getByText('Do you know your state exam date?')).toBeInTheDocument()
    expect(page.getByRole('button', { name: 'Yes' })).toBeInTheDocument()
    expect(page.getByRole('button', { name: /Not Yet/ })).toBeInTheDocument()
    expect(page.queryByText('When is your exam?')).toBeNull()
    expect(page.queryByRole('button', { name: 'Add Date' })).toBeNull()
  })

  it('puts Set Exam Date in his Step 2 with `atlas-exam-date-step` on, and sets a date with it', async () => {
    /* Figma 466:856, 2026-10-19 (Eric's request): the pill above the steps
       and the "150 scored" line go; the four-state panel takes Step 2. */
    renderDashboard('?demo=1&section=dashboard&version=eric-atlas-e2e&ff=atlas-exam-date-step:on')
    const page = within(screen.getByTestId('page'))
    expect(page.queryByText(/150 scored questions/)).toBeNull()
    const step = within(page.getByRole('region', { name: 'Pass State Exam' }))
    expect(step.getByText('Do you know your state exam date?')).toBeInTheDocument()
    // Not Yet → No → I have my exam date → the calendar.
    fireEvent.click(step.getByRole('button', { name: /Not Yet/ }))
    expect(step.getByText('No state exam date yet? That’s okay.')).toBeInTheDocument()
    fireEvent.click(step.getByRole('button', { name: /I have my exam date/ }))
    const setButton = step.getByRole('button', { name: 'Set Exam Date' })
    expect(setButton).toBeDisabled()
    const open = step.getAllByRole('gridcell').filter((c) => !(c as HTMLButtonElement).disabled)
    fireEvent.click(open[open.length - 1])
    expect(setButton).not.toBeDisabled()
    fireEvent.click(setButton)
    expect(step.getByText('Your state exam date:')).toBeInTheDocument()
    expect(step.getByText(/until your/)).toBeInTheDocument()
    // Edit reopens the calendar on the date that was set.
    fireEvent.click(step.getByRole('button', { name: /Edit/ }))
    expect(step.getByRole('gridcell', { selected: true })).toBeInTheDocument()
  })
})

/**
 * THE ACCESS WINDOW IS ONE WINDOW (2026-10-19, Jillienne: "there is 30 days
 * on default, why is it now showing not enough time left in pacing").
 *
 * ⚠ WHAT BROKE, AND WHY NOTHING CAUGHT IT. The 30 days at 0% was added on
 * 2026-10-16 as a DISPLAY override on the count alone — the note beside it
 * said the date would no longer agree "by arithmetic" and that it was worth
 * doing properly "if the pair ever has to be read together". Three figures
 * were then reading two different windows: the meta's date and the pace card
 * took the persona's, the meta's count took 30. On the default screen that
 * printed "Ends 05/29/2026, 30 days" (18 days apart), and with Expires on 1
 * day it printed "30 days to complete" directly above "Not enough access
 * left".
 *
 * ⚠ THIS PINS THE INVARIANT, NOT THE NUMBERS. Asserting "30" would pass
 * again the moment someone re-overrides the count; asserting that the COUNT
 * equals the distance to the DATE is the thing that cannot be true of two
 * windows. It is also independent of the fixture's clock, which is what
 * makes it survive the demo date moving.
 */
describe('the course meta states one access window', () => {
  const readMeta = () => {
    const line = screen.getByText(/Course Access End/).closest('div')!.textContent ?? ''
    const date = line.match(/(\d{2})\/(\d{2})\/(\d{4})/)
    // The spans concatenate with no space — "29 daysto complete".
    const days = line.match(/(\d+)\s*days?\s*(?:left )?to complete/i)
    expect(date, line).toBeTruthy()
    /* ⚠ THE COUNT CAN BE A SENTENCE NOW (2026-10-20). On the last usable day
       the row reads "Today is the last day" rather than "0 days to
       complete", because a literal zero reads as a bug rather than as
       urgency — so this returns 0 for that wording instead of failing on a
       missing number. Past the date there is no count at all. */
    const lastDay = /Today is the last day/i.test(line)
    expect(days ?? lastDay, line).toBeTruthy()
    const [, mm, dd, yyyy] = date!
    const ends = new Date(Number(yyyy), Number(mm) - 1, Number(dd))
    const count = lastDay ? 0 : Number(days![1])
    /* ⚠ THE DEMO RUNS ON A FIXTURE CLOCK, not the real one, so the count
       cannot be checked against `new Date()`. What it CAN be checked
       against is itself: the day the window started from, which every state
       has to agree about. Two windows is exactly what makes them disagree.

       ⚠ `count + 1`, NOT `count`, SINCE 2026-10-20. The row prints USABLE
       days — expiry minus one, `resolveCeiling`'s long-standing rule, which
       the header adopted so it would stop saying 30 over a plan built on
       29. So today is the date less the count less one. */
    const impliedToday = new Date(ends)
    impliedToday.setDate(impliedToday.getDate() - count - 1)
    return { count, line, impliedToday: impliedToday.toDateString() }
  }

  const CASES: [string, string][] = [
    ['the default — 0% with Expires on Automatic', `?demo=1&version=${END_TO_END_VERSION}&journey=full`],
    ['0% with Expires pinned to 1 day', `?demo=1&version=${END_TO_END_VERSION}&journey=full&ff=dashboard-course-expiry:1`],
    ['past 0%, where the persona\u2019s own window applies', `?demo=1&version=${END_TO_END_VERSION}&journey=full&ff=atlas-v3-progress:on-track`],
  ]

  it('every state counts from the same day — one clock, one window', () => {
    const seen: Record<string, string> = {}
    for (const [name, search] of CASES) {
      renderDashboard(search)
      const { impliedToday, line } = readMeta()
      seen[name] = `${impliedToday} (${line})`
      cleanup()
    }
    const days = Object.values(seen).map((v) => v.split(' (')[0])
    expect(new Set(days).size, JSON.stringify(seen, null, 2)).toBe(1)
  })

  it('opens on twenty-nine usable days — the stated thirty-day default at Not Started', () => {
    /* ⚠ 29, NOT 30, SINCE 2026-10-20, and the window is unchanged: the
       control still sets thirty days of access, and the row now prints the
       days a learner can STUDY in — the last of them is the day before
       access dies. The pace card under it has always counted this way. */
    renderDashboard(`?demo=1&version=${END_TO_END_VERSION}&journey=full`)
    expect(readMeta().count).toBe(29)
  })

  it('an explicit Expires pick still wins at 0% \u2014 or the control does nothing where the demo opens', () => {
    /* The 30 is a DEFAULT. If it outranked the control, "1 day" would be
       unreachable at Not Started, which is the state the End-to-End row
       opens on — the control would look broken at exactly the moment
       somebody first tries it. */
    renderDashboard(`?demo=1&version=${END_TO_END_VERSION}&journey=full&ff=dashboard-course-expiry:1`)
    /* One day of access leaves ZERO usable days — the row says "Today is the
       last day", which `readMeta` reads as 0. The control is still reaching
       the card, which is this case's subject. */
    expect(readMeta().count).toBe(0)
    expect(readMeta().line).toMatch(/Today is the last day/)
  })
})

/**
 * THE SEAM'S THIRD DOOR — the Study pace card's "here" (2026-12-10).
 *
 * It opened Compass's study planner from the day the seam was built, and it
 * was the only one of the three with no flag — so when Jillienne asked for
 * the handed-out link to be "ALL Atlas only", turning the other two off left
 * a way through. The key exists so that cannot happen again.
 *
 * ⚠ THE SHAPE OF "OFF" IS THE THING THESE CASES PIN. The pace card draws
 * PLAIN TEXT when it is handed no `onCustomize`, so off had to be a no-op
 * rather than an absent prop — otherwise the sentence silently loses a word
 * that looks like a link. A test that only checked "it does not navigate"
 * would pass either way, which is why the first case reads the ROLE.
 */
describe('the Study pace “here” link on the End-to-End row’s walk', () => {
  it('the flag is OFF in the committed baseline', () => {
    const flag = FEATURE_FLAGS.find((f) => f.key === 'e2e-pace-here-opens-compass')
    expect(flag).toBeDefined()
    expect(flag?.defaultEnabled).toBe(false)
  })

  it('is still a link, and still does nothing', async () => {
    renderDashboard(`?demo=1&version=${END_TO_END_VERSION}&journey=full`)
    const here = within(screen.getByTestId('page')).getByRole('button', { name: 'here' })
    const before = sectionNow()
    await act(async () => {
      fireEvent.click(here)
    })
    expect(sectionNow(), 'the default walk stays on Atlas').toBe(before)
  })

  it('opens Compass’s study planner with the flag on', async () => {
    renderDashboard(withSeam(`?demo=1&version=${END_TO_END_VERSION}&journey=full`))
    const here = within(screen.getByTestId('page')).getByRole('button', { name: 'here' })
    await act(async () => {
      fireEvent.click(here)
    })
    const params = new URLSearchParams(screen.getByTestId('search').textContent ?? '')
    expect(params.get('section')).toBe('compass')
    expect(params.get('compassPage'), 'the planner, not Compass’s dashboard').toBe('study-planner')
  })
})
