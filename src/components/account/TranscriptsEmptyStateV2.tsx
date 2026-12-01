import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { FileCertificateRegular } from '@/icons'

/**
 * CERTIFICATES & TRANSCRIPTS WITH NO COMPLETIONS — 2026-12-01, Jillienne: "add an empty state. Reference the empty state
 * from Erics My Courses page and follow similar UI - put this view behind a feature flag toggle."
 *
 * `AtlasNoCoursesState` (Eric, 2026-11-19) by value: the Secondary 100 card at the page's own corners, 850 wide, 104
 * above and below; the glyph in a Primary 100 circle; the Atlas serif headline over two lines; and Home's Begin Course
 * button. Three things differ, each for a reason. The glyph is the certificate's own (`file-certificate`), since that is
 * what the page hands out. The button is a Link to the shell's My Courses page — the PRD's empty state goes to My
 * Courses, and the shell's own page is the one that does not dead-end (see `myCoursesTo` in the panel) — where My
 * Courses' leaves for xcelsolutions.com. And the copy is a DRAFT in Eric's cadence, handed back on the handoff with the
 * rest.
 *
 * Shown when the list is empty, and on the design bar's "Certificates & Transcripts — empty" toggle so it can be
 * reviewed without emptying the demo rows.
 */
export function TranscriptsEmptyStateV2({ to }: { to: string }) {
  return (
    <section aria-label="No completions" style={CARD} data-testid="transcripts-empty-state">
      <span aria-hidden style={BADGE}>
        <FileCertificateRegular size={20} aria-hidden />
      </span>
      <h2 className="cre-compass-course-title" style={HEADLINE}>
        Looks like you haven’t completed any courses yet,
        <br />
        your certificates and transcript will appear here.
      </h2>
      <Link to={to} className="cre-compass-primary cre-compass-btn-primary" style={BUTTON} data-testid="transcripts-empty-my-courses">
        Go to My Courses
      </Link>
    </section>
  )
}

/* My Courses' card: its corners on a Secondary 100 fill, no border; 104 top and bottom; 850 wide, narrower only when the
   page is (Eric, 2026-11-19). */
const CARD: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  textAlign: 'center',
  gap: 12,
  padding: '104px 32px',
  boxSizing: 'border-box',
  width: 850,
  maxWidth: '100%',
  borderRadius: 'var(--atlas-card-radius, 20px)',
  background: 'var(--color-secondary-100)',
}
/* The glyph in a circle, Primary 100 / 500. */
const BADGE: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 48,
  height: 48,
  borderRadius: '50%',
  background: 'var(--color-primary-100)',
  color: 'var(--color-primary-500)',
  marginBottom: 4,
}
/* The Atlas serif, at the page title's colour, a step under it. */
const HEADLINE: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-heading-serif)',
  fontWeight: 400,
  fontSize: 24,
  lineHeight: '30px',
  letterSpacing: '-0.01em',
  color: 'var(--color-compass-page-heading)',
}
/* Home's Begin Course: Open Sans Bold 13.5/20.25, 5 × 16, 9 corners — the classes carry the colours. */
const BUTTON: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  marginTop: 8,
  padding: '5px 16px',
  border: '1px solid transparent',
  borderRadius: 9,
  fontFamily: 'var(--font-body)',
  fontSize: 13.5,
  lineHeight: '20.25px',
  fontWeight: 700,
  textDecoration: 'none',
}
