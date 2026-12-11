import type { PrototypeFeature } from '../prototypeFeatures'

/**
 * ATLAS HOME — THE PACING COLUMN. Written 2026-12-11 from
 * `AtlasPaceDatesColumn.tsx`, `paceDateStatus.ts` and the branch notes at
 * `public/demos/atlas-home-pacing.html`.
 *
 * ⚠ THE STATES BELOW ARE THE RULE IN `paceDateStatus()`, IN ITS ORDER. The
 * first check that matches wins, so re-ordering the variants here to read
 * better would describe a different rule. `PaceDateStatus.test.ts` pins the
 * figures.
 */
const feature: PrototypeFeature = {
  id: 'xcel-atlas-home-pacing',
  title: 'Atlas Home — the pacing column',
  kind: 'guided',
  status: 'ready',
  category: 'dev-handoff',
  devStatus: 'not-ready',
  surface: 'atlas',
  owner: 'Jill',
  lastUpdated: '2026-12-11T22:51:22Z',
  accent: 'blue',
  icon: 'calendar',
  brands: ['xcel'],
  blurb:
    'Home’s left column reads the learner’s pace off their dates: one status, when they will finish, the pace they are keeping, the goal it is measured against, and their performance score.',
  tileBlurb: 'One status chip, a projected finish, a named pace, the goal date and the performance score — replacing the progress ring card on Home.',
  pages: [
    {
      label: 'On track — the column as most learners see it',
      note: 'The status, the projected finish, a Steady pace, the goal date and the score. The progress ring has moved up into the course head.',
      to: '/dashboard-rebrand?demo=1&journey=full&ff=atlas-affidavit-stage:in-progress,atlas-pace-scenario:ontrack',
    },
    {
      label: 'Ahead of schedule — an Accelerated pace',
      note: 'The rate is above the goal, so the chip turns to the stronger green and the pace is named Accelerated.',
      to: '/dashboard-rebrand?demo=1&journey=full&ff=atlas-affidavit-stage:in-progress,atlas-pace-scenario:ahead',
    },
    {
      label: 'Cutting it close — fewer than seven days before a booked exam',
      note: 'The learner still finishes before the exam, with less than a week to spare. Amber.',
      to: '/dashboard-rebrand?demo=1&journey=full&ff=atlas-affidavit-stage:in-progress,atlas-pace-scenario:close',
    },
    {
      label: 'Behind your goal date — a goal set earlier than access',
      note: 'Reachable only from the demo bar: by default the goal is the day access ends, and running past access is the red state below.',
      to: '/dashboard-rebrand?demo=1&journey=full&ff=atlas-affidavit-stage:in-progress,atlas-pace-scenario:goal',
    },
    {
      label: 'You will miss your exam — red',
      note: 'The projected finish is after the booked exam.',
      to: '/dashboard-rebrand?demo=1&journey=full&ff=atlas-affidavit-stage:in-progress,atlas-pace-scenario:exam',
    },
    {
      label: 'Your access will run out — red',
      note: 'The projected finish is after the day access ends. Checked before the exam.',
      to: '/dashboard-rebrand?demo=1&journey=full&ff=atlas-affidavit-stage:in-progress,atlas-pace-scenario:access',
    },
    {
      label: 'Not started — nothing to measure yet',
      note: 'A course at 0%. No rate yet, so the finish is projected at the suggested Steady pace.',
      to: '/dashboard-rebrand?demo=1&journey=full',
    },
  ],
  featureFlags: [
    { id: 'atlas-home-pacing', label: 'Home: pacing', note: 'On: this column, with the progress ring in the course head. Off: the earlier Course Progress ring and Study Pace card. On the design bar.' },
    { id: 'atlas-pace-scenario', label: 'Pace status', note: 'A reviewer’s way to each status — it rigs the weekly rate and the exam date so the chosen state appears. Auto reads the page’s own dates. On the demo bar.' },
  ],
  devHandoff: {
    flagsNote:
      'Home: pacing is the feature. Pace status is not part of it — it exists so a reviewer can see every state without waiting for a learner to fall behind.',
    intro:
      'The column answers one question — will I finish in time? — and shows what the answer was measured from. A single status chip leads. Under it, in order: the projected finish, the current pace by name, the goal date, and the performance score. The verdict comes from four inputs: the work left, the weekly rate the learner is keeping, the day access ends, and the exam date if one is booked. The column has no controls of its own.',
    components: [],
    uiComponents: [
      {
        id: 'atlas-pace-dates-column',
        order: 1,
        name: 'The pacing column',
        tabLabel: 'Pacing column',
        location: 'Atlas Home, the left column beside the four steps — where the Course Progress ring card was.',
        summary:
          'One status chip, then three figure rows (Projected finish, Your current pace, Your goal date) and the Performance score, separated by hairlines. Every word on it is derived from the learner’s dates and rate.',
        variants: [
          {
            name: 'Finished',
            when: 'Checked first. The course work is done.',
            detail:
              'Chip “Finished” (green). Projected finish reads “Finished / Done”. The pace row becomes “What’s next”, with “Practice” and “Your course work is done — keep your scores up in Practice.” There is no goal date row.',
            why: 'Nothing records the day the learner actually finished, so a line saying how early they finished would state a date nobody measured.',
          },
          {
            name: 'Not Started',
            when: 'Not finished, and the learner has no weekly rate yet (a course at 0%).',
            detail:
              'Chip “Not Started” (grey). The projected finish is still shown — worked out at the suggested Steady pace, which is the plan’s own weekly goal. The pace row reads “Not Started” with the Steady icon, no rate beside it, and “Steady is N hours a week — Get started today”. The goal date reads “You’ll finish N days early”. The score reads “Not Started 0%”.',
            why: 'A learner who has not started still needs to see that the course fits inside their access, and what pace gets them there.',
          },
          {
            name: 'Your Access Will Run Out',
            when: 'Checked before the exam. The projected finish is after the day access ends.',
            detail: 'Chip in red. The goal date’s note reads “N days late” in red, because the default goal is the access end date.',
          },
          {
            name: 'You Will Miss Your Exam',
            when: 'An exam date is booked, and the projected finish is after it.',
            detail: 'Chip in red. A booked exam raises the weekly goal — the plan is re-fitted to land before the exam — so “Your goal is…” is a larger figure here than on a learner with no exam.',
          },
          {
            name: 'Cutting It Close',
            when: 'An exam date is booked, and the projected finish is before it by fewer than 7 days.',
            detail: 'Chip in amber. The seven is `CLOSE_DAYS` in `paceDateStatus.ts`.',
          },
          {
            name: 'Behind Your Goal Date',
            when: 'The projected finish is after the goal date, and none of the checks above matched.',
            detail:
              'Chip in amber. Not reachable with the default goal: the goal defaults to the day access ends, so being past it is “Your Access Will Run Out”, which is checked first. It appears only for a learner whose goal is earlier than access. In the prototype that is the demo bar’s Pace status row, which sets the goal to the day the plan lands.',
          },
          {
            name: 'Ahead of Schedule',
            when: 'None of the above, and the weekly rate is above the goal.',
            detail: 'Chip in the stronger green.',
          },
          {
            name: 'You Are On Track',
            when: 'Everything else.',
            detail: 'Chip in green.',
          },
        ],
        ctas: [],
        statesMatrix: [
          {
            question: 'How is the projected finish worked out?',
            answer:
              'Today, plus the work left divided by the weekly rate, rounded up to whole days: today + ceil(minutes left ÷ minutes a week × 7). The row shows the count (“25 days”) with the date under it (“June 5”). A learner who has not started has no rate, so the suggested Steady pace — the plan’s weekly goal — is used in its place. There is always a projected finish.',
          },
          {
            question: 'How does the pace get its name?',
            answer:
              'From the current weekly rate against the weekly goal. More than 5% above is Accelerated, within 5% either way is Steady, more than 5% below is Relaxed. The rate rides beside the name (“Accelerated 4h 45m”) and the line under it is “Your goal is N hours a week”. The 5% is `PACE_BAND`.',
          },
          {
            question: 'What does the pace read when the learner is behind?',
            answer: 'Relaxed. Every behind state is a rate below the goal, so the amber and red chips all sit over a Relaxed pace.',
          },
          {
            question: 'What is the goal date when the learner has not set one?',
            answer: 'The day access ends. Home has nowhere to set a goal, so that default is the only goal the column shows. Its note reads “You’ll finish N days early”, “You’ll finish right on it” or “N days late”.',
          },
          {
            question: 'Does booking an exam move the goal date?',
            answer: 'No. It moves the plan — the weekly goal rises so the plan lands before the exam — and the goal date stays where it was.',
          },
          {
            question: 'What if no plan can fit the time left?',
            answer:
              'It does not happen in a build: there is always a plan, with a goal date or an exam date. The prototype still carries a fallback (a red chip and one sentence, `shortOnTime`) that the demo bar can reach; it is not part of this handoff.',
          },
          {
            question: 'What happens once access has expired?',
            answer: 'The column is not drawn at all. The course head keeps the progress dial, in its paused treatment.',
          },
          {
            question: 'Which performance bands are there?',
            answer: 'Four, by score: Building (under 40), Progressing (40–64), Approaching Target (65–84), Meeting Target (85 and over). At 0% progress the line reads “Not Started 0%”.',
          },
        ],
        edgeCases: [
          'The weekly rate and the performance score come from another application, over an API. The prototype uses stand-in values for both — `observedHoursFor` and `exampleScoreFor` — and neither is a figure to build against.',
          'The rate is exact to five minutes (“3h 40m”) and the goal rounds to the half hour (“3.5 hours a week”). At the goal’s own rate the two can look like they disagree; they do not.',
          'Two things are computed, tested and deliberately not drawn: a State exam row (`examFigure`, `examNote`) and a three-card options block (`options`). Step 3 beside the column already holds the exam. Do not build either from the data being present.',
          'The three pace icons are drawn in the column from the planner’s own paths, not taken from the icon registry, which has no equals or leaf.',
          'The pace name, the goal date and the score line are one type size on purpose. Only the projected finish is larger.',
        ],
        designSpec: {
          tokens: [
            { role: 'Eyebrows', token: '--color-compass-page-eyebrow' },
            { role: 'Figures', token: '--color-text-primary' },
            { role: 'Notes, and the rate beside the pace name', token: '--color-text-secondary' },
            { role: 'Icons', token: '--color-compass-page-button' },
            { role: 'Hairlines between rows', token: '--color-border-subtle' },
            { role: 'Chip text — Finished, On Track, Ahead', token: '--color-success-700' },
            { role: 'Chip text — Cutting It Close, Behind Your Goal Date', token: '--color-warning-800' },
            { role: 'Chip text — the two red states, and a late goal note', token: '--color-error-600' },
            { role: 'Chip text — Not Started', token: '--color-neutral-800' },
            { role: 'Chip wash, mixed over', token: '--color-neutral-50' },
            { role: 'Figure face', token: '--font-heading-serif' },
            { role: 'Eyebrow, note and rate face', token: '--font-body' },
          ],
          responsive: [
            'The column is a single stack at every width; it never becomes two columns.',
            '24px above the chip, 16px between every row and hairline, 11px from an eyebrow to its figure row, 12px between icon, divider and text.',
            'The rate wraps under the pace name when the column is too narrow for both on one line.',
          ],
          sources: [
            'The final prototype: Atlas Home at /dashboard-rebrand?demo=1&journey=full, with Home: pacing on.',
            'Implemented in src/components/compass/AtlasPaceDatesColumn.tsx (the column) and src/components/compass/paceDateStatus.ts (the rule and every string).',
            'Every state drawn at once: /demos/atlas-home-pacing.html.',
          ],
        },
      },
      {
        id: 'atlas-course-progress-dial',
        order: 2,
        name: 'The progress dial in the course head',
        tabLabel: 'Progress dial',
        location: 'Atlas Home, the right end of the course head, beside the title and the two buttons.',
        summary: 'The Course Progress ring, moved up out of the left column to make room for the pacing column. Same figure, smaller, with the cover narrowed and the title set smaller beside it.',
        variants: [
          { name: 'In progress', when: 'Access is live.', detail: 'A 124px ring with the percentage and “Complete” inside it, under a “Course progress” eyebrow.' },
          { name: 'Expired', when: 'Access has ended.', detail: 'The same ring in its paused treatment. The pacing column below is not drawn.' },
        ],
        ctas: [],
        statesMatrix: [],
        edgeCases: ['With Home: pacing on, the course cover is 180px wide and the title drops a size so the dial fits on the same row.'],
        designSpec: {
          tokens: [
            { role: 'Ring track', token: '--color-atlas-nav-rule' },
            { role: 'Eyebrow', token: '--color-compass-page-eyebrow' },
          ],
          responsive: ['The dial sits at the end of the course head row and does not shrink; 8px between its eyebrow and the ring.'],
          sources: [
            'The final prototype: Atlas Home at /dashboard-rebrand?demo=1&journey=full, with Home: pacing on.',
            'Implemented as AtlasCourseProgressDial in src/components/compass/AtlasPaceDatesColumn.tsx, placed by AtlasCourseHeadRow in AtlasHomeEricE2E.tsx.',
          ],
        },
      },
    ],
    decisions: {
      items: [
        {
          question: 'Where do the weekly rate and the performance score come from?',
          decision: 'Another application, over an API. The prototype’s figures are stand-ins so the states can be seen; the column only reads them.',
          status: 'Decided',
        },
        {
          question: 'What is the goal date when the learner has not chosen one?',
          decision: 'The day access ends. Home has no place to set a goal, and access is the one date every learner has.',
          status: 'Decided',
        },
        {
          question: 'What does the column show when no plan fits the time left?',
          decision: 'Nothing is needed: there will always be a plan, with a goal date or an exam date. The prototype’s fallback is not part of the build.',
          status: 'Decided',
        },
        {
          question: 'How is the current pace named, when Home has no pace picker?',
          decision:
            'Read off the rate against the goal — Accelerated above it, Steady within 5%, Relaxed below. On the planner these three are plans a learner picks; here there is nothing to pick, so the name describes the rate being kept.',
          status: 'Decided',
        },
        {
          question: 'Does the column carry a State exam row?',
          decision: 'No. Step 3, beside the column, already holds the exam date. The exam still decides the status.',
          status: 'Decided',
        },
        {
          question: 'Does the column offer the three ways to catch up?',
          decision: 'No. The options block was taken off the column. It is still computed, so it can be drawn again without new logic.',
          status: 'Decided',
        },
        {
          question: 'Is seven days the right width for “Cutting It Close”?',
          decision: 'Seven is what the prototype uses. Not confirmed as the product’s figure.',
          status: 'Needs weigh-in',
          owner: 'Jill',
        },
        {
          question: 'What shows while the rate and the score are loading, or if that API fails?',
          decision: 'Not designed. The prototype always has both figures.',
          status: 'Needs weigh-in',
          owner: 'Jill',
        },
      ],
      openItems: ['The seven-day width of “Cutting It Close”.', 'Loading and failure states for the rate and score API.'],
    },
    designerNotes: [],
  },
}

export default feature
