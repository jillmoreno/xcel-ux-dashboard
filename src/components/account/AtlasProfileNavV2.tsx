import type { CSSProperties } from 'react'
import { useProfileNavRows } from './profileNavRows'
import type { AccountSectionId } from './accountSections'

/**
 * THE PROFILE PAGES' LEFT NAV, TITLED BY THE PAGE — 2026-11-30, Jillienne: "Everything that is accessible from the profile
 * dropdown should not be in the left nav with the divider line, it should be similar to the other screen attached where it
 * inherits the title of the item selected." A COPY of `AtlasProfileNav` (2026-11-19) behind `atlas-account-nav-page-title`;
 * the original is untouched and is what the flag's off position draws.
 *
 * What changes, against the reference screen (the account area's Notifications page: the page's name over the list, the
 * body beside it on the same ground):
 *   · THE TITLE IS THE PAGE'S — "Certificates & Transcript", "Notifications" — the row that is current, not "My Account".
 *     It is the page's <h1>; the body no longer draws one of its own.
 *   · NO RULE between the nav and the body, and no fill of the nav's own: one page on one ground, the list at its left.
 *   · The rows are the original's — `PROFILE_NAV_ROWS`, admin's `.cre-admin-side-row` — in the dropdown's order and labels.
 *
 * A little wider than the original's 248: "Certificates & Transcript" at the serif H5 step wraps to two lines here.
 */
/* THE TITLE SITS WHERE MY COURSES' DOES (2026-12-01, Jillienne: the nav "should not be so far to the left, it should be
   placed more in line where the My Courses Title shows"). The section pages centre a 1172 column and put their title 33
   in from the window's half-margin — measured: 123 at a 1352 window, 44 at 1100 where the column is pinned left — so the
   nav's left inset is that distance less the title's own 16, never under 28. The column is that inset plus 256 for the
   list; the frame behind it still runs edge to edge, so the body keeps the rest of the width for the transcript table.
   ⚠ MEASURED FROM THE LAYOUT, NOT THE WINDOW (2026-12-01, Jillienne: "why is it shifted weirdly to the right"): inside the
   Hub's device frame the window is wider than the page, and a `vw` inset put the title a hundred pixels right of My
   Courses'. The account layout is a size container (PlatformShell), so `cqw` reads its width — the frame's, or the
   window's when there is none — and the two titles line up in both. The constant is 24 (17 under `vw`): measured
   against My Courses' title at 1780, framed and unframed, since the layout's width is the window's less its scrollbar. */
const NAV_INSET = 'max(28px, calc((100cqw - 1172px) / 2 + 24px))'
export const PROFILE_NAV_V2_W = `calc(${NAV_INSET} + 256px)`

export function AtlasProfileNavV2({
  active,
  onSelect,
  onHome,
  phone = false,
  style,
}: {
  active: AccountSectionId
  onSelect: (id: AccountSectionId) => void
  /** Home — the crumb's first step (2026-12-01). */
  onHome?: () => void
  /** ON A PHONE (2026-12-01, with the transcripts' card list): the crumb and the title across the top of the page, and no
   *  list — the header's three-bar menu carries the same four pages, and a 256 column beside a 375 page left 51 for the
   *  body. The column is static, full width, 16 in. */
  phone?: boolean
  style?: CSSProperties
}) {
  const rows = useProfileNavRows()
  const current = rows.find((r) => r.id === active)
  const label = current?.label ?? 'My Account'
  return (
    /* The column stretches with the page; the title and the list pin under the header as the original's do. */
    <aside className="cre-profile-nav" style={{ ...(phone ? PHONE_COLUMN : COLUMN), ...style }} data-phone={phone || undefined}>
      <div style={phone ? PHONE_PINNED : PINNED}>
        {/* THE PATH CRUMB OVER THE TITLE (2026-12-01, Jillienne: "use the same style of breadcrumbs here in the profile
            section too") — the section header's own: "Home / Certificates & Transcript", Home a link at 600, the page you
            are on in the secondary ink. AtlasSectionPageHeader's crumb row, by value. */}
        {onHome ? (
          <nav aria-label="Breadcrumb" style={CRUMB_ROW}>
            <button type="button" onClick={onHome} data-cta-id="nav.back-home" className="cre-crumb-link cre-cta-ink" style={CRUMB_BUTTON}>
              Home
            </button>
            <span aria-hidden style={CRUMB_SLASH}>/</span>
            <span aria-current="page" style={CRUMB_CURRENT}>{label}</span>
          </nav>
        ) : null}
        {/* The page's own title, in the account pages' title style (the body drew it, 2026-11-19); here it heads the list. */}
        <h1 className="cre-compass-course-title" style={phone ? { ...TITLE, minHeight: 0 } : TITLE} data-testid="account-nav-title">
          {label}
        </h1>
        {phone ? null : (
        <nav aria-label="My Account" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {rows.map(({ id, label, icon }) => (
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
        )}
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
/* The phone's column (2026-12-01): the page's width, static, the crumb and title 16 in with nothing under them. */
const PHONE_COLUMN: CSSProperties = { boxSizing: 'border-box', width: '100%', flex: 'none' }
const PHONE_PINNED: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 20, padding: '16px 0 0' }
const PINNED: CSSProperties = {
  position: 'sticky',
  top: 'var(--atlas-header-bottom, 0px)',
  display: 'flex',
  flexDirection: 'column',
  gap: 20,
  /* 24 on top, as the section header's crumb sits 24 under the header (32 before the crumb, 2026-12-01). */
  padding: '24px 16px 24px',
  paddingLeft: NAV_INSET,
}
/* The section header's crumb row, button, slash and current page (AtlasSectionPageHeader), by value — 16 in, on the title's
   line, and 6 over the title in place of the column's 20. */
const CRUMB_ROW: CSSProperties = {
  margin: '0 0 -14px 16px',
  display: 'flex',
  alignItems: 'center',
  minHeight: '16.5px',
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  lineHeight: '16.5px',
}
const CRUMB_BUTTON: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  background: 'transparent',
  border: 0,
  padding: 0,
  cursor: 'pointer',
  fontFamily: 'inherit',
  fontSize: 'inherit',
  lineHeight: 'inherit',
  fontWeight: 600,
}
const CRUMB_SLASH: CSSProperties = { margin: '0 6px', color: 'var(--color-text-secondary)' }
const CRUMB_CURRENT: CSSProperties = { color: 'var(--color-text-secondary)', fontWeight: 400 }
/* The account pages' title (PlatformShell's ACCOUNT_PAGE_TITLE): the serif H5, 32/34, 16 in on the rows' label line.
   TWO LINES TALL WHATEVER IT SAYS (2026-12-01, Jillienne: "do not have this jump up and down based on the length of the
   page selected, have it be fixed in this spot") — "Certificates & Transcript" wraps to two, "Profile" takes one, and the
   list under them moved by a line between pages; the box holds the longer height, so the list sits where it sits. */
const TITLE: CSSProperties = {
  margin: '0 0 0 16px',
  minHeight: 68,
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
