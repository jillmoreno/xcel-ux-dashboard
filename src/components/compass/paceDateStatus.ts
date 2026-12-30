import { dateFromIso, daysBetween, formatPaceDateLong, isoPlusDays } from '@/lib/studyPace'

/**
 * THE PACE VERDICT, READ OFF THE DATES — 2026-12-11, from the design canvas
 * "Atlas Home — Pacing" (boards "Status on dates — the column rebuilt" and
 * "Home — pacing prototype"), which ported it from the Compass board "Status
 * on slack · the rebuilt card".
 *
 * ⚠ A SIBLING OF `paceStanding.ts`, NOT A CHANGE TO IT. That file is a lookup
 * on the RATE — five standings, one input — and two cards still read it. This
 * one is a verdict on the DATES: where the learner would finish at the rate
 * they are going, measured against the three walls in front of them.
 *
 * ⚠ THE PRECEDENCE IS THE POINT, and the three walls are not the same promise:
 *   1. ACCESS END cannot be moved at all        → red, and it outranks everything
 *   2. an EXAM seat costs money to move         → red
 *   3. a GOAL date is one the learner chose     → amber, and it ranks last
 * AHEAD is the only status still read off the rate — beating your own plan
 * cannot be a false alarm, because nothing is at risk.
 *
 * ⚠ `CLOSE_DAYS` IS THE ONE GUESS. Everything else here is arithmetic.
 */
export const CLOSE_DAYS = 7
/**
 * THE GUESS, ANSWERED FOR THE KPI COLUMN — 2026-12-29, Jillienne: "cutting it
 * close should be closer to 3 days." Fewer than three days between the
 * projected finish and a booked exam.
 *
 * ⚠ A SECOND NUMBER, NOT A NEW VALUE FOR THE FIRST. The 11 December column
 * still reads seven, so `atlas-home-pacing-kpis` off draws it exactly as it
 * was. The Home passes this one as `closeDays` when the flag is on. When the
 * flag is retired on, this becomes `CLOSE_DAYS` and the parameter goes.
 */
export const CLOSE_DAYS_KPI = 3

export type PaceDateStatusKey = 'finished' | 'none' | 'access' | 'exam' | 'close' | 'goal' | 'ahead' | 'ontrack'
export type PaceDateTone = 'ahead' | 'ontrack' | 'amber' | 'red' | 'grey'

/* ⚠ THE BOARD'S OWN EIGHT, LETTER FOR LETTER — "Status on slack · the rebuilt
   card", `statusOf`. Jillienne, 2026-12-11, with that board as a PDF: "these
   are the details, and they should map 1:1 to the logic shown on this page".
   The planner prototype beside it says "You are on track"; this board does
   not, and this board is the one named. */
const TAGS: Record<PaceDateStatusKey, { tag: string; tone: PaceDateTone }> = {
  finished: { tag: 'Finished', tone: 'ontrack' },
  none: { tag: 'Not Started', tone: 'grey' },
  access: { tag: 'Your Access Will Run Out', tone: 'red' },
  exam: { tag: 'You Will Miss Your Exam', tone: 'red' },
  close: { tag: 'Cutting It Close', tone: 'amber' },
  goal: { tag: 'Behind Your Goal Date', tone: 'amber' },
  ahead: { tag: 'Ahead of Schedule', tone: 'ahead' },
  ontrack: { tag: 'You Are On Track', tone: 'ontrack' },
}

/**
 * THE PLANNER'S THREE PACES, as the name of the rate the learner is keeping
 * (2026-12-11, Jillienne, with the planner's "What your week looks like"
 * cards: "current pacing should be based on these, Accelerated, Steady,
 * Relaxed. Incorporate those same icons.").
 *
 * ⚠ ON THE PLANNER THESE ARE PLANS THE LEARNER PICKS, with fixed hours. Home
 * has no picker, so here the name is READ OFF THE RATE against the goal:
 * above it, on it, below it. `PACE_BAND` is the width of "on it".
 */
export type PaceName = 'Accelerated' | 'Steady' | 'Relaxed'
export const PACE_BAND = 0.05
export function paceNameFor(rateMins: number, goalMins: number): PaceName | null {
  if (!(rateMins > 0) || !(goalMins > 0)) return null
  const ratio = rateMins / goalMins
  return ratio > 1 + PACE_BAND ? 'Accelerated' : ratio < 1 - PACE_BAND ? 'Relaxed' : 'Steady'
}

export type PaceDateInput = {
  today: Date
  /** Coursework is done — the whole pacing question closes. */
  finished: boolean
  /** The plan's own weekly minutes (`paceFit.minsPerWeek`). */
  planMinsPerWeek: number
  /** How long the plan takes (`paceFit.days`). */
  planDays: number
  /**
   * What the learner is actually doing, in minutes a week. 0 is "nothing
   * logged".
   *
   * ⚠ SCENARIO DATA TODAY, NOT A MEASUREMENT. Nothing in the product observes
   * a rate yet; the Home passes the plan scaled by the demo bar's Pace
   * standing arm (`observedHoursFor`). The moment real week minutes reach the
   * page they go in here and nothing below changes.
   */
  observedMinsPerWeek: number
  /** The date the plan lands on (`paceFit.finishIso`) — the learner's goal. */
  goalIso: string
  accessIso?: string
  examIso?: string
  /** The plan's own day: minutes a study day, and study days a week. They
   *  price the options block; without them it is not drawn. */
  planMinsPerDay?: number
  planDaysPerWeek?: number
  /** How near a booked exam counts as Cutting it close. `CLOSE_DAYS` when
   *  not given; the KPI column passes `CLOSE_DAYS_KPI`. */
  closeDays?: number
}

/** One way out, on the options block. `dead` is drawn greyed and dashed — a
 *  fact about the situation, not a control somebody switched off. */
export type PaceOption = { id: 'plan' | 'rate' | 'date'; dead: boolean; eyebrow: string; big: string; note: string; out: string }
export type PaceOptions = { line: string; tail: string; head: string; options: PaceOption[] }

/** The most a day the planner will ask of anyone — the board's `CEILING`. */
export const OPTION_CEILING_MINS = 600

export type PaceDateStatus = {
  key: PaceDateStatusKey
  tag: string
  tone: PaceDateTone
  /** Where the OBSERVED rate lands. Null with no rate, or when finished. */
  projectedIso: string | null
  projectedDays: number | null
  /** "5h 20m a week" — or the state's own words when there is no rate. */
  paceFigure: string
  /** Which of the planner's three paces the CURRENT rate is — null with no
   *  rate, and once finished. The figure is this name; `paceRate` rides beside it. */
  paceName: PaceName | null
  /** "3h 40m" — the rate itself, beside the name. Empty with no rate. */
  paceRate: string
  /** "Your plan is 7h 30m a week" */
  planLine: string
  goalFigure: string
  goalNote: string
  /** The first row: "Projected finish" over a count and a date, a dash when
   *  there is no rate, "Finished · Done" once the course is. */
  finish: { eyebrow: string; big: string; note: string }
  /** "NOV 21", or "Not set". */
  examFigure: string
  examNote: string
  /** The exam falls BEFORE the projected finish — the one case coloured. */
  examBefore: boolean
  /** Drawn only when a date WILL be missed: goal, exam, access. Cutting it
   *  close gets none — that learner makes their exam. */
  options: PaceOptions | null
  /** The projection lands after the goal. */
  goalLate: boolean
}

/** "7h 30m" — the design's own shape for a weekly rate. */
export function formatWeekMins(mins: number): string {
  const m = Math.max(0, Math.round(mins))
  const h = Math.floor(m / 60)
  const r = m % 60
  if (!m) return '0m'
  if (!h) return `${r}m`
  return `${h}h${r ? ` ${String(r).padStart(2, '0')}m` : ''}`
}


/** "17h 55m", "45m", "2h 5m" — the board's `hm`, for work left and a day's study. */
export function formatWorkMins(mins: number): string {
  const m = Math.max(0, Math.round(mins))
  const h = Math.floor(m / 60)
  const r = m % 60
  if (!h) return `${r}m`
  return r ? `${h}h ${r}m` : `${h}h`
}

/** "7.5 hours" — to the half hour, and DOWN on a tie (the board's `roundHours`). */
export function roundHours(mins: number): string {
  const h = Math.floor(mins / 30 + 0.5 - 1e-9) / 2
  return `${h % 1 ? h.toFixed(1) : String(h)} ${h === 1 ? 'hour' : 'hours'}`
}

const KEY_MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUNE', 'JULY', 'AUG', 'SEPT', 'OCT', 'NOV', 'DEC']
/** "OCT 30" — the dates column's key form (the board's `fmtKey`). */
export function formatKeyDate(iso: string): string {
  const d = dateFromIso(iso)
  return d ? `${KEY_MONTHS[d.getMonth()]} ${d.getDate()}` : ''
}
const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`

/** Whole days from `fromIso` to `toIso`; positive when `toIso` is later. */
function slack(fromIso: string, toIso: string): number {
  const a = dateFromIso(fromIso)
  const b = dateFromIso(toIso)
  return a && b ? daysBetween(a, b) : 0
}

/**
 * THE WAYS OUT, RE-PRICED FOR THIS MODEL — the board's `options`, line for
 * line. Keep to the plan you have; the floor rate that still makes the date;
 * or the date moved to where the current rate lands.
 *
 * ⚠ "FITS" MEANS DIFFERENT THINGS FOR THE TWO DATES: the goal and access are
 * met by finishing ON them, the exam only by finishing the day BEFORE.
 * ⚠ NO "View Plan" — the board's cards open Change plan, and the Home has no
 * planner to open. The cards are facts here, not controls.
 */
function paceOptions(key: PaceDateStatusKey, input: PaceDateInput, projectedIso: string): PaceOptions | null {
  const { today, planMinsPerWeek, planDays, goalIso, accessIso, examIso, planMinsPerDay, planDaysPerWeek } = input
  const wall = key === 'goal' ? goalIso : key === 'exam' ? examIso : key === 'access' ? accessIso : undefined
  if (!wall || !planMinsPerDay || !planDaysPerWeek) return null
  const isExam = key === 'exam'
  const todayIso = isoPlusDays(today, 0)
  const wallDate = dateFromIso(wall)
  if (!wallDate) return null
  const lastOk = isExam ? isoPlusDays(wallDate, -1) : wall
  const remaining = (planMinsPerWeek * planDays) / 7
  const planDay = Math.round(planMinsPerDay / 5) * 5
  const everyDay = planDaysPerWeek >= 7
  /* Where the PLAN lands — not the goal, which on the board is a date the
     learner typed and can sit weeks past it. */
  const planFinishIso = isoPlusDays(today, Math.ceil(planDays))
  const options: PaceOption[] = []

  options.push(
    slack(planFinishIso, lastOk) >= 0
      ? {
          id: 'plan',
          dead: false,
          eyebrow: 'Keep to your plan',
          big: `${formatWorkMins(planDay)} a day`,
          note: `The plan you already have \u2014 ${everyDay ? 'every day' : `${planDaysPerWeek} days a week`}.`,
          out: `You\u2019d finish ${formatKeyDate(planFinishIso)}`,
        }
      : {
          id: 'plan',
          dead: true,
          eyebrow: 'Keep to your plan',
          big: 'Not enough',
          note: `Even at the ${formatWorkMins(planDay)} a day already scheduled, you finish after this date.`,
          out: '',
        },
  )

  /* The floor: minutes a day you must average from here, from the work left
     and the days left — not by re-cutting the schedule. */
  const daysTo = Math.max(1, slack(todayIso, lastOk))
  const needWk = remaining / (daysTo / 7)
  const perDay = (d: number) => Math.ceil(needWk / d / 15) * 15
  const own = perDay(planDaysPerWeek)
  const seven = perDay(7)
  if (own <= OPTION_CEILING_MINS) {
    options.push({ id: 'rate', dead: false, eyebrow: 'Make your date', big: `${formatWorkMins(own)} a day`, note: 'On each of the days you already study.', out: `You\u2019d finish ${formatKeyDate(lastOk)}` })
  } else if (seven <= OPTION_CEILING_MINS) {
    options.push({ id: 'rate', dead: false, eyebrow: 'Study every day', big: `${formatWorkMins(seven)} a day`, note: 'Every day, including Saturday and Sunday.', out: `You\u2019d finish ${formatKeyDate(lastOk)}` })
  } else {
    options.push({
      id: 'rate',
      dead: true,
      eyebrow: 'Study longer',
      big: 'Not enough days',
      note: `Even at ${formatWorkMins(OPTION_CEILING_MINS)} a day \u2014 the most the planner will ask of you \u2014 you finish after this date.`,
      out: '',
    })
  }

  if (key === 'access') {
    /* ⚠ DRAWN AND DEAD, NOT HIDDEN. A learner told their access will run out
       looks for the button that moves it; greyed, they can see there is not one. */
    options.push({ id: 'date', dead: true, eyebrow: 'Move the date', big: 'Not yours to move', note: 'Access ends when the course expires. It is the one date here nobody can push.', out: '' })
  } else {
    const projected = dateFromIso(projectedIso) as Date
    options.push({
      id: 'date',
      dead: false,
      eyebrow: isExam ? 'Move the exam' : 'Move your goal date',
      big: formatKeyDate(isExam ? isoPlusDays(projected, 1) : projectedIso),
      note: 'The earliest date that works.',
      out: 'Nothing else changes',
    })
  }

  const k = slack(todayIso, wall)
  const noun = isExam ? 'your state exam' : key === 'access' ? 'your access ends' : 'your goal date'
  const canFit = options.filter((o) => !o.dead).length > 1
  /* ⚠ "ONLY" HAS TO EARN ITS PLACE — "only 105 days" is crying wolf. */
  const join = k <= 30 ? `, and only ${days(k)} ` : `, and ${days(k)} `
  return {
    line: `You have ${formatWorkMins(remaining)} of course work left${join}${key === 'access' ? 'before ' : 'to '}${noun}.`,
    tail: canFit ? '' : `That is more than ${formatWorkMins(OPTION_CEILING_MINS)} a day, every day \u2014 so the date is what has to move.`,
    head: canFit ? 'Here are your options:' : 'There is one option:',
    options,
  }
}

export function paceDateStatus(input: PaceDateInput): PaceDateStatus {
  const { today, finished, planMinsPerWeek, planDays, goalIso, accessIso, examIso } = input
  /* To the nearest five minutes — a scaled plan comes out at 318.4. */
  const rate = Math.round(input.observedMinsPerWeek / 5) * 5
  const plan = Math.round(planMinsPerWeek / 5) * 5

  /* THE ONE NUMBER: finish at the rate you are ACTUALLY going, not the one
     the plan asks for. `planDays × plan ÷ rate` is `remaining ÷ rate` in
     weeks — the model's `minsPerWeek` is `minsTotal ÷ (days ÷ 7)` — so at the
     plan's own rate this lands on the goal exactly rather than a rounding
     day either side of it. */
  /* ⚠ NOT STARTED STILL PROJECTS (2026-12-11, Jillienne: "no matter what
     there should be a projected finish date … the Pace will default to a
     suggested steady"). With no rate of their own the learner is projected
     at the plan's — the suggested Steady — so the countdown and the goal
     note are never blank. */
  const started = rate > 0
  const projectedDays =
    finished || !(planMinsPerWeek > 0) ? null : started ? Math.ceil((planDays * planMinsPerWeek) / input.observedMinsPerWeek) : Math.ceil(planDays)
  const projectedIso = projectedDays == null ? null : isoPlusDays(today, projectedDays)

  const key: PaceDateStatusKey = finished
    ? 'finished'
    : projectedIso == null || !started
      ? 'none'
      : accessIso && slack(accessIso, projectedIso) > 0
        ? 'access'
        : examIso && slack(examIso, projectedIso) > 0
          ? 'exam'
          : examIso && slack(projectedIso, examIso) < (input.closeDays ?? CLOSE_DAYS)
            ? 'close'
            : slack(goalIso, projectedIso) > 0
              ? 'goal'
              : rate > plan
                ? 'ahead'
                : 'ontrack'

  /* ⚠ NO PROJECTION SENTENCE. The board cut it the same day it was written
     (Jillienne: "why did all this text change, it was so much simpler") —
     the rate is the figure above, the date is the countdown, and the wall is
     the Goal row. What is left under the pace is the one fact not already
     on the card: what the plan asks for. */
  const toGoal = projectedIso == null ? null : slack(projectedIso, goalIso)
  const goalNote =
    toGoal == null
      ? 'What your plan is measured against'
      : toGoal === 0
        ? 'You’ll finish right on it'
        : toGoal > 0
          ? `You’ll finish ${days(toGoal)} early`
        : `You’ll finish ${days(-toGoal)} late`

  const afterExam = projectedIso && examIso ? slack(projectedIso, examIso) : null
  const examNote = !examIso
    ? 'Add one if you have booked it'
    : afterExam == null
      ? 'No rate to measure it against'
      : afterExam === 0
        ? 'The day you finish'
        : afterExam > 0
          ? `${days(afterExam)} after you finish`
          : `${days(-afterExam)} before you finish`

  /* "Your goal is…" — what the plan asks for, in the learner's words for it. */
  const planLine = `Your goal is ${roundHours(plan)} a week`
  const paceName = finished ? null : paceNameFor(rate, plan)

  return {
    key,
    ...TAGS[key],
    projectedIso,
    projectedDays,
    /* With no rate the big line repeats the status rather than naming the
       same nothing a third way ("Nothing logged"). */
    paceFigure: finished ? 'Practice' : (paceName ?? 'Not Started'),
    paceName,
    paceRate: !finished && rate > 0 ? formatWeekMins(rate) : '',
    planLine: finished ? 'Your course work is done \u2014 keep your scores up in Practice.' : key === 'none' ? `Steady is ${roundHours(plan)} a week \u2014 Get started today` : planLine,
    goalFigure: formatKeyDate(goalIso),
    finish: finished
      ? /* ⚠ NO "You finished 45 days ago" — that is the board's fixture, and
           nothing here records the day the learner actually finished. */
        { eyebrow: 'Finished', big: 'Done', note: '' }
      : projectedIso == null || projectedDays == null
        ? { eyebrow: 'Projected finish', big: '\u2014', note: 'Nothing scheduled' }
        : { eyebrow: 'Projected finish', big: days(Math.max(0, projectedDays)), note: formatPaceDateLong(projectedIso) },
    examFigure: examIso ? formatKeyDate(examIso) : 'Not set',
    examNote,
    examBefore: afterExam != null && afterExam < 0,
    options: projectedIso ? paceOptions(key, input, projectedIso) : null,
    goalNote,
    goalLate: toGoal != null && toGoal < 0,
  }
}

/**
 * THE PERFORMANCE SCORE'S BAND — renamed from Exam readiness on the canvas,
 * 2026-12-04. Building 0–39 · Progressing 40–64 · Approaching Target 65–84 ·
 * Meeting Target 85–100.
 */
export const PERFORMANCE_BANDS = ['Building', 'Progressing', 'Approaching Target', 'Meeting Target'] as const

export function performanceBand(score: number): string {
  return PERFORMANCE_BANDS[score < 40 ? 0 : score < 65 ? 1 : score < 85 ? 2 : 3]
}

/**
 * ⚠ EXAMPLE SCORES, NOT MEASUREMENTS — one per readiness level the stage
 * ladder already carries (`rung.readiness`), each sitting inside its band.
 * Nothing computes a score yet; these exist so every band can be shown.
 */
const EXAMPLE_SCORES = [28, 52, 74, 92]

export function exampleScoreFor(readinessLevel: number): number {
  return EXAMPLE_SCORES[Math.max(0, Math.min(EXAMPLE_SCORES.length - 1, readinessLevel))]
}

/**
 * THE DEMO BAR'S PACE STATUS CONTROL — 2026-12-11, Jillienne: "add a demo
 * tool to show all the different variants possible here".
 *
 * ⚠ A SCENARIO SETS INPUTS, NEVER THE STATUS. Each row is the cheapest pair of
 * inputs that reaches its status — a weekly rate, and an exam date where the
 * status is about one — handed to the same rule as everything else. So the
 * chip is still computed, the sentence under it still checks out against the
 * dates printed beside it, and a row the dates do not support (an exam-miss
 * inside a 7-day access window, say) reads as what the rule really says:
 * access outranks it. That is the precedence showing, not a bug in the bar.
 *
 * ⚠ SIX ROWS, NOT EIGHT. Not Started and Finished are the Progress control's:
 * they are stages of the course, and a second way to pick them would let the
 * column say Finished beside a ring at 36%.
 *
 * `auto` is no scenario at all — the rate follows Pace standing and the exam
 * is whatever the learner entered, as before this control existed.
 */
export type PaceScenario = 'auto' | 'ahead' | 'ontrack' | 'close' | 'goal' | 'exam' | 'access'

export const PACE_SCENARIO_FLAG_KEY = 'atlas-pace-scenario'

export const PACE_SCENARIOS: { value: PaceScenario; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'ahead', label: 'Ahead of Schedule' },
  { value: 'ontrack', label: 'You Are On Track' },
  { value: 'close', label: 'Cutting It Close' },
  { value: 'goal', label: 'Behind Your Goal Date' },
  { value: 'exam', label: 'You Will Miss Your Exam' },
  { value: 'access', label: 'Your Access Will Run Out' },
]

export function resolvePaceScenario(raw: string | null | undefined): PaceScenario {
  return PACE_SCENARIOS.some((s) => s.value === raw) ? (raw as PaceScenario) : 'auto'
}

/**
 * The exam a scenario books, in days from today — or null for "no exam".
 *
 * ⚠ FROM THE ACCESS WINDOW ALONE, not from the plan. The exam date is an
 * input to the plan (it pulls the coursework deadline in), so deriving it
 * from the plan would be circular. Five days inside access leaves room on
 * both sides of it: a projection can land just before the exam, or after it
 * and still inside access.
 */
export function scenarioExamDays(scenario: PaceScenario, accessDays: number): number | null {
  return scenario === 'close' || scenario === 'exam' ? Math.max(10, accessDays - 5) : null
}

/** The weekly minutes that land the projection where the scenario needs it. */
export function scenarioObservedMins(
  scenario: Exclude<PaceScenario, 'auto'>,
  { planMinsPerWeek, planDays, accessDays, examDays, closeDays = CLOSE_DAYS }: { planMinsPerWeek: number; planDays: number; accessDays: number; examDays: number | null; closeDays?: number },
): number {
  if (scenario === 'ontrack') return planMinsPerWeek
  if (scenario === 'ahead') return planMinsPerWeek * 1.3
  const target =
    scenario === 'goal'
      ? /* After the goal, still inside access — halfway, where there is room. */
        planDays + Math.max(1, Math.floor((accessDays - planDays) / 2))
      : scenario === 'close'
        ? /* Three days before the exam, or as near as the window allows: it
             has to land inside `closeDays` to be close at all. */
          (examDays ?? planDays) - Math.min(3, Math.max(0, closeDays - 1))
        : scenario === 'exam'
          ? (examDays ?? planDays) + 3
          : accessDays + 14
  /* Half a day short of the target, so `Math.ceil` lands ON it rather than a
     floating-point hair past it. */
  return (planMinsPerWeek * planDays) / (Math.max(1, target) - 0.5)
}

/**
 * No plan fits the window — the board's "Short on time" heading, in the
 * column's place: the chip the wall earns, then how much work is left against
 * how long there is.
 *
 * ⚠ THE OPTION CARDS ARE NOT HERE. On the board this heading sits over
 * "Here are your options:" and three cards that preview in Change plan; the
 * Home has no Change plan to open, so it gets the sentence and the one move.
 * ⚠ AND NOT THE BOARD'S "more than 10h a day" CLAUSE. That is the planner's
 * ceiling; this page's model has its own, and a review buffer in front of the
 * exam, so the figure would not check out against the days printed beside it.
 */
export function shortOnTime(input: { binding: 'exam' | 'access'; minsLeft: number; daysLeft?: number }): { key: 'exam' | 'access'; tag: string; line: string; tail: string } {
  const exam = input.binding === 'exam'
  const k = input.daysLeft
  const left = `You have ${formatWorkMins(input.minsLeft)} of course work left`
  const wall = exam ? 'to your state exam' : 'before your access ends'
  const count = k == null || k < 0 ? '' : k <= 30 ? `, and only ${days(k)} ${wall}` : `, and ${days(k)} ${wall}`
  return {
    key: exam ? 'exam' : 'access',
    tag: TAGS[exam ? 'exam' : 'access'].tag,
    line: `${left}${count}.`,
    tail: exam ? 'The exam date is what has to move.' : 'Access is the one date here nobody can push \u2014 extend it to finish.',
  }
}
