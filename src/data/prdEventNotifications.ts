/**
 * THE NOTIFICATIONS PRD'S EVENT NOTIFICATIONS — N-4, N-5, N-9 AND N-20
 * (2026-12-15, Jillienne: "build the unbuilt ones").
 *
 * The scheduled three (N-3, N-3B, N-15) are in `scheduledReminders.ts`. These
 * are the ones an EVENT raises, and only N-4 has an event the demo data can
 * stand in for:
 *
 *   - **N-4 Course complete** — DERIVED. One row per completed course in My
 *     Courses, and one for the affidavit journey's course when the journey is
 *     at Complete (the moment Atlas writes the official completion, after the
 *     post-exam affidavit). Two versions by the PRD: "View my certificate"
 *     where the certificate is ready, "How to schedule your exam" where it
 *     isn't.
 *   - **N-5 Action needed**, **N-9 Completion reversed**, **N-20 Message from
 *     the compliance team** — AUTHORED demo rows. The PRD puts all three
 *     after Go-Live because the workflow behind each does not exist yet
 *     (returning a learner to a form, voiding a completion, an internal
 *     messaging tool), so there is no event to read. Each row says so in its
 *     comment, and each has its own flag.
 *
 * ⚠ The PRD's copy is used where it gives any (titles and buttons for N-4);
 * everything else is draft, marked on the Notifications component page.
 * Categories are the prototype's existing ones — the PRD's new preference
 * categories are not in the MVP, so nothing here adds one.
 */
import { atlasAffidavitRungFor } from '@/components/compass/atlasAffidavitLadder'
import type { Brand } from '@/context/AccountContext'
import { certificateForCourse } from '@/data/certificateFixtures'
import { FIXTURE_TODAY, myCoursesFor } from '@/data/myCoursesFixtures'
import type { Notification } from '@/data/notificationsFixtures'
import { SURVEY_COURSE_TITLE } from '@/data/surveyNotifications'

const CERTIFICATES_HREF = '/dashboard-rebrand?section=certificates'
const DAY = 86_400_000

export const N4_JOURNEY_ID = 'n4-journey-complete'
export const N9_ID = 'n9-completion-reversed'
export const N20_ID = 'n20-compliance-message'
export const N5_IDS = {
  roster: 'n5-missing-details',
  form: 'n5-form-failed',
  match: 'n5-state-cannot-match',
} as const

export type ActionNeededCase = keyof typeof N5_IDS | 'all'

/** The N-4 rows that lead to a real certificate are allowed to travel from the bell. */
export function isTravellingEvent(id: string): boolean {
  return id === N4_JOURNEY_ID || id.startsWith('n4-mc-')
}

function hoursSince(isoDate: string, today: Date): number {
  const at = new Date(`${isoDate}T12:00:00`).getTime()
  return Math.max(1, Math.round((today.getTime() + 10.5 * 3_600_000 - at) / 3_600_000))
}

/** N-4: derived from completions. */
export function courseCompleteNotifications(
  brand: Brand,
  stageKey: string | undefined,
  journeyOn: boolean,
  today: Date = FIXTURE_TODAY,
): Notification[] {
  const out: Notification[] = []

  if (journeyOn && atlasAffidavitRungFor(stageKey).complete) {
    // Florida issues a certificate for pre-licensing, and at Complete it has.
    out.push({
      id: N4_JOURNEY_ID,
      category: 'licence',
      tone: 'success',
      title: `You’ve completed ${SURVEY_COURSE_TITLE}`,
      body: 'Congratulations. Your completion is recorded and your certificate is ready.',
      hoursAgo: 0,
      read: false,
      href: CERTIFICATES_HREF,
      actionLabel: 'View my certificate',
    })
  }

  for (const course of myCoursesFor(brand)) {
    if (course.status !== 'completed' || course.archived) continue
    const done = course.completedOn ?? course.enrolledAt
    const cert = certificateForCourse(brand, course.id)
    const ready = cert?.status === 'completed'
    out.push({
      id: `n4-${course.id}`,
      category: 'licence',
      tone: 'success',
      title: `You’ve completed ${course.title}`,
      body: ready
        ? 'Congratulations. Your completion is recorded and your certificate is ready.'
        : 'Congratulations. Your completion is recorded. Your state doesn’t issue a certificate for this course, so your next step is the state exam.',
      hoursAgo: hoursSince(done, today),
      read: today.getTime() - new Date(`${done}T00:00:00`).getTime() > 7 * DAY,
      href: ready ? CERTIFICATES_HREF : undefined,
      actionLabel: ready ? 'View my certificate' : 'How to schedule your exam',
    })
  }
  return out
}

/** N-5: authored. Three cases; the flag's variant picks one, or all three. */
export function actionNeededNotifications(which: ActionNeededCase): Notification[] {
  const rows: Record<keyof typeof N5_IDS, Notification> = {
    roster: {
      id: N5_IDS.roster,
      category: 'licence',
      tone: 'warning',
      title: 'We need a few details for your agency’s roster',
      body: 'Your agency reports your progress to the state, and your record is missing your date of hire. Add it and your record goes on the roster.',
      hoursAgo: 20,
      read: false,
      actionLabel: 'Add the details',
    },
    form: {
      id: N5_IDS.form,
      category: 'licence',
      tone: 'warning',
      title: 'Your Florida completion form needs another look',
      body: 'The form you sent after finishing didn’t go through. Your course is complete; this form is the only thing left.',
      hoursAgo: 6,
      read: false,
      actionLabel: 'Complete the form',
    },
    match: {
      id: N5_IDS.match,
      category: 'licence',
      tone: 'warning',
      title: 'Florida couldn’t match your record',
      body: 'The details we sent Florida don’t match the ones the state holds. Check your name and address so we can send them again.',
      hoursAgo: 30,
      read: false,
      actionLabel: 'Check my details',
    },
  }
  return which === 'all' ? Object.values(rows) : [rows[which]]
}

/**
 * N-9: authored. Reverses the completion behind the September feed's
 * "Certificate ready — Ethics for Insurance Professionals" (three days ago),
 * so the two rows read as one story rather than a contradiction.
 */
export function completionReversedNotification(): Notification[] {
  return [
    {
      id: N9_ID,
      category: 'licence',
      tone: 'warning',
      title: 'Your completion of Ethics for Insurance Professionals has been reversed',
      body: 'The compliance team reversed the completion recorded on 5/8/2026, so its certificate no longer stands. Your lessons are still saved. Here’s what’s needed to complete it again.',
      hoursAgo: 4,
      read: false,
      actionLabel: 'See what’s needed',
    },
  ]
}

/**
 * N-20: authored. A message, so it carries `from` and, like every message,
 * lists on the Notifications page and not in the bell.
 */
export function complianceMessageNotification(): Notification[] {
  return [
    {
      id: N20_ID,
      category: 'messages',
      tone: 'message',
      title: 'About your Life & Health completion form',
      body: 'We’ve checked the date on your form against your course record and corrected it. There’s nothing you need to do.',
      from: 'XCEL compliance team',
      hoursAgo: 8,
      read: false,
      href: CERTIFICATES_HREF,
      actionLabel: 'View your certificate',
    },
  ]
}
