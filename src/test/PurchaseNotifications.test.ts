import { describe, expect, it } from 'vitest'
import {
  PURCHASE_NOTIFICATION_IDS,
  placedOrders,
  purchaseNotifications,
} from '@/data/purchaseNotifications'
import { purchasesFor, formatMoney } from '@/data/purchasesFixtures'
import { myCoursesFor } from '@/data/myCoursesFixtures'
import {
  NOTIFICATIONS_NOW,
  NOTIFICATION_CATEGORIES,
  defaultNotificationPrefs,
} from '@/data/notificationsFixtures'

/**
 * ORDERS AND REFUNDS IN THE BELL — 2026-12-03, `purchase-notifications`.
 *
 * The fourth gap. What is pinned here is the three things that would quietly
 * go wrong:
 *
 *   1. **Every figure comes off the receipt.** The row must not carry a
 *      number of its own — change a price in the catalog and the row has to
 *      move with the receipt card or the two are lying to each other.
 *   2. **No order is dated ahead of the feed's anchor, and the guard that
 *      would catch one still works.** Building this found an order dated four
 *      months into the future; it was fixed at the source on 2026-12-04 and
 *      the guard stayed. Both halves are pinned, because a guard nothing
 *      exercises rots and a fixture nothing checks drifts back.
 *   3. **The sixth category exists and reaches the preferences.** A category
 *      that the sheet does not list is a switch a learner cannot find.
 */
describe('the figures are the receipt’s own', () => {
  it('carries the order number and the total exactly as the receipt prints them', () => {
    const [receipt] = purchaseNotifications('xcel')
    const order = purchasesFor('xcel').find((r) => r.orderNumber === 'XCL-2026-0913')
    expect(order).toBeTruthy()
    expect(receipt.title).toContain(order!.orderNumber)
    /* ⚠ THROUGH `formatMoney`, not a hand-typed string. "$72.76" written here
       would pass today and survive a catalog edit that moved the receipt. */
    expect(receipt.title).toContain(formatMoney(order!.total))
  })

  it('states a refund as a positive amount, because "-$89.00 refunded" reads as a charge', () => {
    const refund = purchaseNotifications('xcel').find((n) => n.id === PURCHASE_NOTIFICATION_IDS.refund)
    expect(refund).toBeTruthy()
    const order = purchasesFor('xcel').find((r) => r.kind === 'refund')
    expect(refund!.title).toBe(`Refund issued — ${formatMoney(Math.abs(order!.total))}`)
    expect(refund!.title).not.toContain('-$')
    /* Money coming back is good news, and it is the event a learner chases. */
    expect(refund!.tone).toBe('success')
  })

  it('counts the bundled lines rather than listing them', () => {
    /* The founding order has four included items under one priced package.
       A row that named all five would be a receipt, not a notification. */
    const every = purchaseNotifications('xcel', true)
    const founding = every.find((n) => n.id === 'purchase-order-xcel-ord-0671')
    expect(founding).toBeTruthy()
    expect(founding!.body).toContain('Life & Health Premier Package')
    expect(founding!.body).toContain('3 included items')
    expect(founding!.body).toContain('1 other item')
  })
})

describe('an order from the future would be refused, and none is', () => {
  it('— THE FIXTURE SIDE — dates every order at or before the feed’s anchor', () => {
    /* ⚠ THIS IS THE TEST THE 2026-12-04 FIX LEFT BEHIND, and the one that
       matters: an order dated after today is a receipt for something that has
       not been bought. It was true of `XCL-2025-0418` — then
       `XCL-2026-1042`, dated 14 September 2026 — and nothing caught it,
       because the only surfaces reading these dates were a month heading and
       a card that printed whatever it was given. */
    for (const order of purchasesFor('xcel')) {
      expect(new Date(`${order.orderDate}T12:00:00`).getTime()).toBeLessThanOrEqual(
        NOTIFICATIONS_NOW.getTime(),
      )
    }
  })

  it('— AND THE ORDER SITS BEFORE THE COURSE IT PAYS FOR', () => {
    /* The half a date comparison against `now` cannot see. The P&C order buys
       the Property & Casualty Pre-License Course, which is enrolled
       2025-10-20; the receipt must not be dated after the enrolment it
       explains. Pinned against the course fixture rather than a literal, so
       moving the enrolment fails here rather than silently re-opening it. */
    const order = purchasesFor('xcel').find((r) => r.orderNumber === 'XCL-2025-0418')
    expect(order).toBeTruthy()
    const course = myCoursesFor('xcel').find((c) => c.id === 'mc-xcel-pc-prelicense-lapsed')
    expect(course).toBeTruthy()
    expect(order!.orderDate <= course!.enrolledAt).toBe(true)
  })

  it('— THE GUARD SIDE — still drops anything dated after the day it is given', () => {
    /* The rule outlived the row that found it. `all-orders` does NOT relax
       it: a row four months ahead would carry a negative age and sort above
       every real event, which is a broken list rather than a fuller one. */
    const beforeTheNewest = new Date(2026, 2, 1) // 1 March 2026
    expect(placedOrders('xcel', beforeTheNewest)).toHaveLength(3)
    for (const every of [false, true]) {
      const bodies = purchaseNotifications('xcel', every, beforeTheNewest)
        .map((n) => n.body)
        .join(' ')
      expect(bodies).not.toContain('04/02/2026')
    }
  })

  it('places all four orders on the day the product believes it is', () => {
    expect(purchasesFor('xcel')).toHaveLength(4)
    expect(placedOrders('xcel')).toHaveLength(4)
  })
})

describe('two rows by default, every placed order on review', () => {
  it('is the newest order and the newest refund, in that order', () => {
    const rows = purchaseNotifications('xcel')
    expect(rows.map((n) => n.id)).toEqual([
      PURCHASE_NOTIFICATION_IDS.receipt,
      PURCHASE_NOTIFICATION_IDS.refund,
    ])
  })

  it('leaves the founding purchase silent — it is the one she remembers', () => {
    const bodies = purchaseNotifications('xcel').map((n) => n.body).join(' ')
    expect(bodies).not.toContain('Life & Health Premier Package')
  })

  it('shows all four on the review arm, with ids that cannot collide', () => {
    const every = purchaseNotifications('xcel', true)
    expect(every).toHaveLength(4)
    expect(new Set(every.map((n) => n.id)).size).toBe(4)
  })

  it('is empty when nothing has been ordered yet', () => {
    /* \u26a0 NOT "another brand" \u2014 `Brand` is a one-member union here, so
       the no-data case is reached by the clock instead: a day before the
       earliest order, which since 2026-12-04 is October 2025. An empty list is the correct answer, and the merge in
       `NotificationsContext` returns the authored feed untouched. */
    const beforeTheFirst = new Date(2025, 8, 1) // 1 September 2025
    expect(purchaseNotifications('xcel', false, beforeTheFirst)).toEqual([])
    expect(purchaseNotifications('xcel', true, beforeTheFirst)).toEqual([])
  })
})

describe('what the rows are, and are not', () => {
  it('is the account axis, not the offers one', () => {
    /* ⚠ THE DISTINCTION THE SIXTH CATEGORY EXISTS FOR. A promotion is
       somebody selling to you; a receipt is a record of what you already
       bought. Muting the first must not lose the second. */
    for (const n of purchaseNotifications('xcel', true)) {
      expect(n.category).toBe('purchases')
    }
  })

  it('is read on the default day, and says so rather than badging a two-month-old receipt', () => {
    /* The newest order a learner has actually placed is thirty-nine days old.
       An unread badge that will not clear until somebody opens it is a worse
       lie than a quiet feed. */
    for (const n of purchaseNotifications('xcel')) {
      expect(n.read).toBe(true)
    }
  })

  it('marks both as events that also toast — the clearest case in the feed', () => {
    for (const n of purchaseNotifications('xcel')) {
      expect(n.raisesToast).toBe(true)
    }
  })

  it('keeps its destination, which the bell follows only with bell-receipt-travels on', () => {
    /* ⚠ THE ROW CARRIES AN `href` AND THE PANEL IGNORES IT. The dead-link
       rule (2026-12-03) lets only View Certificate and Purchase Extension
       travel out of the bell, so `AtlasNotificationsMenu` drops this one —
       unless `bell-receipt-travels` is on (2026-12-15, the third door).
       The full Notifications page is not behind that rule and uses it. The
       two live in different places on purpose; `AtlasNotificationsMenu.test`
       pins the stripping. */
    for (const n of purchaseNotifications('xcel')) {
      expect(n.href).toBe('/dashboard-rebrand?section=purchases')
      expect(n.actionLabel).toBe('View receipt')
    }
  })
})

describe('the sixth category reaches the preferences', () => {
  it('is listed in the sheet, beside licence rather than beside offers', () => {
    const ids = NOTIFICATION_CATEGORIES.map((c) => c.id)
    expect(ids).toContain('purchases')
    expect(ids.indexOf('purchases')).toBe(ids.indexOf('licence') + 1)
    /* Offers stays last — the one most people open the sheet looking for. */
    expect(ids[ids.length - 1]).toBe('offers')
  })

  it('is switchable on both channels, unlike licence', () => {
    const purchases = NOTIFICATION_CATEGORIES.find((c) => c.id === 'purchases')
    /* The record does not depend on the notification: every order is on My
       Purchases whether or not the bell mentioned it. `licence` is locked
       because a missed renewal has a consequence nothing else can undo. */
    expect(purchases!.requiredInApp).toBeUndefined()
    expect(NOTIFICATION_CATEGORIES.find((c) => c.id === 'licence')!.requiredInApp).toBe(true)
  })

  it('arrives on by default, like the other five', () => {
    expect(defaultNotificationPrefs().purchases).toEqual({ 'in-app': true, email: true })
  })
})
