import { describe, expect, it } from 'vitest'
import {
  affidavitNotifications,
  AFFIDAVIT_NOTIFICATION_ID,
} from '@/data/affidavitNotifications'
import {
  ATLAS_AFFIDAVIT_LADDER,
  affidavitWithholdsCertificate,
} from '@/components/compass/atlasAffidavitLadder'

/**
 * The row exists to explain a number the Home shows and does not justify, so
 * the tests read that number back out of the copy and check it against the
 * ladder — the same shape the course-expiry and certificate suites take.
 */

describe('which stages speak', () => {
  it('raises a row at EXACTLY the stages that withhold a certificate', () => {
    for (const rung of ATLAS_AFFIDAVIT_LADDER) {
      const rows = affidavitNotifications(rung.key, true)
      expect(rows.length === 1).toBe(affidavitWithholdsCertificate(rung.key))
    }
  })

  it('says nothing at the exam door — that attestation is the flow, not news', () => {
    // She is standing in front of it. A notification is a record of something
    // that happened while she was not looking.
    expect(affidavitNotifications('exam-door', true)).toHaveLength(0)
  })

  it('says nothing at Complete — the Home already shouts', () => {
    expect(affidavitNotifications('complete', true)).toHaveLength(0)
  })

  it('says nothing when the journey is off, whatever stage is stored', () => {
    // A stale variant outlives the flag that gave it meaning.
    for (const rung of ATLAS_AFFIDAVIT_LADDER) {
      expect(affidavitNotifications(rung.key, false)).toHaveLength(0)
    }
  })

  it('says nothing for a stage key that is not on the ladder', () => {
    expect(affidavitNotifications('not-a-stage', true)).toHaveLength(0)
    expect(affidavitNotifications(undefined, true)).toHaveLength(0)
  })
})

describe('the copy is the ladder', () => {
  const row = () => affidavitNotifications('awaiting-affidavit', true)[0]

  it('prints the stage’s own percent, not a hard-coded 99', () => {
    const rung = ATLAS_AFFIDAVIT_LADDER.find((r) => r.key === 'awaiting-affidavit')!
    expect(row().body).toContain(`${rung.percent}%`)
    // And the ladder still says 99 — if that ever becomes 100 the row's whole
    // argument is gone, so this is the alarm rather than an incidental check.
    expect(rung.percent).toBe(99)
    expect(rung.complete).toBe(false)
    expect(rung.certificateAvailable).toBe(false)
  })

  it('names Colorado as the party ASKING, never as the course’s state', () => {
    // The course is Florida's and only the affidavits are Colorado's — a seam
    // the Home shows rather than hides. "Your Colorado course" would invent a
    // fact the fixtures do not carry.
    const body = row().body
    expect(body).toMatch(/Colorado asks for/)
    expect(body).not.toMatch(/your Colorado|Colorado course/i)
  })

  it('does not claim anything was lost or went wrong', () => {
    expect(row().tone).toBe('warning')
    expect(row().body).toMatch(/passed the exam and your grade is saved/)
  })
})

describe('the decisions, pinned', () => {
  const row = () => affidavitNotifications('awaiting-affidavit', true)[0]

  it('is DRAWN, NOT WIRED — the affidavit is a modal, so there is no href', () => {
    // A link would land her on the Home with nothing open, which is the exact
    // test the bell's other rows failed on 2026-12-03.
    expect(row().href).toBeUndefined()
    expect(row().actionLabel).toBe('Sign the affidavit')
  })

  it('is hours old, not days — the exam was submitted in this session', () => {
    expect(row().hoursAgo).toBeLessThan(24)
    expect(row().read).toBe(false)
    expect(row().id).toBe(AFFIDAVIT_NOTIFICATION_ID)
    expect(row().category).toBe('licence')
  })
})
