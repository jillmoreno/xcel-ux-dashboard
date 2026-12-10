import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import { FEATURE_FLAGS, FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { NotificationsProvider } from '@/context/NotificationsContext'
import { AtlasNotificationsMenu } from '@/components/notifications/AtlasNotificationsMenu'
import { NOTIFICATION_CATEGORIES } from '@/data/notificationsFixtures'
import {
  COMPLETION_SURVEY_ID,
  MIDWAY_PERCENT,
  MIDWAY_SURVEY_ID,
  feedbackSurveyNotifications,
  opensSurveyMock,
} from '@/data/feedbackSurveyNotifications'
import { SURVEY_NOTIFICATION_ID } from '@/data/surveyNotifications'
import { ATLAS_AFFIDAVIT_LADDER } from '@/components/compass/atlasAffidavitLadder'

/**
 * THE TWO FEEDBACK SURVEYS IN THE BELL — 2026-12-10, Jillienne: "when the
 * user is around 25% a notification will appear in the bell to take an
 * optional feedback survey on their experience. A similar notification will
 * appear after the course completion."
 *
 * ⚠ WHAT THIS FILE IS REALLY GUARDING is that there is never more than ONE
 * survey row in the feed. Three rows can produce one — Afsana's variation E
 * and these two — and the one place they can meet is Complete. A reviewer
 * who sees the course ask twice reports it as a bug, and the stand-down that
 * prevents it is a single `return []` that nothing else would notice losing.
 *
 * ⚠ AND THAT THE MIDWAY ROW LEAVES WITH ITS STAGE. "How is it going?" still
 * in the bell at 99%, exam passed and affidavit owed, is asking about a
 * course the learner has finished.
 */
afterEach(cleanup)
beforeEach(() => localStorage.clear())

const midway = (stage: string, presentation = 'optional-row') =>
  feedbackSurveyNotifications(stage, true, true, presentation)

describe('the feedback surveys, as data', () => {
  it('is on in the committed baseline — the “default ON on your branch” rule', () => {
    const flag = FEATURE_FLAGS.find((f) => f.key === 'feedback-survey-notifications')
    expect(flag).toBeDefined()
    expect(flag?.defaultEnabled).toBe(true)
  })

  it('asks partway through the coursework, and only there', () => {
    expect(midway('in-progress').map((n) => n.id)).toEqual([MIDWAY_SURVEY_ID])
    for (const stage of ['pre-course', 'not-started', 'exam-door', 'in-exam', 'awaiting-affidavit']) {
      expect(midway(stage), `${stage} should carry no survey`).toEqual([])
    }
  })

  it('asks again once the course is complete', () => {
    expect(midway('complete').map((n) => n.id)).toEqual([COMPLETION_SURVEY_ID])
  })

  it('never carries both — they are different rungs, not a pair', () => {
    for (const rung of ATLAS_AFFIDAVIT_LADDER) {
      expect(midway(rung.key).length, `${rung.key} carries more than one survey`).toBeLessThanOrEqual(1)
    }
  })

  it('stands down at Complete for Afsana’s variation E, and only there', () => {
    /* Her `surveyNotifications` puts an end-of-course survey in THIS bell
       under `atlas-survey-presentation:notification`. Two completion surveys
       in one feed is the bug this prevents. */
    expect(midway('complete', 'notification')).toEqual([])
    /* …and the midway row is nobody else's, so it is unaffected. */
    expect(midway('in-progress', 'notification').map((n) => n.id)).toEqual([MIDWAY_SURVEY_ID])
  })

  it('is silent with the flag off, and with the journey off', () => {
    expect(feedbackSurveyNotifications('in-progress', true, false, 'optional-row')).toEqual([])
    expect(feedbackSurveyNotifications('complete', false, true, 'optional-row')).toEqual([])
  })

  it('is optional in every sense: a mutable category, no toast, no warning', () => {
    for (const stage of ['in-progress', 'complete']) {
      const [row] = midway(stage)
      /* ⚠ NOT `licence`. That is the one category a learner cannot mute, and
         an optional survey must never be impossible to turn off. */
      expect(row.category).toBe('feedback')
      expect(NOTIFICATION_CATEGORIES.find((c) => c.id === row.category)).toBeDefined()
      expect(row.tone).toBe('info')
      expect(row.raisesToast).toBe(false)
      expect(row.actionLabel).toBe('Take the survey')
    }
  })

  it('names no percentage, because the ladder’s rung is 36 and the ask was 25', () => {
    /* The demo has no free-running percent. A row reading "about a quarter
       in" beside a ring reading 36% is a row the reviewer stops believing —
       so the copy says "partway through" and the figure lives in code. */
    const [row] = midway('in-progress')
    expect(`${row.title} ${row.body}`).not.toMatch(/\d+\s*%|quarter/i)
    const rung = ATLAS_AFFIDAVIT_LADDER.find((r) => r.key === 'in-progress')!
    expect(rung.percent).toBeGreaterThanOrEqual(MIDWAY_PERCENT)
  })

  it('answers for all three survey rows in one place', () => {
    /* The bell dropdown and the Notifications page both ask. A fourth row
       added to one call site and not the other opens nothing on one surface. */
    for (const id of [SURVEY_NOTIFICATION_ID, MIDWAY_SURVEY_ID, COMPLETION_SURVEY_ID]) {
      expect(opensSurveyMock(id), id).toBe(true)
    }
    expect(opensSurveyMock('course-expiry-urgent')).toBe(false)
  })
})

function renderBell(ff: string) {
  /* ⚠ THE MENU ON ITS OWN, not the page — `PlatformShell` in this harness has
     no header, so there is no bell to press. The same shape
     `AtlasSurveyVariations` uses for E's row, and for the same reason. */
  const query = `?demo=1&version=jill-atlas-main&ff=affidavit-v2-state:CO,${ff}`
  window.history.replaceState({}, '', `/dashboard-rebrand${query}`)
  return render(
    <MemoryRouter initialEntries={[`/dashboard-rebrand${query}`]}>
      <AccountProvider>
        <FeatureFlagProvider>
          <NotificationsProvider>
            <AtlasNotificationsMenu />
          </NotificationsProvider>
        </FeatureFlagProvider>
      </AccountProvider>
    </MemoryRouter>,
  )
}

describe('the feedback surveys, in the bell', () => {
  it('reaches the learner partway through, and opens the survey mock', () => {
    renderBell('atlas-affidavit-stage:in-progress')
    fireEvent.click(screen.getByRole('button', { name: /^Notifications/ }))
    expect(screen.getByText(/^How is .* going\?$/)).toBeTruthy()
    fireEvent.click(screen.getByText(/Take the survey/))
    /* The mock is Afsana's, reused rather than re-drawn — `SurveyMockModal`. */
    const survey = screen.getByRole('dialog', { name: 'Course survey' })
    expect(within(survey).getByText(/how satisfied/i)).toBeTruthy()
  })

  it('…and again at Complete, with the course in the past tense', () => {
    renderBell('atlas-affidavit-stage:complete')
    fireEvent.click(screen.getByRole('button', { name: /^Notifications/ }))
    expect(screen.getByText(/^How was .*\?$/)).toBeTruthy()
    expect(screen.queryByText(/^How is .* going\?$/), 'one survey, not two').toBeNull()
  })
})
