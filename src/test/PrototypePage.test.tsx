import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { PROTOTYPE_HREF, PrototypePanel } from '@/components/prototype/PrototypePanel'
import { UxDashboardPage } from '@/pages/UxDashboardPage'

/**
 * THE ONE LINK (2026-12-10).
 *
 * Jillienne: "add back the prototype page on the hub with this one single link
 * that only Jill can push to." Three things have to stay true for that sentence
 * to keep meaning what it said, and each is one edit away from quietly not:
 *
 *   1. ONE link, not a list. A second `<a>` on the panel is the five-row
 *      section growing back a row at a time.
 *   2. NO authoring control. The moment this page gets an Add link button it
 *      is a board, and a board takes a row from anyone who opens it — the
 *      roster is a free-text name, so "only Jillienne writes here" cannot be
 *      enforced on the page at all. The guarantee is `main`'s lock, and it
 *      only holds while the link is code.
 *   3. The link and the rail-foot Demo build link are the SAME address. They
 *      were deliberately not deduplicated (see `PrototypePanel.tsx`), so the
 *      only thing stopping them drifting to two different builds is this.
 */

function renderHub() {
  return render(
    <MemoryRouter initialEntries={['/?section=prototypes']}>
      <UxDashboardPage />
    </MemoryRouter>,
  )
}

describe('the Prototypes page', () => {
  it('opens the product on main, in a new tab', () => {
    render(<PrototypePanel />)
    const link = screen.getByRole('link', { name: /open the prototype/i })
    expect(link).toHaveAttribute('href', PROTOTYPE_HREF)
    expect(link).toHaveAttribute('target', '_blank')
    /* `noopener` is not decoration on a link that opens the product in a new
       tab: without it the opened build gets a handle on this page. */
    expect(link.getAttribute('rel')).toMatch(/noopener/)
  })

  it('carries exactly one link', () => {
    const { container } = render(<PrototypePanel />)
    expect(container.querySelectorAll('a')).toHaveLength(1)
  })

  it('has nothing to author with — no button at all', () => {
    /* Not "no Add link button" by name. A board grows its controls under
       whatever label is handy; the honest assertion is that this panel has no
       button, because the page it draws is read-only by construction. */
    const { container } = render(<PrototypePanel />)
    expect(container.querySelectorAll('button')).toHaveLength(0)
    expect(container.querySelectorAll('input, textarea, select')).toHaveLength(0)
  })

  it('says how the link changes, since the page gives you no way to', () => {
    render(<PrototypePanel />)
    /* The one thing a reader cannot work out by looking: this is not an
       oversight, it is the lock. */
    expect(screen.getByText(/no add link here/i)).toBeInTheDocument()
    expect(screen.getByText(/refuses a direct push/i)).toBeInTheDocument()
  })

  it('is the first page in the rail, and `?section=prototypes` resolves to it', () => {
    renderHub()
    const rail = screen.getByRole('navigation')
    const labels = within(rail)
      .getAllByRole('button')
      .map((b) => b.textContent ?? '')
    expect(labels[0]).toMatch(/Prototypes/)
    /* The section actually rendered, not just the rail row — `?section=` for a
       value that is not in `SECTIONS` silently lands on Design. */
    expect(screen.getByRole('heading', { name: 'Prototypes', level: 1 })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /open the prototype/i })).toBeInTheDocument()
  })

  it('points at the same build as the quiet Demo build link at the foot of the rail', () => {
    /* The duplication is deliberate — a one-click shortcut from every page,
       and a page that explains what the build is. Two addresses would be the
       bug. */
    renderHub()
    const foot = screen.getByRole('link', { name: /demo build/i })
    expect(foot).toHaveAttribute('href', PROTOTYPE_HREF)
  })
})
