import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { HubExitRobot } from '@/components/layout/HubExitRobot'
import { PrototypeBar } from '@/components/layout/PrototypeBar'

/* 2026-12-14: "normal stakeholders should not be going back to the design
   hub". The house is off the product door; a double-click on the robot is
   the way back. */
function Where() {
  return <output data-testid="where">{useLocation().pathname}</output>
}
const draw = (at: string) =>
  render(
    <MemoryRouter initialEntries={[at]}>
      <FeatureFlagProvider>
        <PrototypeBar adminTools={<HubExitRobot />} />
        <Where />
      </FeatureFlagProvider>
    </MemoryRouter>,
  )

afterEach(() => {
  vi.useRealTimers()
  document.documentElement.className = ''
})

describe('the way back to the Hub from the product', () => {
  it('has no house on the product door, and keeps it elsewhere', () => {
    const product = draw('/dashboard-rebrand')
    expect(screen.queryByLabelText('Hub home')).toBeNull()
    product.unmount()
    draw('/prototype/some-feature')
    expect(screen.getByLabelText('Hub home')).toBeInTheDocument()
  })

  it('a double-click on the robot plays the exit and lands on the Hub', () => {
    vi.useFakeTimers()
    draw('/dashboard-rebrand')
    fireEvent.doubleClick(screen.getByRole('button', { name: 'Robot' }))
    expect(document.documentElement).toHaveClass('cre-hub-exit')
    expect(screen.getByTestId('where')).toHaveTextContent('/dashboard-rebrand')
    act(() => {
      vi.advanceTimersByTime(1200)
    })
    expect(screen.getByTestId('where').textContent).toBe('/')
    expect(document.documentElement).not.toHaveClass('cre-hub-exit')
  })

  /* The first build listened on a wrapper round the flag menu, whose single
     click opened a sheet over the robot. This robot opens nothing. */
  it('a single click does not leave and opens nothing', () => {
    vi.useFakeTimers()
    draw('/dashboard-rebrand')
    const robot = screen.getByRole('button', { name: 'Robot' })
    fireEvent.click(robot)
    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(screen.getByTestId('where')).toHaveTextContent('/dashboard-rebrand')
    expect(robot).not.toHaveAttribute('aria-haspopup')
    expect(screen.queryByRole('menu')).toBeNull()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('skips the motion when reduced motion is asked for', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce'), addEventListener() {}, removeEventListener() {} }))
    draw('/dashboard-rebrand')
    fireEvent.doubleClick(screen.getByRole('button', { name: 'Robot' }))
    expect(screen.getByTestId('where').textContent).toBe('/')
    expect(document.documentElement).not.toHaveClass('cre-hub-exit')
    vi.unstubAllGlobals()
  })
})
