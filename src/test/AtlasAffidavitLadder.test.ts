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

describe('the last percent belongs to the certificate', () => {
  it('stops the ring at 99 while the affidavit is owed', () => {
    /* 2026-12-02, Jillienne: "the 100% is not achievable until the
       Certificate is issued." The affidavit is the last thing the course
       asks for, so a dial reading 100 beside it would be claiming the same
       thing the congratulation claims. */
    const awaiting = atlasAffidavitRungFor('awaiting-affidavit')
    expect(awaiting.percent).toBe(99)
    expect(awaiting.complete).toBe(false)
    expect(awaiting.certificateAvailable).toBe(false)
  })

  it('gives 100 to the stage that has the certificate, and to no other', () => {
    expect(ATLAS_AFFIDAVIT_LADDER.filter((r) => r.percent === 100).map((r) => r.key)).toEqual(['complete'])
    expect(atlasAffidavitRungFor('complete').certificateAvailable).toBe(true)
  })

  it('withholds the certificate exactly while an affidavit is owed', () => {
    for (const rung of ATLAS_AFFIDAVIT_LADDER) {
      expect(rung.certificateAvailable).toBe(rung.affidavit == null && rung.complete)
    }
  })

  it('keeps the column declared even where the percent agrees with it', () => {
    /* ⚠ `percent === 100` IS A TRAP NOW, NOT A SHORTCUT. Until 2026-12-02
       stage 5 was 100% and disagreed with `complete`, so a derivation was
       impossible by construction; at 99 the two happen to line up on all six
       rungs, and a `percent === 100` rule would pass every case in this file
       and break the first time a stage reaches 100 before its certificate.
       The pair at 80 is what still cannot be derived — two rungs, one
       figure, and the exam in a different place on each. */
    const eighties = ATLAS_AFFIDAVIT_LADDER.filter((r) => r.percent === 80)
    expect(eighties.map((r) => r.exam)).toEqual(['cover', 'open'])
    expect(eighties.map((r) => r.key)).toEqual(['exam-door', 'in-exam'])
    /* And the column is a field on every rung rather than a rule over the
       percent — read off the data, so deleting it cannot pass. */
    for (const rung of ATLAS_AFFIDAVIT_LADDER) {
      expect(typeof rung.complete).toBe('boolean')
      expect(typeof rung.certificateAvailable).toBe('boolean')
    }
  })

  it('is complete on exactly one stage, and it is the last', () => {
    expect(ATLAS_AFFIDAVIT_LADDER.filter((r) => r.complete).map((r) => r.key)).toEqual(['complete'])
  })
})

describe('is there any studying left', () => {
  /**
   * `courseworkDone` — 2026-12-03, the THIRD job `complete` was quietly
   * doing, and the one that was never named.
   *
   * The fork split "the course is finished" from "the certificate is here".
   * It did not split off "there are no lessons left", so the two surfaces
   * that need it each inferred it from something else and disagreed: the
   * pace dial read `exam === 'open'` and the meta row read `complete`. The
   * study advice therefore vanished DURING the exam and came back at
   * Awaiting affidavit, where the only thing outstanding is a signature.
   * `AtlasAffidavitJourney.test.tsx` pins what the page does with it.
   */
  it('is true from the exam door on, and false before it', () => {
    /* THE BOUNDARY (Jillienne, shown both arms drawn): the education row
       reads "36 of 36" at the exam door, so the plan has already been met
       and a plan to meet it is advice about finished work. The arm not taken
       kept it one stage longer, on the reading that she may still be
       revising. */
    expect(ATLAS_AFFIDAVIT_LADDER.filter((r) => r.courseworkDone).map((r) => r.key)).toEqual([
      'exam-door',
      'in-exam',
      'awaiting-affidavit',
      'complete',
    ])
  })

  it('is NOT the same column as complete, and that is the whole point', () => {
    /* Three rungs where they differ. If these ever collapse into one
       another, the third column has stopped earning its keep — and the bug
       it fixed is one `complete` away from returning. */
    const differ = ATLAS_AFFIDAVIT_LADDER.filter((r) => r.courseworkDone !== r.complete)
    expect(differ.map((r) => r.key)).toEqual(['exam-door', 'in-exam', 'awaiting-affidavit'])
  })

  it('is declared on every rung rather than derived from one', () => {
    /* ⚠ READ OFF THE DATA, so deleting the field cannot pass. The two rungs
       at 80% are the pair no percent rule can separate — and they agree
       here, which is exactly why `exam` could not stand in for this. */
    for (const rung of ATLAS_AFFIDAVIT_LADDER) {
      expect(typeof rung.courseworkDone).toBe('boolean')
    }
    expect(atlasAffidavitRungFor('in-exam').courseworkDone).toBe(true)
    expect(atlasAffidavitRungFor('exam-door').courseworkDone).toBe(true)
    expect(atlasAffidavitRungFor('in-progress').courseworkDone).toBe(false)
  })
})

describe('the count per step', () => {
  /* Step 1's rows, in the order the journey draws them — the last one
     renamed on this Home (2026-12-02, Jillienne: "Survey & Certificate" →
     "Certificate Issued"), which is why it is the fork's own wording and not
     `whiteJourneyTitles`'. Named here rather than imported so a silent
     reorder of the shared list is a FAILURE and not a quietly agreeing pair
     of lists. `AtlasAffidavitJourney.test.tsx` pins these same names against
     what the Home actually renders. */
  const STEP1 = ['Pre-Licensing Education', 'Certification Exam', 'Affidavit', 'Certificate Issued']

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
    /* ⚠ 99 READS AS FINISHED HERE, and that is right: the count clamps at
       the Education row's own finish line (80), so the last percent moving
       off 100 does not take a lesson back off the row. */
    expect(at('awaiting-affidavit')).toBe('Pre-Licensing Education (36 of 36 completed)')
    expect(at('complete')).toBe('Pre-Licensing Education (36 of 36 completed)')
  })

  it('is a no-op on a title that carries no count', () => {
    for (const t of ['Certification Exam', 'Affidavit', 'Prep Review (23)']) {
      expect(affidavitJourneyTitle(t, 100)).toBe(t)
      expect(affidavitJourneyTitle(t, 0)).toBe(t)
    }
  })
})
