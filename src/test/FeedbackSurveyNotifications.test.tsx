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
  surveyMomentFor,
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
 * survey row in the feed. Until 2026-12-10 Afsana's variation E raised a
 * third row and this one stood down for it at Complete; since then E has no
 * row of its own and its Survey moment picks between these two instead — so
 * one row per stage still holds, and is pinned below.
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

  it('follows variation E’s Survey moment — the moment it names always shows, the other follows the flag', () => {
    /* 2026-12-10, Afsana: E's own row is gone; Early course · Notification is
       the midway row here, After course the completion row here. */
    const ids = (stage: string, on: boolean, moment: 'early-course' | 'early-course-tab' | 'post-course') =>
      feedbackSurveyNotifications(stage, true, on, 'notification', moment).map((n) => n.id)
    /* Early course · Notification. */
    expect(ids('in-progress', false, 'early-course')).toEqual([MIDWAY_SURVEY_ID])
    expect(ids('complete', true, 'early-course')).toEqual([COMPLETION_SURVEY_ID])
    expect(ids('complete', false, 'early-course')).toEqual([])
    /* Early course · Feedback tab — the tab asks, so no midway row. */
    expect(ids('in-progress', true, 'early-course-tab')).toEqual([])
    expect(ids('complete', true, 'early-course-tab')).toEqual([COMPLETION_SURVEY_ID])
    /* After course. */
    expect(ids('complete', false, 'post-course')).toEqual([COMPLETION_SURVEY_ID])
    expect(ids('in-progress', true, 'post-course')).toEqual([MIDWAY_SURVEY_ID])
    expect(ids('in-progress', false, 'post-course')).toEqual([])
    /* Still one row per stage, whatever the moment. */
    for (const moment of ['early-course', 'early-course-tab', 'post-course'] as const) {
      for (const rung of ATLAS_AFFIDAVIT_LADDER) {
        expect(ids(rung.key, true, moment).length, `${moment} at ${rung.key}`).toBeLessThanOrEqual(1)
      }
    }
  })

  it('says the midway survey takes about 1 minute, as the survey it opens does', () => {
    const [row] = midway('in-progress')
    expect(row.body).toBe('You’re partway through. It’s optional and takes about 1 minute.')
  })

  it('opens the questions of the row that was clicked', () => {
    expect(surveyMomentFor(MIDWAY_SURVEY_ID)).toBe('early-course')
    expect(surveyMomentFor(COMPLETION_SURVEY_ID)).toBe('post-course')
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
    /* The mock is Afsana's, reused rather than re-drawn — `SurveyMockModal`
       — and since 2026-12-10 it asks the midway row the EARLY survey's
       questions, not the end-of-course ones. */
    const survey = screen.getByRole('dialog', { name: 'Course survey' })
    expect(within(survey).getByText('How is the course going so far?')).toBeTruthy()
    expect(within(survey).queryByText(/how satisfied/i)).toBeNull()
  })

  it('…and again at Complete, with the course in the past tense', () => {
    renderBell('atlas-affidavit-stage:complete')
    fireEvent.click(screen.getByRole('button', { name: /^Notifications/ }))
    expect(screen.getByText(/^How was .*\?$/)).toBeTruthy()
    expect(screen.queryByText(/^How is .* going\?$/), 'one survey, not two').toBeNull()
  })
})
