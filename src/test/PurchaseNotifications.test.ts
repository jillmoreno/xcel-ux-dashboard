import { describe, expect, it } from 'vitest'
import {
  FUTURE_DATED,
  PURCHASE_NOTIFICATION_IDS,
  placedOrders,
  purchaseNotifications,
} from '@/data/purchaseNotifications'
import { purchasesFor, formatMoney } from '@/data/purchasesFixtures'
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
 *   2. **The September order is never reported.** It is dated four months
 *      after the day every other surface believes it is. That is a
 *      disagreement between two fixture files; this feature's job is to
 *      refuse it, not to paper over it with a clamp.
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

describe('the order from the future is refused', () => {
  it('leaves the September order out of the feed, on BOTH arms', () => {
    /* ⚠ THE REVIEW ARM DOES NOT RELAX THIS. `all-orders` shows every order
       that HAPPENED; a row dated four months ahead would carry a negative age
       and sort above everything in the feed, which is a broken list rather
       than a fuller one. */
    for (const every of [false, true]) {
      const titles = purchaseNotifications('xcel', every).map((n) => n.title).join(' ')
      expect(titles).not.toContain(FUTURE_DATED)
    }
  })

  it('and the order really is there, dated after the feed’s anchor', () => {
    /* The skip must be provable, not assumed. If somebody re-dates the
       fixture into the past this test fails and the constant goes with it —
       which is the point: a refusal nobody can explain is worse than none. */
    const future = purchasesFor('xcel').find((r) => r.orderNumber === FUTURE_DATED)
    expect(future).toBeTruthy()
    expect(new Date(`${future!.orderDate}T12:00:00`).getTime()).toBeGreaterThan(NOTIFICATIONS_NOW.getTime())
  })

  it('reports three of the four orders as placed', () => {
    expect(purchasesFor('xcel')).toHaveLength(4)
    expect(placedOrders('xcel')).toHaveLength(3)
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

  it('shows all three on the review arm, with ids that cannot collide', () => {
    const every = purchaseNotifications('xcel', true)
    expect(every).toHaveLength(3)
    expect(new Set(every.map((n) => n.id)).size).toBe(3)
  })

  it('is empty when nothing has been ordered yet', () => {
    /* \u26a0 NOT "another brand" \u2014 `Brand` is a one-member union here, so
       the no-data case is reached by the clock instead: a day before her
       account opened. An empty list is the correct answer, and the merge in
       `NotificationsContext` returns the authored feed untouched. */
    expect(purchaseNotifications('xcel', false, new Date(2026, 0, 1))).toEqual([])
    expect(purchaseNotifications('xcel', true, new Date(2026, 0, 1))).toEqual([])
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

  it('keeps its destination, which the BELL then strips', () => {
    /* ⚠ THE ROW CARRIES AN `href` AND THE PANEL IGNORES IT. The dead-link
       rule (2026-12-03) lets only View Certificate and Purchase Extension
       travel out of the bell, so `AtlasNotificationsMenu` drops this one.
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
