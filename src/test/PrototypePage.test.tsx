import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { PrototypePanel } from '@/components/prototype/PrototypePanel'
import {
  PROTOTYPE_HREF,
  PROTOTYPE_THUMB,
  shippedLabel,
} from '@/components/prototype/prototypeLink'
import { UxDashboardPage } from '@/pages/UxDashboardPage'

/**
 * THE ONE LINK (2026-12-10).
 *
 * Jillienne: "add back the prototype page on the hub with this one single link
 * that only Jill can push to." Three things have to stay true for that sentence
 * to keep meaning what it said, and each is one edit away from quietly not:
 *
 *   1. ONE card, not a list. A second card on the panel is the five-row
 *      section growing back a row at a time. (Not "one `<a>`" any more — the
 *      card grew a control row on 2026-12-10 and those are links too.)
 *   2. NO authoring control. The moment this page gets an Add link button it
 *      is a board, and a board takes a row from anyone who opens it — the
 *      roster is a free-text name, so "only Jillienne writes here" cannot be
 *      enforced on the page at all. The guarantee is `main`'s lock, and it
 *      only holds while the link is code. ⚠ Copy link, Open the build and the
 *      kebab are NOT that: they act on the link, they do not change it. So the
 *      check is on what a control is FOR, not on whether one exists.
 *   3. The link and the rail-foot Demo build link are the SAME address. They
 *      were deliberately not deduplicated (see `PrototypePanel.tsx`), so the
 *      only thing stopping them drifting to two different builds is this.
 *
 * THE CARD (2026-12-10). Jillienne, with Netlify's Projects grid beside her:
 * "make them large square cards, grab a thumbnail image from the atlas home
 * page … Make the Prototype page slightly different then the rest of the pages
 * on the hub." The shot is a FILE under `public/`, referenced by path, so a
 * rename or a tidy-up of that folder breaks it silently — a 404'd `<img>` draws
 * nothing and throws nothing. The disk check below is the only thing that would
 * notice.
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

  it('puts the Atlas Home shot on the card — and the file is really there', () => {
    const { container } = render(<PrototypePanel />)
    const img = container.querySelector('img')
    expect(img, 'the card lost its thumbnail').not.toBeNull()
    expect(img).toHaveAttribute('src', PROTOTYPE_THUMB)
    /* ⚠ THE ONE CHECK THAT CANNOT BE DONE IN THE BROWSER. jsdom does not fetch
       the image, and a real browser renders a broken one as empty space, so
       nothing but the filesystem can say whether the path still resolves. */
    expect(
      existsSync(resolve(process.cwd(), 'public', PROTOTYPE_THUMB.replace(/^\//, ''))),
      `${PROTOTYPE_THUMB} is not in public/ — re-capture it or fix the path`,
    ).toBe(true)
  })

  it('leaves the shot decorative, because the link already says what it is', () => {
    /* An `alt` describing the screenshot would be read out after the link's own
       label and say the same thing twice. The `aria-label` on the anchor is the
       name; the picture is decoration. */
    const { container } = render(<PrototypePanel />)
    expect(container.querySelector('img')).toHaveAttribute('alt', '')
  })

  it('keeps the card down to the shot and its name', () => {
    /* 2026-12-10, Jillienne: "i dont need … any of the description Text in the
       white card space." A sentence creeping back under the title is the card
       turning into a row again, which is the one thing this page is not. */
    const { container } = render(<PrototypePanel />)
    const card = container.querySelector('.cre-prototype-card')!
    expect(card.querySelectorAll('h3')).toHaveLength(1)
    /* One short line under the title — the Shipped stamp — and nothing with a
       sentence in it. The length is the test: a blurb cannot hide under a
       `<p>` budget of 40 characters. */
    const paras = [...card.querySelectorAll('p')]
    expect(paras).toHaveLength(1)
    expect((paras[0].textContent ?? '').length).toBeLessThanOrEqual(40)
  })

  it('carries exactly one card, and every link on it goes to the same build', () => {
    const { container } = render(<PrototypePanel />)
    expect(container.querySelectorAll('.cre-prototype-card')).toHaveLength(1)
    /* The card, Open the build, and Open in this tab are three anchors for ONE
       destination. A fourth href would mean a second prototype arrived without
       a second card — the shape the five-row section came back as last time. */
    const hrefs = new Set([...container.querySelectorAll('a')].map((a) => a.getAttribute('href')))
    expect([...hrefs]).toEqual([PROTOTYPE_HREF])
  })

  it('has nothing to author with — the controls act on the link, they do not change it', () => {
    /* ⚠ NOT "no buttons". The card has three, and that is fine; a board is not
       defined by having controls but by taking a row from whoever is looking.
       So: no field to type into, no form to submit, and no control whose name
       is about adding, editing or removing. A board grows its controls under
       whatever label is handy, and those are the labels. */
    const { container } = render(<PrototypePanel />)
    expect(container.querySelectorAll('input, textarea, select, form')).toHaveLength(0)
    const names = [...container.querySelectorAll('button, a')].map(
      (el) => `${el.getAttribute('aria-label') ?? ''} ${el.textContent ?? ''}`,
    )
    for (const n of names) {
      expect(n, `"${n.trim()}" sounds like authoring`).not.toMatch(
        /\badd\b|\bedit\b|\bnew\b|\bdelete\b|\bremove\b|\brename\b/i,
      )
    }
  })

  it('says when the build was cut, from the commit the build was cut from', () => {
    /* `__SHIPPED_AT__` is a Vite `define`, so it is a real value in Vitest too.
       The expected text comes from the same formatter rather than a hard-coded
       date — otherwise this case fails every time main ships. */
    render(<PrototypePanel />)
    expect(screen.getByText(`Shipped ${shippedLabel()}`)).toBeInTheDocument()
  })

  it('copies the ABSOLUTE address, which is the thing you can paste', () => {
    /* A bare `/dashboard-rebrand?…` in Slack is not a link. The one bug this
       control can have is copying the href as written. */
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
    render(<PrototypePanel />)
    return userEvent.click(screen.getByRole('button', { name: /copy link/i })).then(() => {
      expect(writeText).toHaveBeenCalledWith(new URL(PROTOTYPE_HREF, window.location.origin).href)
      vi.unstubAllGlobals()
    })
  })

  it('opens the kebab, and closes it on Escape', async () => {
    render(<PrototypePanel />)
    const kebab = screen.getByRole('button', { name: /more for the atlas demo/i })
    expect(kebab).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(kebab)
    expect(kebab).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('menu')).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).toBeNull()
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

  it('is the front door — a bare `/` opens it', () => {
    /* 2026-12-10, Jillienne: "default the user on the Prototypes page instead
       of design page." It was Design for the fortnight after Prototypes came
       back into the rail, deliberately — the rail's first row and the landing
       page were held apart. They are one again.

       ⚠ THE ADDRESS WITH NO `?section=` IS THE ONE THAT MOVED. The page drops
       `?section=` for whatever `DEFAULT_SECTION` names, so this case and the
       one above it are the same page reached two ways; if the default moves
       again, this fails and the other does not. */
    render(
      <MemoryRouter initialEntries={['/']}>
        <UxDashboardPage />
      </MemoryRouter>,
    )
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
