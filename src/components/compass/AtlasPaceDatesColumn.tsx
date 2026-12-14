import type { CSSProperties, ReactNode } from 'react'
import { Bullseye, CalendarThin, GaugeLight } from '@/icons'
import { ATLAS_SECTION_EYEBROW } from './atlasSectionEyebrow'
import type { PaceDateStatus, PaceDateTone, PaceName, shortOnTime } from './paceDateStatus'

/**
 * THE ATLAS HOME'S PACE COLUMN, WHEN THE VERDICT IS A DATE — 2026-12-11, from
 * the design canvas "Atlas Home — Pacing" ("Home — pacing prototype").
 *
 * ⚠ A SIBLING OF `AtlasPaceRingCardFigma`. It was chosen at the Home's call
 * site by `atlas-home-pacing` until that flag was decided ON and retired
 * (2026-12-11); the ring card is untouched and still drawn by the other Homes. Two things it carried are
 * NOT here, on purpose:
 *   - THE DIAL — it moved up into the course head (`AtlasCourseProgressDial`),
 *     so progress stops being something you scroll past the head to find.
 *   - THE BOOKED-EXAM ROW — Step 3 of the journey owns the exam date (Add
 *     Date, Edit, Remove), and the same fact a hand's width apart is one too
 *     many.
 *
 * What it draws, top to bottom: the status chip, Projected finish (days, then
 * the date), Your current pace (the rate, the plan, and the sentence that
 * lets the verdict be checked in place), Goal date, and the Performance score.
 * Every string comes from `paceDateStatus` — this file lays out, it does not
 * decide.
 */
export function AtlasPaceDatesColumn({
  status,
  noPace,
  score,
  paceIcon,
}: {
  /** The verdict. Null when no plan fits the window — see `noPace`. */
  status: PaceDateStatus | null
  /** Why nothing fits, in the model's own words; drawn in the plan's place. */
  noPace?: ReturnType<typeof shortOnTime>
  /** Null hides the section (an expired course has no score to argue with). */
  score?: { band: string; percent: number } | null
  /** The pace style's own gauge (`paceIconFor`), so the glyph follows the
   *  Pacing control like the ring card's did. */
  paceIcon?: ReactNode
}) {
  return (
    <div style={COLUMN}>
      <section aria-label="Study pace" style={PACE}>
        {status ? (
          <>
            {/* ⚠ NO CHIP AND NO PROJECTED FINISH ONCE COURSEWORK IS AT 100%
                (2026-12-14, Jillienne: "when the users coursework is at 100%,
                hide this Projected Finish section in the card (and the
                badge)"). A finished course has no finish to project, and the
                green Finished chip over a "Done" figure said it twice. The
                column opens on What's next. `status.tag` and `status.finish`
                are still computed for 'finished'; nothing draws them. */}
            {status.key === 'finished' ? null : (
              <>
                <span data-testid="atlas-pace-status" data-status={status.key} style={{ ...CHIP, ...CHIP_TONE[status.tone] }}>
                  {status.tag}
                </span>

                {/* The board's rows, in the board's order — the countdown, the
                    pace, then the two dates the verdict is measured against. */}
                <Row
                  eyebrow={status.finish.eyebrow}
                  icon={<CalendarThin size={34} aria-hidden />}
                  figure={<span style={FIGURE_LARGE}>{status.finish.big}</span>}
                  note={status.finish.note ? <span style={NOTE}>{status.finish.note}</span> : null}
                />
                <span aria-hidden style={RULE} />
              </>
            )}

            <Row
              eyebrow={status.key === 'finished' ? 'What’s next' : 'Your current pace'}
              /* The planner's own three glyphs once there is a pace to name;
                 the gauge only where there is none (not started, finished). */
              icon={status.paceName || status.key === 'none' ? <PaceGlyph name={status.paceName ?? 'Steady'} /> : (paceIcon ?? <GaugeLight size={33} aria-hidden />)}
              figure={
                <span style={PACE_LINE}>
                  <span style={FIGURE_MEDIUM}>{status.paceFigure}</span>
                  {status.paceRate ? <span style={PACE_RATE}>{status.paceRate}</span> : null}
                </span>
              }
              note={<span style={NOTE}>{status.planLine}</span>}
            />

            {/* ⚠ NO GOAL ROW ONCE THE COURSE IS FINISHED. The board prints
                "You finished N days early" there, computed from a projection
                — and nothing records the day the learner actually finished,
                so the row would be stating a date nobody measured. */}
            {status.key === 'finished' ? null : (
              <>
                <span aria-hidden style={RULE} />
                <Row
                  eyebrow="Your goal date"
                  icon={<Bullseye size={30} aria-hidden />}
                  figure={<span style={FIGURE_SMALL}>{status.goalFigure}</span>}
                  note={<span style={status.goalLate ? NOTE_LATE : NOTE}>{status.goalNote}</span>}
                />
              </>
            )}

            {/* ⚠ NO STATE EXAM ROW (2026-12-11, Jillienne: "remove the state
                exam here") — Step 3 beside this column already holds the
                exam. `status.examFigure` / `examNote` / `examBefore` are
                still computed and tested; nothing draws them. */}
            {/* ⚠ NO OPTIONS BLOCK (2026-12-11, Jillienne: "remove the options
                section"). `status.options` is still computed and tested in
                `paceDateStatus.ts` — the line, the heading and the three
                priced cards — and nothing draws it. To bring it back, map
                `status.options.options` here under a rule. */}
          </>
        ) : noPace ? (
          <>
            <span data-testid="atlas-pace-status" data-status="no-pace" data-wall={noPace.key} style={{ ...CHIP, ...CHIP_TONE.red }}>
              {noPace.tag}
            </span>
            <p style={{ ...NOTE, margin: 0 }}>
              {noPace.line} {noPace.tail}
            </p>
          </>
        ) : null}
      </section>

      {/* A rule between Goal date and the score (2026-12-11, Jillienne: "add a
          divider line between the goal date and the performance score") —
          the column's own hairline, on the same 16 as the rules above it.
          Only when there is something above it to divide from. */}
      {score && (status || noPace) ? <span aria-hidden data-testid="atlas-pace-score-rule" style={RULE} /> : null}
      {score ? (
        <section aria-label={`Performance score — ${score.band}`} style={SCORE}>
          <p style={EYEBROW}>Performance score</p>
          <p style={SCORE_LINE}>
            {score.band} <span style={SCORE_FIGURE}>{score.percent}%</span>
          </p>
        </section>
      ) : null}
    </div>
  )
}

/**
 * Accelerated · Steady · Relaxed — the planner's "What your week looks like"
 * icons, path for path (its `fast` / `even` / `easy`). Drawn here rather than
 * taken from `@/icons` because the registry has no equals or leaf, and these
 * three are the design's own strokes.
 */
const PACE_PATHS: Record<PaceName, string> = {
  Accelerated: 'M13 2L5 14h6l-1 8 8-12h-6l1-8z',
  Steady: 'M4 9h16M4 15h16',
  Relaxed: 'M19 5c0 9-5 14-14 14 0-9 5-14 14-14zM5 19c3-4.5 6.5-7 10-8.5',
}
function PaceGlyph({ name }: { name: PaceName }) {
  return (
    <svg data-pace={name} width={30} height={30} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.1} strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable={false}>
      <path d={PACE_PATHS[name]} />
    </svg>
  )
}

/** One figure row: the eyebrow, then a 34 icon, a hairline, and the figure
 *  over its note — the ring card's own row shape, so the two columns agree. */
function Row({ eyebrow, icon, figure, note, below }: { eyebrow: string; icon: ReactNode; figure: ReactNode; note: ReactNode; below?: ReactNode }) {
  return (
    <div style={BLOCK}>
      <p style={EYEBROW}>{eyebrow}</p>
      <div style={ICON_ROW}>
        <span aria-hidden style={ICON}>
          {icon}
        </span>
        <span aria-hidden style={ICON_RULE} />
        <span style={STACK}>
          {figure}
          {note}
        </span>
      </div>
      {below}
    </div>
  )
}

/**
 * THE RING, IN THE COURSE HEAD — 124 across, the column dial's track and arc
 * in proportion. `role="img"` with the figure in the label, for the reason
 * the column's dial gives: the number is drawn as separate spans.
 *
 * ⚠ AT 0% IT IS AN EMPTY CIRCLE, which the canvas calls out itself: honest in
 * the column, louder here, because this is now the most prominent thing on
 * the card on day one.
 */
export function AtlasCourseProgressDial({ percent, expired = false }: { percent: number; expired?: boolean }) {
  const pct = Math.max(0, Math.min(100, Math.round(percent)))
  const size = 124
  const r = 58
  const c = 2 * Math.PI * r
  return (
    <div data-testid="atlas-head-dial" style={DIAL_WRAP}>
      <p style={{ ...EYEBROW, textAlign: 'center' }}>Course progress</p>
      <div role="img" aria-label={`Course progress ${pct}% complete`} style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden style={{ display: 'block' }}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" style={{ stroke: 'var(--color-atlas-nav-rule)' }} strokeWidth={3} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            /* Charcoal once access has ended — the column dial's own rule. */
            style={{ stroke: expired ? 'var(--color-neutral-800)' : 'var(--color-compass-page-button)' }}
            strokeWidth={5}
            strokeLinecap="round"
            strokeDasharray={`${(c * pct) / 100} ${c}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </svg>
        <div aria-hidden style={DIAL_TEXT}>
          <span style={DIAL_FIGURE}>{pct}%</span>
          <span style={DIAL_CAPTION}>Complete</span>
        </div>
      </div>
    </div>
  )
}

const RULE_LINE = 'var(--color-border-subtle)'

/* 16 between everything, rules included — it was 24 between the pace section
   and the score while nothing was drawn between them. */
const COLUMN: CSSProperties = { display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 16, paddingTop: 24 }
const PACE: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 16 }
const BLOCK: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 11 }
const SCORE: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 8 }
const EYEBROW: CSSProperties = { ...ATLAS_SECTION_EYEBROW, textAlign: 'left' }
const RULE: CSSProperties = { display: 'block', height: 1, background: RULE_LINE }
const ICON_ROW: CSSProperties = { display: 'flex', alignItems: 'center', gap: 12 }
const ICON: CSSProperties = {
  display: 'inline-flex',
  flexShrink: 0,
  width: 34,
  justifyContent: 'center',
  alignSelf: 'flex-start',
  marginTop: 3,
  color: 'var(--color-compass-page-button)',
}
const ICON_RULE: CSSProperties = { alignSelf: 'stretch', width: 1, flexShrink: 0, margin: '3px 0', background: RULE_LINE }
const STACK: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }

const SERIF: CSSProperties = {
  fontFamily: 'var(--font-heading-serif)',
  fontFeatureSettings: '"lnum"',
  color: 'var(--color-text-primary)',
}
const FIGURE_LARGE: CSSProperties = { ...SERIF, fontSize: 34, lineHeight: '34px', letterSpacing: '-0.04em' }
const FIGURE_MEDIUM: CSSProperties = { ...SERIF, fontSize: 22, lineHeight: '24px', letterSpacing: '-0.03em' }
/* ONE SIZE for the pace name, the goal date and the score band (2026-12-11,
   Jillienne: "these 3 font styles should be similar size") — it was 19 under
   the pace's 22, which read as three different kinds of fact. */
const FIGURE_SMALL: CSSProperties = FIGURE_MEDIUM

const NOTE: CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontSize: 11,
  lineHeight: '15px',
  color: 'var(--color-text-secondary)',
}
/* The name, with the rate riding beside it — "Accelerated 12h 30m" on the
   planner's cards. Wraps under the name when the column is too narrow. */
const PACE_LINE: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 7 }
const PACE_RATE: CSSProperties = { fontFamily: 'var(--font-body)', fontSize: 12, lineHeight: '15px', color: 'var(--color-text-secondary)' }
const NOTE_LATE: CSSProperties = { ...NOTE, fontWeight: 600, color: 'var(--color-error-600)' }


const CHIP: CSSProperties = {
  display: 'inline-flex',
  alignSelf: 'flex-start',
  alignItems: 'center',
  height: 24,
  padding: '0 10px',
  borderRadius: 5,
  fontFamily: 'var(--font-body)',
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: '0.07em',
  textTransform: 'uppercase',
  whiteSpace: 'nowrap',
}
/* A soft top-to-bottom wash of the status colour, as the canvas draws it —
   mixed from the status tokens over the card surface rather than typed. */
const wash = (token: string, from: number, to: number) =>
  `linear-gradient(180deg, color-mix(in srgb, var(${token}) ${from}%, var(--color-neutral-50)) 0%, color-mix(in srgb, var(${token}) ${to}%, var(--color-neutral-50)) 100%)`
const CHIP_TONE: Record<PaceDateTone, CSSProperties> = {
  ahead: { background: wash('--color-success-200', 35, 65), color: 'var(--color-success-700)' },
  ontrack: { background: wash('--color-success-100', 30, 75), color: 'var(--color-success-700)' },
  amber: { background: wash('--color-warning-100', 55, 100), color: 'var(--color-warning-800)' },
  red: { background: wash('--color-error-100', 35, 70), color: 'var(--color-error-600)' },
  grey: { background: wash('--color-neutral-100', 45, 100), color: 'var(--color-neutral-800)' },
}

const SCORE_LINE: CSSProperties = { ...FIGURE_SMALL, margin: 0 }
/* The percentage is the band's own serif, at the band's size (2026-12-11,
   Jillienne: "fix the performance score percentage to be the serif font") —
   it was 15px Open Sans in grey beside a 22px serif word. */
const SCORE_FIGURE: CSSProperties = { fontFamily: 'inherit' }

const DIAL_WRAP: CSSProperties = { flex: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }
const DIAL_TEXT: CSSProperties = {
  position: 'absolute',
  inset: 0,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 2,
  textAlign: 'center',
}
const DIAL_FIGURE: CSSProperties = {
  fontFamily: 'var(--font-heading-serif)',
  fontFeatureSettings: '"lnum"',
  fontSize: 32,
  lineHeight: '26px',
  letterSpacing: '-0.05em',
  color: 'var(--color-text-primary)',
}
const DIAL_CAPTION: CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontWeight: 600,
  fontSize: 9,
  lineHeight: '14px',
  letterSpacing: '0.18em',
  textTransform: 'uppercase',
  color: 'var(--color-compass-page-eyebrow)',
}
