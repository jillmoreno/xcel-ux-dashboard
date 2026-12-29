import { cleanup, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import { FEATURE_FLAGS, FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { LearningPathsPanelProvider } from '@/components/learning/LearningPathsPanelContext'
import { JumpBackInPanelProvider } from '@/components/dashboard/JumpBackInPanelContext'
import { PlatformShell } from '@/components/layout/PlatformShell'
import { clearExamDate } from '@/data/examDateStore'
import { paceDateStatus, type PaceDateInput } from '@/components/compass/paceDateStatus'
import { paceKpis, paceRateParts } from '@/components/compass/paceKpis'

/**
 * THE PACE COLUMN AS THE PLANNER'S V4 KPI CARD — 2026-12-29,
 * `atlas-home-pacing-kpis`. The decisions are Compass's Study planner V4
 * (2026-12-28); this file pins the ones that crossed to Atlas Home, and the
 * three that deliberately did not.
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
    expect(read({ finished: true, accessIso: '2026-09-20' }).practice?.figure).toBe('Access ended')
    expect(read({ finished: true, accessIso: undefined }).practice).toBeNull()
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
  const query = `${HOME}${ff ? `&ff=${ff}` : ''}`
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
    expect(pace().getByText(/^\d+ days?$/)).toBeInTheDocument()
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
    expect(kpiOrder()).toEqual(['goal', 'pace', 'finish'])
    expect(pace().queryByText(/Get started today/)).not.toBeInTheDocument()
  })

  it('carries the status’s colour down the edge', () => {
    renderHome(`${IN_PROGRESS},atlas-pace-scenario:access`)
    expect(screen.getByRole('region', { name: 'Study pace' })).toHaveAttribute('data-tone', 'red')
    cleanup()
    renderHome(`${IN_PROGRESS},atlas-pace-scenario:ahead`)
    expect(screen.getByRole('region', { name: 'Study pace' })).toHaveAttribute('data-tone', 'blue')
  })

  it('becomes the finished card at Complete: one figure and one sentence', () => {
    renderHome('atlas-affidavit-stage:complete')
    expect(status()).toHaveTextContent('Congrats, you finished!')
    expect(kpiOrder()).toEqual(['practice'])
    expect(pace().getByText('Time left to practice')).toBeInTheDocument()
    expect(pace().getByText(/^Keep practicing while you still have access/)).toBeInTheDocument()
    expect(pace().queryByText('Projected finish')).not.toBeInTheDocument()
  })

  /* ⚠ THE THREE V4 DECISIONS THAT DID NOT CROSS — `paceKpis.ts` says why. If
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

  it('goes back to the 11 December column with the flag off', () => {
    renderHome(`${IN_PROGRESS},atlas-home-pacing-kpis:off`)
    expect(screen.queryByTestId('atlas-pace-kpis')).not.toBeInTheDocument()
    expect(status()).toHaveTextContent('You Are On Track')
    expect(pace().getByText('Your goal date')).toBeInTheDocument()
  })
})
