/**
 * THE WITHHELD CERTIFICATE, AS A NOTIFICATION (2026-12-03) —
 * `affidavit-notifications`.
 *
 * The second of the four gaps the branch notes name
 * (`public/demos/atlas-bell-dropdown.html`, section 02), and the sharpest of
 * them: at `awaiting-affidavit` the exam is submitted, the pass is saved, the
 * ring reads 99% — and the certificate is withheld until the post-exam
 * affidavit is signed. The Home draws that by NOT offering a View Certificate
 * button. A missing button is not an explanation. Nothing anywhere tells her
 * what the ninety-ninth percent is waiting for.
 *
 * ⚠ DERIVED FROM THE STAGE, like the course-expiry rows are derived from the
 * dates. `affidavitWithholdsCertificate` is the same predicate
 * `CertificatesPage` uses to yield nothing for this course, so the bell and
 * the certificates page cannot disagree about whether something is being
 * held.
 *
 * ## One rung, not six
 *
 * Only `awaiting-affidavit` raises anything.
 *
 * - `exam-door` owes the PRE-exam attestation, and she is standing at the
 *   exam door when it is asked for. A notification is a record of something
 *   that happened while you were not looking; this is the thing in front of
 *   her. It belongs in the flow, and it is already there.
 * - `complete` issues the certificate, and the Home says so loudly — the
 *   congratulation, the ring at 100, the View Certificate button. The gap
 *   this file fills is the state where the product says nothing, and that is
 *   not this one.
 *
 * ## It does not travel, and that is deliberate
 *
 * The affidavit opens as a MODAL on the Home (`openAffidavit`), not at a
 * route. A link would land her on the Home with nothing open — a destination
 * that disappoints, which is the exact test the bell's inert rows failed on
 * 2026-12-03. So the row keeps its action label and goes nowhere, like almost
 * every other row in the feed. When the affidavit has an address, this is the
 * first row that should get it.
 */
import {
  affidavitWithholdsCertificate,
  atlasAffidavitRungFor,
} from '@/components/compass/atlasAffidavitLadder'
import type { Notification } from '@/data/notificationsFixtures'

export const AFFIDAVIT_NOTIFICATION_ID = 'affidavit-outstanding'

/**
 * Colorado's, and only the affidavits are.
 *
 * ⚠ THE COURSE IS FLORIDA'S AND THE AFFIDAVIT IS COLORADO'S, which is a seam
 * the Home deliberately shows rather than hides (`AFFIDAVIT_STATE`). The copy
 * follows it: the state is named as the party ASKING, never as the course's
 * own state, because saying "your Colorado course" would invent a fact the
 * fixtures do not carry.
 */
const ASKING_STATE = 'Colorado'

/** The form Colorado asks for after the exam — `FORMS.CO_POST`'s own title. */
const FORM_NAME = 'Affidavit of Personal Responsibility'

/**
 * The affidavit row for a stage, or none.
 *
 * `journeyOn` is the `atlas-affidavit-journey` flag: with the journey off
 * there are no six stages to be at, so there is nothing to report even if a
 * stale variant is still stored.
 */
export function affidavitNotifications(
  stageKey: string | undefined,
  journeyOn: boolean,
): Notification[] {
  if (!journeyOn) return []
  if (!affidavitWithholdsCertificate(stageKey)) return []

  const rung = atlasAffidavitRungFor(stageKey)

  return [
    {
      id: AFFIDAVIT_NOTIFICATION_ID,
      category: 'licence',
      // Warning, not error: nothing has gone wrong and nothing is lost. She
      // owes one signature. The same reading that keeps Expired on the info
      // tone keeps this off the red one.
      tone: 'warning',
      title: `Your certificate is waiting on one signature`,
      body:
        `You passed the exam and your grade is saved — the course is at ${rung.percent}% because ` +
        `${ASKING_STATE} asks for the ${FORM_NAME} before the certificate is issued. ` +
        `It is the last thing the course needs.`,
      // Hours rather than days: the exam was submitted in this session, and
      // the affidavit opens before the results. A row claiming to be three
      // days old would contradict the stage it is reporting.
      hoursAgo: 1,
      read: false,
      // ⚠ NO `href`. The affidavit is a modal on the Home — see the header.
      actionLabel: 'Sign the affidavit',
      raisesToast: true,
    },
  ]
}
