import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { BranchNotesPanel } from '@/components/prototype/BranchNotesPanel'
import { BranchNotesButton } from '@/components/prototype/BranchNotesSheet'
import { BRANCH_NOTES, COMPONENT_PAGES, notesForComponent } from '@/data/branchNotes'
import { parseComponentPage, parseNotesPage, type BranchNote, type ComponentPage } from '@/data/branchNotesParse'

/**
 * COMPONENT PAGES — the pilot (2026-12-14).
 *
 * Jillienne: "I want notes made for each branch, yes. But perhaps the notes
 * shown in the prototype can also include a centralized document based on one
 * component, even if multiple branches have touched it." What has to stay true:
 *
 *   1. THE LIST IS THE FOLDER — `public/components/*.html`, like the notes.
 *   2. A COMPONENT'S HISTORY IS DERIVED. Every branch note whose
 *      `notes:components` names the id; nothing is kept by hand.
 *   3. NO DANGLING TAGS. A note that names a component with no page would
 *      vanish from every component's history without anyone noticing.
 *   4. THE SWITCH IS ONLY DRAWN WHEN THERE IS SOMETHING TO SWITCH TO.
 */
afterEach(cleanup)

const COMPONENTS_DIR = resolve(process.cwd(), 'public/components')
const onDisk = readdirSync(COMPONENTS_DIR).filter((f) => f.endsWith('.html')).sort()

const note = (over: Partial<BranchNote>): BranchNote => ({
  file: 'a.html',
  href: '/demos/a.html',
  title: 'A',
  branch: null,
  author: 'Jill',
  date: '2026-12-01',
  components: [],
  ...over,
})

const page = (over: Partial<ComponentPage> = {}): ComponentPage => ({
  id: 'widget',
  file: 'widget.html',
  href: '/components/widget.html',
  title: 'The widget',
  summary: 'What the widget answers.',
  date: '2026-12-14',
  ...over,
})

describe('the component pages', () => {
  it('are exactly the HTML files in public/components/', () => {
    expect(COMPONENT_PAGES.map((c) => c.file).sort()).toEqual(onDisk)
  })

  it('every component a branch note names has a page', () => {
    const ids = new Set(COMPONENT_PAGES.map((c) => c.id))
    for (const n of BRANCH_NOTES) for (const c of n.components) expect(ids, `${n.file} names ${c}`).toContain(c)
  })

  /* Two at the pilot (2026-12-14). Three since 2026-12-29: the branch that
     draws the column as the Study planner's V4 KPI card tags it too. Still an
     exact list — a notes page naming the component by accident fails here. */
  it('the pacing card’s history is the branches that changed it', () => {
    expect(notesForComponent('pacing-card').map((n) => n.file).sort()).toEqual([
      'atlas-affidavit-stages.html',
      'atlas-home-pacing.html',
      'gallant-heisenberg-c3l0k5.html',
    ])
  })

  it('each page draws its history from the notes index, not from a hand-kept list', () => {
    for (const file of onDisk) {
      const html = readFileSync(resolve(COMPONENTS_DIR, file), 'utf8')
      expect(html).toContain("fetch('/notes-index.json')")
      expect(html).toMatch(/id="history-list"/)
      expect(html).toMatch(/id="proposes"[^>]*hidden/)
    }
  })
})

describe('reading the tags', () => {
  it('reads notes:components as a list of ids', () => {
    const html = '<meta name="notes:components" content="Pacing-Card, bell ,">'
    expect(parseNotesPage('x.html', html).components).toEqual(['pacing-card', 'bell'])
  })

  it('a note that names no component has none', () => {
    expect(parseNotesPage('x.html', '<title>X</title>').components).toEqual([])
  })

  it('reads a component page’s three tags, and its id from the file name', () => {
    const html = `
      <meta name="component:title" content="The pacing card">
      <meta name="component:summary" content="Will you make your dates?">
      <meta name="component:date" content="2026-12-14">`
    expect(parseComponentPage('pacing-card.html', html)).toEqual({
      id: 'pacing-card',
      file: 'pacing-card.html',
      href: '/components/pacing-card.html',
      title: 'The pacing card',
      summary: 'Will you make your dates?',
      date: '2026-12-14',
    })
  })
})

describe('By component, in the sheet', () => {
  const notes = [
    note({ file: 'one.html', href: '/demos/one.html', title: 'One', branch: 'feat/one', components: ['widget'] }),
    note({ file: 'two.html', href: '/demos/two.html', title: 'Two', branch: 'feat/two', components: ['widget'] }),
    note({ file: 'other.html', href: '/demos/other.html', title: 'Other', branch: 'feat/other' }),
  ]

  it('draws no switch when the build has no component page', async () => {
    render(<BranchNotesButton notes={notes} components={[]} />)
    await userEvent.click(screen.getByRole('button', { name: 'Notes' }))
    expect(within(screen.getByRole('dialog')).queryByRole('tablist')).toBeNull()
  })

  /* Jillienne, 2026-12-15: "Change to Notes, and default to By Component". */
  it('is called Notes and opens on By component, listing each page and none of its branches', async () => {
    render(<BranchNotesButton notes={notes} components={[page()]} branch="feat/two" />)
    await userEvent.click(screen.getByRole('button', { name: 'Notes' }))
    const sheet = screen.getByRole('dialog', { name: 'Notes' })
    expect(within(sheet).getByRole('heading', { name: 'Notes' })).toBeInTheDocument()
    expect(within(sheet).getByRole('tab', { name: 'By component' })).toHaveAttribute('aria-selected', 'true')
    const components = within(sheet).getByRole('list', { name: 'Components' })
    expect(within(components).getByRole('link', { name: /The widget/ })).toHaveAttribute('href', '/components/widget.html')
    /* Jillienne, 2026-12-18: the branches that changed a component are listed in the component document, "not in
       this card" — the page's own History section draws them. */
    expect(within(components).queryByRole('list', { name: /Branches that changed/ })).toBeNull()
    expect(within(components).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['/components/widget.html'])
    for (const a of within(sheet).getAllByRole('link')) {
      if (a.getAttribute('href')?.startsWith('/components/') || a.getAttribute('href')?.startsWith('/demos/'))
        expect(a).toHaveAttribute('target', '_blank')
    }

    await userEvent.click(within(sheet).getByRole('tab', { name: 'By branch' }))
    expect(within(sheet).getByRole('list', { name: 'This branch' })).toHaveTextContent('Two')
  })
})

describe('By component, on the Hub', () => {
  it('lists each component page with its branches, and switching stores nothing', async () => {
    render(<BranchNotesPanel notes={[note({ components: ['widget'], title: 'One' })]} components={[page()]} />)
    await userEvent.click(screen.getByRole('tab', { name: 'By component' }))
    expect(screen.getByText('1 component')).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Branches that changed The widget' })).toHaveTextContent('One')
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.queryByRole('textbox')).toBeNull()
  })
})
