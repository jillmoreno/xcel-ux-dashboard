import { describe, expect, it, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { AccountProvider } from '@/context/AccountContext'
import { FEATURE_FLAGS, FeatureFlagProvider } from '@/context/FeatureFlagContext'
import { NotificationsMenu } from '@/components/notifications/NotificationsMenu'
import { NotificationsPanel } from '@/components/notifications/NotificationsPanel'
import { NotificationsProvider } from '@/context/NotificationsContext'
import { ALERT_TONES, type AlertTone } from '@/components/ui/alertTones'
import {
  FOLLOW_UP_NOTIFICATIONS,
  NOTIFICATION_CATEGORIES,
  defaultNotificationPrefs,
  formatAge,
  notificationsFor,
  unreadBadgeLabel,
  unreadCount,
  visibleNotifications,
  UNREAD_BADGE_CAP,
  type NotificationState,
} from '@/data/notificationsFixtures'

/**
 * Seeds the demo state the way the app does — through the flag store, not by
 * prop. `ReadinessPanel.test.tsx` shipped for a day WITHOUT a
 * `FeatureFlagProvider`, so every seeded state silently rendered the catalog
 * default and the demo-state tests passed for the wrong reason. The provider
 * is not optional here for the same reason.
 */
function seedState(state: NotificationState, extra: Record<string, unknown> = {}) {
  window.localStorage.setItem(
    'cgp.featureFlags',
    JSON.stringify({
      'notification-state': { enabled: true, variant: state },
      /* PINNED OFF. This suite derives its expected counts from
         `notificationsFor`, the AUTHORED list, so every row merged in at the
         call site has to be off here or the expectations count one list while
         the tree holds another. Each has its own coverage:
         `CourseExpiryNotifications.test.ts`, `PurchaseNotifications.test.ts`,
         `CertificateNotifications.test.ts`.
         ⚠ PIN THEM, DO NOT CHASE THEM: passing a flag at each call site
         instead would make this file re-assert another branch's defaults every
         time they move. */
      'course-expiry-notifications': { enabled: false },
      /* The Notifications PRD's rows (2026-12-15) are derived from the demo
         day and would move every count here; they have their own suite,
         PrdNotifications.test.ts. */
      'inactivity-notifications': { enabled: false },
      'falling-behind-notifications': { enabled: false },
      'course-complete-notifications': { enabled: false },
      'action-needed-notifications': { enabled: false },
      'completion-reversed-notification': { enabled: false },
      'compliance-message-notification': { enabled: false },
      'purchase-notifications': { enabled: false },
      'transcript-notifications': { enabled: false },
      ...extra,
    }),
  )
}

/** The same seed with the certificate notifications ON — `transcript-notifications`.
 *  Only the tests that are about those rows use it; the other two merged lists
 *  stay off, so what changes between this seed and the one above is the
 *  certificates and nothing else. */
function seedCertificates(state: NotificationState = 'unread') {
  window.localStorage.setItem(
    'cgp.featureFlags',
    JSON.stringify({
      'notification-state': { enabled: true, variant: state },
      'course-expiry-notifications': { enabled: false },
      /* The Notifications PRD's rows (2026-12-15) are derived from the demo
         day and would move every count here; they have their own suite,
         PrdNotifications.test.ts. */
      'inactivity-notifications': { enabled: false },
      'falling-behind-notifications': { enabled: false },
      'course-complete-notifications': { enabled: false },
      'action-needed-notifications': { enabled: false },
      'completion-reversed-notification': { enabled: false },
      'compliance-message-notification': { enabled: false },
      'purchase-notifications': { enabled: false },
      'transcript-notifications': { enabled: true },
    }),
  )
}

/**
 * Every body cell on screen, across whichever surfaces rendered.
 *
 * Found by TEXT rather than by position in the row. The span order is an
 * implementation detail — an index picks up the title the moment a rail or an
 * icon moves — and that failure looks like a type regression rather than a
 * broken query.
 */
function bodyType(): { fontSize: string; lineHeight: string }[] {
  const bodies = new Set(notificationsFor('xcel', 'unread').map((n) => n.body))
  return Array.from(document.querySelectorAll<HTMLElement>('.cre-notification-row span'))
    .filter((el) => bodies.has(el.textContent ?? ''))
    .map((el) => ({ fontSize: el.style.fontSize, lineHeight: el.style.lineHeight }))
}

/**
 * Every body cell inside ONE surface, as the browser will read it. Scoped,
 * unlike `bodyType` above, because the clamp is the one thing the two
 * surfaces are supposed to disagree about.
 */
function bodiesIn(root: HTMLElement): { display: string; clamp: string }[] {
  const bodies = new Set(notificationsFor('xcel', 'unread').map((n) => n.body))
  return Array.from(root.querySelectorAll<HTMLElement>('.cre-notification-row span'))
    .filter((el) => bodies.has(el.textContent ?? ''))
    .map((el) => ({
      display: el.style.display,
      clamp: el.style.getPropertyValue('-webkit-line-clamp'),
    }))
}

/** Every action link on screen. Found by its class, which is what colours it. */
function actionType(): string[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>('.cre-notification-row .cre-alert-action'),
  ).map((el) => el.style.fontSize)
}

function renderWith(ui: React.ReactNode) {
  return render(
    <MemoryRouter>
      <AccountProvider>
        <FeatureFlagProvider>
          <NotificationsProvider>{ui}</NotificationsProvider>
        </FeatureFlagProvider>
      </AccountProvider>
    </MemoryRouter>,
  )
}

function renderMenu() {
  return renderWith(<NotificationsMenu />)
}

/** Both surfaces at once — how the app mounts them (bell in `Header`, page in
 *  the shell's `<Outlet />`, one provider above both). */
function renderBoth() {
  return renderWith(
    <>
      <NotificationsMenu />
      <NotificationsPanel />
    </>,
  )
}

const bell = () => screen.getByRole('button', { name: /^Notifications —/ })
const panel = () => screen.getByRole('dialog', { name: 'Notifications' })

beforeEach(() => {
  window.localStorage.clear()
})

describe('the header bell', () => {
  it('counts UNREAD, not total — and says the number out loud', async () => {
    // The badge is a coloured pill with a digit in it; the count has to reach
    // a screen reader some other way, and the accessible name is that way.
    seedState('unread')
    renderMenu()
    const items = notificationsFor('xcel', 'unread')
    expect(items.length).toBeGreaterThan(unreadCount(items))
    expect(bell()).toHaveAccessibleName(`Notifications — ${unreadCount(items)} unread`)
  })

  it('drops the badge entirely once nothing is unread', () => {
    seedState('all-read')
    renderMenu()
    expect(bell()).toHaveAccessibleName('Notifications — none unread')
  })

  it('caps the badge rather than growing the pill', () => {
    expect(unreadBadgeLabel(UNREAD_BADGE_CAP)).toBe(String(UNREAD_BADGE_CAP))
    expect(unreadBadgeLabel(UNREAD_BADGE_CAP + 1)).toBe(`${UNREAD_BADGE_CAP}+`)
    expect(unreadBadgeLabel(400)).toBe(`${UNREAD_BADGE_CAP}+`)
  })
})

describe('opening the panel', () => {
  it('does NOT mark everything read', async () => {
    // The shortcut every notification centre reaches for, and the one that
    // destroys its only real job: coming back to something later. Guarding it
    // here because it is a one-line change to "fix" and nothing else would
    // notice.
    seedState('unread')
    renderMenu()
    const before = bell().getAttribute('aria-label')
    await userEvent.click(bell())
    expect(panel()).toBeInTheDocument()
    expect(bell()).toHaveAttribute('aria-label', before)
  })

  it('marks one row read on click, and only that row', async () => {
    /* Seeded WITH the certificates (2026-12-09). The MVP feed holds a single
       unread row without them, and "only that row" needs others left standing
       to mean anything. */
    seedCertificates('unread')
    renderMenu()
    const unreadBefore = unreadCount(notificationsFor('xcel', 'unread', true))
    await userEvent.click(bell())
    /* An href-less row is the button — clicking it marks read without
       navigating, which is what makes this assertable. It was the instructor
       reply until 2026-12-09, when the feed was scoped to the MVP set; the
       extension row is the unread, inert one now. */
    await userEvent.click(screen.getByRole('button', { name: /^Success: More time/ }))
    expect(bell()).toHaveAccessibleName(`Notifications — ${unreadBefore - 1} unread`)
  })

  it('clears the badge on Mark all read, and hides the control once there is nothing to clear', async () => {
    seedState('unread')
    renderMenu()
    await userEvent.click(bell())
    await userEvent.click(within(panel()).getByRole('button', { name: /Mark all read/ }))
    expect(bell()).toHaveAccessibleName('Notifications — none unread')
    expect(within(panel()).queryByRole('button', { name: /Mark all read/ })).toBeNull()
  })
})

describe('the rows', () => {
  it('announce the tone in WORDS, never in colour alone', async () => {
    seedState('unread')
    renderMenu()
    await userEvent.click(bell())
    // Every tone word in the map that this fixture uses must reach the label.
    const used = new Set(notificationsFor('xcel', 'unread').map((n) => n.tone))
    for (const tone of used) {
      const word = ALERT_TONES[tone as AlertTone].label
      expect(
        within(panel()).getAllByLabelText(new RegExp(`^${word}:`)).length,
      ).toBeGreaterThan(0)
    }
  })

  it('says "Unread" in the label, so the tint and the type weight are not the only signal', async () => {
    seedState('unread')
    renderMenu()
    await userEvent.click(bell())
    const unread = unreadCount(notificationsFor('xcel', 'unread'))
    expect(within(panel()).getAllByLabelText(/Unread\.$/)).toHaveLength(unread)
  })

  it('links go somewhere in-app — a notification never leaves for a marketing site', () => {
    // The rule the Resources page had to learn the hard way, applied on the
    // way IN this time: every href is confirmed rather than plausible. A
    // notification claims to be about YOUR account, so an outbound link is a
    // category error as well as a possible 404.
    for (const n of notificationsFor('xcel', 'unread')) {
      if (!n.href) continue
      expect(n.href.startsWith('/')).toBe(true)
    }
  })
})

describe('the empty state', () => {
  it('renders instead of an empty list, and KEEPS the way out', async () => {
    // A route that appears and disappears is one the learner cannot learn —
    // the same call "View all" made on the Today's Tasks card.
    seedState('empty')
    renderMenu()
    await userEvent.click(bell())
    expect(within(panel()).getByText(/all caught up/i)).toBeInTheDocument()
    expect(within(panel()).queryByRole('listitem')).toBeNull()
    expect(within(panel()).getByRole('link', { name: /View all/ })).toBeInTheDocument()
  })
})

describe('formatAge', () => {
  it('stays coarse — the learner is sorting on today / not today / a while back', () => {
    expect(formatAge(0.2)).toBe('Just now')
    expect(formatAge(5)).toBe('5h ago')
    expect(formatAge(26)).toBe('Yesterday')
    expect(formatAge(74)).toBe('3 days ago')
    // Past a week it becomes a date rather than an ever-growing day count.
    expect(formatAge(24 * 9)).toMatch(/^[A-Z][a-z]{2} \d{1,2}$/)
  })
})

describe('the theme-aware action colour', () => {
  /**
   * The bug this guards was invisible to every other check: `--color-action`
   * is XCEL's Brick #9A1B1E, correct as a FILL behind white and **2.05:1** as
   * TEXT on the dark shell. tsc was clean, the component rendered, and only
   * measuring the dark theme in a browser caught it — the same shape of miss
   * as `ProgressBar` rendering at zero height with `height: 8px` still on it.
   *
   * The fix is a class (`.cre-alert-action`) whose colour swaps under
   * `[data-theme='dark']`. jsdom loads no stylesheet, so what is assertable
   * here is the wiring: the class is on, and no inline `color` is fighting
   * it. An inline colour would win the cascade and silently restore the bug.
   */
  it('routes every action-coloured label through the class, with no inline colour to override it', async () => {
    seedState('unread')
    renderMenu()
    await userEvent.click(bell())
    const p = panel()
    const actionish = [
      within(p).getByRole('button', { name: /Mark all read/ }),
      within(p).getByRole('link', { name: /View all/ }),
    ]
    for (const el of actionish) {
      expect(el).toHaveClass('cre-alert-action')
      expect(el.style.color).toBe('')
    }
    // The row's own affordance text ("Open Study Plan →") is the third one.
    const rowAction = p.querySelector('span.cre-alert-action')
    expect(rowAction).not.toBeNull()
    expect((rowAction as HTMLElement).style.color).toBe('')
  })
})

describe('the bell and the full list are two views of ONE list', () => {
  /**
   * The reason `NotificationsContext` exists. Read state started as
   * `useState` inside the bell, which was correct while the bell was the only
   * surface — and became a fork the moment "View all" opened a second one:
   * clear a row in the bell, open the page, and it is unread again, with the
   * badge already down. The two would actively contradict each other.
   *
   * Asserted in BOTH directions, because a one-way check passes just as
   * happily when the page writes to a copy nobody reads.
   */
  it('marking read in the bell clears it on the page too', async () => {
    seedState('unread')
    renderBoth()
    await userEvent.click(bell())
    // Scoped to the bell's panel. Unscoped this matches the page's copy of
    // the same row too — the same ambiguity that made the Readiness chapter
    // and topic columns need `role="group"` labels.
    await userEvent.click(within(panel()).getByRole('button', { name: /^Success: More time/ }))
    const list = screen.getByRole('region', { name: 'Your notifications' })
    expect(within(list).queryByLabelText(/^Success: More time.*Unread\.$/)).toBeNull()
  })

  it('Mark all read on the PAGE clears the bell’s badge', async () => {
    seedState('unread')
    renderBoth()
    const list = screen.getByRole('region', { name: 'Your notifications' })
    await userEvent.click(within(list).getByRole('button', { name: /Mark all read/ }))
    expect(bell()).toHaveAccessibleName('Notifications — none unread')
  })

  it('renders the SAME row component on both, so they cannot drift apart', async () => {
    // Not "both show eight things" — a lookalike row passes that. The rows
    // are one component, which is what the Jump Back In card had to learn
    // when its bespoke rows became the Study Plan's real `TaskRow`.
    seedState('unread')
    renderBoth()
    await userEvent.click(bell())
    const rows = document.querySelectorAll('.cre-notification-row')
    const items = notificationsFor('xcel', 'unread')
    expect(rows).toHaveLength(items.length * 2)
  })

  it('— AND ONE TYPE SCALE — the smaller type moves BOTH surfaces or neither', async () => {
    /* `notification-body-type`, 2026-12-04: the body drops from 13/19 to
       12/17. The flag is read INSIDE `NotificationRow` rather than passed by
       the three call sites, and this is why — a per-call-site prop is how the
       bell and the full page start to differ, which is the drift this
       component was extracted to prevent. Both panels are on screen here, so
       a one-sided change fails. */
    seedState('unread', { 'notification-row-type': { enabled: true } })
    renderBoth()
    await userEvent.click(bell())
    const cells = bodyType()
    expect(cells.length).toBeGreaterThan(1)
    for (const cell of cells) {
      expect(cell.fontSize).toBe('12px')
      expect(cell.lineHeight).toBe('17px')
    }
    /* ⚠ AND THE ACTION LINK WITH IT. It sat at 13 for one build, which left
       the row's one affordance larger than the body explaining it. The link
       is told apart by weight and colour now, not by size — so if a later
       change puts it back above the body, this is where that shows up. */
    const links = actionType()
    expect(links.length).toBeGreaterThan(1)
    for (const size of links) expect(size).toBe('12px')
  })

  it('— BUT THE CLAMP IS PER SURFACE: one line in the panel, the whole body on the page', async () => {
    /* `notification-row-clamp`, 2026-12-04. The cap put five rows in the bell
       and five of these rows did not fit, so the panel's body is held to one
       line. This is the ONE thing `size` decides about content rather than
       padding, and it is deliberate: the bell previews a feed, the page is
       the feed. Both surfaces are on screen here, so a clamp that leaked onto
       the page — or never reached the panel — fails. */
    seedState('unread')
    renderBoth()
    await userEvent.click(bell())
    const inPanel = bodiesIn(panel())
    const onPage = bodiesIn(screen.getByRole('region', { name: 'Your notifications' }))
    expect(inPanel.length).toBeGreaterThan(1)
    expect(onPage).toHaveLength(inPanel.length)
    for (const body of inPanel) {
      expect(body.display).toBe('-webkit-box')
      expect(body.clamp).toBe('1')
    }
    for (const body of onPage) {
      expect(body.display).toBe('block')
      expect(body.clamp).toBe('')
    }
  })

  /* THREE CASES STOOD HERE UNTIL THE SHIP OF 2026-12-09, and all three drove
     an arm that no longer exists: main's 13/19 body with the type flag off,
     the whole body with the clamp off, and the two of them off together to
     prove neither required the other. Both flags were retired at the flag
     review — decided, on, nothing left to compare — so the seeds became
     no-ops and the assertions failed against the row they had chosen. The
     numbers they protected are in the Archive row
     `notification-row-the-larger-type`, which names the styles to put back.
     What replaces them is below: not the arms, but the fact that there are
     no longer any arms. */
  it('has no flag left to switch — the row IS 12/17, clamped in the panel only', async () => {
    seedState('unread')
    renderBoth()
    await userEvent.click(bell())

    /* ⚠ READ FROM THE CATALOG, NOT FROM A SEED. A retired flag whose key
       creeps back into `FEATURE_FLAGS` is the failure this guards: the row
       would start answering to a switch again, and every case below would
       still pass because they all seed nothing. */
    for (const key of ['notification-row-type', 'notification-row-clamp']) {
      expect(
        FEATURE_FLAGS.find((f) => f.key === key),
        `${key} is back in the catalog — retired 2026-12-09`,
      ).toBeUndefined()
    }

    // The winning numbers, on both surfaces, with no seed asking for them.
    const cells = bodyType()
    expect(cells.length).toBeGreaterThan(1)
    for (const cell of cells) {
      expect(cell.fontSize).toBe('12px')
      expect(cell.lineHeight).toBe('17px')
    }
    for (const size of actionType()) expect(size).toBe('12px')

    /* And the one distinction the retirement KEPT: `size === 'compact'` still
       decides the clamp, so the bell previews and the page tells. That is a
       prop, not a flag, and it survives. */
    for (const body of bodiesIn(panel())) expect(body.clamp).toBe('1')
    for (const body of bodiesIn(screen.getByRole('region', { name: 'Your notifications' }))) {
      expect(body.clamp).toBe('')
    }
  })
})

describe('the full list page', () => {
  it('counts the whole list and the unread separately', () => {
    seedState('unread')
    renderWith(<NotificationsPanel />)
    const items = notificationsFor('xcel', 'unread')
    expect(
      screen.getByText(`${items.length} total · ${unreadCount(items)} unread`),
    ).toBeInTheDocument()
  })

  it('shows the empty state rather than a bare heading over nothing', () => {
    seedState('empty')
    renderWith(<NotificationsPanel />)
    expect(screen.getByText('Nothing yet')).toBeInTheDocument()
    expect(screen.getByText(/all caught up/i)).toBeInTheDocument()
  })
})

describe('notification preferences', () => {
  const openPrefs = async () => {
    await userEvent.click(screen.getByRole('button', { name: /^Preferences$/ }))
    return screen.getByRole('dialog', { name: /Notification preferences/i })
  }

  it('a category is NOT a tone — two categories share one tone, which is why the axis is separate', () => {
    /* "3 tasks are overdue" and "your licence renews in 45 days" are both
       `warning`, and muting the first while keeping the second is the entire
       point of the sheet. If the preferences ever key on tone instead, this
       fails — which is the moment to notice.

       ⚠ READ ACROSS BOTH LISTS SINCE 2026-12-09. The MVP feed is `licence`
       end to end, so the shipped rows alone can no longer show two categories
       sharing a tone. The claim is about the data model, not about which
       rows are in scope this week, so the follow-up rows count here. */
    const items = [...notificationsFor('xcel', 'unread', true), ...FOLLOW_UP_NOTIFICATIONS]
    const warnings = items.filter((n) => n.tone === 'warning')
    expect(new Set(warnings.map((n) => n.category)).size).toBeGreaterThan(1)
  })

  it('opens from the header, beside Mark all read', async () => {
    seedState('unread')
    renderWith(<NotificationsPanel />)
    const dialog = await openPrefs()
    for (const c of NOTIFICATION_CATEGORIES) {
      expect(within(dialog).getByRole('region', { name: c.label })).toBeInTheDocument()
    }
    // Two channels per category, no third. Frequency is deliberately absent.
    expect(within(dialog).getAllByRole('switch')).toHaveLength(
      NOTIFICATION_CATEGORIES.length * 2,
    )
  })

  it('stays available at zero unread, when Mark all read has gone', async () => {
    // "Turn this off" is a thing a learner wants precisely when the list is
    // quiet, so this control does not come and go with the unread count.
    seedState('all-read')
    renderWith(<NotificationsPanel />)
    expect(screen.queryByRole('button', { name: /Mark all read/ })).toBeNull()
    expect(screen.getByRole('button', { name: /^Preferences$/ })).toBeInTheDocument()
  })

  /* MUTING, AFTER THE MVP SCOPE (2026-12-09). These two were driven through
     the rendered sheet — mute Offers, watch the promo leave; mute Study plan,
     watch the overdue row leave and come back unread. Neither category has a
     row any more, and the one category that does, `licence`, is the one whose
     in-app switch is LOCKED. So there is no mute a reviewer can perform on
     the shipped feed that removes anything, and the rendered form of this
     claim cannot be written at all.

     It is tested at `visibleNotifications` instead, which is the function the
     page and the bell both filter through, over the rows that left. The last
     case below holds the consequence itself, so that the day a follow-up row
     comes back these can go back to being driven through the sheet. */
  it('muting a category really removes it — the filter both surfaces share', () => {
    // The whole justification for shipping these switches. A toggle that
    // controls nothing is the Membership Plan card's defect, which is why the
    // card that stood here first said "not designed yet" instead.
    const items = [...notificationsFor('xcel', 'unread', true), ...FOLLOW_UP_NOTIFICATIONS]
    const before = visibleNotifications(items, defaultNotificationPrefs())
    expect(before.some((n) => n.category === 'offers')).toBe(true)
    const muted = { ...defaultNotificationPrefs(), offers: { 'in-app': false, email: true } }
    const after = visibleNotifications(items, muted)
    expect(after.length).toBeLessThan(before.length)
    expect(after.some((n) => n.category === 'offers')).toBe(false)
  })

  it('muting does not mark anything read — unmuting brings it back as it was', () => {
    const items = [...notificationsFor('xcel', 'unread', true), ...FOLLOW_UP_NOTIFICATIONS]
    const overdue = () => items.find((n) => n.id === 'tasks-overdue')
    expect(overdue()?.read).toBe(false)
    const muted = { ...defaultNotificationPrefs(), 'study-plan': { 'in-app': false, email: true } }
    expect(visibleNotifications(items, muted).some((n) => n.id === 'tasks-overdue')).toBe(false)
    // Unmuted, the row is the same object it always was — still unread.
    const back = visibleNotifications(items, defaultNotificationPrefs())
    expect(back.find((n) => n.id === 'tasks-overdue')?.read).toBe(false)
  })

  it('leaves the shipped feed with no mute a reviewer can perform', async () => {
    /* The consequence of the MVP scope, pinned so it is a decision rather
       than a surprise: every row in the feed is `licence`, and `licence` is
       required in app. Restoring any follow-up row gives the sheet something
       to do again — and should turn the two cases above back into rendered
       ones. */
    seedState('unread')
    renderBoth()
    const before = document.querySelectorAll('.cre-notification-row').length
    expect(before).toBeGreaterThan(0)
    const categories = new Set(notificationsFor('xcel', 'unread', true).map((n) => n.category))
    expect([...categories]).toEqual(['licence'])
    const dialog = await openPrefs()
    const licence = within(dialog).getByRole('region', { name: 'Licence & renewals' })
    expect(within(licence).getByRole('switch', { name: /Show in the app/ })).toBeDisabled()
  })

  it('says on the page that the list is filtered', async () => {
    // A filtered list that looks identical to an unfiltered one is how "where
    // did my notification go" happens. The answer is on screen, not behind
    // the sheet that caused it.
    seedState('unread')
    renderWith(<NotificationsPanel />)
    const dialog = await openPrefs()
    const offers = within(dialog).getByRole('region', { name: 'Offers & promotions' })
    await userEvent.click(within(offers).getByRole('switch', { name: /Show in the app/ }))
    expect(screen.getByText(/1 category hidden/)).toBeInTheDocument()
  })

  it('locks the licence row in-app but NOT its email — the refusal is about the fact, not the channel', async () => {
    seedState('unread')
    renderBoth()
    const dialog = await openPrefs()
    const licence = within(dialog).getByRole('region', { name: 'Licence & renewals' })
    const inApp = within(licence).getByRole('switch', { name: /Show in the app/ })
    const email = within(licence).getByRole('switch', { name: /Email me/ })
    expect(inApp).toBeDisabled()
    expect(inApp).toBeChecked()
    expect(email).toBeEnabled()
    // The reason is stated rather than left as a dead control.
    expect(within(licence).getByText(/lapsed\s+licence/i)).toBeInTheDocument()
    // And turning the email off does not remove it from the feed.
    await userEvent.click(email)
    // A licence row that is still in the feed — the renewal this line used to
    // name went to `FOLLOW_UP_NOTIFICATIONS` on 2026-12-09.
    expect(screen.getAllByLabelText(/More time on Florida Life and Health/).length).toBeGreaterThan(0)
  })

  it('offers no frequency control — a digest is a delivery system, not a switch', async () => {
    // Recorded here rather than in the sheet's own copy. A sheet that spends
    // its last paragraph explaining what it does not do reads as unfinished;
    // this is the place that argument belongs.
    seedState('unread')
    renderWith(<NotificationsPanel />)
    const dialog = await openPrefs()
    expect(within(dialog).queryByRole('combobox')).toBeNull()
    expect(within(dialog).queryByRole('radiogroup')).toBeNull()
  })
})

/**
 * THE CERTIFICATE NOTIFICATIONS, THROUGH THE UI (2026-12-03).
 *
 * `CertificateNotifications.test.ts` pins the DATA — that the copy's "22 days"
 * and "12/20/2025" are the figures the transcript model derives. This is the
 * other half: that the three actually reach the bell when the flag is on, and
 * that the badge moves with them. The suite above stays pinned OFF, so these
 * are the only tests here that know the flag exists.
 */
describe('the certificate notifications in the bell', () => {
  it('reaches the feed and takes the badge from 1 to 3', async () => {
    seedCertificates('unread')
    renderMenu()
    /* Georgia and Ohio are unread; Indiana lapsed in December and is not.
       The 1 it starts from is the extension row — the only unread row the
       MVP feed holds without this flag (2026-12-09). */
    expect(bell()).toHaveAccessibleName('Notifications — 3 unread')
    await userEvent.click(bell())
    expect(within(panel()).getByLabelText(/Georgia certificate is waiting/)).toBeInTheDocument()
    expect(within(panel()).getByLabelText(/Ohio certificate expires in 22 days/)).toBeInTheDocument()
    expect(within(panel()).getByLabelText(/Indiana certificate has expired/)).toBeInTheDocument()
  })

  it('off, the bell is exactly what main ships', async () => {
    seedState('unread')
    renderMenu()
    expect(bell()).toHaveAccessibleName('Notifications — 1 unread')
    await userEvent.click(bell())
    expect(within(panel()).queryByLabelText(/Georgia certificate/)).toBeNull()
  })

  it('lands on the Certificates & Transcript page, not off-site', async () => {
    seedCertificates('unread')
    renderMenu()
    await userEvent.click(bell())
    const row = within(panel()).getByLabelText(/Georgia certificate is waiting/)
    expect(row).toHaveAttribute('href', '/dashboard-rebrand?section=certificates')
  })

  it('survives muting every category a learner is allowed to mute', async () => {
    // All three are `licence`, which is `requiredInApp` — the one category the
    // product overrules the switch on, because a missed renewal is a
    // real-world problem. Muting everything else must not take them away.
    seedCertificates('unread')
    renderWith(<NotificationsPanel />)
    await userEvent.click(screen.getByRole('button', { name: /^Preferences$/ }))
    const dialog = screen.getByRole('dialog', { name: /Notification preferences/i })
    for (const c of NOTIFICATION_CATEGORIES) {
      if (c.requiredInApp) continue
      const region = within(dialog).getByRole('region', { name: c.label })
      await userEvent.click(within(region).getByRole('switch', { name: /Show in the app/ }))
    }
    expect(screen.getAllByLabelText(/Ohio certificate expires/).length).toBeGreaterThan(0)
  })
})
