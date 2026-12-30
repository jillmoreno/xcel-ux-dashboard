import { dateFromIso, daysBetween, formatPaceDateLong, isoPlusDays } from '@/lib/studyPace'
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
 *
 * ⚠ THE TEN-DAY GOAL CROSSED TOO, the same day (Jillienne: "yes, use the
 * ten-day goal date on Home, but keep the access ends date in the top part").
 * See `tenDayGoal` below. The Course Access band above the column still
 * prints the day access ends; this column no longer counts to it.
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

/**
 * V4'S GOAL DATE: TEN DAYS AFTER ACCESS BEGAN, and the plan that reaches it —
 * 2026-12-29. On the planner: "The goal date is set for the learner. It is ten
 * days after their access began", and "A new learner's plan is the one that
 * reaches the goal date, not Steady".
 *
 * ⚠ THE DAY ACCESS BEGAN IS SCENARIO DATA, NOT A FIXTURE. This Home holds the
 * day access ENDS (the Expires control, or the card's own date) and nothing
 * about when it began, so the start is read off the Progress control: a
 * learner at 36% is taken to be four of the ten days in, which is the
 * planner's own V4 learner ("enrolled four days ago"). The moment a real
 * enrolment date reaches the page it goes in as `accessStartIso` and the
 * derivation below is skipped.
 *
 * ⚠ SO A LEARNER WHO KEEPS THE PLAN IS ALWAYS ON TRACK, and behind, ahead and
 * the rest are reached the way they already were — Pace standing and Pace
 * status on the demo bar, which scale the rate. What changed is that Behind
 * your goal date is now reachable WITHOUT a scenario: the goal is no longer
 * the day access ends, so a slow rate lands past it and still inside access.
 *
 * ⚠ ALWAYS INSIDE THE ACCESS WINDOW — 2026-12-29, Jillienne, answering "should
 * the demo be able to show a goal date that has gone?": "no, the goal date
 * should be within the Access Starts / Access Ends date range." So the goal
 * is never before the day access began and never after the day it ends. With
 * seven days of access the goal is seven days out, not ten; once access has
 * ended the goal is the day it ended, not a date after it.
 *
 * ⚠ INSIDE THE WINDOW IS NOT THE SAME AS AHEAD OF TODAY. A real learner who
 * enrolled three weeks ago, with access still running, is past a goal that
 * sits inside their window, and reads "11 days over". The demo is given no
 * control for that, on purpose: its start follows progress.
 */
export const GOAL_DAYS = 10

export function tenDayGoal(input: {
  today: Date
  /** Coursework done, 0–100. Only read when there is no `accessStartIso`. */
  percent: number
  /** Minutes of course work left. */
  remainingMins: number
  /** Whole days from today to the end of access, when there is one. */
  accessDays?: number | null
  accessStartIso?: string
}): { accessStartIso: string; goalIso: string; goalDays: number; planDays: number; planMinsPerWeek: number } {
  const { today, percent, remainingMins, accessDays } = input
  const given = input.accessStartIso ? dateFromIso(input.accessStartIso) : null
  /* At least one of the ten days is always left to a derived learner: nobody
     is 100% of the way through a course they have not finished. */
  const elapsed = given ? daysBetween(given, today) : Math.min(GOAL_DAYS - 1, Math.max(0, Math.round((percent / 100) * GOAL_DAYS)))
  const uncapped = GOAL_DAYS - elapsed
  /* Clamped to [the day access began, the day it ends], both counted from
     today. The end wins over the ten days; the start wins over a window that
     closes before it opens, which only bad data can produce. */
  const capped = accessDays != null ? Math.min(uncapped, accessDays) : uncapped
  const goalDays = Math.max(-elapsed, capped)
  /* A goal that has gone cannot be planned for; the plan is then the ten
     days' own rate, and the projection says how far past the date it lands. */
  const planDays = Math.max(1, goalDays)
  return {
    accessStartIso: isoPlusDays(today, -elapsed),
    goalIso: isoPlusDays(today, goalDays),
    goalDays,
    planDays,
    planMinsPerWeek: (Math.max(0, remainingMins) / planDays) * 7,
  }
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
  finishedLine: 'Keep practicing while you still have access to the course, and get ready for your state exam.',
} as const

export function paceKpis(input: {
  status: PaceDateStatus
  today: Date
  goalIso: string
  accessIso?: string
  /** The same figure `paceDateStatus` was given. */
  observedMinsPerWeek: number
  /** The count the Course Access band prints, so Time left to practice and
   *  the band above it are one number. Calendar days when not given. */
  accessDaysLeft?: number | null
}): PaceKpis {
  const { status, today, goalIso, accessIso, observedMinsPerWeek } = input
  const base = { key: status.key, ...PILLS[status.key] }

  if (status.key === 'finished') {
    const calendar = daysTo(today, accessIso)
    const left = calendar != null && calendar > 0 && input.accessDaysLeft != null ? input.accessDaysLeft : calendar
    const date = accessIso ? formatKeyDate(accessIso) : ''
    /* ⚠ NO FIGURE ONCE ACCESS HAS ENDED (2026-12-29). It read "Access ended",
       which nothing could draw: the Home hides this column when access has
       expired. Jillienne, of that state: "if the proto cant show it...why are
       we showing it?" A caller that does pass a date that has gone gets the
       pill and the sentence, and no count. */
    const figure = left == null || left < 0 ? '' : left === 0 ? PACE_KPI_COPY.today : plural(left, 'day', 'days')
    return {
      ...base,
      goal: null,
      pace: null,
      finish: null,
      practice:
        left == null || left < 0 || !accessIso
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
