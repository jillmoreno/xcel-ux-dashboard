import { useState, type CSSProperties } from 'react'
import { Modal } from '@/components/ui/Modal'
import { X } from '@/icons'
import { isEarlySurvey, type SurveyMoment } from '@/data/surveyNotifications'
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
/* The EARLY COURSE survey's first page — 2026-12-10, Afsana, from the Learner
   Surveys PRD: Consumer Insights' early-course survey asks "how it's going,
   and how likely she is to finish". ⚠ PLACEHOLDER WORDING: the PRD links the
   post-course and post-exam questionnaires but not this one, so these two
   questions say what it asks, not Consumer Insights' own words. */
const GOING = ['Very well', 'Somewhat well', 'Neither well nor poorly', 'Somewhat poorly', 'Very poorly']
const FINISH = [
  'Extremely likely',
  'Somewhat likely',
  'Neither likely nor unlikely',
  'Somewhat unlikely',
  'Extremely unlikely',
]

const SATISFACTION = [
  'Extremely satisfied',
  'Somewhat satisfied',
  'Neither satisfied nor dissatisfied',
  'Somewhat dissatisfied',
  'Extremely dissatisfied',
]

export function SurveyMockModal({
  open,
  onClose,
  courseTitle,
  moment = 'post-course',
}: {
  open: boolean
  onClose: () => void
  courseTitle: string
  /** Which survey (`atlas-survey-moment`) — the early one asks two other
   *  questions, and is shorter. */
  moment?: SurveyMoment
}) {
  return (
    <Modal open={open} onClose={onClose} title="Course survey" width={640} hideChrome top={96}>
      <SurveyMockContent onClose={onClose} courseTitle={courseTitle} moment={moment} />
    </Modal>
  )
}

/** The survey itself — header, questions, the arrow, Powered by Qualtrics.
 *  (The Feedback tab shared it from 2026-12-10 until 2026-12-11, when it took
 *  Qualtrics' own feedback-tab survey instead — see `SurveyFeedbackTab`.) */
export function SurveyMockContent({
  onClose,
  courseTitle,
  moment = 'post-course',
}: {
  onClose: () => void
  courseTitle: string
  moment?: SurveyMoment
}) {
  const [satisfaction, setSatisfaction] = useState<string | null>(null)
  const [recommend, setRecommend] = useState<number | null>(null)
  const [going, setGoing] = useState<string | null>(null)
  const [finish, setFinish] = useState<string | null>(null)
  const early = isEarlySurvey(moment)

  /* ⚠ THE AFTER-COURSE SURVEY IS A PLACEHOLDER (2026-12-15, Afsana: "have it
     actually just have white fill and at the center 'Note: Qualtrics survey
     will load here via iframe'"). The real survey is Qualtrics' own page in an
     iframe, so the pop-up keeps only its header — the title and the close —
     and a white frame the iframe will fill. The drawn questions below stay
     for the early survey. */
  if (!early) {
    return (
      <div data-survey="qualtrics-placeholder" style={{ display: 'flex', flexDirection: 'column', background: 'var(--color-fixed-light)' }}>
        {/* No title (2026-12-15, Afsana: "remove the header 'Course Survey'")
            — Qualtrics' page carries its own. The close stays, top right; the
            dialog is still named "Course survey" for a screen reader, by the
            Modal's hidden title. */}
        <header style={{ ...HEAD, justifyContent: 'flex-end' }}>
          <button type="button" aria-label="Close survey" onClick={onClose} className="cre-survey-close" style={CLOSE}>
            <X size={18} aria-hidden />
          </button>
        </header>
        <div style={IFRAME_SLOT}>
          <p style={{ ...BODY, margin: 0, fontSize: 14, lineHeight: '20px', color: 'var(--color-text-secondary)', textAlign: 'center' }}>
            Note: Qualtrics survey will load here via iframe
          </p>
        </div>
      </div>
    )
  }

  return (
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
            {early ? 'You’re partway through ' : 'Thanks for finishing '}
            <span style={{ fontWeight: 600, color: 'var(--color-aff-house-ink)' }}>{courseTitle}</span>.{' '}
            {early ? 'This takes about 1 minute.' : 'This takes about 5 - 10 minutes.'}
          </p>
          {/* The progress bar, under the header as the affidavit's is — page
              1 of 3, or of 2 for the shorter early survey. */}
          <div
            aria-label={`Survey progress: page 1 of ${early ? 2 : 3}`}
            role="img"
            style={{ height: 6, borderRadius: 3, background: 'var(--color-aff-chip)', overflow: 'hidden' }}
          >
            <div style={{ width: early ? '50%' : '33%', height: '100%', background: 'var(--color-aff-cta)' }} />
          </div>
        </div>

        {early ? (
          <>
            <ChoiceQuestion
              question="How is the course going so far?"
              name="survey-going"
              options={GOING}
              value={going}
              onChange={setGoing}
            />
            <ChoiceQuestion
              question="How likely are you to finish this course?"
              name="survey-finish"
              options={FINISH}
              value={finish}
              onChange={setFinish}
            />
          </>
        ) : (
          <>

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

          </>
        )}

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
  )
}

const BODY: CSSProperties = { fontFamily: 'var(--font-body)' }
/* Where the Qualtrics iframe will sit — white, and about the height of a
   survey page, so the pop-up opens at the size it will have. */
const IFRAME_SLOT: CSSProperties = {
  display: 'grid',
  placeItems: 'center',
  minHeight: 480,
  padding: 30,
  background: 'var(--color-fixed-light)',
}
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

/** One question of radio rows — the post-course survey's satisfaction block,
 *  shared with the early survey's two. */
function ChoiceQuestion({
  question,
  name,
  options,
  value,
  onChange,
}: {
  question: string
  name: string
  options: string[]
  value: string | null
  onChange: (value: string) => void
}) {
  return (
    <fieldset style={FIELDSET}>
      <legend style={QUESTION}>{question}</legend>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {options.map((opt) => {
          const on = value === opt
          return (
            <label key={opt} style={{ ...CHOICE, ...(on ? CHOICE_ON : null) }}>
              <input
                type="radio"
                name={name}
                value={opt}
                checked={on}
                onChange={() => onChange(opt)}
                style={{ accentColor: 'var(--color-primary-500)', margin: 0 }}
              />
              {opt}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
