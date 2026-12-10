import type { CSSProperties } from 'react'
import { AngleRightRegular, CircleCheckSolid, FileCertificateLight, LockRegular } from '@/icons'
import { COMPASS_BUTTON } from './compassButton'

/**
 * THE COURSE EXAM'S COVER PAGE — 2026-12-01,
 * `feat/atlas-affidavit-stages`.
 *
 * The page a learner lands on when they reach the Certification Exam, and
 * the thing the pre-exam affidavit actually gates. It is NEW: the journey's
 * "Certification Exam" row has never had a destination, so the affidavit had
 * nowhere to stand between the learner and the exam, and "she is blocked
 * again next time" had nothing to block.
 *
 * ⚠ TWO MODES, ONE PAGE.
 *   · `gate` — the exam has not been opened. Start Exam opens Colorado's
 *     Pre-Exam Attestation (`CO_EXAM`); the attestation is what unlocks it.
 *     NOTHING IS REMEMBERED: closing the attestation, or leaving this page,
 *     leaves her at the gate, and the next arrival asks again. That is the
 *     product's rule, not a shortcut — the attestation is about THIS sitting
 *     of the exam.
 *   · `open` — an attempt is running and there is no result yet. No gate: she
 *     already attested to get in. Submitting is what produces the pass
 *     status and the grade, and it is the step that hands her to the
 *     post-exam affidavit.
 *
 * ⚠ NO EXAM FIGURES ON THIS PAGE, deliberately. A cover would normally carry
 * the question count, the time limit, the passing score and the attempts
 * left; nothing in the fixtures holds the COURSE exam's, and inventing four
 * numbers for a compliance review is how `nyProducerRequirements`' invented
 * figures came to be quoted back as fact. They are named in the dev handoff
 * as the thing to supply.
 *
 * ⚠ THE COPY IS A PROPOSAL, like the button labels on the Home. Nothing here
 * is drawn from an affidavit document — those are rendered verbatim by
 * `AffidavitModalV2` and are not retyped anywhere.
 */
export function CompassExamCover({
  courseTitle,
  stateName,
  mode,
  postAffidavit = true,
  onStart,
  onSubmit,
  onBack,
}: {
  courseTitle: string
  /** The jurisdiction, from the course path — "Colorado". */
  stateName?: string
  mode: 'gate' | 'open'
  /** Whether this state also asks for a document AFTER the exam — the
   *  closing sentence is drawn only when it does. */
  postAffidavit?: boolean
  /** `gate` only: opens the pre-exam attestation. */
  onStart?: () => void
  /** `open` only: submits the attempt. */
  onSubmit?: () => void
  /** Back to Home. At the gate this is "leaving", and she is blocked again
   *  next time — see the header. */
  onBack?: () => void
}) {
  const gated = mode === 'gate'
  return (
    <section aria-label="Certification Exam" style={PAGE}>
      <button type="button" onClick={onBack} disabled={!onBack} style={BACK}>
        <AngleRightRegular size={11} aria-hidden style={{ transform: 'rotate(180deg)' }} />
        Back to course home
      </button>
      <div style={CARD}>
        <p style={EYEBROW}>{courseTitle}</p>
        <h2 style={TITLE}>Certification Exam</h2>
        <p style={BODY}>
          {gated
            ? 'This is the exam that completes your coursework. Take it in one sitting, on your own, with no course material or help from anyone.'
            : 'Your attempt is open. Finish every question, then submit — your answers are not recorded until you do.'}
        </p>
        {gated ? (
          /* THE GATE ITSELF. The attestation is named, not summarised: what
             it says is the document's, and the document is rendered whole by
             the affidavit modal. */
          <div style={NOTICE}>
            <span aria-hidden style={{ display: 'inline-flex', color: 'var(--color-warning-700)' }}>
              <LockRegular size={14} />
            </span>
            <span>
              <strong style={{ fontWeight: 600 }}>
                {stateName ?? 'Your state'} requires an attestation before this exam.
              </strong>{' '}
              Start Exam opens it. You cannot begin until it is signed, and it is asked again each time
              you come back to this page.
            </span>
          </div>
        ) : (
          <div style={{ ...NOTICE, borderColor: 'var(--color-primary-200)' }}>
            <span aria-hidden style={{ display: 'inline-flex', color: 'var(--color-compass-page-button)' }}>
              <CircleCheckSolid size={14} />
            </span>
            <span>
              <strong style={{ fontWeight: 600 }}>Attestation signed.</strong> It covers this sitting of the
              exam only.
            </span>
          </div>
        )}
        {gated ? (
          /* ⚠ NO `data-cta-id` ON EITHER BUTTON, deliberately. The CTA
             catalog is what a MODERATOR may kill in a user-test run, and
             every row in it is moderator-facing vocabulary for a control a
             participant can reach. This page is behind a design flag on one
             branch; a row here would be a line on the session sheet for a
             screen most runs cannot get to. Adding one is two lines when the
             cover goes to a test — a row in `testableCtas.ts` and the
             attribute back on the button. */
          <button
            type="button"
            className="cre-compass-primary cre-compass-btn-primary"
            onClick={onStart}
            disabled={!onStart}
            style={COMPASS_BUTTON}
          >
            Start Exam
          </button>
        ) : (
          <button
            type="button"
            className="cre-compass-primary cre-compass-btn-primary"
            onClick={onSubmit}
            disabled={!onSubmit}
            style={COMPASS_BUTTON}
          >
            Submit Exam
          </button>
        )}
        {/* What happens next, so the affidavit after the exam is not a
            surprise — the same two-affidavit story the Home's Step 1 tells.

            ⚠ ONLY WHERE THERE IS ONE (2026-12-03). Florida and Pennsylvania
            gate the exam door and ask for nothing after it; promising a
            second document that never arrives is worse than saying nothing,
            because the learner then waits for it. */}
        {postAffidavit ? (
          <p style={NEXT}>
            <span aria-hidden style={{ display: 'inline-flex', color: 'var(--color-neutral-700)' }}>
              <FileCertificateLight size={13} />
            </span>
            After you submit, {stateName ?? 'your state'} asks for one more affidavit before your results and
            your certificate.
          </p>
        ) : null}
      </div>
    </section>
  )
}

const PAGE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 20,
  alignItems: 'flex-start',
  width: '100%',
}

const BACK: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: 0,
  border: 'none',
  background: 'none',
  cursor: 'pointer',
  fontFamily: 'var(--font-body)',
  fontSize: 12,
  fontWeight: 600,
  color: 'var(--color-compass-page-button)',
}

const CARD: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: 16,
  boxSizing: 'border-box',
  width: '100%',
  maxWidth: 640,
  padding: 40,
  borderRadius: 20,
  border: '1px solid var(--color-primary-200)',
  background: 'var(--color-fixed-light)',
}

const EYEBROW: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 10,
  fontWeight: 600,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: 'var(--color-neutral-700)',
}

const TITLE: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-heading-serif)',
  fontSize: 26,
  lineHeight: '32px',
  fontWeight: 500,
  color: 'var(--color-text-primary)',
}

const BODY: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  lineHeight: '20px',
  color: 'var(--color-text-secondary)',
}

const NOTICE: CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: 10,
  boxSizing: 'border-box',
  width: '100%',
  padding: 16,
  borderRadius: 12,
  border: '1px solid var(--color-warning-300)',
  background: 'var(--color-atlas-tan-100)',
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  lineHeight: '19px',
  color: 'var(--color-text-primary)',
}

const NEXT: CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: 8,
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 12,
  lineHeight: '18px',
  color: 'var(--color-neutral-700)',
}
