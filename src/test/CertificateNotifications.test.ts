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
import { certificateForCourse, certificatePdfUrl } from '@/data/certificateFixtures'

/** "2026-04-10" → "4/10/2026", the shape the copy writes dates in. */
function spoken(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return `${m}/${d}/${y}`
}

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
  it('adds five and removes none', () => {
    expect(withCerts()).toHaveLength(withoutCerts().length + 5)
    // Every authored row survives, by id and by object.
    for (const original of withoutCerts()) {
      expect(withCerts()).toContain(original)
    }
  })

  it('off leaves the badge at 1, on takes it to 3 — the three records are read', () => {
    /* 2026-12-09: the authored list was trimmed to the MVP feed, so the row
       the badge counts without this flag is the extension landing and nothing
       else. The arithmetic the flag is responsible for is unchanged — it adds
       Georgia and Ohio unread, and the other three already read. */
    expect(unreadCount(withoutCerts())).toBe(1)
    expect(unreadCount(withCerts())).toBe(3)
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

  /* ⚠ THIS TEST USED TO ASSERT THE OPPOSITE — that no row mentioned Texas,
     because "nothing happened". Reversed 2026-12-04 with the decision it
     pinned: the completion is the event, and where no certificate is coming
     the transcript row is the only proof she has. The reasoning is beside the
     list in `notificationsFixtures`. */
  it('None Issued DOES get a notification, and it points at the record', () => {
    const tx = row('t-xcel-pl-tx-pc')
    expect(certificateStatus(tx)).toBe('none-issued')
    const n = note('certificate-none-issued')
    expect(n.title).toMatch(/Texas/)
    expect(n.body).toContain(spoken(tx.completedDate))
    expect(n.body).toContain(`${tx.hours} hours`)
    // The destination is the transcript, because that row IS the certificate.
    expect(n.href).toBe('/dashboard-rebrand?section=transcripts')
  })

  /* THE GUARD ON WHICH TEXAS ROW IS NAMED. `t-xcel-personal-lines` is also
     `none-issued`, but `cert-xcel-personal-lines` is `status: 'completed'` —
     the two files disagree about that course, so a "no certificate" row for it
     would be contradicted by the certificates page one click away. This row
     names the P&C course instead, which has no certificate record at all. If
     one is ever added, this fails rather than the bell quietly starting to
     lie. */
  it('the Texas row it names is the one with no certificate record', () => {
    const tx = row('t-xcel-pl-tx-pc')
    expect(tx.courseId).toBeDefined()
    expect(certificateForCourse('xcel', tx.courseId!)).toBeNull()
    expect(note('certificate-none-issued').title).toMatch(/Property & Casualty/)
  })

  it('Issued — the dates in the copy are the certificate record’s own', () => {
    const cert = certificateForCourse('xcel', 'mc-xcel-lh-prelicense')
    if (!cert) throw new Error('no certificate for mc-xcel-lh-prelicense — the fixture moved')
    // Issued means issued: if this is ever re-cut to action-required the row
    // has no document to open and `ISSUED_CERTIFICATE_HREF` falls back.
    expect(cert.status).toBe('completed')
    const n = note('certificate-issued')
    expect(n.body).toContain(spoken(cert.completedDate))
    const reporting = cert.reporting
    if (!reporting || reporting.status !== 'reported') {
      throw new Error('the certificate no longer carries a dated state report')
    }
    expect(n.body).toContain(spoken(reporting.date))
  })

  it('Issued goes through the product’s one certificate-document helper', () => {
    // Not a path written here: when the credentialing endpoint lands,
    // `certificatePdfUrl` changes once and this row follows.
    const url = certificatePdfUrl(certificateForCourse('xcel', 'mc-xcel-lh-prelicense'))
    expect(url).not.toBeNull()
    expect(note('certificate-issued').href).toBe(url)
  })
})

describe('the rules the eight already live by hold for the five', () => {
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
    for (const id of [
      'certificate-action-required',
      'certificate-expiring',
      'certificate-expired',
      'certificate-issued',
      'certificate-none-issued',
    ]) {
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
