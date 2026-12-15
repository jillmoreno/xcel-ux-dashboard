import { describe, expect, it } from 'vitest'
import { FEATURE_FLAGS } from '@/context/FeatureFlagContext'
import {
  FOLLOW_UP_NOTIFICATIONS,
  NOTIFICATION_CATEGORIES,
  notificationsFor,
} from '@/data/notificationsFixtures'
import { courseExpiryNotifications } from '@/data/courseExpiryNotifications'
import { affidavitNotifications } from '@/data/affidavitNotifications'

/**
 * WHAT THE PROTOTYPE'S FEED IS, AND WHAT IT IS NOT (2026-12-09).
 *
 * Jillienne, naming the events the prototype shows: the certificate's Action
 * Required, the certificate expiring or expired, the affidavit awaiting a
 * signature, and course access soon, urgent or out. "Anything else should be
 * marked as possible follow-up notifications, but not MVP." Certificate ready
 * was kept by name, and the extension landing was added beside it.
 *
 * This file is the only reader of `FOLLOW_UP_NOTIFICATIONS`. A scope decision
 * written only in prose is a decision that drifts back: the rows are two edits
 * away from the feed at all times, and nothing but this would notice.
 */

/** The flag catalog's own default for a key — what main ships, not a seed. */
function defaultOf(key: string) {
  const flag = FEATURE_FLAGS.find((f) => f.key === key)
  expect(flag, `no flag called ${key}`).toBeDefined()
  return flag!
}

describe('the MVP feed holds the four families', () => {
  /* The certificates are AUTHORED and arrive through `notificationsFor`'s
     third argument; the other two are derived in their own files. Reading all
     three here is the point — the feed a reviewer sees is the union, and a
     family that quietly stopped emitting would otherwise fail nowhere. */
  const authored = notificationsFor('xcel', 'unread', true)

  it('keeps the two rows that were named, and only those, as authored', () => {
    /* In age order, which is the order the feed renders. The extension is
       the newest thing that has happened to this learner; Ethics is three
       days old and sits among the certificate statuses rather than above
       them. */
    expect(authored.map((n) => n.id)).toEqual([
      'access-extended',
      'certificate-action-required',
      'certificate-expiring',
      'certificate-ready',
      'certificate-issued',
      'certificate-none-issued',
      'certificate-expired',
    ])
  })

  it('draws the affidavit awaiting a signature', () => {
    // `awaiting-affidavit` is the one rung where the affidavit is owed AFTER
    // the exam, which is the only state that withholds a certificate.
    const rows = affidavitNotifications('awaiting-affidavit', true)
    expect(rows.length).toBeGreaterThan(0)
    expect(rows[0].title).toMatch(/signature/i)
  })

  it('draws course access, at every rung it grades', () => {
    const rows = courseExpiryNotifications('xcel')
    expect(rows.length).toBeGreaterThan(0)
    for (const row of rows) expect(row.category).toBe('licence')
  })

  it('is one category end to end — which is what the four families have in common', () => {
    /* Not a rule imposed on the feed; an observation about the scope. Every
       MVP row is a credential or an access window, so all of them are
       `licence`. The moment a fifth family is added this will fail, and the
       question it should raise is whether the new one really belongs. */
    for (const n of authored) expect(n.category, n.id).toBe('licence')
  })
})

describe('the follow-up rows are out of the feed, and still in the repo', () => {
  const inTheFeed = new Set(notificationsFor('xcel', 'unread', true).map((n) => n.id))

  it('reaches none of them', () => {
    expect(FOLLOW_UP_NOTIFICATIONS.length).toBe(7)
    for (const n of FOLLOW_UP_NOTIFICATIONS) {
      expect(inTheFeed.has(n.id), `${n.id} is back in the feed`).toBe(false)
    }
  })

  it('keeps every one of them whole, not as a title in a comment', () => {
    // The archive convention: restoring one is a move, not a rewrite.
    for (const n of FOLLOW_UP_NOTIFICATIONS) {
      expect(n.title.length, n.id).toBeGreaterThan(0)
      expect(n.body.length, n.id).toBeGreaterThan(0)
      expect(n.category, n.id).toBeTruthy()
    }
  })

  it('leaves the licence renewal out, though it is the MVP category', () => {
    /* The one row that would pass a category check and still be out of scope:
       a state licence renewal is a different clock from this course's
       credential. Worth its own case, because `licence` is the only thing the
       four families have in common and this is where that shorthand breaks. */
    const renewal = FOLLOW_UP_NOTIFICATIONS.find((n) => n.id === 'licence-expiring')
    expect(renewal?.category).toBe('licence')
    expect(inTheFeed.has('licence-expiring')).toBe(false)
  })

  it('keeps their categories and preference switches defined', () => {
    // A category with no rows is the state the follow-up list leaves behind,
    // and it is correct: the switch is what a restored row would need.
    const ids = NOTIFICATION_CATEGORIES.map((c) => c.id)
    for (const n of FOLLOW_UP_NOTIFICATIONS) expect(ids, n.id).toContain(n.category)
  })
})

describe('the two built-but-not-MVP lists are off by default', () => {
  it('orders and refunds: built, flagged, and not raised', () => {
    expect(defaultOf('purchase-notifications').defaultEnabled).toBe(false)
  })

  it('the survey in the bell: only while the course has a survey', () => {
    /* E is Survey style's one choice since 2026-12-15 (Afsana: "for survey
       style, only keep E"), so its default can no longer be what keeps the
       row out. The demo bar's Survey is: `NotificationsContext` passes the
       presentation on only while it is Required, and it defaults to Not
       required. Pinned so moving that default cannot put a sixth family in
       the feed by accident. */
    expect(defaultOf('atlas-survey-required').defaultVariant).toBe('none')
  })
})
