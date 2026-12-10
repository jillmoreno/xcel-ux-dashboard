import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import { FEATURE_FLAGS, FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { LearningPathsPanelProvider } from '@/components/learning/LearningPathsPanelContext'
import { JumpBackInPanelProvider } from '@/components/dashboard/JumpBackInPanelContext'
import { PlatformShell } from '@/components/layout/PlatformShell'
import { CertificatePrintPage } from '@/pages/CertificatePrintPage'
import { PrelicensingTranscriptPrintPage } from '@/pages/PrelicensingTranscriptPrintPage'
import { ARCHIVED_ITEMS } from '@/data/archivedItems'
import {
  certificateStatus,
  certificateValidUntilFor,
  magentoRetakeUrl,
  prelicensingTranscriptsFor,
  transcriptsFor,
} from '@/data/transcriptFixtures'
import { FIXTURE_TODAY } from '@/data/myCoursesFixtures'

/**
 * CERTIFICATES & TRANSCRIPTS TO THE PRD (2026-11-25) — `TranscriptsPanelV2`
 * behind `transcripts-certificate-statuses`, on by default on this branch. The
 * Certificates and Transcripts PRD (Chi Wang): §3a the table, §3b the
 * certificate and its statuses. The 2026-11-19 page keeps its own suite,
 * `Transcripts.test.tsx`, with the flag held off.
 */
afterEach(cleanup)

function renderSection(query = 'section=certificates') {
  window.history.replaceState({}, '', `/dashboard-rebrand?demo=1&${query}`)
  return render(
    <MemoryRouter initialEntries={[`/dashboard-rebrand?demo=1&${query}`]}>
      <AccountProvider>
        <FeatureFlagProvider>
          <LearningPathsPanelProvider>
            <JumpBackInPanelProvider>
              <PlatformShell />
            </JumpBackInPanelProvider>
          </LearningPathsPanelProvider>
        </FeatureFlagProvider>
      </AccountProvider>
    </MemoryRouter>,
  )
}

const SUBHEADING = 'See how you did in every program you’ve completed, and download the certificates you need for your state exam or license.'
const bodyRows = () => [...document.querySelectorAll<HTMLTableRowElement>('tbody tr')]
const rowFor = (title: string, state: string) =>
  bodyRows().find((r) => r.querySelector('th')?.textContent === title && [...r.querySelectorAll('td')].some((td) => td.textContent === state))!

describe('the flag', () => {
  it('is in the catalog, on by default on this branch, under Navigation', () => {
    const flag = FEATURE_FLAGS.find((f) => f.key === 'transcripts-certificate-statuses')!
    expect(flag).toBeTruthy()
    expect(flag.defaultEnabled).toBe(true)
    expect(flag.group).toBe('Navigation')
    expect(flag.page).toBe('dashboard-rebrand')
  })
})

describe('the page, reached both ways', () => {
  /* The page is reached two ways — the nav row (?section=certificates) and the profile dropdown (?section=transcripts) —
     and must be the same page both ways. */
  for (const section of ['certificates', 'transcripts']) {
    it(`draws the PRD page under ?section=${section}: the sub-heading, no disclaimer, no search, no filters, no export`, () => {
      renderSection(`section=${section}`)
      expect(screen.getByTestId('transcripts-subheading').textContent).toBe(SUBHEADING)
      expect(screen.queryByText(/Transcripts are not/)).toBeNull()
      expect(screen.queryByPlaceholderText(/Search by Course Name/)).toBeNull()
      expect(screen.queryByRole('tab', { name: 'Completed This Year' })).toBeNull()
      expect(screen.queryByRole('button', { name: /Download Transcript/ })).toBeNull()
      expect(screen.getByRole('table')).toBeTruthy()
    })
  }

  it('keeps the count above the table, and the 2026-11-19 columns', () => {
    renderSection()
    const total = prelicensingTranscriptsFor('xcel').length
    expect(screen.getByText(`Showing ${total} Results`)).toBeTruthy()
    expect(bodyRows().length).toBe(total)
    const headers = [...document.querySelectorAll('thead th')].map((th) => th.textContent?.trim())
    // …plus the sheet row's unlabelled chevron column at the end (2026-11-30), read by a screen reader as "Open details".
    expect(headers).toEqual(['Program', 'License Line', 'State', 'Hours', 'Completed', 'Final Score', 'Certificate Status', 'Certificate', 'Open details'])
  })

  it('lists the pre-licensing history, not the CE one the original draws', () => {
    renderSection()
    expect(screen.queryByText('Insurance Ethics')).toBeNull()
    expect(screen.queryByText('Prep Review Course')).toBeNull()
    for (const r of prelicensingTranscriptsFor('xcel')) expect(r.profession).toBe('Insurance Pre-Licensing')
    // The CE list is untouched for the original and the print route.
    expect(transcriptsFor('xcel').some((r) => r.title === 'Insurance Ethics')).toBe(true)
  })

  it('still sorts a column when its header is pressed', () => {
    renderSection()
    const header = screen.getByRole('columnheader', { name: /State/ })
    fireEvent.click(within(header).getByRole('button'))
    expect(header.getAttribute('aria-sort')).toBe('ascending')
    const states = bodyRows().map((r) => r.querySelectorAll('td')[1].textContent ?? '')
    expect(states).toEqual([...states].sort((a, b) => a.localeCompare(b)))
  })
})

/* 2026-12-03, Chi's changes table: "Course name … Not a link on the row". The PRD's field-1 behaviour did not go — it
   moved into the sheet, where "Open the course" has carried it since 2026-11-30. */
describe('the program is not a link on the row (2026-12-03)', () => {
  it('draws the program as text on every row and card, and reaches the course from the sheet instead', () => {
    renderSection()
    expect(screen.queryAllByTestId('transcript-program-link')).toEqual([])
    // The program cell itself carries no link; View Certificate elsewhere in the row still does.
    expect(rowFor('Life & Health Pre-License Course', 'Florida').querySelector('th')!.querySelector('a')).toBeNull()
    cleanup()
    renderSection('section=certificates&ff=home-breakpoint:mobile')
    expect(screen.queryAllByTestId('transcript-program-link')).toEqual([])
    cleanup()
    renderSection()
    fireEvent.click(rowFor('Life & Health Pre-License Course', 'Florida'))
    const href = within(screen.getByRole('dialog')).getByTestId('certificate-sheet-course').getAttribute('href')!
    expect(href).toMatch(/atlasCourse=mc-xcel-(lh|pc)-prelicense/)
    expect(href).not.toContain('section=')
    for (const r of prelicensingTranscriptsFor('xcel')) expect(r.courseId).toBeTruthy()
  })
})

describe('the four certificate statuses (2026-12-03, Chi’s changes table)', () => {
  it('covers every status at least once in the demo rows, and keeps the two that were removed out', () => {
    const statuses = new Set(prelicensingTranscriptsFor('xcel').map((r) => certificateStatus(r)))
    expect([...statuses].sort()).toEqual(['action-required', 'expired', 'none-issued', 'valid'])
  })

  /* The changes table's demo data, state by state: "Georgia: Action Required · Texas: None Issued · Ohio Life &
     Health: Valid · New York: Valid, No Expiration · Indiana: Expired · Florida: Valid". */
  it('puts each state on the status the changes table asks for', () => {
    const by = (id: string) => prelicensingTranscriptsFor('xcel').find((r) => r.id === id)!
    expect(certificateStatus(by('t-xcel-pl-ga-lh'))).toBe('action-required')
    expect(certificateStatus(by('t-xcel-pl-tx-pc'))).toBe('none-issued') // unregulated
    expect(certificateStatus(by('t-xcel-pl-oh-lh'))).toBe('valid')
    expect(certificateStatus(by('t-xcel-pl-ny-lah'))).toBe('valid')
    expect(certificateValidUntilFor(by('t-xcel-pl-ny-lah'))).toBeNull() // No Expiration
    expect(certificateStatus(by('t-xcel-pl-in-lh'))).toBe('expired')
    for (const id of ['t-xcel-pl-fl-pc', 't-xcel-pl-fl-lh']) expect(certificateStatus(by(id))).toBe('valid')
  })

  /* 2026-12-03: "ONE row: one program, one combined certificate … Don't split into Life and Health rows". It was two
     rows, one per licence line, with two completion dates. */
  it('is one Ohio row — one program, the combined Life & Health line, the two lines’ hours', () => {
    const ohio = prelicensingTranscriptsFor('xcel').filter((r) => r.state === 'Ohio')
    expect(ohio.length).toBe(1)
    expect(ohio[0].id).toBe('t-xcel-pl-oh-lh')
    expect(ohio[0].licenseLine).toBe('Life & Health')
    expect(ohio[0].hours).toBe(40)
    expect(prelicensingTranscriptsFor('xcel').map((r) => r.id)).not.toContain('t-xcel-pl-oh-health')
  })

  it('derives from the fixture day, not the wall clock', () => {
    const ohio = prelicensingTranscriptsFor('xcel').find((r) => r.id === 't-xcel-pl-oh-lh')!
    expect(certificateStatus(ohio, FIXTURE_TODAY)).toBe('valid')
    // Pushed past 6/2/2026 it expires; the default argument is FIXTURE_TODAY.
    expect(certificateStatus(ohio, new Date(2026, 5, 3))).toBe('expired')
    expect(certificateStatus(ohio)).toBe(certificateStatus(ohio, FIXTURE_TODAY))
  })
})

describe('the archive', () => {
  it('records the three controls and the disclaimer, each naming the unforked original and the flag', () => {
    for (const id of ['transcripts-search-filters-export', 'transcripts-not-official-disclaimer']) {
      const row = ARCHIVED_ITEMS.find((r) => r.id === id)!
      expect(row).toBeTruthy()
      expect(row.restoreNote).toContain('TranscriptsPanel.tsx')
      expect(row.restoreNote).toContain('transcripts-certificate-statuses')
    }
    expect(ARCHIVED_ITEMS.find((r) => r.id === 'transcripts-not-official-disclaimer')!.what).toContain('Transcripts are not “official”')
  })
})

describe('the row opens a sheet (2026-11-30) — the My Purchases pattern', () => {
  it('is the default: the row is the target, with the ledger’s class, focus and chevron, and the program is text', () => {
    renderSection()
    const rows = bodyRows()
    for (const r of rows) {
      expect(r.className).toContain('cre-gift-table-row')
      expect(r.getAttribute('tabindex')).toBe('0')
      expect(r.getAttribute('aria-haspopup')).toBe('dialog')
      expect(r.lastElementChild!.querySelector('svg')).toBeTruthy() // the chevron
    }
    // The program stopped being a link on 2026-12-03; the row is the only target now.
    expect(screen.queryAllByTestId('transcript-program-link')).toEqual([])
    expect(screen.getByText('Open details')).toBeTruthy()
  })

  it('offers Download Transcript beside the count — a link to the pre-licensing print view, with its toast — always (2026-12-02)', () => {
    renderSection()
    const link = screen.getByTestId('transcript-download-link')
    expect(link.textContent).toBe('Download Transcript')
    expect(link.getAttribute('href')).toBe('/print/transcript/prelicensing')
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.className).toContain('cre-transcript-link')
    fireEvent.click(link)
    expect(screen.getByRole('status').textContent).toContain('Transcript opened in a new tab')
    expect(screen.getByText('Showing 7 Results')).toBeTruthy() // 8 until the Ohio rows merged (2026-12-03)
  })

  it('draws My Courses’ empty-state card on the design bar’s toggle, with Go to My Courses in the shell', () => {
    renderSection('section=certificates&ff=transcripts-empty-state:on')
    const empty = screen.getByTestId('transcripts-empty-state')
    expect(empty.querySelector('h2')!.textContent).toBe('Looks like you haven’t completed any courses yet,your certificates and transcript will appear here.')
    expect(empty.querySelector('svg')).toBeTruthy()
    const link = screen.getByTestId('transcripts-empty-my-courses')
    expect(link.textContent).toBe('Go to My Courses')
    expect(link.getAttribute('href')).toContain('section=courses')
    expect(link.className).toContain('cre-compass-btn-primary')
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.queryByText(/Showing \d+ Results/)).toBeNull()
    // The sub-heading stays over it.
    expect(screen.getByTestId('transcripts-subheading')).toBeTruthy()
  })

  it('splits Status and Certificate into two columns — the word and its date, then the link or None Issued', () => {
    renderSection()
    expect([...document.querySelectorAll('thead th')].map((th) => th.textContent?.trim())).toEqual(['Program', 'License Line', 'State', 'Hours', 'Completed', 'Final Score', 'Certificate Status', 'Certificate', 'Open details'])
    const statusOf = (r: HTMLTableRowElement) => r.querySelectorAll('td')[5]
    const certOf = (r: HTMLTableRowElement) => r.querySelectorAll('td')[6]
    // Valid: "Valid" over the date (the countdown inside the window), and the link beside it.
    const fl = rowFor('Life & Health Pre-License Course', 'Florida')
    expect(statusOf(fl).textContent).toBe('ValidUntil 10/4/2028')
    expect(statusOf(fl).querySelector('svg')).toBeTruthy()
    // Green (2026-12-01): the word and its glyph in the success ink; the date stays in the row's.
    expect((statusOf(fl).querySelector('span > span') as HTMLElement).style.color).toBe('var(--color-success-600)')
    const view = within(certOf(fl)).getByTestId('transcript-view-certificate')
    expect(view.textContent).toBe('View Certificate')
    expect(view.getAttribute('href')).toBe('/print/certificate/t-xcel-pl-fl-lh')
    expect(view.getAttribute('target')).toBe('_blank')
    const ohio = rowFor('Life & Health Pre-License Course', 'Ohio')
    expect(statusOf(ohio).textContent).toBe('ValidUntil 6/2/2026 · 22 days')
    // No expiry: "Valid" over "No Expiration".
    const ny = rowFor('Life, Accident & Health Pre-License Course', 'New York')
    expect(statusOf(ny).textContent).toBe('ValidNo Expiration')
    /* AN UNREGULATED STATE IS NONE ISSUED (2026-12-03) — it read "Ready · No Expiration" with a link to a certificate
       of completion until the changes table removed that status. Texas now has no certificate at all. */
    const tx = rowFor('Property & Casualty Pre-License Course', 'Texas')
    expect(tx.getAttribute('data-certificate-status')).toBe('none-issued')
    expect(statusOf(tx).textContent).toBe('None Issued')
    expect(statusOf(tx).textContent).not.toContain('Not required')
    expect(certOf(tx).textContent).toBe('')
    expect(within(tx).queryByTestId('transcript-view-certificate')).toBeNull()
    // Expired: the word over its date, the glyph, and still the link (hers to keep). Indiana carries it since 2026-12-03.
    const ind = rowFor('Life & Health Pre-License Course', 'Indiana')
    expect(statusOf(ind).textContent).toBe('Expired12/20/2025')
    expect(statusOf(ind).querySelector('svg')).toBeTruthy()
    expect(within(certOf(ind)).getByTestId('transcript-view-certificate')).toBeTruthy()
    /* Owed: the status says so with NO SUB LINE (2026-12-03 — it read "Add home address" under the word), and the
       Certificate column is empty. */
    const ga = rowFor('Life & Health Pre-License Course', 'Georgia')
    expect(statusOf(ga).textContent).toBe('Action Required')
    // Amber (2026-12-01): the word and its glyph in the warning box's ink.
    expect((statusOf(ga).querySelector('span > span') as HTMLElement).style.color).toBe('var(--color-warning-700)')
    expect(certOf(ga).textContent).toBe('')
    expect(within(ga).queryByTestId('transcript-add-address')).toBeNull()
    // The Florida P&C row read Voided until 2026-12-02; with Voided gone it is Valid for Florida's four years.
    const flpc = rowFor('Property & Casualty Pre-License Course', 'Florida')
    expect(statusOf(flpc).textContent).toBe('ValidUntil 2/10/2030')
    expect(within(certOf(flpc)).getByTestId('transcript-view-certificate')).toBeTruthy()
    expect(within(fl).queryByRole('button', { name: /Download certificate/ })).toBeNull()
    // The sheet's facts carry the status; the separate Certificate fact went with the None Issued column (2026-12-03).
    fireEvent.click(ohio)
    const facts = within(screen.getByRole('dialog')).getByTestId('certificate-sheet-facts').textContent
    expect(facts).toContain('Certificate StatusValid · Until 6/2/2026 · 22 days')
    expect(facts).not.toContain('CertificateNone Issued')
  })

  it('opens the certificate’s print view from the link without opening the sheet', () => {
    renderSection()
    const fl = rowFor('Life & Health Pre-License Course', 'Florida')
    fireEvent.click(within(fl).getByTestId('transcript-view-certificate'))
    expect(screen.queryByRole('dialog')).toBeNull()
    // …and a green toast says where the certificate went (2026-12-01).
    const toast = screen.getByRole('status')
    expect(toast.textContent).toContain('Certificate opened in a new tab')
    expect(toast.textContent).toContain('opens as a PDF in a new tab')
  })

  it('opens the sheet on click, with the facts, the status in a sentence, and the status’s actions', () => {
    renderSection()
    fireEvent.click(rowFor('Life & Health Pre-License Course', 'Florida'))
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByRole('heading', { name: 'Life & Health Pre-License Course' })).toBeTruthy()
    expect(within(dialog).getByText('Life & Health · Florida · Completed 10/4/2024')).toBeTruthy()
    const facts = within(dialog).getByTestId('certificate-sheet-facts').textContent
    for (const s of ['License line', 'Florida', 'Hours40', 'Final score92%', 'Certificate StatusValid · Until 10/4/2028']) expect(facts).toContain(s)
    expect(within(dialog).getByTestId('certificate-sheet-status').textContent).toContain('valid 4 years from completion')
    // Valid: Download Certificate as the one button, and the course as a text link — moved into the sheet (2026-11-30:
    // "Move into the sheet"; "should only show a primary button").
    expect(within(dialog).getByRole('button', { name: 'Download Certificate' })).toBeTruthy()
    expect(within(dialog).getByTestId('certificate-sheet-course').getAttribute('href')).toContain('atlasCourse=mc-xcel-lh-prelicense')
    expect(within(dialog).getAllByRole('button').map((b) => b.textContent?.trim()).filter((t) => t !== 'Close')).toEqual(['Download Certificate'])
    // Download opens the print view in a new tab and raises the same green toast as View Certificate (2026-12-01).
    const open = vi.spyOn(window, 'open').mockImplementation(() => null)
    fireEvent.click(within(dialog).getByTestId('certificate-download'))
    expect(open).toHaveBeenCalledWith('/print/certificate/t-xcel-pl-fl-lh', '_blank', 'noopener,noreferrer')
    expect(screen.getByRole('status').textContent).toContain('Certificate opened in a new tab')
    open.mockRestore()
  })

  it('offers each status its one action, or none', () => {
    const buttonsFor = (title: string, state: string) => {
      cleanup()
      renderSection()
      fireEvent.click(rowFor(title, state))
      const dialog = screen.getByRole('dialog')
      return within(dialog).getAllByRole('button').map((b) => b.textContent?.trim()).filter((t) => t !== 'Close')
    }
    /* Action Required: no footer — the action is in the box (2026-11-30: "a similar message like the Purchase
       Extension"), and the button is "Complete Missing Step" since 2026-12-03, where it named the address alone. */
    expect(buttonsFor('Life & Health Pre-License Course', 'Georgia')).toEqual(['Complete Missing Step'])
    expect(screen.getByRole('dialog').querySelector('footer')).toBeNull()
    expect(within(screen.getByTestId('certificate-action-box')).getByTestId('certificate-action').textContent).toBe('Complete Missing Step')
    expect(buttonsFor('Property & Casualty Pre-License Course', 'Texas')).toEqual([]) // None Issued since 2026-12-03
    expect(screen.getByTestId('certificate-sheet-status').textContent).toContain('Texas doesn’t issue a certificate')
    expect(buttonsFor('Property & Casualty Pre-License Course', 'Florida')).toEqual(['Download Certificate']) // Valid since Voided went (2026-12-02)
    /* Expired: Download Certificate in the footer, and Retake the Course as an ANCHOR in the box — it leaves the app
       for the storefront since 2026-12-03, so it is not among the dialog's buttons. */
    expect(buttonsFor('Life & Health Pre-License Course', 'Indiana')).toEqual(['Download Certificate'])
    const retakeLink = within(screen.getByTestId('certificate-action-box')).getByTestId('certificate-action')
    expect(retakeLink.textContent).toBe('Retake the Course')
    expect(retakeLink.getAttribute('href')).toBe(magentoRetakeUrl(prelicensingTranscriptsFor('xcel').find((r) => r.id === 't-xcel-pl-in-lh')!))
    expect(retakeLink.getAttribute('href')).toContain('mc-xcel-lh-prelicense')
    expect(retakeLink.getAttribute('target')).toBe('_blank')
    /* The same Indiana sheet, read as a box: neutral tone, the expiry named, and no second course link under the
       status — Retake the Course IS the way out of this one. (The Ohio Health row carried this case until 2026-12-03.) */
    const box = screen.getByTestId('certificate-action-box')
    expect(box.getAttribute('data-tier')).toBe('expired')
    expect(box.textContent).toContain('Certificate expired 12/20/2025')
    expect(box.textContent).toContain('Retake the course to sit the exam')
    // Secondary, not primary (2026-12-01): outlined in the box's tone, so Download Certificate is the sheet's one primary.
    expect(retakeLink.className).not.toContain('cre-atlas-card-primary')
    expect(retakeLink.style.background).toBe('transparent')
    expect(screen.queryByTestId('certificate-sheet-course')).toBeNull()
  })

  it('opens from the keyboard and closes on Escape', () => {
    renderSection()
    const row = rowFor('Life, Accident & Health Pre-License Course', 'New York')
    fireEvent.keyDown(row, { key: 'Enter' })
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(screen.getByTestId('certificate-sheet-status').textContent).toContain('don’t expire')
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

})

describe('the phone (2026-12-01) — a card list in the table’s order', () => {
  it('draws one card per completion under the count — program, record, then the status with the link last — and opens the same sheet', () => {
    renderSection('section=certificates&ff=home-breakpoint:mobile')
    expect(screen.queryByRole('table')).toBeNull()
    const list = screen.getByTestId('transcripts-phone-list')
    const cards = [...list.querySelectorAll('li')]
    expect(cards.length).toBe(prelicensingTranscriptsFor('xcel').length)
    expect(screen.getByText('Showing 7 Results')).toBeTruthy()
    expect(screen.getByTestId('transcript-download-link')).toBeTruthy()
    const oh = cards.find((c) => c.textContent?.includes('Life & Health · Ohio'))!
    expect(oh.getAttribute('data-certificate-status')).toBe('valid')
    // The program first, then the record on two lines, then the status, with the link last (2026-12-01, the afternoon).
    expect(oh.textContent).toBe('Life & Health Pre-License CourseLife & Health · Ohio · 40 hrsCompleted 12/4/2025 · 88%Valid· Until 6/2/2026 · 22 daysView Certificate')
    expect(within(oh).queryByTestId('transcript-program-link')).toBeNull() // not a link since 2026-12-03
    // None Issued is the status word on the card too, and carries no link (2026-12-03).
    const none = cards.find((c) => c.getAttribute('data-certificate-status') === 'none-issued')!
    expect(none.textContent?.endsWith('None Issued')).toBe(true)
    expect(within(none).queryByTestId('transcript-view-certificate')).toBeNull()
    // No sub line under Action Required here either.
    const ga = cards.find((c) => c.getAttribute('data-certificate-status') === 'action-required')!
    expect(ga.textContent?.endsWith('Action Required')).toBe(true)
    expect(oh.getAttribute('aria-haspopup')).toBe('dialog')
    fireEvent.click(within(oh).getByTestId('transcript-view-certificate'))
    expect(screen.queryByRole('dialog')).toBeNull() // the link stops its tap
    fireEvent.click(oh)
    expect(within(screen.getByRole('dialog')).getByRole('heading', { name: 'Life & Health Pre-License Course' })).toBeTruthy()
  })
})

describe('the pre-licensing transcript’s print view (/print/transcript/prelicensing)', () => {
  it('prints the learner, every pre-licensing row with the PRD’s columns, and each certificate’s status', () => {
    window.history.replaceState({}, '', '/print/transcript/prelicensing')
    render(
      <MemoryRouter initialEntries={['/print/transcript/prelicensing']}>
        <AccountProvider>
          <FeatureFlagProvider>
            <Routes>
              <Route path="/print/transcript/prelicensing" element={<PrelicensingTranscriptPrintPage />} />
            </Routes>
          </FeatureFlagProvider>
        </AccountProvider>
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { name: 'Pre-Licensing Transcript' })).toBeTruthy()
    expect(screen.getByTestId('prelicensing-transcript-meta').textContent).toContain('Programs7') // 8 until the Ohio rows merged
    const table = screen.getByTestId('prelicensing-transcript-table')
    expect([...table.querySelectorAll('thead th')].map((th) => th.textContent)).toEqual(['Program', 'License Line', 'State', 'Hours', 'Completed', 'Final Score', 'Certificate Status', 'Certificate'])
    expect(table.querySelectorAll('tbody tr').length).toBe(prelicensingTranscriptsFor('xcel').length)
    const text = table.textContent ?? ''
    for (const s of ['Valid · Until 10/4/2028', 'Expired 12/20/2025', 'Action Required', 'None Issued', 'Valid · No Expiration', 'Issued']) expect(text).toContain(s)
    expect(text).not.toContain('Not required')
    expect(text).not.toContain('Ready')
    // Newest first, as the page sorts by default.
    expect(table.querySelector('tbody tr td:nth-of-type(4)')?.textContent).toBe('3/2/2026')
  })

  /* 2026-12-03, Chi's changes table: "XCEL logo at the very top" and "Line at the very bottom: 'This transcript was
     generated on [date] at [time] PT'". */
  it('carries the brand mark above the heading and the generation line at the foot', () => {
    render(
      <MemoryRouter initialEntries={['/print/transcript/prelicensing']}>
        <AccountProvider>
          <FeatureFlagProvider>
            <Routes>
              <Route path="/print/transcript/prelicensing" element={<PrelicensingTranscriptPrintPage />} />
            </Routes>
          </FeatureFlagProvider>
        </AccountProvider>
      </MemoryRouter>,
    )
    const heading = screen.getByRole('heading', { name: 'Pre-Licensing Transcript' })
    const mark = heading.previousElementSibling as HTMLElement
    expect(mark).toBeTruthy()
    expect(mark.querySelector('img, svg, span')).toBeTruthy() // the lockup, or the wordmark fallback
    // The stamp is real wall-clock time read in PT, so pin the shape rather than a value.
    const line = screen.getByTestId('prelicensing-transcript-generated')
    expect(line.textContent).toMatch(/^This transcript was generated on \d{1,2}\/\d{1,2}\/\d{4} at \d{1,2}:\d{2} (am|pm) PT$/)
    // …and it is the last thing on the document.
    expect(line.nextElementSibling).toBeNull()
  })
})

describe('the certificate’s print view (/print/certificate/:id)', () => {
  function renderPrint(id: string) {
    window.history.replaceState({}, '', `/print/certificate/${id}`)
    return render(
      <MemoryRouter initialEntries={[`/print/certificate/${id}`]}>
        <AccountProvider>
          <FeatureFlagProvider>
            <Routes>
              <Route path="/print/certificate/:id" element={<CertificatePrintPage />} />
            </Routes>
          </FeatureFlagProvider>
        </AccountProvider>
      </MemoryRouter>,
    )
  }

  it('renders the row’s certificate, with the learner, program, state and valid-till', () => {
    renderPrint('t-xcel-pl-fl-lh')
    const preview = screen.getByTestId('certificate-preview')
    for (const s of ['Certificate of Completion', 'Life & Health Pre-License Course', 'Florida', 'Valid until 10/4/2028']) expect(preview.textContent).toContain(s)
  })

  /* 2026-12-03: the tab says it is a demo, across the paper — and only where there is paper to stamp. */
  it('stamps the certificate “This is for demo purposes”, and stamps nothing when there is no certificate', () => {
    renderPrint('t-xcel-pl-fl-lh')
    const mark = screen.getByTestId('certificate-demo-watermark')
    expect(mark.textContent).toBe('This is for demo purposes')
    // It prints: a browser that drops the tint would hand back an unmarked certificate.
    expect(mark.style.printColorAdjust || mark.style.getPropertyValue('-webkit-print-color-adjust')).toBe('exact')
    cleanup()
    renderPrint('t-xcel-pl-ga-lh')
    expect(screen.queryByTestId('certificate-demo-watermark')).toBeNull()
  })

  it('says so for a row with no certificate, and for an unknown id', () => {
    renderPrint('t-xcel-pl-ga-lh') // Address required: not released yet
    expect(screen.getByTestId('certificate-print-none').textContent).toContain('no certificate to show')
    cleanup()
    renderPrint('nope')
    expect(screen.getByTestId('certificate-print-none').textContent).toContain('No certificate was found')
  })
})

describe('the action box (2026-11-30) — the course sheet’s deadline box, for a certificate', () => {
  it('boxes Action Required in amber with the changes table’s sentence and Complete Missing Step inside', () => {
    renderSection()
    fireEvent.click(rowFor('Life & Health Pre-License Course', 'Georgia'))
    const dialog = screen.getByRole('dialog')
    const box = within(dialog).getByTestId('certificate-action-box')
    expect(box.getAttribute('data-tier')).toBe('soon')
    // 2026-12-03: the title is the status's own word, and the sentence names no step — the button opens whichever she needs.
    expect(box.textContent).toContain('Action Required')
    expect(box.textContent).not.toContain('Home address required')
    expect(box.textContent).toContain('Georgia needs one more step from you before we can release your certificate.')
    expect(within(box).getByRole('button', { name: 'Complete Missing Step' })).toBeTruthy()
    // No sentence under the facts when the box says it, and no footer.
    expect(within(dialog).queryByTestId('certificate-sheet-status')).toBeNull()
    expect(dialog.querySelector('footer')).toBeNull()
  })

  it('draws no box on Valid or None Issued', () => {
    for (const [title, state] of [
      ['Life & Health Pre-License Course', 'Florida'],
      ['Property & Casualty Pre-License Course', 'Texas'],
      ['Property & Casualty Pre-License Course', 'Florida'],
    ] as const) {
      cleanup()
      renderSection()
      fireEvent.click(rowFor(title, state))
      expect(within(screen.getByRole('dialog')).queryByTestId('certificate-action-box')).toBeNull()
      expect(within(screen.getByRole('dialog')).getByTestId('certificate-sheet-status')).toBeTruthy()
    }
  })
})
