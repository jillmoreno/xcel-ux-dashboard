import { RailTip } from '@/components/prototype/RailTip'
import { ChevronLeft, ChevronRight, Sliders } from '@/icons'
import { useFeatureFlags } from '@/context/FeatureFlagContext'
import { atlasStage } from '@/data/atlasDemoControlPages'

/**
 * THE ATLAS DEMO LINK'S DEMO CONTROLS, OFF THE AMBER BAR — 2026-12-14,
 * ported from Compass's Final MVP. Jillienne, there: "the most important
 * tool is going to be the impersonate, everything else is really for the
 * designer to know where it is to manipulate the screens. So hiding them
 * similar like the design controls?"
 *
 * On the handed-out link (`?journey=full`) the amber bar is not drawn. Its
 * controls open in a panel from a sliders icon in the rail
 * (`SceneControl`), and the rail keeps one quiet line that names the
 * learner's stage with an arrow either side (`StageStepper`).
 *
 * ⚠ THE PANEL IS THE DEMO BAR ITSELF, stacked (`DemoControlsBar`'s
 * `panel`), not a second set of controls. Compass rebuilt its handful as
 * radio lists; Xcel's bar holds persona, progress, readiness, pacing, the
 * course, the access window, the affidavit state and the invite walk, and a
 * copy of those would drift from the bar the first time one changed.
 *
 * ⚠ THE STAGE IS THE BAR'S PROGRESS CONTROL — the ten Atlas rungs, or the
 * six affidavit stages with the Affidavit journey on. See
 * `atlasDemoControlPages.ts`.
 *
 * ⚠ THE DEMO LINK ONLY. Every other version keeps the amber bar.
 */
function useStage() {
  const { flags, setVariant } = useFeatureFlags()
  const stage = atlasStage(flags)
  return { ...stage, set: (value: string) => setVariant(stage.key, value) }
}

/** "Proficient 75%" stays whole; a long label keeps its first two parts. */
const shortStage = (label: string) => label.split(' · ').slice(0, 2).join(' · ')

export function StageStepper() {
  const { variants, index, set } = useStage()
  const current = variants[index]
  if (!current) return null
  return (
    <span className="cre-stage-stepper" role="group" aria-label="Learner stage">
      <RailTip tip="Previous learner stage">
        <button
          type="button"
          className="cre-stage-stepper__btn"
          aria-label="Previous learner stage"
          disabled={index === 0}
          onClick={() => set(variants[index - 1].value)}
        >
          <ChevronLeft size={12} aria-hidden />
        </button>
      </RailTip>
      <span className="cre-stage-stepper__label" title={current.label} data-stage-now>
        {shortStage(current.label)}
      </span>
      <RailTip tip="Next learner stage">
        <button
          type="button"
          className="cre-stage-stepper__btn"
          aria-label="Next learner stage"
          disabled={index === variants.length - 1}
          onClick={() => set(variants[index + 1].value)}
        >
          <ChevronRight size={12} aria-hidden />
        </button>
      </RailTip>
    </span>
  )
}

/** The rail's sliders icon. The panel it opens is `DemoControlsBar`'s. */
export function SceneControl({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <RailTip tip={open ? 'Hide Scene' : 'Scene: the demo controls'}>
      <button
        type="button"
        className="cre-rubi-trigger"
        aria-label={open ? 'Hide Scene' : 'Scene: the demo controls'}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={onToggle}
      >
        <Sliders size={15} aria-hidden />
      </button>
    </RailTip>
  )
}
