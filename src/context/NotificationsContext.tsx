import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useAccount } from '@/context/AccountContext'
import { useFeatureFlag } from '@/context/FeatureFlagContext'
import {
  defaultNotificationPrefs,
  notificationsFor,
  unreadCount,
  visibleNotifications,
  type Notification,
  type NotificationCategory,
  type NotificationChannel,
  type NotificationPrefs,
  type NotificationState,
} from '@/data/notificationsFixtures'
import { allRungsDay, courseExpiryNotifications } from '@/data/courseExpiryNotifications'
import { affidavitNotifications } from '@/data/affidavitNotifications'
import { purchaseNotifications } from '@/data/purchaseNotifications'
import { surveyNotifications } from '@/data/surveyNotifications'
import { feedbackSurveyNotifications } from '@/data/feedbackSurveyNotifications'
import { scheduledReminders } from '@/data/scheduledReminders'
import {
  actionNeededNotifications,
  complianceMessageNotification,
  completionReversedNotification,
  courseCompleteNotifications,
  type ActionNeededCase,
} from '@/data/prdEventNotifications'

/**
 * Read state for the notification centre, lifted so its TWO surfaces cannot
 * disagree:
 *
 *   1. [`NotificationsMenu`](../components/notifications/NotificationsMenu.tsx)
 *      — the header bell's panel.
 *   2. [`NotificationsPanel`](../components/notifications/NotificationsPanel.tsx)
 *      — the full list at `?section=notifications`.
 *
 * It started as `useState` inside the bell, which was fine while the bell was
 * the only surface. The moment "View all" opened a second one, that state
 * became a fork: clear a notification in the bell, open the page, and it is
 * unread again — with the badge already down, so the two actively contradict
 * each other. Same class of drift `useCeStudyPlanEnabled` exists to prevent
 * between the Jump Back In card and the Study Plan page.
 *
 * **Deliberately not persisted.** A demo that remembers you cleared the badge
 * shows an empty bell to the next reviewer, with nothing in the repo to
 * explain it — the same trap `cgp.featureFlags.customDefaults` sets for the
 * demo rail. Read state resets on reload, and on a change of demo state, so
 * the control actually re-demos.
 */
type NotificationsValue = {
  /** The feed AS FILTERED by the in-app preferences — what both surfaces show. */
  items: Notification[]
  unread: number
  markRead: (id: string) => void
  markAllRead: () => void
  prefs: NotificationPrefs
  setPref: (
    category: NotificationCategory,
    channel: NotificationChannel,
    on: boolean,
  ) => void
  /** How many categories are muted in-app — the sheet's entry point shows it,
   *  so a learner can tell the list is filtered without opening the sheet. A
   *  filtered list that looks identical to an unfiltered one is how "where did
   *  my notification go" happens. */
  mutedCount: number
}

const Ctx = createContext<NotificationsValue | null>(null)

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { brand } = useAccount()
  const state = (useFeatureFlag('notification-state').variant ??
    'unread') as NotificationState
  /* The course-expiry rows are DERIVED rather than authored — see
     `courseExpiryNotifications`. They are merged here, at the call site,
     rather than inside `notificationsFor`, so the authored list stays a plain
     data file that nothing has to run to read. Merged by age, because a feed
     sorted by where its rows came from is not a feed. */
  const expiryFlag = useFeatureFlag('course-expiry-notifications')
  const withExpiry = expiryFlag.enabled
  /* The review arm. It advances the clock for THIS LIST ONLY so all three
     rungs can be seen at once — the Demo day control stops short of `urgent`.
     The rows then disagree with the course cards, deliberately and only here. */
  const allRungs = expiryFlag.variant === 'all-rungs'

  /* The withheld certificate. Derived from the affidavit STAGE rather than
     from a date — the one state in the product where the learner owes
     something and is told nowhere. */
  const withAffidavit = useFeatureFlag('affidavit-notifications').enabled
  const journeyOn = useFeatureFlag('atlas-affidavit-journey').enabled
  const affidavitStage = useFeatureFlag('atlas-affidavit-stage').variant

  /* Orders and refunds. The only axis here that is about the ACCOUNT rather
     than the studying, which is why it brought a sixth category with it. */
  const purchaseFlag = useFeatureFlag('purchase-notifications')
  const withPurchases = purchaseFlag.enabled
  const everyOrder = purchaseFlag.variant === 'all-orders'

  /* The optional survey — variation E of the survey's presentation, the one
     that lives only here. See `surveyNotifications`. */
  const surveyRequired = useFeatureFlag('atlas-survey-required').variant === 'required'
  const surveyPresentation = useFeatureFlag('atlas-survey-presentation').variant

  /* The two feedback surveys — partway through, and once the course is done
     (2026-12-10). A different question from the one above: that flag asks
     WHERE the end-of-course survey goes, this asks whether the course asks at
     all, and twice. Where they meet at Complete the row below yields to
     variation E, which is why the presentation is passed into it. */
  const withFeedbackSurveys = useFeatureFlag('feedback-survey-notifications').enabled

  /* The certificate statuses, as a feed. Chosen HERE too, so
     `CERTIFICATE_NOTIFICATIONS` stays a sibling of the eight authored rows
     rather than an edit to them — see the list's own note in the fixtures.
     It is the one merged list that is AUTHORED rather than derived, which is
     why it is passed into `notificationsFor` instead of concatenated below. */
  const withCertificates = useFeatureFlag('transcript-notifications').enabled

  /* THE NOTIFICATIONS PRD, BUILT (2026-12-15). N-15 on the PRD's five steps
     REPLACES the three rungs above when its flag is on; the expiry flag still
     says whether access reminders show at all. N-3 and N-3B come from the same
     replay of the daily check, because they share its one-a-day rule. */
  const prdTiming = useFeatureFlag('access-reminders-prd').enabled
  const withInactivity = useFeatureFlag('inactivity-notifications').enabled
  const withFallingBehind = useFeatureFlag('falling-behind-notifications').enabled
  const withCourseComplete = useFeatureFlag('course-complete-notifications').enabled
  const actionNeeded = useFeatureFlag('action-needed-notifications')
  const withActionNeeded = actionNeeded.enabled
  const actionCase = (actionNeeded.variant ?? 'form') as ActionNeededCase
  const withReversed = useFeatureFlag('completion-reversed-notification').enabled
  const withCompliance = useFeatureFlag('compliance-message-notification').enabled

  const seed = useMemo(() => {
    const authored = notificationsFor(brand, state, withCertificates)
    if (state === 'empty') return authored
    const derived = [
      ...(withExpiry && !prdTiming
        ? courseExpiryNotifications(brand, allRungs ? allRungsDay() : undefined)
        : []),
      ...scheduledReminders(brand, {
        n15: withExpiry && prdTiming,
        inactivity: withInactivity,
        fallingBehind: withFallingBehind,
        today: allRungs ? allRungsDay() : undefined,
      }),
      ...(withCourseComplete ? courseCompleteNotifications(brand, affidavitStage, journeyOn) : []),
      ...(withActionNeeded ? actionNeededNotifications(actionCase) : []),
      ...(withReversed ? completionReversedNotification() : []),
      ...(withCompliance ? complianceMessageNotification() : []),
      ...(withAffidavit ? affidavitNotifications(affidavitStage, journeyOn) : []),
      ...(withPurchases ? purchaseNotifications(brand, everyOrder) : []),
      ...surveyNotifications(affidavitStage, journeyOn, surveyRequired, surveyPresentation),
      ...feedbackSurveyNotifications(affidavitStage, journeyOn, withFeedbackSurveys, surveyPresentation),
    ]
    if (derived.length === 0) return authored
    const merged = [...authored, ...derived].sort((a, b) => a.hoursAgo - b.hoursAgo)
    // `all-read` is applied AFTER the merge: the demo control means "this
    // feed, with the badge cleared", and a derived row that stayed unread
    // through it would leave a badge the control cannot clear.
    return state === 'all-read' ? merged.map((n) => ({ ...n, read: true })) : merged
  }, [brand, state, withCertificates, withExpiry, allRungs, withAffidavit, journeyOn, affidavitStage, withPurchases, everyOrder, surveyRequired, surveyPresentation, withFeedbackSurveys, prdTiming, withInactivity, withFallingBehind, withCourseComplete, withActionNeeded, actionCase, withReversed, withCompliance])

  const [readIds, setReadIds] = useState<Set<string>>(new Set())
  // The flag joins the reset key: turning it on or off changes which rows
  // exist, and read state carried across would mark the new ones read.
  useEffect(
    () => setReadIds(new Set()),
    [state, withCertificates, withExpiry, allRungs, withAffidavit, journeyOn, affidavitStage, withPurchases, everyOrder, surveyRequired, surveyPresentation, withFeedbackSurveys, prdTiming, withInactivity, withFallingBehind, withCourseComplete, withActionNeeded, actionCase, withReversed, withCompliance],
  )

  const [prefs, setPrefs] = useState<NotificationPrefs>(defaultNotificationPrefs)
  // Read through a ref in `markAllRead` so that callback keeps a stable
  // identity — it is passed to two surfaces, and a new function on every
  // preference change would re-render both for nothing.
  const prefsRef = useRef(prefs)
  useEffect(() => {
    prefsRef.current = prefs
  }, [prefs])

  const setPref = useCallback(
    (category: NotificationCategory, channel: NotificationChannel, on: boolean) => {
      setPrefs((prev) => ({ ...prev, [category]: { ...prev[category], [channel]: on } }))
    },
    [],
  )

  // Read state is applied BEFORE the preference filter, so muting a category
  // cannot silently mark its notifications read — unmuting brings them back
  // exactly as they were. The unread count then follows the visible list,
  // because a badge counting things the learner has chosen not to see is a
  // badge that cannot be cleared.
  const items = useMemo(() => {
    const withRead = seed.map((n) => (readIds.has(n.id) ? { ...n, read: true } : n))
    return visibleNotifications(withRead, prefs)
  }, [seed, readIds, prefs])

  const markRead = useCallback((id: string) => {
    setReadIds((prev) => (prev.has(id) ? prev : new Set(prev).add(id)))
  }, [])

  // Clears only what is on screen. "Mark all read" beside a filtered list
  // that silently also cleared the hidden ones would make unmuting a category
  // reveal notifications already marked read — read by a click the learner
  // could not have known applied to them.
  const markAllRead = useCallback(() => {
    setReadIds((prev) => {
      const next = new Set(prev)
      for (const n of visibleNotifications(seed, prefsRef.current)) next.add(n.id)
      return next
    })
  }, [seed])

  const mutedCount = useMemo(
    () => Object.values(prefs).filter((c) => !c['in-app']).length,
    [prefs],
  )

  const value = useMemo(
    () => ({
      items,
      unread: unreadCount(items),
      markRead,
      markAllRead,
      prefs,
      setPref,
      mutedCount,
    }),
    [items, markRead, markAllRead, prefs, setPref, mutedCount],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useNotifications(): NotificationsValue {
  const v = useContext(Ctx)
  if (!v) throw new Error('useNotifications must be used within a NotificationsProvider')
  return v
}
