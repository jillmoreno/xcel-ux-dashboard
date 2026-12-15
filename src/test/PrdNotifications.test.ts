import { describe, expect, it } from 'vitest'
import { N15_STEPS, isScheduledReminder, scheduledReminders } from '@/data/scheduledReminders'
import {
  N4_JOURNEY_ID,
  actionNeededNotifications,
  completionReversedNotification,
  complianceMessageNotification,
  courseCompleteNotifications,
} from '@/data/prdEventNotifications'
import { FEATURE_FLAGS } from '@/context/FeatureFlagContext'

/**
 * THE NOTIFICATIONS PRD, BUILT (2026-12-15). Jillienne: "build the unbuilt
 * ones, and have the n-15 timing match the prd". Atlas · Notifications PRD v16.
 *
 * The demo day is 2026-05-11. The courses these read are `myCoursesFor('xcel')`.
 */
const MAY = (d: number) => new Date(2026, 4, d)
const all = { n15: true, inactivity: true, fallingBehind: true }

describe('N-15 on the PRD’s timing', () => {
  it('has the PRD’s five steps: 14 and 3 before, on the day, 7 and 21 after', () => {
    expect(N15_STEPS.map((s) => s.offset)).toEqual([-14, -3, 0, 7, 21])
  })

  it('sends “14 days left” fourteen days before the last day — Annuity Suitability, last day 5/24', () => {
    const rows = scheduledReminders('xcel', { ...all, today: MAY(11) })
    const row = rows.find((r) => r.id === 'n15-mc-xcel-annuity-suitability-14-before')
    expect(row?.title).toBe('14 days left in Annuity Suitability Update')
    expect(row?.actionLabel).toBe('Extend my access')
    // Sent on 5/10, the morning before the demo day.
    expect(row?.hoursAgo).toBe(27)
  })

  it('walks a lapsed course through all five, and 21 after is the last', () => {
    const rows = scheduledReminders('xcel', { ...all, today: MAY(11) }).filter((r) =>
      r.id.startsWith('n15-mc-xcel-pc-prelicense-lapsed'),
    )
    expect(rows.map((r) => r.id.replace('n15-mc-xcel-pc-prelicense-lapsed-', ''))).toEqual([
      '14-before',
      '3-before',
      'on-the-day',
      '7-after',
      '21-after',
    ])
    expect(rows[2].title).toBe('Your access to Property & Casualty Pre-License Course ends today')
    expect(rows[4].title).toBe('Pick up where you left off in Property & Casualty Pre-License Course')
    expect(rows[4].body).toMatch(/last reminder/)
    // Nothing after 21 days.
    const later = scheduledReminders('xcel', { ...all, today: new Date(2026, 7, 1) })
    expect(later.filter((r) => r.id.startsWith('n15-mc-xcel-pc-prelicense-lapsed'))).toHaveLength(5)
  })

  it('never mentions the certificate', () => {
    for (const r of scheduledReminders('xcel', { ...all, today: MAY(11) }).filter((r) => r.id.startsWith('n15-')))
      expect(`${r.title} ${r.body}`).not.toMatch(/certificate/i)
  })

  it('off, sends no N-15 row', () => {
    const rows = scheduledReminders('xcel', { ...all, n15: false, today: MAY(11) })
    expect(rows.some((r) => r.id.startsWith('n15-'))).toBe(false)
  })
})

describe('N-3 and N-3B from the same daily check', () => {
  const rows = scheduledReminders('xcel', { ...all, today: MAY(11) })
  const nudges = rows.filter((r) => r.id.startsWith('n3'))

  it('sends the not-started N-3 on Day 3, in the PRD’s words', () => {
    const r = nudges.find((n) => n.id === 'n3-mc-xcel-prep-review-2026-05-07')
    expect(r?.title).toBe('Your Prep Review course is ready when you are')
    expect(r?.actionLabel).toBe('Start my course')
  })

  it('sends the stopped-studying N-3 seven days after the last lesson', () => {
    const r = nudges.find((n) => n.id === 'n3-mc-xcel-pc-prelicense-lapsed-2026-03-08')
    expect(r?.title).toBe('Your next Property & Casualty Pre-License Course lesson is waiting')
    expect(r?.actionLabel).toBe('Continue where I left off')
  })

  it('sends at most one N-3 or N-3B a day, and none on a day N-15 takes', () => {
    const days = nudges.map((n) => n.id.slice(-10))
    expect(new Set(days).size).toBe(days.length)
    // 5/10 is an N-15 day (two courses), so nothing else went out.
    expect(days).not.toContain('2026-05-10')
  })

  it('caps a course at three between N-3 and N-3B', () => {
    const perCourse = new Map<string, number>()
    for (const n of nudges) {
      const id = n.id.replace(/^n3b?-/, '').slice(0, -11)
      perCourse.set(id, (perCourse.get(id) ?? 0) + 1)
    }
    for (const count of perCourse.values()) expect(count).toBeLessThanOrEqual(3)
  })

  it('reads only pre-licensing courses', () => {
    expect(nudges.some((n) => n.id.includes('flood') || n.id.includes('health-marketplace'))).toBe(false)
  })

  it('lets every scheduled row travel from the bell', () => {
    for (const r of rows) expect(isScheduledReminder(r.id)).toBe(true)
  })
})

describe('the event notifications', () => {
  it('N-4 says “You’ve completed” and opens the certificate where it is ready', () => {
    const [annuity] = courseCompleteNotifications('xcel', undefined, false)
    expect(annuity.title).toBe('You’ve completed Annuity Initial Training')
    expect(annuity.actionLabel).toBe('View my certificate')
    expect(courseCompleteNotifications('xcel', 'complete', true).some((n) => n.id === N4_JOURNEY_ID)).toBe(true)
  })

  it('N-5 draws one case by default and all three on the review arm', () => {
    expect(actionNeededNotifications('form')).toHaveLength(1)
    expect(actionNeededNotifications('all')).toHaveLength(3)
  })

  it('N-9 and N-20 are one row each, and N-20 is a message from the compliance team', () => {
    expect(completionReversedNotification()).toHaveLength(1)
    const [msg] = complianceMessageNotification()
    expect(msg.category).toBe('messages')
    expect(msg.from).toBe('XCEL compliance team')
  })
})

describe('the flags', () => {
  it('each notification has its own flag, on for this branch', () => {
    for (const key of [
      'access-reminders-prd',
      'inactivity-notifications',
      'falling-behind-notifications',
      'course-complete-notifications',
      'action-needed-notifications',
      'completion-reversed-notification',
      'compliance-message-notification',
    ])
      expect(FEATURE_FLAGS.find((f) => f.key === key)?.defaultEnabled, key).toBe(true)
  })
})
