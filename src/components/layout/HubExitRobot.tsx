import { useNavigate } from 'react-router-dom'
import { Robot } from '@/icons'
import { clearPrototypeWalkthrough } from './prototypeWalkthrough'

/** The exit's two beats. Held equal to the animations in tokens.css. */
const HUB_EXIT_MS = 1150
const HUB_ENTER_MS = 500

/**
 * THE ROBOT IS THE WAY BACK TO THE HUB, AND NOTHING ELSE — 2026-12-14.
 *
 * Jillienne: "normal stakeholders should not be going back to the design
 * hub ... the user clicks on the robot icon twice and a fun interaction
 * happens that brings the user back to the Design Hub", then, when the first
 * build did not work: "do we need to move the hidden flag menu to a
 * different hidden icon, and the robot icon does just this one thing?"
 *
 * ⚠ WHY IT HAD TO BE ITS OWN BUTTON. The first build wrapped
 * `AdminToolsMenu` and listened for a double-click. On the product door that
 * menu's single click opens the Feature Flag sheet at once, and the sheet
 * covers the robot before the second click lands, so the double-click never
 * arrived. A simulated one passed, which is how it shipped to the preview
 * broken. So on the design site this robot replaces that menu; the flag
 * sheet is opened from the design controls ("All feature flags" / the flag
 * icon), where it already was.
 *
 * Hidden at rest like the robot it replaces (`cre-admin-tools-trigger`). One
 * click makes it shake its head, so a stray click says "not like that"
 * without saying how. Two clicks: the page shakes, switches off like an old
 * television, and the Hub comes up out of black. The motion is classes on
 * <html>, in tokens.css under `cre-hub-exit`; with reduced motion asked for
 * there is none and the Hub simply opens.
 */
export function HubExitRobot() {
  const navigate = useNavigate()
  const exit = () => {
    clearPrototypeWalkthrough()
    const root = document.documentElement
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      navigate('/')
      return
    }
    if (root.classList.contains('cre-hub-exit')) return
    root.classList.add('cre-hub-exit')
    window.setTimeout(() => {
      navigate('/')
      root.classList.remove('cre-hub-exit')
      root.classList.add('cre-hub-enter')
      window.setTimeout(() => root.classList.remove('cre-hub-enter'), HUB_ENTER_MS)
    }, HUB_EXIT_MS)
  }
  return (
    <span className="cre-admin-tools" style={{ display: 'inline-flex', alignItems: 'center' }}>
      <button
        type="button"
        className="cre-admin-tools-trigger cre-hub-robot"
        aria-label="Robot"
        data-hub-exit
        onClick={(e) => {
          const el = e.currentTarget
          el.classList.remove('cre-hub-robot--no')
          void el.offsetWidth
          el.classList.add('cre-hub-robot--no')
        }}
        onDoubleClick={exit}
      >
        <Robot size={22} aria-hidden />
      </button>
    </span>
  )
}
