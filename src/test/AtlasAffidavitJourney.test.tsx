import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import { FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { LearningPathsPanelProvider } from '@/components/learning/LearningPathsPanelContext'
import { JumpBackInPanelProvider } from '@/components/dashboard/JumpBackInPanelContext'
import { PlatformShell } from '@/components/layout/PlatformShell'

/**
 * THE AFFIDAVIT JOURNEY — 2026-12-01, `feat/atlas-affidavit-stages`.
 *
 * Colorado's two affidavits as six stages on Jill/Atlas-Main's Home. What is
 * pinned here is the OVERVIEW per stage — the eyebrow, the primary button,
 * the ring and the certificate — plus the walk itself, because the walk is
 * the only thing that proves the two affidavits are gates rather than
 * decoration.
 *
 * ⚠ THE CASE THIS FILE EXISTS FOR is "100% is not complete". Stage 5 draws a
 * ring at 100% with the exam passed and the grade saved, and it must carry
 * NO congratulation and NO View Certificate — the affidavit is outstanding.
 * On the baseline one boolean drives all three, so the Home could not say
 * it; `AtlasAffidavitLadder.test.ts` pins the data side of the same rule.
 *
 * ⚠ `?ff=` GOES ON `window.location`, NOT ON THE MemoryRouter ENTRY —
 * `readUrlFlagOverrides` reads `window.location.search`. A pin passed only to
 * the router is silently ignored and every stage renders as Not started,
 * which looks like a broken fork rather than a broken test.
 */
afterEach(cleanup)
/* ⚠ THE STAGE IS WRITTEN BY THE WALK, and `setVariant` persists. Without
   this, a case that does not pin a stage inherits whatever the last walk
   left in storage — the "signs it" case ends on Complete, so the expiry
   cases below read 100% and the failure looks like a broken substitution
   rather than a dirty sandbox. */
beforeEach(() => localStorage.clear())

/**
 * ⚠ COLORADO IS PINNED ON EVERY CASE THAT DOES NOT NAME A STATE — 2026-12-03.
 *
 * The journey follows `affidavit-v2-state` now, and that flag's default is
 * FLORIDA (Afsana's explorer chose it; the demo course is a Florida course).
 * Florida signs nothing after the exam, so on the default state there is no
 * Awaiting affidavit stage, no Affidavit row and no withheld certificate —
 * and every case in this file about those three would fail saying the fork
 * was broken, when what changed was which state it opened on.
 *
 * Pinning it HERE rather than case by case keeps the file's subject what it
 * has always been (Colorado's two affidavits) and leaves `the journey
 * follows the state` below free to say the rest.
 */
/* ⚠ NO PACING PIN ANY MORE — 2026-12-11. This file pinned
   `atlas-home-pacing:off` for a few hours so it could go on reading the ring
   card; the flag was decided ON and retired the same day, so the column this
   Home draws is `AtlasPaceDatesColumn` and the cases below read that. What
   each ring-card case became is noted at the case. */
function renderHome(ff = '') {
  const statePins = ff.includes('affidavit-v2-state:') ? ff : ['affidavit-v2-state:CO', ff].filter(Boolean).join(',')
  /* ⚠ AND THE 11 DECEMBER COLUMN, since 2026-12-29: `atlas-home-pacing-kpis`
     draws the planner's V4 card in its place and is on by default on its
     branch. These cases read the off arm; `AtlasHomePacingKpis.test.tsx`
     reads the other. */
  /* `atlas-upsell-band` off (2026-12-30): these cases read the Course Access band it stands in for; `AtlasUpsellBand.test.tsx` reads it on. */
  const pins = `${statePins},atlas-home-pacing-kpis:off,atlas-upsell-band:off`
  const query = `?demo=1&version=jill-atlas-main${pins ? `&ff=${pins}` : ''}`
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

const atStage = (stage: string) => renderHome(`atlas-affidavit-stage:${stage}`)
/** Quick Links' certificates row — "My Certificates" until 2026-11-19. The
 *  rail itself is off Home by default since the same week
 *  (`atlas-pages-quick-links`), so the cases that want it pin it shown. */
const CERTIFICATES_ROW = 'Certificates & Transcript'
const RAIL_SHOWN = 'atlas-pages-quick-links:shown'
const rows = (label: string) =>
  within(screen.getByRole('region', { name: label }))
    .getAllByRole('listitem')
    .map((li) => li.textContent?.replace(/\s+/g, ' ').trim())
const ring = () => screen.getByRole('img', { name: /Course progress \d+% complete/ }).getAttribute('aria-label')
const primary = () =>
  screen
    .getAllByRole('button')
    .map((b) => b.textContent?.trim())
    .find((t) => ['Begin Course', 'Resume Course', 'Return to Exam', 'Sign Affidavit', 'Review Course'].includes(t ?? ''))

describe('the four steps', () => {
  it('heads Step 1 Complete Coursework, with the affidavit straight after the exam', () => {
    atStage('not-started')
    expect(rows('Study journey')).toEqual([
      'Pre-Licensing Education (0 of 36 completed)',
      'Certification Exam',
      'Affidavit',
      'Certificate Issued',
    ])
  })

  it('gives Exam Prep a step of its own', () => {
    atStage('not-started')
    expect(screen.getByText('Exam Prep')).toBeTruthy()
    /* The two optional purchases follow Prep Review from the course's start (2026-12-16, Eric). */
    expect(rows('Exam Prep')).toEqual([
      'Prep Review (23)',
      'Flashcards Optional - Learn More',
      'On-demand Lecture Videos Optional - Learn More',
      'State Exam Simulators (3)',
    ])
  })

  it('opens each optional purchase on its product, with an Add to Cart that goes nowhere yet', () => {
    atStage('not-started')
    fireEvent.click(screen.getByRole('button', { name: 'On-demand Lecture Videos Optional - Learn More' }))
    expect(screen.getAllByText(/^On-demand Lecture Video - /).length).toBeGreaterThan(0)
    /* The cart is not on main: the button is a button, not a link to a page that is not there. */
    expect(screen.queryByTestId('atlas-resource-add-to-cart')).toBeNull()
  })

  it('draws Step 2 as it was with atlas-optional-purchases off', () => {
    renderHome('atlas-affidavit-stage:not-started,atlas-optional-purchases:off')
    expect(rows('Exam Prep')).toEqual(['Prep Review (23)', 'State Exam Simulators (3)'])
  })

  it('renumbers the state exam and the licence to 3 and 4, and changes nothing else about them', () => {
    atStage('not-started')
    const stepNumbers = screen.getAllByText(/^Step \d/).map((p) => p.textContent?.trim())
    expect(stepNumbers).toEqual(['Step 1', 'Step 2', 'Step 3', 'Step 4'])
    expect(screen.getByText('Pass State Exam')).toBeTruthy()
    expect(screen.getByText('Get Licensed in Florida')).toBeTruthy()
    /* Step 3 keeps the whole exam question — the STATE exam's, which none of
       these stages touches. */
    expect(screen.getByText('When is your exam?')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Add Date' })).toBeTruthy()
  })

  it('never draws a Pre-course Affidavit row — Colorado has none', () => {
    for (const stage of ['not-started', 'exam-door', 'awaiting-affidavit', 'complete']) {
      atStage(stage)
      expect(screen.queryByText('Pre-course Affidavit')).toBeNull()
      cleanup()
    }
  })
})

describe('the optional Survey row', () => {
  it('is off by default — the certificate row stands alone', () => {
    atStage('not-started')
    expect(rows('Study journey')).toEqual([
      'Pre-Licensing Education (0 of 36 completed)',
      'Certification Exam',
      'Affidavit',
      'Certificate Issued',
    ])
  })

  it('sits above the certificate when the course asks for one', () => {
    /* The survey is the last thing a learner does; the certificate is what
       it produces. */
    renderHome('atlas-affidavit-stage:not-started,atlas-survey-required:required,atlas-survey-presentation:jill')
    expect(rows('Study journey')).toEqual([
      'Pre-Licensing Education (0 of 36 completed)',
      'Certification Exam',
      'Affidavit',
      'Survey',
      'Certificate Issued',
    ])
  })

  it('is ticked with the rest of the step once the course is complete', () => {
    /* ⚠ THE COUNT HAS TO FOLLOW THE ROW COUNT. Every stage but Complete
       ticks rows ABOVE the survey, so only this one could get it wrong —
       and a finished course with one unticked row in Step 1 is the symptom.
       The green check is the mark; `DONE_MARK` is the only thing on a row
       carrying the success token. */
    renderHome('atlas-affidavit-stage:complete,atlas-survey-required:required,atlas-survey-presentation:jill')
    const journey = screen.getByRole('region', { name: 'Study journey' })
    expect(journey.querySelectorAll('li').length).toBe(5)
    expect(journey.querySelectorAll('li svg[style*="success"]').length).toBe(5)
  })

  it('leaves the earlier stages’ counts where they were', () => {
    renderHome('atlas-affidavit-stage:awaiting-affidavit,atlas-survey-required:required,atlas-survey-presentation:jill')
    const journey = screen.getByRole('region', { name: 'Study journey' })
    /* Education and the Certification Exam, and nothing else — the affidavit
       is the current row whether or not a survey follows it. */
    expect(journey.querySelectorAll('li svg[style*="success"]').length).toBe(2)
  })
})

describe('the overview, stage by stage', () => {
  it('Not started — Begin Course, nothing checked, 0%', () => {
    atStage('not-started')
    expect(screen.getByText('Current course')).toBeTruthy()
    expect(primary()).toBe('Begin Course')
    expect(ring()).toBe('Course progress 0% complete')
  })

  it('In progress — Resume Course, part of the lessons behind her', () => {
    atStage('in-progress')
    expect(primary()).toBe('Resume Course')
    expect(ring()).toBe('Course progress 36% complete')
    expect(rows('Study journey')[0]).toContain('16 of 36')
  })

  it('At the exam door — 80%, the Certification Exam the current stop', () => {
    atStage('exam-door')
    expect(primary()).toBe('Resume Course')
    expect(ring()).toBe('Course progress 80% complete')
    expect(rows('Study journey')[0]).toContain('36 of 36')
    /* The live row is a button only where it has somewhere to go, which is
       how we know THIS row is the current stop and that it leads to the
       exam cover. */
    expect(screen.getByRole('button', { name: 'Certification Exam' })).toBeTruthy()
  })

  it('In the exam — Return to Exam, and nothing left to pace', () => {
    atStage('in-exam')
    expect(primary()).toBe('Return to Exam')
    expect(ring()).toBe('Course progress 80% complete')
    /* ⚠ THE STUDY PACE SECTION GOES, not just the figure. Every line under
       the dial is advice about coursework that is finished. */
    expect(screen.queryByText(/Week Goal/)).toBeNull()
    expect(screen.queryByText('Estimated completion')).toBeNull()
  })

  it('Awaiting affidavit — 99%, still "Current course", and NO certificate', () => {
    atStage('awaiting-affidavit')
    /* ⚠ 99, NOT 100 (2026-12-02, Jillienne: "the 100% is not achievable
       until the Certificate is issued"). The last percent is the
       certificate's. */
    expect(ring()).toBe('Course progress 99% complete')
    expect(screen.getByText('Current course')).toBeTruthy()
    expect(primary()).toBe('Sign Affidavit')
    /* ⚠ THE THREE THINGS THAT MUST NOT APPEAR AT 100%. */
    expect(screen.queryByText('Congrats! You have completed this course.')).toBeNull()
    expect(screen.queryByRole('button', { name: 'View Certificate' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Review Course' })).toBeNull()
    /* ⚠ THE CERTIFICATES ROW IS NOT REMOVED BY THE STAGE — what is withheld
       is what the page yields, not the way there. The rail has to be pinned
       on: it left Home for everyone on 2026-11-19 (`atlas-pages-quick-links`
       defaults to Hidden), which is a different decision from this one. */
    cleanup()
    renderHome(`atlas-affidavit-stage:awaiting-affidavit,${RAIL_SHOWN}`)
    expect(screen.getByRole('button', { name: CERTIFICATES_ROW })).toBeTruthy()
  })

  it('Complete — the congratulation replaces the eyebrow, and the certificate arrives', () => {
    atStage('complete')
    expect(screen.getByText('Congrats! You have completed this course.')).toBeTruthy()
    expect(primary()).toBe('Review Course')
    expect(screen.getByRole('button', { name: 'View Certificate' })).toBeTruthy()
    expect(ring()).toBe('Course progress 100% complete')
    expect(rows('Study journey')).toHaveLength(4)
  })
})

describe('where the study advice stops', () => {
  /**
   * IS THERE ANY STUDYING LEFT? — 2026-12-03. The ladder's third declared
   * column, `courseworkDone`, and the only reason it exists.
   *
   * ⚠ THE SYMPTOM WAS THAT THE PACE ADVICE CAME BACK AFTER THE EXAM. The
   * two call sites below each inferred "coursework finished" from something
   * else — the dial read `exam === 'open'`, the meta row read `complete` —
   * so the Study pace section vanished DURING the exam and returned at
   * Awaiting affidavit, where the course is 99% done and the only thing left
   * is a signature. A card telling a learner to study five hours a week, and
   * counting down the days she has left to finish, at the stage where there
   * is nothing to finish.
   *
   * The boundary is the EXAM DOOR (Jillienne, shown both arms drawn): the
   * education row reads "36 of 36" there, so the plan has already been met.
   * The arm not taken kept the advice one stage longer on the reading that
   * she may still be revising.
   *
   * Two surfaces, pinned per stage, because they are two call sites and the
   * bug was that they disagreed:
   *   - the ring card's **Study pace** section (`progressOnly`)
   *   - the meta row's **days to complete** count (`complete`)
   * The access DATE is NOT in this list. It survives every stage — what goes
   * is the "to complete" claim, never the fact of when access ends.
   *
   * \u26a0 THE WHITE META ROW IS WHAT THIS VERSION DRAWS, so the strings
   * pinned here are `WhiteCourseMeta`'s — "Course Access Ends: 06/10/2026,
   * 29 days to complete", one line. The non-white arm in this file says
   * "Expires:" and "Days to complete:" and takes the same two booleans; it
   * is not reachable from `jill-atlas-main`, which is why it is not pinned.
   */
  /* ⚠ THE SECTION STAYS AND THE ADVICE GOES — 2026-12-11. On the ring card
     the whole Study pace section vanished at the exam door, and these cases
     read `toBeNull()`. The pacing column (decided the same day) keeps its
     section and says Finished in it instead, so what is pinned now is the
     thing the fix was always about: no hours-a-week advice once the lessons
     are behind her. `studyAdvice()` is null when that is true. */
  const studyPace = () => screen.queryByRole('region', { name: 'Study pace' })
  const studyAdvice = () => {
    const text = studyPace()?.textContent ?? ''
    return /hours? a week|Projected finish|Your goal date/.test(text) ? text : null
  }
  /* ⚠ FINISHED HAS NO CHIP AND NO PROJECTED FINISH — 2026-12-14 (Jillienne:
     "when the users coursework is at 100%, hide this Projected Finish section
     in the card (and the badge)"). The section opens on What's next; the
     green Finished chip and the "Done" figure under it are gone. */
  const finished = () => {
    const text = studyPace()?.textContent ?? ''
    expect(text).toMatch(/^What’s next/)
    expect(text).not.toMatch(/Finished|Done/)
    expect(screen.queryByTestId('atlas-pace-status')).toBeNull()
  }
  /** The count's trailing label — the only part of the row that goes. */
  const daysToComplete = () => screen.queryByText(/^(left )?to complete$/)
  /* ⚠ TWO LABELS, ONE FACT (2026-12-09). The head says "Course Access Ends:"
     because nothing above it says what the date is for. The extension band,
     which replaces the head's row wherever it draws, puts a COURSE ACCESS
     eyebrow directly over the date and so says "Ends on:" — same date, same
     row component, fewer words because the eyebrow carries the rest. These
     cases are about whether the DATE survives when the countdown beside it
     goes, so they accept either wording; a case about which words appear
     belongs in `AtlasExtensionBand.test.tsx`, where the band is the
     subject. */
  const accessEnds = () => screen.queryByText(/^(Course Access End(s|ed):|Ends on:)$/)

  it('is there while there are lessons left', () => {
    atStage('in-progress')
    expect(studyAdvice()).toBeTruthy()
    expect(daysToComplete()).toBeTruthy()
    /* The chip and Projected finish go only at 100%; here they stay. */
    expect(screen.getByTestId('atlas-pace-status')).toBeTruthy()
    expect(studyPace()?.textContent).toMatch(/Projected finish/i)
  })

  it('— THE BOUNDARY — is gone at the exam door, where the lessons are all behind her', () => {
    atStage('exam-door')
    /* 36 of 36. The pace card is a plan to finish studying by a date; here it
       would be advising her toward a goal she has already met. */
    expect(rows('Study journey')[0]).toContain('36 of 36')
    expect(studyAdvice()).toBeNull()
    finished()
    expect(daysToComplete()).toBeNull()
    /* ⚠ AND THE DATE STAYS. Access still ends when it ends. */
    expect(accessEnds()).toBeTruthy()
  })

  it('stays gone in the exam', () => {
    atStage('in-exam')
    expect(studyAdvice()).toBeNull()
    finished()
    expect(daysToComplete()).toBeNull()
    expect(accessEnds()).toBeTruthy()
  })

  it('— THE CASE THIS FIX EXISTS FOR — does NOT come back while the affidavit is outstanding', () => {
    /* 99%, exam passed, grade saved, one signature left. On the baseline the
       dial read `exam === 'open'` and the exam is closed again by this stage,
       so every line under it returned. */
    atStage('awaiting-affidavit')
    expect(ring()).toBe('Course progress 99% complete')
    expect(studyAdvice()).toBeNull()
    finished()
    expect(daysToComplete()).toBeNull()
    expect(accessEnds()).toBeTruthy()
  })

  it('is gone at Complete, as it always was', () => {
    atStage('complete')
    expect(studyAdvice()).toBeNull()
    finished()
    expect(daysToComplete()).toBeNull()
  })
})

describe('the exam cover, and the attestation that gates it', () => {
  const openCover = () => fireEvent.click(screen.getByRole('button', { name: 'Certification Exam' }))

  it('stands between her and Start Exam', () => {
    atStage('exam-door')
    openCover()
    const cover = screen.getByRole('region', { name: 'Certification Exam' })
    expect(within(cover).getByText(/Colorado requires an attestation before this exam/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Start Exam' }))
    expect(screen.getByRole('dialog', { name: 'Colorado Pre-Exam Attestation' })).toBeTruthy()
  })

  it('blocks her again when she closes it — nothing is remembered', () => {
    atStage('exam-door')
    openCover()
    fireEvent.click(screen.getByRole('button', { name: 'Start Exam' }))
    /* The PRE-exam one can be dismissed; that is the product's rule. */
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('button', { name: 'Start Exam' })).toBeTruthy()
    /* …and going back to Home leaves the stage where it was. */
    fireEvent.click(screen.getByRole('button', { name: 'Back to course home' }))
    expect(primary()).toBe('Resume Course')
    expect(ring()).toBe('Course progress 80% complete')
  })

  it('opens the exam once she attests, and that is a different event from closing', () => {
    atStage('exam-door')
    openCover()
    fireEvent.click(screen.getByRole('button', { name: 'Start Exam' }))
    fireEvent.click(screen.getByRole('button', { name: 'Colorado Pre-Exam Attestation' }))
    for (const box of screen.getAllByRole('checkbox')) fireEvent.click(box)
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByText(/Your attempt is open/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Submit Exam' })).toBeTruthy()
  })
})

describe('the affidavit after the exam', () => {
  /** Submit the exam from the cover, which is what opens `CO_POST`. */
  function submitExam() {
    atStage('in-exam')
    fireEvent.click(screen.getByRole('button', { name: 'Return to Exam' }))
    fireEvent.click(screen.getByRole('button', { name: 'Submit Exam' }))
  }

  it('opens before the results', () => {
    submitExam()
    expect(screen.getByRole('dialog').textContent).toContain('Affidavit of Personal Responsibility')
  })

  it('closes on the ✕ — and the stage it closes onto is still the wall', () => {
    /* 2026-12-02, Jillienne: "there should be an X in all of the forms to be
       able to close out. it will not progress them forward, they will still
       be blocked."

       ⚠ THE MODAL IS NOT THE BLOCK, THE STAGE IS. Closing leaves her exactly
       where she was — 99%, no certificate, no congratulation, Sign Affidavit
       the primary — so she can read the page she is blocked on instead of
       being held inside a dialog with no way out. The case that matters is
       the SECOND half: a ✕ that also advanced the stage would hand over the
       certificate for walking away. */
    submitExam()
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(ring()).toBe('Course progress 99% complete')
    expect(primary()).toBe('Sign Affidavit')
    expect(screen.queryByRole('button', { name: 'View Certificate' })).toBeNull()
    expect(screen.queryByText('Congrats! You have completed this course.')).toBeNull()
  })

  it('…and Escape is the same door', () => {
    submitExam()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(primary()).toBe('Sign Affidavit')
  })

  it('opens again from the primary button, as many times as she closes it', () => {
    /* The way back in, which is what makes closing safe to offer. */
    submitExam()
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.click(screen.getByRole('button', { name: 'Sign Affidavit' }))
    expect(screen.getByRole('dialog').textContent).toContain('Affidavit of Personal Responsibility')
  })

  it('leaves the Home behind it at stage 5 — the affidavit is the only way forward', () => {
    submitExam()
    expect(ring()).toBe('Course progress 99% complete')
    expect(primary()).toBe('Sign Affidavit')
    expect(screen.queryByRole('button', { name: 'View Certificate' })).toBeNull()
  })

  it('releases the certificate when it is signed, and not before', () => {
    submitExam()
    /* The modal's own review shortcut fills a page's required fields; this
       walks its three pages the way a reviewer does. */
    for (let i = 0; i < 6; i += 1) {
      fireEvent.click(screen.getByRole('dialog').querySelector('.aff2-head')!)
      const next = screen.queryByRole('button', { name: 'Continue' })
      if (!next) break
      fireEvent.click(next)
    }
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByText('Congrats! You have completed this course.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'View Certificate' })).toBeTruthy()
  })
})

describe('what My Certificates yields', () => {
  /**
   * The page itself, by the route Quick Links takes to it.
   *
   * ⚠ THE CERTIFICATE LIST, NOT THE TRANSCRIPTS TABLE. Since 2026-11-19
   * (`atlas-certificates-transcripts-body`, on by default) this page's body
   * is the Transcripts course-history table, whose rows are
   * `transcriptFixtures`' programs and not the demo course's certificate —
   * so there is nothing there for this rule to withhold. The card list is
   * the arm that HAS this course's certificate, and it is the arm the rule
   * acts on; the table's own withheld state is named in the hand-back as
   * still to do.
   */
  const certificates = (stage: string) => {
    renderHome(
      `atlas-affidavit-stage:${stage},${RAIL_SHOWN},atlas-certificates-transcripts-body:off`,
    )
    fireEvent.click(screen.getByRole('button', { name: CERTIFICATES_ROW }))
    return document.body.textContent ?? ''
  }

  it('hands over nothing for this course while the affidavit is owed', () => {
    /* ⚠ THE HOME WITHHOLDING IT IS HALF THE RULE. Chi's note says the
       certificate is withheld at Learner Home, My Courses and Transcripts &
       Certificates alike — so a page one click away that still hands it over
       would undo the stage the Home has just drawn. */
    expect(certificates('awaiting-affidavit')).not.toContain('Life & Health Pre-Licensing — Completion')
  })

  it('hands it over once the affidavit is signed', () => {
    expect(certificates('complete')).toContain('Life & Health Pre-Licensing — Completion')
  })

  it('leaves the page alone at every other stage', () => {
    for (const stage of ['not-started', 'exam-door', 'in-exam']) {
      expect(certificates(stage)).toContain('Life & Health Pre-Licensing — Completion')
      cleanup()
    }
  })
})

describe('expiry', () => {
  it('shows a learner who had started, and moves the whole stage with it', () => {
    /* The baseline's rule, carried into the fork (2026-10-20, Jillienne:
       "when expired, lets show some sort of progress as most users would
       have at least started the course before expiration") — substituted at
       the STAGE, so the ring, the lesson count and the journey move
       together rather than the ring alone. `AtlasCourseExpiry.test.tsx`
       pins the same rule on the Home this one forked from. */
    renderHome('dashboard-course-expiry:-3,atlas-affidavit-stage:not-started')
    expect(ring()).toBe('Course progress 36% complete')
    expect(rows('Study journey')[0]).not.toContain('(0 of 36')
  })

  it('leaves an explicit stage alone — expiry supplies a default, not an override', () => {
    renderHome('dashboard-course-expiry:-3,atlas-affidavit-stage:exam-door')
    expect(ring()).toBe('Course progress 80% complete')
  })
})

describe('the flag', () => {
  it('leaves the Home as it is on main when it is off', () => {
    renderHome('atlas-affidavit-journey:off')
    /* The baseline's three steps, and its six-row Step 1 with Prep Review
       and the simulators still inside it. */
    expect(screen.getAllByText(/^Step \d/).map((p) => p.textContent?.trim())).toEqual([
      'Step 1',
      'Step 2',
      'Step 3',
    ])
    expect(screen.queryByText('Exam Prep')).toBeNull()
    expect(rows('Study journey')).toHaveLength(6)
  })
})

/**
 * THE JOURNEY FOLLOWS THE STATE — 2026-12-03, Jillienne: "the affidavits UI
 * was updated in the affidavitForms.ts form, I do not see those changes in
 * the flow. can we update the flow for the larger modals and all the other
 * changes."
 *
 * ⚠ WHAT WAS WRONG WAS ONE LINE: `state={AFFIDAVIT_STATE}` with
 * `AFFIDAVIT_STATE = 'CO'`. A prop beats the flag inside `AffidavitModalV2`,
 * so the State control was live on the bar, written to by the page, and
 * ignored by the document that opened. Every decision the affidavit review
 * had made in `affidavitForms.ts` was unreachable from this page, and
 * nothing errored — which is why this file now asserts the OTHER states and
 * not only Colorado.
 *
 * The data side is `AtlasAffidavitLadder.test.ts`; what is pinned here is
 * that the page actually draws what the state asks for.
 */
describe('the journey follows the state', () => {
  const inState = (st: string, stage?: string) =>
    renderHome(`affidavit-v2-state:${st}${stage ? `,atlas-affidavit-stage:${stage}` : ''}`)

  it('opens Kentucky’s document before the course, and asks for nothing after the exam', () => {
    inState('KY', 'pre-course')
    /* ⚠ "Review & Sign", NOT "Sign Affidavit" — Kentucky's pre-course
       document is an enrollment agreement, and so are Nevada's and Oregon's.
       A button calling an enrollment agreement an affidavit is the kind of
       wrong word compliance notices. */
    expect(screen.getByRole('button', { name: 'Review & Sign' })).toBeTruthy()
    /* ⚠ AND STEP 1 HAS NO AFFIDAVIT ROW. The row names the POST-exam
       affidavit; Kentucky signs nothing there, so the row would be a stop
       its learner can never reach. */
    expect(rows('Study journey')).toEqual([
      'Pre-Licensing Education (0 of 36 completed)',
      'Certification Exam',
      'Certificate Issued',
    ])
  })

  it('signs that document onto Not started — the gate opens the course', () => {
    inState('KY', 'pre-course')
    fireEvent.click(screen.getByRole('button', { name: 'Review & Sign' }))
    const modal = screen.getByRole('dialog')
    expect(modal.querySelector('#affidavit-v2-title')?.textContent).toMatch(/Kentucky/)
    /* Link out's own "I have read …" box and the form's own, then the
       header's quick-fill for the rest of Kentucky's fields, then the
       button. */
    for (const box of within(modal).getAllByRole('checkbox')) fireEvent.click(box)
    fireEvent.click(modal.querySelector('.aff2-head')!)
    fireEvent.click(within(modal).getByRole('button', { name: 'Confirm' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('button', { name: 'Begin Course' })).toBeTruthy()
  })

  it('and closing it leaves her outside the course — the gate is the wall', () => {
    inState('KY', 'pre-course')
    fireEvent.click(screen.getByRole('button', { name: 'Review & Sign' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('button', { name: 'Review & Sign' })).toBeTruthy()
    expect(ring()).toBe('Course progress 0% complete')
  })

  it('shows the state the control names, not Colorado’s', () => {
    /* ⚠ THE REGRESSION ITSELF. With the state pinned as a prop this case
       found Colorado's affidavit under every one of these pins. */
    inState('IL', 'awaiting-affidavit')
    fireEvent.click(screen.getByRole('button', { name: 'Sign Affidavit' }))
    const modal = screen.getByRole('dialog')
    expect(modal.querySelector('#affidavit-v2-title')?.textContent).toMatch(/Illinois/)
    expect(modal.textContent).not.toMatch(/Colorado/)
  })

  it('falls back to the state’s first stage when the stored one is not its own', () => {
    /* Picking Kentucky while pinned to a Colorado-only stage. The page draws
       the fallback AND rewrites the pick, so the demo bar cannot be left
       reading "Awaiting affidavit 99%" over a Home at 0%. */
    inState('KY', 'awaiting-affidavit')
    expect(ring()).toBe('Course progress 0% complete')
    expect(screen.getByRole('button', { name: 'Review & Sign' })).toBeTruthy()
    expect(screen.queryByText('Congrats! You have completed this course.')).toBeNull()
  })

  it('reaches 100 with no 99 in a state that signs nothing after the exam', () => {
    /* Florida gates the exam door and asks for nothing after it, so there is
       no stage at 99 — nothing is being waited on, and the certificate is
       not withheld. */
    inState('FL', 'complete')
    expect(ring()).toBe('Course progress 100% complete')
    expect(screen.getByText('Congrats! You have completed this course.')).toBeTruthy()
    expect(rows('Study journey')).not.toContain('Affidavit')
  })

  it('names the state on the exam cover', () => {
    inState('OH', 'exam-door')
    fireEvent.click(screen.getByRole('button', { name: 'Certification Exam' }))
    expect(screen.getByText(/Ohio requires an attestation before this exam/)).toBeTruthy()
  })

  it('promises a second document only where there is one', () => {
    inState('CO', 'exam-door')
    fireEvent.click(screen.getByRole('button', { name: 'Certification Exam' }))
    expect(screen.getByText(/asks for one more affidavit/)).toBeTruthy()
    cleanup()
    /* ⚠ FLORIDA GETS NO SUCH SENTENCE. Promising a second document that
       never arrives is worse than saying nothing: the learner waits for it. */
    inState('FL', 'exam-door')
    fireEvent.click(screen.getByRole('button', { name: 'Certification Exam' }))
    expect(screen.queryByText(/asks for one more affidavit/)).toBeNull()
  })
})
