import { daysUntilIso, formatMilestoneDate } from './courseExpiry'

/**
 * WHEN A COURSE HAS RUN OUT — three states, and what splits them (2026-12-14, Jillienne and Chi, My Courses review).
 *
 * Chi's rule, in the thread: a learner can ALWAYS extend a course — there is no hard time limit — unless their
 * CERTIFICATE has expired. Then extending is no use: they have moved on to CE, or they want a new certificate, and that
 * means buying the course again. So the grey card is not about access at all; it is about the certificate.
 *
 *                                              pill                        colour · icon      CTA
 *   not completed, access ended               Access Ended                amber · hourglass  Purchase extension
 *   completed, access ended, certificate ok   Completed - Access Ended    amber · check      Certificate + Purchase extension
 *   completed, certificate expired            Certificate Expired         grey · award       Purchase course
 *
 *   · COLOUR is whether the course can still be extended: amber = yes, buy an extension (the countdown pill's amber);
 *     grey = no, the certificate is gone and only the course itself can be bought again.
 *   · THE ICON names what the card is about: the hourglass (time ran out), the check (finished, time ran out), the award
 *     (the certificate).
 *   · THE CTA is the verb, one per course: "Purchase extension" or "Purchase course" — in the Details sheet, never on
 *     the card, which has no CTAs.
 *   · "Expired" is said of the CERTIFICATE only. Course access ENDS. One word per thing, so Chi's first question ("is this
 *     an expired certificate?") has one answer on every card.
 *
 * ⚠ THE FREE 30 DAYS. Every learner is gifted a 30-day extension when access ends; the completed state appears only
 * AFTER it (Chi: "this is after the auto-gifted 30 days"). This file treats `expiresAt` as the day access really ends,
 * the gift included — the card has nothing to say during the gift but the access countdown it already draws.
 */
export const FREE_EXTENSION_DAYS = 30

export type AccessEndedKind = 'extend' | 'recertify'

export type AccessEnded = {
  /** Can still be extended → 'extend'; a completed course whose certificate has expired → 'recertify'. */
  kind: AccessEndedKind
  /** The day access ended, mm/dd/yyyy — null if it has not (a certificate can expire before the access does). */
  endedOn: string | null
  /** The day the certificate expired, mm/dd/yyyy — 'recertify' only. */
  certificateExpiredOn: string | null
}

/**
 * Null while the course is live and its certificate (if any) is good. Both dates use courseExpiry's rule — reaching the
 * date IS expired.
 *
 * ⚠ ASKED OF COMPLETED COURSES TOO, unlike `courseExpiryState`. That one answers "should this card warn?" and a
 * finished course never warns. This answers "what can the learner buy to get back in?", which a finished course needs.
 */
export function accessEndedFor(
  course: { expiresAt?: string; completed?: boolean; certificateExpiresAt?: string },
  today: Date,
): AccessEnded | null {
  const accessDays = daysUntilIso(course.expiresAt, today)
  const accessEnded = accessDays != null && accessDays <= 0 && !!course.expiresAt
  const endedOn = accessEnded ? formatMilestoneDate(course.expiresAt!) : null
  const certDays = daysUntilIso(course.certificateExpiresAt, today)
  if (course.completed && certDays != null && certDays <= 0 && course.certificateExpiresAt) {
    return { kind: 'recertify', endedOn, certificateExpiredOn: formatMilestoneDate(course.certificateExpiresAt) }
  }
  return accessEnded ? { kind: 'extend', endedOn, certificateExpiredOn: null } : null
}

/** The words, once. The card's pill, its access block and the Course Details sheet all read these. */
export const ACCESS_ENDED_COPY = {
  pill: {
    notCompleted: 'Access Ended',
    completed: 'Completed - Access Ended',
    recertify: 'Certificate Expired',
  },
  cta: { extend: 'Purchase extension', recertify: 'Purchase course' },
} as const
