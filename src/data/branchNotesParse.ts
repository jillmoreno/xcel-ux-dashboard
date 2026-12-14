/**
 * READING ONE NOTES PAGE — the pure half of the branch notes list.
 *
 * `vite.config.ts` reads every `public/demos/*.html` at build time and hands
 * each file's text to `parseNotesPage`; the result is baked in as
 * `__BRANCH_NOTES__` and read back by `branchNotes.ts`. This file is the part
 * with no Node and no build-time global in it, so the config can import it
 * without tripping over a `define` that does not exist yet, and a test can
 * feed it a string.
 *
 * A page says what it is in four `<meta>` tags, written by the `branch-notes`
 * routine:
 *
 *   <meta name="notes:title"  content="Atlas Home: pacing">
 *   <meta name="notes:branch" content="feat/atlas-home-pacing">
 *   <meta name="notes:author" content="Jill">
 *   <meta name="notes:date"   content="2026-12-11">
 *
 * ⚠ A PAGE WITH NO TAGS STILL LISTS. A hand-authored exploration, or a page
 * from before the tags, falls back to its `<title>`, the masthead's
 * "Updated" date, and whatever the caller knows from git. Dropping it would
 * make the list quietly shorter than the folder, which is the one thing this
 * list exists not to be.
 */

export type BranchNote = {
  /** The file name in `public/demos/`, e.g. `atlas-home-pacing.html`. */
  file: string
  /** Where it is served: `/demos/<file>`. */
  href: string
  title: string
  /** The branch the page was written on, when the page says. */
  branch: string | null
  /** Who wrote it — a first name, as the boards show one. */
  author: string | null
  /** `YYYY-MM-DD`, the day the page was last updated. */
  date: string | null
  /** The components the branch changed, by component page id
   *  (`public/components/<id>.html`) — from `notes:components`, comma
   *  separated. Empty for a page that does not say. (2026-12-14) */
  components: string[]
}

/**
 * A COMPONENT PAGE (2026-12-14, the pilot) — one living document per
 * component, in `public/components/<id>.html`, describing it as it is on
 * `main`. Its history is NOT written on it: it is every branch notes page
 * whose `notes:components` names the id, joined at build time.
 *
 *   <meta name="component:title"   content="The pacing card">
 *   <meta name="component:summary" content="One line: what it answers.">
 *   <meta name="component:date"    content="2026-12-14">
 */
export type ComponentPage = {
  /** The file name without `.html` — the id branch notes tag with. */
  id: string
  file: string
  /** Where it is served: `/components/<file>`. */
  href: string
  title: string
  summary: string | null
  /** `YYYY-MM-DD` — the day "How it works now" was last folded, at Ship. */
  date: string | null
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  mdash: '—',
  ndash: '–',
  middot: '·',
  rsquo: '’',
  lsquo: '‘',
  hellip: '…',
}

function decode(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&([a-z]+);/gi, (whole, name: string) => ENTITIES[name.toLowerCase()] ?? whole)
    .replace(/\s+/g, ' ')
    .trim()
}

function meta(html: string, name: string, prefix = 'notes'): string | null {
  const tag = html.match(new RegExp(`<meta\\s+name=["']${prefix}:${name}["']\\s+content=(["'])(.*?)\\1`, 'i'))
  const value = tag ? decode(tag[2]) : ''
  return value || null
}

/** `2026-12-11T16:23:21-05:00` → `2026-12-11`; anything else → null. */
function day(value: string | null | undefined): string | null {
  const m = value?.match(/^\d{4}-\d{2}-\d{2}/)
  return m ? m[0] : null
}

export function parseNotesPage(
  file: string,
  html: string,
  /** What git knows about the file — used only where the page is silent. */
  fallback: { author?: string | null; date?: string | null } = {},
): BranchNote {
  const titleTag = html.match(/<title>([\s\S]*?)<\/title>/i)
  const fromTitle = titleTag ? decode(titleTag[1]).replace(/\s+[—–-]\s+branch notes$/i, '') : ''
  const updated = html.match(/<b>Updated<\/b>\s*(\d{4}-\d{2}-\d{2})/i)
  return {
    file,
    href: `/demos/${file}`,
    title: meta(html, 'title') ?? (fromTitle || file.replace(/\.html$/, '')),
    branch: meta(html, 'branch'),
    author: meta(html, 'author') ?? (fallback.author?.trim().split(/\s+/)[0] || null),
    date: day(meta(html, 'date')) ?? day(updated?.[1]) ?? day(fallback.date),
    components: (meta(html, 'components') ?? '')
      .split(',')
      .map((c) => c.trim().toLowerCase())
      .filter(Boolean),
  }
}

export function parseComponentPage(file: string, html: string): ComponentPage {
  const id = file.replace(/\.html$/, '')
  const titleTag = html.match(/<title>([\s\S]*?)<\/title>/i)
  const fromTitle = titleTag ? decode(titleTag[1]).replace(/\s+[—–-]\s+component$/i, '') : ''
  return {
    id,
    file,
    href: `/components/${file}`,
    title: meta(html, 'title', 'component') ?? (fromTitle || id),
    summary: meta(html, 'summary', 'component'),
    date: day(meta(html, 'date', 'component')),
  }
}

/** Newest first; undated pages last; ties by title so the order is stable. */
export function sortNotes(notes: BranchNote[]): BranchNote[] {
  return [...notes].sort(
    (a, b) => (b.date ?? '').localeCompare(a.date ?? '') || a.title.localeCompare(b.title),
  )
}
