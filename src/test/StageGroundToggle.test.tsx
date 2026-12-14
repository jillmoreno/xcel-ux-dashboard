import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { StageGroundToggle } from '@/components/layout/StageGroundToggle'

/* 2026-12-14: "Add a light/dark icon that makes the background of the
   Design Hub a white/gray style so the user can choose their preference." */
describe('the light / dark background toggle', () => {
  beforeEach(() => {
    window.localStorage.clear()
    delete document.documentElement.dataset.stageGround
  })

  it('opens dark, goes light on a press and back on the next', () => {
    render(<StageGroundToggle />)
    expect(document.documentElement.dataset.stageGround).toBeUndefined()
    fireEvent.click(screen.getByRole('button', { name: 'Switch to a light background' }))
    expect(document.documentElement.dataset.stageGround).toBe('light')
    fireEvent.click(screen.getByRole('button', { name: 'Switch to a dark background' }))
    expect(document.documentElement.dataset.stageGround).toBeUndefined()
  })

  it('remembers the choice for the next page', () => {
    const first = render(<StageGroundToggle />)
    fireEvent.click(screen.getByRole('button', { name: 'Switch to a light background' }))
    first.unmount()
    render(<StageGroundToggle />)
    expect(screen.getByRole('button', { name: 'Switch to a dark background' })).toBeInTheDocument()
    expect(document.documentElement.dataset.stageGround).toBe('light')
  })
})
