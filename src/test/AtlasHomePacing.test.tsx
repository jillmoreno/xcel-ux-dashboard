import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import { FEATURE_FLAGS, FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { LearningPathsPanelProvider } from '@/components/learning/LearningPathsPanelContext'
import { JumpBackInPanelProvider } from '@/components/dashboard/JumpBackInPanelContext'
import { PlatformShell } from '@/components/layout/PlatformShell'
import { clearExamDate } from '@/data/examDateStore'
import { DemoControlsBar } from '@/components/prototype/DemoControlsBar'
import { DashboardVersionsPanelProvider } from '@/components/dashboard/DashboardVersionsPanelContext'
import { FeatureFlagPanelProvider } from '@/components/account/FeatureFlagPanelContext'
import { PACE_SCENARIOS } from '@/components/compass/paceDateStatus'

/**
 * THE PACING HOME — 2026-12-11, from the design canvas "Atlas Home — Pacing".
 * It arrived behind `atlas-home-pacing` and that flag was decided ON and
 * retired the same day, so this is simply the Home now.
 *
 * ⚠ WHAT IS PINNED IS WHAT MOVED, not the pixels: the ring is in the course
 * head and nowhere else, the column reports a status that FALLS OUT of the
 * dates rather than being picked, and there is no flag left to turn it
 * off with. The rule itself — precedence, thresholds, sentences — is
 * `PaceDateStatus.test.ts`'s.
 */
const HOME = '?demo=1&version=jill-atlas-main'
const IN_PROGRESS = 'atlas-affidavit-stage:in-progress'

beforeEach(() => {
  localStorage.clear()
  clearExamDate()
})
afterEach(cleanup)

/* ⚠ PINNED TO THE 11 DECEMBER COLUMN — 2026-12-29. `atlas-home-pacing-kpis`
   draws the planner's V4 KPI card in this column's place and is ON on its
   branch; the cases below read `AtlasPaceDatesColumn`, which is the off arm
   and untouched. The on arm is `AtlasHomePacingKpis.test.tsx`'s. */
const OLD_COLUMN = 'atlas-home-pacing-kpis:off'
function renderHome(ff = '') {
  const query = `${HOME}&ff=${[OLD_COLUMN, ff].filter(Boolean).join(',')}`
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

describe('the pacing Home', () => {
  it('is not a flag any more — decided on, 2026-12-11', () => {
    /* INVERTED from "is a design-bar control on the Home". Restoring the flag
       means inverting this back; the `atlas-home-pacing` Archive row says so. */
    expect(FEATURE_FLAGS.find((f) => f.key === 'atlas-home-pacing')).toBeUndefined()
  })

  it('draws the ring in the course head, and only there', () => {
    renderHome(IN_PROGRESS)
    const head = within(screen.getByTestId('atlas-course-head'))
    expect(head.getByRole('img', { name: /^Course progress \d+% complete$/ })).toBeInTheDocument()
    expect(screen.getAllByRole('img', { name: /^Course progress/ })).toHaveLength(1)
  })

  it('has no standing before the learner starts — and still projects a finish, at a suggested Steady', () => {
    renderHome()
    expect(status()).toHaveAttribute('data-status', 'none')
    expect(status()).toHaveTextContent('Not Started')
    expect(pace().queryByText('Nothing scheduled')).not.toBeInTheDocument()
    expect(pace().getByText(/^\d+ days?$/)).toBeInTheDocument()
    /* The chip and the pace figure both say it. */
    expect(pace().getAllByText('Not Started')).toHaveLength(2)
    expect(pace().getByText(/^Steady is [\d.]+ hours? a week — Get started today$/)).toBeInTheDocument()
    expect(pace().getByText(/^You’ll finish \d+ days? early$/)).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Performance score — Not Started' })).toHaveTextContent('Not Started 0%')
  })

  it('is on track at the plan’s own rate, early against a goal that defaults to the day access ends', () => {
    renderHome(IN_PROGRESS)
    expect(status()).toHaveAttribute('data-status', 'ontrack')
    expect(pace().getByText('Projected finish')).toBeInTheDocument()
    expect(pace().getByText(/^You’ll finish \d+ days? early$/)).toBeInTheDocument()
    expect(pace().getByText('Steady')).toBeInTheDocument()
    expect(pace().getByText(/^Your goal is [\d.]+ hours? a week$/)).toBeInTheDocument()
  })

  /* Past the default goal is past access, and access is checked first — so
     the amber status needs a goal the learner set earlier, which is what the
     demo bar's row stands for. */
  it('reaches Behind Your Goal Date only against an earlier goal', () => {
    renderHome(`${IN_PROGRESS},atlas-pace-scenario:goal`)
    expect(status()).toHaveAttribute('data-status', 'goal')
    expect(pace().getByText(/^You’ll finish \d+ days? late$/)).toBeInTheDocument()
    cleanup()
    for (const standing of ['behind', 'off-track']) {
      renderHome(`${IN_PROGRESS},atlas-pace-standing:${standing}`)
      expect(status().getAttribute('data-status')).not.toBe('goal')
      cleanup()
    }
  })

  /* ⚠ THE DEMO BAR SETS AN INPUT, NOT AN OUTCOME. Pace standing scales the
     observed rate; what the chip says is whatever the dates then support. */
  it('reads Ahead when the rate beats the plan', () => {
    renderHome(`${IN_PROGRESS},atlas-pace-standing:ahead`)
    expect(status()).toHaveAttribute('data-status', 'ahead')
    expect(pace().getByText(/days? early$/)).toBeInTheDocument()
  })

  it('lets the dates decide what a slow rate means', () => {
    renderHome(`${IN_PROGRESS},atlas-pace-standing:off-track`)
    /* Whichever wall the projection crosses first — never the rate's own name. */
    expect(['access', 'exam', 'goal']).toContain(status().getAttribute('data-status'))
    expect(pace().getByText(/days? late$/)).toBeInTheDocument()
    expect(pace().queryByText(/Off Track/i)).not.toBeInTheDocument()
  })

  it('does not go back to the ring card for a stale `?ff=atlas-home-pacing:off`', () => {
    /* INVERTED from "goes back to the ring card when the flag is off". A
       saved link or a stored value from before the retirement must not be
       able to reach an arm that is no longer drawn. */
    renderHome(`${IN_PROGRESS},atlas-home-pacing:off`)
    expect(screen.getByTestId('atlas-pace-status')).toBeInTheDocument()
    expect(within(screen.getByTestId('atlas-course-head')).getByRole('img', { name: /^Course progress \d+% complete$/ })).toBeInTheDocument()
    expect(screen.getAllByRole('img', { name: /^Course progress/ })).toHaveLength(1)
  })
})

/*
 * THE DEMO BAR'S PACE STATUS — 2026-12-11, Jillienne: "add a demo tool to show
 * all the different variants possible here".
 *
 * ⚠ EVERY ROW HAS TO LAND ON THE STATUS IT NAMES, on the demo's own fixture.
 * A row sets a rate and (for two of them) an exam date; the chip is computed.
 * So this is the test that the cheapest-inputs arithmetic in
 * `scenarioObservedMins` still reaches each branch of the rule.
 */
describe('the demo bar’s Pace status', () => {
  it('offers the same rows the flag declares', () => {
    const flag = FEATURE_FLAGS.find((f) => f.key === 'atlas-pace-scenario')
    expect(flag?.variants?.map((v) => [v.value, v.label])).toEqual(PACE_SCENARIOS.map((s) => [s.value, s.label]))
    expect(flag?.surface).toBeUndefined()
  })

  it.each(PACE_SCENARIOS.filter((s) => s.value !== 'auto'))('$label — the chip says so, computed', ({ value, label }) => {
    renderHome(`${IN_PROGRESS},atlas-pace-scenario:${value}`)
    expect(status()).toHaveAttribute('data-status', value)
    expect(status()).toHaveTextContent(label)
  })

  it('books the exam for the whole page, not for the chip alone', () => {
    renderHome(`${IN_PROGRESS},atlas-pace-scenario:exam`)
    expect(screen.queryByText('When is your exam?')).not.toBeInTheDocument()
    expect(status()).toHaveAttribute('data-status', 'exam')
    expect(screen.getByText('Scheduled')).toBeInTheDocument()
  })

  it('draws no options block, even where a date is missed', () => {
    renderHome(`${IN_PROGRESS},atlas-pace-scenario:goal`)
    expect(screen.queryByRole('region', { name: 'Short on time' })).not.toBeInTheDocument()
    expect(screen.queryByText('Here are your options:')).not.toBeInTheDocument()
    expect(pace().queryByText('State exam')).not.toBeInTheDocument()
  })

  it('books none on the rows that are not about an exam', () => {
    renderHome(`${IN_PROGRESS},atlas-pace-scenario:goal`)
    expect(screen.getByText('When is your exam?')).toBeInTheDocument()
  })

  it('leaves Not Started to the Progress control', () => {
    renderHome('atlas-pace-scenario:access')
    expect(status()).toHaveAttribute('data-status', 'none')
  })

  /* The bar is mounted by `AppLayout`, not by the shell this file renders,
     so it gets its own harness — `DemoControlsBar.test.tsx`'s providers. */
  it('is on the bar, and writes the flag', () => {
    const bar = (ff: string) => {
      window.history.replaceState({}, '', `/dashboard-rebrand${HOME}&ff=${ff}`)
      return render(
        <MemoryRouter initialEntries={[`/dashboard-rebrand${HOME}&ff=${ff}`]}>
          <AccountProvider>
            <FeatureFlagProvider>
              <FeatureFlagPanelProvider>
                <DashboardVersionsPanelProvider>
                  <DemoControlsBar />
                </DashboardVersionsPanelProvider>
              </FeatureFlagPanelProvider>
            </FeatureFlagProvider>
          </AccountProvider>
        </MemoryRouter>,
      )
    }
    /* It was hidden while `atlas-home-pacing` was off; with that flag retired
       ON there is no state of the bar without it. */
    bar('atlas-pace-scenario:auto')
    fireEvent.click(screen.getByRole('button', { name: 'Pace status: Auto' }))
    const rows = within(screen.getByRole('radiogroup', { name: 'How the learner is doing against their dates' })).getAllByRole('radio')
    expect(rows.map((r) => r.textContent)).toEqual(PACE_SCENARIOS.map((s) => s.label))
    fireEvent.click(rows[3])
    expect(screen.getByRole('button', { name: 'Pace status: Cutting It Close' })).toBeInTheDocument()
  })

})

