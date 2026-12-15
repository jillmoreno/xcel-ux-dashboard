import { useState, type CSSProperties } from 'react'
import { HEADER_BUTTON } from '@/components/compass/compassButton'
import { AtlasOcdLoginModal } from './AtlasOcdLoginModal'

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
 * OCD Login opens XCEL's login pop-up since 2026-12-15 (`AtlasOcdLoginModal`); the pop-up itself logs into nothing.
 */
export function AtlasMyCoursesExtensionBand() {
  // OCD Login opens XCEL's own login pop-up (2026-12-15, Eric) — see AtlasOcdLoginModal.
  const [loginOpen, setLoginOpen] = useState(false)
  return (
    <div data-testid="atlas-my-courses-extension-band" style={BAND}>
      <p style={TEXT}>Looking for certificates or courses previously purchased on OCD?</p>
      <button
        type="button"
        className="cre-compass-secondary cre-atlas-home-secondary"
        style={BUTTON}
        onClick={() => setLoginOpen(true)}
      >
        OCD Login
      </button>
      <AtlasOcdLoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </div>
  )
}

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
}
