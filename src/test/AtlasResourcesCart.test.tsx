import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import { cartPackage } from '@/data/xcelCourseFinder'
import App from '@/App'

/**
 * THE STUDY RESOURCES' CART, behind `atlas-resources-cart` (2026-12-30, Eric): Add to Cart in Home's Flashcards and
 * On-demand Lecture Videos pop-ups opens `/resource-cart` in a new tab with that product in it.
 *
 * ⚠ THROUGH `App`, so the route is under test as well as the page: an address with no route is the way this breaks.
 */
afterEach(cleanup)
beforeEach(() => localStorage.clear())

function renderAt(address: string) {
  window.history.replaceState({}, '', address)
  return render(
    <BrowserRouter>
      <AccountProvider>
        <App />
      </AccountProvider>
    </BrowserRouter>,
  )
}
const HOME = '/dashboard-rebrand?demo=1&version=jill-atlas-main'

const RESOURCES = [
  ['Flashcards', 'flashcards', 'Flashcards - Life, Health, and Accident Insurance', '$25.00'],
  ['On-demand Lecture Videos', 'lecture-video', 'On-demand Lecture Video - Life and Health Insurance', '$50.00'],
] as const

describe('the resources cart', () => {
  it.each(RESOURCES)('%s: Add to Cart links to the cart with that product, in a new tab', async (row, key) => {
    renderAt(HOME)
    fireEvent.click(await screen.findByRole('button', { name: `${row} Optional - Learn More` }))
    const link = screen.getByTestId('atlas-resource-add-to-cart')
    expect(link.getAttribute('href')).toBe(`/resource-cart?item=${key}`)
    expect(link.getAttribute('target')).toBe('_blank')
    /* The shell blocks links out to the classic app by cancelling the click; this one has to get through. */
    expect(fireEvent.click(link)).toBe(true)
  })

  it('leaves Add to Cart inert with the flag off', async () => {
    renderAt(`${HOME}&ff=atlas-resources-cart:off`)
    fireEvent.click(await screen.findByRole('button', { name: 'Flashcards Optional - Learn More' }))
    expect(screen.getByRole('button', { name: 'Add to Cart' })).toBeTruthy()
    expect(screen.queryByTestId('atlas-resource-add-to-cart')).toBeNull()
  })

  it.each(RESOURCES)('%s: the cart lists it, at its price, and Remove empties the cart', async (_row, key, title, price) => {
    renderAt(`/resource-cart?item=${key}`)
    expect(await screen.findByText(title)).toBeTruthy()
    // The item, the subtotal and the order total.
    expect(screen.getAllByText(price)).toHaveLength(3)
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(screen.getByText('You have no items in your shopping cart.')).toBeTruthy()
    expect(screen.queryByText(title)).toBeNull()
  })

  it.each(RESOURCES)('%s: the checkout charges for it and opens on the email step', async (_row, key, title, price) => {
    /* The address the cart's Checkout builds — a full page load, which jsdom does not do. */
    renderAt(`/end-to-end-demo/checkout?demo=1&ff=invite-v3-model:b2c&version=jill-atlas-main&pkg=${key}&lstate=Florida&loa=Life+and+Health`)
    expect((await screen.findAllByText(title)).length).toBeGreaterThan(0)
    expect(screen.getAllByText(price).length).toBeGreaterThan(0)
    // Nothing from the course order the checkout draws when it does not know the item.
    expect(screen.queryByText('$199.00')).toBeNull()
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByRole('textbox', { name: /email/i })).toBeTruthy()
    expect(screen.queryByText(/Do you have a partner code/i)).toBeNull()
  })

  it('leaves the course packages as they were', () => {
    expect(cartPackage('Florida', 'Life and Health', 'premier')?.price).toBe('$299.00')
    expect(cartPackage('Florida', 'Life and Health', 'nope')).toBeNull()
    expect(cartPackage('', '', 'flashcards')?.price).toBe('$25.00')
  })
})
