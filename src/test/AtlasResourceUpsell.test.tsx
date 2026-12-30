import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import App from '@/App'

/**
 * MY COURSES' RESOURCE UPSELL, behind `atlas-courses-resource-upsell` (2026-12-30, Eric): Additional Resources on the
 * Florida Life and Health card, and Flashcards and On-demand Lecture Videos in the Course Details sheet it opens.
 */
afterEach(cleanup)
beforeEach(() => localStorage.clear())

async function renderCourses(ff = '') {
  window.history.replaceState({}, '', `/dashboard-rebrand?demo=1&version=jill-atlas-main&section=courses${ff ? `&ff=${ff}` : ''}`)
  render(
    <BrowserRouter>
      <AccountProvider>
        <App />
      </AccountProvider>
    </BrowserRouter>,
  )
  await screen.findAllByRole('button', { name: 'Details' })
}
const LINK = 'card-additional-resources-link'
const CARDS = 'atlas-additional-resources-cards'
const card = () => screen.getByTestId(LINK).closest('article')!

/* Off the access-ended control, My Courses draws V2's card in V4's place: both carry it. */
describe.each([['V4', ''], ['V2', 'atlas-courses-access-ended:off']])('the resource upsell on the %s card', (_card, ff) => {
  it('is on the Florida Life and Health card and no other', async () => {
    await renderCourses(ff)
    expect(screen.getAllByTestId(LINK)).toHaveLength(1)
    expect(within(card()).getAllByText('Florida Life and Health Pre-licensing').length).toBeGreaterThan(0)
  })

  it.each(['Additional Resources', 'Details'])('%s opens the sheet with both products and their prices', async (name) => {
    await renderCourses(ff)
    expect(screen.queryByTestId(CARDS)).toBeNull()
    fireEvent.click(within(card()).getByRole('button', { name }))
    const cards = within(screen.getByTestId(CARDS))
    expect(cards.getByText('Flashcards')).toBeTruthy()
    expect(cards.getByText('$25.00')).toBeTruthy()
    expect(cards.getByText('On-demand Lecture Videos')).toBeTruthy()
    expect(cards.getByText('$50.00')).toBeTruthy()
  })

  it('is gone with the flag off: no link, and no products in the sheet', async () => {
    await renderCourses([ff, 'atlas-courses-resource-upsell:off'].filter(Boolean).join(','))
    expect(screen.queryByTestId(LINK)).toBeNull()
    fireEvent.click(screen.getAllByRole('button', { name: 'Details' })[0])
    expect(await screen.findByText('Description')).toBeTruthy()
    expect(screen.queryByTestId(CARDS)).toBeNull()
  })
})

it('opens one product at a time', async () => {
  await renderCourses()
  fireEvent.click(screen.getByTestId(LINK))
  fireEvent.click(screen.getByRole('button', { name: 'Show Flashcards details' }))
  expect(screen.getAllByTestId('atlas-resource-expanded')).toHaveLength(1)
  fireEvent.click(screen.getByRole('button', { name: 'Show On-demand Lecture Videos details' }))
  expect(screen.getAllByTestId('atlas-resource-expanded')).toHaveLength(1)
  expect(screen.getByRole('button', { name: 'Show Flashcards details' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Hide On-demand Lecture Videos details' }))
  expect(screen.queryByTestId('atlas-resource-expanded')).toBeNull()
})

it('Add to Cart opens the cart with that product, in a new tab', async () => {
  await renderCourses()
  fireEvent.click(screen.getByTestId(LINK))
  const links = within(screen.getByTestId(CARDS)).getAllByRole('link', { name: 'Add to Cart' })
  expect(links.map((l) => l.getAttribute('href'))).toEqual(['/resource-cart?item=flashcards', '/resource-cart?item=lecture-video'])
  for (const link of links) {
    expect(link.getAttribute('target')).toBe('_blank')
    /* The shell blocks links out to the classic app by cancelling the click; these have to get through. */
    expect(fireEvent.click(link)).toBe(true)
  }
})

it('leaves Add to Cart inert with the cart\u2019s flag off', async () => {
  await renderCourses('atlas-resources-cart:off')
  fireEvent.click(screen.getByTestId(LINK))
  const cards = within(screen.getByTestId(CARDS))
  expect(cards.getAllByRole('button', { name: 'Add to Cart' })).toHaveLength(2)
  expect(cards.queryByRole('link', { name: 'Add to Cart' })).toBeNull()
})
