import { render, screen, fireEvent, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import { FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { PrototypeChrome } from '@/components/layout/PrototypeChrome'
import { DashboardVersionsPanelProvider } from '@/components/dashboard/DashboardVersionsPanelContext'
import { MembershipVersionsPanelProvider } from '@/components/membership/MembershipVersionsPanelContext'
import { FeatureFlagPanelProvider } from '@/components/account/FeatureFlagPanelContext'
import { ATLAS_RAIL_NAME } from '@/components/prototype/prototypeLink'

/*
 * THE REVIEW RAIL, PORTED FROM COMPASS — 2026-12-14. Jillienne: "We just
 * completely revamped the Demo controls for the Compass Project, I want
 * these same controls to be updated in the Xcel project", with the rail
 * alone on the Atlas demo link only. These pin what that means: on the link
 * the handed-out `?journey=full` draws the rail and no strip; everywhere
 * else keeps the bars.
 */
const draw = (search: string) =>
  render(
    <MemoryRouter initialEntries={[`/dashboard-rebrand${search}`]}>
      <AccountProvider>
        <FeatureFlagProvider>
          <DashboardVersionsPanelProvider>
            <MembershipVersionsPanelProvider>
              <FeatureFlagPanelProvider>
                <PrototypeChrome />
              </FeatureFlagPanelProvider>
            </MembershipVersionsPanelProvider>
          </DashboardVersionsPanelProvider>
        </FeatureFlagProvider>
      </AccountProvider>
    </MemoryRouter>,
  )

describe('the review rail on the Atlas demo link', () => {
  beforeEach(() => window.localStorage.clear())

  it('draws the rail alone: no amber bar, no Demo pill, the stage and Scene instead', () => {
    draw('?demo=1&journey=full')
    expect(screen.queryByRole('region', { name: 'Demo controls' })).toBeNull()
    expect(screen.queryByRole('button', { name: /^(Show|Hide) demo controls$/ })).toBeNull()
    expect(screen.getByText(ATLAS_RAIL_NAME)).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Learner stage' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Scene: the demo controls' })).toHaveAttribute('aria-haspopup', 'dialog')
  })

  it('opens the demo bar’s own controls in the Scene panel, and the stepper moves them', () => {
    draw('?demo=1&journey=full')
    fireEvent.click(screen.getByRole('button', { name: 'Scene: the demo controls' }))
    const scene = screen.getByRole('region', { name: 'Scene' })
    /* The bar itself, stacked — not a copy. */
    expect(within(scene).getByRole('region', { name: 'Demo controls' })).toBeInTheDocument()
    const progress = () => within(scene).getByRole('button', { name: /^Progress:/ }).getAttribute('aria-label')
    const before = progress()
    fireEvent.click(screen.getByRole('button', { name: 'Next learner stage' }))
    expect(progress()).not.toBe(before)
    fireEvent.click(within(scene).getByRole('button', { name: 'Close demo controls' }))
    expect(screen.queryByRole('region', { name: 'Scene' })).toBeNull()
  })

  it('has Reset and Branch Notes in the rail, and Reset puts the stage back', () => {
    draw('?demo=1&journey=full')
    const label = () => screen.getByRole('group', { name: 'Learner stage' }).textContent
    const start = label()
    fireEvent.click(screen.getByRole('button', { name: 'Next learner stage' }))
    expect(label()).not.toBe(start)
    fireEvent.click(screen.getByRole('button', { name: /^Reset$/ }))
    expect(label()).toBe(start)
    expect(screen.getByRole('button', { name: 'Branch notes' })).toBeInTheDocument()
  })
})

describe('every other version', () => {
  beforeEach(() => window.localStorage.clear())

  it('keeps the amber bar and the Demo pill, with no stage stepper or Scene', () => {
    draw('?demo=1')
    expect(screen.getByRole('region', { name: 'Demo controls' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^(Show|Hide) demo controls$/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Scene: the demo controls' })).toBeNull()
    expect(screen.queryByRole('group', { name: 'Learner stage' })).toBeNull()
    expect(screen.queryByText(ATLAS_RAIL_NAME)).toBeNull()
    /* Reset is in the rail here too, and off the bar. */
    const bar = screen.getByRole('region', { name: 'Demo controls' })
    expect(within(bar).queryByRole('button', { name: /^Reset$/ })).toBeNull()
    expect(screen.getByRole('button', { name: /^Reset$/ })).toBeInTheDocument()
  })
})
