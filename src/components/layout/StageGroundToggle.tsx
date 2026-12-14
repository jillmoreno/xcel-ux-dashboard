import { useEffect, useState } from 'react'
import { Moon, Sun } from '@/icons'
import { RailTip } from '@/components/prototype/RailTip'

const KEY = 'cgp.stageGround'
type Ground = 'dark' | 'light'

function stored(): Ground {
  try {
    return window.localStorage.getItem(KEY) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

/**
 * LIGHT OR DARK BEHIND THE PRODUCT WINDOW — 2026-12-14.
 *
 * Jillienne: "Add a light/dark icon that makes the background of the Design
 * Hub a white/gray style so the user can choose their preference." The demo
 * stage, the ground the framed product window sits on, was near-black only.
 *
 * ⚠ THE GROUND, NOT THE THEME. It writes `data-stage-ground` on <html> and
 * tokens.css repaints `.cre-demo-stage` and `.cre-device-stage` for it. The
 * product's own light/dark theme (`data-theme`) is a different switch and is
 * not touched, and the rail stays dark: CLAUDE.md keeps it theme-stable.
 *
 * ⚠ A VIEWER'S PREFERENCE, so it is in localStorage and not in the address:
 * a shared link opens on the recipient's own choice. Dark is the default,
 * which is what every link opened on before this.
 *
 * It has nothing to paint in the plain Desktop view, which has no stage.
 */
export function StageGroundToggle() {
  const [ground, setGround] = useState<Ground>(stored)
  useEffect(() => {
    const root = document.documentElement
    if (ground === 'light') root.dataset.stageGround = 'light'
    else delete root.dataset.stageGround
    try {
      window.localStorage.setItem(KEY, ground)
    } catch {
      /* A private window: the choice lasts for the page. */
    }
  }, [ground])
  const next: Ground = ground === 'light' ? 'dark' : 'light'
  return (
    <RailTip tip={next === 'light' ? 'Light background' : 'Dark background'}>
      <button
        type="button"
        className="cre-rubi-trigger"
        aria-label={next === 'light' ? 'Switch to a light background' : 'Switch to a dark background'}
        aria-pressed={ground === 'light'}
        onClick={() => setGround(next)}
      >
        {next === 'light' ? <Sun size={15} aria-hidden /> : <Moon size={15} aria-hidden />}
      </button>
    </RailTip>
  )
}
