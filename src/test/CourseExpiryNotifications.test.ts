import { describe, expect, it } from 'vitest'
import {
  allRungsDay,
  courseExpiryNotifications,
  COURSE_EXPIRY_IDS,
} from '@/data/courseExpiryNotifications'
import { MAX_OFFSET } from '@/data/demoDay'
import { formatAge, NOTIFICATIONS_NOW } from '@/data/notificationsFixtures'
import { courseExpiryTier } from '@/data/courseExpiry'
import { FIXTURE_TODAY_BASE, myCoursesFor } from '@/data/myCoursesFixtures'

/**
 * THE POINT OF THESE ROWS IS THAT THEY CANNOT DISAGREE WITH THE CARD, so the
 * tests read the figures back out of the copy and check them against
 * `courseExpiryTier` and the course records — the same shape
 * `CertificateNotifications.test.ts` takes. A test that only asserted "three
 * rows exist" would pass while the body said the wrong date.
 */

const day = (offset: number) => {
  const d = new Date(FIXTURE_TODAY_BASE)
  d.setDate(d.getDate() + offset)
  return d
}

const byId = (offset: number, id: string) =>
  courseExpiryNotifications('xcel', day(offset)).find((n) => n.id === id)

describe('what fires, and when', () => {
  it('raises a row for every rung that is actually graded, and none for normal', () => {
    for (const offset of [0, 6, 11, 13]) {
      const today = day(offset)
      const tiers = new Set(
        myCoursesFor('xcel')
          .filter((c) => c.status !== 'completed' && c.expiresAt)
          .map((c) => courseExpiryTier(c, today)),
      )
      const ids = new Set(courseExpiryNotifications('xcel', today).map((n) => n.id))
      expect(ids.has(COURSE_EXPIRY_IDS.soon)).toBe(tiers.has('soon'))
      expect(ids.has(COURSE_EXPIRY_IDS.urgent)).toBe(tiers.has('urgent'))
      expect(ids.has(COURSE_EXPIRY_IDS.expired)).toBe(tiers.has('expired'))
    }
  })

  it('THE REVIEW ARM SHOWS ALL THREE — and nothing a reviewer can reach does', () => {
    // Two claims, and the second is why the arm exists. MAX_OFFSET is 6, so
    // if any day in 0..6 ever showed all three rungs the arm would be dead
    // weight — and if the arm's own day stopped showing them, the control
    // would be a lie a reviewer follows and sees nothing.
    for (let offset = 0; offset <= MAX_OFFSET; offset += 1) {
      const ids = new Set(courseExpiryNotifications('xcel', day(offset)).map((n) => n.id))
      expect(ids.size).toBeLessThan(3)
      expect(ids.has(COURSE_EXPIRY_IDS.urgent)).toBe(false)
    }
    const ids = courseExpiryNotifications('xcel', allRungsDay()).map((n) => n.id)
    expect(ids).toEqual(
      expect.arrayContaining([
        COURSE_EXPIRY_IDS.soon,
        COURSE_EXPIRY_IDS.urgent,
        COURSE_EXPIRY_IDS.expired,
      ]),
    )
  })

  it('says nothing on a day when every course is normal', () => {
    // Far enough back that nothing has entered its window yet.
    expect(courseExpiryNotifications('xcel', day(-400))).toHaveLength(0)
  })
})

describe('the copy is the model', () => {
  it('names the course closest to the edge, not an arbitrary one', () => {
    const today = day(13)
    const row = byId(13, COURSE_EXPIRY_IDS.soon)
    const soonest = myCoursesFor('xcel')
      .filter((c) => c.status !== 'completed' && courseExpiryTier(c, today) === 'soon')
      .sort((a, b) => (a.expiresAt ?? '').localeCompare(b.expiresAt ?? ''))[0]
    expect(row?.title).toContain(soonest.title)
  })

  it('prints the course’s real expiry date in the body', () => {
    const today = day(13)
    const row = byId(13, COURSE_EXPIRY_IDS.urgent)
    const course = myCoursesFor('xcel')
      .filter((c) => c.status !== 'completed' && courseExpiryTier(c, today) === 'urgent')
      .sort((a, b) => (a.expiresAt ?? '').localeCompare(b.expiresAt ?? ''))[0]
    const [y, m, d] = (course.expiresAt ?? '').split('-')
    expect(row?.body).toContain(`${m}/${d}/${y}`)
  })

  it('counts the others rather than listing them', () => {
    const today = day(13)
    const expiredCount = myCoursesFor('xcel').filter(
      (c) => c.status !== 'completed' && courseExpiryTier(c, today) === 'expired',
    ).length
    const row = byId(13, COURSE_EXPIRY_IDS.expired)
    if (expiredCount > 1) {
      expect(row?.body).toMatch(/and \d+ other courses?/)
    } else {
      expect(row?.body).not.toMatch(/other course/)
    }
  })

  it('the days-left figure counts USABLE days, like the card', () => {
    const row = byId(11, COURSE_EXPIRY_IDS.urgent)
    const match = row?.title.match(/^(\d+) days? left/)
    expect(match).not.toBeNull()
    const printed = Number(match![1])
    // Usable days: the expiry date is the day access dies, so the last day
    // you can study in is the one before it.
    expect(printed).toBeLessThanOrEqual(2)
    expect(printed).toBeGreaterThanOrEqual(0)
  })
})

describe('the decisions, pinned', () => {
  it('urgent is the ERROR tone and expired is INFORMATION', () => {
    // Expired is a fact about something that already happened; the alarm
    // belongs on the rung where she could still have acted. Same ruling the
    // certificate rows follow.
    expect(byId(13, COURSE_EXPIRY_IDS.urgent)?.tone).toBe('error')
    expect(byId(13, COURSE_EXPIRY_IDS.soon)?.tone).toBe('warning')
    expect(byId(13, COURSE_EXPIRY_IDS.expired)?.tone).toBe('info')
  })

  it('every rung carries Purchase Extension — one of the bell’s two live doors', () => {
    for (const n of courseExpiryNotifications('xcel', day(13))) {
      expect(n.actionLabel).toBe('Purchase Extension')
      expect(n.href).toBeTruthy()
      expect(n.category).toBe('licence')
    }
  })

  it('the age stamp agrees with the date in the body, in BOTH arms', () => {
    // formatAge renders anything older than a week as a date counted back
    // from NOTIFICATIONS_NOW. Measuring the age from a shifted evaluation day
    // instead printed "Apr 7" beside a body reading "Access ended
    // 04/20/2026" — one row contradicting itself.
    for (const today of [day(0), allRungsDay()]) {
      const row = courseExpiryNotifications('xcel', today).find(
        (n) => n.id === COURSE_EXPIRY_IDS.expired,
      )
      expect(row).toBeDefined()
      const stamped = formatAge(row!.hoursAgo)
      const printed = row!.body.match(/Access ended (\d{2})\/(\d{2})\/\d{4}/)
      expect(printed).not.toBeNull()
      const [, mm, dd] = printed!
      const asDate = new Date(NOTIFICATIONS_NOW)
      asDate.setHours(asDate.getHours() - row!.hoursAgo)
      expect(asDate.getMonth() + 1).toBe(Number(mm))
      expect(asDate.getDate()).toBe(Number(dd))
      // And it is old enough to be rendered as a date at all.
      expect(stamped).not.toMatch(/ago|Yesterday/)
    }
  })

  it('the expired row is DATED FROM THE EXPIRY, not from now', () => {
    // A row about something that happened three weeks ago must not sit at the
    // top of the feed claiming to be this morning's news.
    const row = byId(0, COURSE_EXPIRY_IDS.expired)
    expect(row!.hoursAgo).toBeGreaterThan(24 * 14)
    expect(row!.read).toBe(true)
  })
})
