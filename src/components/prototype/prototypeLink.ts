/**
 * The one link, and the two facts the card prints beside it.
 *
 * A module of its own, not consts at the top of `PrototypePanel.tsx`: a file
 * that exports both a component and a function breaks Fast Refresh, and
 * `react-refresh/only-export-components` says so. Splitting it also means the
 * test can read the address and the formatter without rendering anything.
 *
 * See `PrototypePanel.tsx` for why this page is a file rather than a board.
 */

/**
 * What the review rail calls the product while you are in it on the demo
 * link (`?journey=full`), in place of "Design Hub" — 2026-12-14, the Compass
 * rail's port; Compass's reads "Compass Prototype". A stakeholder on the
 * handed-out link is not on the Design Hub.
 */
export const ATLAS_RAIL_NAME = 'Atlas Prototype'

/** The product on `main`. `journey=full` opens the end-to-end door rather than
 *  dropping a reviewer on a dashboard with no path through it — the same query
 *  the quiet Demo build link at the foot of the rail carries, deliberately, so
 *  the two cannot drift to different builds. */
export const PROTOTYPE_HREF = '/dashboard-rebrand?demo=1&journey=full'

/** The Atlas Home shot on the card. Served from `public/`, so it is a plain
 *  absolute path and not an import — nothing in `src/` should bundle a
 *  screenshot.
 *
 *  ⚠ IT IS A PICTURE, SO IT GOES STALE. Captured from the running build on
 *  2026-12-10, and nothing refreshes it. The Shipped date beside it IS live,
 *  so the two can disagree — and when they do, this is what is wrong. */
export const PROTOTYPE_THUMB = '/prototype-thumbs/atlas-home.png'

/**
 * "10 Dec, 8:46 AM" from the ISO stamp `vite.config.ts` bakes in.
 *
 * ⚠ LOCAL TIME, AND THAT IS THE POINT. The card answers "how fresh is this?"
 * for whoever is looking, so it is read in their clock rather than in UTC.
 * Exported because the test formats the expected string with this same
 * function — a test that hard-codes a date fails every time main ships.
 */
export function shippedLabel(iso: string = __SHIPPED_AT__): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'date unknown'
  return d.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}

/** The absolute address, for the clipboard. A reviewer pastes this into Slack,
 *  where a bare `/dashboard-rebrand?…` means nothing. */
export function absolutePrototypeHref(): string {
  if (typeof window === 'undefined') return PROTOTYPE_HREF
  return new URL(PROTOTYPE_HREF, window.location.origin).href
}
