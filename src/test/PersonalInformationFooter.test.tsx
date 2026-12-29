import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { PersonalInformationEditPanel } from '@/components/account/profile/PersonalInformationEditPanel'
import { AccountProvider } from '@/context/AccountContext'
import { AccountDetailsCard, PersonalInformationCard } from '@/components/account/profile/ProfileCards'
import { profileFor } from '@/data/accountProfileFixtures'
import { useEffect } from 'react'
import { FeatureFlagProvider, useFeatureFlags } from '@/context/FeatureFlagContext'

function FlagOff() {
  const { setEnabled } = useFeatureFlags()
  useEffect(() => setEnabled('account-keycloak-change-password', false), [setEnabled])
  return null
}

/* 2026-12-14, Afsana: "for the edit personal information panel, swap the
   orders of the button (where primary needs to be on the right)" — the same
   order as Update Password and Update Email Address. */
afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe('Edit Personal Information', () => {
  it('puts Cancel first and Save Changes on the right', () => {
    render(
      <PersonalInformationEditPanel open onClose={() => {}} data={profileFor('xcel', false).personal} onSaved={() => {}} />,
    )
    const footer = screen.getByRole('button', { name: 'Save Changes' }).closest('footer') as HTMLElement
    const labels = Array.from(footer.querySelectorAll('button')).map((b) => b.textContent)
    expect(labels).toEqual(['Cancel', 'Save Changes'])
  })

  /* 2026-12-18, Afsana: "save changes should be in its active state" —
     reverses 2026-12-14's "disable it until something changes" with the
     account flag on. A click on a form that is not ready saves nothing and
     names each empty required field; one with nothing changed just closes. */
  it('keeps Save Changes active; a click with an empty required field shows the error instead of saving', () => {
    const data = profileFor('xcel', false).personal
    let saved = 0
    let closed = 0
    render(
      <PersonalInformationEditPanel open onClose={() => (closed += 1)} data={data} onSaved={() => (saved += 1)} />,
    )
    const save = () => screen.getByRole('button', { name: 'Save Changes' }) as HTMLButtonElement
    expect(save().disabled).toBe(false)
    const phone = screen.getByLabelText('Phone Number') as HTMLInputElement
    fireEvent.change(phone, { target: { value: '' } })
    expect(screen.queryByText('Enter your phone number')).toBeNull()
    fireEvent.click(save())
    expect(saved).toBe(0)
    expect(closed).toBe(0)
    expect(screen.getByText('Enter your phone number')).toBeTruthy()
    expect(phone.getAttribute('aria-invalid')).toBe('true')
    fireEvent.change(phone, { target: { value: '1-225-556-0000' } })
    expect(screen.queryByText('Enter your phone number')).toBeNull()
    fireEvent.click(save())
    expect(saved).toBe(1)
  })

  it('a click with nothing changed saves nothing and closes', () => {
    const data = profileFor('xcel', false).personal
    let saved = 0
    let closed = 0
    render(
      <PersonalInformationEditPanel open onClose={() => (closed += 1)} data={data} onSaved={() => (saved += 1)} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(saved).toBe(0)
    expect(closed).toBe(1)
  })

  /* 2026-12-18, Afsana: the design's field states here too (the stylesheet
     is pinned in KeycloakChangePassword.test.tsx). */
  it('draws every field in the design\'s states, the error included', () => {
    const data = profileFor('xcel', false).personal
    render(<PersonalInformationEditPanel open onClose={() => {}} data={data} onSaved={() => {}} />)
    for (const label of ['Legal First Name', 'Legal Middle Name', 'Legal Last Name', 'Date of Birth', 'Phone Number']) {
      expect(screen.getByLabelText(label).classList.contains('cre-acct-field'), label).toBe(true)
    }
    fireEvent.change(screen.getByLabelText('Phone Number'), { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(screen.getByText('Enter your phone number').classList.contains('cre-acct-err')).toBe(true)
  })

  /* 2026-12-18, Afsana: "make the legal first name, legal middle name, and
     legal last name field disabled" — the design's read-only, her call the
     same day. Readable and in the Tab order, not required, never an error. */
  it('locks Legal First, Middle and Last Name as read-only, never asked for', () => {
    const data = profileFor('xcel', false).personal
    render(<PersonalInformationEditPanel open onClose={() => {}} data={data} onSaved={() => {}} />)
    for (const label of ['Legal First Name', 'Legal Middle Name', 'Legal Last Name']) {
      const input = screen.getByLabelText(label) as HTMLInputElement
      expect(input.readOnly, label).toBe(true)
      expect(input.disabled, label).toBe(false)
      expect(input.getAttribute('aria-required'), label).toBeNull()
    }
    expect((screen.getByLabelText('Phone Number') as HTMLInputElement).readOnly).toBe(false)
    fireEvent.change(screen.getByLabelText('Phone Number'), { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(screen.queryByText(/Enter your legal/)).toBeNull()
  })

  it('flag off: Save Changes stays off until something changes, as before', () => {
    const data = profileFor('xcel', false).personal
    render(
      <FeatureFlagProvider>
        <FlagOff />
        <PersonalInformationEditPanel open onClose={() => {}} data={data} onSaved={() => {}} />
      </FeatureFlagProvider>,
    )
    const save = () => screen.getByRole('button', { name: 'Save Changes' }) as HTMLButtonElement
    expect(save().disabled).toBe(true)
    expect(screen.getByText('Billing Address')).toBeTruthy()
    expect(screen.getByText('Shipping Address')).toBeTruthy()
    expect(screen.queryByLabelText('Street Address Line 2 (Optional)')).toBeNull()
    const name = screen.getByLabelText('Legal First Name') as HTMLInputElement
    expect(name.classList.contains('cre-acct-field')).toBe(false)
    fireEvent.change(name, { target: { value: `${name.value}a` } })
    expect(save().disabled).toBe(false)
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
    expect((screen.getAllByLabelText('State/Province')[0] as HTMLInputElement).value).toBe('North Carolina')
    fireEvent.change(screen.getByLabelText('Phone Number'), { target: { value: '1-225-556-0000' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(saved!.name).toBe('Jordan Navarro')
    expect(saved!.billing.cityState).toBe('Mars Hill, NC')
  })

  /* 2026-12-23, Afsana: "Instead of billing address, we will only have Current
     Home Address", a State dropdown, and the second street line. */
  it('asks for one address, Current Home Address, with a line 2 and a State dropdown', () => {
    const data = profileFor('xcel', false).personal
    let saved: typeof data | null = null
    render(<PersonalInformationEditPanel open onClose={() => {}} data={data} onSaved={(p) => (saved = p)} />)
    expect(screen.getByRole('group', { name: 'Current Home Address' })).toBeTruthy()
    expect(screen.queryByText('Billing Address')).toBeNull()
    expect(screen.queryByText('Shipping Address')).toBeNull()
    expect((screen.getByLabelText('Street Address Line 1') as HTMLInputElement).value).toBe('1472 Timberlane Road')
    const line2 = screen.getByLabelText('Street Address Line 2 (Optional)') as HTMLInputElement
    expect(line2.value).toBe('#78')
    expect(line2.getAttribute('aria-required')).toBeNull()
    expect(line2.placeholder).toBe('Apartment, Building, etc.')
    expect(screen.getByText('(Optional)').style.fontWeight).toBe('400')
    expect(line2.autocomplete).toBe('address-line2')
    const state = screen.getByLabelText('State/Province') as HTMLInputElement
    expect(state.value).toBe('North Carolina')
    fireEvent.click(state)
    expect(screen.getAllByRole('option')).toHaveLength(51)
    fireEvent.click(screen.getByRole('option', { name: 'Ohio' }))
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(state.value).toBe('Ohio')
    fireEvent.change(line2, { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(saved!.billing).toEqual({ line1: '1472 Timberlane Road', cityState: 'Mars Hill, OH', postal: '05654' })
    expect(saved!.shipping).toEqual(data.shipping)
  })

  /* 2026-12-23, Afsana: "it should show below the field" — our list, not the
     browser's menu, which opens over the field on a Mac. */
  it('State: the list filters as you type, and works by keyboard', () => {
    let closed = 0
    const data = profileFor('xcel', false).personal
    render(<PersonalInformationEditPanel open onClose={() => (closed += 1)} data={data} onSaved={() => {}} />)
    const state = screen.getByLabelText('State/Province') as HTMLInputElement
    const names = () => screen.queryAllByRole('option').map((o) => o.textContent)
    /* Reaching it by Tab does not open it; an arrow does, on the picked state. */
    fireEvent.focus(state)
    expect(state.getAttribute('aria-expanded')).toBe('false')
    fireEvent.keyDown(state, { key: 'ArrowDown' })
    expect(state.getAttribute('aria-expanded')).toBe('true')
    expect(document.getElementById(state.getAttribute('aria-activedescendant')!)?.textContent).toBe('North Carolina')
    /* Names that start with it, then names that contain it; Enter takes the first. */
    fireEvent.change(state, { target: { value: 'vir' } })
    expect(names()).toEqual(['Virginia', 'West Virginia'])
    fireEvent.keyDown(state, { key: 'ArrowDown' })
    fireEvent.keyDown(state, { key: 'Enter' })
    expect(state.value).toBe('West Virginia')
    /* The two-letter code finds its state. */
    fireEvent.change(state, { target: { value: 'ga' } })
    expect(names()[0]).toBe('Georgia')
    /* Escape closes the list and keeps the state; the sheet stays open. */
    fireEvent.keyDown(state, { key: 'Escape' })
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(state.value).toBe('West Virginia')
    expect(closed).toBe(0)
    /* Nothing matches: it says so, and leaving puts the state back. */
    fireEvent.change(state, { target: { value: 'zzz' } })
    expect(screen.getByText('No states match.')).toBeTruthy()
    fireEvent.blur(state)
    expect(state.value).toBe('West Virginia')
    /* Emptied: the required error can speak. */
    fireEvent.change(state, { target: { value: '' } })
    fireEvent.blur(state)
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(screen.getByText('Select your state/province')).toBeTruthy()
  })

  /* 2026-12-28, Afsana: a Country field above City, which filters State/Province. */
  it('Country sits above City, and picks the state list and the postal code', () => {
    const data = profileFor('xcel', false).personal
    let saved: typeof data | null = null
    const panel = (personal: typeof data) => (
      <PersonalInformationEditPanel open onClose={() => {}} data={personal} onSaved={(p) => (saved = p)} />
    )
    const { unmount } = render(panel(data))
    const labels = [...screen.getByRole('group', { name: 'Current Home Address' }).querySelectorAll('label')].map((l) => l.textContent)
    expect(labels).toEqual(['Street Address Line 1', 'Street Address Line 2 (Optional)', 'Country', 'City', 'State/Province', 'Zip/Postal Code'])
    const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement
    const pick = (label: string, option: string) => {
      fireEvent.click(field(label))
      fireEvent.click(screen.getByRole('option', { name: option }))
    }
    const save = () => fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(field('Country').value).toBe('United States')
    /* The same country again changes nothing. */
    pick('Country', 'United States')
    expect([field('State/Province').value, field('Zip/Postal Code').value]).toEqual(['North Carolina', '05654'])
    /* Emptied: it asks, and the address is still there. */
    fireEvent.change(field('Country'), { target: { value: '' } })
    fireEvent.blur(field('Country'))
    save()
    expect(saved).toBeNull()
    expect(screen.getByText('Select your country')).toBeTruthy()
    expect(field('Zip/Postal Code').value).toBe('05654')
    /* Canada: the state and zip go, the street and city stay. */
    pick('Country', 'Canada')
    expect([field('State/Province').value, field('Zip/Postal Code').value]).toEqual(['', ''])
    expect([field('Street Address Line 1').value, field('City').value]).toEqual(['1472 Timberlane Road', 'Mars Hill'])
    fireEvent.click(field('State/Province'))
    expect(screen.getAllByRole('option')).toHaveLength(13)
    /* 2026-12-28, Afsana: "Yukon Territory", not "Yukon". */
    expect(screen.getByRole('option', { name: 'Yukon Territory' })).toBeTruthy()
    fireEvent.click(screen.getByRole('option', { name: 'Ontario' }))
    fireEvent.change(field('Zip/Postal Code'), { target: { value: '05654' } })
    save()
    expect(saved).toBeNull()
    const wrongPostal = 'Enter a valid postal code (e.g., A1B 2C3, A1B2C3, A1B)'
    expect(screen.getByText(wrongPostal)).toBeTruthy()
    /* Every form the message lists is one the field takes; part of one is not. */
    for (const [value, ok] of [['A1B 2C3', true], ['A1B2C3', true], ['A1B', true], ['A1B 2', false]] as const) {
      fireEvent.change(field('Zip/Postal Code'), { target: { value } })
      expect(screen.queryByText(wrongPostal) === null).toBe(ok)
    }
    fireEvent.change(field('Zip/Postal Code'), { target: { value: 'K1A 0B1' } })
    save()
    expect(saved!.billing).toEqual({ line1: '1472 Timberlane Road, #78', cityState: 'Mars Hill, ON', postal: 'K1A 0B1' })
    /* Reopened on that address, it is Canada again. */
    unmount()
    render(panel(saved!))
    expect([field('Country').value, field('State/Province').value]).toEqual(['Canada', 'Ontario'])
  })

  it('asks for a state when the saved one is not recognised', () => {
    const data = profileFor('xcel', false).personal
    render(
      <PersonalInformationEditPanel
        open
        onClose={() => {}}
        data={{ ...data, billing: { ...data.billing, cityState: 'Mars Hill' } }}
        onSaved={() => {}}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(screen.getByText('Select your state/province')).toBeTruthy()
  })

  it('the Profile card shows the one address too', () => {
    render(<PersonalInformationCard data={profileFor('xcel', false).personal} />)
    expect(screen.getByText('Current Home Address')).toBeTruthy()
    expect(screen.getByText('1472 Timberlane Road, #78')).toBeTruthy()
    expect(screen.queryByText('Billing Address')).toBeNull()
    expect(screen.queryByText('Shipping Address')).toBeNull()
  })

  /* 2026-12-28, Afsana: the country is the address's last line. */
  it('the Profile card ends the address with its country, and follows a save', () => {
    render(<PersonalInformationCard data={profileFor('xcel', false).personal} />)
    expect(screen.getByText('05654').nextElementSibling?.textContent).toBe('United States')
    fireEvent.click(screen.getByRole('button', { name: 'Edit Personal Information' }))
    for (const [label, option] of [['Country', 'Canada'], ['State/Province', 'Ontario']]) {
      fireEvent.click(screen.getByLabelText(label))
      fireEvent.click(screen.getByRole('option', { name: option }))
    }
    /* Chi: X1X1X1, so no space is fine too. */
    fireEvent.change(screen.getByLabelText('Zip/Postal Code'), { target: { value: 'K1A0B1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(screen.getByText('K1A0B1').nextElementSibling?.textContent).toBe('Canada')
  })

  /* 2026-12-23, Afsana: "in the account details card: remove username". */
  it('Account Details shows Email and Password, no Username — flag off brings it back', () => {
    const account = profileFor('xcel', false).account
    const { unmount } = render(
      <AccountProvider>
        <AccountDetailsCard data={account} isMember={false} />
      </AccountProvider>,
    )
    expect(screen.getByText('Email')).toBeTruthy()
    expect(screen.getByText('Password')).toBeTruthy()
    expect(screen.queryByText('Username')).toBeNull()
    unmount()
    render(
      <FeatureFlagProvider>
        <FlagOff />
        <AccountProvider>
          <AccountDetailsCard data={account} isMember={false} />
        </AccountProvider>
      </FeatureFlagProvider>,
    )
    expect(screen.getByText('Username')).toBeTruthy()
  })

  /* 2026-12-23, Afsana: "change the profile picture to instead have their initials". */
  it('Account Details shows the learner\'s initials, not a photo — flag off brings the photo back', () => {
    const account = profileFor('xcel', false).account
    const { container, unmount } = render(
      <AccountProvider>
        <AccountDetailsCard data={account} isMember={false} />
      </AccountProvider>,
    )
    expect(screen.getByText('JN')).toBeTruthy()
    expect(container.querySelector('img')).toBeNull()
    unmount()
    const off = render(
      <FeatureFlagProvider>
        <FlagOff />
        <AccountProvider>
          <AccountDetailsCard data={account} isMember={false} />
        </AccountProvider>
      </FeatureFlagProvider>,
    )
    expect(off.container.querySelector('img')).toBeTruthy()
  })

  /* 2026-12-24, Afsana: short of 10 digits, then Save Changes → "Enter a 10-digit phone number". */
  it('asks for a 10-digit phone number on Save, and clears as it is fixed', () => {
    let saved = 0
    render(
      <PersonalInformationEditPanel open onClose={() => {}} data={profileFor('xcel', false).personal} onSaved={() => (saved += 1)} />,
    )
    const phone = screen.getByLabelText('Phone Number')
    const type = (value: string) => fireEvent.change(phone, { target: { value } })
    const message = () => screen.queryByText('Enter a 10-digit phone number')
    type('225-556')
    expect(message()).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(saved).toBe(0)
    expect(message()).toBeTruthy()
    expect(phone.getAttribute('aria-invalid')).toBe('true')
    for (const bad of ['225-556-555', 'abc', '225-556-55555', '225-556-555x']) {
      type(bad)
      expect(message(), bad).toBeTruthy()
    }
    for (const good of ['2255565556', '(225) 556-5556', '+1 225.556.5556']) {
      type(good)
      expect(message(), good).toBeNull()
    }
    type('')
    expect(message()).toBeNull()
    expect(screen.getByText('Enter your phone number')).toBeTruthy()
    type('(225) 556-0000')
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(saved).toBe(1)
  })

  /* 2026-12-24, Afsana's mock: "US +1", a divider, then the number. */
  it('sets US +1 inside the phone field, and saves the number as the profile writes it', () => {
    let saved = ''
    render(
      <PersonalInformationEditPanel open onClose={() => {}} data={profileFor('xcel', false).personal} onSaved={(p) => (saved = p.phone)} />,
    )
    const phone = screen.getByLabelText('Phone Number') as HTMLInputElement
    expect(phone.value).toBe('225-556-5556')
    expect(phone.placeholder).toBe('999-999-9999')
    const code = screen.getByText('US +1')
    expect(phone.getAttribute('aria-describedby')?.split(' ')).toContain(code.id)
    fireEvent.change(phone, { target: { value: '(225) 556 0000' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(saved).toBe('1-225-556-0000')
  })

  /* 2026-12-24, Afsana: "shouldn't it show up after they select the date too?" */
  it('asks for a date of birth in the past as soon as the date is picked, and does not save it', () => {
    let saved = 0
    render(
      <PersonalInformationEditPanel open onClose={() => {}} data={profileFor('xcel', false).personal} onSaved={() => (saved += 1)} />,
    )
    const dob = screen.getByLabelText('Date of Birth')
    const pick = (value: string) => fireEvent.change(dob, { target: { value } })
    const message = () => screen.queryByText('Enter a date of birth in the past')
    const iso = (days: number) => {
      const d = new Date()
      d.setDate(d.getDate() + days)
      return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
    }
    expect(message()).toBeNull()
    for (const bad of [iso(0), iso(1), '2080-05-16']) {
      pick(bad)
      expect(message(), bad).toBeTruthy()
      expect(dob.getAttribute('aria-invalid')).toBe('true')
    }
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(saved).toBe(0)
    pick(iso(-1))
    expect(message()).toBeNull()
    pick('')
    expect(message()).toBeNull()
    expect(screen.getByText('Enter your date of birth')).toBeTruthy()
    pick('1981-05-16')
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(saved).toBe(1)
  })

  it('asks for a 5-digit postal code on Save, ZIP+4 allowed', () => {
    let saved = 0
    render(
      <PersonalInformationEditPanel open onClose={() => {}} data={profileFor('xcel', false).personal} onSaved={() => (saved += 1)} />,
    )
    const postal = screen.getByLabelText('Zip/Postal Code')
    const type = (value: string) => fireEvent.change(postal, { target: { value } })
    const message = () => screen.queryByText('Enter a valid zip code (e.g., 12345-6789, 12345)')
    type('12')
    expect(message()).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(saved).toBe(0)
    for (const bad of ['1234', 'abcde', '123456', '05654-12']) {
      type(bad)
      expect(message(), bad).toBeTruthy()
    }
    type('')
    expect(message()).toBeNull()
    expect(screen.getByText('Enter your zip/postal code')).toBeTruthy()
    type('28754')
    expect(message()).toBeNull()
    type('05654-1234')
    expect(message()).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(saved).toBe(1)
  })

  /* 2026-12-24, Afsana: a placeholder that only repeats the label comes off. */
  it('has no placeholder on Street Address Line 1, City or Zip/Postal Code', () => {
    render(<PersonalInformationEditPanel open onClose={() => {}} data={profileFor('xcel', false).personal} onSaved={() => {}} />)
    for (const label of ['Street Address Line 1', 'City', 'Zip/Postal Code']) {
      expect((screen.getByLabelText(label) as HTMLInputElement).placeholder, label).toBe('')
    }
  })

  it('does not need a middle name', () => {
    const data = profileFor('xcel', false).personal
    render(<PersonalInformationEditPanel open onClose={() => {}} data={data} onSaved={() => {}} />)
    fireEvent.change(screen.getByLabelText('Phone Number'), { target: { value: '1-225-556-0000' } })
    expect((screen.getByLabelText('Legal Middle Name') as HTMLInputElement).value).toBe('')
    expect((screen.getByRole('button', { name: 'Save Changes' }) as HTMLButtonElement).disabled).toBe(false)
  })
  /* 2026-12-18, Afsana: Close underlines on hover here too, as on Edit Account
     Details (whose test pins the CSS rule) — the word, not the ✕. */
  it('Close underlines on hover — the word, not the ✕', () => {
    const data = profileFor('xcel', false).personal
    render(<PersonalInformationEditPanel open onClose={() => {}} data={data} onSaved={() => {}} />)
    const close = screen.getByRole('button', { name: 'Close Edit Personal Information panel' })
    expect(close.classList.contains('cre-sheet-close--underline')).toBe(true)
    const label = close.querySelector('.cre-sheet-close__label')
    expect(label?.textContent).toBe('Close')
    expect(label?.querySelector('svg')).toBeNull()
  })
})
