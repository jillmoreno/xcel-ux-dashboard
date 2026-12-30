import { cleanup, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import { FEATURE_FLAGS, FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { LearningPathsPanelProvider } from '@/components/learning/LearningPathsPanelContext'
import { JumpBackInPanelProvider } from '@/components/dashboard/JumpBackInPanelContext'
import { PlatformShell } from '@/components/layout/PlatformShell'
import { clearExamDate } from '@/data/examDateStore'
import { CLOSE_DAYS, CLOSE_DAYS_KPI, paceDateStatus, scenarioObservedMins, type PaceDateInput } from '@/components/compass/paceDateStatus'
import { GOAL_DAYS, paceKpis, paceRateParts, tenDayGoal } from '@/components/compass/paceKpis'

/**
 * THE PACE COLUMN AS THE PLANNER'S V4 KPI CARD — 2026-12-29,
 * `atlas-home-pacing-kpis`. The decisions are Compass's Study planner V4
 * (2026-12-28); this file pins the ones that crossed to Atlas Home — the
 * ten-day goal date among them — and the two that deliberately did not.
 *
 * ⚠ THE STATUS RULE IS NOT PINNED HERE. It is `paceDateStatus`'s, both
 * columns read it, and `PaceDateStatus.test.ts` owns it. What is pinned is
 * what V4 changed: the order, the words, and the finished card.
 */
const TODAY = new Date(2026, 8, 22) // Tuesday, September 22 — the planner's own clock
const BASE: PaceDateInput = {
  today: TODAY,
  finished: false,
  planMinsPerWeek: 28 * 60,
  planDays: 5,
  observedMinsPerWeek: 28 * 60,
  goalIso: '2026-09-28',
  accessIso: '2027-01-16',
}
const read = (over: Partial<PaceDateInput> = {}) => {
  const input = { ...BASE, ...over }
  return paceKpis({
    status: paceDateStatus(input),
    today: input.today,
    goalIso: input.goalIso,
    accessIso: input.accessIso,
    observedMinsPerWeek: input.observedMinsPerWeek,
  })
}

describe('paceKpis — V4’s words for the status the dates give', () => {
  it('reads the planner’s default card: on track, 6 days · SEPT 28, 28 hours a week, SEPT 27', () => {
    const k = read()
    expect(k.pill).toBe('You are on track')
    expect(k.tone).toBe('green')
    expect(k.goal).toMatchObject({ eyebrow: 'Time to your goal date', figure: '6 days', beside: 'SEPT 28' })
    expect(k.pace?.parts).toEqual([{ n: '28', w: 'hours' }])
    expect(k.pace?.spoken).toBe('28 hours a week')
    expect(k.finish).toMatchObject({ eyebrow: 'Projected finish', figure: 'SEPT 27' })
    expect(k.practice).toBeNull()
  })

  it('counts the goal date on its own — Today, then days OVER, never "passed"', () => {
    expect(read({ goalIso: '2026-09-23' }).goal?.figure).toBe('1 day')
    expect(read({ goalIso: '2026-09-22' }).goal?.figure).toBe('Today')
    const over = read({ goalIso: '2026-09-15' })
    expect(over.goal).toMatchObject({ figure: '7 days over', beside: 'SEPT 15' })
    /* The first KPI does not read the pill: a passed goal is still Behind. */
    expect(over.pill).toBe('Behind your goal date')
    expect(read({ goalIso: '2026-09-21' }).goal?.figure).toBe('1 day over')
  })

  it('spells the pace out, to the five minutes the verdict was read at', () => {
    expect(paceRateParts(750)).toEqual([
      { n: '12', w: 'hours' },
      { n: '30', w: 'minutes' },
    ])
    expect(paceRateParts(60)).toEqual([{ n: '1', w: 'hour' }])
    expect(paceRateParts(45)).toEqual([{ n: '45', w: 'minutes' }])
    expect(paceRateParts(318.4)).toEqual([
      { n: '5', w: 'hours' },
      { n: '20', w: 'minutes' },
    ])
  })

  it('says Not started with no rate, and still projects — at the plan’s', () => {
    const k = read({ observedMinsPerWeek: 0 })
    expect(k.pill).toBe('Not started')
    expect(k.tone).toBe('grey')
    expect(k.pace).toMatchObject({ parts: [], words: 'Not started' })
    expect(k.finish?.figure).toBe('SEPT 27')
  })

  it('draws Ahead of schedule in blue, where the old column used a deeper green', () => {
    const k = read({ observedMinsPerWeek: 40 * 60 })
    expect(k.pill).toBe('Ahead of schedule')
    expect(k.tone).toBe('blue')
  })

  it('keeps the red and amber statuses’ words and colours', () => {
    expect(read({ observedMinsPerWeek: 60 })).toMatchObject({ pill: 'Your access will run out', tone: 'red' })
    expect(read({ observedMinsPerWeek: 480, examIso: '2026-10-02' })).toMatchObject({ pill: 'You will miss your exam', tone: 'red' })
    expect(read({ examIso: '2026-10-02' })).toMatchObject({ pill: 'Cutting it close', tone: 'amber' })
    expect(read({ observedMinsPerWeek: 480 })).toMatchObject({ pill: 'Behind your goal date', tone: 'amber' })
  })

  it('is a different card once finished: one figure, counted to the end of access', () => {
    const k = read({ finished: true })
    expect(k.pill).toBe('Congrats, you finished!')
    expect(k.goal).toBeNull()
    expect(k.pace).toBeNull()
    expect(k.finish).toBeNull()
    expect(k.practice).toMatchObject({ eyebrow: 'Time left to practice', figure: '116 days', beside: 'JAN 16' })
    expect(k.line).toBe('Keep practicing while you still have access to the course, and get ready for your state exam.')
    /* Access already gone: no figure. The Home hides the column then, so
       there is no wording for it (2026-12-29). */
    expect(read({ finished: true, accessIso: '2026-09-20' }).practice).toBeNull()
    expect(read({ finished: true, accessIso: undefined }).practice).toBeNull()
  })

  it('counts Time left to practice the way the Course Access band does, when told its count', () => {
    const input = { ...BASE, finished: true }
    const k = paceKpis({ status: paceDateStatus(input), today: TODAY, goalIso: input.goalIso, accessIso: input.accessIso, observedMinsPerWeek: 0, accessDaysLeft: 115 })
    expect(k.practice?.figure).toBe('115 days')
  })
})

/* 2026-12-29, Jillienne: "cutting it close should be closer to 3 days." The
   KPI column passes three; the 11 December column still reads seven. */
describe('Cutting it close, at three days on the KPI column', () => {
  /* The plan lands on October 2, ten days out, and the learner keeps it. */
  const input = { today: TODAY, finished: false, planMinsPerWeek: 840, planDays: 10, observedMinsPerWeek: 840, goalIso: '2026-10-02', accessIso: '2026-10-22' }

  it('is three, and the old column’s seven is not touched', () => {
    expect(CLOSE_DAYS_KPI).toBe(3)
    expect(CLOSE_DAYS).toBe(7)
  })

  it('is close with an exam two days after the finish, and not with one three days after', () => {
    expect(paceDateStatus({ ...input, examIso: '2026-10-04', closeDays: CLOSE_DAYS_KPI }).key).toBe('close')
    expect(paceDateStatus({ ...input, examIso: '2026-10-05', closeDays: CLOSE_DAYS_KPI }).key).toBe('ontrack')
    /* The same exam is still close to the old column. */
    expect(paceDateStatus({ ...input, examIso: '2026-10-05' }).key).toBe('close')
  })

  it('the demo bar’s Cutting It Close row still lands inside the narrower window', () => {
    const dates = { planMinsPerWeek: 840, planDays: 10, accessDays: 30, examDays: 25 }
    const at = (closeDays?: number) =>
      paceDateStatus({ ...input, examIso: '2026-10-17', observedMinsPerWeek: scenarioObservedMins('close', { ...dates, closeDays }), closeDays }).key
    expect(at(CLOSE_DAYS_KPI)).toBe('close')
    expect(at()).toBe('close')
  })
})

describe('tenDayGoal — V4’s goal date, and the plan that reaches it', () => {
  const goal = (over: Partial<Parameters<typeof tenDayGoal>[0]> = {}) => tenDayGoal({ today: TODAY, percent: 0, remainingMins: 1200, ...over })

  it('is ten days out on day one, with a plan that lands on it', () => {
    const g = goal()
    expect(GOAL_DAYS).toBe(10)
    expect(g).toMatchObject({ accessStartIso: '2026-09-22', goalIso: '2026-10-02', goalDays: 10, planDays: 10 })
    expect(g.planMinsPerWeek).toBeCloseTo(840)
  })

  it('reads the day access began off progress — 36% is four days in, the planner’s own learner', () => {
    expect(goal({ percent: 36 })).toMatchObject({ accessStartIso: '2026-09-18', goalIso: '2026-09-28', goalDays: 6 })
    /* Never the whole ten: an unfinished course has a day left to plan for. */
    expect(goal({ percent: 99 }).goalDays).toBe(1)
  })

  it('takes a real enrolment date over the derived one, and lets the goal pass', () => {
    expect(goal({ percent: 36, accessStartIso: '2026-09-20' })).toMatchObject({ goalIso: '2026-09-30', goalDays: 8 })
    const gone = goal({ accessStartIso: '2026-09-05' })
    expect(gone).toMatchObject({ goalIso: '2026-09-15', goalDays: -7, planDays: 1 })
  })

  it('never sets the goal past the day access ends', () => {
    expect(goal({ accessDays: 7 })).toMatchObject({ goalIso: '2026-09-29', goalDays: 7 })
    expect(goal({ accessDays: 30 }).goalDays).toBe(10)
  })

  /* 2026-12-29, Jillienne: "the goal date should be within the Access Starts
     / Access Ends date range." */
  it('keeps the goal inside the access window, at both ends', () => {
    /* Access ended three days ago, five days into the ten: the goal is the
       day it ended, not a date after it. */
    expect(goal({ accessStartIso: '2026-09-17', accessDays: -3 })).toMatchObject({ goalIso: '2026-09-19', goalDays: -3, planDays: 1 })
    /* Ends today: the goal is today. */
    expect(goal({ accessDays: 0 })).toMatchObject({ goalIso: '2026-09-22', goalDays: 0 })
    /* A window that closes before it opens: the goal is the day access began. */
    expect(goal({ accessStartIso: '2026-09-20', accessDays: -5 })).toMatchObject({ goalIso: '2026-09-20', goalDays: -2 })
    /* Inside the window is not ahead of today: a goal can still have gone
       while access runs on. */
    const gone = goal({ accessStartIso: '2026-09-05', accessDays: 13 })
    expect(gone).toMatchObject({ accessStartIso: '2026-09-05', goalIso: '2026-09-15', goalDays: -7 })
    for (const g of [goal(), goal({ percent: 99, accessDays: 1 }), goal({ percent: 50, accessDays: 2 }), gone]) {
      expect(g.goalIso >= g.accessStartIso).toBe(true)
    }
  })

  it('keeps a learner who keeps the plan on track, and puts a slower one behind — inside access', () => {
    const g = goal({ percent: 36, remainingMins: 2000, accessDays: 30 })
    const input = { today: TODAY, finished: false, planMinsPerWeek: g.planMinsPerWeek, planDays: g.planDays, goalIso: g.goalIso, accessIso: '2026-10-22' }
    expect(paceDateStatus({ ...input, observedMinsPerWeek: g.planMinsPerWeek }).key).toBe('ontrack')
    expect(paceDateStatus({ ...input, observedMinsPerWeek: g.planMinsPerWeek * 0.7 }).key).toBe('goal')
  })
})

const HOME = '?demo=1&version=jill-atlas-main'
const IN_PROGRESS = 'atlas-affidavit-stage:in-progress'

beforeEach(() => {
  localStorage.clear()
  clearExamDate()
})
afterEach(cleanup)

function renderHome(ff = '') {
  /* `atlas-upsell-band` off (2026-12-30): these cases read the Course Access band it stands in for; `AtlasUpsellBand.test.tsx` reads it on. */
  const query = `${HOME}&ff=atlas-upsell-band:off${ff ? `,${ff}` : ''}`
  window.history.replaceState({}, '', `/dashboard-rebrand${query}`)
  return render(
    <MemoryRouter initialEntries={[`/dashboard-rebrand${query}`]}>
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

const pace = () => within(screen.getByRole('region', { name: 'Study pace' }))
const status = () => screen.getByTestId('atlas-pace-status')
const kpiOrder = () => Array.from(screen.getByRole('region', { name: 'Study pace' }).querySelectorAll('[data-kpi]')).map((el) => el.getAttribute('data-kpi'))

describe('the pacing Home, with the planner’s KPI card', () => {
  it('is a design control on Atlas Home, on by default on this branch', () => {
    const flag = FEATURE_FLAGS.find((f) => f.key === 'atlas-home-pacing-kpis')
    expect(flag?.surface).toBe('design')
    expect(flag?.surfaces).toEqual(['atlas:home'])
    expect(flag?.defaultEnabled).toBe(true)
  })

  it('leads with the time to the goal date, then the pace, then the finish', () => {
    renderHome(IN_PROGRESS)
    expect(screen.getByTestId('atlas-pace-kpis')).toBeInTheDocument()
    expect(kpiOrder()).toEqual(['goal', 'pace', 'finish'])
    expect(status()).toHaveAttribute('data-status', 'ontrack')
    expect(status()).toHaveTextContent('You are on track')
    expect(pace().getByText('Time to your goal date')).toBeInTheDocument()
    /* 36% is four of the ten days in. */
    expect(pace().getByText('6 days')).toBeInTheDocument()
    /* The pace is one phrase to a screen reader, and has no name. */
    expect(pace().getByLabelText(/^\d+ hours?( \d+ minutes?)? a week$/)).toBeInTheDocument()
    expect(pace().queryByText('Steady')).not.toBeInTheDocument()
    /* V4 took the lines from under the figures. */
    expect(pace().queryByText(/^Your goal is/)).not.toBeInTheDocument()
    expect(pace().queryByText(/^You’ll finish/)).not.toBeInTheDocument()
  })

  it('says Not started before the learner starts, and still shows a finish', () => {
    renderHome()
    expect(status()).toHaveAttribute('data-status', 'none')
    expect(pace().getAllByText('Not started')).toHaveLength(2)
    expect(pace().getByText('10 days')).toBeInTheDocument()
    expect(kpiOrder()).toEqual(['goal', 'pace', 'finish'])
    expect(pace().queryByText(/Get started today/)).not.toBeInTheDocument()
  })

  it('carries the status’s tone on the section — the pill shows it; there is no stroke', () => {
    renderHome(`${IN_PROGRESS},atlas-pace-scenario:access`)
    expect(screen.getByRole('region', { name: 'Study pace' })).toHaveAttribute('data-tone', 'red')
    cleanup()
    renderHome(`${IN_PROGRESS},atlas-pace-scenario:ahead`)
    expect(screen.getByRole('region', { name: 'Study pace' })).toHaveAttribute('data-tone', 'blue')
    expect(screen.getByRole('region', { name: 'Study pace' }).style.borderLeftWidth).toBe('')
  })

  /* 2026-12-29, Jillienne: "the style is still consistent with the existing"
     — V4's figures in the 11 December column's row: an icon beside each, and
     a count's date as the small line under it. */
  it('draws each figure as the old column’s row: an icon beside it, the date under a count', () => {
    renderHome(IN_PROGRESS)
    const region = screen.getByRole('region', { name: 'Study pace' })
    for (const kpi of ['goal', 'pace', 'finish']) {
      expect(region.querySelector(`[data-kpi="${kpi}"] svg`)).not.toBeNull()
    }
    const goal = region.querySelector('[data-kpi="goal"]') as HTMLElement
    expect(within(goal).getByText('6 days').nextElementSibling).toHaveTextContent(/^[A-Z][a-z]+ \d+$/)
    expect(within(goal).getByLabelText(/^6 days until your goal date, /)).toBeInTheDocument()
    /* The pace takes the plain gauge, never a named pace's glyph. */
    expect(region.querySelector('[data-kpi="pace"] [data-pace]')).toBeNull()
  })

  it('becomes the finished card at Complete: one figure and one sentence', () => {
    renderHome('atlas-affidavit-stage:complete')
    expect(status()).toHaveTextContent('Congrats, you finished!')
    expect(kpiOrder()).toEqual(['practice'])
    expect(pace().getByText('Time left to practice')).toBeInTheDocument()
    expect(pace().getByText(/^Keep practicing while you still have access/)).toBeInTheDocument()
    expect(pace().queryByText('Projected finish')).not.toBeInTheDocument()
  })

  it('reaches Behind your goal date from a slow rate alone — the goal is no longer the day access ends', () => {
    renderHome(`${IN_PROGRESS},atlas-pace-standing:behind`)
    expect(status()).toHaveAttribute('data-status', 'goal')
    expect(status()).toHaveTextContent('Behind your goal date')
  })

  it('leaves the Course Access band on the day access ends', () => {
    renderHome(IN_PROGRESS)
    const on = screen.getByText(/^Ends on:/).parentElement?.textContent
    cleanup()
    renderHome(`${IN_PROGRESS},atlas-home-pacing-kpis:off`)
    expect(screen.getByText(/^Ends on:/).parentElement?.textContent).toBe(on)
    expect(on).toMatch(/Ends on:\d{2}\/\d{2}\/\d{4}/)
  })

  /* ⚠ THE TWO V4 DECISIONS THAT DID NOT CROSS — `paceKpis.ts` says why. If
     one is brought over, its case here is the one to invert. */
  it('⚠ draws no exam sentence — Step 3 beside it owns the exam', () => {
    renderHome(`${IN_PROGRESS},atlas-pace-scenario:exam`)
    expect(status()).toHaveAttribute('data-status', 'exam')
    expect(pace().queryByText(/state licensing exam is set for/i)).not.toBeInTheDocument()
  })

  it('⚠ draws no options, even where a date is missed', () => {
    renderHome(`${IN_PROGRESS},atlas-pace-scenario:goal`)
    expect(status()).toHaveAttribute('data-status', 'goal')
    expect(screen.queryByText('Here are your options:')).not.toBeInTheDocument()
  })

  it('keeps the Performance score at the foot, outside the pace section', () => {
    renderHome(IN_PROGRESS)
    const score = screen.getByRole('region', { name: /^Performance score — / })
    expect(score).toHaveTextContent(/\d+%/)
    expect(screen.getByRole('region', { name: 'Study pace' }).contains(score)).toBe(false)
  })

  it('reaches Cutting it close from the demo bar’s row, on and off', () => {
    renderHome(`${IN_PROGRESS},atlas-pace-scenario:close`)
    expect(status()).toHaveAttribute('data-status', 'close')
    cleanup()
    renderHome(`${IN_PROGRESS},atlas-pace-scenario:close,atlas-home-pacing-kpis:off`)
    expect(status()).toHaveAttribute('data-status', 'close')
  })

  it('goes back to the 11 December column with the flag off', () => {
    renderHome(`${IN_PROGRESS},atlas-home-pacing-kpis:off`)
    expect(screen.queryByTestId('atlas-pace-kpis')).not.toBeInTheDocument()
    expect(status()).toHaveTextContent('You Are On Track')
    expect(pace().getByText('Your goal date')).toBeInTheDocument()
  })
})
