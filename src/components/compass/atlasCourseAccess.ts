/**
 * How the course head counts the access window.
 *
 * A plain `.ts` module because `react-refresh/only-export-components` does not
 * let a `.tsx` export a helper alongside its components — the same split this
 * repo already makes for `atlasHandoffPreviewsRegistry.ts` and `v4/sharedUtil.ts`.
 */

/** Where the count switches from days to weeks. Inclusive: 60 still reads in days. */
export const ATLAS_WEEKS_FROM_DAYS = 60

/* ⚠ THERE IS NO AMBER THRESHOLD HERE ANY MORE (2026-10-21). This module
   briefly carried `ATLAS_EXPIRES_SOON_DAYS = 15`, which was never a decision —
   it was borrowed from the Expires demo control's own arms (1 / 7 / 15) because
   nothing else had been settled. `courseExpiryTier` in `src/data/courseExpiry.ts`
   had already settled it: 7 usable days amber, 2 red, counted in days a learner
   can actually study in. Two spans for one deadline is how a card ends up amber
   on one surface and grey on another, so the question is answered in ONE place
   and this module stays about the UNIT the count is printed in. */

/**
 * "399 days" → "57 weeks". Anything past sixty days counts in weeks.
 *
 * ⚠ 2026-10-21, Jillienne: "anything that is more than 60 days will change to
 * weeks & days". A three-figure day count stops being a quantity anyone can
 * feel — "399 days to complete" is read as "a lot", which is the same thing
 * "57 weeks" says in a form the learner can picture against a calendar. Under
 * the threshold days stay days, because that is the unit someone with a
 * fortnight left is already thinking in.
 *
 * The remainder is dropped when the weeks divide evenly: "57 weeks" rather than
 * "57 weeks, 0 days".
 */
export function accessCountLabel(days: number): string {
  if (days <= ATLAS_WEEKS_FROM_DAYS) return `${days} ${days === 1 ? 'day' : 'days'}`
  const weeks = Math.floor(days / 7)
  const rest = days % 7
  const weekPart = `${weeks} ${weeks === 1 ? 'week' : 'weeks'}`
  return rest === 0 ? weekPart : `${weekPart}, ${rest} ${rest === 1 ? 'day' : 'days'}`
}

/**
 * The access date, as every surface that prints it prints it: 05/08/2026.
 *
 * ⚠ SHARED SINCE 2026-12-08, when the extension band's expired arm started
 * drawing the date in its EYEBROW instead of in the row (Jillienne: "just
 * show the eyebrow text but update it to Your Course Access Ended on:
 * mmddyyyy"). That is a second place the same date is written, and a second
 * `toLocaleDateString` call with its own options object is how one surface
 * ends up reading 05/08/2026 and the next May 8, 2026 — the drift
 * `WhiteCourseMeta` exists to prevent, reappearing one level down.
 *
 * `en-US` explicitly, not the runtime's locale: the row has printed
 * month-first since it was written, and a build run under another locale
 * would silently reorder the figures rather than fail.
 */
export function accessDateLabel(on: Date): string {
  return on.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })
}
