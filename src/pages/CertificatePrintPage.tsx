import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { PrintDocumentShell } from '@/components/layout/PrintDocumentShell'
import { CertificatePreview } from '@/components/account/CertificatePreview'
import { useAccount } from '@/context/AccountContext'
import { profileFor } from '@/data/accountProfileFixtures'
import { certificateStatus, certificateValidUntilFor, prelicensingTranscriptsFor } from '@/data/transcriptFixtures'

/**
 * THE CERTIFICATE'S PRINT VIEW — `/print/certificate/:id`, 2026-11-30. What "View Certificate" on the Certificates &
 * Transcripts row opens (Jillienne: "clicking it will open up the pdf view of the certificate"): the row's certificate,
 * rendered from the record, in the print shell the transcript uses — a new tab with no app chrome that hands off to the
 * browser's Print → Save as PDF. ⚠ A STAND-IN FOR THE DOCUMENT: there is no certificate PDF in this repo, and this is the
 * same rendering the row's sheet can show, at page size. It says what a certificate carries, not how XCEL's looks.
 *
 * Only a row whose certificate exists opens here — Ready, Expired, or an unregulated state's certificate of completion.
 * Any other id, or a row with no certificate, says so rather than printing a document that does not exist.
 */
export function CertificatePrintPage() {
  const { id } = useParams<{ id: string }>()
  const { brand, membership } = useAccount()
  const learner = useMemo(() => profileFor(brand, membership === 'member').personal.name, [brand, membership])
  const row = useMemo(() => prelicensingTranscriptsFor(brand).find((r) => r.id === id) ?? null, [brand, id])
  const status = row ? certificateStatus(row) : null
  /* Valid and Expired — the two statuses with a document. ⚠ THE UNREGULATED STATE NO LONGER PRINTS ONE (2026-12-03):
     it was `not-required` and was handed a certificate of completion; the changes table folded it into None Issued,
     which has no certificate, so Texas now falls to the "nothing to show" line below. */
  const printable = row && (status === 'valid' || status === 'expired')
  return (
    <PrintDocumentShell
      filename={row ? `Certificate — ${row.title}.pdf` : 'Certificate.pdf'}
      heading="Certificate of Completion"
      closeTo="/dashboard-rebrand?section=transcripts"
    >
      {printable ? (
        <div style={{ maxWidth: 720, margin: '0 auto' }}>
          <CertificatePreview row={row} learner={learner} expired={status === 'expired'} until={certificateValidUntilFor(row)} />
        </div>
      ) : (
        <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: '22px', color: 'var(--color-text-secondary)' }} data-testid="certificate-print-none">
          {row ? 'There is no certificate to show for this completion.' : 'No certificate was found for this link.'}
        </p>
      )}
    </PrintDocumentShell>
  )
}
