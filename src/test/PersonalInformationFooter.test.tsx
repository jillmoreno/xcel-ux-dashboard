import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { PersonalInformationEditPanel } from '@/components/account/profile/PersonalInformationEditPanel'
import { profileFor } from '@/data/accountProfileFixtures'

/* 2026-12-14, Afsana: "for the edit personal information panel, swap the
   orders of the button (where primary needs to be on the right)" — the same
   order as Update Password and Update Email Address. */
afterEach(cleanup)

describe('Edit Personal Information', () => {
  it('puts Cancel first and Save Changes on the right', () => {
    render(
      <PersonalInformationEditPanel open onClose={() => {}} data={profileFor('xcel', false).personal} onSaved={() => {}} />,
    )
    const footer = screen.getByRole('button', { name: 'Save Changes' }).closest('footer') as HTMLElement
    const labels = Array.from(footer.querySelectorAll('button')).map((b) => b.textContent)
    expect(labels).toEqual(['Cancel', 'Save Changes'])
  })

  it('keeps Save Changes off until something changes, and off again when it is changed back', () => {
    const data = profileFor('xcel', false).personal
    render(<PersonalInformationEditPanel open onClose={() => {}} data={data} onSaved={() => {}} />)
    const save = () => screen.getByRole('button', { name: 'Save Changes' }) as HTMLButtonElement
    expect(save().disabled).toBe(true)
    const name = screen.getByLabelText('Legal First Name') as HTMLInputElement
    const was = name.value
    fireEvent.change(name, { target: { value: `${was}a` } })
    expect(save().disabled).toBe(false)
    fireEvent.change(name, { target: { value: was } })
    expect(save().disabled).toBe(true)
    /* A required field emptied is a change, but still not saveable. */
    fireEvent.change(name, { target: { value: '' } })
    expect(save().disabled).toBe(true)
  })

  it('asks for legal first, middle and last name, and City and State apart, and saves them joined', () => {
    const data = profileFor('xcel', false).personal
    let saved: typeof data | null = null
    render(<PersonalInformationEditPanel open onClose={() => {}} data={data} onSaved={(p) => (saved = p)} />)
    const labels = Array.from(document.querySelectorAll('label')).map((l) => l.textContent)
    expect(labels.slice(0, 5)).toEqual(['Legal First Name', 'Legal Middle Name', 'Legal Last Name', 'Date of Birth', 'Phone Number'])
    expect((screen.getByLabelText('Legal First Name') as HTMLInputElement).value).toBe('Jordan')
    expect((screen.getByLabelText('Legal Last Name') as HTMLInputElement).value).toBe('Navarro')
    expect((screen.getAllByLabelText('City')[0] as HTMLInputElement).value).toBe('Mars Hill')
    expect((screen.getAllByLabelText('State')[0] as HTMLInputElement).value).toBe('NC')
    fireEvent.change(screen.getByLabelText('Legal Middle Name'), { target: { value: 'Lee' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(saved!.name).toBe('Jordan Lee Navarro')
    expect(saved!.billing.cityState).toBe('Mars Hill, NC')
  })

  it('does not need a middle name', () => {
    const data = profileFor('xcel', false).personal
    render(<PersonalInformationEditPanel open onClose={() => {}} data={data} onSaved={() => {}} />)
    fireEvent.change(screen.getByLabelText('Phone Number'), { target: { value: '1-225-556-0000' } })
    expect((screen.getByLabelText('Legal Middle Name') as HTMLInputElement).value).toBe('')
    expect((screen.getByRole('button', { name: 'Save Changes' }) as HTMLButtonElement).disabled).toBe(false)
  })
})
