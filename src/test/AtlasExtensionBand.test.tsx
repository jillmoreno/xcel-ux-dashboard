import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import { FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { LearningPathsPanelProvider } from '@/components/learning/LearningPathsPanelContext'
import { JumpBackInPanelProvider } from '@/components/dashboard/JumpBackInPanelContext'
import { PlatformShell } from '@/components/layout/PlatformShell'

/**
 * THE EXTENSION OFFER'S SURFACE — `atlas-extension-offer`, 2026-12-07/08.
 *
 * V1 is what main draws: the course head's own Purchase Extension button.
 * V2 is a standing band under the head, offering from the moment the course
 * has an access date, with the head's pre-expiry button suppressed.
 *
 * ⚠ WHAT THIS FILE IS REALLY FOR IS THE SWAP, NOT THE BAND. Drawing a band is
 * hard to get wrong and easy to see. Getting the offer made TWICE on one
 * screen, or NOT AT ALL, is neither — both render cleanly and neither errors.
 * So every V2 case counts the offers on the page rather than asserting the
 * band exists, and the expired cases are here because that is the state where
 * "not at all" would be worst: nothing else is left to do.
 *
 * ⚠ ALL THREE HOMES, BECAUSE THE CONTROL REACHES ALL THREE. `versionInScope`
 * hands a flag scoped to `eric-atlas-e2e` to Jill/Atlas-Main, whose Home is
 * `AtlasHomeAffidavitJourney` by default and `AtlasHomeJillMain` with the
 * journey off. A mount on one of the three is a control that does nothing on
 * the other two, which is exactly the defect this pins against.
 */
afterEach(cleanup)

function renderHome(search: string) {
  /* The demo controls read the real address, not the router entry — see the
     same note in `AtlasCourseExpiry.test.tsx`. */
  window.history.replaceState({}, '', `/dashboard-rebrand${search}`)
  return render(
    <MemoryRouter initialEntries={[`/dashboard-rebrand${search}`]}>
      <AccountProvider>
        <FeatureFlagProvider>
          <LearningPathsPanelProvider>
            <JumpBackInPanelProvider>
              <PlatformShell />
            </JumpBackInPanelProvider>
          </LearningPathsPanelProvider>
        </FeatureFlagProvider>
      </AccountProvider>
    </MemoryRouter>,
  )
}

/** Every Purchase Extension on the page, the head's button and the band's
 *  link alike — the count is the thing under test. */
const offers = () =>
  [...document.querySelectorAll('button, a')]
    .filter((el) => (el.textContent ?? '').trim() === 'Purchase Extension')
    .map((el) => el.tagName)

const band = () => document.querySelector('[data-testid="atlas-extension-band"]')

/* The three Homes the control reaches. The journey arm picks between
   Jill/Atlas-Main's two; the End-to-End Demo is its own version. */
const HOMES = [
  { name: 'Jill/Atlas-Main (affidavit journey)', q: '?demo=1' },
  { name: 'Jill/Atlas-Main (journey off)', q: '?demo=1&ff=atlas-affidavit-journey:off' },
  { name: 'End-to-End Demo', q: '?demo=1&version=eric-atlas-e2e' },
] as const

describe.each(HOMES)('$name', ({ q }) => {
  const at = (days: string, extra = '') =>
    `${q}${q.includes('ff=') ? ',' : '&ff='}dashboard-course-expiry:${days}${extra}`

  it('V1 is the default, and it draws no band', () => {
    /* The baseline does not move until someone picks V2 — the whole reason
       `defaultVariant` is 'v1' rather than the flag being off. */
    renderHome(at('30'))
    expect(band()).toBeNull()
  })

  it('V2 offers outside the warning window, where V1 offers nothing at all', () => {
    /* The point of the band: 30 days out, V1's head has no button on any of
       the three Homes. */
    renderHome(at('30'))
    expect(offers()).toEqual([])
    cleanup()
    renderHome(at('30', ',atlas-extension-offer:v2'))
    expect(band()).not.toBeNull()
    expect(offers()).toEqual(['A'])
  })

  it('V2 makes the offer ONCE inside the warning window', () => {
    /* ⚠ THE CASE THE FLAG EXISTS FOR. Seven days out the head carries the
       button on the Jill Homes and the band would sit under it — the same
       offer twice on one screen. V2 suppresses the head's. */
    renderHome(at('7', ',atlas-extension-offer:v2'))
    expect(band()).not.toBeNull()
    expect(offers()).toEqual(['A'])
  })

  it('V2 leaves the expired head alone — band gone, button kept', () => {
    /* ⚠ NOT SYMMETRY FOR ITS OWN SAKE. The band offers MORE time, which is
       not what an expired learner is buying, so it goes; the head's primary
       is then the only action on the card and must stay. Suppressing both
       would leave the page with no way forward and nothing would error. */
    renderHome(at('-3', ',atlas-extension-offer:v2'))
    expect(band()).toBeNull()
    expect(offers()).toEqual(['BUTTON'])
  })

  it('reads the head’s own deadline, in the head’s own format', () => {
    /* ⚠ ONE DEADLINE, ONE SOURCE. The band is handed the very `Date` the
       access row draws. A second date helper is how two figures for one
       deadline end up a day apart, which is the defect `usableDaysLeft`
       already exists to stop elsewhere in this feature. */
    renderHome(at('30', ',atlas-extension-offer:v2,atlas-extension-band-date'))
    const shown = band()!.textContent ?? ''
    const date = /Course Access Ends: (\d{2}\/\d{2}\/\d{4})/.exec(shown)?.[1]
    expect(date).toBeTruthy()
    /* ⚠ SCOPED OFF THE BAND. With the date arm on, "Course Access Ends"
       appears twice — which is the point of the case, and also why a bare
       `getByText` here matched the band and compared it to itself. */
    const metaRow = screen
      .getAllByText(/Course Access End/)
      .find((el) => !band()!.contains(el))!
      .closest('div')!
    expect(metaRow.textContent).toContain(date!)
  })
})

describe('the band’s own arms', () => {
  const v2 = '?demo=1&ff=dashboard-course-expiry:30,atlas-extension-offer:v2'

  it('draws no date line until asked', () => {
    /* Off by default: the access row two rules above already carries it. */
    renderHome(v2)
    expect(band()!.textContent).not.toContain('Course Access Ends')
    expect(band()!.textContent).toContain('Need more time to study')
  })

  it('is quiet by default and solid on request', () => {
    renderHome(v2)
    expect(band()!.getAttribute('data-style')).toBe('quiet')
    cleanup()
    renderHome(`${v2},atlas-extension-band-style:solid`)
    expect(band()!.getAttribute('data-style')).toBe('solid')
  })

  it('leaves for the storefront, where the card sheet’s own extension goes', () => {
    /* ⚠ THE SAME CONSTANT, NOT THE SAME STRING. `STORE_URL` is imported from
       the card sheet so the two cannot drift once product decides which page
       actually sells an extension. */
    renderHome(v2)
    const cta = band()!.querySelector('[data-testid="atlas-extension-band-cta"]') as HTMLAnchorElement
    expect(cta.getAttribute('href')).toBe('https://www.xcelsolutions.com/')
    expect(cta.getAttribute('target')).toBe('_blank')
    expect(cta.getAttribute('rel')).toContain('noopener')
  })
})
