import type { BranchNote, ComponentPage } from './branchNotesParse'

export type { BranchNote, ComponentPage } from './branchNotesParse'

/**
 * THE BRANCH NOTES ON THIS BUILD — one list, read in two places (2026-12-11).
 *
 * The Hub's **Branch Notes** page and the sheet behind the notebook icon on
 * the demo controls bar both read `BRANCH_NOTES`, so they cannot disagree. It is
 * every `public/demos/*.html` on the build you are looking at: on `main`,
 * every notes page that has shipped; on a branch build, those plus the
 * branch's own.
 *
 * ⚠ DERIVED, NEVER AUTHORED. `vite.config.ts` reads the folder at build time
 * and bakes the result in as `__BRANCH_NOTES__` — the same mechanism as
 * `__SHIPPED_AT__`. There is no list to keep in step with the folder: add a
 * file and it is here; `git` is the only way one arrives, which is the same
 * lock the Prototypes link sits behind. A dev server reads the folder once,
 * at start — restart it to see a page written since.
 */
export const BRANCH_NOTES: BranchNote[] = __BRANCH_NOTES__

/**
 * THE COMPONENT PAGES — one living page per component (2026-12-14, the pilot).
 *
 * Jillienne: "notes made for each branch, yes. But perhaps the notes shown in
 * the prototype can also include a centralized document based on one
 * component, even if multiple branches have touched it." A branch note is a
 * dated record of one branch and is never rewritten; a component page is how
 * the component works NOW, on `main`. The two meet through one tag: a branch
 * note names the components it changed in `notes:components`, and a
 * component's history is every note that names it — derived, so nobody keeps
 * a history list by hand.
 *
 * ⚠ ONLY SHIP REWRITES A COMPONENT PAGE. On a branch, the branch note IS the
 * proposed change; the component page's "How it works now" is folded at Ship,
 * on `main`. Two designers editing one shared document on two branches is
 * the collision the sibling-file rule exists to prevent.
 */
export const COMPONENT_PAGES: ComponentPage[] = __COMPONENT_PAGES__

/** Every notes page that names this component, newest first (the order
 *  `notes` is already in). */
export function notesForComponent(id: string, notes: BranchNote[] = BRANCH_NOTES): BranchNote[] {
  return notes.filter((n) => n.components.includes(id))
}

/** The sheet's and the Hub page's two views of the same notes. */
export type NotesView = 'branch' | 'component'
export const NOTES_VIEWS: { id: NotesView; label: string }[] = [
  { id: 'branch', label: 'By branch' },
  { id: 'component', label: 'By component' },
]

/** The branch this build was cut from — `main` on production. */
export const BUILD_BRANCH: string = __BUILD_BRANCH__

/** The Hub page that lists them all; the sheet's foot links here. */
export const BRANCH_NOTES_HUB_HREF = '/?section=branch-notes'

/**
 * Split the list for the sheet: the page written ON this build's branch
 * first, under its own heading, then the rest. On `main` nothing matches and
 * `mine` is empty — every page there belongs to a branch that has shipped.
 */
export function notesForBuild(
  notes: BranchNote[] = BRANCH_NOTES,
  branch: string = BUILD_BRANCH,
): { mine: BranchNote[]; rest: BranchNote[] } {
  const mine = notes.filter((n) => n.branch !== null && n.branch === branch)
  return { mine, rest: notes.filter((n) => !mine.includes(n)) }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** `2026-12-11` → `11 Dec 2026`. Read as written, never through a timezone. */
export function notesDateLabel(date: string | null): string {
  const m = date?.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return ''
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`
}

/** `Jill · 11 Dec 2026`, with whichever half is missing left out. */
export function notesByline(note: BranchNote): string {
  return [note.author, notesDateLabel(note.date)].filter(Boolean).join(' · ')
}
