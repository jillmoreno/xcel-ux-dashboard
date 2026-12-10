import { useState, type CSSProperties } from 'react'
import { Modal } from '@/components/ui/Modal'
import { X } from '@/icons'
import './surveyMockModal.css'

/**
 * A MOCK OF THE END-OF-COURSE SURVEY'S FIRST PAGE — 2026-12-08, Afsana
 * (`feat/atlas-survey-notification`): "if a user clicks on the take the
 * survey, show a pop up that mocks a brief qualtrics survey, but only show
 * the first page for the survey."
 *
 * Opened by E's bell row (`SURVEY_NOTIFICATION_ID` in `AtlasNotificationsMenu`).
 * Drawn in the shape a Qualtrics survey takes — a thin progress bar, one
 * question per block, radio rows, a 0–10 scale, the arrow button bottom
 * right — in Atlas's own tokens. No vendor logo.
 *
 * ⚠ ONE PAGE ONLY. The answers are kept on screen and go nowhere; the arrow
 * button ends the mock (closes the pop-up), because there is no page two.
 */
const SATISFACTION = [
  'Extremely satisfied',
  'Somewhat satisfied',
  'Neither satisfied nor dissatisfied',
  'Somewhat dissatisfied',
  'Extremely dissatisfied',
]

export function SurveyMockModal({ open, onClose, courseTitle }: { open: boolean; onClose: () => void; courseTitle: string }) {
  const [satisfaction, setSatisfaction] = useState<string | null>(null)
  const [recommend, setRecommend] = useState<number | null>(null)

  return (
    <Modal open={open} onClose={onClose} title="Course survey" width={640} hideChrome top={96}>
      <div data-survey="qualtrics-mock" style={{ position: 'relative', display: 'flex', flexDirection: 'column' }}>
        {/* THE HEADER IS THE AFFIDAVIT'S (2026-12-08, Afsana: "reference the
            design used for the affidavits header") — the house style of
            `AffidavitModalV2` (`.aff2-modal.is-house .aff2-head`): white, 30px
            in from the top and sides, a serif title at 400 20/28 in the house
            ink, and the round borderless close in the hint grey that greys
            in on hover. */}
        <header style={HEAD}>
          <h2 style={HEAD_TITLE}>Course Survey</h2>
          <button type="button" aria-label="Close survey" onClick={onClose} className="cre-survey-close" style={CLOSE}>
            <X size={18} aria-hidden />
          </button>
        </header>

        <div style={{ padding: '8px 30px 32px', display: 'flex', flexDirection: 'column', gap: 28 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <p style={{ ...BODY, margin: 0, fontSize: 14, lineHeight: '20px', color: 'var(--color-aff-hint)' }}>
              Thanks for finishing <span style={{ fontWeight: 600, color: 'var(--color-aff-house-ink)' }}>{courseTitle}</span>. This takes about 2 minutes.
            </p>
            {/* The progress bar, under the header as the affidavit's is — page 1 of 3. */}
            <div aria-label="Survey progress: page 1 of 3" role="img" style={{ height: 6, borderRadius: 3, background: 'var(--color-aff-chip)', overflow: 'hidden' }}>
              <div style={{ width: '33%', height: '100%', background: 'var(--color-aff-cta)' }} />
            </div>
          </div>

          <fieldset style={FIELDSET}>
            <legend style={QUESTION}>Overall, how satisfied were you with this course?</legend>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {SATISFACTION.map((opt) => {
                const on = satisfaction === opt
                return (
                  <label key={opt} style={{ ...CHOICE, ...(on ? CHOICE_ON : null) }}>
                    <input
                      type="radio"
                      name="survey-satisfaction"
                      value={opt}
                      checked={on}
                      onChange={() => setSatisfaction(opt)}
                      style={{ accentColor: 'var(--color-primary-500)', margin: 0 }}
                    />
                    {opt}
                  </label>
                )
              })}
            </div>
          </fieldset>

          <fieldset style={FIELDSET}>
            <legend style={QUESTION}>How likely are you to recommend XCEL Solutions to a friend or colleague?</legend>
            <div role="radiogroup" aria-label="0 is not at all likely, 10 is extremely likely" style={{ display: 'grid', gridTemplateColumns: 'repeat(11, minmax(0, 1fr))', gap: 4 }}>
              {Array.from({ length: 11 }, (_, i) => {
                const on = recommend === i
                return (
                  <button
                    key={i}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setRecommend(i)}
                    style={{ ...SCALE, ...(on ? SCALE_ON : null) }}
                  >
                    {i}
                  </button>
                )
              })}
            </div>
            <div style={{ ...BODY, display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 6 }}>
              <span>Not at all likely</span>
              <span>Extremely likely</span>
            </div>
          </fieldset>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            {/* ⚠ ENDS THE MOCK — there is no page two. */}
            <button type="button" aria-label="Next page" onClick={onClose} className="cre-compass-primary cre-compass-btn-primary" style={NEXT}>
              →
            </button>
          </div>
        </div>
        <p style={{ ...BODY, margin: 0, padding: '10px 0 14px', textAlign: 'center', fontSize: 11, color: 'var(--color-text-secondary)', borderTop: '1px solid var(--color-neutral-100)' }}>
          Powered by Qualtrics
        </p>
      </div>
    </Modal>
  )
}

const BODY: CSSProperties = { fontFamily: 'var(--font-body)' }
const FIELDSET: CSSProperties = { border: 0, margin: 0, padding: 0, minWidth: 0 }
const QUESTION: CSSProperties = {
  ...BODY,
  padding: 0,
  marginBottom: 12,
  fontSize: 16,
  lineHeight: '22px',
  fontWeight: 600,
  color: 'var(--color-text-primary)',
}
const CHOICE: CSSProperties = {
  ...BODY,
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  padding: '10px 14px',
  borderRadius: 4,
  border: '1px solid var(--color-neutral-100)',
  background: 'var(--color-neutral-50)',
  fontSize: 14,
  color: 'var(--color-text-primary)',
  cursor: 'pointer',
}
const CHOICE_ON: CSSProperties = { borderColor: 'var(--color-primary-500)', background: 'var(--color-surface-card)' }
const SCALE: CSSProperties = {
  ...BODY,
  height: 40,
  borderRadius: 4,
  border: '1px solid var(--color-neutral-100)',
  background: 'var(--color-neutral-50)',
  fontSize: 14,
  color: 'var(--color-text-primary)',
  cursor: 'pointer',
}
const SCALE_ON: CSSProperties = { background: 'var(--color-primary-500)', borderColor: 'var(--color-primary-500)', color: 'var(--color-surface-card)', fontWeight: 600 }
const NEXT: CSSProperties = {
  ...BODY,
  minWidth: 64,
  height: 44,
  borderRadius: 4,
  border: 0,
  fontSize: 20,
  fontWeight: 700,
  cursor: 'pointer',
}
const HEAD: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 16,
  padding: '30px 30px 0',
  background: 'var(--color-fixed-light)',
}
const HEAD_TITLE: CSSProperties = {
  margin: 0,
  font: '400 20px/28px var(--font-heading-serif)',
  color: 'var(--color-aff-house-ink)',
}
/* The affidavit's close: 36 round, no border, the glyph flush with the edge
   (the target leans 9px into the padding). Hover is `.cre-survey-close` in
   `surveyMockModal.css`, since an inline style cannot carry one. */
const CLOSE: CSSProperties = {
  flexShrink: 0,
  display: 'grid',
  placeItems: 'center',
  width: 36,
  height: 36,
  marginRight: -9,
  padding: 0,
  border: 0,
  borderRadius: '50%',
  background: 'transparent',
  color: 'var(--color-aff-hint)',
  cursor: 'pointer',
}
