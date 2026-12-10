import { useEffect, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { useOverlayFrameBounds } from '@/utils/overlayFrameBounds'
import type { SurveyMoment } from '@/data/surveyNotifications'
import { SurveyMockContent } from './SurveyMockModal'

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
 * ⚠ THE SURVEY IS THE POP-UP'S (`SurveyMockContent`), in a panel docked to the
 * right instead of a modal in the middle, so the two arms show one survey. The
 * tab hides while the panel is open; the ✕, the arrow and Escape close it.
 *
 * ⚠ ON THE SCREEN'S EDGE, NOT THE WINDOW'S. Portalled into a layer pinned to
 * the demo frame's screen (`useOverlayFrameBounds`, as the Modal is), so in the
 * framed demo the tab sits on the device's right edge and the panel opens over
 * the page — not over the demo and design bars. The layer lets clicks through.
 */
export function SurveyFeedbackTab({ courseTitle, moment }: { courseTitle: string; moment: SurveyMoment }) {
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
        <section role="dialog" aria-label="Course survey" style={PANEL}>
          <SurveyMockContent onClose={() => setOpen(false)} courseTitle={courseTitle} moment={moment} />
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
  width: 420,
  maxWidth: 'calc(100% - 32px)',
  maxHeight: 'calc(100% - 32px)',
  overflowY: 'auto',
  borderRadius: 12,
  background: 'var(--color-fixed-light)',
  boxShadow: 'var(--shadow-modal)',
}
