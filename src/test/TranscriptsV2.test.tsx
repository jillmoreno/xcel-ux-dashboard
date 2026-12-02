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
import { certificateStatus, prelicensingTranscriptsFor, transcriptsFor } from '@/data/transcriptFixtures'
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

describe('the program opens the course (PRD §3a field 1)', () => {
  it('links every row to Home with its course active — the library’s two pre-licensing courses stand in (2026-12-01)', () => {
    renderSection()
    const links = screen.getAllByTestId('transcript-program-link')
    expect(links.length).toBe(prelicensingTranscriptsFor('xcel').length)
    for (const a of links) {
      const href = a.getAttribute('href')!
      expect(href).toMatch(/atlasCourse=mc-xcel-(lh|pc)-prelicense/)
      expect(href).not.toContain('section=')
    }
    for (const r of prelicensingTranscriptsFor('xcel')) expect(r.courseId).toBeTruthy()
  })
})

describe('the five certificate statuses (PRD §3b)', () => {
  it('covers every status at least once in the demo rows', () => {
    const statuses = new Set(prelicensingTranscriptsFor('xcel').map((r) => certificateStatus(r)))
    expect([...statuses].sort()).toEqual(['address-required', 'expired', 'none-issued', 'not-required', 'ready'])
  })

  it('is the Ohio pair — one course, two licence lines, two rows, two completion dates (PRD §3a field 3)', () => {
    const ohio = prelicensingTranscriptsFor('xcel').filter((r) => r.state === 'Ohio')
    expect(ohio.map((r) => r.licenseLine).sort()).toEqual(['Health', 'Life'])
    expect(new Set(ohio.map((r) => r.completedDate)).size).toBe(2)
  })

  it('derives from the fixture day, not the wall clock', () => {
    const ohLife = prelicensingTranscriptsFor('xcel').find((r) => r.id === 't-xcel-pl-oh-life')!
    expect(certificateStatus(ohLife, FIXTURE_TODAY)).toBe('ready')
    // Pushed past 6/2/2026 it expires; the default argument is FIXTURE_TODAY.
    expect(certificateStatus(ohLife, new Date(2026, 5, 3))).toBe('expired')
    expect(certificateStatus(ohLife)).toBe(certificateStatus(ohLife, FIXTURE_TODAY))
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
    const flag = FEATURE_FLAGS.find((f) => f.key === 'transcripts-row-sheet')!
    expect(flag.surface).toBe('design')
    expect(flag.defaultVariant).toBe('sheet')
    const rows = bodyRows()
    for (const r of rows) {
      expect(r.className).toContain('cre-gift-table-row')
      expect(r.getAttribute('tabindex')).toBe('0')
      expect(r.getAttribute('aria-haspopup')).toBe('dialog')
      expect(r.lastElementChild!.querySelector('svg')).toBeTruthy() // the chevron
    }
    // The program is a link on this row too (2026-11-30: "like the view certificate") — every row, since 2026-12-01.
    expect(screen.getAllByTestId('transcript-program-link').length).toBe(rows.length)
    expect(screen.getByText('Open details')).toBeTruthy()
  })

  it('offers Download Transcript beside the count — a link to the pre-licensing print view, with its toast — on by default', () => {
    renderSection()
    // The flag's default (2026-12-01: "ON on default").
    expect(FEATURE_FLAGS.find((f) => f.key === 'transcripts-download-link')?.defaultEnabled).toBe(true)
    const link = screen.getByTestId('transcript-download-link')
    expect(link.textContent).toBe('Download Transcript')
    expect(link.getAttribute('href')).toBe('/print/transcript/prelicensing')
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.className).toContain('cre-transcript-link')
    fireEvent.click(link)
    expect(screen.getByRole('status').textContent).toContain('Transcript opened in a new tab')
    cleanup()
    renderSection('section=certificates&ff=transcripts-download-link:off')
    expect(screen.queryByTestId('transcript-download-link')).toBeNull()
    expect(screen.getByText('Showing 8 Results')).toBeTruthy()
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
    // Ready: "Ready" over the date (the countdown inside the window), and the link beside it.
    const fl = rowFor('Life & Health Pre-License Course', 'Florida')
    expect(statusOf(fl).textContent).toBe('ReadyUntil 10/4/2028')
    expect(statusOf(fl).querySelector('svg')).toBeTruthy()
    // Green (2026-12-01): the word and its glyph in the success ink; the date stays in the row's.
    expect((statusOf(fl).querySelector('span > span') as HTMLElement).style.color).toBe('var(--color-success-600)')
    const view = within(certOf(fl)).getByTestId('transcript-view-certificate')
    expect(view.textContent).toBe('View Certificate')
    expect(view.getAttribute('href')).toBe('/print/certificate/t-xcel-pl-fl-lh')
    expect(view.getAttribute('target')).toBe('_blank')
    const ohLife = bodyRows().find((r) => r.querySelectorAll('td')[0].textContent === 'Life' && r.querySelectorAll('td')[1].textContent === 'Ohio')!
    expect(statusOf(ohLife).textContent).toBe('ReadyUntil 6/2/2026 · 22 days')
    // No expiry: "Ready" over "No Expiration"; an unregulated state reads the same (2026-12-01, "Not required should not
    // be a status - change to Valid"), in the same green, with the same link.
    const ny = rowFor('Life, Accident & Health Pre-License Course', 'New York')
    expect(statusOf(ny).textContent).toBe('ReadyNo Expiration')
    const tx = rowFor('Property & Casualty Pre-License Course', 'Texas')
    expect(statusOf(tx).textContent).toBe('ReadyNo Expiration')
    expect(statusOf(tx).textContent).not.toContain('Not required')
    expect((statusOf(tx).querySelector('span > span') as HTMLElement).style.color).toBe('var(--color-success-600)')
    expect(within(certOf(tx)).getByTestId('transcript-view-certificate').getAttribute('href')).toBe('/print/certificate/t-xcel-pl-tx-pc')
    // Expired: the word over its date, the glyph, and still the link (hers to keep).
    const oh = bodyRows().find((r) => r.querySelectorAll('td')[0].textContent === 'Health' && r.querySelectorAll('td')[1].textContent === 'Ohio')!
    expect(statusOf(oh).textContent).toBe('Expired4/18/2026')
    expect(statusOf(oh).querySelector('svg')).toBeTruthy()
    expect(within(certOf(oh)).getByTestId('transcript-view-certificate')).toBeTruthy()
    // Owed: the status says so, the Certificate column is empty.
    const ga = rowFor('Life & Health Pre-License Course', 'Georgia')
    expect(statusOf(ga).textContent).toBe('Action RequiredAdd home address')
    // Amber (2026-12-01): the word and its glyph in the warning box's ink; the small text stays in the row's.
    expect((statusOf(ga).querySelector('span > span') as HTMLElement).style.color).toBe('var(--color-warning-700)')
    expect(certOf(ga).textContent).toBe('')
    expect(within(ga).queryByTestId('transcript-add-address')).toBeNull()
    // The Florida P&C row read Voided until 2026-12-02; with Voided gone it is Ready for Florida's four years.
    const flpc = rowFor('Property & Casualty Pre-License Course', 'Florida')
    expect(statusOf(flpc).textContent).toBe('ReadyUntil 2/10/2030')
    expect(within(certOf(flpc)).getByTestId('transcript-view-certificate')).toBeTruthy()
    // None Issued: a dash for the status, the word with its glyph in the Certificate column, no link.
    const none = rowFor('Life & Health Pre-License Course', 'Indiana')
    expect(none.getAttribute('data-certificate-status')).toBe('none-issued')
    expect(statusOf(none).textContent).toBe('—')
    expect(certOf(none).textContent).toBe('None Issued')
    expect(certOf(none).querySelector('svg')).toBeTruthy()
    expect(within(none).queryByTestId('transcript-view-certificate')).toBeNull()
    expect(within(fl).queryByRole('button', { name: /Download certificate/ })).toBeNull()
    // The sheet's facts split the same way: a Status row, and a Certificate row only where none was issued.
    fireEvent.click(ohLife)
    const facts = within(screen.getByRole('dialog')).getByTestId('certificate-sheet-facts').textContent
    expect(facts).toContain('Certificate StatusReady · Valid until 6/2/2026 · 22 days')
    expect(facts).not.toContain('CertificateNone Issued')
    cleanup()
    renderSection()
    fireEvent.click(rowFor('Life & Health Pre-License Course', 'Indiana'))
    expect(within(screen.getByRole('dialog')).getByTestId('certificate-sheet-facts').textContent).toContain('CertificateNone Issued')
  })

  it('keeps the two one-column cells on the design bar — status first, and the 2026-11-30 link over the date', () => {
    renderSection('section=certificates&ff=transcripts-cell-columns:status-first')
    expect([...document.querySelectorAll('thead th')].map((th) => th.textContent?.trim())).toContain('Certificate')
    expect([...document.querySelectorAll('thead th')].map((th) => th.textContent?.trim())).not.toContain('Certificate Status')
    expect(rowFor('Property & Casualty Pre-License Course', 'Texas').querySelectorAll('td')[5].textContent).toBe('Ready · No ExpirationView Certificate')
    expect(rowFor('Life & Health Pre-License Course', 'Georgia').querySelectorAll('td')[5].textContent).toBe('Action RequiredAdd home address')
    expect(rowFor('Life & Health Pre-License Course', 'Florida').querySelectorAll('td')[5].textContent).toBe('Ready · Valid until 10/4/2028View Certificate')
    cleanup()
    renderSection('section=certificates&ff=transcripts-cell-columns:link-first')
    expect(rowFor('Life & Health Pre-License Course', 'Florida').querySelectorAll('td')[5].textContent).toBe('View CertificateReady · Valid until 10/4/2028')
    expect(rowFor('Property & Casualty Pre-License Course', 'Texas').querySelectorAll('td')[5].textContent).toBe('View CertificateReady · No Expiration')
    expect(rowFor('Life & Health Pre-License Course', 'Georgia').querySelectorAll('td')[5].textContent).toBe('Action Required')
  })

  it('opens the certificate’s print view from the link without opening the sheet, and the program link likewise', () => {
    renderSection()
    const fl = rowFor('Life & Health Pre-License Course', 'Florida')
    fireEvent.click(within(fl).getByTestId('transcript-view-certificate'))
    expect(screen.queryByRole('dialog')).toBeNull()
    // …and a green toast says where the certificate went (2026-12-01).
    const toast = screen.getByRole('status')
    expect(toast.textContent).toContain('Certificate opened in a new tab')
    expect(toast.textContent).toContain('opens as a PDF in a new tab')
    fireEvent.click(within(fl).getByTestId('transcript-program-link'))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('opens the sheet on click, with the facts, the status in a sentence, and the status’s actions', () => {
    renderSection()
    fireEvent.click(rowFor('Life & Health Pre-License Course', 'Florida'))
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByRole('heading', { name: 'Life & Health Pre-License Course' })).toBeTruthy()
    expect(within(dialog).getByText('Life & Health · Florida · Completed 10/4/2024')).toBeTruthy()
    const facts = within(dialog).getByTestId('certificate-sheet-facts').textContent
    for (const s of ['License line', 'Florida', 'Hours40', 'Final score92%', 'Certificate StatusReady · Valid until 10/4/2028']) expect(facts).toContain(s)
    expect(within(dialog).getByTestId('certificate-sheet-status').textContent).toContain('valid 4 years from completion')
    // Ready: Download Certificate as the one button, and the course as a text link — moved into the sheet (2026-11-30:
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
    // Address required: no footer — the action is in the box (2026-11-30: "a similar message like the Purchase Extension").
    expect(buttonsFor('Life & Health Pre-License Course', 'Georgia')).toEqual(['Add Home Address'])
    expect(screen.getByRole('dialog').querySelector('footer')).toBeNull()
    expect(within(screen.getByTestId('certificate-action-box')).getByTestId('certificate-action').textContent).toBe('Add Home Address')
    expect(buttonsFor('Property & Casualty Pre-License Course', 'Texas')).toEqual(['Download Certificate']) // the completion certificate
    expect(buttonsFor('Property & Casualty Pre-License Course', 'Florida')).toEqual(['Download Certificate']) // Ready since Voided went (2026-12-02)
    expect(buttonsFor('Life & Health Pre-License Course', 'Indiana')).toEqual([]) // none issued
    expect(screen.getByTestId('certificate-sheet-status').textContent).toBe('No certificate was issued for this completion.')
    // Expired — the Ohio HEALTH row (the Life row is Ready): still downloadable, and the retake in a neutral box, whose
    // Retake the Course is the row's course link (every row links since 2026-12-01); no second course link under the status.
    cleanup()
    renderSection()
    fireEvent.click(bodyRows().find((r) => r.querySelectorAll('td')[0].textContent === 'Health' && r.querySelectorAll('td')[1].textContent === 'Ohio')!)
    expect(within(screen.getByRole('dialog')).getAllByRole('button').map((b) => b.textContent?.trim()).filter((t) => t !== 'Close')).toEqual(['Download Certificate'])
    const box = screen.getByTestId('certificate-action-box')
    expect(box.getAttribute('data-tier')).toBe('expired')
    expect(box.textContent).toContain('Certificate expired 4/18/2026')
    expect(box.textContent).toContain('Retake the course to sit the exam')
    const retake = within(box).getByTestId('certificate-action')
    expect(retake.textContent).toBe('Retake the Course')
    expect(retake.getAttribute('href')).toContain('atlasCourse=mc-xcel-lh-prelicense')
    // Secondary, not primary (2026-12-01): outlined in the box's tone, so Download Certificate is the sheet's one primary.
    expect(retake.className).not.toContain('cre-atlas-card-primary')
    expect(retake.style.background).toBe('transparent')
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

describe('the sheet with the certificate (2026-11-30) — the third choice', () => {
  it('renders the certificate above the facts on a Ready row, and an Expired band on an Expired one', () => {
    renderSection('section=certificates&ff=transcripts-row-sheet:certificate')
    fireEvent.click(rowFor('Life & Health Pre-License Course', 'Florida'))
    let preview = within(screen.getByRole('dialog')).getByTestId('certificate-preview')
    for (const s of ['Certificate of Completion', 'Life & Health Pre-License Course', 'Life & Health · 40 hours · Florida', 'Completed 10/4/2024', 'Valid until 10/4/2028'])
      expect(preview.textContent).toContain(s)
    expect(preview.textContent).not.toContain('Expired')
    cleanup()
    renderSection('section=certificates&ff=transcripts-row-sheet:certificate')
    fireEvent.click(bodyRows().find((r) => r.querySelectorAll('td')[0].textContent === 'Health' && r.querySelectorAll('td')[1].textContent === 'Ohio')!)
    preview = within(screen.getByRole('dialog')).getByTestId('certificate-preview')
    expect(preview.textContent).toContain('Expired 4/18/2026')
  })

  it('draws no certificate where there is none — Address required, None Issued — and none on the plain sheet', () => {
    renderSection('section=certificates&ff=transcripts-row-sheet:certificate')
    for (const [title, state] of [
      ['Life & Health Pre-License Course', 'Georgia'],
      ['Life & Health Pre-License Course', 'Indiana'],
    ] as const) {
      cleanup()
      renderSection('section=certificates&ff=transcripts-row-sheet:certificate')
      fireEvent.click(rowFor(title, state))
      expect(within(screen.getByRole('dialog')).queryByTestId('certificate-preview')).toBeNull()
    }
    cleanup()
    renderSection()
    fireEvent.click(rowFor('Life & Health Pre-License Course', 'Florida'))
    expect(within(screen.getByRole('dialog')).queryByTestId('certificate-preview')).toBeNull()
  })
})

describe('the phone (2026-12-01) — a card list in the table’s order', () => {
  it('draws one card per completion under the count — program, record, then the status with the link last — and opens the same sheet', () => {
    renderSection('section=certificates&ff=home-breakpoint:mobile')
    expect(screen.queryByRole('table')).toBeNull()
    const list = screen.getByTestId('transcripts-phone-list')
    const cards = [...list.querySelectorAll('li')]
    expect(cards.length).toBe(prelicensingTranscriptsFor('xcel').length)
    expect(screen.getByText('Showing 8 Results')).toBeTruthy()
    expect(screen.getByTestId('transcript-download-link')).toBeTruthy()
    const oh = cards.find((c) => c.textContent?.includes('Life · Ohio'))!
    expect(oh.getAttribute('data-certificate-status')).toBe('ready')
    // The program first, then the record on two lines, then the status, with the link last (2026-12-01, the afternoon).
    expect(oh.textContent).toBe('Life & Health Pre-License CourseLife · Ohio · 20 hrsCompleted 12/4/2025 · 88%Ready· Until 6/2/2026 · 22 daysView Certificate')
    expect(within(oh).getByTestId('transcript-program-link').textContent).toBe('Life & Health Pre-License Course')
    const none = cards.find((c) => c.getAttribute('data-certificate-status') === 'none-issued')!
    expect(none.textContent?.endsWith('—None Issued')).toBe(true)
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
    expect(screen.getByTestId('prelicensing-transcript-meta').textContent).toContain('Programs8')
    const table = screen.getByTestId('prelicensing-transcript-table')
    expect([...table.querySelectorAll('thead th')].map((th) => th.textContent)).toEqual(['Program', 'License Line', 'State', 'Hours', 'Completed', 'Final Score', 'Certificate Status', 'Certificate'])
    expect(table.querySelectorAll('tbody tr').length).toBe(prelicensingTranscriptsFor('xcel').length)
    const text = table.textContent ?? ''
    for (const s of ['Ready · Valid until 10/4/2028', 'Expired 4/18/2026', 'Action Required', 'None Issued', 'Ready · No Expiration', 'Issued']) expect(text).toContain(s)
    expect(text).not.toContain('Not required')
    // Newest first, as the page sorts by default.
    expect(table.querySelector('tbody tr td:nth-of-type(4)')?.textContent).toBe('3/2/2026')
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

  it('says so for a row with no certificate, and for an unknown id', () => {
    renderPrint('t-xcel-pl-ga-lh') // Address required: not released yet
    expect(screen.getByTestId('certificate-print-none').textContent).toContain('no certificate to show')
    cleanup()
    renderPrint('nope')
    expect(screen.getByTestId('certificate-print-none').textContent).toContain('No certificate was found')
  })
})

describe('the action box (2026-11-30) — the course sheet’s deadline box, for a certificate', () => {
  it('boxes Address required in amber with the address action inside, and says what the state needs', () => {
    renderSection()
    fireEvent.click(rowFor('Life & Health Pre-License Course', 'Georgia'))
    const dialog = screen.getByRole('dialog')
    const box = within(dialog).getByTestId('certificate-action-box')
    expect(box.getAttribute('data-tier')).toBe('soon')
    expect(box.textContent).toContain('Home address required')
    expect(box.textContent).toContain('Georgia releases your certificate once a home address is on file.')
    expect(within(box).getByRole('button', { name: 'Add Home Address' })).toBeTruthy()
    // No sentence under the facts when the box says it, and no footer.
    expect(within(dialog).queryByTestId('certificate-sheet-status')).toBeNull()
    expect(dialog.querySelector('footer')).toBeNull()
  })

  it('draws no box on Ready, an unregulated state or None Issued', () => {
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
