import { useState, type CSSProperties } from 'react'
import { ArrowUpRightFromSquare, NotebookRegular } from '@/icons'
import { Sheet } from '@/components/ui/Sheet'
import { SheetHeader, SHEET_BODY } from '@/components/ui/SheetHeader'
import { DEMO_HOVER_FILL } from './demoBarUtil'
import { RailTip } from './RailTip'
import {
  BRANCH_NOTES,
  BRANCH_NOTES_HUB_HREF,
  BUILD_BRANCH,
  notesByline,
  notesForBuild,
  type BranchNote,
} from '@/data/branchNotes'

/**
 * BRANCH NOTES, FROM INSIDE THE DEMO (2026-12-11).
 *
 * Jillienne: "I also want these notes easily accessible when they are in the
 * demo prototype, like click an icon in the header, and a sheet comes out
 * with links out to all the branch notes." A notebook icon among the DEMO
 * CONTROLS BAR's tools, left of Reset; it opens the shared `Sheet` listing
 * the same `BRANCH_NOTES` the Hub's Branch Notes page lists.
 *
 * ⚠ ON THE DEMO BAR, NOT IN THE PRODUCT'S HEADER. The first cut the same day
 * put it in the Atlas header beside the bell, and Jillienne moved it: "oh no,
 * i want it in the demo bar header." The bar is review chrome by definition,
 * so the product's header stays exactly as designed and nobody builds a
 * notebook icon into the LMS. No feature flag — the bar is the switch.
 * `BranchNotes.test.tsx` pins both halves: on the bar, not in the header.
 *
 * On a branch build, the page written on THAT branch is pinned first under
 * "This branch" — it is the one a reviewer sent to this build is most likely
 * looking for. On main nothing matches and the heading is not drawn.
 *
 * Every link opens in a new tab: the reviewer keeps their place in the demo.
 */
export function BranchNotesButton({
  notes = BRANCH_NOTES,
  branch = BUILD_BRANCH,
  rail = false,
}: {
  notes?: BranchNote[]
  branch?: string
  /** Drawn in the review rail beside Reset (2026-12-14), in the rail's
   *  icon shape with a hover tip, rather than on the demo bar. */
  rail?: boolean
}) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const { mine, rest } = notesForBuild(notes, branch)
  return (
    <>
      {rail ? (
        <RailTip tip="Branch notes">
          <button
            type="button"
            className="cre-demo-reset cre-demo-reset--rail"
            aria-label="Branch notes"
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            <NotebookRegular size={15} aria-hidden />
          </button>
        </RailTip>
      ) : (
      <button
        type="button"
        className="cre-demo-controls-btn"
        aria-label="Branch notes"
        title="Branch notes — what changed on each branch, and why"
        aria-haspopup="dialog"
        aria-expanded={open}
        style={TRIGGER}
        onClick={() => setOpen(true)}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = DEMO_HOVER_FILL
          e.currentTarget.style.borderColor = 'rgba(255,255,255,0.3)'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = 'transparent'
          e.currentTarget.style.borderColor = 'transparent'
        }}
      >
        <NotebookRegular size={16} aria-hidden />
      </button>
      )}
      <Sheet open={open} onClose={close} title="Branch notes" width={420}>
        <SheetHeader title="Branch notes" onClose={close} />
        <div style={SHEET_BODY}>
          {notes.length === 0 ? (
            <p style={EMPTY}>No branch notes on this build yet.</p>
          ) : (
            <>
              {mine.length > 0 && <NotesGroup heading="This branch" notes={mine} />}
              <NotesGroup heading={mine.length > 0 ? 'Every other branch' : undefined} notes={rest} />
            </>
          )}
          <a href={BRANCH_NOTES_HUB_HREF} target="_blank" rel="noopener noreferrer" style={HUB_LINK}>
            All branch notes on the Hub
            <ArrowUpRightFromSquare size={11} aria-hidden />
          </a>
        </div>
      </Sheet>
    </>
  )
}

function NotesGroup({ heading, notes }: { heading?: string; notes: BranchNote[] }) {
  if (notes.length === 0) return null
  return (
    <section style={{ marginBottom: 18 }}>
      {heading && <h3 style={GROUP_HEADING}>{heading}</h3>}
      <ul style={LIST} aria-label={heading ?? 'Branch notes'}>
        {notes.map((n) => (
          <li key={n.file} style={{ listStyle: 'none' }}>
            <a href={n.href} target="_blank" rel="noopener noreferrer" style={ROW}>
              <span style={ROW_TITLE}>
                {n.title}
                <ArrowUpRightFromSquare size={11} aria-hidden style={{ flex: 'none', color: 'var(--color-text-tertiary)' }} />
                <span style={SR_ONLY}> — opens in a new tab</span>
              </span>
              <span style={ROW_BYLINE}>{notesByline(n)}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* The demo bar's icon-button shape — Reset's, value for value, so the three
   tools at the bar's right read as one set. */
const TRIGGER: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 38,
  height: 38,
  padding: 0,
  background: 'transparent',
  border: '1px solid transparent',
  borderRadius: 'var(--radius-md)',
  color: 'var(--color-text-inverse)',
  cursor: 'pointer',
  transition: 'background .15s, border-color .15s',
}

const GROUP_HEADING: CSSProperties = {
  margin: '0 0 8px',
  fontFamily: 'var(--font-body)',
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: 0.6,
  textTransform: 'uppercase',
  color: 'var(--color-text-secondary)',
}

const LIST: CSSProperties = {
  margin: 0,
  padding: 0,
  display: 'grid',
  gap: 8,
}

const ROW: CSSProperties = {
  display: 'grid',
  gap: 2,
  padding: '12px 14px',
  border: '1px solid var(--color-border-subtle)',
  borderRadius: 12,
  background: 'var(--color-surface-card)',
  textDecoration: 'none',
}

const ROW_TITLE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  fontSize: 14,
  fontWeight: 600,
  color: 'var(--color-text-primary)',
}

const ROW_BYLINE: CSSProperties = {
  fontSize: 12,
  color: 'var(--color-text-secondary)',
}

const EMPTY: CSSProperties = {
  margin: '0 0 18px',
  fontSize: 14,
  color: 'var(--color-text-secondary)',
}

const HUB_LINK: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  fontSize: 13,
  fontWeight: 600,
  color: 'var(--color-text-link, var(--color-text-primary))',
}

const SR_ONLY: CSSProperties = {
  position: 'absolute',
  clip: 'rect(0 0 0 0)',
  clipPath: 'inset(50%)',
  width: 1,
  height: 1,
  overflow: 'hidden',
  whiteSpace: 'nowrap',
}
