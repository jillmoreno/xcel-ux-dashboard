import { useEffect, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { ArrowUpRightFromSquare, X } from '@/icons'
import { useOverlayFrameBounds } from '@/utils/overlayFrameBounds'

/**
 * THE EARLY-COURSE SURVEY AS A FEEDBACK TAB — 2026-12-10, Afsana, from the
 * Learner Surveys PRD (`atlas-survey-moment: early-course-tab`): "Feedback tab
 * on the right end of the screen near the bottom. Once a user clicks on it,
 * the Qualtrics survey expands on the right end."
 *
 * The other early-course arm is a notification at 25%. This one asks nothing:
 * the tab is there while the course is under way and the learner opens it when
 * she has something to say — which also means the answers lean towards
 * learners who already do.
 *
 * ⚠ THE SURVEY IS QUALTRICS' FEEDBACK-TAB SURVEY, NOT THE POP-UP'S — 2026-12-11,
 * Afsana, from five screenshots of the one Elite runs: "build this in, however,
 * instead of Elite, state 'XCEL'". Two pages: what KIND of feedback (four
 * choices), then one free-text question worded for that kind. Drawn as the
 * vendor draws it (grey rows, a slate arrow, "Powered by Qualtrics ↗"), not in
 * the affidavit house style the pop-up uses, because that is what the learner
 * will actually see. The arrow on page two ends the mock: there is no page
 * three in the screenshots, and nothing is submitted.
 *
 * ⚠ ON THE SCREEN'S EDGE, NOT THE WINDOW'S. Portalled into a layer pinned to
 * the demo frame's screen (`useOverlayFrameBounds`, as the Modal is), so in the
 * framed demo the tab sits on the device's right edge and the panel opens over
 * the page — not over the demo and design bars. The layer lets clicks through.
 */
export function SurveyFeedbackTab() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const frame = useOverlayFrameBounds(true)
  return createPortal(
    <div style={{ ...frame, ...LAYER }}>
      {open ? (
        <section role="dialog" aria-label="Feedback survey" style={PANEL}>
          <FeedbackSurvey onClose={() => setOpen(false)} />
        </section>
      ) : (
        <button type="button" onClick={() => setOpen(true)} style={TAB}>
          Feedback
        </button>
      )}
    </div>,
    document.body,
  )
}

/** The brand the questions name — "Elite" in the survey this copies. */
const BRAND = 'XCEL'

/* Page one's four kinds, each with the page-two question Qualtrics asks for
   it. The wording is the screenshots', punctuation included (two end in a
   colon, two in a question mark). */
const KINDS = [
  { label: 'I like something', followUp: `Tell us what you liked about ${BRAND}:` },
  { label: 'I have a suggestion', followUp: `What suggestion do you have for ${BRAND}?` },
  { label: 'Something is not working', followUp: `What isn't working with ${BRAND}:` },
  { label: "I don't like something", followUp: `Please describe what you don't like on ${BRAND}:` },
] as const

function FeedbackSurvey({ onClose }: { onClose: () => void }) {
  const [kind, setKind] = useState<(typeof KINDS)[number] | null>(null)
  const [page, setPage] = useState<1 | 2>(1)
  const [text, setText] = useState('')

  return (
    <div data-survey="qualtrics-feedback-tab" style={{ display: 'flex', flexDirection: 'column', padding: '14px 20px 18px' }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button type="button" aria-label="Close survey" onClick={onClose} style={CLOSE}>
          <X size={20} aria-hidden />
        </button>
      </div>

      {page === 1 ? (
        <fieldset style={FIELDSET}>
          <legend style={QUESTION}>What kind of feedback do you have?</legend>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {KINDS.map((k) => {
              const on = kind?.label === k.label
              return (
                <label key={k.label} style={{ ...CHOICE, ...(on ? CHOICE_ON : null) }}>
                  <input
                    type="radio"
                    name="feedback-kind"
                    value={k.label}
                    checked={on}
                    onChange={() => setKind(k)}
                    style={RADIO}
                  />
                  {k.label}
                </label>
              )
            })}
          </div>
        </fieldset>
      ) : (
        <label style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={QUESTION}>{kind?.followUp}</span>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} style={TEXTAREA} />
        </label>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 28 }}>
        {/* Page one waits for a kind; page two ends the mock. */}
        <button
          type="button"
          aria-label={page === 1 ? 'Next page' : 'Submit feedback'}
          disabled={page === 1 && !kind}
          onClick={() => (page === 1 ? setPage(2) : onClose())}
          style={{ ...NEXT, ...(page === 1 && !kind ? NEXT_OFF : null) }}
        >
          →
        </button>
      </div>

      <p style={POWERED}>
        Powered by Qualtrics <ArrowUpRightFromSquare size={11} aria-hidden />
      </p>
    </div>
  )
}

/* The screen, as a layer the page shows through. */
const LAYER: CSSProperties = { zIndex: 90, pointerEvents: 'none' }

/* On the right edge, a third of the way up from the bottom, the label reading
   bottom to top as side tabs do. */
const TAB: CSSProperties = {
  position: 'absolute',
  pointerEvents: 'auto',
  right: 0,
  bottom: 160,
  writingMode: 'vertical-rl',
  transform: 'rotate(180deg)',
  padding: '16px 10px',
  border: 'none',
  borderRadius: '0 6px 6px 0',
  background: 'var(--color-aff-cta)',
  color: 'var(--color-fixed-light)',
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  fontWeight: 600,
  letterSpacing: '0.02em',
  cursor: 'pointer',
  boxShadow: 'var(--shadow-modal)',
}

/* Docked bottom right, the height of the survey or the screen, whichever is
   less. */
const PANEL: CSSProperties = {
  position: 'absolute',
  pointerEvents: 'auto',
  right: 16,
  bottom: 16,
  width: 400,
  maxWidth: 'calc(100% - 32px)',
  maxHeight: 'calc(100% - 32px)',
  overflowY: 'auto',
  borderRadius: 12,
  border: '1px solid var(--color-neutral-300)',
  background: 'var(--color-fixed-light)',
  boxShadow: 'var(--shadow-modal)',
}

const BODY: CSSProperties = { fontFamily: 'var(--font-body)' }
const FIELDSET: CSSProperties = { border: 0, margin: 0, padding: 0, minWidth: 0 }
const QUESTION: CSSProperties = {
  ...BODY,
  padding: 0,
  margin: '4px 0 18px',
  fontSize: 18,
  lineHeight: '26px',
  fontWeight: 400,
  color: 'var(--color-neutral-700)',
}
const CHOICE: CSSProperties = {
  ...BODY,
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  margin: '0 -20px',
  padding: '10px 20px',
  background: 'var(--color-neutral-100)',
  fontSize: 14,
  color: 'var(--color-neutral-700)',
  cursor: 'pointer',
}
const CHOICE_ON: CSSProperties = { background: 'var(--color-neutral-200)' }
const RADIO: CSSProperties = { width: 18, height: 18, margin: 0, accentColor: 'var(--color-neutral-600)' }
const TEXTAREA: CSSProperties = {
  ...BODY,
  width: '100%',
  boxSizing: 'border-box',
  padding: 8,
  border: '2px solid var(--color-neutral-400)',
  borderRadius: 2,
  background: 'var(--color-neutral-100)',
  fontSize: 14,
  color: 'var(--color-neutral-800)',
  resize: 'vertical',
}
const NEXT: CSSProperties = {
  ...BODY,
  minWidth: 52,
  height: 36,
  border: 0,
  borderRadius: 3,
  background: 'var(--color-neutral-600)',
  color: 'var(--color-fixed-light)',
  fontSize: 18,
  cursor: 'pointer',
}
const NEXT_OFF: CSSProperties = { opacity: 0.6, cursor: 'default' }
const CLOSE: CSSProperties = {
  display: 'grid',
  placeItems: 'center',
  width: 32,
  height: 32,
  marginRight: -8,
  padding: 0,
  border: 0,
  background: 'transparent',
  color: 'var(--color-neutral-950)',
  cursor: 'pointer',
}
const POWERED: CSSProperties = {
  ...BODY,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 4,
  margin: '28px 0 0',
  fontSize: 13,
  color: 'var(--color-neutral-700)',
}
