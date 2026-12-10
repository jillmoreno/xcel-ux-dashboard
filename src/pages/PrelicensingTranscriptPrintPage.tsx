import { useMemo, type CSSProperties } from 'react'
import { Logo } from '@/components/brand/Logo'
import { PrintDocumentShell } from '@/components/layout/PrintDocumentShell'
import { useAccount } from '@/context/AccountContext'
import { profileFor } from '@/data/accountProfileFixtures'
import { certificateStatus, certificateStatusLabel, formatTranscriptDate, prelicensingTranscriptsFor } from '@/data/transcriptFixtures'

/**
 * THE PRE-LICENSING TRANSCRIPT, PRINTED — `/print/transcript/prelicensing`, 2026-12-01. What "Download Transcript" under
 * the count on the Certificates & Transcript page opens (Jillienne, on the audit's second finding — the page's name
 * promised a transcript it no longer handed over: "option 1, build it"). A SIBLING of `TranscriptPrintPage`, which prints
 * the continuing-education list for the 2026-11-19 page and is untouched: this one prints what the PRD page shows — the
 * pre-licensing rows with the PRD's columns, the certificate's status as the cell reads it on screen — in the same print
 * shell, a new tab with no app chrome that hands off to the browser's Print → Save as PDF.
 *
 * No filter and no selection: the page has neither (they went with the 2026-11-25 cut), so the sheet is the whole
 * history, as the screen is. ⚠ NO DISCLAIMER, by the 2026-11-25 decision that removed it from the page: the page hands the
 * learner the certificate itself, and the sheet prints the certificate's status beside each row. The original's warning
 * about printing without the caveat was written for a page that did not.
 */
export function PrelicensingTranscriptPrintPage() {
  const { brand, membership } = useAccount()
  const learner = profileFor(brand, membership === 'member')
  const rows = useMemo(
    () => [...prelicensingTranscriptsFor(brand)].sort((a, b) => (a.completedDate < b.completedDate ? 1 : -1)),
    [brand],
  )
  const totalHours = rows.reduce((sum, r) => sum + (r.approvedHours ?? r.hours), 0)

  return (
    <PrintDocumentShell
      filename={`Transcript — ${learner.personal.name}.pdf`}
      heading="Pre-Licensing Transcript"
      /* THE LOGO AT THE VERY TOP (2026-12-03, Chi's changes table). The brand's own lockup through `Logo`, which reads
         the active brand from `AccountContext` — not an image path written in here, so a second brand's transcript
         carries its own mark with no change to this page. */
      brandMark={<Logo height={28} />}
      closeTo="/dashboard-rebrand?section=certificates"
    >
      <div style={metaStyle} data-testid="prelicensing-transcript-meta">
        <p style={metaLineStyle}>
          <span style={metaLabelStyle}>Learner</span>
          {learner.personal.name}
        </p>
        <p style={metaLineStyle}>
          <span style={metaLabelStyle}>Programs</span>
          {rows.length}
        </p>
        <p style={metaLineStyle}>
          <span style={metaLabelStyle}>Total hours</span>
          {totalHours}
        </p>
      </div>

      {rows.length === 0 ? (
        <p style={emptyStyle}>No completed programs yet.</p>
      ) : (
        <table style={tableStyle} data-testid="prelicensing-transcript-table">
          <thead>
            <tr>
              {COLUMNS.map((label, i) => (
                <th key={label} scope="col" style={{ ...headerCellStyle, ...(NUMERIC.has(i) ? { textAlign: 'right' } : null) }}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <th scope="row" style={{ ...bodyCellStyle, fontWeight: 600 }}>
                  {row.title}
                </th>
                <td style={bodyCellStyle}>{row.licenseLine ?? row.profession}</td>
                <td style={bodyCellStyle}>{row.state}</td>
                <td style={{ ...bodyCellStyle, ...numericStyle }}>{row.approvedHours ?? row.hours}</td>
                <td style={bodyCellStyle}>{formatTranscriptDate(row.completedDate)}</td>
                <td style={{ ...bodyCellStyle, ...numericStyle }}>{row.score != null ? `${row.score}%` : '—'}</td>
                <td style={bodyCellStyle}>{certificateStatusLabel(row)}</td>
                <td style={bodyCellStyle}>{certificateWord(row)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={3} style={footCellStyle}>
                Total hours
              </th>
              <td style={{ ...footCellStyle, ...numericStyle }}>{totalHours}</td>
              <td style={footCellStyle} colSpan={4} />
            </tr>
          </tfoot>
        </table>
      )}

      {/* THE GENERATION STAMP (2026-12-03, Chi's changes table: "Line at the very bottom: 'This transcript was generated
          on [date] at [time] PT'"). ⚠ REAL WALL-CLOCK TIME, deliberately — the one thing on this page that is not the
          fixture day. `FIXTURE_TODAY` governs what the rows SAY (so the Demo bar's day control cannot move the statuses
          out from under them); when the sheet was printed is a fact about the printing, and a frozen stamp would be a
          lie on a document a learner keeps. PT is the PRD's zone and is named in the line, so it is read in PT rather
          than wherever the browser happens to sit. */}
      <p style={generatedStyle} data-testid="prelicensing-transcript-generated">
        {generatedLine()}
      </p>
    </PrintDocumentShell>
  )
}

/**
 * "This transcript was generated on 12/3/2026 at 2:15 pm PT".
 *
 * The meridiem is lower-cased off `Intl`'s "PM": this is small print at the foot of a document, and "PM PT" sets two
 * shouted abbreviations against each other where only the zone needs the emphasis.
 */
function generatedLine(now: Date = new Date()): string {
  const day = new Intl.DateTimeFormat('en-US', { timeZone: PACIFIC, month: 'numeric', day: 'numeric', year: 'numeric' }).format(now)
  const time = new Intl.DateTimeFormat('en-US', { timeZone: PACIFIC, hour: 'numeric', minute: '2-digit' }).format(now)
  return `This transcript was generated on ${day} at ${time.replace(/\s*(AM|PM)$/, (_, m) => ` ${m.toLowerCase()}`)} PT`
}
const PACIFIC = 'America/Los_Angeles'

/* The Certificate column in print (2026-12-01): a word for the link the screen draws — "Issued" where a document exists,
   "None Issued" where none was, nothing where it is still owed. */
function certificateWord(row: Parameters<typeof certificateStatus>[0]): string {
  const status = certificateStatus(row)
  if (status === 'valid' || status === 'expired') return 'Issued'
  if (status === 'none-issued') return 'None Issued'
  return ''
}

/* The PRD's columns, as the page draws them. */
const COLUMNS = ['Program', 'License Line', 'State', 'Hours', 'Completed', 'Final Score', 'Certificate Status', 'Certificate'] as const
const NUMERIC = new Set([3, 5])

/* The transcript print's own styles, by value (`TranscriptPrintPage.tsx`, 2026-11-02). */
const metaStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
  gap: '4px 24px',
  marginBottom: 20,
}
const metaLineStyle: CSSProperties = {
  margin: 0,
  display: 'flex',
  gap: 8,
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  lineHeight: '20px',
  color: 'var(--color-text-primary)',
}
const metaLabelStyle: CSSProperties = { color: 'var(--color-text-secondary)' }
const emptyStyle: CSSProperties = { margin: 0, fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--color-text-secondary)' }
const tableStyle: CSSProperties = { width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--font-body)' }
const headerCellStyle: CSSProperties = {
  padding: '8px 12px 8px 0',
  borderBottom: '2px solid var(--color-neutral-500)',
  color: 'var(--color-neutral-dark)',
  fontSize: 11,
  fontWeight: 600,
  lineHeight: '16px',
  textAlign: 'left',
}
const bodyCellStyle: CSSProperties = {
  padding: '8px 12px 8px 0',
  borderBottom: '1px solid var(--color-neutral-light)',
  color: 'var(--color-neutral-dark)',
  fontSize: 11,
  fontWeight: 400,
  lineHeight: '16px',
  textAlign: 'left',
  verticalAlign: 'top',
}
const numericStyle: CSSProperties = { textAlign: 'right', fontVariantNumeric: 'tabular-nums' }
const generatedStyle: CSSProperties = {
  margin: '24px 0 0',
  fontFamily: 'var(--font-body)',
  fontSize: 10,
  lineHeight: '16px',
  color: 'var(--color-text-secondary)',
}
const footCellStyle: CSSProperties = {
  padding: '10px 12px 0 0',
  color: 'var(--color-text-primary)',
  fontSize: 11,
  fontWeight: 700,
  lineHeight: '16px',
  textAlign: 'left',
}
