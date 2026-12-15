import { useEffect, type ReactNode } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { AccountProvider } from '@/context/AccountContext'
import { FeatureFlagProvider, useFeatureFlags } from '@/context/FeatureFlagContext'
import { NotificationsProvider } from '@/context/NotificationsContext'
import { AtlasHeaderConnected } from '@/components/layout/AtlasHeaderConnected'
import { DashboardVersionsPanelProvider } from '@/components/dashboard/DashboardVersionsPanelContext'
import { FeatureFlagPanelProvider } from '@/components/account/FeatureFlagPanelContext'
import { DemoControlsBar } from '@/components/prototype/DemoControlsBar'
import { BranchNotesPanel } from '@/components/prototype/BranchNotesPanel'
import { BranchNotesButton } from '@/components/prototype/BranchNotesSheet'
import { BRANCH_NOTES, BRANCH_NOTES_HUB_HREF, notesDateLabel, notesForBuild } from '@/data/branchNotes'
import { parseNotesPage, sortNotes, type BranchNote } from '@/data/branchNotesParse'
import { UxDashboardPage } from '@/pages/UxDashboardPage'

/**
 * BRANCH NOTES, IN TWO PLACES FROM ONE LIST (2026-12-11).
 *
 * Jillienne: "every branch notes that were ever created for a branch would be
 * available easily from the top Nav element for the ux hub" — and, the same
 * day, "click an icon in the header, and a sheet comes out with links out to
 * all the branch notes" — the header being the demo bar's. What has to stay true:
 *
 *   1. THE LIST IS THE FOLDER. `BRANCH_NOTES` is derived from
 *      `public/demos/*.html` at build time. A hand-kept list would be right
 *      on the day it was written; this checks the two against the disk.
 *   2. A PAGE WITH NO `notes:*` TAGS STILL LISTS — dropping it would make the
 *      list shorter than the folder without anyone being told.
 *   3. THE PAGE IS NOT A BOARD. No Add link, no kebab. Same reasoning as the
 *      Prototypes page: what cannot be edited on the page is locked by git.
 *   4. THE ICON IS ON THE DEMO CONTROLS BAR, not in the product's header —
 *      review chrome, so the header stays the header as designed.
 *   5. THE SHEET AND THE HUB PAGE LIST THE SAME ROWS.
 */
afterEach(cleanup)

const DEMOS = resolve(process.cwd(), 'public/demos')
const onDisk = readdirSync(DEMOS).filter((f) => f.endsWith('.html')).sort()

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

describe('the branch notes list', () => {
  it('is exactly the HTML files in public/demos/', () => {
    expect(BRANCH_NOTES.map((n) => n.file).sort()).toEqual(onDisk)
  })

  it('points every row at a file that is really served', () => {
    for (const n of BRANCH_NOTES) {
      expect(n.href).toBe(`/demos/${n.file}`)
      expect(existsSync(resolve(DEMOS, n.file)), `${n.href} is not in public/demos/`).toBe(true)
    }
  })

  it('gives every page on disk a title, an author and a date', () => {
    for (const n of BRANCH_NOTES) {
      expect(n.title, n.file).not.toBe('')
      expect(n.author, `${n.file} has no notes:author`).toBeTruthy()
      expect(n.date, `${n.file} has no notes:date`).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })

  it('is newest first', () => {
    const dates = BRANCH_NOTES.map((n) => n.date ?? '')
    expect(dates).toEqual([...dates].sort().reverse())
  })
})

describe('reading one notes page', () => {
  it('reads the four notes:* tags', () => {
    const html = `<head>
      <meta name="notes:title" content="Certificates &amp; Transcript">
      <meta name="notes:branch" content="feat/transcripts">
      <meta name="notes:author" content="Anjani">
      <meta name="notes:date" content="2026-12-03">
      <title>Something else — branch notes</title></head>`
    expect(parseNotesPage('t.html', html)).toEqual({
      file: 't.html',
      href: '/demos/t.html',
      title: 'Certificates & Transcript',
      branch: 'feat/transcripts',
      author: 'Anjani',
      date: '2026-12-03',
      components: [],
    })
  })

  it('still lists a page with no tags — from its title, its masthead and git', () => {
    const html = `<title>The standing offer &mdash; branch notes</title>
      <span><b>Updated</b> 2026-12-10</span>`
    const page = parseNotesPage('offer.html', html, { author: 'Eric Example', date: '2026-12-01T09:00:00-05:00' })
    expect(page.title).toBe('The standing offer')
    expect(page.branch).toBeNull()
    expect(page.author).toBe('Eric')
    // The page's own Updated line beats git's first-commit date.
    expect(page.date).toBe('2026-12-10')
  })

  it('lists a page that says nothing at all, under its file name', () => {
    const page = parseNotesPage('bare.html', '<p>hello</p>')
    expect(page).toMatchObject({ title: 'bare', author: null, date: null, href: '/demos/bare.html' })
  })

  it('sorts newest first, with undated pages last', () => {
    const sorted = sortNotes([
      note({ file: 'old.html', date: '2026-11-01' }),
      note({ file: 'none.html', date: null }),
      note({ file: 'new.html', date: '2026-12-11' }),
    ])
    expect(sorted.map((n) => n.file)).toEqual(['new.html', 'old.html', 'none.html'])
  })

  it('prints a date as written, not through a timezone', () => {
    expect(notesDateLabel('2026-12-01')).toBe('1 Dec 2026')
    expect(notesDateLabel(null)).toBe('')
  })
})

describe('the Hub’s Branch Notes page', () => {
  function renderHub() {
    return render(
      <MemoryRouter initialEntries={['/?section=branch-notes']}>
        <UxDashboardPage />
      </MemoryRouter>,
    )
  }

  it('is in the rail directly under PRDs, counted by the files', () => {
    renderHub()
    const labels = within(screen.getByRole('navigation'))
      .getAllByRole('button')
      .map((b) => b.textContent ?? '')
    const name = (l: string) => l.replace(/\d+$/, '').trim()
    const prds = labels.findIndex((l) => name(l) === 'PRDs')
    expect(prds).toBeGreaterThanOrEqual(0)
    expect(name(labels[prds + 1])).toBe('Branch Notes')
    expect(labels[prds + 1]).toMatch(new RegExp(`${BRANCH_NOTES.length}$`))
  })

  it('opens at ?section=branch-notes and lists every page, each in a new tab', () => {
    renderHub()
    expect(screen.getByRole('heading', { level: 1, name: 'Branch Notes' })).toBeInTheDocument()
    const links = within(screen.getByRole('list', { name: 'Branch notes' })).getAllByRole('link')
    expect(links.map((a) => a.getAttribute('href'))).toEqual(BRANCH_NOTES.map((n) => n.href))
    for (const a of links) {
      expect(a).toHaveAttribute('target', '_blank')
      expect(a.getAttribute('rel')).toMatch(/noopener/)
    }
  })

  it('is not a board — nothing on it adds, edits or archives', () => {
    renderHub()
    const main = screen.getByRole('main')
    expect(within(main).queryByRole('button')).toBeNull()
    expect(within(main).queryByRole('textbox')).toBeNull()
  })

  it('says so when the build has none', () => {
    render(<BranchNotesPanel notes={[]} />)
    expect(screen.getByText('No branch notes yet.')).toBeInTheDocument()
    expect(screen.queryByRole('list')).toBeNull()
  })
})

describe('the Branch notes icon', () => {
  /* The first cut put it in the Atlas header beside the bell. Jillienne, the
     same day: "oh no, i want it in the demo bar header." So both halves are
     pinned — on the bar, and NOT in the product's header. */
  function providers(children: ReactNode) {
    return render(
      <MemoryRouter initialEntries={['/dashboard-rebrand?demo=1']}>
        <AccountProvider>
          <FeatureFlagProvider>
            <NotificationsProvider>
              <FeatureFlagPanelProvider>
                <DashboardVersionsPanelProvider>{children}</DashboardVersionsPanelProvider>
              </FeatureFlagPanelProvider>
            </NotificationsProvider>
          </FeatureFlagProvider>
        </AccountProvider>
      </MemoryRouter>,
    )
  }

  it('is one of the demo controls bar’s tools, left of Reset', () => {
    providers(<DemoControlsBar />)
    const bar = screen.getByLabelText('Demo controls')
    const tools = within(bar).getAllByRole('button').map((b) => b.getAttribute('aria-label'))
    expect(tools).toContain('Notes')
    expect(tools.indexOf('Notes')).toBe(tools.indexOf('Reset') - 1)
  })

  it('opens the sheet from the bar', async () => {
    providers(<DemoControlsBar />)
    await userEvent.click(screen.getByRole('button', { name: 'Notes' }))
    expect(screen.getByRole('dialog', { name: 'Notes' })).toBeInTheDocument()
  })

  it('is not in the product’s header, demo or no demo', () => {
    function Demo() {
      const { setDemoMode } = useFeatureFlags()
      useEffect(() => {
        setDemoMode(true)
      }, [setDemoMode])
      return <AtlasHeaderConnected />
    }
    providers(<Demo />)
    expect(screen.queryByRole('button', { name: 'Notes' })).toBeNull()
  })
})

describe('the Branch notes sheet', () => {
  it('lists the same rows as the Hub page, each in a new tab, and links to the Hub', async () => {
    render(<BranchNotesButton />)
    expect(screen.queryByRole('dialog')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Notes' }))
    const sheet = screen.getByRole('dialog', { name: 'Notes' })
    await userEvent.click(within(sheet).getByRole('tab', { name: 'By branch' }))
    const { mine, rest } = notesForBuild()
    const rows = within(sheet)
      .getAllByRole('link')
      .filter((a) => a.getAttribute('href')?.startsWith('/demos/'))
    expect(rows.map((a) => a.getAttribute('href'))).toEqual([...mine, ...rest].map((n) => n.href))
    expect(rows).toHaveLength(BRANCH_NOTES.length)
    for (const a of rows) expect(a).toHaveAttribute('target', '_blank')
    expect(within(sheet).getByRole('link', { name: /all branch notes on the hub/i })).toHaveAttribute(
      'href',
      BRANCH_NOTES_HUB_HREF,
    )
  })

  it('pins the page written on this build’s branch first', async () => {
    const notes = [
      note({ file: 'newer.html', href: '/demos/newer.html', title: 'Newer', branch: 'feat/other', date: '2026-12-11' }),
      note({ file: 'mine.html', href: '/demos/mine.html', title: 'Mine', branch: 'feat/mine', date: '2026-12-01' }),
    ]
    render(<BranchNotesButton notes={notes} branch="feat/mine" components={[]} />)
    await userEvent.click(screen.getByRole('button', { name: 'Notes' }))
    const sheet = screen.getByRole('dialog')
    expect(within(sheet).getByRole('heading', { name: 'This branch' })).toBeInTheDocument()
    expect(
      within(within(sheet).getByRole('list', { name: 'This branch' })).getByRole('link'),
    ).toHaveAttribute('href', '/demos/mine.html')
    const rows = within(sheet).getAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith('/demos/'))
    expect(rows[0]).toHaveAttribute('href', '/demos/mine.html')
  })

  it('draws no "This branch" heading on main, where nothing matches', async () => {
    render(<BranchNotesButton notes={[note({ branch: 'feat/shipped' })]} branch="main" components={[]} />)
    await userEvent.click(screen.getByRole('button', { name: 'Notes' }))
    expect(within(screen.getByRole('dialog')).queryByRole('heading', { name: 'This branch' })).toBeNull()
  })

  it('says so when the build has none, and still links to the Hub', async () => {
    render(<BranchNotesButton notes={[]} components={[]} />)
    await userEvent.click(screen.getByRole('button', { name: 'Notes' }))
    const sheet = screen.getByRole('dialog')
    expect(within(sheet).getByText('No branch notes on this build yet.')).toBeInTheDocument()
    expect(within(sheet).getByRole('link', { name: /hub/i })).toBeInTheDocument()
  })

  it('closes on Escape and hands focus back to the icon', async () => {
    render(<BranchNotesButton />)
    const icon = screen.getByRole('button', { name: 'Notes' })
    await userEvent.click(icon)
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(icon).toHaveFocus()
  })
})
