/**
 * WHAT HAPPENED TO YOUR ACCOUNT, AS NOTIFICATIONS (2026-12-03) —
 * `purchase-notifications`.
 *
 * The fourth and last of the gaps the branch notes name
 * (`public/demos/atlas-bell-dropdown.html`, section 02): My Purchases is a
 * page you have to go to, and an order is a thing that happened to your
 * account rather than a page you browse. The bell is where the durable record
 * of it belongs.
 *
 * ⚠ DERIVED, NOT AUTHORED, like the two gaps before it. Every figure in these
 * rows — the total, the order number, the date, the line count — is read off
 * the same `PurchaseRecord` the receipt card renders, through the same
 * `formatMoney`. A hand-written "$72.76" is a number that disagrees with the
 * receipt the first time anybody edits the catalog. (The DATE is spelled the
 * feed's way rather than the card's — see `orderDate` below for the one
 * deliberate break, and why it is not a drift.)
 *
 * ## The gap is three things and only ONE of them has data
 *
 * The notes page asks for "purchases, gifts and extensions". Building it found
 * that the three are nowhere near equal, and only the first could be built:
 *
 *   - **Purchases** — four orders in `purchasesFixtures.ts`, real and
 *     derivable. This file.
 *   - **Gifts** — `giftRecipientsFor('xcel')` returns `[]`. Gift Recipients
 *     went dark for every brand when STC was removed on 2026-09-08, as a side
 *     effect rather than a decision; the component, the table and the flag
 *     arms are all still there waiting for fixture data. Nothing to derive
 *     means no row, and an authored one would be the first invented figure in
 *     this feature.
 *   - **Extensions** — there is no extension flow. "Purchase Extension" is a
 *     button that is drawn and goes nowhere (`ARCHIVED_FEATURE_ROWS`,
 *     `xcel-purchase-extension`), so there is no record of one being bought
 *     and nothing to report. ⚠ THE BELL ALREADY POINTS AT THAT BUTTON — the
 *     course-expiry rows carry `Purchase Extension` as one of only two live
 *     destinations in the feed. When that flow exists, the row that confirms
 *     it belongs here.
 *
 * ## The clock, and why the guard outlived the bug that found it
 *
 * `NOTIFICATIONS_NOW` is 11 May 2026 and so is `FIXTURE_TODAY` — the Home says
 * access ends 06/10/2026, twenty-nine days out. When this file was written the
 * newest order in `purchasesFixtures.ts` was dated **14 September 2026**, four
 * months after the day every other surface believed it was, and building these
 * rows is what found it: My Purchases printed an order dated 09-14-26 at the
 * top of its ledger while the Home counted down from May, and the receipt
 * named a course that had been enrolled eleven months earlier and expired
 * five months before. (On the cards arm it headed a month group four months
 * ahead, which is the louder version of the same thing.)
 *
 * ⚠ FIXED AT THE SOURCE (2026-12-04, Jillienne, shown the three ways out):
 * the order moved to 2025-10-18, two days before the enrolment it pays for.
 * See the note in `purchasesFixtures.ts` — the month grouping kept everything
 * it was built to exercise, and the order NUMBER moved with the date.
 *
 * `placedOrders` still refuses anything dated after `now`, and that is
 * deliberate rather than a leftover. A row about an order that has not
 * happened would carry a negative age and sort above every real event in the
 * feed, so the guard is a property of a DERIVED list reading authored dates,
 * not a workaround for one bad row. What went with the bug is the constant
 * that named that row: a guard that has to name its one exception has not
 * been written as a rule. `PurchaseNotifications.test.ts` now pins the rule
 * from both ends — the guard works when given a date, and no fixture needs it.
 */
import type { Brand } from '@/context/AccountContext'
import { formatMilestoneDate } from '@/data/courseExpiry'
import { formatMoney, purchasesFor, type PurchaseRecord } from '@/data/purchasesFixtures'
import { NOTIFICATIONS_NOW, type Notification } from '@/data/notificationsFixtures'

/**
 * The ids are FIXED STRINGS for the two default rows, and suffixed by order
 * number for the review arm — the same rule the course-expiry rows follow and
 * for the same reason: `NotificationsContext` keys read state on the id, so a
 * stable row needs a stable one.
 */
export const PURCHASE_NOTIFICATION_IDS = {
  receipt: 'purchase-receipt',
  refund: 'purchase-refund',
} as const

/** `xcel-ord-1042` → `purchase-order-xcel-ord-1042`, for the review arm. */
export function purchaseRowId(record: PurchaseRecord): string {
  return `purchase-order-${record.id}`
}

/** Whole hours between an order date and the feed's anchor. */
function hoursSince(iso: string, now: Date): number {
  // NOON, not midnight — `NOTIFICATIONS_NOW` is 10:30, so an age measured from
  // midnight rounds to a whole hour landing at 23:30 the day BEFORE, which
  // prints as the wrong date while every arithmetic check still passes. The
  // same correction `courseExpiryNotifications` carries, for the same reason.
  const at = new Date(`${iso}T12:00:00`).getTime()
  return Math.max(1, Math.round((now.getTime() - at) / 3_600_000))
}

/**
 * A row is unread for its first WEEK and read after that.
 *
 * ⚠ AND ON THE DEFAULT DAY THAT MEANS BOTH ROWS ARE READ, which is the honest
 * result rather than a bug: the newest order a learner has actually placed is
 * thirty-nine days old. A receipt is a RECORD, not a demand — nothing is owed
 * on it and nothing expires — so an unread badge that will not clear until
 * somebody opens a two-month-old receipt is a worse lie than a quiet feed.
 * The `all-orders` arm is how a reviewer sees the shape.
 */
const UNREAD_HOURS = 24 * 7

/**
 * The order in words: the first PRICED line, then a count of the rest.
 *
 * ⚠ THE BUNDLED LINES ARE COUNTED, NOT NAMED, and separately from the priced
 * ones. The founding order is one package and four `'included'` lines; a row
 * that listed all five would be a receipt rather than a notification, and one
 * that lumped them together would claim she bought four things she did not
 * pay for. The receipt card draws the same split as "Included" rows.
 */
function lineSummary(record: PurchaseRecord): string {
  const priced = record.lineItems.filter((l) => l.amount !== 'included')
  const included = record.lineItems.length - priced.length
  const parts = [priced[0]?.label ?? record.lineItems[0]?.label ?? 'your order']
  const rest = priced.length - 1
  if (rest > 0) parts.push(`${rest} other ${rest === 1 ? 'item' : 'items'}`)
  if (included > 0) parts.push(`${included} included ${included === 1 ? 'item' : 'items'}`)
  // "a", "a and b", "a, b and c" — never a trailing comma before "and".
  if (parts.length === 1) return parts[0]
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
}

/**
 * ⚠ `formatMilestoneDate`, NOT the receipt card's `formatOrderDate`.
 *
 * The card prints `04-02-26`, a compact chip that works beside an order
 * number and reads as a code in a sentence — and the row already carries a
 * second date in its age stamp ("Apr 2"), so a third shape would put three
 * spellings of two dates in one row. `04/02/2026` is what every other dated
 * row in this feed uses, and matching the FEED is what matters here; the
 * figure underneath is still the receipt's own `orderDate`.
 */
function orderDate(record: PurchaseRecord): string {
  return formatMilestoneDate(record.orderDate)
}

function receiptRow(record: PurchaseRecord, now: Date, id: string): Notification {
  const hoursAgo = hoursSince(record.orderDate, now)
  return {
    id,
    // Account and money, not study and not compliance. See the category.
    category: 'purchases',
    // Information. Nothing is owed on a receipt and nothing is wrong with it —
    // the alarm tones belong to the rungs where she could still act.
    tone: 'info',
    title: `Order ${record.orderNumber} — ${formatMoney(record.total)}`,
    body:
      `${lineSummary(record)}, placed ${orderDate(record)}. ` +
      `Your receipt is on My Purchases whenever you need it.`,
    hoursAgo,
    read: hoursAgo > UNREAD_HOURS,
    href: '/dashboard-rebrand?section=purchases',
    actionLabel: 'View receipt',
    // A purchase confirms on the spot. This is the clearest case in the whole
    // feed of an event that is BOTH a toast at the moment and a record after.
    raisesToast: true,
  }
}

function refundRow(record: PurchaseRecord, now: Date, id: string): Notification {
  const hoursAgo = hoursSince(record.orderDate, now)
  return {
    id,
    category: 'purchases',
    // Success, not info: a refund is money coming back, and it is the one
    // event on this axis a learner actively goes looking for.
    tone: 'success',
    title: `Refund issued — ${formatMoney(Math.abs(record.total))}`,
    body:
      `${lineSummary(record)} was refunded on ${orderDate(record)} ` +
      `against order ${record.orderNumber}. It returns to the card you paid with.`,
    hoursAgo,
    read: hoursAgo > UNREAD_HOURS,
    href: '/dashboard-rebrand?section=purchases',
    actionLabel: 'View receipt',
    raisesToast: true,
  }
}

/**
 * The orders that have actually happened, newest first.
 *
 * Exported so the guard can be tested as a rule rather than through the feed:
 * hand it a `now` and the orders after it are gone. See the clock note above
 * for why it survived the fixture fix that made it a no-op today.
 */
export function placedOrders(brand: Brand, now: Date = NOTIFICATIONS_NOW): PurchaseRecord[] {
  const cutoff = now.getTime()
  return purchasesFor(brand).filter((r) => new Date(`${r.orderDate}T12:00:00`).getTime() <= cutoff)
}

/**
 * The purchase rows for a brand.
 *
 * TWO ROWS, NOT FOUR, on the default arm: **the newest order**, because that
 * is the receipt anybody is looking for, and **the newest refund**, because
 * money coming back is the one a learner chases. The founding purchase stays
 * silent — it is three months old and it is the order she certainly remembers.
 *
 * Four receipts in an eight-row feed would make the bell a billing page, which
 * is the failure the "one row per rung" rule in `courseExpiryNotifications`
 * was written to avoid. `every` is the review arm that shows all of them.
 */
export function purchaseNotifications(
  brand: Brand,
  every = false,
  now: Date = NOTIFICATIONS_NOW,
): Notification[] {
  const placed = placedOrders(brand, now)
  if (placed.length === 0) return []

  if (every) {
    return placed.map((r) =>
      r.kind === 'refund' ? refundRow(r, now, purchaseRowId(r)) : receiptRow(r, now, purchaseRowId(r)),
    )
  }

  const out: Notification[] = []
  const newestPurchase = placed.find((r) => r.kind === 'purchase')
  if (newestPurchase) out.push(receiptRow(newestPurchase, now, PURCHASE_NOTIFICATION_IDS.receipt))
  const newestRefund = placed.find((r) => r.kind === 'refund')
  if (newestRefund) out.push(refundRow(newestRefund, now, PURCHASE_NOTIFICATION_IDS.refund))
  return out
}
