import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { TermsModalPhased } from '@/components/e2e/TermsModalPhased'
import { TC_PHASES, fieldError, firstInvalid, receiptStamp, PROFILE } from '@/components/e2e/termsModalPhasedUtil'
import { FEATURE_FLAGS, FeatureFlagProvider } from '@/context/FeatureFlagContext'

/**
 * THE TERMS & CONDITIONS MODAL, IN PHASES — 2026-11-30, Jillienne's "XCEL
 * T&C Modal — Phases" doc. What these pin is the SEQUENCE: that the learner
 * earns each control by completing the one before it, that nothing is red
 * before it has been touched, and that every phase the doc names can be
 * opened on its own by the Design bar's control.
 */

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  document.body.innerHTML = ''
})

const phaseOf = () => (screen.getByRole('dialog').parentElement as HTMLElement).dataset.phase
const confirm = () => screen.getByRole('button', { name: /^(Confirm|Try again|Confirming…)$/ })
const attest = () => screen.getByLabelText(/I have read the/) as HTMLInputElement
const accurate = () => screen.getByLabelText(/I confirm that the information above is accurate/) as HTMLInputElement
const first = () => screen.getByLabelText('First name') as HTMLInputElement
const helper = () => document.querySelector('.tcm-helper')!.textContent ?? ''

function open(props: Partial<Parameters<typeof TermsModalPhased>[0]> = {}) {
  const onClose = vi.fn()
  render(
    <MemoryRouter>
      <FeatureFlagProvider>
        <TermsModalPhased onClose={onClose} {...props} />
      </FeatureFlagProvider>
    </MemoryRouter>,
  )
  return onClose
}

describe('TermsModalPhased — the Design bar control lists the doc’s phases', () => {
  it('offers Off and then every phase, in the doc’s order and words', () => {
    const def = FEATURE_FLAGS.find((f) => f.key === 'tc-modal-phase')!
    expect(def.surface).toBe('design')
    expect(def.defaultVariant).toBe('off')
    expect(def.variants!.map((v) => [v.value, v.label])).toEqual([['off', 'Off'], ...TC_PHASES.map((p) => [p.value, p.label])])
    // The two companions show only while the modal is open.
    for (const key of ['tc-modal-address', 'tc-modal-confirm']) {
      const d = FEATURE_FLAGS.find((f) => f.key === key)!
      expect(d.hiddenWhen).toEqual({ flag: 'tc-modal-phase', variants: ['off'] })
    }
  })

  it('opens on each phase the control names', () => {
    for (const { value } of TC_PHASES) {
      open({ initialPhase: value })
      if (value === 'abandoned') {
        expect(phaseOf()).toBe('1')
        expect(screen.getByRole('alertdialog', { name: 'Leave without confirming?' })).toBeTruthy()
      } else {
        expect(phaseOf(), value).toBe(value)
      }
      cleanup()
      document.body.innerHTML = ''
    }
  })
})

describe('TermsModalPhased — the sequence', () => {
  it('phase 1: only the document is live, nothing is red, and the helper names the next action', () => {
    open({ initialPhase: '1' })
    expect(phaseOf()).toBe('1')
    expect(screen.getByRole('button', { name: /XCEL Generic Terms and Conditions/ })).toBeTruthy()
    expect(attest().disabled).toBe(true)
    expect(screen.queryByLabelText('First name')).toBeNull()
    expect(confirm().hasAttribute('disabled')).toBe(true)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(helper()).toContain('Open the document above to continue')
    expect(document.activeElement?.id).toBe('tcm-document')
  })

  it('phase 2: opening the document writes a receipt with the time and unlocks the tick', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 30, 15, 56))
    open({ initialPhase: '1' })
    fireEvent.click(screen.getByRole('button', { name: /XCEL Generic Terms and Conditions/ }))
    // The document is drawn over the modal; its Back returns to the terms.
    expect(screen.getByRole('document', { name: 'XCEL Generic Terms and Conditions' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Back to the terms' }))
    expect(phaseOf()).toBe('2')
    expect(screen.getByText(/Document opened/).textContent).toContain('30 Nov 2026, 3:56 PM')
    expect(attest().disabled).toBe(false)
    expect(confirm().hasAttribute('disabled')).toBe(true)
    expect(document.activeElement?.id).toBe('tcm-attest')
  })

  it('phase 3 → 4: the tick reveals the names, pre-filled; unticking collapses them and keeps what was typed', () => {
    open({ initialPhase: '2' })
    fireEvent.click(attest())
    expect(phaseOf()).toBe('3')
    expect(first().value).toBe(PROFILE.first)
    fireEvent.focus(first())
    expect(phaseOf()).toBe('4')
    fireEvent.change(first(), { target: { value: 'Jordan-Lee' } })
    fireEvent.click(attest())
    expect(screen.queryByLabelText('First name')).toBeNull()
    expect(confirm().hasAttribute('disabled')).toBe(true)
    fireEvent.click(attest())
    expect(first().value).toBe('Jordan-Lee')
  })

  it('phase 4: nothing is red until a field is touched; on Confirm with gaps, focus goes to the first unmet control', () => {
    open({ initialPhase: '4' })
    fireEvent.change(first(), { target: { value: '' } })
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.blur(first())
    expect(screen.getByRole('alert').textContent).toBe('Enter your first name')
    const last = screen.getByLabelText('Last name') as HTMLInputElement
    fireEvent.change(last, { target: { value: '' } })
    fireEvent.change(first(), { target: { value: 'Jordan' } })
    // Confirm at 4 is pressable and validates everything: Last is empty and untouched.
    expect(confirm().hasAttribute('disabled')).toBe(false)
    fireEvent.click(confirm())
    expect(document.activeElement).toBe(last)
    expect(screen.getByRole('alert').textContent).toBe('Enter your last name')
    expect(phaseOf()).toBe('4')
  })

  it('phase 5: the accuracy tick makes Confirm primary and the helper says what is recorded; an edit re-arms the tick', () => {
    open({ initialPhase: '4' })
    expect(confirm().className).toContain('is-sec')
    fireEvent.click(accurate())
    expect(phaseOf()).toBe('5')
    expect(confirm().className).toBe('tcm-btn')
    expect(helper()).toContain('we’ll record that Jordan Lee Navarro accepted the XCEL Generic Terms and Conditions on')
    fireEvent.change(first(), { target: { value: 'Jo' } })
    expect(accurate().checked).toBe(false)
    expect(phaseOf()).toBe('4')
  })

  it('phase 6 → 7a: Confirm locks every input and the close, then the success state hands off to the course', () => {
    vi.useFakeTimers()
    const onClose = open({ initialPhase: '5' })
    fireEvent.click(confirm())
    expect(phaseOf()).toBe('6')
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull()
    expect(first().disabled).toBe(true)
    expect(attest().disabled).toBe(true)
    expect(confirm().textContent).toBe('Confirming…')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(phaseOf()).toBe('6')
    act(() => vi.advanceTimersByTime(1200))
    expect(phaseOf()).toBe('7a')
    expect(screen.getByText('Terms confirmed')).toBeTruthy()
    expect(onClose).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(800))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('phase 7b: the banner at the top, inputs unlocked, nothing re-ticked, Confirm as Try again', () => {
    vi.useFakeTimers()
    open({ initialPhase: '5', submitOutcome: 'failed' })
    fireEvent.click(confirm())
    act(() => vi.advanceTimersByTime(1200))
    expect(phaseOf()).toBe('7b')
    expect(screen.getByRole('alert').textContent).toContain('We couldn’t save your confirmation')
    expect(attest().checked).toBe(true)
    expect(accurate().checked).toBe(true)
    expect(first().disabled).toBe(false)
    expect(first().value).toBe(PROFILE.first)
    expect(confirm().textContent).toBe('Try again')
    expect(document.activeElement?.id).toBe('tcm-confirm')
    fireEvent.click(confirm())
    expect(phaseOf()).toBe('6')
  })

  it('abandoned: the X asks first and says where leaving goes; Keep going returns, Leave closes', () => {
    const onClose = open({ initialPhase: '3' })
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    const dialog = screen.getByRole('alertdialog', { name: 'Leave without confirming?' })
    expect(dialog.textContent).toContain('back to your course list')
    expect(document.activeElement?.id).toBe('tcm-keep-going')
    fireEvent.click(screen.getByRole('button', { name: 'Keep going' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(attest().checked).toBe(true)
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('phase 0 is held, and a click on the shell resolves it to 1', () => {
    open({ initialPhase: '0' })
    expect(screen.getByRole('dialog').getAttribute('aria-busy')).toBe('true')
    expect(screen.getByText('Opening your course')).toBeTruthy()
    fireEvent.click(screen.getByTitle('Click to resolve'))
    expect(phaseOf()).toBe('1')
  })

  it('locks Home’s scrolling while it is open, and gives it back on close', () => {
    const { unmount } = render(<TermsModalPhased onClose={() => {}} initialPhase="1" />)
    expect([document.documentElement.style.overflow, document.body.style.overflow]).toEqual(['hidden', 'hidden'])
    unmount()
    expect([document.documentElement.style.overflow, document.body.style.overflow]).toEqual(['', ''])
  })
})

describe('TermsModalPhased — the home address', () => {
  it('With the terms: the address is part of phase 4, pre-filled, and an edit to it re-arms the accuracy tick', () => {
    open({ initialPhase: '5', addressMode: 'with-terms' })
    const addr1 = screen.getByLabelText('Address line 1') as HTMLInputElement
    expect(addr1.value).toBe(PROFILE.addr1)
    expect((screen.getByLabelText('State') as HTMLSelectElement).value).toBe('FL')
    expect(accurate().checked).toBe(true)
    fireEvent.change(addr1, { target: { value: '1421 Maple Avenue' } })
    expect(accurate().checked).toBe(false)
    expect(phaseOf()).toBe('4')
    expect(helper()).toContain('Check your name and address are correct, then confirm')
  })

  it('Before you begin: no document and no attestation — the modal opens at 4 with the address, Not now closes it', () => {
    const onClose = open({ initialPhase: '1', addressMode: 'before-you-begin' })
    expect(phaseOf()).toBe('4')
    expect(screen.getByRole('dialog', { name: 'Before you begin' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Terms and Conditions/ })).toBeNull()
    expect(screen.queryByLabelText(/I have read the/)).toBeNull()
    expect(screen.queryByLabelText('First name')).toBeNull()
    expect((screen.getByLabelText('Address line 1') as HTMLInputElement).value).toBe('')
    expect((screen.getByLabelText('State') as HTMLSelectElement).value).toBe('GA')
    expect(helper()).toContain('Add your home address, then confirm')
    // Confirm with gaps: focus lands on the first empty required field.
    fireEvent.click(confirm())
    expect(document.activeElement?.id).toBe('tcm-addr1')
    fireEvent.change(screen.getByLabelText('Address line 1'), { target: { value: '12 Peachtree St' } })
    fireEvent.change(screen.getByLabelText('City'), { target: { value: 'Atlanta' } })
    fireEvent.change(screen.getByLabelText('ZIP'), { target: { value: '30303' } })
    expect(phaseOf()).toBe('5')
    // Not blocked: the X closes without asking.
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

describe('termsModalPhasedUtil', () => {
  it('validates in one voice, and finds the first gap in reading order', () => {
    expect(fieldError('zip', '30303')).toBeNull()
    expect(fieldError('zip', '30303-1234')).toBeNull()
    expect(fieldError('zip', '3030')).toBe('Enter a 5-digit ZIP code, or ZIP+4')
    expect(fieldError('middle', '')).toBeNull()
    expect(firstInvalid('off', { ...PROFILE, first: '', last: '' })).toBe('first')
    expect(firstInvalid('with-terms', { ...PROFILE, zip: '' })).toBe('zip')
    expect(firstInvalid('before-you-begin', { ...PROFILE, first: '' })).toBeNull()
  })

  it('stamps the receipt as the doc writes it', () => {
    expect(receiptStamp(new Date(2026, 10, 30, 15, 56))).toBe('30 Nov 2026, 3:56 PM')
    expect(receiptStamp(new Date(2026, 0, 5, 0, 7))).toBe('5 Jan 2026, 12:07 AM')
  })
})
