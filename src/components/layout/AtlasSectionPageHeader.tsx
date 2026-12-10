import type { CSSProperties, ReactNode } from 'react'
import { AngleLeftRegular } from '@/icons'
import { pageHeaderWrapStyle } from './pageHeaderStyles'
import { usePhoneLayout } from './usePhoneLayout'

/**
 * The ATLAS copy of `SectionPageHeader` — 2026-10-06, Eric's request: "change
 * the page headers when used to the Serif H1 and change the breadcrumb back
 * icon to FontAwesome's angle-left" (then H3, then H4). A SIBLING rather than a prop on the
 * original (CLAUDE.md: fork the layout, don't thread conditionals), chosen by
 * `PlatformShell` under `atlasNav`; the shipped versions keep the original.
 *
 * Same box, crumb row and behaviour as the original — only the title (Serif
 * H5: `--font-heading-serif` at the Atlas H5 step, so the Headings control
 * still swaps it) and the back icon (FA angle-left, Regular) differ.
 */
export function AtlasSectionPageHeader({
  title,
  onBack,
  contentWidth,
  indent,
  extraTop,
  crumbs,
  path = false,
  noCrumb = false,
  aside,
}: {
  title: string
  onBack: () => void
  /** The page's centred content width — given, the header takes the same
   *  width and centres with it, so the title sits on the content's left edge
   *  (My Courses, 2026-10-06). Omitted, it spans the column as before. */
  contentWidth?: number
  /** Further in from the content's left edge, so the title sits over the
   *  first card beside a left Quick Links rather than over it (the End-to-End
   *  version's My Courses and Certificates, 2026-11-02). */
  indent?: number
  /** More room above the crumb, on top of the shared 24 (2026-11-03). */
  extraTop?: number
  /** The pages between Home and this one, for the phone's path crumb —
   *  "Home / Profile / Transcripts" (2026-11-04). Each is a link. */
  crumbs?: { label: string; onClick: () => void }[]
  /** The path crumb on every width, not just the phone's — the My Account pages, "Home / My Account / Profile" (2026-11-10). */
  path?: boolean
  /** No crumb row at all — neither the path nor Back to Home (2026-11-19, Eric: "remove the breadcrumb from the profile
   *  pages", where the Profile nav does that job). The title takes the row's place. */
  noCrumb?: boolean
  /** Drawn on the right, opposite the crumb and title and centred on them (2026-12-10, Eric — My Courses' band). */
  aside?: ReactNode
}) {
  /* ON A PHONE THE CRUMB IS A PATH (2026-11-04, Eric's request): "Home /
     Profile / Transcripts" — Home and the pages between are links, the page
     you are on is plain text, and "Back to Home" reads "Home". */
  const phone = usePhoneLayout()
  const phonePath = phone || path
  /* On a phone the aside goes under the title, full width: one 265 column leaves no room beside it. */
  const asideBeside = Boolean(aside) && !phone
  return (
    // No bottom padding (2026-10-06, Eric's request) — main's header style is 16;
    // the page's own 24 above its first row is the only gap left.
    <header
      style={{
        ...pageHeaderWrapStyle,
        paddingBottom: 0,
        ...(contentWidth != null
          ? { maxWidth: contentWidth + 80, margin: '0 auto', boxSizing: 'border-box' as const }
          : null),
        ...(indent != null ? { paddingLeft: 40 + indent } : null),
        ...(extraTop != null ? { paddingTop: 24 + extraTop } : null),
        ...(asideBeside ? ASIDE_ROW : null),
      }}
    >
      {asideBeside ? <div style={{ gridArea: '1 / 1 / 2 / -1', minWidth: 0 }}>{crumbAndTitle()}</div> : crumbAndTitle()}
      {asideBeside ? (
        <div style={{ gridArea: '1 / 1 / 2 / -1', justifySelf: 'end', alignSelf: 'center', minWidth: 0 }}>{aside}</div>
      ) : aside ? (
        <div style={{ marginTop: 16 }}>{aside}</div>
      ) : null}
    </header>
  )

  function crumbAndTitle() {
    return (
      <>
      {noCrumb ? null : phonePath ? (
        <nav aria-label="Breadcrumb" style={CRUMB_ROW}>
          <button type="button" onClick={onBack} data-cta-id="nav.back-home" className="cre-crumb-link cre-cta-ink" style={CRUMB_BUTTON}>
            Home
          </button>
          {(crumbs ?? []).map((c) => (
            <span key={c.label} style={{ display: 'contents' }}>
              <span aria-hidden style={CRUMB_SLASH}>/</span>
              <button type="button" onClick={c.onClick} className="cre-crumb-link cre-cta-ink" style={CRUMB_BUTTON}>
                {c.label}
              </button>
            </span>
          ))}
          <span aria-hidden style={CRUMB_SLASH}>/</span>
          <span aria-current="page" style={CRUMB_CURRENT}>{title}</span>
        </nav>
      ) : (
      <p style={CRUMB_ROW}>
        <button
          type="button"
          onClick={onBack}
          data-cta-id="nav.back-home"
          className="cre-crumb-link cre-cta-ink"
          style={CRUMB_BUTTON}
        >
          <AngleLeftRegular size={13} aria-hidden />
          Back to Home
        </button>
      </p>
      )}
      {/* The course titles' class: one weight under the other headings
          (2026-10-06, Eric's request) — 400 under Source Serif 4. */}
      <h1 className="cre-compass-course-title" style={TITLE}>
        {title}
      </h1>
      </>
    )
  }
}

/* With an `aside`: the crumb and title on the left, the aside on the right, centred on each other (2026-12-10).
   ⚠ ON MY COURSES' CARD GRID, NOT THE HEADER'S EDGE. The cards below are `repeat(auto-fill, 265px)` with 16 between,
   so they end short of the column — 58 short on a wide window — and the band has to end where the last card does
   (Eric: "aligned right to the right side of the course cards"). The same template here puts the grid's last line on
   the last card's right edge at every width; both blocks span the row and the aside sits at its end. auto-FILL, not
   auto-fit: fit would collapse the empty tracks and move the line. */
const ASIDE_ROW: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, 265px)',
  columnGap: 16,
}

/* The original's crumb row and button, unchanged. */
const CRUMB_ROW: CSSProperties = {
  margin: '0 0 6px',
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
/* The phone's path: a slash between steps, and the page you are on in the
   body's own ink, not a link's. */
const CRUMB_SLASH: CSSProperties = { margin: '0 6px', color: 'var(--color-text-secondary)' }
const CRUMB_CURRENT: CSSProperties = { color: 'var(--color-text-secondary)', fontWeight: 400 }
/* Serif H5, 32/34 (2026-10-06: H1 64/64 first, then H3 44/46, then H4 38/40,
   then one more level down to this), scaled
   with the Headings control's face. Still an <h1> element: it is the page's
   title, whatever step of the type scale it is drawn at. */
const TITLE: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-heading-serif)',
  fontWeight: 400,
  fontSize: 'var(--type-atlas-h5-size, 32px)',
  lineHeight: 'var(--type-atlas-h5-line, 34px)',
  letterSpacing: '-0.01em',
  color: 'var(--color-compass-page-heading)',
}
