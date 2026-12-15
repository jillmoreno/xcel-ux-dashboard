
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

/** WHICH SURVEY, AND HOW — `atlas-survey-moment` (2026-12-10, Afsana, from the
 *  Learner Surveys PRD). Post course ("after course") is the one this row has
 *  asked since 2026-12-08; early course is Consumer Insights' check-in partway
 *  through, as a notification or as a Feedback tab (`SurveyFeedbackTab`),
 *  which raises no row here. */
export type SurveyMoment = 'post-course' | 'early-course' | 'early-course-tab'

/* ⚠ AFTER COURSE ONLY SINCE 2026-12-15 (Afsana: "for survey moment, remove
   'early course notification' and 'early course feedback tab'"). Both early
   arms left the control, and a saved or shared `early-course` /
   `early-course-tab` resolves to after course rather than reaching a design
   no one can pick. Their code stays — the `SurveyMoment` members, the
   early-course row in `feedbackSurveyNotifications` and `SurveyFeedbackTab` —
   so bringing them back is two variants on the control and this line. */
export function resolveSurveyMoment(value: string | undefined): SurveyMoment {
  void value
  return 'post-course'
}

/** Is it an early-course survey, however it is offered? */
export function isEarlySurvey(moment: SurveyMoment): boolean {
  return moment !== 'post-course'
}


/* ⚠ E RAISES NO ROW OF ITS OWN SINCE 2026-12-10 (Afsana: Jill's midway row
   for Early course · Notification, and Jill's completion row for After
   course). `surveyNotifications`, which raised "How was [course]?" at
   Complete from 2026-12-08, is gone; E's moment now picks which of Jill's
   rows the bell carries (`feedbackSurveyNotifications`). The id stays, so a
   link or test naming the old row still opens the survey. */
