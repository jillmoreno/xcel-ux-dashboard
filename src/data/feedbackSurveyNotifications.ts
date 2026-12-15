import { atlasAffidavitRungFor } from '@/components/compass/atlasAffidavitLadder'
import type { Notification } from '@/data/notificationsFixtures'
import { SURVEY_COURSE_TITLE, SURVEY_NOTIFICATION_ID, type SurveyMoment } from '@/data/surveyNotifications'

/**
 * THE TWO FEEDBACK SURVEYS, IN THE BELL — 2026-12-10, Jillienne: "when the
 * user is around 25% a notification will appear in the bell to take an
 * optional feedback survey on their experience. A similar notification will
 * appear after the course completion."
 *
 * Two rows, never both at once, each opening the Qualtrics mock Afsana built
 * (`SurveyMockModal`). They are the sixth derived family in the feed, beside
 * expiry, affidavit, purchases, certificates and Afsana's variation E.
 *
 * ## The two moments, and why they are different asks
 *
 * | Row | Rung | What it is asking |
 * |---|---|---|
 * | `course-feedback-midway` | `in-progress` | how the COURSE is going, while it can still be changed |
 * | `course-feedback-complete` | `complete` | how the course WAS, now that it is over |
 *
 * ⚠ "AROUND 25%" IS THE `in-progress` RUNG, WHICH IS 36%. The demo has no
 * free-running percent — `ATLAS_AFFIDAVIT_LADDER` is seven fixed rungs, and
 * `in-progress` is the only one between "not started" and the exam door. So
 * the row appears at the stage that MEANS partway through the coursework,
 * and the threshold below says 25 because that is the number that was asked
 * for; in this build nothing sits between them. ⚠ THE COPY THEREFORE NAMES
 * NO FIGURE: a row reading "you're about a quarter in" beside a ring reading
 * 36% is a row the reviewer stops believing.
 *
 * ⚠ ONE RUNG EACH, NOT "FROM THIS RUNG ON". A "how is it going so far?" still
 * sitting in the bell at 99%, with the exam passed and an affidavit owed, is
 * asking about a course the learner has finished. The midway row belongs to
 * the stage it is about and leaves with it.
 *
 * ⚠ VARIATION E USES THESE ROWS (2026-12-10, Afsana). Until that day E
 * raised its own "How was [course]?" and the completion row here stood down
 * for it. Now E has no row of its own: its Survey moment
 * (`atlas-survey-moment`) picks which of these two it asks for — see the
 * table on `feedbackSurveyNotifications`.
 *
 * ⚠ DRAWN, NOT WIRED, like every other survey row here: there is no survey
 * to submit. The rows open the mock's first page and go no further.
 */
export const MIDWAY_SURVEY_ID = 'course-feedback-midway'
export const COMPLETION_SURVEY_ID = 'course-feedback-complete'

/** The percent that was asked for. Kept as a number rather than inlined into
 *  the rung check so the intent survives a ladder with finer rungs: the day
 *  one exists, this becomes `rung.percent >= MIDWAY_PERCENT`. */
export const MIDWAY_PERCENT = 25

/**
 * Does this row open the survey mock? The bell dropdown and the Notifications
 * page both ask, so the three ids live in ONE answer rather than in two
 * growing `||` chains — a fourth survey row added to one call site and not
 * the other is a row that opens nothing on one surface.
 */
export function opensSurveyMock(id: string): boolean {
  return id === SURVEY_NOTIFICATION_ID || id === MIDWAY_SURVEY_ID || id === COMPLETION_SURVEY_ID
}

/** Which survey the pop-up asks for a row — the early survey's two questions
 *  for the midway row, the after-course survey's for the completion rows
 *  (2026-12-10, Afsana). By ROW, not by the Survey moment control, so a row
 *  never opens the other moment's questions. */
export function surveyMomentFor(id: string | null): SurveyMoment {
  return id === MIDWAY_SURVEY_ID ? 'early-course' : 'post-course'
}

/**
 * ⚠ WITH VARIATION E's SURVEY MOMENT — 2026-12-10, Afsana
 * (`atlas-survey-moment`). E's moment decides who asks at each stage, so the
 * bell never carries two surveys for one moment:
 *
 * | E's moment | In progress | Complete |
 * |---|---|---|
 * | Early course · Notification | THIS midway row — even with `on` off, since E asks for it | this completion row (`on`) |
 * | Early course · Feedback tab | none — the tab asks (`SurveyFeedbackTab`) | this completion row (`on`) |
 * | After course | this midway row (`on`) | THIS completion row — even with `on` off |
 *
 * E has no row of its own any more (2026-12-10: Afsana asked for these two
 * in its place), so its moment FORCES the row it names and the other follows
 * `on`. Without E (any other Survey style, or no survey), `on` alone decides,
 * as before. `presentation` arrives undefined when the course has no survey.
 */
export function feedbackSurveyNotifications(
  stageKey: string | undefined,
  journeyOn: boolean,
  on: boolean,
  presentation: string | undefined,
  moment: SurveyMoment = 'early-course',
): Notification[] {
  if (!journeyOn) return []
  const e = presentation === 'notification'
  const rung = atlasAffidavitRungFor(stageKey)

  if (rung.complete) {
    // E · After course asks for this row whatever `on` says. See the table.
    if (!on && !(e && moment === 'post-course')) return []
    return [
      {
        id: COMPLETION_SURVEY_ID,
        category: 'feedback',
        tone: 'info',
        title: `How was ${SURVEY_COURSE_TITLE}?`,
        body: 'Tell us about your experience. It’s optional and takes about 5 - 10 minutes.',
        hoursAgo: 1,
        read: false,
        actionLabel: 'Take the survey',
        raisesToast: false,
      },
    ]
  }

  /* The one rung that means "partway through the coursework" — see the note
     on `MIDWAY_PERCENT`. `exam-door` and everything above it is past the
     coursework, so the question would be about something already finished. */
  if (rung.key === 'in-progress' && rung.percent >= MIDWAY_PERCENT) {
    const midway = e ? (moment === 'early-course' ? true : moment === 'early-course-tab' ? false : on) : on
    if (!midway) return []
    return [
      {
        id: MIDWAY_SURVEY_ID,
        category: 'feedback',
        tone: 'info',
        /* The course in the TITLE, which wraps — the panel cuts the body to
           one line (Jill, 2026-12-07), so a body carrying the name loses it. */
        title: `How is ${SURVEY_COURSE_TITLE} going?`,
        /* About 1 minute, as the early survey it opens says (2026-12-10,
           Afsana) — it read 2 until the row started opening that survey. */
        body: 'You’re partway through. It’s optional and takes about 1 minute.',
        hoursAgo: 2,
        read: false,
        actionLabel: 'Take the survey',
        raisesToast: false,
      },
    ]
  }

  return []
}
