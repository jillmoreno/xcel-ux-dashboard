import type { CSSProperties, ReactNode } from 'react'
import { Bullseye, CalendarThin, GaugeLight } from '@/icons'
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
 * ⚠ V4'S CONTENT IN THE 11 DECEMBER COLUMN'S STYLE (2026-12-29, Jillienne,
 * with a picture of the old column: "i want to update so the style is still
 * consistent with the existing"). The first cut drew V4's own narrow card:
 * bare figures and a 4px stroke in the status's colour down the left. That
 * read as a different component from the one it replaces. So:
 *   - EVERY FIGURE IS THE OLD ROW: the eyebrow, a 34 icon, a hairline, the
 *     figure. Same sizes, same 16 between rows, same rules.
 *   - A COUNT'S DATE IS THE SMALL LINE UNDER IT, where the old column put
 *     "June 5" under "25 days". V4 sets it beside the count after a dot;
 *     with the icon back there is no room beside. It is the same fact, and
 *     still the only thing under any figure — no sentence is.
 *   - NO STROKE. The pill carries the status's colour, as it did. The tone
 *     is still on the section (`data-tone`) for anyone who wants it back.
 *
 * WHAT IS STILL V4'S
 *   - THREE KPIs IN V4'S ORDER: Time to your goal date, Your current pace,
 *     Projected finish. It was Projected finish, pace, goal date.
 *   - The pace is the rate spelled out, with no Accelerated / Steady /
 *     Relaxed name — so its icon is the plain gauge, never the pace glyphs.
 *   - FINISHED IS ITS OWN CARD: the pill, Time left to practice, a sentence.
 *
 * ⚠ The Performance score at the foot is this Home's, not the planner's, and
 * is drawn as before: it is not part of the pace verdict.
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
        <section aria-label="Study pace" data-tone={tone} style={PACE}>
          {kpis ? (
            <>
              <span data-testid="atlas-pace-status" data-status={kpis.key} style={{ ...PILL, ...PILL_TONE[kpis.tone] }}>
                {kpis.pill}
              </span>

              {kpis.goal ? <Count kpi="goal" count={kpis.goal} icon={<Bullseye size={30} aria-hidden />} lead /> : null}

              {kpis.pace ? (
                <>
                  <span aria-hidden style={RULE} />
                  <Row kpi="pace" eyebrow={kpis.pace.eyebrow} icon={<GaugeLight size={33} aria-hidden />}>
                    {/* Read as one phrase — "5 hours 20 minutes a week" — not
                        as four separate pieces. */}
                    <p style={FIGURE_LINE} aria-label={kpis.pace.spoken}>
                      {kpis.pace.parts.length ? (
                        <>
                          {kpis.pace.parts.map((p) => (
                            <span key={p.w} aria-hidden style={PART}>
                              <span style={FIGURE_MEDIUM}>{p.n}</span> <span style={UNIT}>{p.w}</span>
                            </span>
                          ))}
                          <span aria-hidden style={UNIT}>
                            a week
                          </span>
                        </>
                      ) : (
                        <span aria-hidden style={FIGURE_MEDIUM}>
                          {kpis.pace.words}
                        </span>
                      )}
                    </p>
                  </Row>
                </>
              ) : null}

              {kpis.finish ? (
                <>
                  <span aria-hidden style={RULE} />
                  <Row kpi="finish" eyebrow={kpis.finish.eyebrow} icon={<CalendarThin size={34} aria-hidden />}>
                    <p style={FIGURE_LINE} aria-label={kpis.finish.spoken}>
                      <span aria-hidden style={FIGURE_MEDIUM}>
                        {kpis.finish.figure}
                      </span>
                    </p>
                  </Row>
                </>
              ) : null}

              {/* ⚠ FINISHED: one figure and one sentence. The goal date, the
                  pace and the projection have nothing left to say. */}
              {kpis.practice ? <Count kpi="practice" count={kpis.practice} icon={<CalendarThin size={34} aria-hidden />} lead /> : null}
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

/** One figure row, the 11 December column's own: the eyebrow, then a 34 icon,
 *  a hairline, and the figure. */
function Row({ kpi, eyebrow, icon, children }: { kpi: string; eyebrow: string; icon: ReactNode; children: ReactNode }) {
  return (
    <div data-kpi={kpi} style={BLOCK}>
      <p style={EYEBROW}>{eyebrow}</p>
      <div style={ICON_ROW}>
        <span aria-hidden style={ICON}>
          {icon}
        </span>
        <span aria-hidden style={ICON_RULE} />
        <span style={STACK}>{children}</span>
      </div>
    </div>
  )
}

/** "MAY 21" as the old column's note wrote a date: "May 21". */
const noteCase = (s: string) => s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase())

/** A count over its date — "6 days", then "Sept 28" — as the old column drew
 *  "25 days" over "June 5". One phrase to a screen reader. */
function Count({ kpi, count, icon, lead = false }: { kpi: string; count: PaceKpiCount; icon: ReactNode; lead?: boolean }) {
  return (
    <Row kpi={kpi} eyebrow={count.eyebrow} icon={icon}>
      <p style={COUNT_STACK} aria-label={count.spoken}>
        <span aria-hidden style={lead ? FIGURE_LARGE : FIGURE_MEDIUM}>
          {count.figure}
        </span>
        {count.beside ? (
          <span aria-hidden style={NOTE}>
            {noteCase(count.beside)}
          </span>
        ) : null}
      </p>
    </Row>
  )
}

const RULE_LINE = 'var(--color-border-subtle)'

/* Every measure below is `AtlasPaceDatesColumn`'s, value for value. They are
   repeated rather than imported because that file is not to be touched, and
   it exports none of them. */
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
const NOTE: CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontSize: 11,
  lineHeight: '15px',
  color: 'var(--color-text-secondary)',
}
/* The pace's small words — "hours", "minutes", "a week" — in the old pace
   rate's size, beside the old pace figure's. */
const UNIT: CSSProperties = { fontFamily: 'var(--font-body)', fontSize: 12, lineHeight: '15px', color: 'var(--color-text-secondary)' }
/* One line, wrapping where the column is too narrow for it: "12 hours 30
   minutes a week" takes two lines here and one on the planner. */
const FIGURE_LINE: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 6, rowGap: 2, margin: 0 }
const COUNT_STACK: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 3, margin: 0 }
const PART: CSSProperties = { display: 'inline-flex', alignItems: 'baseline', columnGap: 4, whiteSpace: 'nowrap' }
const LINE: CSSProperties = { ...NOTE, margin: 0, fontSize: 12, lineHeight: '17px' }

/* The old chip, except that it may wrap: "Your access will run out" is wider
   than the column at the chip's tracking. */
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

const SCORE_LINE: CSSProperties = { ...FIGURE_MEDIUM, margin: 0 }
