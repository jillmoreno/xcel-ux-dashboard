import { useState, type CSSProperties } from 'react'
import { ArrowUpRightFromSquare, NotebookRegular } from '@/icons'
import { PillTabs } from '@/components/ui/PillTabs'
import {
  BRANCH_NOTES,
  COMPONENT_PAGES,
  notesByline,
  notesForComponent,
  NOTES_VIEWS,
  type BranchNote,
  type ComponentPage,
  type NotesView,
} from '@/data/branchNotes'

/**
 * THE HUB'S BRANCH NOTES PAGE (2026-12-11) — every notes page on this build.
 *
 * Jillienne: "every branch notes that were ever created for a branch would be
 * available easily from the top Nav element for the ux hub." One row per file
 * in `public/demos/`, newest first; a row opens the page in a new tab.
 *
 * ⚠ READ-ONLY, AND THAT IS THE POINT. No Add link, no kebab, no archive, no
 * store: the list is derived from the folder (`src/data/branchNotes.ts`), so
 * the only way a row arrives is a file reaching this build through git. It is
 * the Prototypes page's reasoning again — a page that cannot be edited on the
 * page cannot become a fourth board.
 *
 * On the Hub's own `--ux-*` palette, like the boards, so it re-skins with the
 * four schemes and four appearances.
 *
 * BY COMPONENT (2026-12-14, the pilot): the same switch the sheet has. The
 * component pages, each with the branches that changed it. Switching views
 * changes nothing stored, so the page is still not a board.
 */
export function BranchNotesPanel({
  notes = BRANCH_NOTES,
  components = COMPONENT_PAGES,
}: {
  notes?: BranchNote[]
  components?: ComponentPage[]
}) {
  const [view, setView] = useState<NotesView>('branch')
  const tabs =
    components.length > 0 ? (
      <div style={{ marginBottom: 16 }}>
        <PillTabs items={NOTES_VIEWS} active={view} onChange={setView} label="Show notes" size="compact" />
      </div>
    ) : null
  if (view === 'component' && components.length > 0) {
    return (
      <>
        {tabs}
        <p style={countStyle}>
          {components.length} {components.length === 1 ? 'component' : 'components'}
        </p>
        <ul style={listStyle} aria-label="Components">
          {components.map((c) => {
            const history = notesForComponent(c.id, notes)
            return (
              <li key={c.id} style={{ listStyle: 'none', ...componentCard }}>
                <a href={c.href} target="_blank" rel="noopener noreferrer" style={{ ...rowStyle, border: 'none', padding: 0, background: 'transparent' }}>
                  <span aria-hidden style={glyphStyle}>
                    <NotebookRegular size={18} />
                  </span>
                  <span style={bodyStyle}>
                    <span style={titleStyle}>
                      {c.title}
                      <ArrowUpRightFromSquare size={11} aria-hidden style={{ flex: 'none', color: 'var(--ux-text-3)' }} />
                      <span style={srOnly}> — opens in a new tab</span>
                    </span>
                    {c.summary && <span style={branchStyle}>{c.summary}</span>}
                  </span>
                  <span style={bylineStyle}>
                    {history.length} {history.length === 1 ? 'branch' : 'branches'}
                  </span>
                </a>
                {history.length > 0 && (
                  <ul style={historyStyle} aria-label={`Branches that changed ${c.title}`}>
                    {history.map((n) => (
                      <li key={n.file} style={{ listStyle: 'none', display: 'flex', gap: 10, alignItems: 'baseline' }}>
                        <a href={n.href} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--ux-text)', fontWeight: 600 }}>
                          {n.title}
                        </a>
                        <span style={branchStyle}>{[n.branch, notesByline(n)].filter(Boolean).join(' · ')}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
      </>
    )
  }
  if (notes.length === 0) {
    return (
      <div style={emptyStyle}>
        <p style={{ margin: 0, fontWeight: 600, color: 'var(--ux-text)' }}>No branch notes yet.</p>
        <p style={{ margin: 0, fontSize: 13 }}>
          Say “write branch notes” on a branch and the page lists here once the branch is built.
        </p>
      </div>
    )
  }
  return (
    <>
      {tabs}
      <p style={countStyle}>
        {notes.length} {notes.length === 1 ? 'page' : 'pages'}
      </p>
      <ul style={listStyle} aria-label="Branch notes">
        {notes.map((n) => (
          <li key={n.file} style={{ listStyle: 'none' }}>
            <a href={n.href} target="_blank" rel="noopener noreferrer" className="cre-uxlinks-row" style={rowStyle}>
              <span aria-hidden style={glyphStyle}>
                <NotebookRegular size={18} />
              </span>
              <span style={bodyStyle}>
                <span style={titleStyle}>
                  {n.title}
                  <ArrowUpRightFromSquare size={11} aria-hidden style={{ flex: 'none', color: 'var(--ux-text-3)' }} />
                  <span style={srOnly}> — opens in a new tab</span>
                </span>
                {n.branch && <span style={branchStyle}>{n.branch}</span>}
              </span>
              <span style={bylineStyle}>{notesByline(n)}</span>
            </a>
          </li>
        ))}
      </ul>
    </>
  )
}

const countStyle: CSSProperties = {
  margin: '0 0 12px',
  fontSize: 13,
  color: 'var(--ux-text-3)',
}

const listStyle: CSSProperties = {
  margin: 0,
  padding: 0,
  display: 'grid',
  gap: 8,
}

const rowStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  padding: '12px 14px',
  border: '1px solid var(--ux-border)',
  borderRadius: 12,
  background: 'var(--ux-card)',
  color: 'var(--ux-text)',
  textDecoration: 'none',
}

const glyphStyle: CSSProperties = {
  flex: 'none',
  width: 36,
  height: 36,
  display: 'grid',
  placeItems: 'center',
  borderRadius: 9,
  background: 'var(--ux-chip)',
  color: 'var(--ux-text-2)',
}

const bodyStyle: CSSProperties = {
  display: 'grid',
  gap: 2,
  minWidth: 0,
  flex: 1,
}

const titleStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  fontSize: 14,
  fontWeight: 600,
  color: 'var(--ux-text)',
}

const branchStyle: CSSProperties = {
  fontSize: 12,
  color: 'var(--ux-text-3)',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
}

const bylineStyle: CSSProperties = {
  flex: 'none',
  fontSize: 12,
  color: 'var(--ux-text-3)',
  whiteSpace: 'nowrap',
}

const componentCard: CSSProperties = {
  padding: '12px 14px',
  border: '1px solid var(--ux-border)',
  borderRadius: 12,
  background: 'var(--ux-card)',
}

const historyStyle: CSSProperties = {
  margin: '12px 0 0 48px',
  padding: '10px 0 0',
  borderTop: '1px solid var(--ux-border)',
  display: 'grid',
  gap: 6,
  fontSize: 13,
}

const emptyStyle: CSSProperties = {
  border: '1px dashed var(--ux-border)',
  borderRadius: 12,
  padding: '26px 16px',
  textAlign: 'center',
  display: 'grid',
  gap: 10,
  justifyItems: 'center',
  color: 'var(--ux-text-2)',
}

const srOnly: CSSProperties = {
  position: 'absolute',
  clip: 'rect(0 0 0 0)',
  clipPath: 'inset(50%)',
  width: 1,
  height: 1,
  overflow: 'hidden',
  whiteSpace: 'nowrap',
}
