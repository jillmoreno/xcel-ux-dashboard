import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { PlatformShell } from '@/components/layout/PlatformShell'
import { AccountProvider } from '@/context/AccountContext'
import { FEATURE_FLAGS, FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { LearningPathsPanelProvider } from '@/components/learning/LearningPathsPanelContext'
import { JumpBackInPanelProvider } from '@/components/dashboard/JumpBackInPanelContext'
import { affidavitCourseCardFor } from '@/data/affidavitCourseCard'
import { ATLAS_MY_COURSES } from '@/data/atlasCourseCards'

/**
 * THE MY COURSES CARD FOLLOWS THE AFFIDAVIT STAGE — 2026-12-02 (Jillienne: "i need to show a course card that also has
 * the 99% and is awaiting the affidavit. so when that affidavit progress is changed, can we change how that card also
 * looks in the my courses based on the status"). On Jill/Atlas-Main with the Affidavit journey on, Home's course's card
 * reads the demo bar's stage: the ladder's percent, its status, the Awaiting Affidavit pill at 99%, Completed at 100.
 */
afterEach(cleanup)

const BASELINE = 'jill-atlas-main'
const PINS = 'atlas-pages-quick-links:hidden,atlas-courses-card-style:atlas,atlas-courses-from-library:off,atlas-affidavit-journey:on'
const HOME_COURSE = 'Florida Life and Health Pre-licensing'

function renderCourses(rawQuery = '') {
  const query = `section=courses&version=${BASELINE}&ff=${PINS}${rawQuery ? `,${rawQuery}` : ''}`
  window.history.replaceState({}, '', `/dashboard-rebrand?demo=1&${query}`)
  return render(
    <MemoryRouter initialEntries={[`/dashboard-rebrand?demo=1&${query}`]}>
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
const homeCard = () => screen.getByRole('article', { name: HOME_COURSE })

describe('the flag', () => {
  it('is a design-bar control of the My Courses page, on by default, on the baseline only', () => {
    const flag = FEATURE_FLAGS.find((f) => f.key === 'atlas-courses-card-affidavit')!
    expect(flag.surface).toBe('design')
    expect(flag.surfaces).toEqual(['atlas:courses'])
    expect(flag.defaultEnabled).toBe(true)
    expect(flag.versions).toEqual(['jill-atlas-main'])
  })
})

describe('the mapping', () => {
  const base = ATLAS_MY_COURSES[0]
  it('reads the ladder: percent, status and action per stage', () => {
    expect(affidavitCourseCardFor(base, 'not-started')).toMatchObject({ progress: 0, completed: false, actionLabel: 'Begin Course', actionStyle: 'secondary' })
    expect(affidavitCourseCardFor(base, 'in-progress')).toMatchObject({ progress: 36, completed: false, actionLabel: 'Resume Course' })
    expect(affidavitCourseCardFor(base, 'exam-door')).toMatchObject({ progress: 80, actionLabel: 'Resume Course' })
    expect(affidavitCourseCardFor(base, 'awaiting-affidavit')).toMatchObject({ progress: 99, completed: false, affidavitPending: true, actionLabel: 'Sign Affidavit' })
    expect(affidavitCourseCardFor(base, 'complete')).toMatchObject({ progress: 100, completed: true, affidavitPending: undefined })
    expect(affidavitCourseCardFor(base, 'complete').certificateHref).toBeTruthy()
  })
  it('falls back to the ladder’s first rung for a stage it does not know', () => {
    expect(affidavitCourseCardFor(base, undefined).progress).toBe(0)
  })
})

describe('on My Courses', () => {
  it('draws the Home course at 99% with the Awaiting Affidavit pill and status when the stage is awaiting-affidavit', () => {
    renderCourses('atlas-affidavit-stage:awaiting-affidavit')
    const card = homeCard()
    expect(within(card).getAllByText('Awaiting Affidavit').length).toBe(2) // the pill on the image, and the status row
    expect(card.textContent).toContain('99%')
    expect(card.textContent).not.toContain('In Progress')
    // Every other card keeps its own record.
    const other = screen.getByRole('article', { name: 'Florida Health Insurance Pre-licensing' })
    expect(other.textContent).toContain('30%')
  })

  it('draws it Completed at 100% when the stage is complete, and at the ladder’s percent before the affidavit', () => {
    renderCourses('atlas-affidavit-stage:complete')
    expect(homeCard().textContent).toContain('100%')
    expect(homeCard().textContent).toContain('Completed')
    cleanup()
    renderCourses('atlas-affidavit-stage:in-progress')
    expect(homeCard().textContent).toContain('36%')
    expect(homeCard().textContent).not.toContain('Awaiting Affidavit')
  })

  it('leaves the card on its own record with the control off, or with the journey off', () => {
    renderCourses('atlas-affidavit-stage:awaiting-affidavit,atlas-courses-card-affidavit:off')
    expect(homeCard().textContent).toContain('45%')
    expect(homeCard().textContent).not.toContain('Awaiting Affidavit')
    cleanup()
    renderCourses('atlas-affidavit-stage:awaiting-affidavit,atlas-affidavit-journey:off')
    expect(homeCard().textContent).toContain('45%')
  })
})
