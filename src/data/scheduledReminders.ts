/**
 * THE DAILY CHECK — N-15, N-3 AND N-3B FROM THE NOTIFICATIONS PRD
 * (2026-12-15, Jillienne: "build the unbuilt ones, and have the n-15 timing
 * match the prd").
 *
 * The PRD (Atlas · Notifications, v16, section 5) sends its three scheduled
 * notifications from ONE job a day, and this file replays that job over every
 * day from the learner's first enrolment up to the demo day, so the feed is
 * what the job would have left on the Notifications page by now:
 *
 *   - N-15 Extend your access — 14 and 3 days before access ends, on the last
 *     day, then 7 and 21 days after. Replaces the three rungs of
 *     `courseExpiryNotifications` (7 days, 2 days, ended) when
 *     `access-reminders-prd` is on.
 *   - N-3 Inactivity — not started by Day 3 (then every 7 days), or 7 days
 *     since the last lesson completed.
 *   - N-3B Falling behind — under 25%, 50% or 75% at day 7, 14 or 21.
 *
 * ## The PRD's rules, as applied here
 *
 * - **Priority, one a day.** On a day with several due, N-15 goes first, then
 *   N-3, then N-3B, and for the same type the program with the earliest
 *   access end date. ⚠ The PRD says every due notification still reaches the
 *   Notifications page even when its EMAIL is skipped — true for N-15, which
 *   has a fixed schedule per program and is never skipped here. For N-3 and
 *   N-3B the PRD's own N-3 spec says "one N-3 per learner per day", so the
 *   page follows the one-a-day rule for those two.
 * - **Caps.** N-3 and N-3B share one budget: at most one every 7 days per
 *   program, and 3 in total per entitlement.
 * - **Stop rules.** Completion stops everything for that program. N-3 and
 *   N-3B stop for good once N-15 has started (14 days before access ends).
 *
 * ## What the demo data cannot say, and what stands in for it
 *
 * - **Pre-licensing only.** N-3 and N-3B are for "learners with an active
 *   entitlement to an XCEL pre-licensing program", so they read only courses
 *   whose category is Licensing. A day-7 pace check on a year-long CE course
 *   would be noise.
 * - **Last lesson completed.** The course records carry a progress figure and
 *   no activity dates. `lastLessonAt` is the one field added for this, and it
 *   is set on ONE record: the lapsed Property & Casualty pre-licensing course,
 *   where it tells a story (she stopped in March, was nudged, then her access
 *   ran out). Not on the Life & Health course, which Home shows her studying
 *   this week.
 * - **Progress on a past day.** N-3B asks "under 25% on day 7". Progress only
 *   grows, so a course under the line today was under it then: today's figure
 *   is used, which can miss a learner who was behind and has since caught up,
 *   and never invents one.
 * - **Today's goal** (lessons left ÷ days left) needs a lesson count the
 *   records do not have, so the copy leaves it out.
 */
import { formatMilestoneDate } from '@/data/courseExpiry'
import { FIXTURE_TODAY, myCoursesFor, type MyCourseRecord } from '@/data/myCoursesFixtures'
import type { Brand } from '@/context/AccountContext'
import type { Notification } from '@/data/notificationsFixtures'

const DAY = 86_400_000
const COURSES_HREF = '/dashboard-rebrand?section=courses'

/** Every id this file makes starts with one of these; the bell lets them travel. */
export const SCHEDULED_ID_PREFIXES = ['n15-', 'n3-', 'n3b-'] as const

export function isScheduledReminder(id: string): boolean {
  return SCHEDULED_ID_PREFIXES.some((p) => id.startsWith(p))
}

/** The PRD's five N-15 steps, as days from the last day of access. */
export const N15_STEPS = [
  { key: '14-before', offset: -14 },
  { key: '3-before', offset: -3 },
  { key: 'on-the-day', offset: 0 },
  { key: '7-after', offset: 7 },
  { key: '21-after', offset: 21 },
] as const

function midnight(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}
function parse(iso: string): Date {
  return new Date(`${iso}T00:00:00`)
}
function addDays(d: Date, n: number): Date {
  const out = new Date(d)
  out.setDate(out.getDate() + n)
  return out
}
function daysBetween(a: Date, b: Date): number {
  return Math.round((midnight(b).getTime() - midnight(a).getTime()) / DAY)
}
function iso(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

/**
 * The last day the learner can study. `expiresAt` is the day access dies (the
 * card's own reading), so the PRD's "access end date" — the day that gets
 * "ends today" — is the day before. Day 16 of a 30-day entitlement is then
 * "14 days left", exactly as the PRD's section 7 walks it.
 */
function lastDay(course: MyCourseRecord): Date | null {
  return course.expiresAt ? addDays(parse(course.expiresAt), -1) : null
}

/** Morning batch: the daily check sends at about 7:30, three hours before the feed's 10:30. */
function hoursAgo(sent: Date, today: Date): number {
  return daysBetween(sent, today) * 24 + 3
}

/** A row from the last week arrives unread; anything older has been seen. */
function unreadIfRecent(sent: Date, today: Date): boolean {
  return daysBetween(sent, today) < 7
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`
}

type Candidate = {
  kind: 'n3-not-started' | 'n3-stopped' | 'n3b'
  course: MyCourseRecord
  end: Date
  /** Days since enrolment (N-3 not started, N-3B) or since the last lesson. */
  days: number
}

export type ScheduledOptions = {
  n15: boolean
  inactivity: boolean
  fallingBehind: boolean
  today?: Date
}

function n15Row(course: MyCourseRecord, step: (typeof N15_STEPS)[number], sent: Date, today: Date): Notification {
  const end = lastDay(course) as Date
  const left = daysBetween(sent, end)
  const base = {
    id: `n15-${course.id}-${step.key}`,
    category: 'licence' as const,
    hoursAgo: hoursAgo(sent, today),
    read: !unreadIfRecent(sent, today),
    href: COURSES_HREF,
    actionLabel: 'Extend my access',
  }
  if (step.offset < 0) {
    return {
      ...base,
      // Red at three days, as the old two-day rung was: this is the step
      // where an extension still SAVES the course rather than reopening it.
      tone: step.offset === -3 ? 'error' : 'warning',
      title: `${plural(left, 'day')} left in ${course.title}`,
      body:
        step.offset === -3
          ? `Access ends ${formatMilestoneDate(iso(end))}. Your progress is saved — an extension keeps the course open without starting again.`
          : `Access ends ${formatMilestoneDate(iso(end))}. There is still time to finish, and an extension is there if you need it.`,
      raisesToast: step.offset === -3,
    }
  }
  if (step.offset === 0) {
    return {
      ...base,
      tone: 'error',
      title: `Your access to ${course.title} ends today`,
      body: 'Today is the last day you can study in it. Your progress is saved — an extension keeps the course open without starting again.',
      raisesToast: true,
    }
  }
  return {
    ...base,
    // Information: it has already happened (the ruling the old `expired` rung followed).
    tone: 'info',
    title: `Pick up where you left off in ${course.title}`,
    body:
      step.offset === 21
        ? `Your access ended ${formatMilestoneDate(iso(end))}, three weeks ago. You were ${course.progress ?? 0}% through. This is the last reminder we’ll send.`
        : `Your access ended ${formatMilestoneDate(iso(end))}. You were ${course.progress ?? 0}% through — extend your access and the course opens where you left it.`,
  }
}

function nudgeRow(c: Candidate, sent: Date, today: Date): Notification {
  const left = Math.max(0, daysBetween(sent, c.end))
  const common = {
    category: 'study-plan' as const,
    hoursAgo: hoursAgo(sent, today),
    read: !unreadIfRecent(sent, today),
    href: COURSES_HREF,
  }
  if (c.kind === 'n3-not-started') {
    return {
      ...common,
      id: `n3-${c.course.id}-${iso(sent)}`,
      tone: 'info',
      // The PRD's “Your [program] course …”, without “Course course”.
      title: `Your ${c.course.title.replace(/ Course$/, '')} course is ready when you are`,
      body: `You have ${plural(left, 'day')} of access left. One lesson today is a good start.`,
      actionLabel: 'Start my course',
    }
  }
  if (c.kind === 'n3-stopped') {
    return {
      ...common,
      id: `n3-${c.course.id}-${iso(sent)}`,
      tone: 'info',
      title: `Your next ${c.course.title} lesson is waiting`,
      body: `It’s been ${plural(c.days, 'day')} since your last lesson. You’re ${c.course.progress ?? 0}% through, with ${plural(left, 'day')} of access left.`,
      actionLabel: 'Continue where I left off',
    }
  }
  return {
    ...common,
    id: `n3b-${c.course.id}-${iso(sent)}`,
    tone: 'warning',
    title: `You’re behind pace in ${c.course.title}`,
    body: `You’re ${c.course.progress ?? 0}% through on day ${c.days} of your access, and it ends ${formatMilestoneDate(iso(c.end))}.`,
    actionLabel: (c.course.progress ?? 0) === 0 ? 'Start my course' : 'Continue where I left off',
  }
}

/**
 * Replays the daily check from the first enrolment to `today` and returns the
 * rows it would have put on the Notifications page.
 */
export function scheduledReminders(brand: Brand, opts: ScheduledOptions): Notification[] {
  const today = midnight(opts.today ?? FIXTURE_TODAY)
  // Completion stops everything; a failed course has no access clock worth
  // nudging about; an archived one is out of the learner's way on purpose.
  const courses = myCoursesFor(brand).filter(
    (c) => c.status !== 'completed' && c.status !== 'failed' && !c.archived && c.expiresAt,
  )
  if (courses.length === 0) return []

  const out: Notification[] = []

  // N-15: a fixed schedule per program, never skipped.
  const n15Days = new Set<string>()
  for (const course of courses) {
    const end = lastDay(course) as Date
    for (const step of N15_STEPS) {
      const sent = addDays(end, step.offset)
      if (sent > today || parse(course.enrolledAt) > sent) continue
      n15Days.add(iso(sent))
      if (opts.n15) out.push(n15Row(course, step, sent, today))
    }
  }

  if (!opts.inactivity && !opts.fallingBehind) return out

  // N-3 and N-3B: one a day between them, a shared budget per program.
  const fired = new Map<string, Date[]>()
  const start = courses.map((c) => parse(c.enrolledAt)).reduce((a, b) => (a < b ? a : b))
  for (let day = new Date(start); day <= today; day = addDays(day, 1)) {
    // A day N-15 takes is a day nothing else is sent.
    if (n15Days.has(iso(day))) continue
    const due: Candidate[] = []
    for (const course of courses) {
      if (course.category !== 'Licensing') continue
      const end = lastDay(course) as Date
      const enrolled = parse(course.enrolledAt)
      if (day < enrolled || daysBetween(day, end) <= 14) continue // N-15 has started
      const history = fired.get(course.id) ?? []
      if (history.length >= 3) continue
      const last = history[history.length - 1]
      if (last && daysBetween(last, day) < 7) continue
      const sinceEnrol = daysBetween(enrolled, day)
      const progress = course.progress ?? 0

      if (opts.inactivity && progress === 0 && sinceEnrol >= 3 && (sinceEnrol - 3) % 7 === 0) {
        due.push({ kind: 'n3-not-started', course, end, days: sinceEnrol })
        continue
      }
      if (opts.inactivity && progress > 0 && course.lastLessonAt) {
        const idle = daysBetween(parse(course.lastLessonAt), day)
        if (idle >= 7 && idle % 7 === 0) {
          due.push({ kind: 'n3-stopped', course, end, days: idle })
          continue
        }
      }
      if (opts.fallingBehind) {
        const line = sinceEnrol === 7 ? 25 : sinceEnrol === 14 ? 50 : sinceEnrol === 21 ? 75 : null
        if (line !== null && progress < line) due.push({ kind: 'n3b', course, end, days: sinceEnrol })
      }
    }
    if (due.length === 0) continue
    const rank = (c: Candidate) => (c.kind === 'n3b' ? 1 : 0)
    due.sort((a, b) => rank(a) - rank(b) || a.end.getTime() - b.end.getTime())
    const pick = due[0]
    fired.set(pick.course.id, [...(fired.get(pick.course.id) ?? []), new Date(day)])
    out.push(nudgeRow(pick, day, today))
  }

  return out
}
