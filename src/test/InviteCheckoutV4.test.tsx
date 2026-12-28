import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AccountProvider } from '@/context/AccountContext'
import { FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { InvitedCheckoutRoute } from '@/pages/InviteFlowRoutes'

/**
 * INVITE FLOW V4's CHECKOUT — 2026-12-23, Afsana: the live secure checkout.
 * What these pin is what the three screenshots of it show — the starred labels
 * and their order, an error per empty field, Payment closed until then — and
 * that the walk still reaches Placing your order.
 */

const CHECKOUT = '/end-to-end-demo/checkout'
const GUEST = 'invite-flow-version:v3,invite-v4-modals:on,invite-v3-model:b2c,invite-v3-flow-b2c:xcel-signed-out'
const QR = 'invite-flow-version:v3,invite-v4-modals:on,invite-v3-model:b2b,invite-v3-flow-b2b:qr,invite-v3-email-account:no-atlas'
const CART = '&lstate=Florida&loa=Life+and+Health&pkg=standard&partner=no'

function renderAt(ff: string, rest: string) {
  /* `?ff=` is read from `window.location.search`, not the router — set both. */
  window.history.replaceState({}, '', `${CHECKOUT}?ff=${ff}${rest}`)
  render(
    <MemoryRouter initialEntries={[`${CHECKOUT}?ff=${ff}${rest}`]}>
      <AccountProvider>
        <FeatureFlagProvider>
          <Routes>
            <Route path={CHECKOUT} element={<InvitedCheckoutRoute />} />
          </Routes>
        </FeatureFlagProvider>
      </AccountProvider>
    </MemoryRouter>,
  )
}
const section = (name: string) => screen.getByRole('heading', { name, hidden: true }).closest('section') as HTMLElement
const student = () => within(section('1. Student information'))
const payment = () => within(section('2. Payment'))
const save = (of: ReturnType<typeof within>) => of.getByRole('button', { name: 'Save & Continue' })
const order = () => screen.getByRole('button', { name: 'Place your order' })

beforeEach(() => sessionStorage.clear())

async function toPayment(user: ReturnType<typeof userEvent.setup>) {
  renderAt(GUEST, `${CART}&verified=1`)
  await user.click(student().getByRole('button', { name: /demo learner/ }))
  await user.click(save(student()))
}

describe('Invite checkout V4 — student information', () => {
  it('stars the required labels, in the live order', () => {
    renderAt(GUEST, `${CART}&verified=1`)
    expect([...section('1. Student information').querySelectorAll('label')].map((l) => l.textContent)).toEqual([
      'First name *',
      'Last name *',
      'Email *',
      'Street Address Line 1 *',
      'Street Address Line 2 (Optional)',
      'Country *',
      'State/Province *',
      'City *',
      'Zip/Postal Code *',
      'Phone number *',
      'Use this as billing address',
    ])
    const home = student().getByRole('heading', { name: 'Current Home Address' })
    const follows = Node.DOCUMENT_POSITION_FOLLOWING
    expect(student().getByLabelText('Email *').compareDocumentPosition(home) & follows).toBeTruthy()
    expect(home.compareDocumentPosition(student().getByLabelText('Street Address Line 1 *')) & follows).toBeTruthy()
    const line2 = student().getByLabelText('Street Address Line 2 (Optional)')
    expect(line2).toHaveAttribute('placeholder', 'Apartment, Building, etc.')
    expect(line2).not.toHaveAttribute('aria-required')
    expect(student().getByText('This is the address you verified. Your account will be created with it.')).toBeInTheDocument()
  })

  it('puts an error under each empty field, focus on the first, and clears each as it is filled', async () => {
    const user = userEvent.setup()
    renderAt(GUEST, `${CART}&verified=1`)
    await user.click(save(student()))
    for (const [label, error] of [
      ['Street Address Line 1 *', 'Address required'],
      ['State/Province *', 'State/Province required'],
      ['City *', 'City required'],
      ['Zip/Postal Code *', 'Zip code required'],
      ['Phone number *', 'Phone number required'],
    ]) {
      expect(student().getByLabelText(label)).toBeInvalid()
      expect(student().getByLabelText(label)).toHaveAccessibleDescription(error)
    }
    expect(student().getByLabelText('Street Address Line 1 *')).toHaveFocus()
    await user.keyboard('88 Harbour Way')
    expect(student().queryByText('Address required')).not.toBeInTheDocument()
    expect(student().getByText('City required')).toBeInTheDocument()
    expect(section('2. Payment')).toHaveAttribute('inert')
  })

  it('folds to a summary once saved and opens Payment; Edit does the reverse', async () => {
    const user = userEvent.setup()
    await toPayment(user)
    expect(section('2. Payment')).not.toHaveAttribute('inert')
    expect(screen.getByRole('heading', { name: '2. Payment' })).toHaveFocus()
    expect(student().queryByLabelText('City *')).not.toBeInTheDocument()
    expect([...section('1. Student information').querySelectorAll('p span')].map((l) => l.textContent)).toEqual([
      'Jordan Navarro',
      'jordan.navarro@gmail.com',
      '1200 Bayshore Boulevard',
      'Tampa, Florida 33606',
      'United States',
      '555 010 0199',
    ])
    await user.click(student().getByRole('button', { name: 'Edit student information' }))
    expect(student().getByLabelText('Street Address Line 1 *')).toHaveFocus()
    expect(student().getByLabelText('City *')).toHaveValue('Tampa')
    expect(section('2. Payment')).toHaveAttribute('inert')
  })

  it('asks for the email here when nothing before did', async () => {
    const user = userEvent.setup()
    renderAt(`${GUEST},invite-v3-cart:none`, CART)
    const email = student().getByLabelText('Email *')
    await user.click(save(student()))
    expect(email).toHaveAccessibleDescription('Email required')
    await user.type(email, 'jordan@')
    expect(email).toHaveAccessibleDescription('Enter a valid email address')
  })
})

describe('Invite checkout V4 — payment', () => {
  it('is Google Pay, Credit Card and PayPal, with the card open', async () => {
    const user = userEvent.setup()
    await toPayment(user)
    expect(payment().getAllByRole('radio').map((r) => (r as HTMLInputElement).labels?.[0].textContent)).toEqual([
      'Google Pay',
      'Credit Card',
      'PayPal',
    ])
    expect(payment().getByRole('radio', { name: /Credit Card/ })).toBeChecked()
    expect(payment().getByLabelText('City *')).toHaveValue('Tampa')
    await user.click(payment().getByRole('radio', { name: 'PayPal' }))
    expect(payment().queryByLabelText('Card number *')).not.toBeInTheDocument()
    expect(order()).toBeEnabled()
  })

  it('says what the card is missing, then turns Place your order on and places it', async () => {
    const user = userEvent.setup()
    await toPayment(user)
    await user.click(save(payment()))
    expect(payment().getByLabelText('Card number *')).toHaveFocus()
    expect(payment().getByLabelText('Month')).toHaveAccessibleDescription('Month required')
    expect(order()).toBeDisabled()
    /* Never a typed card number: a click fills the test card's. */
    await user.click(payment().getByLabelText('Card number *'))
    expect(payment().getByLabelText('Card number *')).toHaveValue('4242 4242 4242 4242')
    await user.click(payment().getByRole('button', { name: /test card/ }))
    await user.click(save(payment()))
    await user.click(order())
    expect(screen.getByRole('dialog', { name: 'Placing your order' })).toBeInTheDocument()
  })

  it('takes its own billing address when the box is unticked', async () => {
    const user = userEvent.setup()
    await toPayment(user)
    await user.click(payment().getByRole('button', { name: /test card/ }))
    await user.click(save(payment()))
    expect(order()).toBeEnabled()
    await user.click(student().getByRole('button', { name: 'Edit student information' }))
    await user.click(student().getByRole('checkbox', { name: 'Use this as billing address' }))
    expect(student().getByLabelText('City *')).toHaveValue('Tampa')
    await user.click(save(student()))
    expect(order()).toBeDisabled()
    expect(payment().getByLabelText('City *')).toHaveValue('')
  })
})

describe('Invite checkout V4 — order summary', () => {
  it('is one line at its price, and keeps the partner’s discount in a partner flow', () => {
    renderAt(GUEST, `${CART}&verified=1`)
    const summary = section('Order summary')
    expect(within(summary).getAllByText('$199.00')).toHaveLength(3)
    expect(summary.querySelector('s')).toBeNull()
  })

  it('strikes the list price for a partner', () => {
    renderAt(QR, '&verified=1')
    const summary = section('Order summary')
    expect(summary.querySelector('s')).toHaveTextContent('$199.00')
    expect(within(summary).getByText('Partner Discount Price')).toBeInTheDocument()
  })
})
