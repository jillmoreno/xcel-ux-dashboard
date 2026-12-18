/**
 * THE BLUE BOX'S COUNT — 2026-12-18, Jillienne: "keep weeks unless its 30 days or less". `AtlasCourseCardFigmaV4`'s
 * "more than a week left" box says how long is left in weeks and days, and in days alone once 30 or fewer remain. Its
 * own rule, beside `accessCountLabel` (which turns to weeks past 60), so Home's count does not move with it. In a file
 * of its own because a component file may only export components.
 */
export const AHEAD_DAYS_UNTIL = 30
export function aheadCountLabel(days: number): string {
  if (days <= AHEAD_DAYS_UNTIL) return `${days} ${days === 1 ? 'day' : 'days'}`
  const weeks = Math.floor(days / 7)
  const rest = days % 7
  const weekPart = `${weeks} ${weeks === 1 ? 'week' : 'weeks'}`
  return rest === 0 ? weekPart : `${weekPart}, ${rest} ${rest === 1 ? 'day' : 'days'}`
}
