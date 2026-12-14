import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import { FEATURE_FLAGS, FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { LearningPathsPanelProvider } from '@/components/learning/LearningPathsPanelContext'
import { JumpBackInPanelProvider } from '@/components/dashboard/JumpBackInPanelContext'
import { PlatformShell } from '@/components/layout/PlatformShell'
import { AtlasCourseCardFigmaV3 } from '@/components/compass/AtlasCourseCardFigmaV3'
import type { AtlasCourseCardData } from '@/components/compass/AtlasCourseCard'
import { ATLAS_MY_COURSES, ATLAS_MY_COURSES_ACCESS_ENDED } from '@/data/atlasCourseCards'
import { ACCESS_ENDED_COPY, accessEndedFor } from '@/data/courseAccessEnded'

/**
 * THE ACCESS-ENDED STATES — 2026-12-14, from Chi's My Courses review. Chi's rule (courseAccessEnded.ts): a course can
 * always be extended unless its certificate has expired. Amber = extend, grey = buy the course again; a completed,
 * extendable course keeps its certificate. These tests read what each card SAYS and OFFERS, not how it looks.
 */
afterEach(cleanup)

const TODAY = new Date(2026, 4, 11) // FIXTURE_TODAY_BASE

describe('the rule', () => {
  it('an ended course can always be extended — no window, however long ago', () => {
    expect(accessEndedFor({ expiresAt: '2026-05-12' }, TODAY)).toBeNull() // still has access
    expect(accessEndedFor({ expiresAt: '2026-05-11' }, TODAY)).toMatchObject({ kind: 'extend', endedOn: '05/11/2026' }) // the day it ends
    expect(accessEndedFor({ expiresAt: '2024-01-01' }, TODAY)?.kind).toBe('extend')
    expect(accessEndedFor({ expiresAt: '2024-01-01', completed: true, certificateExpiresAt: '2027-01-01' }, TODAY)?.kind).toBe('extend')
  })
  it('only an expired certificate stops it — even while access lasts', () => {
    expect(accessEndedFor({ completed: true, expiresAt: '2026-01-15', certificateExpiresAt: '2026-05-03' }, TODAY)).toMatchObject({
      kind: 'recertify',
      endedOn: '01/15/2026',
      certificateExpiredOn: '05/03/2026',
    })
    expect(accessEndedFor({ completed: true, expiresAt: '2026-09-01', certificateExpiresAt: '2026-05-03' }, TODAY)?.kind).toBe('recertify')
    // an unfinished course has no certificate to expire
    expect(accessEndedFor({ expiresAt: '2026-01-15', certificateExpiresAt: '2026-05-03' }, TODAY)?.kind).toBe('extend')
  })
})

function renderCard(data: AtlasCourseCardData) {
  window.history.replaceState({}, '', '/dashboard-rebrand?demo=1')
  return render(
    <MemoryRouter>
      <AccountProvider>
        <FeatureFlagProvider>
          <LearningPathsPanelProvider>
            <AtlasCourseCardFigmaV3 data={data} onOpen={() => {}} />
          </LearningPathsPanelProvider>
        </FeatureFlagProvider>
      </AccountProvider>
    </MemoryRouter>,
  )
}

const byId = (id: string) => [...ATLAS_MY_COURSES, ...ATLAS_MY_COURSES_ACCESS_ENDED].find((c) => c.id === id)!

/* The four cards, by fixture: [id, pill, CTA, certificate link?, kind] */
const STATES = [
  ['demo-ny-personal-lines', ACCESS_ENDED_COPY.pill.notCompleted, 'Purchase extension', false, 'extend'],
  ['demo-fl-surplus-lines-expired', ACCESS_ENDED_COPY.pill.notCompleted, 'Purchase extension', false, 'extend'],
  ['demo-fl-title-agent-completed-access-ended', ACCESS_ENDED_COPY.pill.completed, 'Purchase extension', true, 'extend'],
  ['demo-fl-adjuster-certificate-expired', ACCESS_ENDED_COPY.pill.recertify, 'Purchase course', false, 'recertify'],
] as const

describe('each access-ended card says what the learner can do', () => {
  it.each(STATES)('%s', (id, pill, _cta, certificate, kind) => {
    renderCard(byId(id))
    const card = screen.getByRole('article')
    expect(within(card).getByTestId('access-pill')).toHaveTextContent(pill)
    expect(within(card).getByTestId('access-pill')).toHaveAttribute('data-kind', kind)
    // NO purchase on the card — the card has no CTAs; Details opens the sheet that holds it.
    expect(within(card).queryByTestId('access-cta')).toBeNull()
    expect(within(card).queryByText(/Purchase/)).toBeNull()
    // A completed course keeps its certificate.
    expect(!!within(card).queryByTestId('card-certificate-link')).toBe(certificate)
    // "Expired" is the certificate's word only.
    if (kind === 'extend') expect(card.textContent).not.toMatch(/expired/i)
  })

  it('the access block names the date that ended it — and no deadline to extend', () => {
    renderCard(byId('demo-fl-title-agent-completed-access-ended'))
    // Spans on a flex gap, so textContent has no spaces between them.
    expect(screen.getByTestId('access-block').textContent).toContain('Access Ended:04/25/2026')
    expect(screen.getByTestId('access-block')).not.toHaveTextContent('Extend by')
    cleanup()
    renderCard(byId('demo-fl-adjuster-certificate-expired'))
    expect(screen.getByTestId('access-block').textContent).toContain('Certificate Expired:05/03/2026')
  })

  it('an unfinished card has no access block — its status row says it', () => {
    renderCard(byId('demo-ny-personal-lines'))
    expect(screen.queryByTestId('access-block')).toBeNull()
  })

  it('a live course has no access block', () => {
    renderCard(ATLAS_MY_COURSES.find((c) => c.badge === 'Due Soon')!)
    expect(screen.queryByTestId('access-block')).toBeNull()
    expect(screen.queryByTestId('access-pill')).toBeNull()
  })
})

describe('the Course Details sheet follows the card', () => {
  it.each(STATES)('%s: the sheet holds the one purchase', (id, _pill, cta) => {
    renderCard(byId(id))
    fireEvent.click(screen.getByRole('button', { name: /Details/ }))
    const link = screen.getByTestId('sheet-extension')
    expect(link).toHaveTextContent(cta)
    expect(link).toHaveAttribute('target', '_blank')
    expect(screen.queryByText(cta === 'Purchase extension' ? 'Purchase course' : 'Purchase extension')).toBeNull()
  })
  it('a completed, ended course offers its certificate and the purchase — not Review Course', () => {
    renderCard(byId('demo-fl-title-agent-completed-access-ended'))
    fireEvent.click(screen.getByRole('button', { name: /Details/ }))
    const box = screen.getByTestId('sheet-extension-box')
    expect(box).toHaveAttribute('data-tier', 'ended-extend')
    expect(within(box).getByTestId('sheet-extension')).toHaveTextContent('Purchase extension')
    expect(screen.getByRole('link', { name: 'View Certificate' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Review Course' })).toBeNull()
  })
  it('an unfinished course ended months ago still offers an extension', () => {
    renderCard(byId('demo-fl-surplus-lines-expired'))
    fireEvent.click(screen.getByRole('button', { name: /Details/ }))
    expect(screen.getByTestId('sheet-extension')).toHaveTextContent('Purchase extension')
  })
  it('the grey card offers the course again, and nothing else', () => {
    renderCard(byId('demo-fl-adjuster-certificate-expired'))
    fireEvent.click(screen.getByRole('button', { name: /Details/ }))
    expect(screen.getByTestId('sheet-extension-box')).toHaveAttribute('data-tier', 'ended-recertify')
    expect(screen.getByTestId('sheet-extension')).toHaveTextContent('Purchase course')
    expect(screen.queryByRole('link', { name: 'View Certificate' })).toBeNull()
    expect(screen.queryByText('Purchase extension')).toBeNull()
  })
})

describe('reachable on My Courses', () => {
  function renderShell(ff: string) {
    const q = `section=courses&version=jill-atlas-main&ff=atlas-pages-quick-links:hidden,atlas-courses-card-style:atlas,atlas-courses-card-affidavit:off,atlas-courses-from-library:off,${ff}`
    window.history.replaceState({}, '', `/dashboard-rebrand?demo=1&${q}`)
    return render(
      <MemoryRouter initialEntries={[`/dashboard-rebrand?demo=1&${q}`]}>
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

  it('is a design-bar flag, on by default on this branch', () => {
    const flag = FEATURE_FLAGS.find((f) => f.key === 'atlas-courses-access-ended')!
    expect(flag.surface).toBe('design')
    expect(flag.defaultEnabled).toBe(true)
  })
  it('on: all four access-ended cards are in the grid', () => {
    renderShell('atlas-courses-access-ended:on')
    expect(screen.getAllByTestId('access-pill')).toHaveLength(4)
  })
  it('off: the grid as it was', () => {
    renderShell('atlas-courses-access-ended:off')
    expect(screen.queryAllByTestId('access-pill')).toHaveLength(0)
    expect(screen.queryByRole('article', { name: ATLAS_MY_COURSES_ACCESS_ENDED[0].title })).toBeNull()
  })
})
