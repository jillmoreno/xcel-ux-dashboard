import type { ReactNode } from 'react'
import { Tooltip } from '@/components/ui/Tooltip'

/**
 * A HOVER TOOLTIP FOR A RAIL ICON — 2026-12-14. Jillienne: "add a hover
 * tooltip to these icons". The rail's tools are icons with no label, and
 * the browser's own `title` takes about a second to show.
 *
 * The shared `Tooltip`, opening downward because the rail is at the top of
 * the screen. ⚠ ON A WRAPPING SPAN, NOT THE BUTTON: the tooltip takes its
 * child's `ref`, and these buttons keep their own to hand focus back when a
 * sheet closes. Hover and focus both bubble to the span.
 */
export function RailTip({ tip, children }: { tip: string; children: ReactNode }) {
  return (
    <Tooltip content={tip} placement="bottom" closeOnClick>
      <span style={{ display: 'inline-flex', alignItems: 'center' }}>{children}</span>
    </Tooltip>
  )
}
