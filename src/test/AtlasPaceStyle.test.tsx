import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import { FEATURE_FLAGS, FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { LearningPathsPanelProvider } from '@/components/learning/LearningPathsPanelContext'
import { JumpBackInPanelProvider } from '@/components/dashboard/JumpBackInPanelContext'
import { PlatformShell } from '@/components/layout/PlatformShell'
import { PACE_STYLE_LABELS, PACE_STYLE_ORDER, STYLE_FACTORS, resolvePaceStyle } from '@/lib/studyPace'
import { PLANNER_PACES } from '@/data/compassStudyPlannerFixtures'

afterEach(cleanup)

/**
 * PACING — Crammer / Average / Thorough, 2026-10-20.
 *
 * ⚠ WHAT IS PINNED IS THAT IT DRIVES THE ARITHMETIC. A control that changed
 * only the name would print "Crammer" over an Average plan's figures, which is
 * the same mismatch this surface has been bitten by twice (the 30-day window
 * against the pace card, and the exam's two day-counts). The hours a week are
 * asserted MOVING, not just the label.
 */
/* ⚠ NO PACING PIN ANY MORE — 2026-12-11. This file pinned
   `atlas-home-pacing:off` for a few hours so it could go on reading the ring
   card; the flag was decided ON and retired the same day, so the column this
   Home draws is `AtlasPaceDatesColumn` and the cases below read that. What
   each ring-card case became is noted at the case. */
/* ⚠ ONE PIN AGAIN — 2026-12-29. `atlas-home-pacing-kpis` draws the planner's
   V4 card in the column's place; these cases read the 11 December column's
   "Your goal is N hours a week" line, which only the off arm prints. */
function renderHome(style?: string) {
  const ff = ['atlas-home-pacing-kpis:off', style ? `dashboard-pace-style:${style}` : ''].filter(Boolean).join(',')
  window.history.replaceState({}, '', `/dashboard-rebrand?ff=${ff}`)
  return render(
    <MemoryRouter initialEntries={[`/dashboard-rebrand?demo=1&version=jill-atlas-main&ff=${ff}`]}>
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

function hoursPerWeek(): number {
  /* The pacing column's own sentence: "Steady is 3.5 hours a week — Get
     started today" at Not Started. It was the ring card's "about N hours /
     week" until 2026-12-11. */
  const el = screen.getByText(/[\d.]+ hours? a week/)
  return Number(/([\d.]+) hours? a week/.exec(el.textContent ?? '')?.[1])
}

describe('the pacing axis', () => {
  /* ⚠ ONE VOCABULARY, WHICH IS THE WHOLE REASON `quick` WAS RENAMED. The model's
     keys and the planner's ids were two spellings of one axis; the day a
     control drove both, a mapping between them would have been the bug. */
  it('the model’s styles ARE the planner’s pace ids', () => {
    expect(Object.keys(STYLE_FACTORS).sort()).toEqual(PLANNER_PACES.map((p) => p.id).sort())
    expect(PACE_STYLE_ORDER).toEqual(['crammer', 'average', 'thorough'])
  })

  it('the planner’s names and the card’s labels are the same words', () => {
    for (const p of PLANNER_PACES) {
      expect(PACE_STYLE_LABELS[p.id as keyof typeof PACE_STYLE_LABELS], p.id).toBe(p.name)
    }
  })

  /* ⚠ THE RENAME LEFT `quick` IN EVERY BROWSER that had opened the demo. Without
     the guard those machines tick no row and silently run at Average — the
     control looking broken on exactly the machines that used it most. */
  it('still understands a stored `quick`', () => {
    expect(resolvePaceStyle('quick')).toBe('crammer')
    expect(resolvePaceStyle(undefined)).toBe('average')
    expect(resolvePaceStyle('nonsense')).toBe('average')
  })

  it('is a DEMO control — no `surface`, so it is not on the design bar', () => {
    const flag = FEATURE_FLAGS.find((f) => f.key === 'dashboard-pace-style')
    expect(flag).toBeDefined()
    expect(flag?.surface).toBeUndefined()
    expect(flag?.defaultVariant).toBe('average')
    expect(flag?.variants?.map((v) => v.value)).toEqual([...PACE_STYLE_ORDER])
  })

  /* ⚠ THE FIGURES, AND NO LONGER THE NAME — 2026-12-11. The ring card
     printed the style's own name ("Crammer", "Thorough") beside its hours,
     and this case read both. The pacing column names the PACE instead —
     Accelerated, Steady, Relaxed, from the observed rate against the plan —
     so the style's name is not on this Home at all. What the control must
     still do is move the plan's hours, which is the half that was always the
     point: a label that moved while the figure stood still. */
  it('moves the figures', () => {
    renderHome('crammer')
    expect(screen.queryByText('Crammer')).toBeNull()
    const fast = hoursPerWeek()
    cleanup()

    renderHome('thorough')
    expect(screen.queryByText('Thorough')).toBeNull()
    const slow = hoursPerWeek()

    /* Thorough costs MORE hours for the same course — x1.3 against x0.75 — so
       a label that moved while the figure stood still would fail here. */
    expect(slow).toBeGreaterThan(fast)
  })

  it('opens on Average, as the committed default', () => {
    /* Read off the hours since 2026-12-11 — the word "Average" was the ring
       card's. Average sits strictly between the other two. */
    renderHome('crammer')
    const fast = hoursPerWeek()
    cleanup()
    renderHome('thorough')
    const slow = hoursPerWeek()
    cleanup()
    renderHome()
    const dflt = hoursPerWeek()
    expect(dflt).toBeGreaterThan(fast)
    expect(dflt).toBeLessThan(slow)
    expect(FEATURE_FLAGS.find((f) => f.key === 'dashboard-pace-style')?.defaultVariant).toBe('average')
  })
})
