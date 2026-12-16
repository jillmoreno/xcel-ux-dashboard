import { type CSSProperties } from 'react'
import { HEADER_BUTTON } from '@/components/compass/compassButton'

/**
 * THE BAND ON MY COURSES (2026-12-10, Eric: "create a new instance of this banner and place it on the top right of
 * the My Courses page, lined up opposite the My Courses title and breadcrumb and aligned right to the right side of
 * the course cards").
 *
 * ⚠ THE COURSE ACCESS BAND'S STYLE, NOT THE BAND. Eric: "ignore the course date and expiration data connection as I
 * will be using this band style only for something new" — then "remove these" (the icon, the eyebrow and the
 * deadline), then the copy below and an outlined Login Here, renamed OCD Login the same day. So it is its own component now, drawn in
 * `AtlasExtensionBandAlt`'s frame by value: the Tan 100 ground, the 16 corner, 17 / 32 in, the band's 11px
 * question, 32 to the button, and the band's own outlined button (Course Overview's look on Home).
 *
 * Login Here (OCD Login until 2026-12-16) opens XCEL's account question page in a new tab with its login pop-up open
 * (`XcelAccountQuestionPage`, 2026-12-16); it opened the pop-up over My Courses from 2026-12-15. It logs into nothing.
 */
export function AtlasMyCoursesExtensionBand() {
  return (
    <div data-testid="atlas-my-courses-extension-band" style={BAND}>
      {/* The question with the sub line run on after it, one paragraph over two lines (2026-12-16, Eric: "change text
          to: Don't see all your programs here?" then add a sub text line; then "Remove the return and have the subtext
          start on the same line … still go to two lines but return to the second line at a little more than half of
          the text"). The question read "Looking for certificates or courses previously purchased on OCD?". */}
      <p style={COPY}>
        <span style={TEXT}>Don’t see all your programs here?</span>{' '}
        <span style={SUBTEXT}>
          We’re updating our learning site. Some programs and certificates are still on our previous site.
        </span>
      </p>
      {/* Login Here opens xcelsolutions.com's "Do you have an XCEL account?" page in a new tab, its login pop-up
          already open (2026-12-16, Eric) — `XcelAccountQuestionPage`. Until then it opened the pop-up over My Courses;
          `AtlasOcdLoginModal` is the same pop-up, now drawn on that page. */}
      <a
        href="/account-question"
        target="_blank"
        rel="noopener noreferrer"
        className="cre-compass-secondary cre-atlas-home-secondary"
        style={BUTTON}
        data-testid="atlas-my-courses-login-here"
      >
        {/* "Login Here" since 2026-12-16 (Eric: "change the OCD login button to read login here"); was OCD Login. */}
        Login Here
      </a>
    </div>
  )
}

/* 440 of the text's 789 on one line — a little over half (2026-12-16). */
const COPY_MEASURE = 440

/* The paragraph's measure: wide enough that the first line ends a little past half the text, so it breaks to two. */
const COPY: CSSProperties = { margin: 0, maxWidth: COPY_MEASURE, fontFamily: 'var(--font-body)', fontSize: 13, lineHeight: '18px' }

const BAND: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  // 16 between the text and the button (2026-12-10, Eric: "decrease the padding between the OCD login button and the text"); was 32.
  gap: 16,
  /* 17 top and bottom, 25 at the sides (2026-12-10, Eric): 17 all round ("match the top and bottom padding"), then
     "increase the left and right padding of this band by eight pixels". Was 17 / 32 before either. */
  padding: '17px 25px',
  borderRadius: 16,
  background: 'var(--color-atlas-tan-100)',
}

/* Home's "When is your exam?" — 13 / 18 at 700 in the primary ink (2026-12-10, Eric: "increase the font size and
   weight to match … the when is your exam text on the homepage"). Was the band's 11 at 500, secondary. */
const TEXT: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  fontWeight: 700,
  lineHeight: '18px',
  color: 'var(--color-text-primary)',
}

const BUTTON: CSSProperties = {
  ...HEADER_BUTTON,
  flex: 'none',
  /* A link drawn as the button it was. */
  boxSizing: 'border-box',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  textDecoration: 'none',
}

/* The sub line — the question's 13 / 18 at regular weight in the secondary ink (2026-12-16). */
const SUBTEXT: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  fontWeight: 400,
  lineHeight: '18px',
  color: 'var(--color-text-secondary)',
}
