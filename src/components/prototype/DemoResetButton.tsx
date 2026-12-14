import { ArrowsRotate } from '@/icons'
import { RailTip } from './RailTip'
import { useDemoShareRegistry } from './demoShareActionsUtil'

/**
 * RESET, IN THE REVIEW RAIL — 2026-12-14, ported from Compass (Jillienne,
 * 2026-12-13: "move this up to the header row"). It was at the demo bar's
 * right-hand end, and so went away whenever the Demo pill hid the bar.
 *
 * ⚠ IT PRESSES THE BAR'S OWN RESET. Compass's Reset is a short list of
 * flags; Xcel's puts back the tier, the professions, the memberships, the
 * Atlas skin and the invite walk's first screen, all state the demo bar
 * holds. So the bar publishes `reset` beside its share links
 * (`demoShareActions`) and this calls it at click time. The bar stays
 * mounted, closed, wherever the rail draws this, for exactly that reason.
 *
 * ⚠ ITS ACCESSIBLE NAME IS STILL EXACTLY "Reset" — `PublicGateway.test.tsx`
 * matches it on `/^Reset$/`.
 */
export function DemoResetButton() {
  const registry = useDemoShareRegistry()
  return (
    <RailTip tip="Reset the demo to its defaults">
      <button
        type="button"
        className="cre-demo-reset cre-demo-reset--rail"
        aria-label="Reset"
        onClick={() => registry?.ref.current?.reset?.()}
      >
        <ArrowsRotate size={15} aria-hidden />
      </button>
    </RailTip>
  )
}
