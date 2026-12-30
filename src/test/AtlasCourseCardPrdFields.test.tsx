import type React from 'react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import { FEATURE_FLAGS, FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { LearningPathsPanelProvider } from '@/components/learning/LearningPathsPanelContext'
import { JumpBackInPanelProvider } from '@/components/dashboard/JumpBackInPanelContext'
import { PlatformShell } from '@/components/layout/PlatformShell'
import { AtlasCourseCardFigmaV2 } from '@/components/compass/AtlasCourseCardFigmaV2'
import { DeviceFrame, DeviceFrameProvider, DeviceFrameToggle } from '@/components/layout/DeviceFrameContext'
import { ATLAS_MY_COURSES, atlasCoursesFor, atlasHomeStateFor } from '@/data/atlasCourseCards'
import { myCoursesFor } from '@/data/myCoursesFixtures'

/**
 * THE MY COURSES CARD, TO THE PRD — 2026-11-23, section 3 of the My Courses
 * PRD (Chi Wang, 2026-11-16). The card outright since 2026-12-02 — its Old card /
 * New card flag was retired with the new card decided.
 *
 * Four things the PRD makes non-negotiable, pinned here: the Completed card's
 * button is a LINK to a certificate and is not disabled ("No dead ends"); every
 * status draws its own date line; a course with no description says so rather
 * than drawing nothing; and the progress bar exposes its number to assistive
 * tech, not only its width.
 */
afterEach(cleanup)

const BASELINE = 'jill-atlas-main'
/* The Atlas card, the PRD copy of it. Library on or off is each test's own. */
/* The card has no button and no links — the decision of 2026-11-23, and the only state since the Shown / Hidden control was
   retired on 2026-11-25 ("decision made, ctas will be hidden, remove the flag"). Its Certificate link lives at the foot. */
/* …and the Home course's card on its own record, not the Affidavit journey's stage (2026-12-02) — that is its own test. */
/* No `atlas-extension-offer:v1` pin since 2026-12-11 — the flag was decided (V3) and retired, so the one case here that
   reads Home's access row reads it in the standing band. */
const PINS = 'atlas-pages-quick-links:hidden,atlas-courses-card-style:atlas,atlas-courses-card-affidavit:off,atlas-courses-access-ended:off,atlas-upsell-band:off' // V2 — the access-ended V3 has its own file (2026-12-14)

function renderShell(rawQuery: string) {
  const query = rawQuery.includes('ff=') ? rawQuery.replace('ff=', `ff=${PINS},`) : `${rawQuery}&ff=${PINS}`
  // On `window.location` too — `?ff=` overrides are read straight off it (see AtlasLearningPages.test.tsx).
  window.history.replaceState({}, '', `/dashboard-rebrand?demo=1&${query}`)
  return render(
    <MemoryRouter initialEntries={[`/dashboard-rebrand?demo=1&${query}`]}>
      <AccountProvider>
        <FeatureFlagProvider>
          <LearningPathsPanelProvider>
            <JumpBackInPanelProvider>
              <PlatformShell />
            </JumpBackInPanelProvider>
          </LearningPathsPanelProvider>
        </FeatureFlagProvider>
      </AccountProvider>
    </MemoryRouter>,
  )
}

/** The card on its own — for the tests about its link and its click. */
function renderCard(ui: React.ReactElement) {
  window.history.replaceState({}, '', '/dashboard-rebrand?demo=1')
  return render(
    <MemoryRouter initialEntries={['/dashboard-rebrand?demo=1']}>
      <AccountProvider>
        <FeatureFlagProvider>
          {/* The sheet's Outline resolves its path through the Learning Paths panel, as Home does (2026-11-24). */}
          <LearningPathsPanelProvider>{ui}</LearningPathsPanelProvider>
        </FeatureFlagProvider>
      </AccountProvider>
    </MemoryRouter>,
  )
}

/** The six design cards — one per status, two in progress: inside the warning window and well outside it (2026-11-24). */
const DESIGN_CARDS = `section=courses&version=${BASELINE}&ff=atlas-courses-from-library:off`
/** The learner's library — thirteen records, some with no description. */
const LIBRARY = `section=courses&version=${BASELINE}&ff=atlas-courses-from-library:on`

/* ⚠ ONE SPACE AT EVERY ELEMENT BOUNDARY — the row is spans on a flex `gap`, so `textContent` reads "Access Ends:05/25/2026,13
   daysto complete" (the same trap AtlasCourseExpiry.test.tsx's metaRow names). */
const dateLines = () =>
  screen.getAllByTestId('atlas-card-date').map((el) => {
    // Text NODES, not leaf elements: the date and its comma share one span, so a leaf-element walk would drop the date.
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    const parts: string[] = []
    while (walker.nextNode()) parts.push(walker.currentNode.textContent ?? '')
    return parts.join(' ').replace(/\s+/g, ' ').replace(/ ,/g, ',').trim()
  })

describe('the Completed card', () => {
  it('draws Certificate as a live link at the foot, not a disabled Completed button', () => {
    renderShell(DESIGN_CARDS)
    // One issued certificate among the design cards; the other completed card's is pending and draws no link.
    const link = screen.getByTestId('card-certificate-link')
    /* INSIDE THE SHELL the link is the shell's own certificates page, not /my-learning/certificates: AppLayout blocks that
       route from inside the rebrand with a toast, so the product route would be a dead end here. Found by clicking it. */
    expect(link.getAttribute('href')).toContain('section=certificates')
    expect(link.getAttribute('href')).not.toContain('/my-learning/')
    expect(link.hasAttribute('disabled')).toBe(false)
    expect(link.getAttribute('aria-disabled')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Completed' })).toBeNull()
  })

  it('links to the product route when nothing re-points it', () => {
    const done = ATLAS_MY_COURSES.find((c) => c.completed)!
    renderCard(<AtlasCourseCardFigmaV2 data={done} />)
    expect(screen.getByTestId('card-certificate-link').getAttribute('href')).toBe('/my-learning/certificates')
  })

  /* "No dead ends": every completed card has somewhere to go, and only a
     completed card has it — an unfinished course has no certificate to view. */
  it('resolves a certificate link for every completed course in the library, and for no other', () => {
    const cards = atlasCoursesFor('xcel')
    expect(cards.some((c) => c.completed)).toBe(true)
    for (const c of cards) {
      if (c.completed) expect(c.certificateHref).toMatch(/\/my-learning\/certificates/)
      else expect(c.certificateHref).toBeUndefined()
      // Pending only ever on a completed course (2026-11-24).
      if (c.certificatePending) expect(c.completed).toBe(true)
    }
  })

  /* The card before it set `pointerEvents: 'none'` on the disabled button so a
     click fell through to the article's `onOpen`. A live link must not — the
     button goes to the certificate, the rest of the card still goes Home. */
  it('does not open Home when the link is clicked, while the card around it still does', () => {
    const onOpen = vi.fn()
    const done = ATLAS_MY_COURSES.find((c) => c.completed)!
    renderCard(<AtlasCourseCardFigmaV2 data={done} onOpen={onOpen} />)
    fireEvent.click(screen.getByTestId('card-certificate-link'))
    expect(onOpen).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('article', { name: done.title }))
    expect(onOpen).toHaveBeenCalledTimes(1)
  })
})

describe('the date line', () => {
  it('draws the PRD’s three shapes across the design cards — every status on screen at once', () => {
    renderShell(DESIGN_CARDS)
    const lines = dateLines()
    // mm/dd/yyyy, in the Home course head's wording (2026-11-24) — and ONLY on live courses: the expired and completed
    // cards say their dates on the pill and the status row instead ("showing elsewhere on card", the same day).
    // "(N days)" in parentheses, and on the completed card too (2026-11-24).
    expect(lines.every((l) => /^Access Ends: \d{2}\/\d{2}\/\d{4}, \(\d+ days?\)$/.test(l))).toBe(true)
    expect(lines).toHaveLength(ATLAS_MY_COURSES.filter((c) => c.badge !== 'Expired').length)
    expect(lines.some((l) => /^Expired:/.test(l))).toBe(false)
    expect(lines.some((l) => /^Completed:/.test(l))).toBe(false)
  })

  it('gives each library record the line its status calls for, and never an Enrolled line', () => {
    const cards = atlasCoursesFor('xcel')
    const seen = new Set<string>()
    for (const card of cards) {
      expect(card.availableDate).not.toBe('')
      if (card.badge === 'Expired') {
        expect(card.dateLabel).toBe('Expired:')
        expect(card.availableTime).toBeUndefined()
      } else {
        // Live and completed alike (2026-11-24): the access line, "(N days)" in parentheses.
        expect(card.dateLabel).toBe('Access Ends:')
        expect(card.availableTime).toMatch(/^\(\d+ days?\)$/)
      }
      seen.add(card.dateLabel!)
    }
    expect([...seen].sort()).toEqual(['Access Ends:', 'Expired:'])
  })

  it('draws no score or last-progress line under the date — the pill and the marker carry them (2026-11-24)', () => {
    renderShell(DESIGN_CARDS)
    expect(screen.queryByText('Score: 62%')).toBeNull()
    expect(screen.queryByText('Last progress: 62%')).toBeNull()
  })
})

describe('the description', () => {
  /* Hidden, and the flag retired (2026-11-24, Jillienne: "keep description hidden, and remove this flag"). The records keep
     their `description`; nothing on the card or on Home draws it. */
  it('is not drawn on the card, and there is no flag for it', () => {
    renderShell(LIBRARY)
    expect(screen.queryByText('Description coming soon')).toBeNull()
    const withOne = myCoursesFor('xcel').find((c) => !c.archived && c.description)!
    expect(screen.queryByText(withOne.description!)).toBeNull()
    expect(FEATURE_FLAGS.find((f) => f.key === 'atlas-course-description')).toBeUndefined()
  })

  it('is not drawn under the course title on Home either', () => {
    renderShell(`section=dashboard&version=${BASELINE}`)
    expect(screen.getByRole('heading', { level: 2, name: /Life and Health Pre-licensing/ })).toBeTruthy()
    expect(screen.queryByText(ATLAS_MY_COURSES[0].description!)).toBeNull()
  })
})

describe('the labels, the status and the progress', () => {
  /* The shared card's meta-row style (2026-11-23, Jillienne: "use this style for the State | Category | Line of
     Authority"): the values alone, hairlines between, no "State:" labels. */
  it('puts state, category and line of authority on every card as one ruled row, values only', () => {
    renderShell(DESIGN_CARDS)
    const rows = screen.getAllByTestId('atlas-card-facts')
    expect(rows).toHaveLength(ATLAS_MY_COURSES.length)
    for (const row of rows) {
      // The leaf spans only — each value sits inside a `display: contents` wrapper that carries the same text.
      const values = [...row.querySelectorAll('span:not([aria-hidden])')].filter((s) => s.children.length === 0).map((s) => s.textContent)
      expect(values).toHaveLength(3)
      // Abbreviated (2026-11-23, Jillienne: "to help with wrapping issues") — the design cards say "Florida"; the row says FL.
      expect(values[0]).toBe('FL')
      expect(row.querySelectorAll('[aria-hidden]')).toHaveLength(2)
    }
    expect(screen.queryByText(/^State:/)).toBeNull()
    expect(screen.queryByText('Florida', { selector: '[data-testid="atlas-card-facts"] span' })).toBeNull()
    expect(screen.getAllByText('Licensing').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Life and Health').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Property & Casualty').length).toBeGreaterThan(0) // the ampersand (2026-11-23)
  })

  /* 2026-11-24, Jillienne: "add a toggle that moves the title to the center of this section vertically so i can show someone
     and make a decision" — decided centred on 2026-11-25 and the control retired the same day ("set centered as default and
     remove this toggle"). The box itself is pinned under "gives every title the same 60px box". */
  it('has no title-alignment control any more', () => {
    expect(FEATURE_FLAGS.find((f) => f.key === 'atlas-courses-card-title-align')).toBeUndefined()
  })

  /* The type audit (2026-11-24): the date line in the status row's clothes — one ink, 400 label, 700 figures, 11 / 18. */
  it('draws the date line in the status row’s ink and weights', () => {
    renderShell(DESIGN_CARDS)
    const card = screen.getByRole('article', { name: 'Florida Life and Health Pre-licensing' })
    const date = within(card).getByTestId('atlas-card-date')
    const status = within(card).getByRole('progressbar').previousElementSibling as HTMLElement
    expect(date.style.color).toBe(status.style.color)
    expect(date.style.fontSize).toBe(status.style.fontSize)
    expect(date.style.lineHeight).toBe(status.style.lineHeight)
    expect((date.children[0] as HTMLElement).style.fontWeight).toBe('400')
    expect((date.children[1] as HTMLElement).style.fontWeight).toBe('700')
    expect((date.children[0] as HTMLElement).style.color).toBe('')
  })

  /* The type audit's four (2026-11-24, "do all"): one body size and line, lighter links, the pill at the 11px floor. */
  it('sets the body to one size and line — labels, date line and status row alike — with 600 links and an 11px pill', () => {
    renderShell(DESIGN_CARDS)
    const card = screen.getByRole('article', { name: 'Florida Life and Health Pre-licensing' })
    const facts = within(card).getByTestId('atlas-card-facts')
    const date = within(card).getByTestId('atlas-card-date')
    const status = within(card).getByRole('progressbar').previousElementSibling as HTMLElement
    for (const el of [facts, date, status]) {
      expect(el.style.fontSize).toBe('11px')
      expect(el.style.lineHeight).toBe('18px')
    }
    expect(facts.style.fontWeight).toBe('400')
    const details = within(card).getByRole('button', { name: 'Details' })
    expect(details.style.fontWeight).toBe('600')
    expect(details.style.lineHeight).toBe('18px')
    const pill = within(within(card).getByTestId('atlas-card-image')).getByText(/^Access Ends/).parentElement!
    expect(pill.style.fontSize).toBe('11px')
  })

  it('draws the hairline under the title block, not on the date line (2026-11-24)', () => {
    renderShell(DESIGN_CARDS)
    const card = screen.getByRole('article', { name: 'Florida Life and Health Pre-licensing' })
    const titleBlock = within(card).getByTestId('atlas-card-title-box').parentElement!.parentElement!
    expect(titleBlock.style.borderBottom).toContain('--color-primary-100') // lighter (2026-11-24; 200 for an hour)
    const date = within(card).getByTestId('atlas-card-date')
    expect(date.style.borderTop).toBe('')
    expect(date.style.borderBottom).toBe('')
  })

  it('gives every title the same 60px box, the title clamped at three lines and at the top (2026-11-24)', () => {
    renderShell(DESIGN_CARDS)
    const boxes = screen.getAllByTestId('atlas-card-title-box')
    expect(boxes).toHaveLength(ATLAS_MY_COURSES.length)
    for (const box of boxes) {
      expect(box.style.height).toBe('60px') // three lines of 20 (2026-11-24; 22 earlier that day)
      const h = box.querySelector('h3')!
      expect(h.style.lineHeight).toBe('20px')
      // Charcoal at rest; tokens.css lifts it to the primary ink on the card's hover (2026-11-24).
      expect(h.style.color).toContain('--color-neutral-800')
      expect(h.className).toContain('cre-atlas-card-v2-title')
      expect(box.style.alignItems).toBe('center') // the default since 2026-11-25; flex-start the day before
      expect(h.style.webkitLineClamp).toBe('3')
      expect(h.style.overflow).toBe('hidden')
    }
  })



  it('exposes the progress as a number — aria-valuenow between 0 and 100 — beside the status as text', () => {
    renderShell(DESIGN_CARDS)
    const bars = screen.getAllByRole('progressbar')
    expect(bars).toHaveLength(ATLAS_MY_COURSES.length)
    for (const bar of bars) {
      expect(bar.getAttribute('aria-valuemin')).toBe('0')
      expect(bar.getAttribute('aria-valuemax')).toBe('100')
      const now = Number(bar.getAttribute('aria-valuenow'))
      expect(Number.isInteger(now)).toBe(true)
      expect(now).toBeGreaterThanOrEqual(0)
      expect(now).toBeLessThanOrEqual(100)
    }
    for (const word of ['In Progress', 'Not Started']) expect(screen.getAllByText(word).length).toBeGreaterThan(0)
    // The completed card's status row carries its date (2026-11-24): "Completed - 03/18/2026".
    expect(screen.getByText('Completed - 03/18/2026')).toBeTruthy()
  })
})

describe('the labels', () => {
  /* The ruled row alone since 2026-11-24 (Jillienne: "set this one as default, remove the other options and this flag");
     the stacked and labelled layouts are an Archive row. */
  it('has no layout control any more, and no stacked or labelled markup', () => {
    expect(FEATURE_FLAGS.find((f) => f.key === 'atlas-courses-card-meta')).toBeUndefined()
    renderShell(DESIGN_CARDS)
    expect(screen.queryByText(/^State:/)).toBeNull()
    for (const row of screen.getAllByTestId('atlas-card-facts')) expect(row.querySelector('svg')).toBeNull()
  })
})

describe('Home follows the card it was opened from', () => {
  /* 2026-11-24, Jillienne: "when clicking on a card from the my courses page, it needs to update accordingly on this atlas
     home page, the access ends should match logic, as well as the course progress should match logic". */
  it('shows the card’s own access date, day count and progress on Home', () => {
    renderShell(`${DESIGN_CARDS}`)
    fireEvent.click(screen.getByRole('article', { name: 'Florida Health Insurance Pre-licensing' }))
    expect(screen.getByRole('heading', { level: 2, name: 'Florida Health Insurance Pre-licensing' })).toBeTruthy()
    const access = screen.getByTestId('atlas-extension-band').textContent!.replace(/\s+/g, ' ')
    expect(access).toContain('07/07/2026')
    // Eight weeks out since 2026-12-18 (no live card has more than two months left; ten months before), so Home counts
    // in days; what matters is that it is the card's window, not the bar's 30 days.
    expect(access).toMatch(/56 days/)
    expect(access).not.toContain('06/10/2026')
    // The card is at 30%; the ring and the Step 1 titles read it, not the bar's Developing 36%.
    expect(screen.queryByText(/36%/)).toBeNull()
    expect(screen.getAllByText(/30%/).length).toBeGreaterThan(0)
  })

  it('sets the bar to the nearest presets on the way', () => {
    const card = ATLAS_MY_COURSES.find((c) => c.id === 'demo-fl-health-prelicensing')!
    expect(atlasHomeStateFor(card)).toEqual({ progress: 'developing', expiry: '30' }) // eight weeks out since 2026-12-18; '400' when it ended in 2027
    const dueSoon = ATLAS_MY_COURSES.find((c) => c.badge === 'Due Soon')!
    expect(atlasHomeStateFor(dueSoon)).toEqual({ progress: 'developing', expiry: '7' }) // six days until, five usable
    const expired = ATLAS_MY_COURSES.find((c) => c.badge === 'Expired')!
    expect(atlasHomeStateFor(expired).expiry).toBe('-3')
  })
})

describe('an in-progress course well outside the warning window', () => {
  /* 2026-11-24, Jillienne: "another example of a card that is in progress that is more than 30 days until access expires so
     that its the normal atlas blue progress and there is no badge". */
  it('wears the plain In Progress pill, the primary blue fill, and a long access line', () => {
    renderShell(DESIGN_CARDS)
    const card = screen.getByRole('article', { name: 'Florida Health Insurance Pre-licensing' })
    // No pill on a plain in-progress course (2026-11-24: "in progress and not started do not need badges").
    expect(within(card).getByTestId('atlas-card-image').querySelector('span')).toBeNull()
    const fill = within(card).getByRole('progressbar').querySelector('span')!
    expect(fill.style.background).toContain('--color-primary-500') // the primary button's blue (2026-11-24; Info 400 before)
    expect(fill.style.width).toBe('30%')
    expect(within(card).getByTestId('atlas-card-date').textContent).toMatch(/Access Ends:07\/07\/2026,\(56 days\)/) // 03/01/2027 and 293 days before 2026-12-18
  })
})

describe('the countdown pill', () => {
  /* 2026-11-24, Jillienne: "Access ends indicator should only be showing if the course is ending in 7 days or less". The
     library's NFIP course has 21 days left and the record's sixty-day Due Soon badge — on this card it is plain In Progress. */
  it('counts down only inside the last week; outside it there is no pill at all', () => {
    renderShell(LIBRARY)
    const nfip = screen.getByRole('article', { name: 'Flood Insurance (NFIP) Training' })
    expect(within(nfip).getByTestId('atlas-card-image').querySelector('span')).toBeNull()
    const suitability = screen.getByRole('article', { name: 'Annuity Suitability Update' }) // 14 days left
    expect(within(suitability).getByTestId('atlas-card-image').querySelector('span')).toBeNull()
  })
})

describe('the hover', () => {
  /* 2026-11-24, Jillienne: "on hover, the text should all go to a darker color, and the blue cta color should be the stroke
     outline of the card". jsdom does not apply :hover, so the rules are pinned in the stylesheet itself. */
  it('rings the card in the primary blue and darkens every line of text — in tokens.css', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/tokens.css'), 'utf8')
    const hover = css.match(/\.cre-atlas-card-v2:hover \{[^}]+\}/)?.[0] ?? ''
    expect(hover).toContain('inset 0 0 0 1px color-mix(in srgb, var(--color-primary-500) 40%, var(--color-neutral-50))') // 40% (2026-11-24)
    for (const hook of ['__labels', '__dates', '__progress']) expect(css).toMatch(new RegExp(`\\.cre-atlas-card-v2:hover \\.cre-atlas-card-v2${hook}`))
    expect(css).toMatch(/\.cre-atlas-card-v2:hover \[data-testid='card-certificate-pending'\] \{ color: var\(--color-text-primary\) !important; \}/)
  })
})

describe('the phone', () => {
  /* 2026-11-24, Jillienne: "when the mobile icon is selected in the top, lets show the responsiveness". The Mobile icon sets
     Eric's Breakpoint control to Mobile Portrait; the frame scopes src/styles/home-breakpoints/mobile.css, which keys on
     the class hooks pinned here (jsdom does not run the stylesheet). */
  it('carries the class hooks the phone stylesheet keys on', () => {
    renderShell(DESIGN_CARDS)
    const card = screen.getByRole('article', { name: 'Florida Life and Health Pre-licensing' })
    expect(card.className).toContain('cre-atlas-card-v2')
    for (const hook of ['__image', '__title', '__labels', '__dates', '__progress', '__foot']) {
      expect(card.querySelector(`.cre-atlas-card-v2${hook}`), hook).toBeTruthy()
    }
    expect(card.parentElement!.className).toContain('cre-atlas-courses-grid')
  })

  it('draws the app inside the 402 frame when the Mobile icon is pressed, and clears it on Desktop', () => {
    // The toggle and the frame are AppLayout's, not the shell's — rendered on their own here, around a marker.
    window.history.replaceState({}, '', '/dashboard-rebrand?demo=1')
    render(
      <MemoryRouter initialEntries={['/dashboard-rebrand?demo=1']}>
        <AccountProvider>
          <FeatureFlagProvider>
            <DeviceFrameProvider>
              <DeviceFrameToggle />
              <DeviceFrame>
                <div data-testid="inside" />
              </DeviceFrame>
            </DeviceFrameProvider>
          </FeatureFlagProvider>
        </AccountProvider>
      </MemoryRouter>,
    )
    /* One icon and a menu since 2026-12-14 (the Compass rail's port); it was
       an icon per view. */
    const pick = (name: string) => {
      fireEvent.click(screen.getByRole('button', { name: /^Preview size:/ }))
      fireEvent.click(screen.getByRole('menuitemradio', { name }))
    }
    fireEvent.click(screen.getByRole('button', { name: /^Preview size:/ }))
    expect(screen.getByRole('menuitemradio', { name: 'Mobile view' }).hasAttribute('disabled')).toBe(false)
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Mobile view' }))
    const frame = document.querySelector('[data-home-bp="mobile"]') as HTMLElement
    expect(frame).toBeTruthy()
    expect(frame.style.width).toBe('402px')
    expect(frame.querySelector('[data-testid="inside"]')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Preview size: Mobile' })).toBeInTheDocument()
    pick('Desktop view')
    expect(document.querySelector('[data-home-bp="mobile"]')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /^Preview size:/ }))
    expect(screen.getByRole('menuitemradio', { name: 'Mobile view' }).getAttribute('aria-checked')).toBe('false')
  })
})

describe('the Expired pill', () => {
  /* 2026-11-23, Jillienne: "Expired badge should be a dark charcoal color". Charcoal on THIS card only — the shared pill's
     catalog is unchanged, so the 2026-11-18 card keeps Error 100 (pinned under "the flag off"). */
  it('is light grey — Neutral 100 with the primary ink — on the plain expired card', () => {
    /* ⚠ THE DATE IS NOT WHAT FINDS THIS PILL ANY MORE (2026-12-08). It read
       `getByText('Expired - 04/20/2026')`, which was the pill's own label
       until the date moved down to the status row and the pill took up
       whether an extension can still be bought. The string still existed, in
       the row at the foot — so this case went on matching, took that span's
       parent, and asserted the PROGRESS ROW's background. Found by label, and
       both labels, so neither pill can quietly lose its tone.

       ⚠ AND BOTH ARE GREY ON PURPOSE (2026-12-08, Jillienne: "add another
       course card that is just expired that keeps the gray black").
       `PILL_TONES` is keyed by status and both of these ARE `expired`; a tone
       of its own for the extendable one means a new `AtlasCourseStatus`. The
       LABEL carries the difference, and this pins that the tone does not. */
    renderShell(DESIGN_CARDS)
    // The label sits in an inner span since 2026-11-24; the pill is its parent.
    const pill = screen.getByText('Expired', { selector: 'span' }).parentElement!
    // Light grey with the primary ink since 2026-11-24 ("light gray background, and black text"; charcoal before).
    expect(pill.style.background).toContain('--color-neutral-100')
    expect(pill.style.color).toContain('--color-text-primary')
  })

  it('goes amber when an extension can still be bought — the countdown’s own', () => {
    /* 2026-12-08, Jillienne: "give it one … amber". Both expired cards were
       grey for an hour, the label carrying the whole difference.
     *
     * ⚠ THE SAME AMBER AS THE COUNTDOWN, asserted against that pill rather
       than against the `color-mix` string, which is the point of the change:
       both say "there is still something you can do about this", one before
       the date and one after it. Written as a literal here, a fourth warm
       tint a shade off could be introduced and this would go on passing.
     *
     * ⚠ AND THE INK IS NOT CARRIED OVER. `expired` pins Text Primary for a
       grey ground; spread onto amber it would be the one pill in the catalog
       wearing an ink picked for a different fill. */
    renderShell(DESIGN_CARDS)
    const amber = screen.getByText('Expired - Purchase Extension', { selector: 'span' }).parentElement!
    const countdown = screen.getByText(/^Access Ends \d+ days?$/, { selector: 'span' }).parentElement!
    expect(amber.style.background).toBe(countdown.style.background)
    expect(amber.style.color).not.toContain('--color-text-primary')
  })

  it('tells the two kinds of expired apart in the label, and dates both at the foot', () => {
    /* 2026-12-08, Jillienne: "include the Expired date here Expired -
       mm/dd/yyyy", then "Expired - Purchase Extension is another badge we
       need to account for".
     *
     * ⚠ THE PAIR IS THE ASSERTION. One expired course can still be bought
       back and one cannot, and that is the only thing in this grid a learner
       can act on — so the pill says it and the status row carries the date
       for both. Asserted together because each half reads as correct alone:
       two pills saying "Expired" is a grid that has lost a distinction, and
       two saying "Purchase Extension" is one that invented an offer. */
    renderShell(DESIGN_CARDS)
    const extendable = screen.getByRole('article', { name: 'Florida Personal Lines Pre-licensing' })
    const plain = screen.getByRole('article', { name: 'Florida Surplus Lines Pre-licensing' })
    expect(within(extendable).getByText('Expired - Purchase Extension')).toBeTruthy()
    expect(within(plain).getByText('Expired')).toBeTruthy()
    /* The date is at the FOOT on both, in the milestone format every
       Completed: / Expired: line uses — and it is NOT in the plain card's
       pill as well, which is where it sat until today. */
    expect(within(extendable).getByText('Expired - 04/20/2026')).toBeTruthy()
    expect(within(plain).getAllByText('Expired - 11/30/2025')).toHaveLength(1)
  })

  it('draws the other pills as half-strength tints of the catalog’s fills', () => {
    renderShell(DESIGN_CARDS)
    // Half-strength tints of the catalog's fills (2026-11-24: "50% lighter").
    expect(screen.getByText(/^Access Ends \d+ days?$/, { selector: 'span' }).parentElement!.style.background).toContain('color-mix(in srgb, var(--color-warning-300) 50%')
    expect(screen.getAllByText(/^Failed/, { selector: 'span' })[0].parentElement!.style.background).toContain('color-mix(in srgb, var(--color-error-100) 50%')
  })
})

describe('Details →', () => {
  /* 2026-11-24, Jillienne: "bring back the Details link in the bottom right of the card, with a arrow icon pointing right,
     clicking it will trigger the sheet view". Under the title on the 2026-11-18 card, under the button for a day. */
  it('is the last thing on the card, after the progress bar', () => {
    renderShell(DESIGN_CARDS)
    const card = screen.getByRole('article', { name: 'Florida Life and Health Pre-licensing' })
    const details = within(card).getByRole('button', { name: 'Details' })
    expect(details.querySelector('svg')).toBeTruthy()
    expect(within(card).getByRole('progressbar').compareDocumentPosition(details) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(card.lastElementChild!.contains(details)).toBe(true)
    // No button and no links on the card itself — decided 2026-11-23, the control retired 2026-11-25.
    expect(within(card).queryByRole('button', { name: /Resume Course|Begin Course|Retake Course|Review Course/ })).toBeNull()
    expect(within(card).queryByRole('link', { name: 'View Certificate' })).toBeNull()
  })

  /* 2026-11-24, Jillienne: "when completed, add another link style cta, on the left of this line. it will be Award icon +
     Certificate". Only on a finished course; to the same place View Certificate goes. */
  it('puts an Award + Certificate link at the left of the foot on a completed card, and nowhere else', () => {
    renderShell(`${DESIGN_CARDS}`)
    const done = screen.getByRole('article', { name: 'FL Preferred Business Practices for the Insurance Producer' })
    const cert = within(done).getByTestId('card-certificate-link')
    expect(cert.textContent).toBe('Certificate')
    expect(cert.querySelector('svg')).toBeTruthy()
    expect(cert.getAttribute('href')).toContain('section=certificates')
    const details = within(done).getByRole('button', { name: 'Details' })
    expect(cert.compareDocumentPosition(details) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    const live = screen.getByRole('article', { name: 'Florida Life and Health Pre-licensing' })
    expect(within(live).queryByTestId('card-certificate-link')).toBeNull()
    // A finished course whose certificate is not yet issued: an hourglass and "Certificate Pending", not a link (2026-11-24).
    const pending = screen.getByRole('article', { name: 'Florida Ethics for Insurance Producers' })
    expect(within(pending).queryByTestId('card-certificate-link')).toBeNull()
    const note = within(pending).getByTestId('card-certificate-pending')
    expect(note.tagName).toBe('SPAN')
    expect(note.textContent).toBe('Certificate Pending')
    expect(note.querySelector('svg')).toBeTruthy()
  })

  it('opens the Course Details sheet, and does not open Home', () => {
    renderShell(`${DESIGN_CARDS}`)
    const card = screen.getByRole('article', { name: 'Florida Life and Health Pre-licensing' })
    fireEvent.click(within(card).getByRole('button', { name: 'Details' }))
    expect(screen.getByRole('dialog', { name: 'Florida Life and Health Pre-licensing details' })).toBeTruthy()
    expect(screen.getByRole('article', { name: 'Florida Life and Health Pre-licensing' })).toBeTruthy()
  })

  /* 2026-11-24, Jillienne: "that sheet view should give the user the same ctas that are currently available as if this
     course was active in the atlas home" — Home's course head's buttons, per status. */
  it('offers Home’s buttons for the course, per status', () => {
    const expectActions = (title: string, labels: string[]) => {
      cleanup()
      renderShell(`${DESIGN_CARDS}`)
      const card = screen.getByRole('article', { name: title })
      fireEvent.click(within(card).getByRole('button', { name: 'Details' }))
      const dialog = screen.getByRole('dialog', { name: `${title} details` })
      expect(within(dialog).queryAllByTestId('sheet-action').map((b) => b.textContent)).toEqual(labels)
    }
    // The primary verb leads, always (2026-11-24: "primary cta should always be at the top"). Purchase Extension is the
    // deadline box's, not the row's, since the same afternoon.
    expectActions('Florida Life and Health Pre-licensing', ['Resume Course', 'Course Overview'])
    expectActions('Florida Health Insurance Pre-licensing', ['Resume Course', 'Course Overview'])
    expectActions('Florida Property & Casualty', ['Begin Course', 'Course Overview'])
    expectActions('Florida Property & Casualty Practice Exam', ['Retake Course', 'Course Overview'])
    expectActions('FL Preferred Business Practices for the Insurance Producer', ['Review Course', 'Course Overview', 'View Certificate'])
    // Not yet issued: nothing to view (2026-11-24).
    expectActions('Florida Ethics for Insurance Producers', ['Review Course', 'Course Overview'])
    // Expired: no row at all — the box's Purchase Extension is the whole sheet's action, as Home reshapes the head.
    expectActions('Florida Personal Lines Pre-licensing', [])
  })

  /* 2026-11-24, Jillienne: "add the progress bar in the sheet view, above the CTAs" — the card's own block, under the labels. */
  it('carries the card’s status row and bar under the labels, above the buttons', () => {
    renderShell(`${DESIGN_CARDS}`)
    const card = screen.getByRole('article', { name: 'Florida Life and Health Pre-licensing' })
    fireEvent.click(within(card).getByRole('button', { name: 'Details' }))
    const dialog = screen.getByRole('dialog', { name: 'Florida Life and Health Pre-licensing details' })
    const block = within(dialog).getByTestId('sheet-progress')
    expect(block.textContent).toContain('In Progress')
    expect(block.textContent).toContain('45%')
    const bar = within(block).getByRole('progressbar')
    expect(bar.getAttribute('aria-valuenow')).toBe('45')
    const labels = within(dialog).getByTestId('sheet-labels')
    const first = within(dialog).getAllByTestId('sheet-action')[0]
    expect(labels.compareDocumentPosition(block) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(block.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  /* 2026-11-24, Jillienne: "add an Outline section with whatever is showing in this section on the home page" — Step 1's six
     rows, the lesson count from the card's percent, the ticks from the ladder rung nearest it. */
  it('lists Step 1’s rows as Home draws them, after the Description', () => {
    renderShell(`${DESIGN_CARDS}`)
    const card = screen.getByRole('article', { name: 'Florida Life and Health Pre-licensing' })
    fireEvent.click(within(card).getByRole('button', { name: 'Details' }))
    const dialog = screen.getByRole('dialog', { name: 'Florida Life and Health Pre-licensing details' })
    const head = within(dialog).getByRole('heading', { level: 3, name: 'Outline' })
    expect(within(dialog).getByRole('heading', { level: 3, name: 'Description' }).compareDocumentPosition(head) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    const rows = [...within(dialog).getByTestId('sheet-outline').querySelectorAll('li')]
    expect(rows.map((r) => r.textContent)).toEqual([
      expect.stringMatching(/^Pre-Licensing Education \(\d+ of \d+ completed\)$/),
      'Certification Exam',
      'Prep Review (23)',
      'State Exam Simulators (3)',
      'Affidavit',
      'Survey & Certificate',
    ])
    // At 45% the lesson row is the current one; nothing above it to tick.
    expect(rows.map((r) => r.getAttribute('data-state'))).toEqual(['current', 'later', 'later', 'later', 'later', 'later'])
  })

  /* 2026-11-24, Jillienne: the deadline and Purchase Extension "in its own message box". Home's tiers, the quiet copy,
     above the buttons, the button in the box only. */
  it('boxes the deadline and Purchase Extension above the buttons, toned by Home’s tiers', () => {
    const open = (title: string) => {
      cleanup()
      renderShell(`${DESIGN_CARDS}`)
      fireEvent.click(within(screen.getByRole('article', { name: title })).getByRole('button', { name: 'Details' }))
      return screen.getByRole('dialog', { name: `${title} details` })
    }
    // Five usable days: amber, "Access ends in 5 days", the outlined button in the tone.
    let dialog = open('Florida Life and Health Pre-licensing')
    let box = within(dialog).getByTestId('sheet-extension-box')
    expect(box.getAttribute('data-tier')).toBe('soon')
    expect(box.textContent).toContain('Access ends in 5 days')
    expect(box.textContent).toContain('Your access to this course ends 05/17/2026.')
    // To the storefront, in a new tab (2026-11-24: "it goes to ecomm site").
    const ext = within(box).getByRole('link', { name: 'Purchase Extension' })
    expect(ext.getAttribute('href')).toBe('https://www.xcelsolutions.com/')
    expect(ext.getAttribute('target')).toBe('_blank')
    expect(within(dialog).queryAllByTestId('sheet-action').map((b) => b.textContent)).not.toContain('Purchase Extension')
    // Above the buttons.
    expect(box.compareDocumentPosition(within(dialog).getAllByTestId('sheet-action')[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    // Expired: neutral, past tense, the button primary and alone.
    dialog = open('Florida Personal Lines Pre-licensing')
    box = within(dialog).getByTestId('sheet-extension-box')
    expect(box.getAttribute('data-tier')).toBe('expired')
    expect(box.textContent).toContain('Access ended 04/20/2026')
    expect(within(box).getByRole('link', { name: 'Purchase Extension' }).className).toContain('cre-atlas-card-primary')
    // Outside the week, nothing.
    dialog = open('Florida Health Insurance Pre-licensing')
    expect(within(dialog).queryByTestId('sheet-extension-box')).toBeNull()
  })

  /* 2026-12-08, Jillienne: "if the expired is grey, they should not have a purchase extension option, it would be a
     Purchase Course". */
  it('offers the COURSE, not an extension, where the grey pill says the extension has lapsed', () => {
    const open = (title: string) => {
      cleanup()
      renderShell(`${DESIGN_CARDS}`)
      fireEvent.click(within(screen.getByRole('article', { name: title })).getByRole('button', { name: 'Details' }))
      return screen.getByRole('dialog', { name: `${title} details` })
    }
    /* ⚠ THE PAIR, IN ONE CASE. Both cards are expired and both open a box; the whole of what is being pinned is that
       the two boxes do NOT say the same thing. Asserted apart, each would go on passing while the other drifted — and a
       grey card offering an extension is exactly the failure that renders perfectly. */
    let box = within(open('Florida Personal Lines Pre-licensing')).getByTestId('sheet-extension-box')
    const extendable = within(box).getByTestId('sheet-extension')
    expect(extendable.textContent).toBe('Purchase Extension')
    expect(box.textContent).toContain('Your access to this course has ended.')
    box = within(open('Florida Surplus Lines Pre-licensing')).getByTestId('sheet-extension-box')
    const lapsed = within(box).getByTestId('sheet-extension')
    expect(lapsed.textContent).toBe('Purchase Course')
    /* ⚠ AND THE LINE SAYS WHY, not just the button (2026-12-08: "reword it"). With both boxes reading "Your access to
       this course has ended" the two verbs were the only difference on screen, which reads as a slip. */
    expect(box.textContent).toContain('Your access has ended and this course can no longer be extended.')
    // Still the storefront, still a new tab — only the verb changed.
    expect(lapsed.getAttribute('href')).toBe(extendable.getAttribute('href'))
    expect(lapsed.getAttribute('target')).toBe('_blank')
  })

  it('wires the course verb to the card’s action, and View Certificate to the shell’s certificates page', () => {
    const onAction = vi.fn()
    const live = ATLAS_MY_COURSES.find((c) => c.actionLabel === 'Resume Course')!
    renderCard(<AtlasCourseCardFigmaV2 data={live} onAction={onAction} />)
    fireEvent.click(screen.getByRole('button', { name: 'Details' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Resume Course' }))
    expect(onAction).toHaveBeenCalledTimes(1)
    cleanup()
    const done = ATLAS_MY_COURSES.find((c) => c.completed)!
    renderCard(<AtlasCourseCardFigmaV2 data={done} certificateTo="?section=certificates" />)
    fireEvent.click(screen.getByRole('button', { name: 'Details' }))
    expect(within(screen.getByRole('dialog')).getByRole('link', { name: 'View Certificate' }).getAttribute('href')).toContain('section=certificates')
  })

  it('draws the ruled labels row under the sheet title, before the buttons', () => {
    renderShell(`${DESIGN_CARDS}`)
    const card = screen.getByRole('article', { name: 'Florida Life and Health Pre-licensing' })
    fireEvent.click(within(card).getByRole('button', { name: 'Details' }))
    const dialog = screen.getByRole('dialog', { name: 'Florida Life and Health Pre-licensing details' })
    const labels = within(dialog).getByTestId('sheet-labels')
    expect([...labels.querySelectorAll('span:not([aria-hidden])')].filter((s) => !s.children.length).map((s) => s.textContent)).toEqual(['FL', 'Licensing', 'Life and Health'])
    const first = within(dialog).getAllByTestId('sheet-action')[0]
    expect(labels.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('lists no fact rows in the body — the ruled row under the title says them once (2026-11-24) — with a Description sub-header', () => {
    renderShell(`${DESIGN_CARDS}`)
    const card = screen.getByRole('article', { name: 'Florida Life and Health Pre-licensing' })
    fireEvent.click(within(card).getByRole('button', { name: 'Details' }))
    const dialog = screen.getByRole('dialog', { name: 'Florida Life and Health Pre-licensing details' })
    expect(dialog.querySelector('dl')).toBeNull()
    expect(within(dialog).queryByText('State')).toBeNull()
    expect(within(dialog).getByRole('heading', { level: 3, name: 'Description' })).toBeTruthy()
    // 24 above the buttons and a Primary 100 rule under them (2026-11-24).
    const actions = within(dialog).getAllByTestId('sheet-action')[0].parentElement!
    expect(actions.style.marginTop).toBe('24px')
    expect((actions.nextElementSibling as HTMLElement).style.background).toContain('--color-primary-100')
  })
})

