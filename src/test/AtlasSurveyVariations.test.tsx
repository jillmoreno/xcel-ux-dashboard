import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AccountProvider } from '@/context/AccountContext'
import { FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { LearningPathsPanelProvider } from '@/components/learning/LearningPathsPanelContext'
import { JumpBackInPanelProvider } from '@/components/dashboard/JumpBackInPanelContext'
import { PlatformShell } from '@/components/layout/PlatformShell'
import { FEATURE_FLAGS } from '@/context/FeatureFlagContext'
import { NotificationsProvider } from '@/context/NotificationsContext'
import { AtlasNotificationsMenu } from '@/components/notifications/AtlasNotificationsMenu'
import { NotificationsPanel } from '@/components/notifications/NotificationsPanel'
import { feedbackSurveyNotifications } from '@/data/feedbackSurveyNotifications'
import { NOTIFICATION_CATEGORIES } from '@/data/notificationsFixtures'

/**
 * THE AFFIDAVIT JOURNEY — 2026-12-01, `feat/atlas-affidavit-stages`.
 *
 * Colorado's two affidavits as six stages on Jill/Atlas-Main's Home. What is
 * pinned here is the OVERVIEW per stage — the eyebrow, the primary button,
 * the ring and the certificate — plus the walk itself, because the walk is
 * the only thing that proves the two affidavits are gates rather than
 * decoration.
 *
 * ⚠ THE CASE THIS FILE EXISTS FOR is "100% is not complete". Stage 5 draws a
 * ring at 100% with the exam passed and the grade saved, and it must carry
 * NO congratulation and NO View Certificate — the affidavit is outstanding.
 * On the baseline one boolean drives all three, so the Home could not say
 * it; `AtlasAffidavitLadder.test.ts` pins the data side of the same rule.
 *
 * ⚠ `?ff=` GOES ON `window.location`, NOT ON THE MemoryRouter ENTRY —
 * `readUrlFlagOverrides` reads `window.location.search`. A pin passed only to
 * the router is silently ignored and every stage renders as Not started,
 * which looks like a broken fork rather than a broken test.
 */
afterEach(cleanup)
/* ⚠ THE STAGE IS WRITTEN BY THE WALK, and `setVariant` persists. Without
   this, a case that does not pin a stage inherits whatever the last walk
   left in storage — the "signs it" case ends on Complete, so the expiry
   cases below read 100% and the failure looks like a broken substitution
   rather than a dirty sandbox. */
beforeEach(() => localStorage.clear())

/**
 * ⚠ COLORADO IS PINNED ON EVERY CASE THAT DOES NOT NAME A STATE — 2026-12-03.
 *
 * The journey follows `affidavit-v2-state` now, and that flag's default is
 * FLORIDA (Afsana's explorer chose it; the demo course is a Florida course).
 * Florida signs nothing after the exam, so on the default state there is no
 * Awaiting affidavit stage, no Affidavit row and no withheld certificate —
 * and every case in this file about those three would fail saying the fork
 * was broken, when what changed was which state it opened on.
 *
 * Pinning it HERE rather than case by case keeps the file's subject what it
 * has always been (Colorado's two affidavits) and leaves `the journey
 * follows the state` below free to say the rest.
 */
function renderHome(ff = '') {
  const pins = ff.includes('affidavit-v2-state:') ? ff : ['affidavit-v2-state:CO', ff].filter(Boolean).join(',')
  const query = `?demo=1&version=jill-atlas-main${pins ? `&ff=${pins}` : ''}`
  window.history.replaceState({}, '', `/dashboard-rebrand${query}`)
  return render(
    <MemoryRouter initialEntries={[`/dashboard-rebrand${query}`]}>
      <AccountProvider>
        <FeatureFlagProvider>
          {/* AppLayout mounts this in the app; E's row lives in it. */}
          <NotificationsProvider>
          <LearningPathsPanelProvider>
            <JumpBackInPanelProvider>
              <PlatformShell />
            </JumpBackInPanelProvider>
          </LearningPathsPanelProvider>
          </NotificationsProvider>
        </FeatureFlagProvider>
      </AccountProvider>
    </MemoryRouter>,
  )
}

const rows = (label: string) =>
  within(screen.getByRole('region', { name: label }))
    .getAllByRole('listitem')
    .map((li) => li.textContent?.replace(/\s+/g, ' ').trim())

/*
 * THE OPTIONAL SURVEY'S FOUR PRESENTATIONS — 2026-12-08, Afsana
 * (`feat/atlas-survey-variations`, rebuilt on `feat/atlas-survey-notification`
 * from the bell branch, whose journey is Colorado's alone). The two facts every variation keeps:
 * the survey opens once the Certification Exam and required affidavits are
 * done (the Complete stage), and the certificate never waits on it.
 */
const at = (stage: string, variant: string) =>
  renderHome(`atlas-affidavit-stage:${stage},atlas-survey-required:required,atlas-survey-presentation:${variant}`)
const journey = () => screen.getByRole('region', { name: 'Study journey' })
const take = () => fireEvent.click(screen.getByRole('button', { name: /Take survey|share feedback/ }))

describe('A · optional row', () => {
  it('is visible before the course is done, saying what it waits on, and is not a step', () => {
    at('in-progress', 'optional-row')
    expect(within(journey()).getByText('Course Survey')).toBeTruthy()
    expect(within(journey()).getByText('Opens once you pass the Certification Exam and sign your affidavit')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Take survey' })).toBeNull()
    /* Not one of Step 1's rows. */
    expect(within(journey()).getAllByRole('listitem').map((li) => li.textContent)).not.toContain('Course Survey')
  })

  it('opens at Complete, and Take survey opens the survey — no completion state', () => {
    at('complete', 'optional-row')
    take()
    expect(screen.getByRole('dialog', { name: 'Course survey' })).toBeTruthy()
    expect(screen.queryByText('Thanks — your feedback was sent.')).toBeNull()
  })
})

describe('B · home card', () => {
  it('is absent until the course is complete', () => {
    at('awaiting-affidavit', 'home-card')
    expect(screen.queryByRole('region', { name: 'Course survey' })).toBeNull()
  })

  it('Take survey opens the survey and leaves the card as it was', () => {
    at('complete', 'home-card')
    fireEvent.click(within(screen.getByRole('region', { name: 'Course survey' })).getByRole('button', { name: 'Take survey' }))
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Course survey' })).getByRole('button', { name: 'Close survey' }))
    expect(screen.getByRole('region', { name: 'Course survey' })).toBeTruthy()
  })

  it('appears at Complete, and Not now closes it', () => {
    at('complete', 'home-card')
    const card = screen.getByRole('region', { name: 'Course survey' })
    fireEvent.click(within(card).getByRole('button', { name: 'Not now' }))
    expect(screen.queryByRole('region', { name: 'Course survey' })).toBeNull()
  })
})

describe('C · completion prompt', () => {
  it('asks once at Complete; Not now leaves a quiet link', () => {
    at('complete', 'completion-prompt')
    const dialog = screen.getByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Not now' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('button', { name: 'share feedback on this course' })).toBeTruthy()
  })

  it('Take survey in the prompt opens the survey; so does the quiet link', () => {
    at('complete', 'completion-prompt')
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Take survey' }))
    const survey = screen.getByRole('dialog', { name: 'Course survey' })
    fireEvent.click(within(survey).getByRole('button', { name: 'Close survey' }))
    fireEvent.click(screen.getByRole('button', { name: 'share feedback on this course' }))
    expect(screen.getByRole('dialog', { name: 'Course survey' })).toBeTruthy()
  })

  it('does not ask before the course is complete', () => {
    at('awaiting-affidavit', 'completion-prompt')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.queryByRole('button', { name: 'share feedback on this course' })).toBeNull()
  })
})

describe('D · journey step', () => {
  it('is a row between Affidavit and Certificate Issued', () => {
    at('not-started', 'journey-step')
    const titles = rows('Study journey')
    const i = titles.findIndex((t) => t?.startsWith('Course Survey'))
    expect(titles[i - 1]).toBe('Affidavit')
    expect(titles[i + 1]).toBe('Certificate Issued')
  })

  it('⚠ does not hold the certificate: at Complete the certificate is ticked and the survey is not', () => {
    at('complete', 'journey-step')
    const items = within(journey()).getAllByRole('listitem')
    const survey = items.find((li) => li.textContent?.startsWith('Course Survey'))!
    const cert = items.find((li) => li.textContent === 'Certificate Issued')!
    expect(cert.querySelector('svg[style*="success"]')).toBeTruthy()
    expect(survey.querySelector('svg[style*="success"]')).toBeNull()
    /* The open row's title is its link, as on every live journey row. */
    fireEvent.click(within(journey()).getByRole('button', { name: 'Course Survey' }))
    expect(within(journey()).getByText('Thanks — your feedback was sent.')).toBeTruthy()
  })
})

describe('Jill’s row is still there to compare', () => {
  it('`jill` draws her baseline — no variation, her Survey row when required', () => {
    renderHome('atlas-affidavit-stage:not-started,atlas-survey-required:required,atlas-survey-presentation:jill')
    expect(rows('Study journey')).toContain('Survey')
    expect(screen.queryByText('Course Survey')).toBeNull()
  })
})

describe('the demo bar’s Survey decides whether there is one', () => {
  it('Not required: no survey in any variation — Jill’s Home as it was', () => {
    for (const variant of ['optional-row', 'home-card', 'completion-prompt', 'journey-step']) {
      renderHome(`atlas-affidavit-stage:complete,atlas-survey-required:none,atlas-survey-presentation:${variant}`)
      expect(screen.queryByText('Course Survey'), variant).toBeNull()
      expect(screen.queryByRole('region', { name: 'Course survey' }), variant).toBeNull()
      expect(screen.queryByRole('dialog'), variant).toBeNull()
      cleanup()
    }
  })

  it('Survey style leaves the design bar while Survey is Not required', () => {
    const def = FEATURE_FLAGS.find((f) => f.key === 'atlas-survey-presentation')
    expect(def?.hiddenWhen).toEqual({ flag: 'atlas-survey-required', variants: ['none'] })
    expect(def?.label).toBe('Survey style')
    /* On Home and on the Notifications page, where E's row also lives. */
    expect(def?.surfaces).toEqual(['atlas:home', 'atlas:notifications'])
  })
})

describe('E · bell notification', () => {
  const bell = () => screen.getByRole('button', { name: /^Notifications/ })

  /* E has no row of its own since 2026-12-10: its Survey moment picks Jill's
     rows (`feedbackSurveyNotifications`). `on` is Feedback surveys in the
     bell, OFF here, so only the row E's moment names comes back. */
  const eRows = (stage: string, moment: 'early-course' | 'early-course-tab' | 'post-course') =>
    feedbackSurveyNotifications(stage, true, false, 'notification', moment)

  it('After course raises one quiet row only at Complete', () => {
    expect(eRows('complete', 'post-course')).toHaveLength(1)
    expect(eRows('awaiting-affidavit', 'post-course')).toEqual([])
    expect(eRows('in-progress', 'post-course')).toEqual([])
    const [row] = eRows('complete', 'post-course')
    expect(row.tone).toBe('info')
    expect(row.raisesToast).toBe(false)
    /* Never the certificate — it does not depend on the survey. */
    expect(`${row.title} ${row.body}`).not.toMatch(/certificate/i)
  })

  it('sits in its own category, which the learner can switch off', () => {
    const [row] = eRows('complete', 'post-course')
    const cat = NOTIFICATION_CATEGORIES.find((c) => c.id === row.category)
    expect(cat?.label).toBe('Course feedback')
    expect(cat?.requiredInApp).toBeUndefined()
  })

  it('draws nothing on Home', () => {
    at('complete', 'notification')
    expect(screen.queryByText('Course Survey')).toBeNull()
    expect(screen.queryByRole('region', { name: 'Course survey' })).toBeNull()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('the bell carries the row, unread, at Complete', () => {
    /* The panel on its own, as AtlasNotificationsMenu.test renders it — the
       page render here has no header. Flags pinned the same way the page's are. */
    window.history.replaceState(
      {},
      '',
      '/dashboard-rebrand?demo=1&version=jill-atlas-main&ff=atlas-affidavit-stage:complete,atlas-survey-required:required,atlas-survey-presentation:notification,atlas-survey-moment:post-course',
    )
    render(
      <MemoryRouter initialEntries={[window.location.pathname + window.location.search]}>
        <AccountProvider>
          <FeatureFlagProvider>
            <NotificationsProvider>
              <AtlasNotificationsMenu />
            </NotificationsProvider>
          </FeatureFlagProvider>
        </AccountProvider>
      </MemoryRouter>,
    )
    fireEvent.click(bell())
    expect(screen.getByText('How was Florida Life and Health Pre-licensing?')).toBeTruthy()
    expect(screen.getByText(/Take the survey/)).toBeTruthy()

    /* View all keeps demo mode and the pinned settings — a bare
       ?section=notifications left demo mode and dropped the row. */
    const viewAll = screen.getByRole('link', { name: /View all/ }).getAttribute('href') ?? ''
    expect(viewAll).toContain('section=notifications')
    expect(viewAll).toContain('demo=1')
    expect(viewAll).toContain('version=jill-atlas-main')
    expect(decodeURIComponent(viewAll)).toContain('atlas-survey-presentation:notification')

    /* Take the survey opens the mock's first page, and the arrow ends it. */
    fireEvent.click(screen.getByRole('button', { name: /How was Florida Life and Health Pre-licensing\?/ }))
    const survey = screen.getByRole('dialog', { name: 'Course survey' })
    expect(within(survey).getByText('Overall, how satisfied were you with this course?')).toBeTruthy()
    expect(within(survey).getAllByRole('radio')).toHaveLength(5 + 11)
    fireEvent.click(within(survey).getByRole('button', { name: 'Next page' }))
    expect(screen.queryByRole('dialog', { name: 'Course survey' })).toBeNull()
  })

  it('the Notifications page (View all) opens the same survey from the row', () => {
    window.history.replaceState(
      {},
      '',
      '/dashboard-rebrand?demo=1&version=jill-atlas-main&section=notifications&ff=atlas-affidavit-stage:complete,atlas-survey-required:required,atlas-survey-presentation:notification,atlas-survey-moment:post-course',
    )
    render(
      <MemoryRouter initialEntries={[window.location.pathname + window.location.search]}>
        <AccountProvider>
          <FeatureFlagProvider>
            <NotificationsProvider>
              <NotificationsPanel />
            </NotificationsProvider>
          </FeatureFlagProvider>
        </AccountProvider>
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('button', { name: /How was Florida Life and Health Pre-licensing\?/ }))
    const survey = screen.getByRole('dialog', { name: 'Course survey' })
    expect(within(survey).getByText('Overall, how satisfied were you with this course?')).toBeTruthy()
  })
})

/*
 * WHICH SURVEY E ASKS — `atlas-survey-moment`, 2026-12-10 (Afsana, from the
 * Learner Surveys PRD): post course at Complete, as before, or early course
 * while the course is 15–50% through. Never the post licensing exam, which
 * stays an email from Qualtrics.
 */
describe('E · survey moment', () => {
  it('Early course · Notification is Jill’s midway row; After course is Jill’s completion row; the tab raises none', () => {
    const ids = (stage: string, moment: 'early-course' | 'early-course-tab' | 'post-course') =>
      feedbackSurveyNotifications(stage, true, false, 'notification', moment).map((n) => n.title)
    expect(ids('in-progress', 'early-course')).toEqual(['How is Florida Life and Health Pre-licensing going?'])
    expect(ids('complete', 'post-course')).toEqual(['How was Florida Life and Health Pre-licensing?'])
    /* The midway row leaves with its stage. */
    for (const stage of ['not-started', 'exam-door', 'awaiting-affidavit', 'complete']) {
      expect(ids(stage, 'early-course'), stage).toEqual([])
    }
    /* The Feedback tab raises no row — the learner opens it herself. */
    expect(ids('in-progress', 'early-course-tab')).toEqual([])
    /* Without E, E's moment changes nothing: the flag decides. */
    expect(feedbackSurveyNotifications('in-progress', true, false, 'home-card', 'early-course')).toEqual([])
  })

  it('the early row opens the early survey: how it is going, and how likely they are to finish', () => {
    window.history.replaceState(
      {},
      '',
      '/dashboard-rebrand?demo=1&version=jill-atlas-main&ff=atlas-affidavit-stage:in-progress,atlas-survey-required:required,atlas-survey-presentation:notification,atlas-survey-moment:early-course',
    )
    render(
      <MemoryRouter initialEntries={[window.location.pathname + window.location.search]}>
        <AccountProvider>
          <FeatureFlagProvider>
            <NotificationsProvider>
              <AtlasNotificationsMenu />
            </NotificationsProvider>
          </FeatureFlagProvider>
        </AccountProvider>
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('button', { name: /^Notifications/ }))
    fireEvent.click(screen.getByRole('button', { name: /How is Florida Life and Health Pre-licensing going\?/ }))
    const survey = screen.getByRole('dialog', { name: 'Course survey' })
    expect(survey.textContent).toContain('You’re partway through Florida Life and Health Pre-licensing. This takes about 1 minute.')
    expect(within(survey).getByText('How is the course going so far?')).toBeTruthy()
    expect(within(survey).getByText('How likely are you to finish this course?')).toBeTruthy()
    expect(within(survey).queryByText('Overall, how satisfied were you with this course?')).toBeNull()
    expect(within(survey).getAllByRole('radio')).toHaveLength(5 + 5)
  })

  it('is on the design bar beside Survey style, and only while Survey style is E', () => {
    const def = FEATURE_FLAGS.find((f) => f.key === 'atlas-survey-moment')
    expect(def?.label).toBe('Survey moment')
    expect(def?.defaultVariant).toBe('early-course')
    expect(def?.variants?.map((v) => v.label)).toEqual([
      'Early course · Notification',
      'Early course · Feedback tab',
      'After course',
    ])
    expect(def?.surfaces).toEqual(['atlas:home', 'atlas:notifications'])
    const presentation = FEATURE_FLAGS.find((f) => f.key === 'atlas-survey-presentation')
    const others = (presentation?.variants ?? []).map((v) => v.value).filter((v) => v !== 'notification')
    expect(def?.hiddenWhen).toEqual({ flag: 'atlas-survey-presentation', variants: others })
  })
})

describe('E · early course · Feedback tab', () => {
  const tabAt = (stage: string) =>
    renderHome(
      `atlas-affidavit-stage:${stage},atlas-survey-required:required,atlas-survey-presentation:notification,atlas-survey-moment:early-course-tab`,
    )

  it('sits on Home while the course is under way, and slides the Qualtrics feedback survey out', () => {
    tabAt('in-progress')
    fireEvent.click(screen.getByRole('button', { name: 'Feedback' }))
    const panel = screen.getByRole('dialog', { name: 'Feedback survey' })
    expect(within(panel).getByText('What kind of feedback do you have?')).toBeTruthy()
    /* The tab steps aside while the panel is open, and comes back on close. */
    expect(screen.queryByRole('button', { name: 'Feedback' })).toBeNull()
    fireEvent.click(within(panel).getByRole('button', { name: 'Close survey' }))
    expect(screen.queryByRole('dialog', { name: 'Feedback survey' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Feedback' })).toBeTruthy()
  })

  it('asks the follow-up for the kind picked, naming XCEL — 2026-12-11', () => {
    const followUps: Record<string, string> = {
      'I like something': 'Tell us what you liked about XCEL:',
      'I have a suggestion': 'What suggestion do you have for XCEL?',
      'Something is not working': 'What isn\'t working with XCEL:',
      "I don't like something": "Please describe what you don't like on XCEL:",
    }
    tabAt('in-progress')
    for (const [kind, question] of Object.entries(followUps)) {
      fireEvent.click(screen.getByRole('button', { name: 'Feedback' }))
      const panel = screen.getByRole('dialog', { name: 'Feedback survey' })
      const next = within(panel).getByRole('button', { name: 'Next page' }) as HTMLButtonElement
      expect(next.disabled, 'page one waits for a kind').toBe(true)
      fireEvent.click(within(panel).getByLabelText(kind))
      fireEvent.click(next)
      expect(within(panel).getByText(question)).toBeTruthy()
      expect(within(panel).getByRole('textbox')).toBeTruthy()
      expect(within(panel).queryByText(/Elite/)).toBeNull()
      /* The arrow on page two ends the mock. */
      fireEvent.click(within(panel).getByRole('button', { name: 'Submit feedback' }))
      expect(screen.queryByRole('dialog', { name: 'Feedback survey' })).toBeNull()
    }
  })

  it('is not there before the course starts or once it is complete, nor for the other moments', () => {
    tabAt('not-started')
    expect(screen.queryByRole('button', { name: 'Feedback' })).toBeNull()
    cleanup()
    tabAt('complete')
    expect(screen.queryByRole('button', { name: 'Feedback' })).toBeNull()
    cleanup()
    renderHome(
      'atlas-affidavit-stage:in-progress,atlas-survey-required:required,atlas-survey-presentation:notification,atlas-survey-moment:early-course',
    )
    expect(screen.queryByRole('button', { name: 'Feedback' })).toBeNull()
  })
})
