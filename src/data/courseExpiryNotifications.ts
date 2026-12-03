/**
 * COURSE ACCESS RUNNING OUT, AS NOTIFICATIONS (2026-12-03) —
 * `course-expiry-notifications`.
 *
 * The first of the four gaps the branch notes name
 * (`public/demos/atlas-bell-dropdown.html`, section 02): the product has
 * graded every course's access deadline since 2026-10-20 and has never once
 * told the learner about it anywhere but the card itself.
 *
 * ⚠ DERIVED, NOT AUTHORED, AND THAT IS THE WHOLE POINT. Every other
 * notification in this prototype is a hand-written row in
 * `notificationsFixtures.ts`. These are computed from the real course records
 * through `courseExpiryTier` — the same function the course card draws its
 * countdown from. A hand-written "expires in 22 days" is a figure that goes
 * stale the moment the demo day moves; this cannot disagree with the card,
 * because it is reading the card's own source.
 *
 * It also means the feed answers the demo bar. Move the Demo day and the
 * rows move with it: a course that was `soon` yesterday is `urgent` today and
 * the notification says so, which is the behaviour a real feed would have and
 * the thing a drawn specimen can never show.
 *
 * ## Three rungs, because the model already has four
 *
 * 2026-12-03, Jillienne, on the branch-notes question "does course expiry
 * notify once or twice?": three — `soon`, `urgent`, `expired`. `normal` is
 * the fourth and says nothing, which is correct: a course with six weeks left
 * is not news.
 *
 * The grading costs nothing to re-use and two days out is the last moment an
 * extension SAVES the course rather than restores it, which is why `urgent`
 * earns its own event rather than being folded into `soon`.
 *
 * ## The review arm, and why it had to exist
 *
 * `MAX_OFFSET` in `demoDay.ts` is 6. The `soon` rung arrives at +6 and
 * `urgent` needs +11, so on NO day a reviewer can actually reach do all three
 * rungs appear at once — and `urgent` cannot be seen in the build at all.
 * The clamp is deliberate and shared (walking past a course's expiry changes
 * which state every other fixture is in), so it is not moved for this.
 *
 * `ALL_RUNGS_OFFSET` is the answer: the flag's `all-rungs` arm advances the
 * clock FOR THIS LIST ONLY. ⚠ It is the one place in this feature where a
 * row deliberately disagrees with the course card behind it — which is the
 * whole thing this file was written to prevent, so it is a labelled review
 * arm and never the default.
 *
 * ## Why these carry a destination when almost nothing else does
 *
 * The bell went inert on the same day (see `AtlasNotificationsMenu`): every
 * row keeps its action label and only two travel. This is one of the two.
 * "Purchase Extension" is a real thing at the other end — the course exists,
 * it is hers, and the extension is the product's own answer to the state the
 * notification is reporting. That is the test the other rows failed.
 */
import { courseExpiryTier, formatMilestoneDate } from '@/data/courseExpiry'
import { FIXTURE_TODAY, myCoursesFor, type MyCourseRecord } from '@/data/myCoursesFixtures'
import type { Brand } from '@/context/AccountContext'
import { NOTIFICATIONS_NOW, type Notification } from '@/data/notificationsFixtures'

/**
 * The ids are FIXED STRINGS, one per rung, not one per course.
 *
 * `AtlasNotificationsMenu` reads them to decide which rows travel, and the
 * read-state map in `NotificationsContext` is keyed on them. A per-course id
 * would be more faithful and would mean both of those had to learn the course
 * catalogue — and the panel only ever shows one row per rung anyway, because
 * three near-identical "your access is ending" rows is the noise the question
 * was asked to avoid.
 */
export const COURSE_EXPIRY_IDS = {
  soon: 'course-expiring-soon',
  urgent: 'course-expiring-urgent',
  expired: 'course-expired',
} as const

/** Whole days from `today` to the course's last usable day. */
function usableDaysFor(course: MyCourseRecord, today: Date): number {
  const end = new Date(`${course.expiresAt}T00:00:00`).getTime()
  const days = Math.round((end - today.getTime()) / 86_400_000)
  // The expiry date IS the day access dies, so the last day you can study in
  // is the one before it — the same subtraction `courseExpiryTier` makes.
  return Math.max(0, days - 1)
}

/** How long ago the course expired, in whole days, from the evaluation day. */
function daysSinceExpiry(course: MyCourseRecord, today: Date): number {
  const end = new Date(`${course.expiresAt}T00:00:00`).getTime()
  return Math.max(0, Math.round((today.getTime() - end) / 86_400_000))
}

/**
 * The row's AGE STAMP, in hours before `NOTIFICATIONS_NOW`.
 *
 * ⚠ MEASURED FROM THE FEED'S ANCHOR, NOT FROM THE EVALUATION DAY, and the
 * difference is visible. `formatAge` renders anything older than a week as a
 * date, counting back from `NOTIFICATIONS_NOW`; measuring the age from a
 * shifted `today` instead would print a stamp that contradicts the expiry
 * date in the row's own body — "Apr 7" beside "Access ended 04/20/2026".
 * The review arm found this, which is the one useful thing about a clock that
 * disagrees with its surroundings.
 */
function hoursSince(iso: string | undefined): number {
  // NOON, not midnight. `NOTIFICATIONS_NOW` is 10:30, so an age measured from
  // midnight rounds to a whole hour that lands at 23:30 the day BEFORE —
  // which prints as the wrong date, one day early, while every arithmetic
  // check still passes. Noon puts eleven and a half hours of slack on each
  // side of the rounding.
  const at = new Date(`${iso}T12:00:00`).getTime()
  const hours = (NOTIFICATIONS_NOW.getTime() - at) / 3_600_000
  // Never newer than a day: a course that expires tomorrow has not expired.
  return Math.max(24, Math.round(hours))
}

/**
 * ONE ROW PER RUNG, carrying the course CLOSEST to the edge.
 *
 * Six expired courses is a list, not a notification. The row names the most
 * urgent one and counts the rest — "and 2 others" — which is the shape the
 * Today's Tasks heading already uses for the same reason.
 */
function pickWorst(courses: MyCourseRecord[], today: Date): MyCourseRecord[] {
  return [...courses].sort((a, b) => usableDaysFor(a, today) - usableDaysFor(b, today))
}

function andOthers(count: number): string {
  if (count <= 0) return ''
  return count === 1 ? ' and 1 other course' : ` and ${count} other courses`
}

/**
 * The course-expiry rows for a brand, newest first.
 *
 * `today` is injectable for tests; every surface passes the anchored
 * `FIXTURE_TODAY` so the feed and the course cards cannot disagree.
 */
export const ALL_RUNGS_OFFSET = 13

/** The day the `all-rungs` review arm evaluates at. See the note above. */
export function allRungsDay(): Date {
  const d = new Date(FIXTURE_TODAY)
  d.setDate(d.getDate() + ALL_RUNGS_OFFSET)
  return d
}

export function courseExpiryNotifications(
  brand: Brand,
  today: Date = FIXTURE_TODAY,
): Notification[] {
  const graded = myCoursesFor(brand)
    .filter((c) => c.status !== 'completed' && c.expiresAt)
    .map((c) => ({ course: c, tier: courseExpiryTier(c, today) }))

  const out: Notification[] = []

  const urgent = pickWorst(
    graded.filter((g) => g.tier === 'urgent').map((g) => g.course),
    today,
  )
  if (urgent.length > 0) {
    const [first, ...rest] = urgent
    const left = usableDaysFor(first, today)
    out.push({
      id: COURSE_EXPIRY_IDS.urgent,
      category: 'licence',
      // Red, not amber. This is the rung where the thing is about to be lost
      // rather than approaching — the same split the course card draws.
      tone: 'error',
      title:
        left === 0
          ? `Today is your last day in ${first.title}`
          : `${left} ${left === 1 ? 'day' : 'days'} left in ${first.title}`,
      body: `Access ends ${formatMilestoneDate(first.expiresAt ?? '')}${andOthers(
        rest.length,
      )}. Your progress is saved — an extension puts the course back in front of you without starting it again.`,
      hoursAgo: 2,
      read: false,
      href: '/dashboard-rebrand?section=courses',
      actionLabel: 'Purchase Extension',
      raisesToast: true,
    })
  }

  const soon = pickWorst(
    graded.filter((g) => g.tier === 'soon').map((g) => g.course),
    today,
  )
  if (soon.length > 0) {
    const [first, ...rest] = soon
    const left = usableDaysFor(first, today)
    out.push({
      id: COURSE_EXPIRY_IDS.soon,
      category: 'licence',
      tone: 'warning',
      title: `${left} ${left === 1 ? 'day' : 'days'} left in ${first.title}`,
      body: `Access ends ${formatMilestoneDate(first.expiresAt ?? '')}${andOthers(
        rest.length,
      )}. There is still time to finish it, and an extension is there if there is not.`,
      hoursAgo: 26,
      read: false,
      href: '/dashboard-rebrand?section=courses',
      actionLabel: 'Purchase Extension',
    })
  }

  const expired = pickWorst(
    graded.filter((g) => g.tier === 'expired').map((g) => g.course),
    today,
  )
  if (expired.length > 0) {
    const [first, ...rest] = expired
    const ago = daysSinceExpiry(first, today)
    out.push({
      id: COURSE_EXPIRY_IDS.expired,
      category: 'licence',
      // Information, not error — the same ruling the certificate rows follow.
      // Expired is a FACT about something that already happened; the alarm
      // belongs on the rung where she could still have acted.
      tone: 'info',
      title: `Your access to ${first.title} has ended`,
      body: `Access ended ${formatMilestoneDate(first.expiresAt ?? '')}, ${ago} ${
        ago === 1 ? 'day' : 'days'
      } ago${andOthers(rest.length)}. Everything you completed is still on your transcript — an extension reopens the course where you left it.`,
      // Dated from the expiry itself rather than "now": a row about something
      // that happened three weeks ago must not sit at the top of the feed
      // claiming to be this morning's news.
      hoursAgo: hoursSince(first.expiresAt),
      read: true,
      href: '/dashboard-rebrand?section=courses',
      actionLabel: 'Purchase Extension',
    })
  }

  return out
}
