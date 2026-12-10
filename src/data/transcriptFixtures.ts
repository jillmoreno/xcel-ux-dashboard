// TODO(data): replace with the real Transcripts API. These records are a
// FIXTURE, and the completion dates below are INVENTED — see the warning under
// "Where the figures come from".

import type { Brand } from '@/context/AccountContext'
import { FIXTURE_TODAY } from './myCoursesFixtures'
import { HOME_ADDRESS_STATES, certificateValidUntil, isoDateOf, stateCertificateRule } from './stateCertificateRules'

/**
 * THE TRANSCRIPT — a learner's course history, 2026-11-02.
 *
 * Implements the design at Figma `I3NdgJJrSQ5A5oBRC3fStO`, node `2009:28153`
 * (the frame is named "Licenses_All" in that file; it is the Transcripts page,
 * and it carries this page's disclaimer copy verbatim). Cross-checked against
 * the live McKissock page at `/account/transcripts`.
 *
 * ⚠ IT IS NOT THE CERTIFICATES PAGE, and the difference is the whole reason it
 * exists. Certificates lists what the learner has been ISSUED — one card per
 * earned document, with a reporting status, because its job is proof. A
 * transcript is the HISTORY: every course taken, including the ones that
 * produced no certificate at all. Hence the zero-hour rows in the design's own
 * data ("How to Add Courses to CE Membership"), which have no certificate
 * behind them and never will.
 *
 * ⚠ AND IT IS NOT THE COURSE LIBRARY EITHER. `myCoursesFixtures` is what the
 * learner can still DO — weighted toward in-progress and not-started, because
 * it feeds the My Courses status tabs. Across every brand it holds exactly one
 * completed record with a completion date, so a transcript derived from it
 * would be one row long. A history needs completions, and completions are what
 * that file is short of, so this is its own list rather than a view over it.
 *
 * WHAT A ROW IS: one completed enrolment. A course taken twice is two rows —
 * a retake is a separate completion with its own date, and a board that asks
 * for a transcript is asking what was completed and when, not what is on the
 * shelf.
 *
 * ── Where the figures come from ───────────────────────────────────────────
 *
 * ⚠ EVERY COMPLETION DATE AND EVERY ENROLMENT DATE BELOW IS INVENTED, and so
 * is the 2024–2025 history entirely. The titles, hour counts and state are
 * real — they are the XCEL course library's own (`_XCEL_COURSES`), so the
 * transcript reads as the same learner's past — and the two professions are
 * `certificateFixtures`' own strings, so the two surfaces cannot disagree
 * about what a course counts toward.
 *
 * The invented values are listed for confirmation in the dev handoff rather
 * than buried here; this project has been bitten by invented figures that
 * nobody wrote down (the Texas hour counts). Nothing here should reach a
 * customer before Product has confirmed it.
 *
 * ⚠ THE STATE IS A FULL NAME, not the two-letter code `MyCourseRecord.state`
 * carries. That follows the design (which reads "North Carolina", "Tennessee",
 * "Georgia") and `certificateFixtures`, whose `state` is already a full name.
 * The live page shows codes; the design is what was asked for.
 */
export type TranscriptRecord = {
  /** Stable row id. `t-` prefixed so it cannot be confused with a course or
   *  certificate id — a transcript row is a completion, not either of those. */
  id: string
  /** The course this completion was for, when there is one in the library.
   *  Absent for a non-credit item that was never a catalogue course. */
  courseId?: string
  title: string
  /** "License Type/Profession" in the design — what the hours counted toward. */
  profession: string
  /** Full state name, e.g. "Florida". See the warning above. */
  state: string
  /** Credit hours. ZERO IS A REAL VALUE: a non-credit item earns none and
   *  still belongs on the history. Do not filter these out. */
  hours: number
  /** ISO yyyy-mm-dd. */
  enrolledDate: string
  /** ISO yyyy-mm-dd. Every row has one — an incomplete course has no
   *  completion and so has no row. */
  completedDate: string
  /* ── The PRD's fields (2026-11-25), on the pre-licensing rows only ──────
     `TranscriptsPanelV2` reads these; the 2026-11-19 page and the print route
     never see them. All optional, so the CE history above is untouched. */
  /** PRD §3a field 3 — the licence line the hours count toward ("Life",
   *  "Health", "Property & Casualty"). ⚠ A COURSE COVERING TWO LINES IS ONE
   *  ROW (2026-12-03, Chi's changes table — "ONE row: one program, one
   *  combined certificate"); it was two, one per line, until then. Ohio's
   *  Life and Health rows were the pair, and are now `t-xcel-pl-oh-lh`. */
  licenseLine?: string
  /** PRD §3a — the state-approved hours for the line, when they differ from
   *  the course's own `hours`. */
  approvedHours?: number
  /** Final score, whole percent. ⚠ INVENTED on every demo row, listed on the
   *  handoff for Product; the 2026-11-19 page hashes one from the id instead. */
  score?: number
  /** PRD §3b — whether the learner's home address is on file. Only read in
   *  the five states that ask for one (`HOME_ADDRESS_STATES`); `false` there
   *  is "Address required". Absent counts as on file. A learner-level fact
   *  carried per row for the demo's sake — see the handoff. */
  homeAddressOnFile?: boolean
  /** `false`: an affidavit the state asks for has not been signed yet — the
   *  second of the two missing steps the 2026-12-03 changes table names for
   *  Action Required ("signing a missing affidavit or adding her home
   *  address"). Absent counts as signed. See `missingCertificateStep`. */
  affidavitSigned?: boolean
  /** `false`: no certificate was issued for this completion — "None Issued"
   *  (2026-12-01). ⚠ WHAT LEADS HERE IS NOT DEFINED; a demo switch for the
   *  cell treatment, an open question on the handoff. Absent counts as issued. */
  certificateIssued?: boolean
}

const PRELICENSE = 'Insurance Pre-Licensing'
const CE = 'Insurance Continuing Education'

/**
 * XCEL — a Florida producer's history: the 3-Part Training Program they
 * licensed with, then the CE topics they have renewed with since, plus the two
 * non-credit how-tos the platform itself logs.
 */
const _XCEL_TRANSCRIPT: readonly TranscriptRecord[] = [
  // ── 2026, the current compliance year ──────────────────────────────────
  {
    id: 't-xcel-ethics',
    courseId: 'mc-xcel-ethics',
    title: 'Insurance Ethics',
    profession: CE,
    state: 'Florida',
    hours: 5,
    enrolledDate: '2026-03-11',
    completedDate: '2026-04-10',
  },
  {
    id: 't-xcel-annuity-training',
    courseId: 'mc-xcel-annuity-training',
    title: 'Annuity Initial Training',
    profession: CE,
    state: 'Florida',
    hours: 4,
    enrolledDate: '2026-02-20',
    completedDate: '2026-03-05',
  },
  {
    id: 't-xcel-ltc-training',
    courseId: 'mc-xcel-ltc-training',
    title: 'Long-Term Care Initial Training',
    profession: CE,
    state: 'Florida',
    hours: 8,
    enrolledDate: '2026-01-19',
    completedDate: '2026-02-11',
  },
  {
    id: 't-xcel-flood-nfip',
    courseId: 'mc-xcel-flood-nfip',
    title: 'Flood Insurance (NFIP) Training',
    profession: CE,
    state: 'Florida',
    hours: 3,
    enrolledDate: '2026-01-19',
    completedDate: '2026-02-06',
  },
  {
    id: 't-xcel-personal-lines',
    title: 'Personal Lines Pre-Licensing — Completion',
    profession: PRELICENSE,
    state: 'Texas',
    hours: 20,
    enrolledDate: '2025-12-02',
    completedDate: '2026-01-24',
  },
  /* A NON-CREDIT ROW, and the design has one of its own. Zero hours, no
     certificate, no course in the catalogue — it is a platform how-to the
     history still records. It is here because a transcript that silently drops
     them is not the history it claims to be. */
  {
    id: 't-xcel-howto-ce',
    title: 'How to Add Courses to CE Membership',
    profession: CE,
    state: 'Florida',
    hours: 0,
    enrolledDate: '2026-01-04',
    completedDate: '2026-01-04',
  },

  // ── 2025 ────────────────────────────────────────────────────────────────
  {
    id: 't-xcel-annuity-suitability',
    courseId: 'mc-xcel-annuity-suitability',
    title: 'Annuity Suitability Update',
    profession: CE,
    state: 'Florida',
    hours: 4,
    enrolledDate: '2025-09-14',
    completedDate: '2025-10-02',
  },
  {
    id: 't-xcel-health-marketplace',
    courseId: 'mc-xcel-health-marketplace',
    title: 'Health Insurance Marketplace and ACA Update',
    profession: CE,
    state: 'Florida',
    hours: 3,
    enrolledDate: '2025-09-14',
    completedDate: '2025-09-30',
  },
  {
    id: 't-xcel-adjuster-law',
    courseId: 'mc-xcel-adjuster-law-archived',
    title: 'Florida Adjuster Law and Ethics Update',
    profession: CE,
    state: 'Florida',
    hours: 5,
    enrolledDate: '2025-04-08',
    completedDate: '2025-05-19',
  },
  {
    id: 't-xcel-ethics-assessment',
    courseId: 'mc-xcel-ethics-assessment',
    title: 'Insurance Ethics Assessment',
    profession: CE,
    state: 'Florida',
    hours: 1,
    enrolledDate: '2025-04-08',
    completedDate: '2025-04-22',
  },
  {
    id: 't-xcel-howto-qe',
    title: 'How to Add Courses to QE Subscription',
    profession: PRELICENSE,
    state: 'Florida',
    hours: 0,
    enrolledDate: '2025-02-17',
    completedDate: '2025-02-17',
  },

  // ── 2024, the licensing year ───────────────────────────────────────────
  {
    id: 't-xcel-lh-prelicense',
    courseId: 'mc-xcel-lh-prelicense',
    title: 'Life & Health Pre-License Course',
    profession: PRELICENSE,
    state: 'Florida',
    hours: 24,
    enrolledDate: '2024-08-19',
    completedDate: '2024-10-04',
  },
  {
    id: 't-xcel-prep-review',
    courseId: 'mc-xcel-prep-review',
    title: 'Prep Review Course',
    profession: PRELICENSE,
    state: 'Florida',
    hours: 8,
    enrolledDate: '2024-08-19',
    completedDate: '2024-10-11',
  },
  {
    id: 't-xcel-livestream-review',
    courseId: 'mc-xcel-livestream-review',
    title: 'Livestream Exam Review — Life & Health',
    profession: PRELICENSE,
    state: 'Florida',
    hours: 6,
    enrolledDate: '2024-08-19',
    completedDate: '2024-10-18',
  },
  {
    id: 't-xcel-exam-cram',
    courseId: 'mc-xcel-exam-cram',
    title: 'Exam Cram — Life & Health',
    profession: PRELICENSE,
    state: 'Florida',
    hours: 2,
    enrolledDate: '2024-08-19',
    completedDate: '2024-10-21',
  },
]

/**
 * THE PRE-LICENSING HISTORY — the PRD's page (2026-11-25), a sibling list.
 *
 * ⚠ THE PRD IS PRE-LICENSING ONLY. Continuing education, prep review and
 * livestream exam review are out of its scope, which is most of the list
 * above — so `TranscriptsPanelV2` reads this list and the 2026-11-19 page and
 * the print route keep reading `_XCEL_TRANSCRIPT`, untouched.
 *
 * Eight rows, every certificate status at least once: Ready with an expiry
 * (Florida, four years), Ready with none (New York), Expired (Ohio Health, 180
 * days gone), Not required (Texas, unregulated), Address required (Georgia, no
 * home address on file) and None Issued
 * (Indiana, the other demo switch). The Ohio
 * pair is PRD §3a field 3 — one course, two licence lines, two rows, two
 * completion dates.
 *
 * ⚠ EVERY DATE, HOUR COUNT AND SCORE BELOW IS INVENTED. They are listed, row
 * by row, on the dev handoff for Product to confirm; nothing here should
 * reach a customer before that. The titles follow the library's own
 * ("Life & Health Pre-License Course"), and EVERY ROW LINKS TO A COURSE
 * (2026-12-01, Jillienne: "make every program a link") — the library's two
 * pre-licensing courses, Life & Health and Property & Casualty, standing in
 * for each state's own; so the Ohio and Georgia rows open a Florida course.
 * A build links each row to its own.
 */
const PL_FL_LH = 'Life & Health'
const _XCEL_TRANSCRIPT_PRELICENSING: readonly TranscriptRecord[] = [
  {
    id: 't-xcel-pl-ga-lh',
    courseId: 'mc-xcel-lh-prelicense',
    title: 'Life & Health Pre-License Course',
    profession: PRELICENSE,
    licenseLine: PL_FL_LH,
    state: 'Georgia',
    hours: 40,
    enrolledDate: '2026-01-12',
    completedDate: '2026-03-02',
    score: 86,
    homeAddressOnFile: false, // → Action Required (Georgia is one of the five home-address states)
  },
  {
    id: 't-xcel-pl-fl-pc',
    courseId: 'mc-xcel-pc-prelicense-lapsed',
    title: 'Property & Casualty Pre-License Course',
    profession: PRELICENSE,
    licenseLine: 'Property & Casualty',
    state: 'Florida',
    hours: 40,
    enrolledDate: '2025-11-03',
    completedDate: '2026-02-10',
    score: 81,
    homeAddressOnFile: true, // → Valid until 2/10/2030 (Florida: 4 years). Voided until 2026-12-02; see the Archive.
  },
  {
    id: 't-xcel-pl-tx-pc',
    courseId: 'mc-xcel-pc-prelicense-lapsed',
    title: 'Property & Casualty Pre-License Course',
    profession: PRELICENSE,
    licenseLine: 'Property & Casualty',
    state: 'Texas',
    hours: 20,
    enrolledDate: '2025-12-02',
    completedDate: '2026-01-24',
    score: 90, // → None Issued (Texas is unregulated; `not-required` until 2026-12-03)
  },
  {
    /* OHIO IS ONE ROW (2026-12-03, Chi's changes table: "ONE row: one program, one combined certificate … Don't split
       into Life and Health rows"). `t-xcel-pl-oh-life` (Life) and `t-xcel-pl-oh-health` (Health) were two rows off one
       course until then; the Health row carried the page's Expired state, which INDIANA now carries instead — see its
       row below. The surviving facts are the Life row's, so the countdown case is untouched; the hours are the two
       lines' 20 + 20, which is what one combined certificate is worth. */
    id: 't-xcel-pl-oh-lh',
    courseId: 'mc-xcel-lh-prelicense',
    title: 'Life & Health Pre-License Course',
    profession: PRELICENSE,
    licenseLine: PL_FL_LH,
    state: 'Ohio',
    hours: 40,
    enrolledDate: '2025-09-02', // the earlier of the two enrolments; the pair ran 9/2/2025 – 12/4/2025
    // Moved from 1/15/2026 on 2026-12-01 so the 180 days end inside the countdown's window on the fixture day: valid till
    // 6/2/2026, "22 days left" on 5/11/2026 (the audit's eighth finding — short windows need a countdown).
    completedDate: '2025-12-04',
    score: 88, // → Valid, valid till 6/2/2026 (180 days), 22 days left
  },
  {
    id: 't-xcel-pl-ny-lah',
    courseId: 'mc-xcel-lh-prelicense',
    title: 'Life, Accident & Health Pre-License Course',
    profession: PRELICENSE,
    licenseLine: 'Life, Accident & Health',
    state: 'New York',
    hours: 40,
    enrolledDate: '2025-09-29',
    completedDate: '2025-11-12',
    score: 95, // → Valid, no expiry
  },
  {
    id: 't-xcel-pl-in-lh',
    courseId: 'mc-xcel-lh-prelicense',
    title: 'Life & Health Pre-License Course',
    profession: PRELICENSE,
    licenseLine: PL_FL_LH,
    state: 'Indiana',
    hours: 40,
    enrolledDate: '2025-05-05',
    completedDate: '2025-06-20',
    /* INDIANA IS THE EXPIRED ROW (2026-12-03, the changes table's demo data: "Indiana: Expired"). It carried
       `certificateIssued: false` for None Issued from 2026-12-01; with the Ohio Health row merged away, Expired had no
       row left, and TEXAS now carries None Issued as an unregulated state. Indiana is six months from completion, so
       6/20/2025 ran out on 12/20/2025 — expired on the fixture day without a switch. */
    score: 79,
  },
  {
    id: 't-xcel-pl-fl-lh',
    courseId: 'mc-xcel-lh-prelicense',
    title: 'Life & Health Pre-License Course',
    profession: PRELICENSE,
    licenseLine: PL_FL_LH,
    state: 'Florida',
    hours: 40,
    enrolledDate: '2024-08-19',
    completedDate: '2024-10-04',
    score: 92,
    homeAddressOnFile: true, // → Valid, valid till 10/4/2028 (four years)
  },
]

const _PRELICENSING_BY_BRAND: Record<Brand, readonly TranscriptRecord[]> = {
  xcel: _XCEL_TRANSCRIPT_PRELICENSING,
}

/** The PRD page's rows, newest completion first — see `transcriptsFor` for why the order is set here. */
export function prelicensingTranscriptsFor(brand: Brand): TranscriptRecord[] {
  return [...(_PRELICENSING_BY_BRAND[brand] ?? [])].sort((a, b) => b.completedDate.localeCompare(a.completedDate))
}

/**
 * THE FOUR CERTIFICATE STATUSES (2026-12-03, Chi's changes table) — derived, never stored.
 *
 *   valid            a regulated state, on or before the valid-until day (or no expiry)
 *   expired          the day after valid-until
 *   action-required  a step stands between her and the certificate — `missingCertificateStep`
 *   none-issued      no certificate: an unregulated state, or none issued for this completion
 *
 * ⚠ TWO OF THE FIVE WENT ON 2026-12-03, and one was renamed.
 *   · `not-required` — the unregulated state, which read "Valid · No Expiration"
 *     and offered a certificate of completion — folded into `none-issued`:
 *     "Remove Voided and 'Valid, state has no rule' everywhere". Texas is the
 *     demo row that moves. Archive row `transcripts-not-required-status`.
 *   · `address-required` widened into `action-required`: ANY step she still owes,
 *     not the home address alone.
 *   · `ready` is `valid` again — the changes table's own word, reversing the
 *     2026-12-02 rename. See `certificateStatusLabel`.
 *
 * `today` defaults to `FIXTURE_TODAY` — never `new Date()`, or the Demo bar's
 * day control would move the course cards and leave this page behind. The PRD's
 * "Pacific Time" is the day boundary; a calendar-date comparison cannot land
 * on the wrong side of it.
 */
export type CertificateStatus = 'valid' | 'expired' | 'action-required' | 'none-issued'

/**
 * WHAT STANDS BETWEEN HER AND THE CERTIFICATE (2026-12-03) — the step the sheet's
 * "Complete Missing Step" opens, or `null` where nothing is owed. The changes table
 * names two, and the order here is the order she would meet them: the affidavit is
 * signed inside the course, the address is a profile fact collected after it.
 *
 * ⚠ THE AFFIDAVIT ARM HAS NO DEMO ROW. `affidavitSigned` is false nowhere in the
 * fixtures — Georgia carries the address arm and is the only Action Required row
 * the changes table asks for. The arm is built so the status is honest about what
 * it covers, not so a reviewer can click it; a row setting `affidavitSigned: false`
 * is all it would take. Listed on the handoff.
 */
export function missingCertificateStep(row: TranscriptRecord): 'affidavit' | 'home-address' | null {
  if (row.affidavitSigned === false) return 'affidavit'
  if (HOME_ADDRESS_STATES.has(row.state) && row.homeAddressOnFile === false) return 'home-address'
  return null
}

export function certificateStatus(row: TranscriptRecord, today: Date = FIXTURE_TODAY): CertificateStatus {
  if (row.certificateIssued === false) return 'none-issued'
  /* AN UNREGULATED STATE IS NONE ISSUED (2026-12-03) — it read `not-required` and
     showed a certificate of completion until the changes table removed that status. */
  if (!stateCertificateRule(row.state)) return 'none-issued'
  if (missingCertificateStep(row)) return 'action-required'
  const until = certificateValidUntil(row.state, row.completedDate)
  if (until && isoDateOf(today) > until) return 'expired'
  return 'valid'
}

/** The row's valid-until day, ISO — `null` for no expiry or an unregulated state. */
/**
 * THE COUNTDOWN'S WINDOW (2026-12-01, the audit's eighth finding — "Short windows need a countdown. Ohio is 180 days and
 * Indiana six months … keep the absolute date and add a relative cue when the window is near"): the cue shows when the
 * certificate is valid for this many days or fewer. ⚠ AN INVENTED FIGURE, on the handoff with the rest.
 */
export const EXPIRY_CUE_DAYS = 30

/** Whole days from `today` to the valid-until day, for a Valid certificate with one; `null` otherwise. */
export function certificateDaysLeft(row: TranscriptRecord, today: Date = FIXTURE_TODAY): number | null {
  if (certificateStatus(row, today) !== 'valid') return null
  const until = certificateValidUntilFor(row)
  if (!until) return null
  const [y, m, d] = until.split('-').map(Number)
  const end = Date.UTC(y, m - 1, d)
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  return Math.round((end - start) / 86_400_000)
}

/**
 * THE RELATIVE CUE beside the absolute date — "22 days", "1 day", "Expires today" — only inside the window; `null`
 * otherwise, so a certificate with months to run says only its date. The count alone, no "left" (2026-12-01, Jillienne:
 * "just have 22 days, remove the 'left'").
 */
export function certificateExpiryCue(row: TranscriptRecord, today: Date = FIXTURE_TODAY): string | null {
  const days = certificateDaysLeft(row, today)
  if (days == null || days > EXPIRY_CUE_DAYS) return null
  if (days <= 0) return 'Expires today'
  return `${days} day${days === 1 ? '' : 's'}`
}

/**
 * THE STATUS AS THE CELL READS IT (2026-12-01) — the words the Certificates & Transcript row shows, for a surface that
 * prints them without the row's link and glyphs: the pre-licensing transcript print. The row's own `statusLabel` in
 * `TranscriptsPanelV2.tsx` says the same words; keep the two together.
 */
export function certificateStatusLabel(row: TranscriptRecord, today: Date = FIXTURE_TODAY): string {
  const status = certificateStatus(row, today)
  const until = certificateValidUntilFor(row)
  switch (status) {
    case 'valid': {
      /* "Valid" is the changes table's word (2026-12-03), reversing the 2026-12-02 rename to "Ready"; the day it runs
         to follows as "Until 6/2/2026", matching `StatusCell`'s small text rather than repeating the word. */
      if (!until) return 'Valid · No Expiration'
      const cue = certificateExpiryCue(row, today)
      return `Valid · Until ${formatTranscriptDate(until)}${cue ? ` · ${cue}` : ''}`
    }
    case 'expired':
      return until ? `Expired ${formatTranscriptDate(until)}` : 'Expired'
    case 'action-required':
      return 'Action Required'
    case 'none-issued':
      return 'None Issued'
  }
}

/**
 * RETAKE THE COURSE GOES TO MAGENTO (2026-12-03, Chi's changes table: "'Retake the Course' goes to Magento, deep linked
 * to the same course to purchase again") — the storefront, not a route in this app: an expired certificate is bought
 * again, and this prototype has no checkout to send her to.
 *
 * ⚠ THE BASE IS A PLACEHOLDER AND MUST BE REPLACED BEFORE ANY BUILD A CUSTOMER SEES. There is no Magento base URL
 * anywhere in this repo and none was given with the change, so the host below is invented; the PATH SHAPE is a guess at
 * Magento's default catalog route too. What IS real is the deep link's key — the row's own `courseId`, the same id My
 * Courses and the course pages use — so only the two constants need filling in. Listed on the handoff as an open
 * question for Product.
 */
export const MAGENTO_STORE_URL = 'https://REPLACE-ME.magento.example.com'
export function magentoRetakeUrl(row: TranscriptRecord): string | null {
  if (!row.courseId) return null
  return `${MAGENTO_STORE_URL}/catalog/product/view/course/${encodeURIComponent(row.courseId)}`
}

export function certificateValidUntilFor(row: TranscriptRecord): string | null {
  return certificateValidUntil(row.state, row.completedDate)
}

/**
 * Per-brand transcripts, keyed exactly as `_MY_COURSES_BY_BRAND` and
 * `certificatesFor`'s own map are — `Brand` is a one-member union today, so
 * this has one entry, and a second brand adds a list here rather than a branch
 * at every call site.
 */
const _TRANSCRIPT_BY_BRAND: Record<Brand, readonly TranscriptRecord[]> = {
  xcel: _XCEL_TRANSCRIPT,
}

/**
 * The learner's transcript, NEWEST COMPLETION FIRST.
 *
 * Sorted here rather than left to the caller because that is the order the
 * design shows and the order a transcript means: a history reads backwards from
 * now. The table's own sort starts on this column, in this direction, so the
 * first paint and the unsorted data agree.
 */
export function transcriptsFor(brand: Brand): TranscriptRecord[] {
  return [...(_TRANSCRIPT_BY_BRAND[brand] ?? [])].sort((a, b) =>
    b.completedDate.localeCompare(a.completedDate),
  )
}

/** The design's three filters (node 2009:28289). */
export type TranscriptFilter = 'all' | 'this-year' | 'previous-years'

/**
 * ⚠ "THIS YEAR" IS THE DEMO'S YEAR, NOT THE WALL CLOCK'S. Every dated surface
 * in this prototype reads `FIXTURE_TODAY`, which the Demo bar can shift by whole
 * days — so a transcript that asked `new Date()` would disagree with the course
 * cards and the certificates beside it the moment anyone moved that control, and
 * would silently empty the "Completed This Year" tab on 1 January.
 */
export function transcriptYear(today: Date = FIXTURE_TODAY): number {
  return today.getFullYear()
}

/** Apply the pill filter. The year comes from `transcriptYear`. */
export function filterTranscripts(
  rows: readonly TranscriptRecord[],
  filter: TranscriptFilter,
  today: Date = FIXTURE_TODAY,
): TranscriptRecord[] {
  if (filter === 'all') return [...rows]
  const year = transcriptYear(today)
  return rows.filter((r) => {
    const rowYear = Number(r.completedDate.slice(0, 4))
    return filter === 'this-year' ? rowYear === year : rowYear < year
  })
}

/**
 * The search box matches what its placeholder promises and nothing else —
 * course name, profession and state (node I2009:28287). Hours and the two dates
 * are deliberately NOT searched: a learner typing "4" means a course with 4 in
 * its name far more often than every four-hour course, and a date typed in any
 * format a person would use does not match the ISO the record stores.
 */
export function searchTranscripts(
  rows: readonly TranscriptRecord[],
  query: string,
): TranscriptRecord[] {
  const q = query.trim().toLowerCase()
  if (!q) return [...rows]
  return rows.filter((r) =>
    [r.title, r.profession, r.state].some((field) => field.toLowerCase().includes(q)),
  )
}

/**
 * ONE TRANSCRIPT PER PROFESSION AND STATE — 2026-11-02, Jillienne: "if a user
 * has multiple professions or states, then they will need to select which
 * transcript to download."
 *
 * ⚠ THE GROUP IS THE DOCUMENT, and that is the point of the whole export
 * sheet. A board in Texas does not want a learner's Florida continuing
 * education on the same sheet, and a Florida CE renewal does not want their
 * pre-licensing hours counted into it. So a learner with one profession in one
 * state has ONE transcript and should never be asked to choose; a learner with
 * several has one per pair, and picks.
 *
 * ⚠ THE DESIGN'S ROWS CARRY A LICENCE, AND THIS CANNOT YET. Its sheet reads
 * "North Carolina Renewal Learning Path - 28 Hrs / License Expires 9/30/2025 ·
 * 55% Complete" — an expiry and a progress figure that come from licence
 * records. Licenses was archived from this prototype on 2026-09-30
 * (`archivedItems.ts`), so there is nothing to read them from, and inventing an
 * expiry date would be a compliance figure made up out of nothing. The row
 * shows what IS derivable — the hours, the course count and the span the
 * completions cover — and the licence line is logged as an open item.
 */
export type TranscriptGroup = {
  /** `profession|state`, the pair itself — stable, and what `?groups=` carries. */
  key: string
  profession: string
  state: string
  /** Credit hours in this group. Non-credit rows add zero, by design. */
  hours: number
  courses: number
  /** ISO, the earliest and latest completion in the group. */
  firstCompleted: string
  lastCompleted: string
}

export function groupKey(profession: string, state: string): string {
  return `${profession}|${state}`
}

/**
 * The groups a learner's history falls into, largest first.
 *
 * Ordered by hours rather than alphabetically because the sheet is a pick-list:
 * the transcript someone is most likely to want is the one they have done the
 * most work toward.
 */
export function transcriptGroups(rows: readonly TranscriptRecord[]): TranscriptGroup[] {
  const map = new Map<string, TranscriptGroup>()
  for (const r of rows) {
    const key = groupKey(r.profession, r.state)
    const found = map.get(key)
    if (!found) {
      map.set(key, {
        key,
        profession: r.profession,
        state: r.state,
        hours: r.hours,
        courses: 1,
        firstCompleted: r.completedDate,
        lastCompleted: r.completedDate,
      })
      continue
    }
    found.hours += r.hours
    found.courses += 1
    if (r.completedDate < found.firstCompleted) found.firstCompleted = r.completedDate
    if (r.completedDate > found.lastCompleted) found.lastCompleted = r.completedDate
  }
  return [...map.values()].sort((a, b) => b.hours - a.hours || a.key.localeCompare(b.key))
}

/** Narrow a history to the chosen groups. An empty selection means no filter —
 *  the caller decides whether that is "everything" or "nothing"; the print view
 *  treats it as everything, because a sheet with no groups named is the
 *  single-transcript learner who was never asked. */
export function inGroups(
  rows: readonly TranscriptRecord[],
  keys: readonly string[],
): TranscriptRecord[] {
  if (keys.length === 0) return [...rows]
  const wanted = new Set(keys)
  return rows.filter((r) => wanted.has(groupKey(r.profession, r.state)))
}

/** The sheet's row title — "Florida · Insurance Continuing Education — 24 Hrs".
 *  "Hrs" is the design's abbreviation, kept so the two read the same. */
export function groupLabel(group: TranscriptGroup): string {
  return `${group.state} · ${group.profession} — ${group.hours} Hrs`
}

/** `2026-04-10` → `4/10/2026`, as the certificate card and its panel write it. */
export function formatTranscriptDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  return `${m}/${d}/${y}`
}

/** The total beside the pill strip — "Showing 15 Results" (node 2009:28296).
 *  Singular at one, because "Showing 1 Results" is the kind of thing a
 *  stakeholder notices and nobody can unsee. */
export function showingLabel(count: number): string {
  return `Showing ${count} Result${count === 1 ? '' : 's'}`
}
