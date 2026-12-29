import { dateFromIso, daysBetween, formatPaceDateLong } from '@/lib/studyPace'
import { formatKeyDate, type PaceDateStatus, type PaceDateStatusKey } from './paceDateStatus'

/**
 * THE PACE COLUMN AS THE PLANNER'S KPI CARD — 2026-12-29, from Compass's
 * Study planner V4 (`compass-ux-hub`, `public/demos/final-mvp-planner-v4`,
 * decided 2026-12-28). Jillienne: "update the Atlas home page based on the
 * decisions we made in the study planner of compass and the updated KPI
 * Cards".
 *
 * ⚠ A READING OF `paceDateStatus`, NOT A SECOND RULE. Which status the learner
 * is in — the precedence, the seven days, the projection — is still that
 * file's, untouched. This one only says how V4 words and orders what it
 * found: three KPIs, the time to the goal date first, the pace as plain hours
 * a week, the projected finish as a date.
 *
 * WHAT V4 DECIDED THAT IS HERE
 *   - The pill's words, in sentence case (the pill draws them in capitals).
 *   - "Time to your goal date" leads: the count, then the date beside it.
 *     Today reads "Today"; a date that has gone reads "7 days over" ("i hate
 *     the word Passed").
 *   - "Your current pace" is the logged rate spelled out, then "a week". No
 *     Accelerated / Steady / Relaxed name, no line under it.
 *   - "Projected finish" is the date and nothing else.
 *   - Finished is a different card: "Congrats, you finished!", one figure —
 *     Time left to practice, counted to the day access ends — and a sentence.
 *
 * WHAT V4 DECIDED THAT IS NOT, each for a reason this Home already has
 *   - THE EXAM SENTENCE. V4 draws a booked exam as one line under the KPIs.
 *     Step 3 beside this column owns the exam date (2026-12-11, "remove the
 *     state exam here"), so the line would say it twice a hand's width apart.
 *   - THE OPTIONS. Home has no Change plan to open (2026-12-11, "remove the
 *     options section").
 *   - THE TEN-DAY GOAL. V4 sets the goal date ten days after access began and
 *     gives the learner the 28-hour week that reaches it. This Home's goal is
 *     still the day access ends, and its plan is still `studyPace`'s. That is
 *     a change to the model, not to the card, and it is not made here.
 */
export type PaceKpiTone = 'green' | 'blue' | 'amber' | 'red' | 'grey'

/* ⚠ V4'S OWN, LETTER FOR LETTER — `final-mvp-planner-v4`, "What decides the
   pill". Ahead of schedule is BLUE there; the 11 December board drew it as a
   deeper green, which the planner's own notes found hard to tell from on
   track. */
const PILLS: Record<PaceDateStatusKey, { pill: string; tone: PaceKpiTone }> = {
  finished: { pill: 'Congrats, you finished!', tone: 'green' },
  none: { pill: 'Not started', tone: 'grey' },
  access: { pill: 'Your access will run out', tone: 'red' },
  exam: { pill: 'You will miss your exam', tone: 'red' },
  close: { pill: 'Cutting it close', tone: 'amber' },
  goal: { pill: 'Behind your goal date', tone: 'amber' },
  ahead: { pill: 'Ahead of schedule', tone: 'blue' },
  ontrack: { pill: 'You are on track', tone: 'green' },
}

/** A count and what sits beside it: "6 days" · "SEPT 28". `spoken` is the
 *  whole figure as one phrase, for the label a screen reader hears. */
export type PaceKpiCount = { eyebrow: string; figure: string; beside: string; spoken: string }

export type PaceKpis = {
  key: PaceDateStatusKey
  pill: string
  tone: PaceKpiTone
  /** Under way or not started: the three KPIs. Null once finished. */
  goal: PaceKpiCount | null
  pace: {
    eyebrow: string
    /** "12" "hours", "30" "minutes" — the number large, its word small. Empty
     *  when the pace is words. */
    parts: { n: string; w: string }[]
    /** "Not started", when there is no rate to print. */
    words: string
    spoken: string
  } | null
  finish: { eyebrow: string; figure: string; spoken: string } | null
  /** Finished only: the days to the end of access. Null without an access date. */
  practice: PaceKpiCount | null
  /** Finished only: the sentence under the figure. */
  line: string
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** Whole days from `today` to `iso`; negative once it has gone. */
function daysTo(today: Date, iso: string | undefined): number | null {
  const d = iso ? dateFromIso(iso) : null
  return d ? daysBetween(today, d) : null
}

/** "5 hours 20 minutes" as parts, to the five minutes `paceDateStatus` rounds
 *  the rate to — so the pace printed is the pace the verdict was read off. */
export function paceRateParts(minsPerWeek: number): { n: string; w: string }[] {
  const m = Math.max(0, Math.round(minsPerWeek / 5) * 5)
  const h = Math.floor(m / 60)
  const r = m % 60
  const parts: { n: string; w: string }[] = []
  if (h) parts.push({ n: String(h), w: h === 1 ? 'hour' : 'hours' })
  if (r || !h) parts.push({ n: String(r), w: r === 1 ? 'minute' : 'minutes' })
  return parts
}

export const PACE_KPI_COPY = {
  goal: 'Time to your goal date',
  pace: 'Your current pace',
  finish: 'Projected finish',
  practice: 'Time left to practice',
  week: 'a week',
  today: 'Today',
  over: 'over',
  notStarted: 'Not started',
  accessEnded: 'Access ended',
  finishedLine: 'Keep practicing while you still have access to the course, and get ready for your state exam.',
} as const

export function paceKpis(input: {
  status: PaceDateStatus
  today: Date
  goalIso: string
  accessIso?: string
  /** The same figure `paceDateStatus` was given. */
  observedMinsPerWeek: number
}): PaceKpis {
  const { status, today, goalIso, accessIso, observedMinsPerWeek } = input
  const base = { key: status.key, ...PILLS[status.key] }

  if (status.key === 'finished') {
    const left = daysTo(today, accessIso)
    const date = accessIso ? formatKeyDate(accessIso) : ''
    const figure = left == null ? '' : left < 0 ? PACE_KPI_COPY.accessEnded : left === 0 ? PACE_KPI_COPY.today : plural(left, 'day', 'days')
    return {
      ...base,
      goal: null,
      pace: null,
      finish: null,
      practice:
        left == null || !accessIso
          ? null
          : { eyebrow: PACE_KPI_COPY.practice, figure, beside: date, spoken: `${figure}, ${formatPaceDateLong(accessIso)}` },
      line: PACE_KPI_COPY.finishedLine,
    }
  }

  /* The first KPI is decided by the goal date alone. It does not read the pill. */
  const toGoal = daysTo(today, goalIso) ?? 0
  const goalFigure = toGoal < 0 ? `${plural(-toGoal, 'day', 'days')} ${PACE_KPI_COPY.over}` : toGoal === 0 ? PACE_KPI_COPY.today : plural(toGoal, 'day', 'days')
  const goalLong = formatPaceDateLong(goalIso)

  /* ⚠ "NOT STARTED" IS READ OFF THE STATUS, not off the rate: before the
     learner starts, the Home passes no rate and the projection is the plan's. */
  const parts = status.key === 'none' ? [] : paceRateParts(observedMinsPerWeek)
  const rateSpoken = `${parts.map((p) => `${p.n} ${p.w}`).join(' ')} ${PACE_KPI_COPY.week}`

  return {
    ...base,
    goal: {
      eyebrow: PACE_KPI_COPY.goal,
      figure: goalFigure,
      beside: formatKeyDate(goalIso),
      spoken: toGoal > 0 ? `${goalFigure} until your goal date, ${goalLong}` : `${goalFigure}, ${goalLong}`,
    },
    pace: {
      eyebrow: PACE_KPI_COPY.pace,
      parts,
      words: parts.length ? '' : PACE_KPI_COPY.notStarted,
      spoken: parts.length ? rateSpoken : PACE_KPI_COPY.notStarted,
    },
    finish: {
      eyebrow: PACE_KPI_COPY.finish,
      figure: status.projectedIso ? formatKeyDate(status.projectedIso) : '\u2014',
      spoken: status.projectedIso ? formatPaceDateLong(status.projectedIso) : 'Nothing scheduled',
    },
    practice: null,
    line: '',
  }
}
