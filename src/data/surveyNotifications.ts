import { atlasAffidavitRungFor } from '@/components/compass/atlasAffidavitLadder'
import type { Notification } from '@/data/notificationsFixtures'

/**
 * THE OPTIONAL END-OF-COURSE SURVEY, IN THE BELL — 2026-12-08, Afsana
 * (`feat/atlas-survey-notification`). Variation E of `atlas-survey-presentation`:
 * the survey is surfaced as one notification and nowhere on Home.
 *
 * The twin of `affidavitNotifications`, one stage later and much quieter:
 *
 * ⚠ ONLY AT `complete`. The survey opens once the Certification Exam is
 * passed and every required affidavit is signed — the Complete stage on this
 * ladder. At Awaiting affidavit the bell is already asking for the signature;
 * a survey beside it would be asking for two things when one is owed.
 *
 * ⚠ ITS OWN CATEGORY, `feedback`, AND SWITCHABLE. Not `licence`: that is the
 * one category a learner cannot mute, and an optional survey must never be
 * impossible to turn off. Not `offers`: a survey is not marketing. The bell's
 * notes say a category is "what a learner would want a switch for" — this is
 * the clearest case of one.
 *
 * ⚠ `info`, NOT `warning`, AND NO TOAST. Nothing is owed and nothing is lost;
 * the copy never mentions the certificate, which does not depend on it. A
 * toast would turn the quietest variation into C.
 *
 * ⚠ DRAWN, NOT WIRED, like the affidavit's row. There is no survey to open,
 * so the row carries `Take the survey` as a label and no destination;
 * clicking it marks it read, which is what the bell does with every row.
 */
export const SURVEY_NOTIFICATION_ID = 'course-survey'

/** The demo's course — the one Home shows by default. Written here, as the
 *  affidavit's row writes its state, rather than read from the Course control,
 *  so the feed stays a plain derivation of the stage. */
export const SURVEY_COURSE_TITLE = 'Florida Life and Health Pre-licensing'

export function surveyNotifications(
  stageKey: string | undefined,
  journeyOn: boolean,
  surveyRequired: boolean,
  presentation: string | undefined,
): Notification[] {
  if (!journeyOn || !surveyRequired || presentation !== 'notification') return []
  if (!atlasAffidavitRungFor(stageKey).complete) return []
  return [
    {
      id: SURVEY_NOTIFICATION_ID,
      category: 'feedback',
      tone: 'info',
      /* The course in the TITLE, which wraps; the panel cuts the body to one
         line (Jill, 2026-12-07), so a body carrying the course name lost it. */
      title: `How was ${SURVEY_COURSE_TITLE}?`,
      body: 'It’s optional and takes about 2 minutes.',
      // The course has just finished on this screen.
      hoursAgo: 1,
      read: false,
      actionLabel: 'Take the survey',
      raisesToast: false,
    },
  ]
}
