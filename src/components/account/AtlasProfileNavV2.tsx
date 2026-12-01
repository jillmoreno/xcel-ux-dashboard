import type { CSSProperties } from 'react'
import { PROFILE_NAV_ROWS } from './AtlasProfileNav'
import type { AccountSectionId } from './accountSections'

/**
 * THE PROFILE PAGES' LEFT NAV, TITLED BY THE PAGE — 2026-11-30, Jillienne: "Everything that is accessible from the profile
 * dropdown should not be in the left nav with the divider line, it should be similar to the other screen attached where it
 * inherits the title of the item selected." A COPY of `AtlasProfileNav` (2026-11-19) behind `atlas-account-nav-page-title`;
 * the original is untouched and is what the flag's off position draws.
 *
 * What changes, against the reference screen (the account area's Notifications page: the page's name over the list, the
 * body beside it on the same ground):
 *   · THE TITLE IS THE PAGE'S — "Certificates & Transcripts", "Notifications" — the row that is current, not "My Account".
 *     It is the page's <h1>; the body no longer draws one of its own.
 *   · NO RULE between the nav and the body, and no fill of the nav's own: one page on one ground, the list at its left.
 *   · The rows are the original's — `PROFILE_NAV_ROWS`, admin's `.cre-admin-side-row` — in the dropdown's order and labels.
 *
 * A little wider than the original's 248: "Certificates & Transcripts" at the serif H5 step wraps to two lines here.
 */
/* THE TITLE SITS WHERE MY COURSES' DOES (2026-12-01, Jillienne: the nav "should not be so far to the left, it should be
   placed more in line where the My Courses Title shows"). The section pages centre a 1172 column and put their title 33
   in from the window's half-margin — measured: 123 at a 1352 window, 44 at 1100 where the column is pinned left — so the
   nav's left inset is that distance less the title's own 16, never under 28. The column is that inset plus 256 for the
   list; the frame behind it still runs edge to edge, so the body keeps the rest of the width for the transcript table. */
const NAV_INSET = 'max(28px, calc((100vw - 1172px) / 2 + 17px))'
export const PROFILE_NAV_V2_W = `calc(${NAV_INSET} + 256px)`

export function AtlasProfileNavV2({
  active,
  onSelect,
  style,
}: {
  active: AccountSectionId
  onSelect: (id: AccountSectionId) => void
  style?: CSSProperties
}) {
  const current = PROFILE_NAV_ROWS.find((r) => r.id === active)
  return (
    /* The column stretches with the page; the title and the list pin under the header as the original's do. */
    <aside className="cre-profile-nav" style={{ ...COLUMN, ...style }}>
      <div style={PINNED}>
        {/* The page's own title, in the account pages' title style (the body drew it, 2026-11-19); here it heads the list. */}
        <h1 className="cre-compass-course-title" style={TITLE} data-testid="account-nav-title">
          {current?.label ?? 'My Account'}
        </h1>
        <nav aria-label="My Account" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {PROFILE_NAV_ROWS.map(({ id, label, icon }) => (
            <button
              key={id}
              type="button"
              className="cre-admin-side-row"
              aria-current={id === active ? 'page' : undefined}
              onClick={() => onSelect(id)}
              style={BUTTON_RESET}
            >
              {icon}
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
            </button>
          ))}
        </nav>
      </div>
    </aside>
  )
}

/* The column: no fill, no rule — the page's own ground runs under the list and the body alike. */
const COLUMN: CSSProperties = {
  alignSelf: 'stretch',
  boxSizing: 'border-box',
  width: PROFILE_NAV_V2_W,
  flex: 'none',
}
const PINNED: CSSProperties = {
  position: 'sticky',
  top: 'var(--atlas-header-bottom, 0px)',
  display: 'flex',
  flexDirection: 'column',
  gap: 20,
  padding: '32px 16px 24px',
  paddingLeft: NAV_INSET,
}
/* The account pages' title (PlatformShell's ACCOUNT_PAGE_TITLE): the serif H5, 32/34, 16 in on the rows' label line. */
const TITLE: CSSProperties = {
  margin: '0 0 0 16px',
  fontFamily: 'var(--font-heading-serif)',
  fontWeight: 400,
  fontSize: 'var(--type-atlas-h5-size, 32px)',
  lineHeight: 'var(--type-atlas-h5-line, 34px)',
  letterSpacing: '-0.01em',
  color: 'var(--color-compass-page-heading)',
}
const BUTTON_RESET: CSSProperties = {
  width: '100%',
  border: 'none',
  cursor: 'pointer',
  textAlign: 'left',
}
