import type { AtlasCourseCardData } from '@/components/compass/AtlasCourseCard'
import { atlasAffidavitRungFor } from '@/components/compass/atlasAffidavitLadder'
import { isoDateOf } from './stateCertificateRules'
import { FIXTURE_TODAY } from './myCoursesFixtures'
import { CERTIFICATES_PAGE } from './atlasCourseCards'

/**
 * THE MY COURSES CARD FOLLOWS THE AFFIDAVIT STAGE (2026-12-02, Jillienne: "i need to show a course card that also has the
 * 99% and is awaiting the affidavit. so when that affidavit progress is changed, can we change how that card also looks
 * in the my courses based on the status").
 *
 * On Jill/Atlas-Main with the Affidavit journey on, Home's course is on the six-stage ladder (`ATLAS_AFFIDAVIT_LADDER`)
 * the demo bar's Progress drives, and the Certificates page already reads the stage to withhold the certificate. This
 * gives the same course's My Courses card the same story, stage by stage: the ladder's percent on the bar, the status
 * the ladder means, and — at "Awaiting affidavit 99%" — an "Awaiting Affidavit" pill and a Sign Affidavit action, so the
 * card and Home never disagree about the one course she is working on.
 *
 * A data mapping, not a card: the PRD card draws what it is given, and every other card on the page is untouched. Behind
 * `atlas-courses-card-affidavit` on the design bar, so the card can be seen without it.
 */
export function affidavitCourseCardFor(card: AtlasCourseCardData, stageKey: string | undefined): AtlasCourseCardData {
  const rung = atlasAffidavitRungFor(stageKey)
  const base: AtlasCourseCardData = {
    ...card,
    progress: rung.percent,
    completed: false,
    completedOn: undefined,
    certificateHref: undefined,
    certificatePending: undefined,
    affidavitPending: undefined,
    score: undefined,
  }
  if (rung.complete) {
    /* Complete 100%: the certificate is issued, so the card is a finished one — View Certificate goes to the
       certificates page until there is a document (`certificatePdfUrl` is a stub); no score, since the ladder has none. */
    return { ...base, completed: true, progress: 100, completedOn: isoDateOf(FIXTURE_TODAY), certificateHref: CERTIFICATES_PAGE, actionLabel: 'Completed', actionStyle: undefined }
  }
  if (rung.affidavit === 'post') {
    /* Awaiting affidavit 99%: the lessons and the exam are behind her and the affidavit is the one thing left; the card
       says so — the pill, the status row, and the action. `certificateAvailable` is false on this rung, so no link. */
    return { ...base, affidavitPending: true, actionLabel: 'Sign Affidavit', actionStyle: undefined }
  }
  if (rung.percent <= 0) return { ...base, actionLabel: 'Begin Course', actionStyle: 'secondary' }
  return { ...base, actionLabel: 'Resume Course', actionStyle: undefined }
}
