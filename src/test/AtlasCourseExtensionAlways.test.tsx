import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import { FEATURE_FLAGS, FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { LearningPathsPanelProvider } from '@/components/learning/LearningPathsPanelContext'
import { AtlasCourseCardFigmaV3 } from '@/components/compass/AtlasCourseCardFigmaV3'
import { AtlasCourseCardFigmaV4 } from '@/components/compass/AtlasCourseCardFigmaV4'
import { aheadCountLabel } from '@/components/compass/atlasExtensionAhead'
import type { AtlasCourseCardData } from '@/components/compass/AtlasCourseCard'
import { ARCHIVED_ITEMS } from '@/data/archivedItems'
import { ATLAS_MY_COURSES, ATLAS_MY_COURSES_ACCESS_ENDED } from '@/data/atlasCourseCards'

/**
 * THE EXTENSION, ALWAYS ON OFFER — 2026-12-18, Jillienne. V4 is V3 plus the offer on a live course: an unfinished
 * course with more than seven days left gets a light blue box of its own. A finished course with access still live offers no extension; its certificate gets a green box. The last-week box and the ended states are V3's, unchanged. These tests read what the sheet
 * OFFERS and where, not how it looks.
 */
afterEach(cleanup)

type Card = typeof AtlasCourseCardFigmaV3
function openSheet(Card: Card, data: AtlasCourseCardData) {
  window.history.replaceState({}, '', '/dashboard-rebrand?demo=1')
  render(
    <MemoryRouter>
      <AccountProvider>
        <FeatureFlagProvider>
          <LearningPathsPanelProvider>
            <Card data={data} onOpen={() => {}} />
          </LearningPathsPanelProvider>
        </FeatureFlagProvider>
      </AccountProvider>
    </MemoryRouter>,
  )
  fireEvent.click(screen.getByRole('button', { name: /Details/ }))
}
const byId = (id: string) => [...ATLAS_MY_COURSES, ...ATLAS_MY_COURSES_ACCESS_ENDED].find((c) => c.id === id)!
const purchases = () => screen.queryAllByRole('link', { name: 'Purchase extension' })

const FAR_OFF = byId('demo-fl-health-prelicensing') // in progress, access to 07/07/2026, eight weeks out
const COMPLETED_LIVE = byId('demo-ny-preferred-business-practices') // completed, access to 06/10/2026
// No real course lacks an end date (Jillienne, 2026-12-18), so there is no demo card for this: a record without one
// is a fallback the sheet still has to survive.
const NO_END_DATE: AtlasCourseCardData = { ...FAR_OFF, expiresAt: undefined }
const LAST_WEEK = byId('xcel-ny-producer-prelicensing') // in progress, six days left

describe('an unfinished course with more than a week left', () => {
  it('has a box of its own: the date, how long is left, and the one purchase', () => {
    openSheet(AtlasCourseCardFigmaV4, FAR_OFF)
    const box = screen.getByTestId('sheet-extension-box')
    expect(box).toHaveAttribute('data-tier', 'ahead')
    expect(box).toHaveTextContent('Access ends 07/07/2026')
    expect(box).toHaveTextContent(/You have .+ left in this course/)
    expect(purchases()).toHaveLength(1)
    expect(box).toContainElement(purchases()[0])
    expect(purchases()[0]).toHaveAttribute('target', '_blank')
    // …UNDER the course's own buttons, which stay and come first.
    const overview = screen.getByRole('button', { name: 'Course Overview' })
    expect(screen.getByRole('button', { name: 'Resume Course' })).toBeInTheDocument()
    expect(overview.compareDocumentPosition(box) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
  it('is the light blue — not the warning amber, not the ended grey', () => {
    openSheet(AtlasCourseCardFigmaV4, FAR_OFF)
    const box = screen.getByTestId('sheet-extension-box')
    // Info 500's blue (`--color-info-blue-*`), its light step at half strength — never the warning or neutral ramps.
    const style = box.getAttribute('style') ?? ''
    expect(style).toContain('--color-info-blue-100')
    expect(style).toContain('--color-info-blue-300')
    expect(style).not.toMatch(/--color-(warning|neutral-100|error)/)
  })
  it('counts in weeks, and in days once 30 or fewer are left', () => {
    expect(aheadCountLabel(293)).toBe('41 weeks, 6 days')
    expect(aheadCountLabel(35)).toBe('5 weeks')
    expect(aheadCountLabel(31)).toBe('4 weeks, 3 days')
    expect(aheadCountLabel(30)).toBe('30 days')
    expect(aheadCountLabel(8)).toBe('8 days')
    openSheet(AtlasCourseCardFigmaV4, FAR_OFF)
    expect(screen.getByTestId('sheet-extension-box')).toHaveTextContent('You have 8 weeks left')
  })
})

describe('a record with no end date — a fallback, not a state a learner meets', () => {
  it('the row offers the extension, once, and there is no deadline box', () => {
    const data = NO_END_DATE
    openSheet(AtlasCourseCardFigmaV4, data)
    expect(screen.queryByTestId('sheet-extension-box')).toBeNull()
    const [link, ...rest] = purchases()
    expect(rest).toHaveLength(0)
    expect(link).toHaveAttribute('data-testid', 'sheet-action')
    expect(link).toHaveAttribute('target', '_blank')
    // …beside the course's own buttons, which stay.
    expect(screen.getByRole('button', { name: 'Course Overview' })).toBeInTheDocument()
  })

  it('a completed course keeps Review Course and its certificate', () => {
    openSheet(AtlasCourseCardFigmaV4, COMPLETED_LIVE)
    expect(screen.getByRole('button', { name: 'Review Course' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'View Certificate' })).toBeInTheDocument()
  })
})

describe('a finished course that can still be opened: the certificate has a box of its own', () => {
  it('green, above the buttons, saying when and how well, with the one View Certificate', () => {
    openSheet(AtlasCourseCardFigmaV4, COMPLETED_LIVE)
    const box = screen.getByTestId('sheet-certificate-box')
    expect(box).toHaveTextContent('Congratulations, you completed this course')
    expect(box).toHaveTextContent('You finished on 03/18/2026 with a score of 92%. Your certificate is ready to view and download.')
    expect(box.getAttribute('style')).toContain('color-mix(in srgb, var(--color-success-100) 50%')
    const links = screen.getAllByRole('link', { name: 'View Certificate' })
    expect(links).toHaveLength(1)
    expect(box).toContainElement(links[0])
    expect(box.compareDocumentPosition(screen.getByRole('button', { name: 'Review Course' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
  it('the row is the course’s two buttons and nothing else — no certificate, and no extension while access is live', () => {
    openSheet(AtlasCourseCardFigmaV4, COMPLETED_LIVE)
    expect(screen.getAllByTestId('sheet-action').map((b) => b.textContent)).toEqual(['Review Course', 'Course Overview'])
    expect(purchases()).toHaveLength(0)
  })
  it('a pending certificate has no box: there is nothing to open', () => {
    openSheet(AtlasCourseCardFigmaV4, { ...COMPLETED_LIVE, certificatePending: true })
    expect(screen.queryByTestId('sheet-certificate-box')).toBeNull()
    expect(screen.queryByRole('link', { name: 'View Certificate' })).toBeNull()
    expect(purchases()).toHaveLength(0) // finished and live: no extension either
  })
  it('once access has ended the amber box is unchanged, and View Certificate stays in the row', () => {
    openSheet(AtlasCourseCardFigmaV4, byId('demo-fl-title-agent-completed-access-ended'))
    expect(screen.queryByTestId('sheet-certificate-box')).toBeNull()
    expect(screen.getByRole('link', { name: 'View Certificate' })).toHaveAttribute('data-testid', 'sheet-action')
  })
  it('V3 keeps the three buttons in a row', () => {
    openSheet(AtlasCourseCardFigmaV3, COMPLETED_LIVE)
    expect(screen.queryByTestId('sheet-certificate-box')).toBeNull()
    expect(screen.getAllByTestId('sheet-action').map((b) => b.textContent)).toEqual(['Review Course', 'Course Overview', 'View Certificate'])
  })

  it.each([
    ['more than seven days left', FAR_OFF],
    ['no end date', NO_END_DATE],
    ['completed, access still live', COMPLETED_LIVE],
  ])('%s: V3, the archived card, offers nothing — the sheet as it was', (_name, data) => {
    openSheet(AtlasCourseCardFigmaV3, data)
    expect(purchases()).toHaveLength(0)
  })
})

describe('where the box already carries the purchase, V4 does not say it twice', () => {
  it('inside the last week: the box, above the buttons as it was, and no button in the row', () => {
    openSheet(AtlasCourseCardFigmaV4, LAST_WEEK)
    const box = screen.getByTestId('sheet-extension-box')
    expect(box.compareDocumentPosition(screen.getByRole('button', { name: 'Course Overview' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(within(box).getByTestId('sheet-extension')).toHaveTextContent('Purchase extension')
    expect(box).not.toHaveAttribute('data-tier', 'ahead')
    expect(purchases()).toHaveLength(1)
  })
  it.each(['demo-ny-personal-lines', 'demo-fl-title-agent-completed-access-ended'])('%s (access ended): the box alone', (id) => {
    openSheet(AtlasCourseCardFigmaV4, byId(id))
    expect(purchases()).toHaveLength(1)
    expect(screen.getByTestId('sheet-extension-box')).toContainElement(purchases()[0])
  })
  it('a certificate that has expired still offers the course, not an extension', () => {
    openSheet(AtlasCourseCardFigmaV4, byId('demo-fl-adjuster-certificate-expired'))
    expect(purchases()).toHaveLength(0)
    expect(screen.getByTestId('sheet-extension')).toHaveTextContent('Purchase course')
  })
})

describe('the amber boxes say where the learner stands, then what to do', () => {
  it('almost ending: the date, that the course is unfinished, and what an extension does', () => {
    openSheet(AtlasCourseCardFigmaV4, LAST_WEEK)
    const box = screen.getByTestId('sheet-extension-box')
    expect(box).toHaveTextContent('Your access ends 05/17/2026, and this course is not finished yet.')
    expect(box).toHaveTextContent('Purchase an extension to keep studying past that date.')
  })
  it('ended, unfinished: locked out, and how to get back in', () => {
    openSheet(AtlasCourseCardFigmaV4, byId('demo-ny-personal-lines'))
    expect(screen.getByTestId('sheet-extension-box')).toHaveTextContent(
      'You can no longer open this course, and it is not finished yet. Purchase an extension to get back in and complete it.',
    )
  })
  it('ended, completed: the certificate is still good, and the extension is for reviewing', () => {
    openSheet(AtlasCourseCardFigmaV4, byId('demo-fl-title-agent-completed-access-ended'))
    expect(screen.getByTestId('sheet-extension-box')).toHaveTextContent(
      'You finished this course and your certificate is still valid. To go back and review the lessons, purchase an extension.',
    )
  })
})

describe('the flag is retired', () => {
  it('is in neither catalog: V4 is the card whenever the access-ended states are on', () => {
    expect(FEATURE_FLAGS.find((f) => f.key === 'atlas-courses-extension-always')).toBeUndefined()
    expect(ARCHIVED_ITEMS.find((a) => a.id === 'atlas-courses-card-v3')?.restoreNote).toContain('AtlasCourseCardFigmaV3')
  })
})

describe('the demo data', () => {
  it('no live card has more than two months of access left', () => {
    const today = new Date(2026, 4, 11) // FIXTURE_TODAY_BASE
    for (const c of ATLAS_MY_COURSES) {
      if (!c.expiresAt) continue
      const [y, m, d] = c.expiresAt.split('-').map(Number)
      const days = Math.round((new Date(y, m - 1, d).getTime() - today.getTime()) / 86_400_000)
      expect(days, c.id).toBeLessThanOrEqual(61)
    }
  })
})
