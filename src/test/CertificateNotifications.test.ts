import { describe, expect, it } from 'vitest'
import {
  notificationsFor,
  unreadCount,
  formatAge,
  type Notification,
} from '@/data/notificationsFixtures'
import {
  certificateExpiryCue,
  certificateStatus,
  certificateStatusLabel,
  prelicensingTranscriptsFor,
  type TranscriptRecord,
} from '@/data/transcriptFixtures'

/**
 * THE BELL AND THE TABLE MUST AGREE (2026-12-03).
 *
 * `CERTIFICATE_NOTIFICATIONS` writes Ohio's "22 days" and Indiana's
 * "12/20/2025" into prose. Those are derived figures — 180 days and six months
 * from each row's completion, against `FIXTURE_TODAY` — so the copy is a
 * SNAPSHOT of the model, and a snapshot drifts silently. These tests read the
 * number and the date back out of the sentence and assert them against
 * `transcriptFixtures`, so moving a state's rule fails HERE rather than
 * shipping a bell that contradicts the table two clicks away.
 *
 * ⚠ THE POINT IS THE PROSE, not the status. Asserting `certificateStatus(ohio)
 * === 'valid'` would pass with any number in the copy, which is the bug this
 * file exists to catch.
 */

const withCerts = () => notificationsFor('xcel', 'unread', true)
const withoutCerts = () => notificationsFor('xcel', 'unread', false)

function row(id: string): TranscriptRecord {
  const found = prelicensingTranscriptsFor('xcel').find((r) => r.id === id)
  if (!found) throw new Error(`no transcript row ${id} — the fixture moved`)
  return found
}

function note(id: string): Notification {
  const found = withCerts().find((n) => n.id === id)
  if (!found) throw new Error(`no notification ${id}`)
  return found
}

describe('the flag is additive — off is exactly what main ships', () => {
  it('adds three and removes none', () => {
    expect(withCerts()).toHaveLength(withoutCerts().length + 3)
    // Every one of the eight survives, by id and by object.
    for (const original of withoutCerts()) {
      expect(withCerts()).toContain(original)
    }
  })

  it('off leaves the badge at 3, on takes it to 5', () => {
    expect(unreadCount(withoutCerts())).toBe(3)
    expect(unreadCount(withCerts())).toBe(5)
  })

  it('all-read clears the certificate rows too', () => {
    expect(notificationsFor('xcel', 'all-read', true).every((n) => n.read)).toBe(true)
    expect(notificationsFor('xcel', 'empty', true)).toEqual([])
  })
})

describe('the feed stays in age order once they are merged', () => {
  it('renders newest first — the list renders in array order, so this IS the order', () => {
    const ages = withCerts().map((n) => n.hoursAgo)
    expect(ages).toEqual([...ages].sort((a, b) => a - b))
  })

  it('no two share an age, so the sort is stable', () => {
    const ages = withCerts().map((n) => n.hoursAgo)
    expect(new Set(ages).size).toBe(ages.length)
  })
})

describe('the copy matches the table it points at', () => {
  it('Georgia is the Action Required row, and the notification says so', () => {
    const ga = row('t-xcel-pl-ga-lh')
    expect(certificateStatus(ga)).toBe('action-required')
    expect(certificateStatusLabel(ga)).toBe('Action Required')
    // The copy names the step the row owes — the home address, not the affidavit.
    expect(note('certificate-action-required').title).toMatch(/home address/i)
    expect(note('certificate-action-required').title).toMatch(/Georgia/)
  })

  it('OhioExpiryCue — the "22 days" in the copy is the cue the table draws', () => {
    const oh = row('t-xcel-pl-oh-lh')
    const cue = certificateExpiryCue(oh)
    expect(cue).not.toBeNull()
    // "22 days" → 22. Read back out of the sentence rather than hardcoded.
    const spoken = note('certificate-expiring').title.match(/expires in (\d+) days/i)
    expect(spoken).not.toBeNull()
    expect(`${spoken![1]} days`).toBe(cue)
    // And the absolute date in the body is the row's own valid-until.
    expect(note('certificate-expiring').body).toContain('6/2/2026')
    expect(certificateStatusLabel(oh)).toContain('6/2/2026')
  })

  it('IndianaExpired — the date in the copy is the day the table says it lapsed', () => {
    const inr = row('t-xcel-pl-in-lh')
    expect(certificateStatus(inr)).toBe('expired')
    const label = certificateStatusLabel(inr) // "Expired 12/20/2025"
    const date = label.replace(/^Expired\s*/, '')
    expect(date).toMatch(/^\d/)
    expect(note('certificate-expired').body).toContain(date)
  })

  it('None Issued gets no notification — nothing happened to tell her about', () => {
    const tx = row('t-xcel-pl-tx-pc')
    expect(certificateStatus(tx)).toBe('none-issued')
    const prose = withCerts().map((n) => `${n.title} ${n.body}`).join(' ')
    expect(prose).not.toMatch(/Texas/)
    expect(prose).not.toMatch(/None Issued/i)
  })
})

describe('the rules the eight already live by hold for the three', () => {
  it('every href is in-app — a notification never leaves for a storefront', () => {
    // Indiana's answer is Retake the Course, which goes to Magento. That link
    // is the ROW's, not the notification's, and this is the assertion that
    // keeps it that way.
    for (const n of withCerts()) {
      if (!n.href) continue
      expect(n.href.startsWith('/')).toBe(true)
    }
    expect(note('certificate-expired').actionLabel).toBeUndefined()
  })

  it('all three are licence-category, so the locked-on switch covers them', () => {
    // `licence` is `requiredInApp` — a learner cannot mute a certificate she
    // is about to lose. That is the whole reason these are not `study-plan`.
    for (const id of ['certificate-action-required', 'certificate-expiring', 'certificate-expired']) {
      expect(note(id).category).toBe('licence')
    }
  })

  it('the expired row exercises formatAge’s date branch, which the eight never reach', () => {
    const age = formatAge(note('certificate-expired').hoursAgo)
    expect(age).not.toMatch(/ago|Yesterday|Just now/)
    expect(age).toMatch(/^[A-Z][a-z]{2} \d+$/) // "Dec 20"
    expect(Math.max(...withoutCerts().map((n) => n.hoursAgo))).toBeLessThan(24 * 7)
  })
})
