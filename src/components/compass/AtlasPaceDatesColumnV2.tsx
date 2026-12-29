import type { CSSProperties } from 'react'
import { ATLAS_SECTION_EYEBROW } from './atlasSectionEyebrow'
import type { shortOnTime } from './paceDateStatus'
import type { PaceKpiCount, PaceKpis, PaceKpiTone } from './paceKpis'

/**
 * THE ATLAS HOME'S PACE COLUMN, AS THE PLANNER'S KPI CARD — 2026-12-29, from
 * Compass's Study planner V4 (decided there 2026-12-28).
 *
 * ⚠ A SIBLING OF `AtlasPaceDatesColumn`, chosen at the Home's call site by
 * `atlas-home-pacing-kpis`. That file is untouched, and so is the rule both
 * read (`paceDateStatus`). What V4 changes is `paceKpis.ts`'s to say; this
 * file lays it out.
 *
 * WHAT IS DIFFERENT FROM THE 11 DECEMBER COLUMN
 *   - THREE KPIs IN V4'S ORDER: Time to your goal date, Your current pace,
 *     Projected finish. It was Projected finish, pace, goal date.
 *   - A FIGURE STANDS ALONE. No icon and hairline beside it, no line under
 *     it. V4 took the lines off ("remove these"), and its narrow card is this
 *     shape exactly: each KPI under a rule.
 *   - THE COLOURED EDGE. A stroke down the left of the pill and the KPIs in
 *     the status's colour, so the verdict is on the whole card.
 *   - FINISHED IS ITS OWN CARD: the pill, Time left to practice, a sentence.
 *
 * ⚠ THE PLANNER'S CARD IS A ROW; THIS IS A COLUMN, because the Home's layout
 * is — the steps sit beside it. V4 stacks its three under 520px of card and
 * this column is 232, so it is V4's own narrow form rather than a new one.
 *
 * ⚠ The Performance score at the foot is this Home's, not the planner's, and
 * is drawn as before, outside the edge: it is not part of the pace verdict.
 */
export function AtlasPaceDatesColumnV2({
  kpis,
  noPace,
  score,
}: {
  /** The verdict, in V4's words. Null when no plan fits the window. */
  kpis: PaceKpis | null
  /** Why nothing fits, in the model's own words; drawn in the plan's place. */
  noPace?: ReturnType<typeof shortOnTime>
  /** Null hides the section (an expired course has no score to argue with). */
  score?: { band: string; percent: number } | null
}) {
  const tone: PaceKpiTone = kpis ? kpis.tone : 'red'
  return (
    <div style={COLUMN} data-testid="atlas-pace-kpis">
      {kpis || noPace ? (
        <section aria-label="Study pace" data-tone={tone} style={{ ...PACE, borderLeftColor: EDGE[tone] }}>
          {kpis ? (
            <>
              <span data-testid="atlas-pace-status" data-status={kpis.key} style={{ ...PILL, ...PILL_TONE[kpis.tone] }}>
                {kpis.pill}
              </span>

              {kpis.goal ? <Count kpi="goal" count={kpis.goal} lead /> : null}

              {kpis.pace ? (
                <>
                  <span aria-hidden style={RULE} />
                  <div data-kpi="pace" style={KPI}>
                    <p style={EYEBROW}>{kpis.pace.eyebrow}</p>
                    {/* Read as one phrase — "5 hours 20 minutes a week" — not
                        as four separate pieces. */}
                    <p style={FIGURE_LINE} aria-label={kpis.pace.spoken}>
                      {kpis.pace.parts.length ? (
                        <>
                          {kpis.pace.parts.map((p) => (
                            <span key={p.w} aria-hidden style={PART}>
                              <span style={NUM}>{p.n}</span> <span style={UNIT}>{p.w}</span>
                            </span>
                          ))}
                          <span aria-hidden style={UNIT}>
                            a week
                          </span>
                        </>
                      ) : (
                        <span aria-hidden style={WORDS}>
                          {kpis.pace.words}
                        </span>
                      )}
                    </p>
                  </div>
                </>
              ) : null}

              {kpis.finish ? (
                <>
                  <span aria-hidden style={RULE} />
                  <div data-kpi="finish" style={KPI}>
                    <p style={EYEBROW}>{kpis.finish.eyebrow}</p>
                    <p style={FIGURE_LINE} aria-label={kpis.finish.spoken}>
                      <span aria-hidden style={NUM}>
                        {kpis.finish.figure}
                      </span>
                    </p>
                  </div>
                </>
              ) : null}

              {/* ⚠ FINISHED: one figure and one sentence. The goal date, the
                  pace and the projection have nothing left to say. */}
              {kpis.practice ? <Count kpi="practice" count={kpis.practice} lead /> : null}
              {kpis.line ? <p style={LINE}>{kpis.line}</p> : null}
            </>
          ) : noPace ? (
            <>
              <span data-testid="atlas-pace-status" data-status="no-pace" data-wall={noPace.key} style={{ ...PILL, ...PILL_TONE.red }}>
                {noPace.tag}
              </span>
              <p style={LINE}>
                {noPace.line} {noPace.tail}
              </p>
            </>
          ) : null}
        </section>
      ) : null}

      {score && (kpis || noPace) ? <span aria-hidden data-testid="atlas-pace-score-rule" style={RULE} /> : null}
      {score ? (
        <section aria-label={`Performance score — ${score.band}`} style={SCORE}>
          <p style={EYEBROW}>Performance score</p>
          <p style={SCORE_LINE}>
            {score.band} {score.percent}%
          </p>
        </section>
      ) : null}
    </div>
  )
}

/** A count with its date beside it after a small dot: "6 days · SEPT 28". */
function Count({ kpi, count, lead = false }: { kpi: string; count: PaceKpiCount; lead?: boolean }) {
  return (
    <div data-kpi={kpi} style={KPI}>
      <p style={EYEBROW}>{count.eyebrow}</p>
      <p style={FIGURE_LINE} aria-label={count.spoken}>
        <span aria-hidden style={lead ? NUM_LEAD : NUM}>
          {count.figure}
        </span>
        {count.beside ? (
          <>
            <span aria-hidden style={DOT} />
            <span aria-hidden style={BESIDE}>
              {count.beside}
            </span>
          </>
        ) : null}
      </p>
    </div>
  )
}

const RULE_LINE = 'var(--color-border-subtle)'

const COLUMN: CSSProperties = { display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 16, paddingTop: 24 }
/* The edge is the section's own left border, so it runs the height of the
   pill and every KPI under it, however many there are. */
const PACE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 14,
  paddingLeft: 16,
  borderLeftWidth: 4,
  borderLeftStyle: 'solid',
}
const KPI: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6 }
const SCORE: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 8 }
const EYEBROW: CSSProperties = { ...ATLAS_SECTION_EYEBROW, textAlign: 'left' }
const RULE: CSSProperties = { display: 'block', height: 1, background: RULE_LINE }

const SERIF: CSSProperties = {
  fontFamily: 'var(--font-heading-serif)',
  fontFeatureSettings: '"lnum"',
  color: 'var(--color-text-primary)',
}
/* One line, wrapping where the column is too narrow for it: "12 hours 30
   minutes a week" takes two lines here and one on the planner. */
const FIGURE_LINE: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 7, rowGap: 2, margin: 0 }
/* The time to the goal date is first and largest; the other two are one size
   down — V4's own two sizes. */
const NUM_LEAD: CSSProperties = { ...SERIF, fontSize: 34, lineHeight: '36px', letterSpacing: '-0.04em' }
const NUM: CSSProperties = { ...SERIF, fontSize: 26, lineHeight: '30px', letterSpacing: '-0.03em' }
const UNIT: CSSProperties = { ...SERIF, fontSize: 16, lineHeight: '22px', letterSpacing: '-0.01em' }
const WORDS: CSSProperties = { ...SERIF, fontSize: 22, lineHeight: '30px', letterSpacing: '-0.03em' }
const PART: CSSProperties = { display: 'inline-flex', alignItems: 'baseline', columnGap: 5, whiteSpace: 'nowrap' }
const BESIDE: CSSProperties = { ...SERIF, fontSize: 15, lineHeight: '22px', letterSpacing: '0.01em', whiteSpace: 'nowrap' }
const DOT: CSSProperties = { alignSelf: 'center', width: 4, height: 4, borderRadius: '50%', flexShrink: 0, background: 'var(--color-neutral-300)' }
const LINE: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 12,
  lineHeight: '17px',
  color: 'var(--color-text-secondary)',
}

const PILL: CSSProperties = {
  display: 'inline-flex',
  alignSelf: 'flex-start',
  alignItems: 'center',
  minHeight: 24,
  padding: '3px 10px',
  borderRadius: 5,
  fontFamily: 'var(--font-body)',
  fontSize: 11,
  fontWeight: 700,
  lineHeight: '16px',
  letterSpacing: '0.07em',
  textTransform: 'uppercase',
}
/* The old column's wash, mixed from the status tokens over the card surface.
   Blue is new here: V4's Ahead of schedule. */
const wash = (token: string, from: number, to: number) =>
  `linear-gradient(180deg, color-mix(in srgb, var(${token}) ${from}%, var(--color-neutral-50)) 0%, color-mix(in srgb, var(${token}) ${to}%, var(--color-neutral-50)) 100%)`
const PILL_TONE: Record<PaceKpiTone, CSSProperties> = {
  green: { background: wash('--color-success-100', 30, 75), color: 'var(--color-success-700)' },
  blue: { background: wash('--color-info-blue-100', 45, 100), color: 'var(--color-info-blue-500)' },
  amber: { background: wash('--color-warning-100', 55, 100), color: 'var(--color-warning-800)' },
  red: { background: wash('--color-error-100', 35, 70), color: 'var(--color-error-600)' },
  grey: { background: wash('--color-neutral-100', 45, 100), color: 'var(--color-neutral-800)' },
}
const EDGE: Record<PaceKpiTone, string> = {
  green: 'var(--color-success-700)',
  blue: 'var(--color-info-blue-500)',
  amber: 'var(--color-warning-800)',
  red: 'var(--color-error-600)',
  grey: 'var(--color-neutral-300)',
}

const SCORE_LINE: CSSProperties = { ...SERIF, fontSize: 22, lineHeight: '24px', letterSpacing: '-0.03em', margin: 0 }
