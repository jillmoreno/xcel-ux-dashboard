import { describe, expect, it } from 'vitest'
import {
  AFFIDAVIT_STEP1_ROWS,
  AFFIDAVIT_STEP2_ROWS,
  ATLAS_AFFIDAVIT_LADDER,
  ATLAS_AFFIDAVIT_ORDER,
  affidavitHasStep1Row,
  affidavitJourneyTitle,
  affidavitMomentsFor,
  affidavitWithholdsCertificate,
  atlasAffidavitLadderFor,
  atlasAffidavitOrderFor,
  atlasAffidavitRungFor,
  atlasAffidavitStagesHiddenByState,
} from '@/components/compass/atlasAffidavitLadder'
import { ATLAS_PROGRESS_LADDER } from '@/components/compass/atlasProgressLadder'
import { ENTRIES, STATES } from '@/data/affidavitForms'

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
  it('has the seven stages, in order', () => {
    /* ⚠ SEVEN SINCE 2026-12-03, and `pre-course` is the new one. This is the
       FULL ladder — every stage any state can reach. What a given state
       offers is `atlasAffidavitLadderFor`, below. */
    expect(ATLAS_AFFIDAVIT_ORDER).toEqual([
      'pre-course',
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

describe('the gates are the state’s, and only the state’s', () => {
  it('asks at all three moments across the ladder', () => {
    const asked = ATLAS_AFFIDAVIT_LADDER.filter((r) => r.affidavit).map((r) => r.affidavit)
    expect(asked).toEqual(['pre', 'exam', 'post'])
  })

  /*
   * ⚠ THE CHECK THAT STOPS AN INVENTED AFFIDAVIT — the brief's own rule
   * ("never invent a step"), widened on 2026-12-03 from Colorado to all
   * fifteen. It used to read: Colorado has no pre-course entry, so no rung
   * may ask for one. Now every state's ladder is derived, so the rule is
   * that NO state's ladder may ask for a moment that state has no entry
   * for — which is the same guarantee for fifteen states instead of one,
   * and it fails the moment someone hand-writes a stage list again.
   */
  it('never puts a gate on a state that has no document at that moment', () => {
    for (const state of Object.keys(STATES)) {
      const has = ENTRIES.filter((e) => e.st === state).map((e) => e.m)
      for (const rung of atlasAffidavitLadderFor(state)) {
        if (rung.affidavit) expect(has, `${state} / ${rung.key}`).toContain(rung.affidavit)
      }
    }
  })

  it('and never drops a gate a state DOES have', () => {
    /* The other direction: a derivation that returned the three common rungs
       and nothing else would pass the case above on every state. */
    for (const state of Object.keys(STATES)) {
      const asked = atlasAffidavitLadderFor(state)
        .map((r) => r.affidavit)
        .filter(Boolean)
      expect([...asked].sort(), state).toEqual([...affidavitMomentsFor(state)].sort())
    }
  })

  it('keeps Not started, In progress and Complete in every state', () => {
    for (const state of Object.keys(STATES)) {
      const keys = atlasAffidavitOrderFor(state)
      for (const always of ['not-started', 'in-progress', 'in-exam', 'complete']) {
        expect(keys, state).toContain(always)
      }
    }
  })

  it('is six stages in Colorado, seven in Ohio and five in Kentucky', () => {
    /* The three shapes named in the ask, pinned by name rather than by count
       alone so a wrong stage cannot pass by arriving in the right number. */
    expect(atlasAffidavitOrderFor('CO')).toEqual([
      'not-started',
      'in-progress',
      'exam-door',
      'in-exam',
      'awaiting-affidavit',
      'complete',
    ])
    expect(atlasAffidavitOrderFor('OH')).toEqual(ATLAS_AFFIDAVIT_ORDER)
    for (const state of ['KY', 'NV', 'OR']) {
      expect(atlasAffidavitOrderFor(state), state).toEqual([
        'pre-course',
        'not-started',
        'in-progress',
        'in-exam',
        'complete',
      ])
    }
    /* Florida gates the exam door and asks for nothing after it, so it has
       no 99% at all — there is nothing being waited on. */
    expect(atlasAffidavitOrderFor('FL')).not.toContain('awaiting-affidavit')
    /* New York signs only after the exam, so it walks into one ungated. */
    expect(atlasAffidavitOrderFor('NY')).not.toContain('exam-door')
    expect(atlasAffidavitOrderFor('NY')).toContain('awaiting-affidavit')
  })

  it('withholds a certificate only where there is something to sign for it', () => {
    expect(affidavitWithholdsCertificate('awaiting-affidavit', 'CO')).toBe(true)
    for (const state of ['FL', 'KY', 'NV', 'OR']) {
      expect(affidavitWithholdsCertificate('awaiting-affidavit', state), state).toBe(false)
    }
  })

  it('lands a stage the state cannot draw on that state’s first rung', () => {
    /* Switching the State control with a stage pinned — the one way to hold
       a key the new state has no rung for. */
    expect(atlasAffidavitRungFor('awaiting-affidavit', 'KY').key).toBe('pre-course')
    expect(atlasAffidavitRungFor('exam-door', 'NY').key).toBe('not-started')
  })

  it('only Step 1 states carry the Affidavit row', () => {
    for (const state of Object.keys(STATES)) {
      expect(affidavitHasStep1Row(state), state).toBe(affidavitMomentsFor(state).includes('post'))
    }
    expect(affidavitHasStep1Row('CO')).toBe(true)
    expect(affidavitHasStep1Row('KY')).toBe(false)
  })

  it('hides exactly the stages a state cannot reach', () => {
    /* The map the Stage dropdown is narrowed with — the control's half of
       the same rule the Home draws. */
    const hidden = atlasAffidavitStagesHiddenByState()
    expect(hidden.CO).toEqual(['pre-course'])
    expect([...hidden.KY].sort()).toEqual(['awaiting-affidavit', 'exam-door'])
    expect(hidden.OH).toEqual([])
    /* Every state is answered for, GEN and PA included — both are on the
       Affidavit state control, so both have to be in this map. */
    expect(Object.keys(hidden).sort()).toEqual(Object.keys(STATES).sort())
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
