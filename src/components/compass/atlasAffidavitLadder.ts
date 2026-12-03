import type { ProgressStage } from './AtlasCourseProgressStates'

/**
 * THE AFFIDAVIT LADDER — 2026-12-01, a FORK of `atlasProgressLadder.ts` for
 * the Colorado affidavit stages (`feat/atlas-affidavit-stages`).
 *
 * ⚠ A FORK, NOT THREE NEW RUNGS ON THE SHARED LADDER. Four other Homes read
 * `ATLAS_PROGRESS_LADDER` — `AtlasHomeJillMain`, `AtlasHomeEricE2E`,
 * `AtlasHomeEricV3`, `AtlasHomeEricWhite` — and the demo bar's Progress
 * dropdown is BUILT from it (`FeatureFlagContext`), so adding "At the exam
 * door", "In the exam" and "Awaiting affidavit" there would put three states
 * in four dropdowns that only one Home can draw. CLAUDE.md's rule for
 * changing something that exists: copy it to a sibling and let the flag
 * choose at the call site. The sibling is this file; the Home is
 * `AtlasHomeAffidavitJourney`.
 *
 * ⚠ WHAT THIS LADDER SAYS THAT THE OTHER ONE CANNOT. On the shared ladder
 * `completedView` is `progressPick === 'completed'` and it drives FOUR things
 * at once — the eyebrow, the Review Course label, the View Certificate button
 * and the congratulation. Stage 5 here is NOT complete: the exam is
 * submitted, the grade is saved, and the certificate is withheld until the
 * post-exam affidavit is signed. One boolean cannot say that, and a
 * congratulation over an outstanding affidavit is the exact failure this
 * branch exists to prevent. So `complete` and `certificateAvailable` are
 * DECLARED on every rung and neither is ever derived from `percent`.
 *
 * ⚠ AND THE RING STOPS AT 99 THERE (2026-12-02, Jillienne: "the 100% is not
 * achievable until the Certificate is issued"). The dial is the course's own
 * progress and the affidavit is the last thing the course asks for, so 100
 * belongs to the stage that has it.
 *
 * ⚠ WHICH MAKES `percent === 100` A TRAP RATHER THAN A SHORTCUT. With 99
 * there, that test happens to agree with `complete` on all six rungs today —
 * so a derivation would pass every check in `AtlasAffidavitLadder.test.ts`
 * and break the first time a stage reaches 100 before its certificate (a
 * withheld certificate for any other reason, or a state whose affidavit
 * comes later). The column stays declared.
 *
 * ⚠ TWO AFFIDAVITS, COLORADO'S. `CO_EXAM` (the Pre-Exam Attestation) is
 * signed at the exam door; `CO_POST` (the Affidavit of Personal
 * Responsibility) after the exam, before the results. Colorado has NO
 * pre-course affidavit — `affidavitForms.ts` has no `{m:'pre',st:'CO'}`
 * entry — so there is no "Pre-course Affidavit" row in this journey, and
 * one must not be invented.
 *
 * ⚠ THE PERCENTAGES ARE THE SHARED LADDER'S, INVENTED THERE AND INHERITED
 * HERE: 80 is where the Pre-Licensing Education row finishes, which is why
 * both exam stages sit on it. Nothing in the product computes them.
 */
export type AtlasAffidavitRung = {
  /** The flag variant's value — what `atlas-affidavit-stage` stores. */
  key: string
  /** What the design bar's Stage dropdown reads. */
  label: string
  /** The ring. ⚠ IT IS NOT A STATEMENT ABOUT COMPLETION — see `complete`. */
  percent: number
  /**
   * IS THERE ANY STUDYING LEFT? — 2026-12-03, the THIRD job `complete` was
   * quietly doing.
   *
   * The fork split `complete` from `certificateAvailable` because a
   * congratulation and a certificate button are different claims. This is the
   * one that was missed: "the coursework is finished" is a different claim
   * again, and two surfaces were each inferring it from something else.
   *
   * ⚠ THE SYMPTOM WAS THAT THE PACE ADVICE CAME BACK AFTER THE EXAM. The
   * Home hung `progressOnly` on `exam === 'open'`, so Study Pace, the week
   * goal and Estimated completion vanished DURING the exam and returned at
   * `awaiting-affidavit`, where the course is 99% done and the only thing
   * outstanding is a signature. The card's "29 days to complete" did the
   * same, hanging on `complete`. The page was predicting a completion date
   * for a course she had already finished.
   *
   * Declared per rung, never derived — for the reason the two columns above
   * it are: a derivation from `percent` or `exam` is a rule that happens to
   * agree today and breaks on the first stage that does not fit.
   */
  courseworkDone: boolean
  /** The Readiness card's band: 0 Beginner … 3 Ready. Off by default on this
   *  Home (`atlas-readiness-section`); carried so the card is right if a
   *  reviewer turns it on. */
  readiness: number
  /** Eric's states card opens here, when the pace card is on States. */
  stage: ProgressStage
  /**
   * How many of STEP 1's rows carry the green check — Pre-Licensing
   * Education · Certification Exam · Affidavit · Survey & Certificate.
   *
   * ⚠ A COUNT PER STEP, because Step 1 lost two rows. The shared ladder has
   * ONE `stepsDone` beside one `ATLAS_STEP1_ROWS = 6`; with Prep Review and
   * the State Exam Simulators moved into Step 2 that single number would
   * have to mean "rows done in Step 1" and "rows done overall" at once, and
   * a rung whose label names a row it does not tick is a dropdown that lies.
   * `AtlasAffidavitLadder.test.ts` pins each count against the row it names.
   */
  step1Done: number
  /** …and of STEP 2's — Prep Review · State Exam Simulators.
   *
   *  ⚠ ZERO ON EVERY RUNG, deliberately. The six stages are the COURSE's, up
   *  to its certificate; Step 2 prepares for the STATE exam, which none of
   *  them reaches. A stage that ticks an exam-prep row would be claiming
   *  movement nobody asked for. */
  step2Done: number
  /**
   * HAS SHE FINISHED THE COURSE? Declared, never derived — and NOT from
   * `percent`, which agrees with it today only by coincidence (see the file
   * header).
   */
  complete: boolean
  /**
   * IS THE CERTIFICATE HERS YET? Declared, never derived — not from
   * `percent`, and not from `complete` either, so the two can be read apart
   * when a stage needs them to differ.
   *
   * ⚠ WITHHELD AT STAGE 5 (Chi's note): the pass status and the grade are
   * saved, and the certificate is withheld until the post-exam affidavit is
   * signed — at Learner Home, My Courses and Transcripts & Certificates
   * alike. This Home draws the part it owns: no View Certificate button.
   */
  certificateAvailable: boolean
  /**
   * WHICH AFFIDAVIT THIS STAGE IS WAITING ON, as `affidavit-v2-moment` names
   * it — `exam` is CO_EXAM at the exam door, `post` is CO_POST after it.
   * Absent: nothing is owed.
   */
  affidavit?: 'exam' | 'post'
  /**
   * WHERE THE COURSE EXAM IS. `cover` — she is at the cover page and the
   * attestation stands between her and Start Exam. `open` — the attempt is
   * running and there is no result yet.
   */
  exam?: 'cover' | 'open'
}

/** Step 1's rows — Pre-Licensing Education, Certification Exam, Affidavit,
 *  Certificate Issued.
 *
 *  ⚠ WITHOUT THE OPTIONAL SURVEY ROW, which `atlas-survey-required` adds
 *  above the certificate (2026-12-02) and which is off by default. Every
 *  rung's `step1Done` counts rows ABOVE it, so the number is the same with
 *  the survey row present or absent — `step1DoneFor` is what reconciles the
 *  one rung that ticks the whole step. */
export const AFFIDAVIT_STEP1_ROWS = 4
/** Step 2's — Prep Review, State Exam Simulators. */
export const AFFIDAVIT_STEP2_ROWS = 2

/**
 * The six stages, in order. The reviewer steps through them on the design
 * bar's Stage control (`atlas-affidavit-stage`), whose variants are BUILT
 * from this list the way the demo bar's Progress is built from the shared
 * ladder — so a stage cannot reach the dropdown without the Home being able
 * to draw it.
 */
export const ATLAS_AFFIDAVIT_LADDER: readonly AtlasAffidavitRung[] = [
  {
    key: 'not-started',
    label: 'Not started 0%',
    percent: 0,
    readiness: 0,
    stage: 'zero',
    step1Done: 0,
    step2Done: 0,
    /* Nothing studied yet. */
    courseworkDone: false,
    complete: false,
    certificateAvailable: false,
  },
  {
    key: 'in-progress',
    label: 'In progress 36%',
    percent: 36,
    readiness: 1,
    stage: 'current',
    step1Done: 0,
    step2Done: 0,
    /* Mid-course. */
    courseworkDone: false,
    complete: false,
    certificateAvailable: false,
  },
  /* ⚠ 80 IS THE EDUCATION ROW'S FINISH LINE — the shared ladder's
     `education-done`, where "36 of 36" is reached. The two exam stages share
     it because nothing further is STUDIED between them: the difference
     between them is where the exam is, not how much of the course is done. */
  {
    key: 'exam-door',
    label: 'At the exam door 80%',
    percent: 80,
    readiness: 2,
    stage: 'milestone',
    /* Pre-Licensing Education only. The Certification Exam row is the
       current stop — that is what she is standing in front of. */
    step1Done: 1,
    step2Done: 0,
    /* ⚠ THE BOUNDARY, AND IT WAS A DECISION RATHER THAN A FACT —
       2026-12-03, Jillienne, shown both arms drawn. The education row reads
       "36 of 36" here: she has finished studying and is standing in front of
       the exam. The pace card is a plan to finish studying by a date, so at
       this stage it is advising her toward a goal she has already met, and
       "29 days to complete" counts down to something she is no longer doing.
       Both go.

       The arm not taken kept them one stage longer, on the reading that she
       may still be revising. Revision is not what a week goal measures, and
       the access DATE survives either way — it is only the "to complete"
       claim that goes. */
    courseworkDone: true,
    complete: false,
    certificateAvailable: false,
    affidavit: 'exam',
    exam: 'cover',
  },
  {
    key: 'in-exam',
    label: 'In the exam 80%',
    percent: 80,
    readiness: 2,
    stage: 'milestone',
    /* Still one. The exam is RUNNING — a green check against the
       Certification Exam row would be claiming a result that does not
       exist yet. */
    step1Done: 1,
    step2Done: 0,
    /* The exam is running. Unarguable. */
    courseworkDone: true,
    complete: false,
    certificateAvailable: false,
    exam: 'open',
  },
  {
    key: 'awaiting-affidavit',
    label: 'Awaiting affidavit 99%',
    /* ⚠ 99, NOT 100 — 2026-12-02, Jillienne: "the 100% is not achievable
       until the Certificate is issued." The ring is the COURSE's progress,
       and the last thing the course asks for is the affidavit; while it is
       outstanding the course is not finished, so a dial reading 100 would be
       claiming the same thing the congratulation claims. 100 arrives with
       the certificate, one stage down. */
    percent: 99,
    readiness: 3,
    stage: 'milestone',
    /* Education and the Certification Exam. The Affidavit row is the current
       stop, and Survey & Certificate is behind it. */
    step1Done: 2,
    step2Done: 0,
    /* ⚠ NOT COMPLETE, AND THE RING NO LONGER SAYS OTHERWISE. Read the file
       header before changing either of these two lines. */
    /* ⚠ THE ONE THAT WAS WRONG. Exam passed, grade saved, one signature
       outstanding — and the page was offering a four-week study goal. */
    courseworkDone: true,
    complete: false,
    certificateAvailable: false,
    affidavit: 'post',
  },
  {
    key: 'complete',
    label: 'Complete 100%',
    percent: 100,
    readiness: 3,
    stage: 'complete',
    step1Done: AFFIDAVIT_STEP1_ROWS,
    step2Done: 0,
    /* Finished. */
    courseworkDone: true,
    complete: true,
    certificateAvailable: true,
  },
]

export const ATLAS_AFFIDAVIT_ORDER: readonly string[] = ATLAS_AFFIDAVIT_LADDER.map((r) => r.key)

/**
 * THE CERTIFICATE THIS JOURNEY WITHHOLDS — the demo course's own row in
 * `certificateFixtures.ts`.
 *
 * ⚠ CHI'S NOTE IS ABOUT MORE THAN THE HOME. The pass status and the grade
 * are saved when the exam is submitted and the certificate is withheld until
 * the post-exam affidavit is signed — "at Learner Home, My Courses and
 * Transcripts & Certificates alike". The Home draws its half by not offering
 * a View Certificate button; `CertificatesPage` reads this id so the page
 * behind Quick Links' My Certificates yields nothing for this course while
 * the affidavit is owed.
 *
 * ⚠ MY COURSES IS NOT DRAWN, and that is a gap rather than a decision — see
 * the branch's hand-back. It is the third surface in Chi's note.
 */
export const AFFIDAVIT_WITHHELD_CERTIFICATE_ID = 'cert-xcel-lh-prelicense'

/** Whether a stage is holding a certificate back — true only while a
 *  post-exam affidavit is owed. Not `!certificateAvailable`, which is also
 *  true at Not started, where there is nothing to withhold. */
export function affidavitWithholdsCertificate(key: string | undefined): boolean {
  return atlasAffidavitRungFor(key).affidavit === 'post'
}

/**
 * HOW MANY OF STEP 1'S ROWS CARRY A CHECK, given how many rows the step
 * actually has.
 *
 * ⚠ THE SURVEY ROW IS OPTIONAL, so the step is four rows long or five, and
 * `step1Done` cannot be read straight off the rung at the one stage that
 * ticks the whole step. Every other stage ticks rows ABOVE where the survey
 * sits, so their counts are unaffected — which is why this is a single
 * `complete` arm rather than a second column on every rung.
 *
 * ⚠ AND IT IS NOT `done={complete}` COMING BACK. The baseline's bug was
 * ticking all six rows at 100% and NONE before it; the per-stage counts are
 * untouched. This only says that a finished course has nothing left
 * unticked, however many rows the step turned out to have.
 */
export function step1DoneFor(rung: AtlasAffidavitRung, rowCount: number): number {
  return rung.complete ? rowCount : rung.step1Done
}

/** The rung a stored variant names, falling back to the first. */
export function atlasAffidavitRungFor(key: string | undefined): AtlasAffidavitRung {
  return ATLAS_AFFIDAVIT_LADDER.find((r) => r.key === key) ?? ATLAS_AFFIDAVIT_LADDER[0]
}

/**
 * The percent at which the Pre-Licensing Education row finishes.
 *
 * ⚠ READ OFF THIS LADDER, not the shared one. The fork holds its own copy of
 * the rule so an edit to `atlasProgressLadder.ts` cannot silently move where
 * "36 of 36" is reached on these six stages.
 */
const LESSONS_END = ATLAS_AFFIDAVIT_LADDER.find((r) => r.key === 'exam-door')?.percent ?? 100

/**
 * How many of the course's lessons are done at this percent — the shared
 * ladder's `lessonsDoneFor`, against this ladder's finish line. The TOTAL is
 * still the course path's; only the count is the demo's.
 */
export function affidavitLessonsDone(percent: number, total: number): number {
  if (total <= 0) return 0
  const p = Math.max(0, Math.min(percent, LESSONS_END))
  return Math.min(total, Math.round((total * p) / LESSONS_END))
}

const LESSON_COUNT = /^(.*\()(\d+) of (\d+)( completed\).*)$/

/** A row carries the lesson count when its title has the "x of y completed"
 *  shape — found by shape rather than by wording, as the shared ladder does. */
export function isAffidavitLessonRow(title: string): boolean {
  return LESSON_COUNT.test(title)
}

/** A journey row's title with this ladder's lesson count in it. A title
 *  without that shape passes through exactly as it is. */
export function affidavitJourneyTitle(title: string, percent: number): string {
  const m = title.match(LESSON_COUNT)
  if (!m) return title
  const total = Number(m[3])
  return `${m[1]}${affidavitLessonsDone(percent, total)} of ${total}${m[4]}`
}
