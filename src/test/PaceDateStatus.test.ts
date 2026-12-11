import { describe, expect, it } from 'vitest'
import { CLOSE_DAYS, exampleScoreFor, formatWeekMins, paceDateStatus, paceNameFor, performanceBand, shortOnTime } from '@/components/compass/paceDateStatus'

/*
 * THE CANVAS'S OWN FIXTURE — "Status on dates — the column rebuilt": today 22
 * September, 1,075 minutes of course left, a 7h 30m plan, goal 30 October,
 * access ending 5 January. One scenario per status the rule can produce; the
 * rate and the exam date are the only things that change.
 */
const TODAY = new Date(2026, 8, 22)
const PLAN = 450
const REMAINING = 1075
const base = {
  today: TODAY,
  finished: false,
  planMinsPerWeek: PLAN,
  /* `remaining ÷ plan` in days — what `paceFit.days` is to `minsPerWeek`. */
  planDays: (REMAINING / PLAN) * 7,
  goalIso: '2026-10-30',
  accessIso: '2027-01-05',
}
const NOV21 = '2026-11-21'
const NOV1 = '2026-11-01'
const OCT20 = '2026-10-20'

describe('paceDateStatus — the verdict is a date, not a rate', () => {
  it('projects a learner who has not started at the suggested Steady pace', () => {
    const s = paceDateStatus({ ...base, observedMinsPerWeek: 0, examIso: NOV21 })
    expect(s.key).toBe('none')
    expect(s.tag).toBe('Not Started')
    expect(s.projectedDays).toBe(Math.ceil(base.planDays))
    expect(s.paceFigure).toBe('Not Started')
    expect(s.finish.eyebrow).toBe('Projected finish')
    expect(s.finish.big).toBe(`${Math.ceil(base.planDays)} days`)
    expect(s.finish.note).not.toBe('Nothing scheduled')
    expect(s.planLine).toBe('Steady is 7.5 hours a week — Get started today')
    expect(s.paceName).toBeNull()
    expect(s.paceRate).toBe('')
    expect(s.goalNote).toMatch(/^You’ll finish (\d+ days? early|right on it)$/)
  })

  it('reads Ahead off the rate — the one status that still is', () => {
    const s = paceDateStatus({ ...base, observedMinsPerWeek: 555, examIso: NOV21 })
    expect(s.key).toBe('ahead')
    expect(s.projectedIso).toBe('2026-10-06')
    expect(s.projectedDays).toBe(14)
    expect(s.paceFigure).toBe('Accelerated')
    expect(s.paceRate).toBe('9h 15m')
    /* The nearest wall is the goal, not the exam three weeks behind it. */
    expect(s.goalNote).toBe('You’ll finish 24 days early')
    expect(s.planLine).toBe('Your goal is 7.5 hours a week')
    expect(s.goalNote).toBe('You’ll finish 24 days early')
    expect(s.goalLate).toBe(false)
  })

  it('is on track at the plan’s own rate', () => {
    const s = paceDateStatus({ ...base, observedMinsPerWeek: 450, examIso: NOV21 })
    expect(s.key).toBe('ontrack')
    expect(s.projectedIso).toBe('2026-10-09')
    expect(s.tone).toBe('ontrack')
  })

  it('cuts it close inside CLOSE_DAYS of the exam, even ahead of the goal', () => {
    const s = paceDateStatus({ ...base, observedMinsPerWeek: 320, examIso: OCT20 })
    expect(s.key).toBe('close')
    expect(s.projectedIso).toBe('2026-10-16')
    expect(s.tone).toBe('amber')
    expect(4).toBeLessThan(CLOSE_DAYS)
  })

  it('is behind the goal date in amber when no exam is booked', () => {
    const s = paceDateStatus({ ...base, observedMinsPerWeek: 165 })
    expect(s.key).toBe('goal')
    expect(s.tone).toBe('amber')
    expect(s.projectedIso).toBe('2026-11-07')
    expect(s.goalNote).toBe('You’ll finish 8 days late')
    expect(s.goalNote).toBe('You’ll finish 8 days late')
    expect(s.goalLate).toBe(true)
  })

  it('turns the same rate red once an exam sits in front of it', () => {
    const s = paceDateStatus({ ...base, observedMinsPerWeek: 165, examIso: NOV1 })
    expect(s.key).toBe('exam')
    expect(s.tone).toBe('red')
  })

  it('lets access outrank everything', () => {
    const s = paceDateStatus({ ...base, observedMinsPerWeek: 60, examIso: NOV21 })
    expect(s.key).toBe('access')
    expect(s.projectedIso).toBe('2027-01-26')
  })

  it('closes the pacing question when the course is finished', () => {
    const s = paceDateStatus({ ...base, finished: true, observedMinsPerWeek: 555, examIso: NOV21 })
    expect(s.key).toBe('finished')
    expect(s.projectedIso).toBeNull()
    expect(s.paceFigure).toBe('Practice')
  })

  it('lands on the goal exactly at the plan’s rate when the goal IS the plan’s finish', () => {
    /* The Home's wiring: goal = today + planDays. A rounding day either side
       would read "Behind Your Goal Date" for a learner doing what was asked. */
    const s = paceDateStatus({ ...base, planDays: 29, goalIso: '2026-10-21', observedMinsPerWeek: 450 })
    expect(s.projectedIso).toBe('2026-10-21')
    expect(s.key).toBe('ontrack')
    expect(s.goalNote).toBe('You’ll finish right on it')
  })
})

describe('the figures', () => {
  it('formats a weekly rate the canvas’s way', () => {
    expect(formatWeekMins(450)).toBe('7h 30m')
    expect(formatWeekMins(320)).toBe('5h 20m')
    expect(formatWeekMins(60)).toBe('1h')
    expect(formatWeekMins(45)).toBe('45m')
    expect(formatWeekMins(545)).toBe('9h 05m')
  })

  it('keeps every example score inside its own band', () => {
    expect([0, 1, 2, 3].map((l) => performanceBand(exampleScoreFor(l)))).toEqual(['Building', 'Progressing', 'Approaching Target', 'Meeting Target'])
    expect(performanceBand(exampleScoreFor(9))).toBe('Meeting Target')
  })
})

describe('shortOnTime — no plan fits, in the board’s words', () => {
  it('counts the work against the exam, and names the exam as what moves', () => {
    const m = shortOnTime({ binding: 'exam', minsLeft: 777.6, daysLeft: 9 })
    expect(m.tag).toBe('You Will Miss Your Exam')
    expect(m.line).toBe('You have 12h 58m of course work left, and only 9 days to your state exam.')
    expect(m.tail).toBe('The exam date is what has to move.')
  })

  it('counts it against access, the date nobody can push', () => {
    const m = shortOnTime({ binding: 'access', minsLeft: 600, daysLeft: 1 })
    expect(m.tag).toBe('Your Access Will Run Out')
    expect(m.line).toBe('You have 10h of course work left, and only 1 day before your access ends.')
  })

  it('makes no count it was not handed', () => {
    expect(shortOnTime({ binding: 'exam', minsLeft: 125 }).line).toBe('You have 2h 5m of course work left.')
  })
})

/* The board's own cards, figure for figure — 1h 30m a day, Monday to Friday. */
describe('the options block — only when a date will be missed', () => {
  const day = { planMinsPerDay: 90, planDaysPerWeek: 5 }
  const at = (rate: number, examIso?: string) => paceDateStatus({ ...base, ...day, observedMinsPerWeek: rate, examIso })

  it('behind the goal date: keep the plan, make the date, or move it', () => {
    const s = at(165)
    expect(s.paceName).toBe('Relaxed')
    expect(s.goalFigure).toBe('OCT 30')
    expect(s.examFigure).toBe('Not set')
    expect(s.examNote).toBe('Add one if you have booked it')
    expect(s.options?.line).toBe('You have 17h 55m of course work left, and 38 days to your goal date.')
    expect(s.options?.head).toBe('Here are your options:')
    expect(s.options?.options.map((o) => [o.eyebrow, o.big, o.out])).toEqual([
      ['Keep to your plan', '1h 30m a day', 'You’d finish OCT 9'],
      ['Make your date', '45m a day', 'You’d finish OCT 30'],
      ['Move your goal date', 'NOV 7', 'Nothing else changes'],
    ])
  })

  it('missing the exam: the floor finishes the day BEFORE, and the exam moves a day past the finish', () => {
    const s = at(165, NOV1)
    expect(s.examFigure).toBe('NOV 1')
    expect(s.examNote).toBe('6 days before you finish')
    expect(s.examBefore).toBe(true)
    expect(s.options?.line).toBe('You have 17h 55m of course work left, and 40 days to your state exam.')
    expect(s.options?.options.map((o) => [o.eyebrow, o.big, o.out])).toEqual([
      ['Keep to your plan', '1h 30m a day', 'You’d finish OCT 9'],
      ['Make your date', '45m a day', 'You’d finish OCT 31'],
      ['Move the exam', 'NOV 8', 'Nothing else changes'],
    ])
  })

  it('access running out: the date card is drawn dead', () => {
    const s = at(60)
    expect(s.options?.line).toBe('You have 17h 55m of course work left, and 105 days before your access ends.')
    expect(s.options?.options.map((o) => [o.eyebrow, o.big, o.dead])).toEqual([
      ['Keep to your plan', '1h 30m a day', false],
      ['Make your date', '15m a day', false],
      ['Move the date', 'Not yours to move', true],
    ])
  })

  it('offers nothing to a learner who makes their dates — cutting it close included', () => {
    expect(at(320, OCT20).key).toBe('close')
    expect(at(320, OCT20).options).toBeNull()
    expect(at(320, OCT20).examNote).toBe('4 days after you finish')
    expect(at(450, NOV21).options).toBeNull()
    expect(at(555, NOV21).goalNote).toBe('You’ll finish 24 days early')
  })
})

describe('the pace has one of the planner’s three names', () => {
  it('reads it off the rate against the goal', () => {
    expect(paceNameFor(555, 450)).toBe('Accelerated')
    expect(paceNameFor(450, 450)).toBe('Steady')
    expect(paceNameFor(440, 450)).toBe('Steady')
    expect(paceNameFor(320, 450)).toBe('Relaxed')
    expect(paceNameFor(0, 450)).toBeNull()
  })

  it('names nothing once the course is finished', () => {
    expect(paceDateStatus({ ...base, finished: true, observedMinsPerWeek: 450 }).paceName).toBeNull()
  })
})
