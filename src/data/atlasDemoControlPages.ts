import { FEATURE_FLAGS, narrowVariants, type FeatureFlagState } from '@/context/FeatureFlagContext'
import type { DesignSurfaceId } from '@/context/designSurface'

/**
 * THE ATLAS DEMO LINK'S PAGES AND ITS LEARNER STAGE — 2026-12-14, for the
 * review rail ported from Compass (`compassFinalMvpControlPages.ts` there).
 *
 * The pages the design controls panel groups by: the one in view first,
 * then each of these, folded. The order is the product's nav.
 */
export const ATLAS_PANEL_SURFACES: readonly DesignSurfaceId[] = [
  'atlas:home',
  'atlas:courses',
  'atlas:transcripts',
  'atlas:notifications',
]

/**
 * WHICH FLAG IS THE LEARNER STAGE — the demo bar's Progress control, read
 * the same way the bar reads it (`DemoControlsBar`): with the Affidavit
 * journey on, the six affidavit stages; off, the ten Atlas rungs. One
 * control, always driving what is on screen.
 */
export function atlasStageFlagKey(flags: Record<string, FeatureFlagState>): string {
  const journey = flags['atlas-affidavit-journey']?.enabled
  return journey ? 'atlas-affidavit-stage' : 'atlas-v3-progress'
}

/** The stage's arms (narrowed by the affidavit state, as the bar's are) and
 *  the one picked. */
export function atlasStage(flags: Record<string, FeatureFlagState>) {
  const key = atlasStageFlagKey(flags)
  const raw = FEATURE_FLAGS.find((f) => f.key === key)
  const def = raw ? narrowVariants(raw) : undefined
  const variants = def?.variants ?? []
  const now = flags[key]?.variant ?? def?.defaultVariant ?? variants[0]?.value
  const index = Math.max(0, variants.findIndex((v) => v.value === now))
  return { key, variants, now, index }
}

/** The stage's name, for the design panel's header. */
export function atlasStageLabel(flags: Record<string, FeatureFlagState>): string | undefined {
  const { variants, index } = atlasStage(flags)
  return variants[index]?.label
}
