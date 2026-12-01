import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import { FEATURE_FLAGS, FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { LearningPathsPanelProvider } from '@/components/learning/LearningPathsPanelContext'
import { JumpBackInPanelProvider } from '@/components/dashboard/JumpBackInPanelContext'
import { PlatformShell } from '@/components/layout/PlatformShell'
import { CertificatePrintPage } from '@/pages/CertificatePrintPage'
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
/* The row's own actions (2026-11-25) — behind the design bar's row control since 2026-11-30, whose default is the sheet. */
const INLINE = 'ff=transcripts-row-sheet:inline'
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
    expect(headers).toEqual(['Program', 'License Line', 'State', 'Hours', 'Completed', 'Final Score', 'Certificate', 'Open details'])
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
    expect([...statuses].sort()).toEqual(['address-required', 'expired', 'none-issued', 'not-required', 'ready', 'voided'])
  })

  it('draws each status in the Certificate cell, with its action, on the Inline row', () => {
    renderSection(`section=certificates&${INLINE}`)
    // Ready, with an expiry — Florida's four years from 10/4/2024.
    const fl = rowFor('Life & Health Pre-License Course', 'Florida')
    expect(fl.getAttribute('data-certificate-status')).toBe('ready')
    expect(fl.textContent).toContain('Valid until 10/4/2028')
    expect(within(fl).getByRole('button', { name: /Download certificate/ })).toBeTruthy()
    // Ready, no expiry — New York.
    const ny = rowFor('Life, Accident & Health Pre-License Course', 'New York')
    expect(ny.getAttribute('data-certificate-status')).toBe('ready')
    expect(ny.textContent).toContain('No Expiration')
    // Expired — Ohio Health, 180 days from 10/20/2025 is 4/18/2026, before the fixture's 5/11/2026. Still downloadable.
    const ohHealth = bodyRows().find((r) => r.querySelectorAll('td')[0].textContent === 'Health' && r.querySelectorAll('td')[1].textContent === 'Ohio')!
    expect(ohHealth.getAttribute('data-certificate-status')).toBe('expired')
    expect(ohHealth.textContent).toContain('Expired 4/18/2026')
    expect(ohHealth.textContent).toContain('Retake the course to sit the exam')
    expect(within(ohHealth).getByRole('button', { name: /Download certificate/ })).toBeTruthy()
    // Not required — Texas is unregulated; the certificate of completion, which never lapses (2026-11-30).
    const tx = rowFor('Property & Casualty Pre-License Course', 'Texas')
    expect(tx.getAttribute('data-certificate-status')).toBe('not-required')
    expect(tx.textContent).toContain('No Expiration')
    expect(tx.textContent).not.toContain('Not required')
    expect(within(tx).getByRole('button', { name: /Download certificate/ })).toBeTruthy()
    // Address required — Georgia, no home address on file.
    const ga = rowFor('Life & Health Pre-License Course', 'Georgia')
    expect(ga.getAttribute('data-certificate-status')).toBe('address-required')
    expect(within(ga).getByTestId('transcript-add-address').textContent).toBe('Add your home address')
    // Voided — the demo switch; the treatment only.
    const voided = rowFor('Property & Casualty Pre-License Course', 'Florida')
    expect(voided.getAttribute('data-certificate-status')).toBe('voided')
    expect(voided.textContent).toContain('Voided')
  })

  it('is the Ohio pair — one course, two licence lines, two rows, two completion dates (PRD §3a field 3)', () => {
    const ohio = prelicensingTranscriptsFor('xcel').filter((r) => r.state === 'Ohio')
    expect(ohio.map((r) => r.licenseLine).sort()).toEqual(['Health', 'Life'])
    expect(new Set(ohio.map((r) => r.completedDate)).size).toBe(2)
  })

  it('derives from the fixture day, not the wall clock', () => {
    const ohLife = prelicensingTranscriptsFor('xcel').find((r) => r.id === 't-xcel-pl-oh-life')!
    expect(certificateStatus(ohLife, FIXTURE_TODAY)).toBe('ready')
    // Pushed past 7/14/2026 it expires; the default argument is FIXTURE_TODAY.
    expect(certificateStatus(ohLife, new Date(2026, 6, 15))).toBe('expired')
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

  it('shows the status only in the Certificate cell — no button, no sentence', () => {
    renderSection()
    const tx = rowFor('Property & Casualty Pre-License Course', 'Texas')
    expect(tx.querySelectorAll('td')[5].textContent).toBe('View CertificateNo Expiration') // an unregulated state's certificate of completion
    expect(within(tx).getByTestId('transcript-view-certificate').getAttribute('href')).toBe('/print/certificate/t-xcel-pl-tx-pc')
    const ga = rowFor('Life & Health Pre-License Course', 'Georgia')
    expect(ga.querySelectorAll('td')[5].textContent).toBe('Action Required')
    // Voided, with the day it was voided under it (2026-11-30).
    const voided = rowFor('Property & Casualty Pre-License Course', 'Florida')
    expect(voided.querySelectorAll('td')[5].textContent).toBe('Voided3/15/2026')
    // None Issued (2026-12-01): the word in the row's ink with the document-and-x glyph, no link.
    const none = rowFor('Life & Health Pre-License Course', 'Indiana')
    expect(none.getAttribute('data-certificate-status')).toBe('none-issued')
    expect(none.querySelectorAll('td')[5].textContent).toBe('None Issued')
    expect(none.querySelectorAll('td')[5].querySelector('svg')).toBeTruthy()
    expect(within(none).queryByTestId('transcript-view-certificate')).toBeNull()
    expect(within(ga).queryByTestId('transcript-add-address')).toBeNull()
    // Where there is a certificate: a View Certificate link over the date as small text (2026-11-30), no button.
    const fl = rowFor('Life & Health Pre-License Course', 'Florida')
    const view = within(fl).getByTestId('transcript-view-certificate')
    expect(view.textContent).toBe('View Certificate')
    expect(view.getAttribute('href')).toBe('/print/certificate/t-xcel-pl-fl-lh')
    expect(view.getAttribute('target')).toBe('_blank')
    expect(fl.querySelectorAll('td')[5].textContent).toBe('View CertificateValid until 10/4/2028')
    expect(within(fl).queryByRole('button', { name: /Download certificate/ })).toBeNull()
    const oh = bodyRows().find((r) => r.querySelectorAll('td')[0].textContent === 'Health' && r.querySelectorAll('td')[1].textContent === 'Ohio')!
    expect(oh.querySelectorAll('td')[5].textContent).toBe('View CertificateExpired 4/18/2026')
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
    for (const s of ['License line', 'Florida', 'Hours40', 'Final score92%', 'CertificateValid until 10/4/2028']) expect(facts).toContain(s)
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
    expect(buttonsFor('Property & Casualty Pre-License Course', 'Florida')).toEqual([]) // voided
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

  it('on Inline, draws no sheet, no chevron, and the row is not a target', () => {
    renderSection(`section=certificates&${INLINE}`)
    const row = rowFor('Life & Health Pre-License Course', 'Florida')
    expect(row.className).not.toContain('cre-gift-table-row')
    expect(row.getAttribute('tabindex')).toBeNull()
    expect(screen.queryByText('Open details')).toBeNull()
    fireEvent.click(row)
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

  it('draws no certificate where there is none — Address required, Voided — and none on the plain sheet', () => {
    renderSection('section=certificates&ff=transcripts-row-sheet:certificate')
    for (const [title, state] of [
      ['Life & Health Pre-License Course', 'Georgia'],
      ['Property & Casualty Pre-License Course', 'Florida'],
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

  it('draws no box on Ready, Not required or Voided', () => {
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
