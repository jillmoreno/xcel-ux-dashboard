import { render, screen, fireEvent, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { LearningPathsHome } from '@/components/learning/LearningPathsHome'
import { LearningPathsTable } from '@/components/learning/LearningPathsTable'
import { readViewMode, VIEW_MODE_STORAGE_KEY } from '@/components/learning/learningPathsHomeUtil'
import { learningPathsFor } from '@/data/learningFixtures'
import { FeatureFlagProvider } from '@/context/FeatureFlagContext'

const ELITE_PATHS = learningPathsFor('xcel')

beforeEach(() => {
  window.localStorage.clear()
})

/* `learning-paths-table-view` was retired at OFF on 2026-12-11, so the page
   no longer reaches the table. The table is kept (Archive row
   `learning-paths-flags`), and so is its coverage: these cases now render
   `LearningPathsTable` directly instead of switching to it through the page. */
function renderTable(onSelect = vi.fn()) {
  render(
    <FeatureFlagProvider>
      <MemoryRouter>
        <LearningPathsTable paths={ELITE_PATHS} onSelect={onSelect} />
      </MemoryRouter>
    </FeatureFlagProvider>,
  )
  return onSelect
}

function renderHome() {
  // A stale ON value from before the retirement, and a stored `table` choice.
  window.localStorage.setItem(
    'cgp.featureFlags',
    JSON.stringify({ 'learning-paths-table-view': { enabled: true } }),
  )
  window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, 'table')
  render(
    <FeatureFlagProvider>
      <MemoryRouter>
        <LearningPathsHome paths={ELITE_PATHS} onSelect={vi.fn()} />
      </MemoryRouter>
    </FeatureFlagProvider>,
  )
}

/** The clickable table rows (each `<tr role="button" aria-label="Open …">`). */
function rowTitles(): string[] {
  return screen
    .getAllByRole('button', { name: /^Open / })
    .map((el) => el.getAttribute('aria-label')!.replace(/^Open /, ''))
}

describe('LearningPathsHome — Table view', () => {
  it('readViewMode round-trips the persisted "table" value', () => {
    window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, 'table')
    expect(readViewMode()).toBe('table')
    window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, 'bogus')
    expect(readViewMode()).toBe('grid')
  })

  it('draws no Grid / Table toggle on the page, and no table — even for a stale flag and a stored choice', () => {
    /* INVERTED from "switches to a table … and persists the choice". */
    renderHome()
    expect(screen.queryByRole('button', { name: 'Table view' })).toBeNull()
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('is a table with one clickable row per path', () => {
    renderTable()
    // One row per Elite path.
    expect(rowTitles()).toHaveLength(ELITE_PATHS.length)
    // A semantic table with the sortable column headers (Learning Path Name ·
    // Overall Progress · License Expires · Status).
    expect(screen.getByRole('columnheader', { name: /Learning Path Name/ })).toBeInTheDocument()
    expect(screen.getAllByRole('columnheader')).toHaveLength(4)
  })

  it('sorts by name and flips aria-sort when the header is clicked', () => {
    renderTable()

    const before = rowTitles()
    const nameHeader = screen.getByRole('columnheader', { name: /Learning Path Name/ })
    expect(nameHeader).toHaveAttribute('aria-sort', 'none')

    // Ascending name sort → alphabetical first row.
    fireEvent.click(within(nameHeader).getByRole('button'))
    const asc = rowTitles()
    expect(nameHeader).toHaveAttribute('aria-sort', 'ascending')
    expect(asc[0]).toBe([...before].sort((a, b) => a.localeCompare(b))[0])

    // Clicking again toggles to descending → reverse order.
    fireEvent.click(within(nameHeader).getByRole('button'))
    expect(nameHeader).toHaveAttribute('aria-sort', 'descending')
    expect(rowTitles()[0]).toBe([...before].sort((a, b) => b.localeCompare(a))[0])
  })

  it('calls onSelect with the path id when a row is clicked', () => {
    const onSelect = renderTable()
    const firstRow = screen.getAllByRole('button', { name: /^Open / })[0]
    fireEvent.click(firstRow)
    expect(onSelect).toHaveBeenCalledTimes(1)
    // Default order preserves the incoming order → first Elite path.
    expect(onSelect).toHaveBeenCalledWith(ELITE_PATHS[0].id)
  })
})
