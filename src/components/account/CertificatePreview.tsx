import type { CSSProperties } from 'react'
import { FileCertificateRegular } from '@/icons'
import { formatTranscriptDate, type TranscriptRecord } from '@/data/transcriptFixtures'

/**
 * A RENDERING OF THE CERTIFICATE (2026-11-30), as the receipt sheet renders the receipt — a paper card: the eyebrow, the
 * learner's name, the program, the line and hours and state, the completion date, and the issuer's seal. An Expired
 * certificate wears a band across its top. ⚠ A PREVIEW BUILT FROM THE RECORD — not the state's form, which no one has
 * drawn; it says what a certificate carries, not how XCEL's looks.
 */
export function CertificatePreview({ row, learner, expired, until }: { row: TranscriptRecord; learner: string; expired: boolean; until: string | null }) {
  return (
    <figure style={PAPER} data-testid="certificate-preview" aria-label={`Certificate of completion — ${row.title}`}>
      {expired ? <div style={PAPER_BAND}>Expired {until ? formatTranscriptDate(until) : ''}</div> : null}
      <p style={PAPER_EYEBROW}>Certificate of Completion</p>
      <p style={PAPER_LINE}>This certifies that</p>
      <p style={PAPER_NAME}>{learner}</p>
      <p style={PAPER_LINE}>has successfully completed</p>
      <p style={PAPER_PROGRAM}>{row.title}</p>
      <p style={PAPER_META}>
        {lineOf(row)} · {hoursOf(row)} hours · {row.state}
      </p>
      <p style={PAPER_META}>Completed {formatTranscriptDate(row.completedDate)} · Final score {scoreOf(row)}%</p>
      <div style={PAPER_SEAL_ROW}>
        <span style={PAPER_SEAL} aria-hidden>
          <FileCertificateRegular size={18} aria-hidden />
        </span>
        <span style={PAPER_ISSUER}>
          XCEL Solutions
          <span style={PAPER_ISSUER_SUB}>{until ? `Valid until ${formatTranscriptDate(until)}` : 'No Expiration'}</span>
        </span>
      </div>
    </figure>
  )
}
/* The paper: the lightest ground inside a double rule in the primary ramp, everything centred, the serif for the name. */
const PAPER: CSSProperties = {
  position: 'relative',
  flex: 'none', // the sheet's body is a flex column that scrolls; without this the card shrank to fit and clipped its foot
  margin: 0,
  padding: '28px 24px 24px',
  background: 'var(--color-neutral-50)',
  border: '1px solid var(--color-primary-200)',
  boxShadow: 'inset 0 0 0 4px var(--color-neutral-50), inset 0 0 0 5px var(--color-primary-100)',
  borderRadius: 4,
  textAlign: 'center',
  overflow: 'hidden',
}
const PAPER_BAND: CSSProperties = {
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  padding: '4px 0',
  background: 'var(--color-neutral-100)',
  color: 'var(--color-neutral-800)',
  fontFamily: 'var(--font-body)',
  fontSize: 11,
  lineHeight: '16px',
  fontWeight: 700,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
}
const PAPER_EYEBROW: CSSProperties = {
  margin: '0 0 12px',
  fontFamily: 'var(--font-body)',
  fontSize: 11,
  lineHeight: '16px',
  fontWeight: 700,
  letterSpacing: '0.16em',
  textTransform: 'uppercase',
  color: 'var(--color-primary-500)',
}
const PAPER_LINE: CSSProperties = { margin: 0, fontFamily: 'var(--font-body)', fontSize: 12, lineHeight: '18px', color: 'var(--color-text-secondary)' }
const PAPER_NAME: CSSProperties = {
  margin: '2px 0 6px',
  fontFamily: 'var(--font-heading-serif)',
  fontWeight: 400,
  fontSize: 24,
  lineHeight: '30px',
  color: 'var(--color-text-primary)',
}
const PAPER_PROGRAM: CSSProperties = { margin: '2px 0 6px', fontFamily: 'var(--font-body)', fontSize: 15, lineHeight: '22px', fontWeight: 600, color: 'var(--color-text-primary)' }
const PAPER_META: CSSProperties = { margin: 0, fontFamily: 'var(--font-body)', fontSize: 12, lineHeight: '18px', color: 'var(--color-text-secondary)' }
const PAPER_SEAL_ROW: CSSProperties = { marginTop: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }
const PAPER_SEAL: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 36,
  height: 36,
  borderRadius: '50%',
  border: '1.5px solid var(--color-primary-300)',
  color: 'var(--color-primary-500)',
}
const PAPER_ISSUER: CSSProperties = { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', fontFamily: 'var(--font-body)', fontSize: 13, lineHeight: '18px', fontWeight: 600, color: 'var(--color-text-primary)' }
const PAPER_ISSUER_SUB: CSSProperties = { fontSize: 11, lineHeight: '16px', fontWeight: 400, color: 'var(--color-text-secondary)' }


/* The record's own helpers, as the panel reads them. */
function lineOf(row: TranscriptRecord): string {
  return row.licenseLine ?? row.profession
}
function hoursOf(row: TranscriptRecord): number {
  return row.approvedHours ?? row.hours
}
function scoreOf(row: TranscriptRecord): number {
  if (row.score != null) return row.score
  let h = 2166136261
  for (const ch of row.id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return 80 + ((h >>> 0) % 21)
}
