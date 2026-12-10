import type { CSSProperties } from 'react'
import { CircleCheckSolid, LockRegular } from '@/icons'
import { Modal } from '@/components/ui/Modal'
import { COMPASS_BUTTON } from './compassButton'

/**
 * THE OPTIONAL END-OF-COURSE SURVEY — four ways of showing it, 2026-12-08,
 * Afsana (`feat/atlas-survey-notification`; first built on `feat/atlas-survey-variations`). Chosen by `atlas-survey-presentation`
 * on the design bar; drawn by `AtlasHomeAffidavitJourneySurvey`, the sibling of
 * Jill's `AtlasHomeAffidavitJourney`, which is untouched.
 *
 * ⚠ THE TWO FACTS EVERY VARIATION HONOURS (Afsana, 2026-12-08):
 *   1. The survey OPENS once the learner has completed the full course — the
 *      Certification Exam passed and every required affidavit signed.
 *   2. It is OPTIONAL and the certificate does NOT depend on it. Nothing here
 *      may sit in the certificate's sequence, lock it, or wait on it.
 * Jill's baseline row (`atlas-survey-required`) puts the survey above
 * Certificate Issued, in sequence — that is the arrangement these explore
 * alternatives to.
 *
 * ⚠ "Take survey" GOES NOWHERE IN THE DEMO. There is no survey to open, so the
 * button marks the survey taken on this screen — enough to see each
 * variation's after-state. A reload starts over.
 */

/** `notification` (E) draws nothing here — it lives in the bell (`surveyNotifications`). */
export type SurveyPresentation = 'jill' | 'optional-row' | 'home-card' | 'completion-prompt' | 'journey-step' | 'notification'

export const SURVEY_PRESENTATION_FLAG = 'atlas-survey-presentation'

export type SurveyProps = {
  /** The course exam and every required affidavit are done. */
  open: boolean
  /** The learner took the survey (in the demo: clicked Take survey). */
  taken: boolean
  onTake: () => void
  /** Whether this state signs an affidavit after the exam — it changes what
   *  the locked line names. */
  hasAffidavit: boolean
}

/** What the survey is waiting on, in the learner's words. */
function surveyLockedLine(hasAffidavit: boolean): string {
  return hasAffidavit
    ? 'Opens once you pass the Certification Exam and sign your affidavit'
    : 'Opens once you pass the Certification Exam'
}

const OPEN_LINE = 'About 2 minutes. Your certificate doesn’t depend on it.'
const THANKS_LINE = 'Thanks — your feedback was sent.'

/* ── A · OPTIONAL ROW, OUTSIDE THE SEQUENCE ─────────────────────────────
   Below Step 1's list, past a dashed rule, with no spine joining it to the
   rows above: in the journey's company, not in its order. Visible from the
   start so the learner knows it is coming; never a padlock, because nothing
   is being withheld from them that they owe. */
export function SurveyOptionalRow({ open, taken, onTake, hasAffidavit }: SurveyProps) {
  return (
    <div data-survey="optional-row" style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
      <span aria-hidden style={DASHED_RULE} />
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
        <span aria-hidden style={{ width: 14, flex: 'none', display: 'flex', justifyContent: 'center', paddingTop: 3 }}>
          {taken ? <CircleCheckSolid size={14} aria-hidden style={DONE_MARK} /> : <span style={open ? MARK_LIVE : MARK} />}
        </span>
        <span style={{ flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ ...TITLE, ...(open && !taken ? { color: LINK_INK } : UPCOMING) }}>Course Survey</span>
            <span style={OPTIONAL_PILL}>Optional</span>
          </span>
          <span style={SMALL}>{taken ? THANKS_LINE : open ? OPEN_LINE : surveyLockedLine(hasAffidavit)}</span>
          {open && !taken ? (
            <button type="button" className="cre-atlas-journey-link" onClick={onTake} style={TEXT_BUTTON}>
              Take survey
            </button>
          ) : null}
        </span>
      </div>
    </div>
  )
}

/* ── B · A CARD ON HOME, AFTER THE COURSE ───────────────────────────────
   Not in the journey at all. Appears the moment the course is complete and
   can be closed for good with Not now. Nothing before that — the journey is
   about what the learner has to do, and this is not that. */
export function SurveyHomeCard({
  open,
  taken,
  onTake,
  dismissed,
  onDismiss,
  courseTitle,
}: SurveyProps & { dismissed: boolean; onDismiss: () => void; courseTitle: string }) {
  if (!open || dismissed) return null
  if (taken) {
    return (
      <p data-survey="home-card" role="status" style={{ ...SMALL, display: 'flex', alignItems: 'center', gap: 6, margin: 0 }}>
        <CircleCheckSolid size={13} aria-hidden style={DONE_MARK} />
        {THANKS_LINE}
      </p>
    )
  }
  return (
    <section data-survey="home-card" aria-label="Course survey" style={CARD}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <span style={{ ...TITLE, fontSize: 14 }}>How was your course?</span>
        <span style={OPTIONAL_PILL}>Optional</span>
      </span>
      <p style={{ ...SMALL, margin: 0 }}>
        Tell us how <span style={{ fontWeight: 600 }}>{courseTitle}</span> went. {OPEN_LINE}
      </p>
      <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {/* Not now first, Take survey second (2026-12-08, Afsana) — the primary
            on the right, where C's modal also puts it. */}
        <button type="button" className="cre-compass-secondary" onClick={onDismiss} style={COMPASS_BUTTON}>
          Not now
        </button>
        <button type="button" className="cre-compass-primary cre-compass-btn-primary" onClick={onTake} style={COMPASS_BUTTON}>
          Take survey
        </button>
      </span>
    </section>
  )
}

/* ── C · ASKED WHEN THE COURSE IS COMPLETE ──────────────────────────────
   A modal the first time Home is seen with the course complete — the moment
   the last required step (the exam, or the affidavit) lands. Not now closes
   it for good; a quiet link stays under Step 1 so the survey is not lost. */
export function SurveyCompletionPrompt({
  open,
  taken,
  onTake,
  shown,
  onClose,
  courseTitle,
}: SurveyProps & { shown: boolean; onClose: () => void; courseTitle: string }) {
  return (
    <Modal open={open && !taken && shown} onClose={onClose} title="You’ve completed your course" width={460} hideHeaderDivider top={180}>
      {/* The Modal leaves the body's padding to its caller; 20 matches its header. */}
      <div data-survey="completion-prompt" style={{ display: 'flex', flexDirection: 'column', gap: 20, padding: '12px 20px 20px' }}>
        <p style={{ ...BODY, margin: 0, fontSize: 14, lineHeight: '21px', color: 'var(--color-text-primary)' }}>
          You finished <span style={{ fontWeight: 600 }}>{courseTitle}</span>. Have 2 minutes to tell us how it went?
        </p>
        <span style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <button type="button" className="cre-compass-secondary" onClick={onClose} style={COMPASS_BUTTON}>
            Not now
          </button>
          <button
            type="button"
            className="cre-compass-primary cre-compass-btn-primary"
            onClick={() => {
              onTake()
              onClose()
            }}
            style={COMPASS_BUTTON}
          >
            Take survey
          </button>
        </span>
      </div>
    </Modal>
  )
}

/** C's after-state: one line under Step 1, once the modal has been closed. */
export function SurveyQuietLink({ open, taken, onTake }: SurveyProps) {
  if (!open) return null
  return (
    <p data-survey="quiet-link" style={{ ...SMALL, margin: 0 }}>
      {taken ? (
        THANKS_LINE
      ) : (
        <>
          Optional:{' '}
          <button type="button" className="cre-atlas-journey-link" onClick={onTake} style={{ ...TEXT_BUTTON, display: 'inline' }}>
            share feedback on this course
          </button>
        </>
      )}
    </p>
  )
}

/* ── D · A STEP IN THE JOURNEY ──────────────────────────────────────────
   A row on Step 1's spine, after the Affidavit and before Certificate Issued
   — where it falls in time — marked Optional. Locked until the course is
   complete, like any row the learner cannot open yet.

   ⚠ IT DOES NOT GATE THE ROW BELOW IT. When the course completes,
   Certificate Issued takes its green check whether the survey is taken or
   not; an open survey row above a ticked certificate is the drawing that
   says the two are independent. */
export function SurveyJourneyRow({ open, taken, onTake, hasAffidavit, regulated }: SurveyProps & { regulated: boolean }) {
  const mark = taken ? (
    <CircleCheckSolid size={14} aria-hidden style={DONE_MARK} />
  ) : open ? (
    <span style={MARK_LIVE} />
  ) : regulated ? (
    <LockRegular size={12} aria-hidden style={LOCK_MARK} />
  ) : (
    <span style={MARK} />
  )
  return (
    <li data-survey="journey-step" style={{ display: 'flex', gap: 8, alignItems: 'flex-start', minHeight: 36 }}>
      <span aria-hidden style={{ width: 14, flex: 'none', alignSelf: 'stretch', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, paddingTop: 3 }}>
        {mark}
        <span style={taken ? SPINE_DONE : SPINE} />
      </span>
      <span style={{ flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2, paddingBottom: 6 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {open && !taken ? (
            <button type="button" className="cre-atlas-journey-label cre-atlas-journey-link" onClick={onTake} style={{ ...TITLE, ...TITLE_BUTTON, color: undefined }}>
              Course Survey
            </button>
          ) : (
            <span className="cre-atlas-journey-label" style={{ ...TITLE, ...UPCOMING }}>Course Survey</span>
          )}
          <span style={OPTIONAL_PILL}>Optional</span>
        </span>
        <span style={SMALL}>{taken ? THANKS_LINE : open ? OPEN_LINE : surveyLockedLine(hasAffidavit)}</span>
      </span>
    </li>
  )
}

/* ── styles — tokens only ─────────────────────────────────────────────── */
const BODY: CSSProperties = { fontFamily: 'var(--font-body)' }
const LINK_INK = 'var(--color-atlas-home-current-stop, var(--color-compass-page-button))'
const TITLE: CSSProperties = {
  ...BODY,
  fontSize: 13,
  lineHeight: '18px',
  fontWeight: 600,
  color: 'var(--color-primary-900)',
  padding: '2px 0',
}
/** A row not reached yet (or done) — the journey's own grey, regular weight. */
const UPCOMING: CSSProperties = { fontWeight: 400, color: 'var(--color-text-secondary)' }
const TITLE_BUTTON: CSSProperties = {
  background: 'none',
  border: 0,
  margin: 0,
  cursor: 'pointer',
  textAlign: 'left',
}
const SMALL: CSSProperties = { ...BODY, fontSize: 11.5, lineHeight: '16px', color: 'var(--color-text-secondary)' }
const TEXT_BUTTON: CSSProperties = {
  ...BODY,
  alignSelf: 'flex-start',
  background: 'none',
  border: 0,
  padding: '2px 0',
  margin: 0,
  cursor: 'pointer',
  fontSize: 12.5,
  fontWeight: 600,
  textAlign: 'left',
}
const OPTIONAL_PILL: CSSProperties = {
  ...BODY,
  display: 'inline-flex',
  alignItems: 'center',
  padding: '1px 7px',
  borderRadius: 999,
  border: '1px solid var(--color-border-subtle)',
  fontSize: 10.5,
  lineHeight: '14px',
  fontWeight: 600,
  color: 'var(--color-text-secondary)',
  background: 'var(--color-neutral-50)',
}
const CARD: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
  padding: 16,
  borderRadius: 9,
  border: '1px solid var(--color-primary-100)',
  background: 'var(--color-neutral-50)',
}
const DASHED_RULE: CSSProperties = { display: 'block', height: 0, borderTop: '1px dashed var(--color-border-subtle)' }
const MARK: CSSProperties = {
  width: 12,
  height: 12,
  boxSizing: 'border-box',
  borderRadius: '50%',
  border: '1.5px solid var(--color-border-subtle)',
  flex: 'none',
}
const MARK_LIVE: CSSProperties = { ...MARK, width: 14, height: 14, border: `2px solid ${LINK_INK}` }
const DONE_MARK: CSSProperties = { color: 'var(--color-success-500)', flex: 'none' }
const LOCK_MARK: CSSProperties = { width: 12, height: 12, flex: 'none', color: 'var(--color-border-subtle)' }
const SPINE: CSSProperties = { flex: '1 1 0', minHeight: 1, width: 0, borderLeft: '1.5px solid var(--color-border-subtle)' }
const SPINE_DONE: CSSProperties = { ...SPINE, borderLeftWidth: 2, borderLeftColor: 'var(--color-success-500)' }
