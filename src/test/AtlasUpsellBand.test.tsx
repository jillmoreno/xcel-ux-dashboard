import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import App from '@/App'

/**
 * THE UPSELL BAND, behind `atlas-upsell-band` (2026-12-30, Eric): Home's Additional Resources band in the Course Access
 * band's place, with Flashcards and On-demand Lecture Videos, and Step 2 not listing the same two again.
 */
afterEach(cleanup)
beforeEach(() => localStorage.clear())

function renderHome(ff = '', version = 'jill-atlas-main') {
  window.history.replaceState({}, '', `/dashboard-rebrand?demo=1&version=${version}${ff ? `&ff=${ff}` : ''}`)
  return render(
    <BrowserRouter>
      <AccountProvider>
        <App />
      </AccountProvider>
    </BrowserRouter>,
  )
}
const BAND = 'atlas-additional-resources-band'
const ACCESS = 'atlas-extension-band'
const stepTwoRow = (name: string) => screen.queryByRole('button', { name: `${name} Optional - Learn More` })

describe('the upsell band', () => {
  it.each(['jill-atlas-main', 'eric-atlas-e2e'])('%s: stands in the Course Access band\u2019s place', async (version) => {
    renderHome('', version)
    const band = await screen.findByTestId(BAND)
    expect(within(band).getByText('Flashcards')).toBeTruthy()
    expect(within(band).getByText('On-demand Lecture Videos')).toBeTruthy()
    expect(screen.queryByTestId(ACCESS)).toBeNull()
  })

  it('takes the same two products out of Step 2', async () => {
    renderHome()
    await screen.findByTestId(BAND)
    expect(stepTwoRow('Flashcards')).toBeNull()
    expect(stepTwoRow('On-demand Lecture Videos')).toBeNull()
  })

  it.each([
    ['Flashcards', 'Flashcards - Life, Health, and Accident Insurance'],
    ['On-demand Lecture Videos', 'On-demand Lecture Video - Life and Health Insurance'],
  ])('%s: Learn More opens its product, with Add to Cart inert', async (name, title) => {
    renderHome()
    fireEvent.click(await screen.findByRole('button', { name: `Learn more about ${name}` }))
    const popUp = within(screen.getByTestId('atlas-upsell-product-modal'))
    expect(popUp.getByRole('heading', { name: title })).toBeTruthy()
    // The cart's route is not on this branch, so the button must not link to it.
    expect(popUp.getByRole('button', { name: 'Add to Cart' })).toBeTruthy()
    expect(popUp.queryByRole('link', { name: 'Add to Cart' })).toBeNull()
    fireEvent.click(popUp.getByRole('button', { name: 'Close' }))
    expect(screen.queryByTestId('atlas-upsell-product-modal')).toBeNull()
  })

  it('gives the page back to the Course Access band once access has ended, for its Purchase Extension', async () => {
    renderHome('dashboard-course-expiry:-3')
    expect((await screen.findByTestId(ACCESS)).getAttribute('data-tier')).toBe('expired')
    expect(screen.queryByTestId(BAND)).toBeNull()
  })

  it('off: the Course Access band and Step 2\u2019s two rows, as before', async () => {
    renderHome('atlas-upsell-band:off')
    expect(await screen.findByTestId(ACCESS)).toBeTruthy()
    expect(screen.queryByTestId(BAND)).toBeNull()
    expect(stepTwoRow('Flashcards')).toBeTruthy()
    expect(stepTwoRow('On-demand Lecture Videos')).toBeTruthy()
  })
})
