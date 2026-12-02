import { describe, expect, it } from 'vitest'
import {
  AFFIDAVIT_STEP1_ROWS,
  AFFIDAVIT_STEP2_ROWS,
  ATLAS_AFFIDAVIT_LADDER,
  ATLAS_AFFIDAVIT_ORDER,
  affidavitJourneyTitle,
  atlasAffidavitRungFor,
} from '@/components/compass/atlasAffidavitLadder'
import { ATLAS_PROGRESS_LADDER } from '@/components/compass/atlasProgressLadder'
import { ENTRIES } from '@/data/affidavitForms'

/**
 * THE AFFIDAVIT LADDER — 2026-12-01, `feat/atlas-affidavit-stages`.
 *
 * Two things are worth a test here, and they are the two the brief named as
 * the ones that break.
 *
 *   1. **The congratulation.** Stage 5 is 100% and NOT complete. Anything
 *      that derives completion — or the certificate — from the percent puts
 *      "Congrats! You have completed this course." over an outstanding
 *      affidavit, which is the failure the branch exists to prevent.
 *   2. **The count that means two things.** The baseline has ONE `stepsDone`
 *      beside one `ATLAS_STEP1_ROWS = 6`; two rows left Step 1 for Step 2
 *      here, so the count is per step and each rung's number has to name the
 *      row it actually ticks.
 *
 * The journey's own rendering is `AtlasAffidavitJourney.test.tsx`; this file
 * is the data alone.
 */
describe('the affidavit ladder', () => {
  it('has the six stages, in order', () => {
    expect(ATLAS_AFFIDAVIT_ORDER).toEqual([
      'not-started',
      'in-progress',
      'exam-door',
      'in-exam',
      'awaiting-affidavit',
      'complete',
    ])
  })

  it('falls back to the first stage for a value it does not know', () => {
    expect(atlasAffidavitRungFor(undefined).key).toBe('not-started')
    /* A stored `?ff=` pin from the demo bar's own ladder — a real way to
       arrive here with a key this list has never had. */
    expect(atlasAffidavitRungFor('education-done').key).toBe('not-started')
  })

  it('leaves the shared ladder alone — four other Homes read it', () => {
    /* ⚠ THE POINT OF THE FORK. If a stage were ever added to
       `atlasProgressLadder` instead, it would reach the DEMO bar's Progress
       dropdown on `eric-atlas-v3`, `eric-atlas-white` and `eric-atlas-e2e`,
       where no Home can draw it. */
    expect(ATLAS_PROGRESS_LADDER.map((r) => r.key)).not.toContain('exam-door')
    expect(ATLAS_PROGRESS_LADDER.map((r) => r.key)).not.toContain('awaiting-affidavit')
    expect(ATLAS_PROGRESS_LADDER).toHaveLength(10)
  })
})

describe('100% is not completion', () => {
  it('reaches 100% one stage before it is complete', () => {
    const awaiting = atlasAffidavitRungFor('awaiting-affidavit')
    expect(awaiting.percent).toBe(100)
    expect(awaiting.complete).toBe(false)
    expect(awaiting.certificateAvailable).toBe(false)
  })

  it('withholds the certificate exactly while an affidavit is owed', () => {
    for (const rung of ATLAS_AFFIDAVIT_LADDER) {
      expect(rung.certificateAvailable).toBe(rung.affidavit == null && rung.complete)
    }
  })

  it('never lets either flow from the percent', () => {
    /* Both 100% rungs, and they disagree — so no `percent === 100` rule can
       produce this column. Same for the pair at 80. */
    const hundreds = ATLAS_AFFIDAVIT_LADDER.filter((r) => r.percent === 100)
    expect(hundreds.map((r) => r.complete)).toEqual([false, true])
    const eighties = ATLAS_AFFIDAVIT_LADDER.filter((r) => r.percent === 80)
    expect(eighties.map((r) => r.exam)).toEqual(['cover', 'open'])
  })

  it('is complete on exactly one stage, and it is the last', () => {
    expect(ATLAS_AFFIDAVIT_LADDER.filter((r) => r.complete).map((r) => r.key)).toEqual(['complete'])
  })
})

describe('the count per step', () => {
  /* Step 1's rows, in the order the journey draws them. Named here rather
     than imported so a silent reorder of the shared list is a FAILURE and
     not a quietly agreeing pair of lists. `AtlasAffidavitJourney.test.tsx`
     pins these same names against what the Home actually renders. */
  const STEP1 = ['Pre-Licensing Education', 'Certification Exam', 'Affidavit', 'Survey & Certificate']

  it('has four rows in Step 1 and two in Step 2', () => {
    expect(STEP1).toHaveLength(AFFIDAVIT_STEP1_ROWS)
    expect(AFFIDAVIT_STEP2_ROWS).toBe(2)
  })

  it('never ticks more rows than the step has', () => {
    for (const rung of ATLAS_AFFIDAVIT_LADDER) {
      expect(rung.step1Done).toBeLessThanOrEqual(AFFIDAVIT_STEP1_ROWS)
      expect(rung.step2Done).toBeLessThanOrEqual(AFFIDAVIT_STEP2_ROWS)
    }
  })

  it('ticks a row only once the stage is past it — the dropdown must not lie', () => {
    /* What each stage claims is DONE, by name. A rung whose label names a row
       it has not ticked (or ticks a row it has not reached) is the defect
       this case exists for. */
    const done = (key: string) => STEP1.slice(0, atlasAffidavitRungFor(key).step1Done)
    expect(done('not-started')).toEqual([])
    expect(done('in-progress')).toEqual([])
    /* At the door: the education is behind her, the exam is not. */
    expect(done('exam-door')).toEqual(['Pre-Licensing Education'])
    /* IN the exam: still not. A check against the Certification Exam row
       would be claiming a result that does not exist yet. */
    expect(done('in-exam')).toEqual(['Pre-Licensing Education'])
    /* Submitted: the exam is passed and the affidavit is the current row. */
    expect(done('awaiting-affidavit')).toEqual(['Pre-Licensing Education', 'Certification Exam'])
    expect(done('complete')).toEqual(STEP1)
  })

  it('leaves Exam Prep untouched — all six stages are the course’s', () => {
    expect(ATLAS_AFFIDAVIT_LADDER.every((r) => r.step2Done === 0)).toBe(true)
  })

  it('never goes backwards up the ladder', () => {
    const counts = ATLAS_AFFIDAVIT_LADDER.map((r) => r.step1Done)
    expect([...counts].sort((a, b) => a - b)).toEqual(counts)
    const percents = ATLAS_AFFIDAVIT_LADDER.map((r) => r.percent)
    expect([...percents].sort((a, b) => a - b)).toEqual(percents)
  })
})

describe('the two affidavits are Colorado’s own', () => {
  it('asks for one before the course exam and one after it, and none before the course', () => {
    const asked = ATLAS_AFFIDAVIT_LADDER.filter((r) => r.affidavit).map((r) => r.affidavit)
    expect(asked).toEqual(['exam', 'post'])
  })

  it('names moments Colorado actually has a form for', () => {
    /* ⚠ THE CHECK THAT STOPS AN INVENTED AFFIDAVIT. Colorado has no
       pre-course entry in `affidavitForms.ts`, which is why this journey
       draws no Pre-course Affidavit row — and why a stage must never ask for
       one. */
    const co = ENTRIES.filter((e) => e.st === 'CO').map((e) => e.m)
    expect(co.sort()).toEqual(['exam', 'post'])
    for (const rung of ATLAS_AFFIDAVIT_LADDER) {
      if (rung.affidavit) expect(co).toContain(rung.affidavit)
    }
  })
})

describe('the lesson count follows the stage', () => {
  it('reads none at the bottom and all of them from the exam door up', () => {
    const at = (key: string) =>
      affidavitJourneyTitle('Pre-Licensing Education (23 of 36 completed)', atlasAffidavitRungFor(key).percent)
    expect(at('not-started')).toBe('Pre-Licensing Education (0 of 36 completed)')
    expect(at('in-progress')).toBe('Pre-Licensing Education (16 of 36 completed)')
    expect(at('exam-door')).toBe('Pre-Licensing Education (36 of 36 completed)')
    expect(at('complete')).toBe('Pre-Licensing Education (36 of 36 completed)')
  })

  it('is a no-op on a title that carries no count', () => {
    for (const t of ['Certification Exam', 'Affidavit', 'Prep Review (23)']) {
      expect(affidavitJourneyTitle(t, 100)).toBe(t)
      expect(affidavitJourneyTitle(t, 0)).toBe(t)
    }
  })
})
