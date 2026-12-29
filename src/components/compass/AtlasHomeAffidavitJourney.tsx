/*
 * THE AFFIDAVIT JOURNEY'S HOME — 2026-12-01, `feat/atlas-affidavit-stages`.
 *
 * Colorado's two affidavits — `CO_EXAM` before the course exam, `CO_POST`
 * after it — as six stages a reviewer steps through on the design controls
 * bar. A FORK of `AtlasHomeJillMain` (untouched, still what `main` serves),
 * chosen at the call site by `atlas-affidavit-journey`; the stage itself is
 * `atlas-affidavit-stage`, whose variants are BUILT from
 * `atlasAffidavitLadder.ts`.
 *
 * ⚠ WHY A FORK, AND WHY A SECOND LADDER. CLAUDE.md's rule for changing
 * something that exists: copy it to a sibling and let the flag choose, so
 * the original cannot move under whoever else is editing it. Both pieces
 * needed it. The Home, because every stage below changes the course head
 * row; the ladder, because four other Homes read `ATLAS_PROGRESS_LADDER` and
 * the demo bar's Progress dropdown is built from it — three new rungs there
 * would be three states in four dropdowns that only this Home can draw.
 *
 * ⚠ THE CONGRATULATION IS THE LIE THIS FORK EXISTS TO AVOID. On the
 * baseline, `completedView` is `progressPick === 'completed'` and it drives
 * the eyebrow, the Review Course label, the View Certificate button and the
 * congratulation in the journey column — all four at once. Stage 5
 * (Awaiting affidavit) is NOT complete: the exam is submitted, the pass
 * status and the grade are saved, and the certificate is withheld until the
 * post-exam affidavit is signed. `completedView` here reads the rung's own
 * `complete`, and the certificate reads its own `certificateAvailable`;
 * neither is derived from the percent. A congratulation over an outstanding
 * affidavit is the failure this branch is about.
 *
 * ⚠ AND THE RING STOPS AT 99 THERE (2026-12-02, Jillienne: "the 100% is not
 * achievable until the Certificate is issued"). 100 belongs to the stage
 * that has the certificate; see the ladder.
 *
 * ⚠ THE STEPS ARE FOUR, not three. Compass treats exam prep as its own step,
 * so Prep Review and the State Exam Simulators leave Step 1 for a Step 2 of
 * their own, and the Affidavit row moves up to sit directly after the
 * Certification Exam — which is when it is signed. The count that said how
 * far down Step 1 the checks reach is a count PER STEP now; see the ladder.
 *
 * ⚠ WHAT IS NOT DRAWN, and is not an oversight: there is no pre-course
 * affidavit (Colorado has none — `affidavitForms.ts` has no `{m:'pre',
 * st:'CO'}` entry), no home-address step (Chi's note says the address is
 * confirmed inside the pre-exam affidavit in five more states, and which
 * five is written down nowhere), and no exam figures on the cover page.
 *
 * The baseline's notes follow, unchanged.
 */
/*
 * JILL/ATLAS-MAIN — 2026-10-20, Jillienne: "an exact copy of what the atlas
 * home is looking like on Main so I can implement these changes to that
 * version to explore first".
 *
 * ⚠ THIS FILE IS A VERBATIM COPY of `AtlasHomeEricE2E.tsx` at `8f5f294`, the
 * tip of `main` the day it was taken, with TWO symbols renamed and nothing
 * else touched. The diff against that commit's copy should stay empty until
 * the exploration actually changes something — which is what makes it a
 * baseline rather than a second opinion about what the Home already is.
 *
 * WHY A FORK AND NOT A FLAG. CLAUDE.md's rule for changing something that
 * exists: copy it to a sibling and let the call site choose, so the original
 * cannot conflict with whoever else is editing it. `HybridPacingHome.tsx` is
 * the worked precedent — a copy of Hybrid V1 made so that V1, the baseline a
 * stakeholder lands on, could not move while pacing was explored. Same shape,
 * one generation on: the End-to-End Demo is the baseline now, and the subject
 * is the exam-date logic.
 *
 * ⚠ EVERYTHING EXCEPT THE HOME IS ERIC'S, DELIBERATELY. `jill-atlas-main`
 * answers true to `isEricAtlasWhiteLike` and `isAtlasCompassNavVersion`, wears
 * `ATLAS_HEADER_V2_VERSIONS`' header, and carries every design control scoped
 * to `eric-atlas-e2e` — see `isE2ELikeVersion` in `dashboardVersions.ts`. So a
 * comparison between the two versions is about the Home and nothing else, and
 * a control Eric adds to the End-to-End Demo tomorrow reaches this copy
 * without a second edit.
 *
 * ⚠ THIS HOME OWNS THE EXAM DATE, and the note that used to sit here said the
 * opposite. It read "the first thing this exploration will want is
 * `examDate: undefined` in the `studyPace` call below… wiring Add Date HERE is
 * what earns the date back" — true when this file was a branch, and left
 * behind when the wiring landed on 2026-10-20. It cost a reader a full day on
 * 2026-10-21: the handoff was written from this paragraph rather than from the
 * code, and documented the exam row as unreachable on the one page that can
 * reach it. Step 2 has Add Date, the calendar, Edit and Remove; `examDate` is
 * passed to `studyPace` below. `AtlasHomeEricE2E` is the Home that passes
 * `undefined`, and the long note at that call says why the two differ.
 */
/*
 * END-TO-END DEMO'S HOME — 2026-10-14, Eric's request ("Duplicate the white
 * version and create a new version called End-to-End Demo"). A copy of
 * `AtlasHomeEricV3.tsx` that day, which WIP and White both render, so this
 * demo's Home can change without changing either. Its WIP branches (the
 * `onWhite` false sides) are carried over unchanged and never taken here.
 */
import { cloneElement, Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { ATLAS_SECTION_EYEBROW } from './atlasSectionEyebrow'
import { Link, useSearchParams } from 'react-router-dom'
import { isEricAtlasWhiteLike, resolveDashboardVersion } from '@/data/dashboardVersions'
import {
  useBeginOpensCompassSession,
  useCourseOverviewOpensCompass,
  useDashboardCourseTitle,
} from '@/pages/endToEndDemo'
import { AffidavitModalV2 } from '@/components/e2e/AffidavitModalV2'
import { STATES, type AffidavitMoment } from '@/data/affidavitForms'
import { useAccount } from '@/context/AccountContext'
import { AngleDownRegular,
  AngleRightRegular,
  AngleRightSolid,
  BookOpen,
  FileCertificateLight,
  LockRegular,
} from '@/icons'
import { COMPASS_BUTTON, HEADER_BUTTON } from './compassButton'
import { AtlasExamDateCard } from './AtlasExamDateCard'
import { AtlasJourneyLinksCard, QUICK_LINKS_W, QUICK_LINKS_W_BEFORE } from './AtlasJourneyLinksCard'
import { ATLAS_HOME_REFRESH } from '@/components/layout/atlasHomeRefresh'
import { AtlasFlashcardsProductModal, FLASHCARDS_PRODUCT, LECTURE_VIDEO_PRODUCT } from './AtlasFlashcardsProductModal'
import { BagShoppingPlusRegular, CircleCheckSolid, TriangleExclamation, CalendarExclamation } from '@/icons'
import { AtlasCourseProgressStates, type ProgressStage } from './AtlasCourseProgressStates'
import type { NoPaceReason } from './noPaceMessage'
/* ⚠ THE FORKED LADDER, not `atlasProgressLadder` — see the header. Seven
   stages of which three are gates the state has to ask for, a row count per
   step, and an explicit `complete` / `certificateAvailable` on every rung. */
import {
  AFFIDAVIT_DEFAULT_STATE,
  affidavitHasStep1Row,
  affidavitJourneyTitle,
  affidavitMomentsFor,
  atlasAffidavitOrderFor,
  atlasAffidavitRungFor,
  isAffidavitLessonRow,
  step1DoneFor,
} from './atlasAffidavitLadder'
import { CompassExamCover } from './CompassExamCover'
import { paceStandingMessage, type PaceStanding } from './paceStanding'
import { AtlasPaceRingCard } from './AtlasPaceRingCard'
import { AtlasPaceRingCardFigma } from './AtlasPaceRingCardFigma'
import { AtlasReadinessCard } from './AtlasReadinessCard'
import { useFeatureFlag, useFeatureFlags, useCourseDemo } from '@/context/FeatureFlagContext'
import { usePhoneLayout } from '@/components/layout/usePhoneLayout'
import { AtlasCourseTabs, type AtlasCourseTab } from './AtlasCourseTabs'
import { WHITE_COURSE_PARAM } from '@/data/atlasWhiteCourses'
import { ATLAS_HOME_COURSE_PARAM, ATLAS_MY_COURSES, atlasHomeCourseFor, atlasHomeStateFor } from '@/data/atlasCourseCards'
import { EXPIRY_FLAG_KEY } from '@/data/courseFixtures'
import {
  applyJourneySequencing,
  journeyStopsFor,
  whiteJourneyTitles,
  type JourneyStop,
} from '@/components/learning/studyJourneyUtil'
import { getLicensedStepsFor, jurisdictionName } from '@/data/nyProducerRequirements'
import { defaultPreset, formatPaceDate, formatPaceDateLong, studyPace, daysUntil, dateFromIso, isoFromDate, NOT_STARTED_NIGHTS, PACE_STYLE_FLAG_KEY, PACE_STYLE_LABELS, resolvePaceStyle } from '@/lib/studyPace'
import { paceIconFor } from './paceStyleIcon'
import { clearExamDate, writeExamDate } from '@/data/examDateStore'
import { courseExpiryTier, daysUntilIso, usableDaysLeft } from '@/data/courseExpiry'
import { AtlasCourseHeadRow, WhiteCourseMeta } from './AtlasHomeEricE2E'
import { AtlasExtensionBand } from './AtlasExtensionBand'
import { AtlasExtensionBandAlt } from './AtlasExtensionBandAlt'
import { AtlasCourseExtensionSheet } from './AtlasCourseCardFigmaV2'
import { AtlasAdditionalResourcesBand } from './AtlasAdditionalResourcesBand'
import { AtlasExamCalendar } from './AtlasExamCalendar'
import { EXAM_DETAILS_STEP_ID } from '@/data/examDetails'
import './atlasJourneyLink.css'
import type { LearningPathSummary } from '@/data/learningFixtures'

/**
 * ⚠ HOME V3 — a COPY of `AtlasHomeEricV2` (Eric/Atlas V2's Home) made
 * 2026-10-07 (Eric's request: "duplicate home and create a V3 in the feature
 * flags" — then, the same day, "add it to my Demo controls dashboard section"
 * instead). Rendered on `?version=eric-atlas-v3`, Eric/Atlas V3's Dashboard
 * Version. NEW HOME WORK FOR V3 GOES IN THIS FILE. Its classes are V2's (e.g. `cre-atlas-home-v2-course-title`), so
 * the tokens.css rules written for V2's Home apply here too until V3 is given
 * its own.
 *
 * The V2 copy's notes follow, unchanged.
 */
/**
 * ⚠ ERIC/ATLAS V2's HOME — a COPY of `AtlasHomeV2` made 2026-10-07 (Eric's
 * request: "duplicate this home page as V2 and add it to my dashboard
 * versions"). Rendered only on `?version=eric-atlas-v2`; Eric/Atlas V1 and the
 * Atlas/Compass parent keep `AtlasHomeV2`, so V1's Home stays as it was on this
 * date. NEW HOME WORK FOR V2 GOES IN THIS FILE. The two share everything
 * outside it (tokens, the course tabs, the links card, the shell), so a change
 * there still reaches both.
 *
 * The original's notes follow, unchanged.
 */
/**
 * ATLAS HOME, V2 — Figma "Atlas-Compass-Global-Navigation" node 161:662,
 * 2026-10-02, the designer's request: "Replace this home page content and
 * layout with the attached Figma file. Keep the old layout as a V1 Home Page
 * version." The flag is `atlas-home-layout` (v1 = the earlier Atlas home,
 * v2 = this); `LearnerFocusedBand` renders this in place of its Atlas layout.
 *
 * ONE CARD, NOT FIVE. The course, its figures, the pace and the journey sit in
 * a single course card on the left; a narrow column on the right carries the
 * exam-date question and a list of other destinations.
 *
 *   - The three FIGURES (expected completion, days to review, course access)
 *     come from the same pace model the Study Pace card uses
 *     (`studyPace` → `defaultPreset`), so the two layouts cannot disagree.
 *   - The DIAL is the course's own progress (`percent`, the band's figure).
 *   - The JOURNEY is `journeyStopsFor(path)`, the rail's own stops; the current
 *     stop carries Begin Course, the others a chevron into the stop.
 *   - Yes / No on the exam-date card are NOT WIRED yet, as on V1's banner.
 *
 * Departures: Open Sans for the design's Open Sans (same), DM Serif Display
 * through `--font-heading-serif` (the Headings dropdown still swaps it), and
 * every colour a token — the design's steel #3D5A73 is the brand's button
 * colour, its warm rules the Atlas rail rule, its pale panel the brand's
 * Study Pace tint.
 */
/* THE LONG REFERENCE TITLE (2026-10-07, Eric's request) — shown on V2's Home,
   on the current course's tab and heading, while the `atlas-home-long-title`
   design control is on (off by default). Display only: the course behind it
   (figures, journey, cover, Begin Course) is still the fixture (`path`). */
const V2_LONG_TITLE = 'New York Property and Casualty Conversion Course Pre-licensing and Live Review Class'

/** The cover and the column under it share this width (2026-10-08). 260 —
 *  White's left column — since 2026-10-13 (Eric's request); it was 235. */
/* ⚠ 296 — 2026-10-19, and the third number today. It was 260, went to 276
   for "give this container more horizontal spacing" (answered with
   padding), to 320 with the padding cut to 24 for "make larger
   horizontally, reduce right and left padding", and back a step here for
   "too wide. make it a bit smaller". The padding stays at 24: that ask was
   about the column, not the inset.

   ⚠ 248 OF CONTENT IS THE FLOOR FOR THE ESTIMATED COMPLETION ROW. That row
   is one line — a 166-wide tracked label, a 10 gap and the date — so about
   231 is the narrowest it can be before the date drops under the label
   again. There is 17 of slack here; anything tighter wants the row
   revisited rather than just the width.

   ⚠ `COVER_FRAME` READS THIS TOO, on purpose: the course cover's right edge
   lines up with this column below it (2026-10-14). It grows with it, which
   is what keeps that alignment true. */
const V3_LEFT_W = 296

/**
 * WHOSE AFFIDAVITS THESE ARE — the State control's, since 2026-12-03.
 *
 * ⚠ IT WAS `const AFFIDAVIT_STATE = 'CO'`, PASSED AS A PROP. The prop beats
 * the flag inside `AffidavitModalV2`, so the journey rendered Colorado and
 * only Colorado however the State control was set — and every decision the
 * affidavit review wrote into `affidavitForms.ts` was unreachable from this
 * page. Jillienne, 2026-12-03: "the affidavits UI was updated in the
 * affidavitForms.ts form, I do not see those changes in the flow."
 *
 * ⚠ STILL NOT `path.state`, AND STILL A SEAM. The demo course resolves to
 * Florida (`MembershipOverview`, 2026-10-15); the state picked here is the
 * jurisdiction whose COMPLIANCE the journey is drawing, and the course
 * title, the journey and every other figure on the page still come from the
 * path. Picking Colorado over a Florida course is the seam it always was —
 * worth seeing rather than hiding — and it is now a seam a reviewer can
 * close by picking Florida.
 *
 * ⚠ THE DEFAULT IS STILL COLORADO (`AFFIDAVIT_DEFAULT_STATE`), because
 * Colorado is the only state that gates at BOTH the exam door and after it,
 * so it is the state in which every rung of the ladder exists.
 */
const stateNameFor = (state: string) => STATES[state] ?? state

/**
 * WHICH OF THE XCEL FLOW'S ROWS ARE EXAM PREP — Step 2's two.
 *
 * ⚠ BY NAME, NOT BY INDEX. `whiteJourneyTitles` has been reordered twice and
 * its list is shared with three other Homes; an index would move underneath
 * this silently and file rows under the wrong step heading.
 */
const EXAM_PREP_ROWS = ['Prep Review', 'State Exam Simulators']
const isExamPrepRow = (title: string) => EXAM_PREP_ROWS.some((name) => title.startsWith(name))
/* ⚠ THE OPTIONAL PURCHASES, AT THE EXAM DOOR ONLY (2026-12-15, Eric: "Only for the progress state of at the exam door
   80%, add two more items to the step two of exam prep after the first item of prep review … for flashcards and
   recorded live stream exam review … use the bag-shopping-plus … Add in parentheses at the end of both of them the
   word optional purchase"). Not the course's stops: they are drawn after Prep Review, never current, never done, and
   leave the step's own counting — `examPrepCurrentIdx`, `examPrepDone` — to the course's rows. */
const OPTIONAL_PURCHASE_ROWS = ['Flashcards', 'On-demand Lecture Videos'] as const
type OptionalPurchase = (typeof OPTIONAL_PURCHASE_ROWS)[number]
/* Each row opens its product's pop-up — the Upsell band's Learn More pop-ups (2026-12-15, Eric). */
const OPTIONAL_PURCHASE_PRODUCT = { Flashcards: FLASHCARDS_PRODUCT, 'On-demand Lecture Videos': LECTURE_VIDEO_PRODUCT }

/** Step 1's two rows that now HAVE a destination — the exam cover page, and
 *  the post-exam affidavit. The rest of the journey is inert, as it is on the
 *  baseline. */
const CERT_EXAM_ROW = 'Certification Exam'
const AFFIDAVIT_ROW = 'Affidavit'

/**
 * ROWS THIS HOME RENAMES — 2026-12-02, Jillienne, on the last row of Step 1.
 *
 * ⚠ RENAMED HERE, NOT IN `whiteJourneyTitles`. That list is shared with
 * `AtlasHomeJillMain`, `AtlasHomeEricE2E`, `AtlasHomeEricV3` and the White
 * Home, and four other suites assert its wording — renaming it there would
 * move the row on every one of them. Same rule as the ladder: the fork owns
 * its own copy, and the baseline cannot drift under it.
 *
 * ⚠ "Certificate Issued" NAMES THE END STATE, which is what this journey is
 * about: the certificate is the thing withheld while the affidavit is owed,
 * and it is what the last percent is reserved for. The SURVEY leaves the
 * row's name with it — the row still covers both steps; only its title
 * names the one the learner is waiting for.
 */
const ROW_RENAMES: Record<string, string> = { 'Survey & Certificate': 'Certificate Issued' }

/**
 * THE OPTIONAL SURVEY ROW — 2026-12-02, Jillienne: "add a separate row for
 * the survey but only if there is a survey required feature toggle checked
 * on, (keep it off on default)".
 *
 * ⚠ ABOVE THE CERTIFICATE, because that is the order: the survey is the last
 * thing a learner does and the certificate is what it produces. It is
 * inserted BEFORE the titles are turned into rows, so it is sequenced,
 * locked and ticked by exactly the same rules as every other row — a row
 * spliced in afterwards would be the one stop in the list with no padlock on
 * a regulated course.
 *
 * ⚠ "Survey" IS A PROPOSAL, like the other labels on this branch. The shared
 * list's name for the pair is "Survey & Certificate"; splitting it leaves
 * each half naming its own step.
 */
const SURVEY_ROW = 'Survey'
/** The shared list's name for the pair — the marker the survey is inserted
 *  above, read before `ROW_RENAMES` has split it. */
const CERTIFICATE_ROW_SOURCE = 'Survey & Certificate'

/** V3's course tabs — off on 2026-10-08, back on the same day (Eric's
 *  request: "add the course tabs back to the top"). */
const SHOW_COURSE_TABS: boolean = true

/** Each course tab's progress, by position — a rung of the Progress demo control (2026-11-10, Eric): Florida Life and Health
 *  Not Started 0%, New York Life Property and Casualty Developing 36%, New York Education Funding Exam Simulators Completed 95%. */
/* My Courses' cards still in play — not completed, expired or failed — the Home course tabs (2026-11-12, Eric). */
const ACTIVE_MY_COURSES = ATLAS_MY_COURSES.filter((c) => !c.completed && c.badge !== 'Expired' && c.actionLabel !== 'Retake Course')

/* THE COURSE BOXES (2026-11-10, Eric) — a row of outlined course boxes ABOVE the course card, the picked one carrying an
   angle-down — or the tab strip IN the card's head: the design bar's Course tabs control (`atlas-course-tabs-place`) picks
   which. Both drive the same pick and progress. */

/** The two link tiles under the Readiness card (Certificates, Active
 *  courses) — off on WIP 2026-10-13 (Eric's request: "remove"); the right
 *  rail's Quick Links carry both. Built, both layouts (the Design bar's Link
 *  tiles control, which White still uses): set true to bring them back. */
const SHOW_LINK_TILES: boolean = false

export type AtlasHomeAffidavitJourneyProps = {
  path: LearningPathSummary
  courseTitle: string
  coverUrl?: string | null
  /** The course's progress, 0–100 — the band's own figure. */
  percent: number
  /** Pace-model inputs, exactly as the band hands them to `StudyPaceTile`. */
  today: Date
  hoursRemaining: number
  accessExpiresAt?: string
  /** ISO yyyy-mm-dd — the learner's booked exam date, `cgp.examDate` by way of
   *  `MembershipOverview`.
   *
   *  ⚠ USED AGAIN SINCE 2026-10-20, and the round trip is the point. `main`'s
   *  Home accepts this prop and refuses to act on it, because it owned neither
   *  exam prompt and a date it could not show or clear dead-ended the pace
   *  card. This version WIRED Add Date, so the page owns the date now — it can
   *  be entered here, changed here and removed here — and the pace model is
   *  entitled to read it again. The two facts are one decision; see the note
   *  at `studyPace` below. */
  examDate?: string
  notStarted?: boolean
  onBegin?: () => void
  onOverview?: () => void
  onOpenStop?: (courseId: string) => void
  onOpenStep?: (id: string) => void
  onOpenRequirements?: () => void
  /** The learner's ACTIVE courses, for the tab strip above the title. Two or
   *  more shows the strip; one hides it. Unset = this course plus the demo's
   *  invented second course (below). */
  courses?: AtlasCourseTab[]
  onSelectCourse?: (id: string) => void
  /** "All courses ›" — defaults to the same destination as the side card's
   *  My Courses link (`section=courses`). */
  onAllCourses?: () => void
}


/* NO LINKS on the End-to-End Demo's Home (2026-10-15, Eric's request): the
   controls stay drawn and do nothing — Course Overview, Begin Course, the
   journey stops, the tiles, My Courses and My Certificates. Set false to wire
   them again.

   ⚠ COURSE OVERVIEW *AND BEGIN COURSE* ARE EXEMPT ON THE END-TO-END WALK
   — Begin joined 2026-10-16 ("make this button go into the compass course"),
   under its own flag and landing in a lesson rather than on the dashboard.
   The rest of the sentence applies to both (2026-10-16,
   Jillienne: "clicking Course Overview … will now link up with Anjani's
   Prototype"). `useCourseOverviewOpensCompass` is `?journey=full` AND the
   flag, so this exemption is live on HER row's walk and nowhere else — the
   Atlas Learning tile, which renders this same component, keeps the inert
   button. This one DOES leave Home, which is the one thing `LINKS_OFF`
   exists to prevent; it is allowed to because joining Atlas to Compass is
   exactly what the End-to-End row is for.

   ⚠ THE THREE INFORMATION SHEETS ARE EXEMPT (2026-10-15, Jillienne: Exam
   Information, Applying for a License and State Requirements "should trigger
   the updated sheets from Jills Hybrid version"). They are the same handlers
   Hybrid is given — `onOpenStep` and `onOpenRequirements`, both from
   `MembershipOverview`, which owns the sheets for every version — so the demo
   shows the current ones rather than a copy that can go stale. A sheet opens
   OVER Home and closes back to it, so none of them leaves the demo, which is
   what `LINKS_OFF` is there to prevent. */
/* The window a learner who has not started gets, when Expires is on
   Automatic — see `accessIso`. */
export const ZERO_ACCESS_DAYS = 30
const LINKS_OFF = true
const NO_LINK = () => {}

/**
 * HOW LONG FROM NOW, UNDER A DATE — 2026-10-20, Jillienne: "add the days
 * underneath this section too. change them both to (in ## days)".
 *
 * ⚠ ONE PHRASE FOR BOTH ROWS. The pace card's two figures — the estimated
 * completion date and the booked exam — are the same kind of fact, a day in
 * the future, and they sat in two different voices: one had no count at all
 * and the other read a bare "18 days". A reader comparing them should not
 * have to notice that they are counted the same way; the parentheses are
 * what make the line read as a gloss on the date above it rather than as a
 * second figure.
 *
 * ⚠ THE EDGES ARE NOT "in 0 days". A count only makes sense while the date
 * is ahead, so today says so and a date behind us says that instead — both
 * reachable on the exam row, which takes whatever date a reviewer typed.
 * `paceFit.days` cannot be negative, so the completion date only ever uses
 * the first arm.
 */
/** Step 1's titles with the Survey row in them, or exactly as they came.
 *  See `SURVEY_ROW`. */
function withSurveyRow(titles: string[], required: boolean): string[] {
  if (!required) return titles
  const at = titles.indexOf(CERTIFICATE_ROW_SOURCE)
  /* ⚠ APPENDED IF THE MARKER EVER MOVES, rather than dropped. The shared
     list has been reordered twice; a survey the toggle asked for and the
     journey silently did not draw is the worse failure. */
  return at < 0 ? [...titles, SURVEY_ROW] : [...titles.slice(0, at), SURVEY_ROW, ...titles.slice(at)]
}

function inDaysNote(days: number): string {
  if (days < 0) return '(date has passed)'
  if (days === 0) return '(today)'
  return `(in ${days} ${days === 1 ? 'day' : 'days'})`
}

export function AtlasHomeAffidavitJourney({
  path,
  courseTitle,
  coverUrl,
  percent,
  today,
  hoursRemaining,
  accessExpiresAt,
  examDate,
  notStarted = false,
  onBegin,
  onOverview,
  onOpenStop,
  onOpenStep,
  onOpenRequirements,
  courses,
  onSelectCourse,
  onAllCourses,
}: AtlasHomeAffidavitJourneyProps) {
  const [searchParams, setParams] = useSearchParams()
  // Eric/Atlas White renders this Home too, on its white page (2026-10-14).
  // End-to-End Demo is White's duplicate, so it is "on White" here.
  /* ⚠ RESOLVED, NOT RAW — 2026-10-14, the day this version became the
     default. On a bare `?demo=1` the raw param is null, so this answered
     false and the baseline drew WIP's toned layout with the course tabs
     instead of its own. `DefaultVersionResolution.test.tsx` pins the two
     renders equal. */
  const { brand: e2eBrand } = useAccount()
  const onWhite = isEricAtlasWhiteLike(resolveDashboardVersion(searchParams.get('version'), e2eBrand))
  /* A MY COURSES CARD'S COURSE, when the learner came from one (2026-11-04, Eric's request) — its title and cover, and
     SINCE 2026-11-24 ITS ACCESS DATE AND ITS PROGRESS TOO (Jillienne: "when clicking on a card from the my courses page, it
     needs to update accordingly on this atlas home page, the access ends should match logic, as well as the course progress
     should match logic"). Read up here because the access window below is built from it. The card still sets the demo
     bar's Progress and Expires on its way here (`atlasHomeStateFor`, to the NEAREST presets), so the bar is close to what
     Home shows — but the bar's rows are fixed steps (7 · 15 · 30 · 90 days; 14% · 36% · 75%) and a card's own figures
     rarely sit on one, so while `?atlasCourse=` is on the address the CARD is the source of the date and the percent and
     those two bar controls are not. Leave My Courses and come back by another route and the bar rules again. */
  const atlasCourseParam = searchParams.get(ATLAS_HOME_COURSE_PARAM)
  // Memoised so the pace model's `useMemo` below sees a stable dependency (the React Compiler lint asks for it).
  const cardCourse = useMemo(() => atlasHomeCourseFor(atlasCourseParam, e2eBrand), [atlasCourseParam, e2eBrand])
  /* The demo's course title — short, or long when the Long title control is
     on, and FOLLOWING THE COURSE CONTROL since 2026-10-15. This is the
     dashboard, so it shows the course the reviewer picked; the invite door at
     `/end-to-end-demo` keeps `useEndToEndCourseTitle` and stays Florida. */
  const e2eTitle = useDashboardCourseTitle()
  /* Course Overview is exempt from `LINKS_OFF` on the End-to-End row's walk,
     where it opens Anjani's Compass — see the note on `LINKS_OFF`. */
  const overviewOpensCompass = useCourseOverviewOpensCompass()
  /* …and Begin Course, which opens the Compass SESSION on the same walk. */
  const beginOpensCompass = useBeginOpensCompassSession()
  /* The walk's tidied Study Journey steps — see `useWalkStudyJourneySteps`. */
  /*
   * ⚠ THE WALK'S JOURNEY IS THIS VERSION'S DEFAULT — 2026-10-20, after
   * Jillienne: "this section should match what is on main, why is it
   * different?", pointing at Step 3.
   *
   * It was `useWalkStudyJourneySteps()`, which is `?journey=full`. Making Step
   * 2 unconditionally draw the exam card left the rest of the journey on the
   * flag, so a bare visit got the WALK'S STEP 2 beside the NON-WALK STEP 3 — a
   * shape neither the demo nor the mock has ever had:
   *
   *   Step 2  the exam card            ← the walk's
   *   Step 3  "Apply online, then submit your fingerprints."   ← not
   *           [ Florida State Requirements ]                   ← not
   *
   * Both of her mocks show the walk's Step 3 — "Applying for a License" as a
   * stop, no detail sentence, no State Requirements button — because the three
   * changes are ONE treatment: the journey as a list of things to do rather
   * than a recitation of facts. Splitting them is what produced the hybrid.
   *
   * ⚠ IT DOES NOT MAKE THE FLAG POINTLESS, it makes it Eric's. `e2e-walk-journey-steps`
   * still decides the shape on `eric-atlas-e2e`, where the walk is a route into
   * the demo; here the walk's shape IS the version, so there is nothing left to
   * gate. The flag's own description says the tile is unaffected either way —
   * that stays true, because this is the other Home.
   */
  const walkSteps = true
  /* Which Study Pace card — the dial or the stepped states. A design-bar
     radiogroup; see `atlas-pace-card`. */
  /* Whether Home's Quick Links reach My Courses and My Certificates
     (2026-11-02). `LINKS_OFF` below silences every navigating row; these two
     are real pages now, so they are let back through. */
  const learningPagesLive = useFeatureFlag('atlas-home-opens-learning-pages').enabled
  // Eric's working copy of the extension band, drawn under it (2026-12-10) — see `extensionBandWithAlt`.
  const extensionBandAlt = useFeatureFlag('atlas-extension-band-alt').enabled
  const paceCard = useFeatureFlag('atlas-pace-card').variant ?? 'ring'
  // How Step 2 draws its two optional purchases — text, pill or badge (2026-12-29, Eric).
  const optionalPurchaseLook = useFeatureFlag('atlas-optional-purchases').variant ?? 'v2'
  /* Eric's Figma pass on the ring card (592:457), from his breakpoints
     branch (2026-11-03) — a sibling, switched here by `atlas-pace-card-figma`;
     its panel takes 32 a side. */
  const RingCard = useFeatureFlag('atlas-pace-card-figma').enabled ? AtlasPaceRingCardFigma : AtlasPaceRingCard
  /* The list copy of the progress panel is drawn at the Mobile breakpoint
     only — see `ringListCopy` below. Rendered, not hidden: a hidden copy is
     still a second copy of every figure on the card. */
  // …or the live page in a phone-wide window (2026-11-25) — `usePhoneLayout`.
  const phoneFrame = usePhoneLayout()
  // Above the card or in it — the design bar's Course tabs (2026-11-10, Eric).
  const coursePlace = useFeatureFlag('atlas-course-tabs-place').variant ?? 'off'
  const coursePickerAbove = coursePlace === 'above'
  const SHOW_COURSE_BOXES = coursePickerAbove
  // Off (same day, Eric): neither the boxes nor the tabs.
  const showInCardTabs = coursePlace === 'in-card'
  /* THREE PHONE LAYOUTS FOR THE PROGRESS PANEL (2026-11-04, Eric's request),
     cycled by a click on the panel's bottom-left corner: the two columns, the
     list (`listProgress`), and one row at a time under tabs. A demo toggle in
     page state, like the course head's cover click. */
  // The tabs were the phone's default from 2026-11-04 (Eric's request); the
  // corner still cycles on to the two columns and the list.
  /* THE STACK IS THE PHONE'S DEFAULT (2026-11-25, Jillienne, with the desktop panel selected: "on mobile, this section UI
     should remain the same, do not shrink into tabs"): the ring card exactly as the desktop column draws it — the dial
     centred under its eyebrow, Study Pace and Estimated Completion under their rules — at the phone's width. It takes
     the list copy's class so the two-column rules skip it, and `data-layout="stack"` so the phone's dial rules do too. */
  const [phoneLayout, setPhoneLayout] = useState<'columns' | 'list' | 'tabs' | 'stack'>('stack')
  const [phoneTab, setPhoneTab] = useState<PacePhoneTab>('progress')
  /* Whether the column carries Exam readiness at all — a design-bar on/off,
     see `atlas-readiness-section`. */
  const showReadinessFlag = useFeatureFlag('atlas-readiness-section').enabled
  /* ⚠ READ UP HERE, not beside the other bar controls below, because the
     access window and the ring both need it before they are computed. It is
     the DEMO bar's Progress since 2026-10-16 (Eric's design control until
     then) — which state the module opens on, its figure, and the readiness
     band with it. */
  /* ⚠ THE STAGE, NOT THE DEMO BAR'S PROGRESS. `atlas-v3-progress` is the
     ten-rung ladder the other four Homes read; this Home is about six
     stages of one compliance journey, and they are not points on that
     scale. The control is the DESIGN bar's (`atlas-affidavit-stage`),
     because what it shows is an exploration rather than a statement about
     how the product behaves for different learners — the line the two bars
     are split on. */
  const stagePickRaw = useFeatureFlag('atlas-affidavit-stage').variant ?? 'not-started'
  /* WHOSE COMPLIANCE THIS JOURNEY IS DRAWING — the same flag the modal
     reads, so the bar and the document can never name two different states
     (2026-12-03). See the note on `stateNameFor`. */
  const affidavitState = useFeatureFlag('affidavit-v2-state').variant ?? AFFIDAVIT_DEFAULT_STATE
  const affidavitStateName = stateNameFor(affidavitState)
  /* WHICH MOMENTS THIS STATE ASKS FOR — the three gates, each present only
     where the state has a document at it. */
  const hasPostAffidavit = affidavitMomentsFor(affidavitState).includes('post')
  /* Whether this course asks for a completion survey — off by default, on
     the direct ask. See `atlas-survey-required`. */
  const surveyRequired = useFeatureFlag('atlas-survey-required').variant === 'required'
  // (White's course-head panel was measured here so Quick Links could take its height — 2026-10-14 to 2026-11-10.)
  const go = (section: string, coursePage?: string) =>
    LINKS_OFF ? undefined : setParams((prev) => {
      const next = new URLSearchParams(prev)
      next.set('section', section)
      if (coursePage) next.set('coursePage', coursePage)
      else next.delete('coursePage')
      return next
    })

  /* ⚠ AT 0% THE WINDOW MOVES, NOT JUST THE COUNT — 2026-10-19, Jillienne:
     "there is 30 days on default, why is it now showing not enough time left
     in pacing".

     The 30 arrived on 2026-10-16 ("at 0% should default to 30 days for course
     access") as a DISPLAY override on the count alone, and the note here said
     so: the date beside it stayed the persona's, "so at 0% the two no longer
     agree by arithmetic… worth doing properly if the pair ever has to be read
     together". They are read together — the pace card reads the real window
     while the meta printed 30 — so on the default screen the card could say
     "Not enough access left" under a line promising 30 days, and even at
     Automatic the 30 contradicted the 05/29 date printed beside it.

     One window now, derived once and read by all three: the meta's date, its
     count, and the pace model. Not Started means the clock has not started,
     so the window IS today plus thirty.

     ⚠ AN EXPLICIT EXPIRES PICK STILL WINS. The ask was for a DEFAULT; a demo
     control set to "1 day" that silently became thirty would be a control
     that does nothing at the one progress state the demo opens on. */
  /* ⚠ THE 0% OVERRIDE IS GONE — 2026-10-20, when Automatic left the Expires
     control and its default became 30 days.

     It was `progressPick === 'not-started' && expiryPick === 'auto'`, giving
     `today + ZERO_ACCESS_DAYS` so the meta's date, its count and the pace
     model read one thirty-day window instead of the persona's. With no
     `auto` the condition can never be true, so the branch was dead the
     moment the control changed — and the control now hands every surface the
     same thirty days directly, which is what the override existed to fake.
     Measured both ways before removing it: "06/10/2026, 30 days to complete"
     either way.

     ⚠ `ZERO_ACCESS_DAYS` IS KEPT, unreferenced, with its own note — it is the
     record of where the number came from ("at 0% should default to 30 days
     for course access", 2026-10-16) and the thing to restore if Expires ever
     regains a per-state arm. */
  // The card's own access date when the learner came from a card (2026-11-24); the Expires control's window otherwise.
  const accessIso = cardCourse?.expiresAt ?? accessExpiresAt
  /**
   * EXPIRY IMPLIES THE LEARNER HAD STARTED (2026-10-20, Jillienne: "when
   * expired, lets show some sort of progress as most users would have at
   * least started the course before expiration").
   *
   * ⚠ IT MOVES THE RUNG, NOT THE RING. Every figure on the page comes off
   * `progressPick` — the dial, the lesson count, which stops carry checks,
   * the readiness band and the pace standing — so nudging the percent alone
   * would have printed 36% over a journey with nothing ticked and a lesson
   * row still reading 0 of 36. One substitution, at the source, and all of
   * them move together.
   *
   * ⚠ `developing`, NOT `on-track`. 14% is barely through the door; the
   * story expiry tells is a learner who was working and ran out of window,
   * which 36% reads as. One word to change if that is the wrong register.
   *
   * ⚠ THE COST, STATED: the Progress dropdown still says "Not Started 0%"
   * while the card shows 36%, because a stored variant cannot tell a
   * deliberate pick from the default. An explicit Not Started + Expired is
   * the one combination a reviewer cannot reach. The alternative is an
   * `expired` rung on the Progress picker itself — the ladder already has
   * one, off the picker — which is a demo-bar decision rather than a card's.
   */
  const accessExpired = (daysUntil(accessIso, today) ?? 1) <= 0
  /* ⚠ READINESS GOES WITH THE PLAN (2026-10-20, Jillienne: "when expired,
     all of the other things below the Course progress will not show"). It
     reads how ready the learner is for an exam they can no longer sit from
     here, and it sits in the column the pace card just truncated — leaving
     it would put a readiness dial under a card that stops at "purchase an
     extension". The FLAG is untouched; only this state hides it. */
  const showReadiness = showReadinessFlag && !accessExpired
  /* ⚠ EXPIRY IMPLIES SHE HAD STARTED — the baseline's rule, one rung
     along: `in-progress` is this ladder's "was working and ran out of
     window". The cost is the baseline's too: the Stage dropdown still reads
     "Not started 0%" while the card shows 36%, because a stored variant
     cannot tell a deliberate pick from the default. */
  const stagePick = accessExpired && stagePickRaw === 'not-started' ? 'in-progress' : stagePickRaw
  /* ONE RUNG ANSWERS THE PAGE: the ring, which rows carry a check in each of
     the two step lists, whether the course is COMPLETE, whether the
     CERTIFICATE is hers, which affidavit is owed and where the exam is.
     Read here rather than beside the journey, because the course head row
     above needs it too. */
  // Which optional purchase's pop-up is open, from Step 2's rows at the exam door.
  const [purchaseOpen, setPurchaseOpen] = useState<OptionalPurchase | null>(null)
  // The extension band's Purchase an extension → the course's Details sheet (2026-12-17, Eric).
  const [extensionSheetOpen, setExtensionSheetOpen] = useState(false)
  const rung = atlasAffidavitRungFor(stagePick, affidavitState)
  /* HOW HARD THIS LEARNER STUDIES — the Demo Controls' Pacing axis
     (2026-10-20). `STYLE_FACTORS` has been a `studyPace` input since the
     module was ported and had never been wired to a control on any surface;
     this is the wire. One value moves the week goal, the hours a week, the
     completion date, the name beside the dial and the dial's own glyph,
     because all five derive from the model rather than being typed. */
  const paceStyle = resolvePaceStyle(useFeatureFlag(PACE_STYLE_FLAG_KEY).variant)
  /*
   * THE EXAM DATE BINDS AGAIN HERE — 2026-10-20, the other half of wiring Add
   * Date.
   *
   * ⚠ `AtlasHomeEricE2E` PASSES `undefined`, DELIBERATELY, and the difference
   * between the two Homes is not a disagreement — it is the same rule answered
   * by two pages with different powers. (This paragraph used to say "`main`'s
   * copy of this file passes undefined", which stopped being true the moment
   * this file WAS main's copy; naming the other component instead is what keeps
   * it true after a merge.) A page may act on a date only
   * if it can SHOW it, CHANGE it and REMOVE it. The End-to-End Demo's Home can
   * do none of those (both of its exam prompts are decoration, and say so), so
   * a date typed in Compass weeks earlier dead-ended its pace card for good,
   * per browser, with the page still asking "When is your exam?" underneath
   * the message about the answer. Refusing the date was the honest fix there.
   *
   * THIS VERSION EARNED IT BACK. `ExamDatePrompt` and `ExamDateQuestionPill`
   * both write to `examDateStore` now, both print the stored date, and both
   * offer Remove — so every figure the date moves has a control on this page
   * that moved it.
   *
   * ⚠ WHICH MEANS "NO PACE FITS" IS REACHABLE HERE, AND THAT IS CORRECT. Enter
   * an exam inside `EXAM_BUFFER_DAYS` of today and the card says so, naming the
   * exam rather than access (`noPaceMessage`'s exam arm). It is no longer a
   * dead end: Remove is sitting next to the date that caused it. Do not "fix"
   * that by passing `undefined` again — that would restore the baseline's
   * behaviour on a page that no longer needs it, and silently make Add Date a
   * control that changes nothing.
   */
  const model = useMemo(
    () =>
      studyPace({
        today,
        hoursRemaining,
        accessExpiresAt: accessIso,
        examDate,
        style: paceStyle,
        nights: notStarted ? NOT_STARTED_NIGHTS : undefined,
      }),
    [today, hoursRemaining, accessIso, examDate, paceStyle, notStarted],
  )
  const preset = defaultPreset(model)
  /*
   * THE GENTLEST PACE THAT ACTUALLY FITS — 2026-10-15, with the Expires
   * control.
   *
   * ⚠ `defaultPreset` RETURNS THE RECOMMENDED ONE WHETHER OR NOT IT FITS, and
   * reading its `state` as "no pace exists" is wrong by one preset. At 7 days
   * of access the recommended pace wants 3192 minutes a week and reports
   * `no` — while RELAXED fits the same window at 1064, heavy but real. The
   * card said "there isn't enough access left to finish this course" with a
   * workable plan sitting in the model one row up.
   *
   * `presets` is ordered relaxed → recommended → focused, so the first that
   * is not `no` is the gentlest that fits. Everything `no` — the 1-day row —
   * means none does, and THAT is when the card says so.
   */
  const paceFit = preset.state === 'no' ? model.presets.find((x) => x.state !== 'no') : preset
  /* ⚠ WHY NOTHING FITS, WHEN NOTHING DOES — 2026-10-19, Jillienne, after the
     card told her to extend access while her EXAM was the binding deadline.
     `resolveCeiling` already records which of the two ceilings won, for
     exactly this ("so the UI can explain itself instead of silently
     switching"); both cards ignored it and blamed access either way. This
     hands the model's own answer to whichever card is on screen. */
  const noPace: NoPaceReason = {
    binding: model.binding,
    days: model.daysToCeiling,
    dateIso: model.hardEndIso,
    /* ⚠ THE EXAM'S OWN COUNT, from the exam date — not `daysToCeiling`, which
       is the coursework deadline a review buffer earlier. See
       `NoPaceReason.examDays`; deriving one from the other is the mistake that
       file exists to prevent. */
    examDays: examDate ? (daysUntilIso(examDate, today) ?? undefined) : undefined,
  }
  /*
   * ADD DATE, WIRED — 2026-10-20. Three pieces of state and nothing else: the
   * DATE itself is not held here, it is `examDateStore`'s, arriving as the
   * `examDate` prop. Keeping a local copy beside it is how the two come to
   * disagree — the Study Calendar carried its own `calendar.examDate` for
   * exactly that reason and `exam-date-single-store` has just finished
   * unpicking it.
   *
   * `picking` is which phase the prompt is in; `notYet` is Not Yet's dismissal,
   * which was always presentational and still is.
   */
  const [picking, setPicking] = useState(false)
  /* ⚠ `writeExamDate`, NOT `writeExamDateTime`. The picker collects a DAY; the
     Study Calendar's own editors collect a day and a slot. Passing an empty
     time here would write `cgp.examTime` as a blank string and the calendar
     would show a booked exam at no time — so a surface that does not ask for
     the time does not write one, and the time already stored survives a date
     change. */
  const saveExamDate = (iso: string) => {
    writeExamDate(iso)
    setPicking(false)
  }
  /* ⚠ REMOVE IS WHAT MAKES READING THE DATE LEGITIMATE — see the note at
     `studyPace`. Without it this page would be acting on an input it could not
     undo, which is the whole of the bug the baseline was fixed for. */
  const removeExamDate = () => {
    clearExamDate()
    setPicking(false)
  }
  /* ⚠ ONE SUBTRACTION FOR BOTH PLACES THAT PRINT IT — the Scheduled stop and
     the pace column. Two call sites each doing their own is how the mock ended
     up showing 29 and 18 for the same date. */
  const examDays = examDate ? daysUntil(examDate, today) : null
  const examPromptProps = {
    examDate,
    picking,
    today,
    /* ⚠ NO `stateName` HERE. `state` is derived from `path` further down the
       body, and a const read above its declaration is a TDZ throw at render,
       not a compile warning you would notice. The two call sites pass it. */
    onAdd: () => setPicking(true),
    onCancel: () => setPicking(false),
    onSave: saveExamDate,
    onRemove: removeExamDate,
  }
  /* NOT STARTED — the 0% state. Several things read it: the access window
     below, the ring's figure, and the Readiness card's empty band. */
  const atZeroProgress = rung.percent === 0
  /* ⚠ THE RUNG'S OWN `complete`, NOT `percent === 100` AND NOT A KEY
     COMPARISON. Stage 5 is 100% and not complete; the baseline's
     `progressPick === 'completed'` could only ever say one of those two
     things. Everything the baseline hangs on `completedView` — the eyebrow,
     the Review Course label, the congratulation, the meta row's
     celebration — is about having FINISHED, so they all keep reading this
     one. The CERTIFICATE is the one that had to come apart from it; see
     `certificateAvailable` below. */
  const completedView = rung.complete
  /* ⚠ A SECOND BOOLEAN, AND IT IS THE POINT OF THE FORK. Declared on the
     rung, never derived — not from the percent and not from `complete`
     either. Withheld at stage 5 while the post-exam affidavit is
     outstanding (Chi's note: the pass status and the grade are saved, the
     certificate is not released), which is why Stage 5 draws no View
     Certificate button under a ring reading 100%. */
  const certificateAvailable = rung.certificateAvailable
  /* ⚠ IS THERE ANY STUDYING LEFT? — 2026-12-03, the ladder's third column.
     It was inferred in two places and the two disagreed: `progressOnly` read
     `exam === 'open'`, so the pace advice vanished DURING the exam and came
     back at `awaiting-affidavit`; the access count read `complete`, so "29
     days to complete" sat over a course with nothing left to complete. One
     declared column, read by both. */
  const noStudyLeft = rung.courseworkDone
  const ringAtZero = paceCard === 'ring' && atZeroProgress
  /* ⚠ THE LAST USABLE DAY, NOT THE DAYS UNTIL THE DATE — 2026-10-20. This read
     `Math.max(0, daysUntil(accessIso, today))`, one more than the number the
     pace card directly below it plans against: `resolveCeiling` has always
     held that "finishing on the day access dies is not finishing", so a
     header saying "30 days to complete" sat over a plan with 29 to work in.
     `usableDaysLeft` is that one rule, and the model reads it too now.

     ⚠ CLAMPED HERE, SIGNED THERE. The helper returns a negative once access
     has ended, which `resolveCeiling` needs; a printed count does not. */
  const rawAccessDays = accessIso ? Math.max(0, usableDaysLeft(accessIso, today) ?? 0) : null
  /* ⚠ DERIVED, NOT OVERRIDDEN (2026-10-19). It was `atZeroProgress ? 30 :
     rawAccessDays` — a count that ignored the date printed beside it and the
     window the pace card read. The 30 lives in `accessIso` now, so this is
     arithmetic on one window again and the three figures cannot disagree. */
  const accessDays = rawAccessDays
  /**
   * HOW URGENT THAT DEADLINE IS — 2026-10-20, carrying the four-arm treatment
   * across from `hybrid-course-expiry`, which proved it on Hybrid — Pacing
   * Exploration on 2026-10-07.
   *
   * ⚠ NO SECOND CONTROL. Hybrid's version is a design-bar flag that picks a
   * date to suit the arm, because that Home has no real window to read. This
   * one is DERIVED from `accessIso` — the Expires demo control already offers
   * 1, 7 and 15-day arms, so every tier is reachable from the bar a
   * stakeholder is already using, and the colour cannot contradict the date.
   *
   * ⚠ COMPLETED NEVER WARNS, and the ladder's own 100% arm says so too — see
   * `completedView` below, which replaces the count with the congratulation
   * and runs first. `courseExpiryTier` enforces the same ruling from the data
   * side, so neither path can warn a learner who has finished.
   */
  const expiryTier = courseExpiryTier(
    { status: completedView ? 'completed' : 'in-progress', expiresAt: accessIso },
    today,
  )
  /* ⚠ THE ICON IS PART OF THE STATE, NOT DECORATION — Hybrid's rule, and the
     reason it is worth carrying: it is the cue that survives a greyscale
     screen, where the tone alone says nothing at all. */
  const expiryIcon =
    expiryTier === 'soon' ? (
      <TriangleExclamation size={13} aria-hidden />
    ) : expiryTier === 'urgent' || expiryTier === 'expired' ? (
      <CalendarExclamation size={13} aria-hidden />
    ) : null
  const expiryTone =
    expiryTier === 'soon'
      ? 'var(--color-warning-700)'
      : expiryTier === 'urgent'
        ? 'var(--color-error-600)'
        : expiryTier === 'expired'
          ? 'var(--color-neutral-800)'
          : null
  /* ⚠ `color: inherit`, NOT A SECOND TONE. Both styles pin their own colour,
     so the row's `color` would not reach them and the warning would stop at
     the icon. Inheriting keeps ONE definition of the tier's colour. */
  const metaLabel = (base: CSSProperties) => (expiryTone ? { ...base, color: 'inherit' } : base)
  /* ⚠ ZERO IS "TODAY IS THE LAST DAY", NOT "0 DAYS" (2026-10-20). On the day
     before access dies there are no further days to study in, and a literal
     "0 days to complete" reads as an error rather than as urgency. Every
     other count keeps the wording the card has always used. */
  /* ⚠ PURCHASE EXTENSION LIVES IN `AtlasCourseHeadRow` NOW (2026-10-21). It
     was built here, and the dev handoff's preview of this card then drew its
     own copy — which is exactly how the two came to disagree about when the
     button appears at all. The component takes the tier and decides the
     treatment. What extending actually DOES is still a product decision nobody
     has taken, so it is still wired to nothing, deliberately. */
  /* ⚠ THE EYEBROW NAMES THE STATE ONCE ACCESS HAS ENDED (2026-10-20,
     Jillienne, on "CURRENT COURSE": "lets make that change to Expired").
     It is the card's first line, and "Current course" over a closed window
     is the one label on the card still claiming the course is live.

     ⚠ THE SECTION'S `aria-label` STAYS "Current course". That names the
     REGION — what a screen-reader user is moving into — and renaming a
     landmark by its contents' state makes the page's structure change shape
     under them. The visible eyebrow is the state; the landmark is the
     place. */
  const courseEyebrow = expiryTier === 'expired' ? 'Expired' : 'Current course'
  const daysToCompleteCopy =
    accessDays === 0 ? 'Today is the last day' : `${accessDays} ${accessDays === 1 ? 'day' : 'days'}`
  /* EXPIRES · DAYS TO COMPLETE, under the course title (Figma 368:519,
     2026-10-13, Eric's request). The course's own access end and the days
     left to it — the figures the Access tile reads — not the frame's sample
     11/04/2026 and 27 days. Like the rest of the card, it is the first
     course's whichever tab is picked. */
  const expiresOn = dateFromIso(accessIso)
  /* THE EXTENSION OFFER'S SURFACE — `atlas-extension-offer`, 2026-12-08.
     Mounted here as well as on the End-to-End Demo because the control
     reaches this version whether or not the band does: `versionInScope` hands
     a flag scoped to `eric-atlas-e2e` to its copy, so without this the three
     rows would sit on this Home's design bar changing nothing. V1 is this
     page as it stands — the head's button from seven usable days out. V2 is
     the standing band, with that button suppressed. */
  /* ⚠ ANY ARM BUT V1, NOT `=== 'v2'`. V3 is V2 with the offer written
     into the sentence instead of a button (2026-12-08); it stands when V2
     stands and suppresses what V2 suppresses, and the band itself picks
     the treatment. Tested against 'v2' here, V3 would draw no band AND
     leave the head's button suppressed — the offer gone from the page
     with nothing erroring. */
  const extensionOffer = useFeatureFlag('atlas-extension-offer').variant ?? 'v1'
  const extensionBand = extensionOffer !== 'v1'
  /* Access GONE. V2 leaves this state alone in every Home: the band is not
     drawn once the date has passed, so taking the head's primary Purchase
     Extension too would leave the one state where the offer is the only
     remaining action with no offer at all. */
  /* ⚠ THE BAND NOW STANDS WHEN ACCESS HAS GONE TOO (2026-12-08, Jillienne:
     "work on the different variants possible for expired, expiring soon
     etc."). THIS REVERSES 2026-12-07, which read: the band offers MORE time,
     which is not what an expired learner is buying, so it goes and the head
     keeps its primary.

     What changed is that the band is no longer a one-state strip. It carries
     the deadline, the state's own sentence and the offer, and in the expired
     state those are the three things the page has to say — so the argument
     for sending the learner to a lone button in the head instead stopped
     holding. The offer is still made exactly ONCE: the head's button is
     suppressed in every tier now, not every tier but this one.

     ⚠ `expiredView` IS NOT THIS. That is the demo's whole-page expired
     layout, a different arrangement of the Home; it still draws no band. */
  const showExtensionBand = extensionBand && Boolean(expiresOn) && !completedView
  /* ⚠ EXPIRED PUTS THE BAND ABOVE THE HEAD (2026-12-08, Jillienne, on the
     red band: "when expired, move this to the top of the page"). In every
     other state the band is the course's own business and reads under the
     title that names the course. Once access has gone it is not business,
     it is the reason nothing else on the page can be done — and a learner
     who scrolls past a Begin Course button to find out why it will not work
     has been told in the wrong order.

     ONE ELEMENT, TWO SLOTS, so the band cannot end up drawn twice or
     configured differently in the two places. */
  const extensionBandEl =
    showExtensionBand && expiresOn ? (
      <AtlasExtensionBand
        endsOn={expiresOn}
        days={accessDays ?? 0}
        tier={expiryTier}
        /* ⚠ `noStudyLeft`, NOT `completedView` — the same column the head
           four lines up reads, and for the same reason. The band draws its
           own copy of the access row, so passing the other boolean put "29
           days to complete" inside the band at the exam door while the head
           directly above it had already dropped the count. That is the exact
           disagreement the ladder's third column was declared to end
           (2026-12-03); it came back here because the band is a surface that
           did not exist yet when it was declared, and the merge of
           2026-12-09 is where the two met. The band itself still SHOWS — an
           extension is worth offering to someone waiting on an affidavit —
           only the countdown goes. */
        complete={noStudyLeft}
      />
    ) : null
  /* ERIC'S ALTERNATE IN THE BAND'S PLACE (2026-12-10). `AtlasExtensionBandAlt` was drawn under the band to compare
     ("duplicate this right below it so I can work on an alternate version"); the same day, Eric: "remove the top
     version of the band", so with `atlas-extension-band-alt` on the copy stands alone, in whichever slot the band would
     have taken. Off, Jillienne's band, untouched. Same props, so it shows exactly when the band would. */
  /* UPSELL (2026-12-10, Eric): the Extension offer's fourth arm draws the Additional resources band in the access band's place. */
  /* With the Upsell band under the title card, Step 2 does not offer the same two products again (2026-12-15, Eric:
     "when the upsell extension offer is present below the title card, do not show the flash card and recorded
     livestream items under the exam prep step"). */
  const upsellBandShown = Boolean(extensionBandEl) && extensionOffer === 'upsell'
  const extensionBandWithAlt =
    upsellBandShown ? (
      <AtlasAdditionalResourcesBand />
    ) : extensionBandEl && expiresOn && extensionBandAlt ? (
      <>
        <AtlasExtensionBandAlt
          endsOn={expiresOn}
          days={accessDays ?? 0}
          tier={expiryTier}
          complete={noStudyLeft}
          onPurchase={() => setExtensionSheetOpen(true)}
        />
        {/* "Purchase an extension" opens the My Courses card's own Course Details sheet for this course (2026-12-17,
            Eric) — Home's title, date and percent on the card's record, so the sheet says what the page says. */}
        <AtlasCourseExtensionSheet
          data={{
            ...(cardCourse ?? ATLAS_MY_COURSES[0]),
            title: cardCourse?.title ?? e2eTitle,
            expiresAt: accessIso,
            progress: cardCourse?.progress ?? rung.percent,
            // The sheet's verb follows Home's percent — Begin Course at 0, as the head says.
            ...(cardCourse ? null : { actionLabel: rung.percent > 0 ? 'Resume Course' : 'Begin Course' }),
          }}
          open={extensionSheetOpen}
          onClose={() => setExtensionSheetOpen(false)}
        />
      </>
    ) : extensionBandEl
  const bandAboveHead = expiryTier === 'expired'
  /* ⚠ ONE IMPLEMENTATION, SHARED WITH THE DEV HANDOFF (2026-10-21). The White
     arm used to be inline here while the handoff's preview of this card drew
     its own approximation of it — so the thing a developer builds from and the
     thing `main` renders were two pieces of code, and they had already
     diverged on the rules and the date format. `WhiteCourseMeta` is that arm
     now, and it takes the TIER rather than deriving one, so the colour on the
     page and the colour in the handoff both come from `courseExpiryTier`.
     The WIP arm below is untouched: a different row, not a different skin. */
  const courseMeta =
    expiresOn && accessDays != null ? (
      onWhite ? (
        <WhiteCourseMeta
          endsOn={expiresOn}
          days={accessDays}
          tier={expiryTier}
          complete={noStudyLeft}
        />
      ) : (
        <div style={{ ...META_ROW, ...(expiryTone ? { color: expiryTone } : null) }}>
          {expiryIcon ? (
            <span aria-hidden style={{ display: 'inline-flex', alignItems: 'center', marginRight: -2 }}>
              {expiryIcon}
            </span>
          ) : null}
          <span style={META_PAIR}>
            <span style={metaLabel(META_LABEL)}>
              {expiryTier === 'expired' ? 'Course Access Ended:' : 'Expires:'}
            </span>
            <span style={metaLabel(META_VALUE)}>
              {expiresOn.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}
            </span>
          </span>
          {completedView ? (
            <span style={META_PAIR}>
              <span aria-hidden style={META_DIVIDER} />
              <span style={META_VALUE}>Congrats! You have completed this course.</span>
            </span>
          ) : /* ⚠ `noStudyLeft`, NOT `completedView`. The congratulation above
                 is still Complete's alone — only the COUNT goes early. */
          expiryTier === 'expired' || noStudyLeft ? null : (
            <>
              <span aria-hidden style={META_DIVIDER} />
              <span style={META_PAIR}>
                <span style={metaLabel(META_LABEL)}>
                  {accessDays === 0 ? 'Access:' : 'Days to complete:'}
                </span>
                <span style={metaLabel(META_VALUE)}>{daysToCompleteCopy}</span>
              </span>
            </>
          )}
        </div>
      )
    ) : null

  // V3 drops the Attestation & Affidavit stop on every progress stage
  // (2026-10-09, Eric's request). The stop still exists in the shared journey.
  const { regulated } = useCourseDemo()
  /* ⚠ NO AFFIDAVIT CONTROL IS READ HERE. On the baseline the Affidavit
     moment decides both whether the modal opens and whether the journey
     carries a Pre-course Affidavit row. On this Home the STAGE decides the
     first, and the second never happens: Colorado has no pre-course
     affidavit (`affidavitForms.ts` has no `{m:'pre',st:'CO'}` entry), so
     the row is off unconditionally and inventing one would be inventing a
     compliance step. The Moment and State controls still exist on the
     design bar; this Home writes them from the stage rather than reading
     them — see `openAffidavit`. */
  const stops = journeyStopsFor(path).filter((s) => s.id !== 'attestation-and-affidavit')
  /* ⚠ THE PATH'S OWN "in-progress" STOP NO LONGER DECIDES THIS (2026-10-16).
     The demo's Progress does — `currentRowIdx` below is the first row the
     ladder has not checked off. The fixture's status said one thing while
     the control said another, and with the control now ticking rows the two
     would have drawn a current dot and a green check on the same row. */
  // White's journey reads as Figma 265:8144 (2026-10-14, Eric's request: the
  // text only, the rows keep their styling) — seven stops, the first current.
  /* REGULATED SEQUENCING (2026-10-15) — Step 1's stops lock behind the one
     the learner may open next. The rule is `applyJourneySequencing`, so every
     drawing of this journey agrees; Unregulated returns the same array.

     ⚠ IT WRAPS `shownStops`, NOT `stops`, and wrapping the wrong one is how
     this shipped doing nothing. The White journey REBUILDS its rows from
     `whiteJourneyTitles`, spreading `stops[0]` into each — so a `locked`
     derived upstream is overwritten by the spread before anything renders.
     Sequence what is DRAWN, which is the array below. */
  /* ⚠ `xcelFlow` IS UNGATED, unlike the step-level copy around it. The ORDER
     of the coursework is a fact about the course, not a thing one row of the
     Prototypes section believes and another does not — so both surfaces of
     this component draw it, and the Progress ladder's rungs (which NAME
     these rows) stay true on both. `AtlasHomeEricV3` and the White home keep
     the original list; they do not pass it.
     ⚠ IT ABSORBS THE AFFIDAVIT RENAME, which WAS gated to the walk for the
     hour between the two asks. One flag for one word, alongside a list that
     already says "Affidavit", was a seam with nothing on the other side of
     it worth keeping. */
  const shownStops: readonly JourneyStop[] = applyJourneySequencing(
    onWhite && stops.length
      ? withSurveyRow(
          whiteJourneyTitles(stops[0], { stateExamSimulators: true, preCourseAffidavit: false, xcelFlow: true }),
          surveyRequired,
        ).map((title, i) => ({
          ...stops[0],
          id: `white-${i}`,
          title,
          status: i === 0 ? 'in-progress' : 'not-started',
          /* The rebuild inherits `stops[0]`'s `blocked`, which is about a
             different stop entirely. Cleared so the sequencing below reads
             these rows as the plain not-started ones they are. */
          blocked: false,
        }))
      : stops,
    regulated,
  )
  /* ⚠ NO `expired` ARM. The baseline's picker carries an `expired` rung
     that is off the dropdown; this ladder has six stages and no such key,
     so the branch could never be taken. `V3_EXPIRED` went with it — the
     expired TREATMENT is unchanged, and it is driven by `expiryTier`
     throughout, not by a progress key. */
  /* THE FIGURE: the card's own progress when the learner came from a card
     (2026-11-24, carried over from the baseline) — the ring, the journey
     titles and the lesson count all read it — else the STAGE's. The stage
     still supplies everything else: which rows carry a check, whether the
     course is complete and whether the certificate is hers. */
  const shownPercent = cardCourse?.progress != null ? cardCourse.progress : rung.percent
  const progress: { stage: ProgressStage; percent: number } = { stage: rung.stage, percent: shownPercent }
  /* ⚠ THE LESSON COUNT FOLLOWS THE DEMO'S PROGRESS (2026-10-16, Jillienne:
     "as user progresses through the course progress options, the 23 of 36
     completed should update accordingly").

     The lesson row's title carries the path's own figures — "Pre-Licensing
     Lessons (23 of 36 completed)" — and they did not move when Progress did.
     That was wrong at both ends of the ladder: at 100% a green check sat
     against a row saying 23 of 36, and at 0% a learner who had not started
     already had 23 lessons behind them. It was patched at the top end only,
     for the completed view; this does the whole scale.

     A DISPLAY TRANSFORM, not a change to the path: the figures are the
     fixture's and other surfaces read them. Only the COUNT moves — the
     total stays the path's — and only where the title already has that
     shape, so a title without it is left exactly as it is. */
  const titledStops: readonly JourneyStop[] = shownStops.map((stop) => {
    const title = ROW_RENAMES[stop.title] ?? affidavitJourneyTitle(stop.title, shownPercent)
    return title === stop.title ? stop : { ...stop, title }
  })
  /* ⚠ TWO LISTS, BECAUSE COMPASS TREATS EXAM PREP AS ITS OWN STEP. Step 1
     is Complete Coursework — Pre-Licensing Education, Certification Exam,
     Affidavit, Survey & Certificate; Step 2 is Exam Prep — Prep Review and
     the State Exam Simulators. The Affidavit row moves up to sit directly
     after the Certification Exam, because that is when it is signed; the
     shared list has it after the simulators, which is not when it happens.

     ⚠ PARTITIONED BY NAME, NOT BY INDEX. The shared list has been reordered
     twice (2026-10-19 alone), and an index that moved underneath this would
     put rows under the wrong heading with nothing erroring.
     `AtlasAffidavitJourney.test.tsx` pins both lists by name. */
  const examPrepStops = titledStops.filter((s) => isExamPrepRow(s.title))
  /*
   * ⚠ AND THE AFFIDAVIT ROW IS THE STATE'S, NOT THE COURSE'S — 2026-12-03.
   *
   * The row names the POST-EXAM affidavit: it sits between Certification
   * Exam and the certificate because that is where Colorado's falls. Florida,
   * Kentucky, Nevada and Oregon sign nothing there, so on those states the
   * row is a stop their learner can never reach and a padlock that never
   * opens — and the row above it, Certification Exam, would hand straight to
   * a dead end instead of to the certificate.
   *
   * ⚠ DROPPED HERE, AT THE ONE PLACE BOTH ARMS MEET. The White rebuild and
   * the path's own `stops` produce this row by two different routes; filtering
   * the drawn list catches both, and `step1DoneFor` takes its row count from
   * the list that is actually drawn, so every tick stays right at four rows
   * or at three.
   *
   * ⚠ KENTUCKY'S DOCUMENT HAS NOT VANISHED. It is signed before the
   * coursework, at the `pre-course` stage, which is a gate rather than a row
   * — see `affidavitHasStep1Row`. Filing a pre-course document under
   * "Complete Coursework" is the one thing it is not.
   */
  const journeyStops = titledStops.filter(
    (s) => !isExamPrepRow(s.title) && (affidavitHasStep1Row(affidavitState) || s.title !== AFFIDAVIT_ROW),
  )
  /* ⚠ WHICH ROWS CARRY THE GREEN CHECK (2026-10-16, Jillienne: "add to the
     progress dropdown for Prep Review Completed, Exam Simulators completed
     etc to show the circles turning into checkmarks throughout the flow").
     It was `done={completedView}` — all six at once at 100%, nothing before
     it — so the five new rungs would have changed the ring and left Step 1
     looking identical.

     The ladder counts from the LESSON row rather than from the top, because
     the Pre-course Affidavit above it is a row the Affidavit design control
     can remove, and an index that shifted with a design control would check
     off the wrong thing. Finding that row by its `x of y` shape rather than
     by its wording keeps this working on the arm that rebuilds its titles.

     The affidavit row itself is done as soon as there is any progress at
     all: it is the gate the learner came through, so a learner at 14% with
     an unticked arrival affidavit would be a contradiction. */
  /* ⚠ A COUNT PER STEP, which is the other thing the fork had to fix. The
     baseline counts Step 1's rows from the Education row down against a
     single `ATLAS_STEP1_ROWS = 6`; with two of those six rows moved into
     Step 2 that one number would mean "rows done in Step 1" and "rows done
     overall" at once. `step1Done` and `step2Done` are declared per rung and
     each is checked against the row it names by the test.

     The lesson row is still found by its `x of y` SHAPE rather than by its
     wording — it is the first row of Step 1 here, but finding it by shape is
     what keeps this true on an arm that rebuilds its titles. */
  const lessonRowIdx = Math.max(
    0,
    journeyStops.findIndex((s) => isAffidavitLessonRow(s.title)),
  )
  const doneRows = lessonRowIdx + step1DoneFor(rung, journeyStops.length - lessonRowIdx)
  /* ⚠ NOTHING IS "CURRENT" WHEN EVERYTHING IS DONE. A filled current-dot
     among green checks would say the learner is still on that row. */
  const currentRowIdx = doneRows < journeyStops.length ? doneRows : -1
  /* Step 2 is untouched by all six stages — they are the COURSE's, and exam
     prep is for the STATE exam. `step2Done` is 0 on every rung, so this is
     always "nothing ticked, the first row current"; it is derived rather
     than written out so a later stage that DOES reach exam prep only has to
     move the ladder. */
  const examPrepDone = rung.step2Done
  const examPrepCurrentIdx = examPrepDone < examPrepStops.length ? examPrepDone : -1
  /* THE JURISDICTION COMES FROM THE PATH, heading and steps alike.
     Florida is no longer written here: `MembershipOverview` resolves this
     demo's COURSE to Florida (2026-10-15), so `path.state` already is 'FL'
     and every other surface that reads the path — the three information
     sheets, Readiness, the study plan — says Florida too. Hard-coding the
     word here instead is what let the Home and its own sheets disagree. */
  const licensedSteps = getLicensedStepsFor(path.state)
  const pass = licensedSteps[licensedSteps.length - 2]
  const apply = licensedSteps[licensedSteps.length - 1]
  const state = jurisdictionName(path.state)
  const longTitle = useFeatureFlag('atlas-home-long-title').enabled
  /* ⚠ V2 ONLY, AND NO `kind`. V1 (`AffidavitModal`) knows two affidavits —
     pre-course and study-manual notice — and neither is Colorado's: the
     forms this journey renders exist only in V2's catalog. So
     `atlas-affidavit-v2` is not read here, there is no dialog to choose,
     and `?affidavit=1` (the invite flow's pre-course arrival) is not
     honoured on this Home — it would ask for an affidavit Colorado does
     not have. */
  // The Design bar's Link tiles (V3 only, 2026-10-09) — Stacked (default) or Inline.
  const stackedTiles = (useFeatureFlag('atlas-v3-link-tiles').variant ?? 'stacked') !== 'inline'
  // The Design bar's Quick Links side (2026-10-13) — Left (default) or Right.
  const quickLinksRight = useFeatureFlag('atlas-wip-quick-links-side').variant === 'right'
  /* THE RAIL OFF HOME TOO (2026-11-19, Eric: "remove the quick links left nav from the home, my courses, certificates, and
     transcripts pages") — `atlas-pages-quick-links`, the control that already took it off My Courses and Certificates. */
  const homeRail = useFeatureFlag('atlas-pages-quick-links').variant === 'shown'
  // Desktop, i.e. not the tablet or phone frame (2026-11-18) — see the row's left padding below.
  const homeBreakpointVariant = useFeatureFlag('home-breakpoint').variant
  const homeBreakpointDesktop = !phoneFrame && homeBreakpointVariant !== 'tablet'
  // COMPLETED (Design bar's Progress = Completed 100%, 2026-10-09, Eric): no
  // Course progress card, and Step 1 becomes the Congratulations block.
  // Clicking the Course progress card steps the Design bar's Progress itself
  // (2026-10-09, Eric: "trigger the same corresponding screens that the
  // progress dropdown tool does"), so Step 1, Readiness and the Completed view
  // all follow. NB the card is hidden on Completed — the dropdown leaves it.
  const { setVariant } = useFeatureFlags()
  const setStage = (key: string) => setVariant('atlas-affidavit-stage', key)
  /*
   * THE TWO OVERLAYS THE STAGES ADD, and both are page state rather than
   * flag state: a flag says WHICH stage she is in, and these say where
   * inside it she has walked.
   *
   * ⚠ NOTHING ABOUT THE EXAM COVER IS REMEMBERED. Closing the attestation
   * or going back to Home leaves the stage exactly where it was, so the
   * next arrival at the cover asks for the attestation again — Chi's rule,
   * and the reason the cover exists at all.
   */
  const [examCoverOpen, setExamCoverOpen] = useState(false)
  const [affidavitOpen, setAffidavitOpen] = useState<AffidavitMoment | null>(null)
  /* ⚠ THE MOMENT FOLLOWS THE STAGE, it does not drive it (the brief: "let
     the moment follow the stage"). The modal is ALSO handed `moment` as a
     prop below, so what it renders cannot disagree with the stage even for
     the render before the flag lands; writing the flag as well is what keeps
     the bar from reading "Off" over an open modal.

     ⚠ THE STATE IS NO LONGER WRITTEN HERE (2026-12-03). It used to be set to
     `CO` on every open — the journey telling the bar what it had decided.
     Now the bar tells the journey, so writing it back would be the page
     overruling the control a reviewer just used. */
  const openAffidavit = (moment: AffidavitMoment) => {
    setVariant('affidavit-v2-moment', moment)
    setAffidavitOpen(moment)
  }
  const closeAffidavit = () => {
    setVariant('affidavit-v2-moment', 'off')
    setAffidavitOpen(null)
  }
  /* SIGNING THE PRE-EXAM ATTESTATION IS WHAT OPENS THE EXAM — and it is NOT
     the same event as closing the modal, which is why the modal is given a
     separate `onAgree`. She stays on the cover page; it is in its `open`
     mode now. */
  const onAttested = () => {
    closeAffidavit()
    setStage('in-exam')
  }
  /* SUBMITTING THE EXAM. The pass status and the grade are saved here, and
     the post-exam affidavit opens BEFORE the results — which is the whole
     of stage 5. The cover goes: there is no attempt to go back to. */
  const onSubmitExam = () => {
    setExamCoverOpen(false)
    setStage('awaiting-affidavit')
    openAffidavit('post')
  }
  /* …and signing THAT is the only way forward. The certificate is released
     with the stage, not separately — see `certificateAvailable`. */
  const onAffidavitSigned = () => {
    closeAffidavit()
    setStage('complete')
  }
  /* SIGNING THE PRE-COURSE DOCUMENT OPENS THE COURSE — 2026-12-03, the gate
     eight states have and Colorado does not. It moves her to Not started,
     which is the stage this one was standing in front of: the coursework is
     now hers to begin and nothing of it is done.

     ⚠ AND CLOSING IT DOES NOT. The ✕ leaves her at `pre-course` with Review
     & Sign still the primary button — the same wall the post-exam affidavit
     makes, one end of the journey earlier. */
  const onPreCourseSigned = () => {
    closeAffidavit()
    setStage('not-started')
  }
  // The Top Nav's Home button starts the demo cards over (2026-10-12): Progress
  // back to Not Started (Readiness follows), and every card remounts.
  const [refreshKey, setRefreshKey] = useState(0)
  useEffect(() => {
    const onRefresh = () => {
      setVariant('atlas-affidavit-stage', 'not-started')
      /* The overlays are page state, so the Home button has to drop them
         itself — a cover page left standing over a Home that has just been
         reset to Not started is the demo starting over in two places. */
      setExamCoverOpen(false)
      setVariant('affidavit-v2-moment', 'off')
      setAffidavitOpen(null)
      setRefreshKey((k) => k + 1)
    }
    window.addEventListener(ATLAS_HOME_REFRESH, onRefresh)
    return () => window.removeEventListener(ATLAS_HOME_REFRESH, onRefresh)
  }, [setVariant])
  /* Exam Information opens the same sheet Quick Links' own link opens, by
     the same id — `onOpenStep` is exempt from `LINKS_OFF`, so this one
     genuinely works. */
  /* ⚠ THE PACE SENTENCE PAST 0% (2026-10-19). At Not Started the card keeps
     its starting-point copy — there is no standing before you start — so
     this is only built once the learner has one, and `paceFit` has to exist
     for the figures in it to mean anything. */
  const paceStanding = (useFeatureFlag('atlas-pace-standing').variant ?? 'on-track') as PaceStanding
  /* The design bar's Home column — Centred (default) or Left aligned. */
  const columnAlign = useFeatureFlag('atlas-home-align').variant === 'left' ? 'left' : 'center'
  /* The design bar's Exam date prompt — Row (default) or Card. */
  const examPromptCard = useFeatureFlag('atlas-exam-prompt').variant === 'card'
  const examInfo = onOpenStep ? () => onOpenStep(EXAM_DETAILS_STEP_ID) : undefined
  /* …and Step 3's, the same sheet Quick Links' "Applying for a License"
     opens, by the step's own id rather than a second copy of it. */
  const applyInfo = onOpenStep ? () => onOpenStep(apply.id) : undefined
  /* ⚠ "REVIEW COURSE" AT 100% (2026-10-21), and the Expired arm, both mirroring
     `AtlasHomeEricE2E` — see the note there. While access lasts there IS
     something to go back into, and reviewing the material is what a learner
     does between finishing the coursework and sitting the state exam; the
     certificate is one row away in Quick Links, the coursework is not.

     The destination moves with the label, so Complete shares Resume's rather
     than keeping its own. */
  /* ⚠ NO EXPIRED ARM (2026-10-21, reconciling two branches). This one
     relabelled the primary to "Purchase Extension" once access had gone; the
     card's own expiry work settled it differently and better — the button is
     REMOVED in that state and the Purchase Extension CTA beside it takes the
     primary treatment, because a card with nothing to begin should not carry a
     begin-shaped control at all. */
  /*
   * THE PRIMARY BUTTON IS THE STAGE'S — 2026-12-01. The baseline knows three
   * labels (Begin / Resume / Review); six stages need five, and two of them
   * go somewhere this page owns rather than into the course.
   *
   *   Before the course  Review & Sign     the state's pre-course document
   *   Not started        Begin Course      the course
   *   In progress        Resume Course     the course
   *   At the exam door   Resume Course     the course
   *   In the exam        Return to Exam    the exam cover, attempt open
   *   Awaiting affidavit Sign Affidavit    the post-exam form — the only way on
   *   Complete           Review Course     the course
   *
   * ⚠ THE LABELS ARE PROPOSALS, not copy decisions — recorded as unconfirmed
   * in the dev handoff. "Return to Exam", "Sign Affidavit" and "Review &
   * Sign" in particular name actions the product has never had a word for.
   *
   * ⚠ "Review & Sign", NOT "Sign Affidavit", AT THE PRE-COURSE GATE. Half of
   * those documents are not affidavits — Illinois' and Minnesota's are Terms
   * and Conditions, Kentucky's, Nevada's and Oregon's are enrollment
   * agreements, Ohio's is a registration form and Florida's is a
   * study-manual notice — and a button that calls a registration form an
   * affidavit is the kind of wrong word compliance notices.
   */
  const beginLabel = completedView
    ? 'Review Course'
    : rung.affidavit === 'pre'
      ? 'Review & Sign'
      : rung.affidavit === 'post'
        ? 'Sign Affidavit'
        : rung.exam === 'open'
          ? 'Return to Exam'
          : rung.percent === 0
            ? 'Begin Course'
            : 'Resume Course'
  /* ⚠ THE TWO STAGE ACTIONS ARE EXEMPT FROM `LINKS_OFF`, by the same rule
     the three information sheets are: they open OVER Home — the cover
     replaces the card and comes back, the modal sits on top of it — so
     neither leaves the demo, which is the one thing `LINKS_OFF` exists to
     prevent. Every other state keeps the baseline's inert button. */
  const onBeginCta =
    rung.affidavit === 'pre'
      ? () => openAffidavit('pre')
      : rung.affidavit === 'post'
        ? () => openAffidavit('post')
        : rung.exam
          ? () => setExamCoverOpen(true)
          : LINKS_OFF && !beginOpensCompass
            ? NO_LINK
            : onBegin
  /* ⚠ THE STATE'S OWN ORDER, not the full ladder's (2026-12-03). Stepping
     through Kentucky has to skip the two gates Kentucky does not have —
     walking into a stage the page cannot draw is exactly what the per-state
     ladder exists to prevent. `indexOf` returning -1 for a key this state
     has no rung for lands on the first, which is the same fallback
     `atlasAffidavitRungFor` makes. */
  const stateOrder = atlasAffidavitOrderFor(affidavitState)
  /*
   * ⚠ AND THE STORED STAGE FOLLOWS THE STATE DOWN — 2026-12-03.
   *
   * A reviewer on Colorado at Awaiting affidavit who picks Kentucky is
   * holding a key Kentucky has no rung for. The page already copes:
   * `atlasAffidavitRungFor` falls back to the first rung. The BAR does not —
   * `narrowVariants` keeps a picked arm on the list however hidden it is, by
   * design, so a stored pin never leaves a reviewer with an empty dropdown.
   * Together those two correct behaviours produce one wrong screen: a demo
   * bar reading "Awaiting affidavit 99%" over a Home drawn at Not started.
   *
   * So the pick is rewritten rather than only tolerated. Writing the flag is
   * what keeps the bar, the Home and any `?ff=` link a reviewer copies next
   * all saying the same thing.
   */
  useEffect(() => {
    if (!stateOrder.includes(stagePickRaw)) setVariant('atlas-affidavit-stage', stateOrder[0])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [affidavitState, stagePickRaw])
  const advanceProgress = () =>
    setStage(stateOrder[(stateOrder.indexOf(stagePick) + 1) % stateOrder.length])
  /* THE COURSE TABS ARE WHITE'S THREE COURSES (2026-10-13, Eric's request:
     "Update the course tabs to the 3 used elsewhere") — the list the Top
     Nav's My Courses dropdown and White's own Home use. The pick rides the
     URL as `?whiteCourse=`, so the tabs, the dropdown and White agree; a pick
     swaps the title and cover, and everything below stays the first
     course's. Until that day the tabs had their own two: Life & Health and
     an invented "New York Property & Casualty" (Figma 188:1006), picked in
     page state. */
  /* THE COURSE TABS ARE MY COURSES' ACTIVE CARDS (2026-11-12, Eric: "only show the active courses from the My Courses page") —
     every card not completed, expired or failed. White's three before. */
  const tabs = courses ?? ACTIVE_MY_COURSES.map((c) => ({ id: c.id, title: c.title, coverUrl: c.imageUrl }))
  // 32 off the head's top when the tabs show it (2026-11-10, Eric: "remove 32 pixels of padding above the courses tabs").
  const headTop: CSSProperties | null = showInCardTabs && SHOW_COURSE_TABS && tabs.length > 1 ? { paddingTop: 16 } : null // 32 off, then 8 back (same day, Eric) — 16; a literal since the pad went to 32 (2026-12-10)
  // Which course-header layout is up — flipped by clicking the cover.
  const [whiteHead, setWhiteHead] = useState(false)
  // The picked course is the My Courses card's — `?atlasCourse=`, the same param a card click sets.
  const activeTab = tabs.find((t) => t.id === searchParams.get(ATLAS_HOME_COURSE_PARAM)) ?? tabs[0]
  /* A COURSE FROM MY COURSES THAT IS NOT A TAB (2026-11-18, Eric: "when a course has been opened on the home page from the My
     Courses page that is not one of the top course tabs, make all course tabs switch to their default state") — no tab is
     picked then. `activeTab` keeps its first-tab fallback for the title and cover, which the card's course outranks anyway. */
  const homeCourseParam = searchParams.get(ATLAS_HOME_COURSE_PARAM)
  const pickedTabId = homeCourseParam != null && !tabs.some((t) => t.id === homeCourseParam) ? '' : (activeTab?.id ?? path.id)
  // The demo's course: the one Invited Product Detail sells (2026-10-15,
  // Eric's request), in place of the course data's title.
  // `cardCourse` — the card the learner came from — is read near the top, where the access window needs it (2026-11-24).
  // A course tab's title too, not only its cover (2026-11-10, Eric: "clicking one of the course tabs, change the course image and
  // title"); the first tab is the demo's own course, so it keeps the demo's title.
  // The picked tab's title and cover — the first tab's when none is picked (2026-11-12).
  // The design bar's long title is the last word when there is no course at all.
  const shownTitle = cardCourse?.title ?? activeTab?.title ?? e2eTitle ?? (longTitle ? V2_LONG_TITLE : courseTitle)
  const shownCover = cardCourse?.imageUrl ?? activeTab?.coverUrl ?? coverUrl
  /* NO DESCRIPTION UNDER THE TITLE (2026-11-24, Jillienne: "keep description hidden, and remove this flag"). For a day
     (2026-11-23) the course's description sat here through the head row's `meta` slot behind `atlas-course-description`;
     decided hidden and the flag retired — commit a3990f69 is the last with it. */
  const selectCourse = (id: string) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      next.delete(WHITE_COURSE_PARAM)
      next.set(ATLAS_HOME_COURSE_PARAM, id)
      return next
    })
    /* Each tab opens its course in its card's state — progress and access window set as if picked on the demo bar, exactly as
       clicking the card on My Courses does (`atlasHomeStateFor`); the bar still moves them freely afterwards (2026-11-12). */
    const card = ACTIVE_MY_COURSES.find((c) => c.id === id)
    if (card) {
      const { progress, expiry } = atlasHomeStateFor(card)
      setVariant('atlas-v3-progress', progress)
      setVariant(EXPIRY_FLAG_KEY, expiry)
    }
    onSelectCourse?.(id)
  }

  /* THE RING CARD, hoisted so the phone can draw it twice (2026-11-04, Eric's
     request): as it is, and again under it as a list (`listProgress`) —
     see `ringListCopy` below. One element, so the two cannot disagree. */
  /* Whether the corner switch is there at all — the phone, the ring card in
     Figma's version on the white page — and whether a layout other than the
     two columns is up. */
  const phoneSwitch = phoneFrame && onWhite && paceCard === 'ring' && RingCard === AtlasPaceRingCardFigma
  /* ⚠ AT 100% THE TWO COLUMNS TAKE THE LIST'S ROW TOO (2026-11-04, Eric's
     request): with only Course progress left on the card there is nothing to
     sit beside the dial, so its full-width row stands in. The tabs keep
     their own. */
  const phoneAltLayout = phoneSwitch && (phoneLayout !== 'columns' || completedView)
  const ringCard = (
    <RingCard
      /* Ready 100%: the dial alone — no rule, no Study pace (2026-11-03,
         Eric's request); a finished course has no plan left to pace.
         ⚠ AND IN THE EXAM (stage 4, 2026-12-01), for the same reason one
         stage earlier: the attempt is open, every hour of coursework is
         behind her, and a weekly goal, a standing sentence and an estimated
         completion date are all advice about work that is finished. It takes
         the booked-exam row with it — that row lives inside the Study pace
         section — which only shows when a reviewer has entered a STATE exam
         date. */
      progressOnly={completedView || noStudyLeft}
      /* The ladder carries the figure for every state now,
         including 0 — see the note there. The `percent` prop is the
         persona's and only stands in for a state with no figure. */
      percent={progress.percent ?? percent}
      /* ⚠ NO FALLBACK (2026-10-19). It was `: 3` — a week count
         nothing had computed, printed at the one moment the model
         has no plan to offer. `undefined` is what the card reads as
         "no pace fits", and it is the same condition that already
         empties the hours line and the completion date, so all
         three now say the same thing instead of two vanishing while
         the third made a number up. */
      weeks={paceFit ? Math.max(1, Math.round(paceFit.days / 7)) : undefined}
      /* The name and the glyph are the SAME choice as the figures
         above — see `paceStyle`. The demo's card passes neither and
         keeps the frozen "Average" it has always printed. */
      paceStyleName={PACE_STYLE_LABELS[paceStyle]}
      paceIcon={paceIconFor(paceStyle)}
      /* ⚠ THE BOOKED EXAM, from the same store the prompt writes and
         counted off the same `today` — 2026-10-20, the third screen's
         "FLORIDA STATE EXAM / November 16 · 18 days".

         This is the pair the mock could not make agree: the count
         there read 18 beside a "29 Days" in Step 2 for one date,
         because the calendar was on the wall clock and this column on
         the fixture. Both are `daysUntil(examDate, today)` now, so
         they are the same subtraction or neither renders.

         The LABEL names the state, which is why the card takes it
         rather than typing it — `state` is `jurisdictionName(path.state)`,
         so it follows the Course control like every other fact here. */
      exam={
        examDate && examDays != null
          ? {
              label: state ? `${state} state exam`.toUpperCase() : 'STATE EXAM',
              value: formatPaceDateLong(examDate),
              /* The three arms moved into `inDaysNote` on
                 2026-10-20 so this row and Estimated completion
                 count in one voice — see the note there. */
              note: inDaysNote(examDays),
            }
          : undefined
      }
      noPace={noPace}
      /* ⚠ THE SAME `paceFit` THE WEEK COUNT READS, which is the
         whole reason both live on this card: the span and the date
         it lands on come from one model, so they cannot describe
         two different plans. The states card's `expected` prop is
         built from the same place for the same reason — see its
         note there. */
      /* ⚠ NO "AT CURRENT PACE" AT 0% (2026-10-16, Jillienne: "at 0%
         remove this bit"). There is no current pace to be at — the
         learner has not started, so the date is what the
         RECOMMENDED plan would reach, not a projection from
         anything they have done. The note would be claiming a
         measurement that does not exist yet. The DATE stays: it is
         the plan's, and the plan is real. */
      /* ⚠ NO NOTE ON THE RING CARD SINCE 2026-10-19, and it is the
         one-line row that decides it (Jillienne: "move this to the
         right of the eyebrow - no need for 2 lines"). The label
         takes 166 of the column's 272, which leaves room for a
         date and not for a date plus a qualifier — with the note
         the value wrapped to "May 24 · At / current pace", which
         is two lines and an ugly break rather than the one line
         that was asked for. "At current pace" was already
         suppressed at 0% (there is no current pace before you
         start); this drops it at every state, on the ring arm
         only. The STATES card below still passes it. */
      expected={
        paceFit
          ? {
              /* The month written out — this figure stands alone
                 at 19px, where the short form is for dates inside
                 sentences. See `formatPaceDateLong`. */
              value: formatPaceDateLong(paceFit.finishIso),
              /* ⚠ A NOTE HERE AGAIN, AND IT IS A DIFFERENT ONE
                 (2026-10-20, Jillienne: "add the days underneath
                 this section too"). The note dropped on 10-19 was
                 "At current pace" — a qualifier on the date, which
                 had nowhere to go on a one-line row and was wrong
                 at 0% anyway, where there is no current pace to be
                 at. This is a COUNT, it is true at every state,
                 and the row has a second line for it now.
                 ⚠ `paceFit.days` — the model's own span, the same
                 one the week goal is rounded from, so the date and
                 the count cannot describe two different plans. */
              note: inDaysNote(paceFit.days),
            }
          : undefined
      }
      /* THE MODEL'S OWN `minsPerWeek`, not `hoursRemaining / weeks`.
         The model spreads the work over the nights a learner
         actually studies; dividing the total myself would answer a
         different question and disagree with the plan it sits
         under. Rounded to the hour — the sentence says "about". */
      hoursPerWeek={paceFit ? Math.max(1, Math.round(paceFit.minsPerWeek / 60)) : undefined}
      /* So the card knows whether its last rule has anything below
         it to divide — see `readinessBelow`. */
      standingMessage={
        atZeroProgress || !paceFit
          ? undefined
          : paceStandingMessage({
              standing: paceStanding,
              /* The model's own figure for this pace, so the
                 sentence and the week goal above it cannot
                 disagree about the plan. */
              goalHoursPerWeek: Number.isFinite(paceFit.minsPerWeek) ? paceFit.minsPerWeek / 60 : 0,
              weeks: Math.max(1, Math.round(paceFit.days / 7)),
              finishIso: paceFit.finishIso,
            })
      }
      readinessBelow={showReadiness}
      /* Everything under the dial describes a plan, and there is
         none once the window has closed — see the card's note. */
      expired={expiryTier === 'expired'}
      align={columnAlign}
      /* ⚠ "HERE" GOES TO COMPASS'S STUDY PLANNER (2026-10-16,
         Jillienne: "have the 'here' be a link to the study planner
         of the compass application"). It was `onOpenStop(
         'study-plan')` — the Atlas journey's own stop, a different
         page with a similar name. `compassPage` seeds Compass's
         page on arrival, the same param the lesson's exit uses. */
      onCustomize={() =>
        setParams(
          (prev) => {
            const next = new URLSearchParams(prev)
            next.set('section', 'compass')
            next.set('compassPage', 'study-planner')
            next.delete('coursePage')
            return next
          },
          { replace: true },
        )
      }
    />
  )

  /*
   * WHICH AFFIDAVIT IS ON SCREEN — built in one place because it is drawn
   * over TWO surfaces: the exam cover at stage 3, Home at stage 5.
   *
   * ⚠ THE RUNG IS READ AS WELL AS THE PAGE STATE, so moving the Stage
   * control on the design bar drops a modal that no longer belongs to the
   * stage on the same render. Without it, picking "Not started" with the
   * post-exam affidavit up would leave an undismissable modal over a Home at
   * 0% — and the whole point of that modal is that it cannot be dismissed.
   */
  const stagedAffidavit: AffidavitMoment | null =
    affidavitOpen === 'pre' && rung.affidavit === 'pre'
      ? 'pre'
      : affidavitOpen === 'exam' && rung.exam === 'cover'
        ? 'exam'
        : affidavitOpen === 'post' && rung.affidavit === 'post'
          ? 'post'
          : null
  const affidavitDialog = stagedAffidavit ? (
    <AffidavitModalV2
      /* ⚠ PROPS, NOT ONLY THE FLAGS. `openAffidavit` writes the Moment, so
         the bar reads true — but the props are what the modal renders from,
         so the stage and the document cannot disagree even for one render.
         The STATE is passed through from the control rather than pinned, so
         the modal shows whichever state the reviewer picked. */
      moment={stagedAffidavit}
      state={affidavitState}
      /*
       * ⚠ BOTH AFFIDAVITS CLOSE, AND NEITHER LETS HER PAST — 2026-12-02,
       * Jillienne: "there should be an X in all of the forms to be able to
       * close out. it will not progress them forward, they will still be
       * blocked."
       *
       * The post-exam one had no ✕ for a day, on the reading that "the only
       * way forward" meant the modal itself had to be the wall. It does not:
       * THE STAGE IS THE WALL. Close it and she is back on Home at 99% with
       * no certificate, no congratulation and Sign Affidavit as the primary
       * button — blocked exactly as she was, and able to read the page she
       * is blocked on. A modal with no way out is a different failure
       * wearing the compliance rule's clothes.
       *
       * ⚠ AND SIGNING IS STILL NOT CLOSING. `onAgree` is what the form's own
       * button fires; `onClose` is the ✕ and Escape. The baseline modal
       * passes `onClose` for both, which cannot tell "she signed" from "she
       * walked away" — and those two land on different stages. `onAgree` is
       * optional on `AffidavitModalV2` and falls back to `onClose`, so no
       * other call site moves.
       */
      onAgree={
        stagedAffidavit === 'pre' ? onPreCourseSigned : stagedAffidavit === 'exam' ? onAttested : onAffidavitSigned
      }
      onClose={closeAffidavit}
    />
  ) : null

  /*
   * THE EXAM COVER TAKES THE PAGE — stages 3 and 4. It is a PAGE, not a
   * modal: the learner walks into the exam from the journey, and what she
   * finds there is the attestation standing in front of Start Exam. It
   * replaces the Home card rather than floating over it so that it reads as
   * somewhere she went, and Back to course home is how she leaves — with the
   * stage exactly where it was.
   */
  if (rung.exam && examCoverOpen) {
    return (
      <div style={onWhite ? WHITE_PAGE : PAGE}>
        <CompassExamCover
          courseTitle={shownTitle}
          /* ⚠ THE AFFIDAVIT'S JURISDICTION, not the course path's. The cover
             names who is asking for the attestation, and that is whichever
             state the control is on — see `stateNameFor`. The rest of the
             page is still the path's. */
          stateName={affidavitStateName}
          mode={rung.exam === 'open' ? 'open' : 'gate'}
          postAffidavit={hasPostAffidavit}
          onStart={() => openAffidavit('exam')}
          onSubmit={onSubmitExam}
          onBack={() => setExamCoverOpen(false)}
        />
        {affidavitDialog}
      </div>
    )
  }

  /* The course head's panel and its contents, named so the combined card below the Upsell band can draw them too. */
  const courseHeadStyle: CSSProperties =
      onWhite
        ? expiryTier === 'expired'
          ? /* ⚠ THE COURSE PROGRESS CARD'S OWN GROUND (2026-10-20,
               Jillienne: "have it match the same background as the
               course progress"). Neutral 100 for a few minutes before
               it — a cooler, flatter grey that read as a different
               surface sitting above the column rather than the same
               card in another state. `--color-atlas-tan-100` is what
               the left column is drawn on, so the expired card and the
               dial beside it are now one material. */
            { ...WHITE_COURSE_HEAD, ...headTop, ...HEAD_PAD_WHEN_BAND(showExtensionBand, bandAboveHead), background: 'var(--color-atlas-tan-100)' }
          : { ...WHITE_COURSE_HEAD, ...headTop, ...HEAD_PAD_WHEN_BAND(showExtensionBand, bandAboveHead) }
        : { display: 'contents' }
  const courseHeadInner = (
    <>
        {/* The tabs back on White's head (2026-11-10, Eric: "load the tabs in the course card top"; off since 2026-10-14). */}
        {showInCardTabs && SHOW_COURSE_TABS && tabs.length > 1 ? (
          // 8 less under the tabs than the head's 24 gap (2026-11-10, Eric) — on White, where the head is a column.
          <div style={onWhite ? { marginBottom: -8 } : { display: 'contents' }}>
            <AtlasCourseTabs courses={tabs} activeId={pickedTabId} onSelect={selectCourse} onAllCourses={onAllCourses ?? (() => go('courses'))} keepActiveOpen />
          </div>
        ) : null}
        {/* 32, the row below's gap (2026-10-13, Eric's request), so the title
            block starts on the vertical rule under it; it was 40. */}
        {/* TWO HEADER LAYOUTS, FLIPPED BY CLICKING THE IMAGE (2026-10-13,
            Eric's request): this one — the 260 cover beside the title and both
            buttons — and Eric/Atlas White's (`WhiteStyleHead`, below), which
            gives the title the card's width over a 130 cover. A live demo
            toggle, like the Study Pace and Readiness cards' own. */}
        {whiteHead ? (
          <WhiteStyleHead
            cover={shownCover ?? undefined}
            title={shownTitle}
            onCover={() => setWhiteHead(false)}
            onOverview={LINKS_OFF && !overviewOpensCompass ? NO_LINK : onOverview}
            /* ⚠ THE SAME HANDLER AS THE ROW LAYOUT. The two heads are one
               click apart (the cover flips them) and must not disagree about
               what the primary button does at a stage. */
            onBegin={onBeginCta}
            beginLabel={beginLabel}
            meta={showExtensionBand ? undefined : courseMeta}
            /* Layout 2 is one click away on the cover — the two must not
               disagree about whether the course is current. */
            eyebrow={courseEyebrow}
          />
        ) : (
        <AtlasCourseHeadRow
          onWhite={onWhite}
          // 8 off the cover's 12 (2026-11-10, Eric) — the cover alone; the panel round it keeps its own.
          coverRadius={4}
          cover={shownCover ?? undefined}
          title={shownTitle}
          meta={showExtensionBand ? undefined : courseMeta}
          /* ⚠ THE CONGRATULATION IS THE EYEBROW AT 100% (2026-10-21). It used
             to sit in the meta row beside the access date, which left that row
             carrying a countdown and a celebration at once; the eyebrow is the
             card's status line, and a finished course is a status. */
          /* AN EDIT LINK AT THE LINE'S RIGHT ON THE PHONE, when more than one course is active (2026-11-25, Jillienne: "if
             there are multiple courses active, have an edit link. User will click this and it will take them to the my
             courses page to select a different course to become active"). My Courses is where a card makes its course the
             active one, so the link goes there. The Active Courses strip above keeps its chips; this is the phone's
             second door to the same choice. A real link to `?section=courses` with the rest of the query kept, because
             `go` is switched off with the other in-page links (`LINKS_OFF`) and a dead Edit is the one thing it must not be. */
          eyebrow={
            completedView ? (
              'Congrats! You have completed this course.'
            ) : phoneFrame && tabs.length > 1 ? (
              <span style={EYEBROW_WITH_EDIT}>
                {courseEyebrow}
                <Link to={{ search: `?${withSection(searchParams, 'courses')}` }} style={EYEBROW_EDIT}>
                  Edit
                </Link>
              </span>
            ) : (
              courseEyebrow
            )
          }
          beginLabel={beginLabel}
          // No layout swap on a cover click any more (2026-11-03, Eric's request).
          showOverview={LINKS_OFF || Boolean(onOverview)}
          onOverview={LINKS_OFF && !overviewOpensCompass ? NO_LINK : onOverview}
          onBegin={onBeginCta}
          beginDisabled={!completedView && !LINKS_OFF && !onBegin}
          /* ⚠ FROM THE WARNING ON, not the last day — and the component reads
             the tier for the treatment: outlined in the tier's own colour while
             access lasts, primary and alone once it has gone. Still wired to
             nothing, deliberately: what extending DOES is undecided. */
          // Never at Ready 100% — a finished course has nothing left to extend for (2026-11-03, Eric's request).
          /* ⚠ V2 TAKES THIS OFF before access has gone — the band below makes
             the offer instead, and from the start rather than from seven days
             out. `accessGone` keeps the expired head's primary button in both
             arms. */
          onPurchaseExtension={
            expiryTier === 'normal' || completedView
              ? undefined
              : extensionBand
                ? undefined
                : NO_LINK
          }
          /* ⚠ BOTH, AT 100%. Review Course reopens the material; this opens the
             thing they finished it for. */
          /* ⚠ `certificateAvailable`, NOT `completedView` — THE SPLIT THIS
             FORK EXISTS FOR. Stage 5 is 100%, the exam is passed and the
             grade is saved, and the certificate is withheld until the
             post-exam affidavit is signed. On the baseline one boolean drew
             this button, the congratulation and the Review Course label
             together, so withholding the certificate at 100% was not
             something the Home could say. */
          onViewCertificate={certificateAvailable ? () => go('certificates') : undefined}
          /* Drives the expired reshape: Course Overview and Begin both come
             off, which is why Purchase Extension steps up to primary. */
          tier={expiryTier}
        />
        )}
    </>
  )

  return (
    // 40 between Quick Links and the course card on White, 8 more than WIP's
    // 32 (2026-10-14, Eric's request) — White's card has no padding of its own.
    /* The rail grew 46 for its longer labels (QUICK_LINKS_W, 2026-11-18, Eric). This row is centred, so 46 more on its
       left keeps Quick Links on the x it shares with My Courses, Certificates and the account pages, instead of
       the whole row sliding 23 left. Desktop only — the tablet and phone frames lay Home out themselves. */
    <div
      style={{
        ...(onWhite ? WHITE_PAGE : PAGE),
        ...(!quickLinksRight && homeBreakpointDesktop ? { paddingLeft: QUICK_LINKS_W - QUICK_LINKS_W_BEFORE } : null),
      }}
    >
      {/* ── The course card ── */}
      {/* NO COURSE TABS on V3 (2026-10-08, Eric's request: "remove from v3"),
          so the card takes its full 48 on top. The tabs' data stays — the
          title and cover still read the first course — so to bring the strip
          back, set SHOW_COURSE_TABS. */}
      {/* No drop shadow, a white fill and no padding on Eric/Atlas White, which
          shows this Home on its white page (2026-10-14, Eric's request); WIP
          keeps all three. */}
      <section
        aria-label="Current course"
        style={{
          ...(SHOW_COURSE_TABS && tabs.length > 1 ? CARD : { ...CARD, paddingTop: 40 }),
          // …and a white fill, the page's own, and no padding — 800 wide
          // (2026-10-14, Eric's request; 750 earlier that day).
          ...(onWhite
            ? {
                boxShadow: 'none',
                background: 'var(--color-fixed-light)',
                flex: '0 1 800px',
                paddingTop: 0,
                paddingRight: 0,
                paddingBottom: 0,
                paddingLeft: 0,
              }
            : null),
        }}
      >
        {/* THE COURSE HEAD — tabs, cover, title, Expires row and buttons. On
            Eric/Atlas White it sits on a Primary 100 panel (40 all round, the
            tabs hidden), with no
            rule under it (2026-10-14, Eric's request). On WIP the wrapper is
            `display: contents`, so nothing about WIP's layout moves. */}
        {/* ⚠ THE PANEL GOES GREY WHEN ACCESS HAS ENDED (2026-10-20,
            Jillienne: "lets change the background color of that container
            when expired to be a lighter gray style"). Primary 100 is the
            brand's "this is your live course" ground; a closed window should
            not wear it.
            ⚠ A GREY HEADER STRIP CARRIED THE ACCESS LINE HERE FOR ABOUT TEN
            MINUTES THE SAME EVENING, and was reverted on sight ("i hate the
            header. revert that and move the expiration line back where it
            was"). The line is under the title, where it has always been;
            only the ground changed. */}
        {/* THE COURSE BOXES — above the card (2026-11-10, Eric): the tabs' courses and pick as outlined boxes after a "Courses:"
            label centred on them, in the tab strip's eyebrow. All on ONE line: the picked course always its whole title, in
            SemiBold with a Regular angle-down after it; the others cut to an ellipsis as far as the line needs (same day, Eric —
            after an hour with the picked course left out). */}
        {SHOW_COURSE_BOXES && tabs.length > 1 ? (
          <CourseBoxes courses={tabs} pickedId={pickedTabId} onPick={selectCourse} />
        ) : null}
        {/* THE EXPIRED BAND LEADS THE PAGE — see `bandAboveHead`. */}
        {bandAboveHead ? extensionBandWithAlt : null}
        {/* ⚠ NAMED SO THE BAND CAN BE READ AGAINST IT (2026-12-08). The
            expired band moves above this wrapper and stays below it in every
            other state, and "above the head" is the whole of that change —
            the Jill Homes put a CourseBoxes picker above both, so the
            section's first child is not the line that moved. */}
        <div data-testid="atlas-course-head" style={courseHeadStyle}>
          {courseHeadInner}
        </div>
        {onWhite ? null : <span aria-hidden style={RULE} />}

        {/* THE STANDING EXTENSION OFFER — V2 of `atlas-extension-offer`
            (2026-12-07, Jillienne). Under the head, above the two columns, so
            it reads as the course's own business rather than the page's —
            in every state but expired, which leads the page instead. */}
        {/* The Additional resources band stood 8 under this one for an afternoon (2026-12-10); it is the Extension
            offer's Upsell arm now, in this band's place — see `extensionBandWithAlt`. */}
        {bandAboveHead ? null : extensionBandWithAlt}

        {/* THE COMBINED CARD — the course head and the Upsell band as ONE panel, drawn under the two (2026-12-15, Eric:
            "duplicate the course card and additional resources band into one combined version right below the two
            existing ones. Separate the additional resources content by a single pixel, horizontal rule above it right
            below the course image and other information"). A comparison, so the pair above stays as it is; the head is
            the same JSX, not a copy, and the band is drawn without its own ground. */}
        {SHOW_COMBINED_CARD && upsellBandShown && !bandAboveHead && onWhite ? (
          <div data-testid="atlas-course-head-combined" style={{ ...courseHeadStyle, marginTop: 0, marginBottom: 0, paddingBottom: 24 }}>
            {courseHeadInner}
            <span aria-hidden style={COMBINED_RULE} />
            <AtlasAdditionalResourcesBand embedded />
          </div>
        ) : null}

        {/* 32 either side of the rule, White's (2026-10-13, Eric's request);
            it was 40. */}
        {/* 48 between the two columns (2026-10-15, Eric's request; 32 either side of a divider before). */}
        <div style={{ display: 'flex', gap: 48, alignItems: 'stretch' }}>
          {/* Left: V3's COLUMN, 235 wide — Figma 254:7973 (2026-10-08, Eric's
              request; it was the 200-wide Course progress panel alone). Two
              link tiles (certificates, courses), the Course progress panel
              restyled, and a READINESS card with a half-dial. */}
          <div style={{ width: V3_LEFT_W, flex: 'none', alignSelf: 'flex-start', display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* THE COURSE PROGRESS MODULE — Figma 267:8267's five states, in
                place of the Course progress panel (2026-10-08, Eric's
                request). Click it to flip the states. Hidden on the Completed
                view (2026-10-09). */}
            {/* ON WHITE, PROGRESS AND READINESS SHARE ONE OUTLINED PANEL
                (Figma 286:9455; 2026-10-14, Eric's request), a hairline between
                them; each keeps its states and clicks (`bare`). On WIP the
                wrapper is `display: contents` and they stay two cards. */}
            {/* ⚠ NO COLUMN GAP ON THE RING ARM (2026-10-16, Jillienne:
                "spacing between the components and the divider lines should
                be the same"). The ring card ends ON its rule and the
                readiness card brings its own 24 below it, so Eric's 16 here
                was a third helping of air that made THIS rule stand further
                off than the one inside the card. The STATES arm keeps it:
                its two cards have no rule between them to measure from. */}
            <div
              /* The phone's other two layouts (see `phoneLayout`) take the
                 list copy's class, which the two-column rules skip and the
                 list and tab rules in home-breakpoints/mobile.css target. */
              className={phoneAltLayout ? 'cre-atlas-pace-list-copy' : undefined}
              data-tab={phoneAltLayout && phoneLayout === 'tabs' ? phoneTab : undefined}
              data-layout={phoneAltLayout && phoneLayout === 'stack' ? 'stack' : undefined}
              style={{
                ...(onWhite
                  ? paceCard === 'ring'
                    ? { ...WHITE_PROGRESS_PANEL, gap: 0, ...(RingCard === AtlasPaceRingCardFigma ? { paddingLeft: 32, paddingRight: 32, paddingBottom: 40 } : null) }
                    : WHITE_PROGRESS_PANEL
                  : { display: 'contents' }),
                ...(phoneSwitch ? { position: 'relative' as const } : null),
                ...(phoneAltLayout && phoneLayout === 'tabs' ? { marginTop: PACE_TAB_H, borderTopLeftRadius: 0, borderTopRightRadius: 0, border: `1px solid ${PACE_TAB_STROKE}` } : null),
              }}
            >
            {phoneAltLayout && phoneLayout === 'tabs' ? <PacePhoneTabs active={phoneTab} onSelect={setPhoneTab} /> : null}
            {phoneSwitch ? (
              <button
                type="button"
                aria-label={`Progress layout: ${phoneLayout}. Switch layout`}
                onClick={() => setPhoneLayout((l) => (l === 'columns' ? 'list' : l === 'list' ? 'tabs' : l === 'tabs' ? 'stack' : 'columns'))}
                style={PACE_LAYOUT_SWITCH}
              />
            ) : null}
            {/* ⚠ THE RING SURVIVES 100% (2026-10-16, Jillienne: "100% still
                needs to show the course progress section because they might
                not always be 100% complete, but still ready"). Completion and
                readiness are two axes, and hiding the progress card at the top
                of the readiness scale collapses them into one — the card has
                to stay visible for a learner who is ready at less than 100%,
                which is the case that argument is really about.

                The STATES arm keeps Eric's behaviour: it swaps the whole
                column for his Congratulations panel at completion, and that
                panel is his design. */}
            {paceCard === 'ring' ? (
              /* THE RING (2026-10-16, the default). The week goal is DERIVED
                 from the same `paceFit` the Expected-completion date reads,
                 not typed: the card beside it prints a finish date, and a
                 hardcoded week count is how those two start describing
                 different plans. `HybridHomeV1` pins its 3 deliberately and
                 records the derivation it dropped — this one keeps it. */
              phoneAltLayout && phoneLayout !== 'stack' ? cloneElement(ringCard, { listProgress: true, listPace: phoneLayout === 'list' }) : ringCard
            ) : completedView ? null : (
            <AtlasCourseProgressStates
              bare={onWhite}
              // The pace pill's gauge in Light, Primary 400 (2026-10-15, Eric).
              lightGauge
              key={`progress-${stagePick}-${refreshKey}`}
              initialStage={progress.stage}
              onAdvance={advanceProgress}
              percent={progress.percent ?? percent}
              milestonePercent={75}
              /* THE PACE SENTENCE READS THE SAME MODEL as the figure below
                 it. It was the design's typed "3 weeks" under a card saying
                 "18 days to complete" — a plan that did not fit the window
                 printed beside it. `paceFit.days` is what `expected` renders
                 as a finish DATE; `paceDurationPhrase` says the same span in
                 words, in weeks or months as its length warrants. */
              paceDays={paceFit ? paceFit.days : 'none'}
              noPace={noPace}
              expected={{
                // "Nov. 5" where the pace model has no finish date — a DEMO date.
                /* THE SAME RESOLVED PACE the sentence below reads, so the
                   finish DATE and the week count cannot describe two
                   different plans. The demo date survives for the case where
                   nothing fits at all. */
                value: paceFit ? formatPaceDate(paceFit.finishIso) : 'Nov. 5',
                note: 'At current pace',
              }}
              access={
                accessDays != null && accessIso
                  ? { value: `${accessDays} ${accessDays === 1 ? 'Day' : 'Days'}`, note: `Ends ${formatPaceDate(accessIso)}` }
                  : null
              }
            />
            )}
            {/* THE EXAM-DATE CARD, between Study Pace and Readiness (2026-10-13,
                Eric's request; it was in the side column). */}
            {/* No sub-line on its first screen (2026-10-13, Eric's request). */}
            {/* 20 corners, the Readiness card's under it (2026-10-13, Eric's
                request; the card's own are 12). */}
            {/* Not on Eric/Atlas White (2026-10-14, Eric's request: "remove");
                WIP keeps it. */}
            {onWhite ? null : (
              <AtlasExamDateCard key={refreshKey} stateName={state} style={{ ...RAIL_CARD_BORDER, borderRadius: 'var(--atlas-card-radius, 20px)' }} hideIntroCopy />
            )}
            {/* The READINESS card, under the module (Figma 254:8012, 2026-10-08). */}
            {/* On the Completed view it opens on Proficient (2026-10-09, Eric). */}
            {/* Clicking it at Exam Ready takes the page back to Not Started 0%
                (2026-10-09, Eric). */}
            {/* …and it follows the Progress stage (2026-10-09, Eric: "the
                readiness module is not changing when the progress changes"). */}
            {/* Its own key prefix: the two cards are siblings, and a SHARED key
                left orphaned copies of the progress card on screen. */}
            {/* ⚠ AT 0% THE CARD STAYS BUT SAYS NOTHING YET (2026-10-16,
                Jillienne: "replace readiness back in for 0%, just do not show
                anything in the graph. change the text to Not Started. Will
                update as you progress through course material."). The first
                pass HID it — a readiness score before any coursework is a
                number with nothing behind it — but hiding it also hid the
                fact that readiness exists and is coming. An empty dial that
                names itself says both: nothing measured yet, and this is
                where it will appear.

                ⚠ THE RING ARM ONLY. The states card steps THROUGH readiness
                as one of its five screens, so an empty first screen there
                would break its own sequence. */}
            {/* The rule goes with the section: it DIVIDES readiness from the
                pace card, so on its own it is a line under the last thing on
                screen.

                ⚠ THE RING ARM DRAWS ITS OWN (2026-10-16). `readinessBelow`
                gives the ring card a bottom rule under Estimated completion
                when readiness follows, and this one on top of it put TWO
                hairlines 40px apart. The ring card's is the one Jillienne
                named ("remove the bottom divider from the estimated
                completion" — so it is hers when readiness is on), which
                makes this the duplicate. The STATES card has no such prop,
                so it still needs this. */}
            {showReadiness && onWhite && !completedView && paceCard !== 'ring' ? (
              <span aria-hidden style={WHITE_PROGRESS_RULE} />
            ) : null}
            {!showReadiness ? null : (
            <AtlasReadinessCard
              bare={onWhite}
              key={`readiness-${stagePick}-${refreshKey}`}
              initialLevel={rung.readiness}
              notStarted={ringAtZero}
              /* One eyebrow for the column — see `ATLAS_PACE_EYEBROW`. Only
                 the ring arm asks for it; the states card brings its own. */
              matchPaceEyebrow={paceCard === 'ring'}
              align={columnAlign}
            />
            )}
            </div>
            {/* The link tiles at the BOTTOM of the column (2026-10-09, Eric's
                request; they led it). */}
            {!SHOW_LINK_TILES ? null : stackedTiles ? (
              /* STACKED (Figma 269:8778, the default since 2026-10-09). DEMO
                 COUNTS as below. */
              <div style={{ display: 'flex', gap: 8 }}>
                <StackedTile
                  icon={<FileCertificateLight size={30} style={{ width: 34 }} aria-hidden />}
                  count={3}
                  noun="Certificates"
                  second="available"
                  label="View certificates"
                  onView={() => go('certificates')}
                  width={114}
                />
                <StackedTile
                  icon={<BookOpen size={30} aria-hidden />}
                  count={tabs.length}
                  noun="Active"
                  second={tabs.length === 1 ? 'course' : 'courses'}
                  label="View courses"
                  onView={() => go('courses')}
                />
              </div>
            ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              {/* INLINE — the 2026-10-08 tiles, now the alternative.
                  DEMO COUNTS — "3 Certificates" is the design's figure, not a
                  fixture's; "2 Courses" is the course tabs' count. */}
              <LinkTile
                icon={<FileCertificateLight size={26} style={{ width: 29 }} aria-hidden />}
                count={3}
                noun="Certificates"
                onView={() => go('certificates')}
              />
              <LinkTile
                icon={<BookOpen size={26} aria-hidden />}
                count={tabs.length}
                noun={tabs.length === 1 ? 'Course' : 'Courses'}
                onView={() => go('courses')}
                grow
              />
            </div>
            )}
          </div>

          {/* No divider here (2026-10-15, Eric's request) — the row's 48 is the
              whole gap. */}

          {/* Right: the journey — at most 335, White's (2026-10-13, Eric's
              request). */}
          <div style={{ flex: '1 1 0', minWidth: 0, maxWidth: 335, display: 'flex', flexDirection: 'column', gap: 24 }}>
            {/* THE STATE EXAM DATE PROMPT, above the steps — Figma 428:3134
                (2026-10-15, Eric's request). Its own width, wider than the
                steps' 335. Yes and Not Yet are not wired yet. */}
            {/* On the walk this has moved INTO Step 2 — see there. */}
            {/* ⚠ HIS, NOT HERS (2026-10-19). The walk's Step 2 carries
                `ExamDatePrompt`; this position is Eric's Atlas Learning tile
                and carries the pill he promoted — see `ExamDateQuestionPill`
                for why they are two components. */}
            {/* ⚠ THE PILL ABOVE THE STEPS IS GONE ON THIS VERSION (2026-10-20)
                — Jillienne's mock has no prompt here; Step 2 carries the whole
                exam question. Keeping both would ask it twice on one screen,
                which is the duplicate `ExamCardPlacement.test.tsx` exists to
                catch on the version it guards.

                `ExamDateQuestionPill` is KEPT and still wired, unreferenced
                here — it is Eric's position and the shape his Atlas Learning
                tile draws, so it is one line from returning if this version
                wants the pill back. */}
            {/* ⚠ AT 100% THE RING ARM SHOWS THE STOPS, ALL DONE (2026-10-16,
                Jillienne: "we need to show the items in step 1 as compelted").
                The work is what was completed, so the list is the thing worth
                showing — a message in its place tells you it happened without
                showing what did.

                Eric's Congratulations panel is NOT deleted: it is what the
                STATES arm still draws at completion, which is the card it was
                designed beside (Figma 297:247, 2026-10-09). */}
            {completedView && paceCard !== 'ring' ? (
              /* STEP 1 ON THE COMPLETED VIEW — Figma 297:247 (2026-10-09,
                 Eric's request): the eyebrow, "Congratulations!" and a line in
                 place of the journey's stops. */
              <section aria-label="Study journey" style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
                <p style={STEP_EYEBROW}>
                  Step 1
                  {/* Not on White (2026-10-14, Eric's request). */}
                  {onWhite ? null : ' · Study Journey'}
                </p>
                <p className="cre-atlas-step-title" style={STEP_TITLE}>Congratulations!</p>
                <p style={{ ...BODY_TEXT, margin: 0, fontSize: 13, lineHeight: '18px', color: 'var(--color-text-secondary)' }}>
                  You’ve completed your course and passed your course exams.{' '}
                  <span style={{ fontWeight: 600 }}>Time to get ready for your state exam!</span>
                </p>
              </section>
            ) : (
            /* 16px less under the last stop (2026-10-09, Eric: -24, then 8
               back) — its 36px row floor plus the list padding left 45 to the
               rule; now 29. */
            <section aria-label="Study journey" style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: -16 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <p style={STEP_EYEBROW}>
                  Step 1
                  {/* Not on White (2026-10-14, Eric's request). */}
                  {onWhite ? null : ' · Study Journey'}
                </p>
                <p className="cre-atlas-step-title" style={STEP_TITLE}>Complete Coursework</p>
              </div>
              <ol style={{ listStyle: 'none', margin: 0, marginTop: currentRowIdx === 0 ? -5 : 0, padding: '3px 0', display: 'flex', flexDirection: 'column', gap: 2 }}>
                {/* ⚠ A CURRENT FIRST ROW GIVES BACK ITS EXTRA 5 ABOVE (2026-12-15, Eric: "the space below the text exam prep
                matches the space below complete coursework"). The current row sits 5 lower than a plain one, so a step
                whose first row was current stood 21 under its title and one whose first row was not stood 16. */}
                {journeyStops.map((stop, i) => (
                  <JourneyRow
                    key={stop.id}
                    stop={stop}
                    current={i === currentRowIdx}
                    done={i < doneRows}
                    expired={expiryTier === 'expired'}
                    last={i === journeyStops.length - 1}
                    /* ⚠ TWO ROWS ARE LIVE, AND THEY ARE THE STAGES' OWN.
                       The Certification Exam row opens the exam cover
                       whenever there is an exam to walk into; the Affidavit
                       row opens the post-exam affidavit while one is owed.
                       Both are exempt from `LINKS_OFF` for the same reason
                       the information sheets are — they open over Home and
                       come back — and both are the row the stage has just
                       made CURRENT, which is already drawn as link text. A
                       blue, hover-underlined row that does nothing when
                       clicked is the thing this avoids. Every other row
                       stays inert, as it is on the baseline. */
                    onOpen={
                      rung.exam && stop.title === CERT_EXAM_ROW
                        ? () => setExamCoverOpen(true)
                        : rung.affidavit === 'post' && stop.title === AFFIDAVIT_ROW
                          ? () => openAffidavit('post')
                          : onOpenStop && !LINKS_OFF
                            ? () => onOpenStop(stop.id)
                            : undefined
                    }
                    // On Track 14% only (2026-10-09, Eric): the current stop
                    // shows how far through it is and what is next (Figma
                    // 265:8145). DEMO figures and chapter, the design's own.
                    // Not Started and Milestone get the Next line alone (same
                    // day); the chapters are Eric's, per stage.
                    /* ⚠ THE CHAPTER LINE BELONGS TO THE LESSONS, so it is
                       drawn on the two stages where the lessons are still
                       running and on no other: at the exam door and beyond
                       the current row is the Certification Exam, the
                       Affidavit or nothing, and a "Next — Chapter 9" under
                       any of those would be pointing at work that is
                       finished. The figures and chapter names are Eric's
                       demo ones, carried over unchanged. */
                    progressDetail={
                      onWhite || i !== currentRowIdx
                        ? undefined
                        : stagePick === 'in-progress'
                          ? { done: 4, total: 13, nextLabel: 'Chapter 4', nextName: 'Legal Concepts of Insurance' }
                          : stagePick === 'not-started'
                            ? { done: 1, total: 13, nextLabel: 'Chapter 1', nextName: 'Basic Principles of Life and Health Insurance' }
                            : undefined
                    }
                  />
                ))}
              </ol>
            </section>
            )}

            <span aria-hidden style={RULE} />
            {/* ── STEP 2 · EXAM PREP — NEW, 2026-12-01 ──────────────────
                Prep Review and the State Exam Simulators leave Step 1 for a
                step of their own, because Compass treats exam prep as its
                own step: they prepare for the STATE exam, not for the course
                one, and sitting them inside "Complete Coursework" said the
                opposite. Nothing else about them changes — same rows, same
                constants in their brackets, same inert links.

                ⚠ NO STAGE TICKS THESE. All six are the COURSE's, up to its
                certificate; `step2Done` is 0 on every rung, so the first row
                is current and neither carries a check. A stage that ticked
                one would be claiming movement the brief does not describe. */}
            {examPrepStops.length ? (
              <section aria-label="Exam Prep" style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: -16 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  <p style={STEP_EYEBROW}>Step 2</p>
                  <p style={STEP_TITLE}>Exam Prep</p>
                </div>
                <ol style={{ listStyle: 'none', margin: 0, marginTop: examPrepCurrentIdx === 0 ? -5 : 0, padding: '3px 0', display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {examPrepStops.map((stop, i) => {
                    // The optional purchases follow the first row, Prep Review, at every stage, before the course included (2026-12-16, Eric — was the exam door only).
                    const purchases: readonly OptionalPurchase[] = i === 0 && !upsellBandShown ? OPTIONAL_PURCHASE_ROWS : []
                    return (
                      <Fragment key={stop.id}>
                        <JourneyRow
                          stop={stop}
                          current={i === examPrepCurrentIdx}
                          done={i < examPrepDone}
                          expired={expiryTier === 'expired'}
                          last={i === examPrepStops.length - 1 && !purchases.length}
                          onOpen={onOpenStop && !LINKS_OFF ? () => onOpenStop(stop.id) : undefined}
                        />
                        {purchases.map((name, j) => (
                          <OptionalPurchaseRow
                            key={name}
                            look={optionalPurchaseLook}
                            stop={stop}
                            name={name}
                            onOpen={() => setPurchaseOpen(name)}
                            last={examPrepStops.length === 1 && j === purchases.length - 1}
                          />
                        ))}
                      </Fragment>
                    )
                  })}
                </ol>
                <AtlasFlashcardsProductModal
                  open={purchaseOpen !== null}
                  onClose={() => setPurchaseOpen(null)}
                  product={purchaseOpen ? OPTIONAL_PURCHASE_PRODUCT[purchaseOpen] : FLASHCARDS_PRODUCT}
                  testId="atlas-optional-purchase-modal"
                />
              </section>
            ) : null}
            <span aria-hidden style={RULE} />
            {/* Steps 3 and 4 drop their links on White (2026-10-14, Eric's
                request); WIP keeps them. */}
            <Step
              number={3}
              title={pass.title}
              /* ⚠ ON THE WALK THE PROMPT *IS* STEP 2'S DETAIL (2026-10-16,
                 Jillienne: "remove the 150 line and replace with the Do you
                 know your state exam"). It is MOVED, not copied — it used to
                 stand above the steps, and leaving it there as well would put
                 the same question on screen twice. Replacing the sentence is
                 also what makes the step ask something instead of reciting
                 figures the learner cannot act on yet. */
              /* ⚠ ALWAYS THE PROMPT ON THIS VERSION, not only on the walk
                 (2026-10-20). It was `walkSteps ? prompt : pass.detail`, so the
                 card needed `?journey=full` and a bare visit recited the exam
                 figures instead — which is the screen Jillienne's first mock
                 replaces. The figures are not lost: Exam Information, the stop
                 directly below, is the sheet that carries them. */
              detail={<ExamDatePrompt {...examPromptProps} stateName={state} onExamInfo={examInfo} card={examPromptCard} />}
              /* The calendar this can open is block content — see `Step`. */
              detailBlock
              link={pass.detailLabel ?? 'What to expect'}
              onLink={onOpenStep && !onWhite ? () => onOpenStep(pass.id) : undefined}
            />
            <span aria-hidden style={RULE} />
            <Step
              number={4}
              title={state ? `Get Licensed in ${state}` : 'Get Licensed'}
              /* ⚠ THE DETAIL LINE WENT, THEN A STOP CAME BACK IN ITS PLACE.
                 The sentence was dropped on the walk (2026-10-16); on
                 2026-10-19 Step 3 gained what Step 2 has — "add a circle
                 link option, blue style, under this that is: Applying for a
                 License". A step that names nothing a learner can do is a
                 heading, not a step. */
              detail={walkSteps ? <StopLink label="Applying for a License" onOpen={applyInfo} /> : apply.detail}
              link={apply.detailLabel ?? 'How to apply'}
              onLink={onOpenStep && !onWhite ? () => onOpenStep(apply.id) : undefined}
            />
            {onOpenRequirements && !walkSteps ? (
              <button
                type="button"
                data-cta-id="home.state-requirements"
                className="cre-compass-secondary"
                /* THE SHEET OPENS HERE TOO (2026-10-15, Jillienne). It is the
                   same sheet the Quick Links row opens, so silencing the big
                   button while the sidebar link worked would have been the
                   one inconsistency on the page. */
                onClick={onOpenRequirements}
                style={REQUIREMENTS}
              >
                {state ? `${state} State Requirements` : 'State Requirements'}
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {/* ── The side column — on the LEFT of the course card since 2026-10-13
          (Eric's request; it was the right). `order` moves it without moving
          the markup. ── */}
      {/* 230 (2026-10-13, Eric's request) — 260 before; fitted to Quick Links'
          content and unbordered for a while that day, then back to the
          bordered card. */}
      {/* LEFT by default; the Design bar's Quick Links control puts it back on
          the right (2026-10-13). */}
      {/* 234, not 230 (2026-10-14, Eric's request): at 230 "Applying for a
          License" wrapped when hover took it to Medium — it needs 134.6 of the
          row, and 230 left 133. */}
      {homeRail ? (
      <div style={{ width: QUICK_LINKS_W /* 280 since 2026-11-18, was 234 */, flex: 'none', display: 'flex', flexDirection: 'column', gap: 24, order: quickLinksRight ? undefined : -1 }}>
        {/* THE EXAM-DATE CARD — Figma component 224:4118, all four states and
            a working calendar (2026-10-07, Eric's request). FIRST in the rail,
            above Quick Links, since 2026-10-13 (Eric's request). */}
        {/* The exam-date card left this column for the course card's, between
            Study Pace and Readiness (2026-10-13, Eric's request). */}
        {/* QUICK LINKS — removed on V3 2026-10-07, BACK 2026-10-13 (Eric's
            request): first with only My Courses and My Certificates, then the
            same day with the three sheet links too (Exam Information, Applying
            for a License, State Requirements) — everything but the course's
            own Flashcards and Exam Simulator. The sheets open here, in place. */}
        <AtlasJourneyLinksCard
          withoutCoursePages
          linksOff={LINKS_OFF}
          /* …except the two learning-page rows, which are real pages now
             (2026-11-02). `LINKS_OFF` was silencing the only way to click into
             them. See `atlas-home-opens-learning-pages`. */
          learningPagesLive={learningPagesLive}
          onOpenStep={onOpenStep}
          onOpenRequirements={onOpenRequirements}
          // Outlined in Secondary 100 darkened 5% (2026-10-13, Eric's request;
          // 15% was tried and reverted); the exam-date card keeps Primary 200.
          // Its content's height now (2026-11-10, Eric: "fit the quick links box to its content") — on White it was as tall
          // as the course-head panel beside it since 2026-10-14.
          style={{
            ...RAIL_CARD_BORDER,
            border: '1px solid color-mix(in srgb, var(--color-atlas-slate-100) 95%, black)',
            // 8 more under the last link than the card's 24 (2026-11-10, Eric).
            paddingBottom: 32,
            // …and its 20 corners (same day).
            ...(onWhite ? { borderRadius: 'var(--atlas-card-radius, 20px)' } : null),
            // 5.5 left, so its edge is the other pages' (2026-11-12, Eric: "keep it positioned horizontally in the same place").
            marginLeft: -5.5,
          }}
        />

      </div>
      ) : null}
      {/* THE AFFIDAVIT, over Home — stage 5's, and only stage 5's. The
          pre-exam one belongs to the cover page, which is a different
          surface; `stagedAffidavit` above decides between them.

          ⚠ `?affidavit=1` IS NOT HONOURED HERE. The invite flow's arrival
          opens the PRE-COURSE affidavit, and Colorado has none. */}
      {affidavitDialog}
    </div>
  )
}



function JourneyRow({
  stop,
  current,
  done = false,
  expired = false,
  last,
  onOpen,
  progressDetail,
  purchase = false,
}: {
  stop: JourneyStop
  current: boolean
  /**
   * ACCESS HAS ENDED, so none of these stops can be opened (2026-10-20,
   * Jillienne: "the Complete coursework section will also need to be shown
   * as Calendar-exclamation icon instead of the open circles that they could
   * select").
   *
   * ⚠ IT REPLACES THE MARK, IT DOES NOT ADD ONE. The slot holds exactly one
   * glyph and the row is in exactly one state — the same rule the padlock
   * was given when it replaced the ring on 2026-10-15. A calendar-
   * exclamation beside a ring would be two claims about one row.
   *
   * ⚠ DONE STILL OUTRANKS IT, for the reason a padlock does not survive a
   * finished stop either: work the learner completed stays completed when
   * the window closes, and a warning beside it would say otherwise.
   */
  expired?: boolean
  /** Every stop behind a completed course. Draws the solid check in place of
   *  the outline ring — and outranks `locked`, because a course you finished
   *  has nothing still shut. */
  done?: boolean
  last: boolean
  onOpen?: () => void
  progressDetail?: { done?: number; total?: number; nextLabel: string; nextName: string }
  /** An optional purchase, Version 1: the bag-shopping-plus where the ring would be. */
  purchase?: boolean
}) {
  if (current && progressDetail) {
    // "Pre-Licensing Lessons (42)" → the name, and 42 as the total.
    // With no `done`, the title stays whole ("Pre-Licensing Lessons (42)").
    const m = progressDetail.done == null ? null : stop.title.match(/^(.*?)\s*\((\d+)\)$/)
    const name = m ? m[1] : stop.title
    // The count is of CHAPTERS ("4 of 13", 2026-10-09), not the 42 lessons.
    const total = progressDetail.total ?? (m ? m[2] : null)
    return (
      <li style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
        <span aria-hidden style={{ width: 14, flex: 'none', alignSelf: 'stretch', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, paddingTop: 7 }}>
          {/* The live stop is a stop like any other once access has ended. */}
          {expired ? <CalendarExclamation size={13} aria-hidden style={EXPIRED_MARK} /> : <span style={MARK_CURRENT} />}
          {last ? null : <span style={SPINE} />}
        </span>
        <span style={{ flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
          {/* Same flattening as the plain row below — see its note. This
              branch is reached with Progress past 0% AND access expired. */}
          <span
            style={{
              ...BODY_TEXT,
              padding: '5px 0 3px',
              fontSize: 13,
              lineHeight: '18px',
              fontWeight: expired ? 400 : 600,
              color: expired
                ? 'var(--color-text-secondary)'
                : 'var(--color-atlas-home-current-stop, var(--color-compass-page-button))',
            }}
          >
            {name}
            {total ? (
              <span style={{ fontSize: 11, fontWeight: 400, color: 'var(--color-primary-900)' }}>
                {'  ('}
                <strong style={{ fontWeight: 600 }}>{progressDetail.done}</strong> of <strong style={{ fontWeight: 600 }}>{total}</strong> completed)
              </span>
            ) : null}
          </span>
          <span style={{ display: 'flex', alignItems: 'flex-start', gap: 4, paddingBottom: 6, minWidth: 0 }}>
            <span style={NEXT_PILL}>Next</span>
            {/* Wraps (a long chapter title ran out of room at one line). */}
            <span style={{ ...BODY_TEXT, fontSize: 11, lineHeight: '14px', paddingTop: 2, color: 'var(--color-primary-900)', minWidth: 0 }}>
              {progressDetail.nextLabel} - {/* the chapter's NAME in SemiBold, its label not (2026-10-09, Eric) */}
              <span style={{ fontWeight: 600 }}>{progressDetail.nextName}</span>
            </span>
          </span>
        </span>
      </li>
    )
  }
  return (
    <li style={{ display: 'flex', gap: 8, alignItems: 'flex-start', minHeight: current ? 42 : 36 }}>
      <span aria-hidden style={{ width: 14, flex: 'none', alignSelf: 'stretch', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, paddingTop: current ? 7 : 3 }}>
        {/* ⚠ THE LOCK REPLACES THE RING, ON THE LEFT — 2026-10-15, the direct
            ask ("show the small gray lock icon on the left instead of the
            outline circle"). A lock on the RIGHT is what this row used to
            carry and what was removed on 2026-10-06; this is the other side
            and a different claim. The ring says "not reached yet", the
            padlock says "not yours to open", and they occupy one slot
            because a row is in exactly one of those states. */}
        {/* ⚠ DONE OUTRANKS LOCKED. A finished course has nothing still shut,
            and a padlock beside a completed stop reads as a bug. */}
        {purchase ? (
          <BagShoppingPlusRegular size={13} aria-hidden style={PURCHASE_MARK} />
        ) : done ? (
          <CircleCheckSolid size={14} aria-hidden style={DONE_MARK} />
        ) : expired ? (
          /* ⚠ ABOVE `current` AND `locked` BOTH. Expiry is the strongest
             claim a row can carry short of being finished: a dot saying
             "you are here" or a padlock saying "not yet" are both wrong
             once the window has closed on every one of them. */
          <CalendarExclamation size={13} aria-hidden style={EXPIRED_MARK} />
        ) : current ? (
          <span style={MARK_CURRENT} />
        ) : stop.locked ? (
          <LockRegular size={12} aria-hidden style={LOCK_MARK} />
        ) : (
          <span style={MARK} />
        )}
        {/* ⚠ THE LINE GOES GREEN WITH THE CHECK ABOVE IT (2026-10-19,
            Jillienne: "when the selection turns green checkmark, should show
            the line as green too"). The spine is the track between two
            stops, so a grey one hanging off a finished row read as though
            the path stopped being walked there. Green runs from the first
            check down to the current stop and no further — the segment
            BELOW a done row is the one that has been travelled. */}
        {last ? null : <span style={done ? SPINE_DONE : SPINE} />}
      </span>
      {/* ⚠ THE CURRENT ROW'S TITLE IS LINK TEXT (2026-10-19) — blue, and
          darker with an underline on hover. The class carries the COLOUR as
          well as the hover, because an inline `color` would outrank the
          hover rule and leave it doing nothing. Completed and upcoming rows
          stay inline: the check carries a finished row's state, and
          darkening its text too would make a finished list shout louder
          than the live one. */}
      {/* ⚠ NOT A LINK ONCE ACCESS HAS ENDED. The class is blue with a hover
          underline; beside a calendar-exclamation that says the stop cannot
          be opened, it would be the one thing on the row still inviting a
          click. */}
      {/* ⚠ AND IT IS A REAL BUTTON WHEN IT HAS SOMEWHERE TO GO — 2026-12-01.
          On the baseline the live row is styled as link text and carries no
          handler, because no stop has a destination ("the current stop
          carries no button" below is about the CHEVRON, and `LINKS_OFF`
          withholds everything else). The Certification Exam row has one now:
          the exam cover page. A row that is already blue, already underlines
          on hover and does nothing when clicked is the worst of both. With
          no `onOpen` — every other row, every other stage — this is the span
          it has always been. `cre-atlas-journey-label` rides on both, so the
          phone's own type scale reaches the button too. */}
      {/* An optional purchase's title is a link to its product pop-up — never current, so it needs its own way in. */}
      {(current || purchase) && onOpen && !expired ? (
        <button
          type="button"
          className="cre-atlas-journey-label cre-atlas-journey-link"
          onClick={onOpen}
          style={{ ...TITLE_TEXT(current, expired), ...TITLE_BUTTON }}
        >
          {stop.title}
        </button>
      ) : (
        <span
          className={current && !expired ? 'cre-atlas-journey-label cre-atlas-journey-link' : 'cre-atlas-journey-label'}
          style={TITLE_TEXT(current, expired)}
        >
          {stop.title}
        </span>
      )}
      {/* The current stop carries no button — Begin Course moved up beside
          the course title (2026-10-06). */}
      {/* UPCOMING stops show NOTHING on the right (2026-10-06, the designer's
          request: the lock icons removed). They were locked from 2026-10-05 —
          the FA lock (`LockRegular`, still in the icon registry), not a button;
          before that, the open chevron. Still not openable. */}
      {current ? null : stop.status === 'not-started' ? null : onOpen ? (
        <button type="button" className="cre-compass-v2-link" onClick={onOpen} aria-label={`Open ${stop.title}`} style={CHEVRON}>
          <AngleRightRegular size={13} aria-hidden style={{ color: 'var(--color-atlas-home-icon, var(--color-compass-page-button))' }} />
        </button>
      ) : null}
    </li>
  )
}

/** An optional purchase in Step 2, three ways — `atlas-optional-purchases` on the design bar (2026-12-29, Eric). Each opens
 *  the product's pop-up.
 *    v1 — text only: a journey row like its neighbours, a bag for its ring (2026-12-15).
 *    v2 — a pill in place of the mark and label, the spine carrying on under its lock (Figma 875:484).
 *    v3 — the bag and the name out on the page in sage, with "Optional - Learn More" in a badge (Figma 879:4562). */
function OptionalPurchaseRow({
  look,
  stop,
  name,
  last,
  onOpen,
}: {
  look: string
  /** The row it follows, which v1 borrows its shape from. */
  stop: JourneyStop
  name: OptionalPurchase
  last: boolean
  onOpen: () => void
}) {
  if (look === 'v1') {
    return (
      <JourneyRow
        stop={{ ...stop, id: `optional-${name}`, title: `${name} (Optional Purchase)`, status: 'not-started', locked: false }}
        current={false}
        purchase
        onOpen={onOpen}
        last={last}
      />
    )
  }
  if (look === 'v3') {
    return (
      <li className="cre-atlas-optional-row" style={{ display: 'flex', gap: 8, alignItems: 'flex-start', minHeight: last ? 24 : 44 }}>
        <span aria-hidden style={{ width: 14, flex: 'none', alignSelf: 'stretch', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, paddingTop: 5 }}>
          <BagShoppingPlusRegular size={14} aria-hidden style={{ flex: 'none' }} />
          {last ? null : <span style={SPINE} />}
        </span>
        <button type="button" className="cre-atlas-optional-badge-row" onClick={onOpen} style={OPTIONAL_BADGE_ROW}>
          <span className="cre-atlas-journey-label" style={{ fontSize: 13, lineHeight: '18px', fontWeight: 600 }}>{name}</span>{' '}
          <span style={OPTIONAL_BADGE}>
            Optional - <span style={{ fontWeight: 600 }}>Learn More</span>
          </span>
        </button>
      </li>
    )
  }
  return (
    <li style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4, paddingTop: 2 }}>
      <button type="button" className="cre-atlas-optional-pill" onClick={onOpen} style={OPTIONAL_PILL}>
        <LockRegular size={13} aria-hidden style={{ flex: 'none', width: 14, height: 13 }} />
        {/* Up 1 on the lock (2026-12-29, Eric) — the text alone, so the pill keeps its height. */}
        <span className="cre-atlas-journey-label" style={{ position: 'relative', top: -1, fontSize: 13, lineHeight: '18px', fontWeight: 600 }}>
          {name}{' '}
          {/* Reads "- Learn More »" under the pointer or keyboard focus — the words and the swap are in tokens.css
              (2026-12-29, Eric). The double chevron is two of the registry's angle-right, set at angles-right's pitch. */}
          <span style={{ fontWeight: 400 }}>
            <span className="cre-atlas-optional-rest">(Optional)</span>
            <span className="cre-atlas-optional-more">
              <AngleRightRegular size={12} aria-hidden style={{ width: 6, height: 12, verticalAlign: '-1.5px' }} />
              <AngleRightRegular size={12} aria-hidden style={{ width: 6, height: 12, marginLeft: -1.5, verticalAlign: '-1.5px' }} />
            </span>
          </span>
        </span>
      </button>
      {last ? null : (
        <span aria-hidden style={{ width: 14, height: 16, display: 'flex', justifyContent: 'center' }}>
          <span style={{ ...SPINE, flex: 'none' }} />
        </span>
      )}
    </li>
  )
}

/** The journey row's title treatment — ONE definition, read by the span and
 *  by the button the live row becomes when it has a destination. Two copies
 *  is how the live row and the clickable live row would come to differ by a
 *  weight nobody chose.
 *
 *  ⚠ EXPIRY FLATTENS THE ROW'S EMPHASIS (2026-10-20, Jillienne: "make the
 *  title not bold so it matches all the things below"). SemiBold and the
 *  primary ink are how this row says "you are here"; with the window closed
 *  nobody is anywhere. Weight AND colour, because either alone still stands
 *  out. The padding stays — it aligns the text to a taller mark. */
const TITLE_TEXT = (current: boolean, expired: boolean): CSSProperties => ({
  ...BODY_TEXT,
  flex: '1 1 0',
  minWidth: 0,
  fontSize: 13,
  lineHeight: '18px',
  paddingTop: current ? 5 : 0,
  /* ⚠ THE ROW GROWS WITH ITS LABEL (2026-11-05, Eric's request). The space
     under the text is padding rather than whatever the row's minHeight
     leaves over, so a label that wraps to two lines (the current row's "…
     (0 of 36 completed)" at the phone's 16px) keeps the same gap to the next
     row as a one-line label, and the spine, which stretches with the row,
     grows with it. On one line the padding lands exactly on the minHeight,
     so nothing moves. */
  paddingBottom: 18,
  fontWeight: current && !expired ? 600 : 400,
  ...(current && !expired ? null : { color: 'var(--color-text-secondary)' }),
})
/** …and what a button has to give up to look like that text. */
const TITLE_BUTTON: CSSProperties = {
  /* ⚠ SIDES ONLY (2026-12-15, Eric: the Certification Exam title "should be vertically centered with the circle icon on
     it's left and it's not"). `padding: 0` wiped TITLE_TEXT's top and bottom too, so a current row drawn as a button
     sat 5 above its ring while the same row drawn as a span did not. */
  paddingLeft: 0,
  paddingRight: 0,
  border: 'none',
  background: 'none',
  cursor: 'pointer',
  textAlign: 'left',
}

/** The state-exam-date prompt — Figma 428:3134 (2026-10-15, Eric's request).
 *  Yes and Not Yet are not wired. Extracted 2026-10-16 so it can stand above
 *  the steps (as it did) or inside Step 2 (the walk), without two copies. */
/**
 * ⚠ IT ASKS NOTHING NOW — 2026-10-19, Jillienne's copy: "Add your state exam
 * date to help plan your study pace." It was "Do you know your state exam
 * date?" with Yes and Not Yet beside it, and the new line is a REASON rather
 * than a question: it says what the date is for, which is the thing a learner
 * has to believe before entering one.
 *
 * ⚠ AND "NOT YET" IS GONE (the same pass). A question's two answers made
 * sense; a statement's did not, and "Not Yet" was the half that only ever
 * dismissed the prompt. The remaining control is the way IN.
 *
 * The other homes keep the question — `AtlasHomeEricV2`, `AtlasHomeV2` and
 * `HybridHomeV1` each draw their own and are other people's surfaces.
 */
/**
 * ⚠ ERIC'S PROMPT, RESTORED VERBATIM — 2026-10-19 ("do option 1").
 *
 * This is `ExamDatePrompt` as it stood on `ae859be`: Figma 428:3134, the
 * Primary 100 pill with "Do you know your state exam date?", Yes, and Not
 * Yet. It is the ABOVE-THE-STEPS position, which is Eric's Atlas Learning
 * tile and nowhere else.
 *
 * ⚠ WHY IT IS A SIBLING AND NOT A FLAG. Jillienne's rewrites of that
 * component on 2026-10-19 — "When is your exam?", the card, Add Date, the
 * Exam Information stop — were all meant for the WALK's Step 2, and all
 * silently reached this position too, because one component served both. The
 * step-level changes beside them were gated on `walkSteps` and so stayed off
 * his surface; these were not. Splitting the two positions into two
 * components is what makes "only the end-to-end walk" true of the inside of
 * the prompt as well as of where it sits. CLAUDE.md's rule, applied to a
 * component that had quietly become shared chrome.
 *
 * ⚠ IT IS NOT WIRED, and never was: Yes and Not Yet do nothing. Restoring
 * behaviour it did not have would not be restoring it.
 */
/**
 * WIRED — 2026-10-20. What both prompts need to be able to answer the question
 * they ask, and why it is one shape rather than two sets of props: the pill and
 * the card are two DRAWINGS of one question, and the thing the baseline got
 * wrong was having a surface ask it without being able to take the answer. Two
 * divergent prop lists is how one of them quietly goes back to that.
 */
type ExamPromptWiring = {
  /** The stored date, or undefined. Owned by `examDateStore`, never copied. */
  examDate?: string
  picking: boolean
  today: Date
  stateName: string
  onAdd: () => void
  onCancel: () => void
  onSave: (iso: string) => void
  onRemove: () => void
}

/**
 * SCHEDULED — the third screen of the mock (2026-10-20).
 *
 * ⚠ IT IS A JOURNEY STOP, NOT A CARD, which is the whole point of the drawing:
 * once a date exists, the question stops being a question and becomes a thing
 * Step 2 has DONE. So the tinted card goes, the green filled check takes the
 * mark column — `DONE_MARK`, the same glyph every completed row on this page
 * uses — and the row reads "Scheduled" over the date with an Edit beside it.
 *
 * ⚠ FILLED, AND THAT IS DELIBERATE HERE. `MARK_CURRENT`'s note says a filled
 * mark is a finished one ("it is what the green check is") and that open rings
 * are for stops being worked on. Booking the exam finishes this stop, so it
 * takes the check rather than the ring — the one place on Step 2 where that is
 * true.
 *
 * ⚠ THE DAY COUNT IS THE PAGE'S, from `today`. The mock showed "29 Days" here
 * beside "18 days" on the pace card for one date, because the calendar was on
 * the wall clock and the pace card on the fixture. One clock, counted once.
 */
function ExamDateScheduled({
  examDate,
  today,
  onAdd,
}: {
  examDate: string
  today: Date
  onAdd: () => void
}) {
  const days = daysUntil(examDate, today)
  const d = dateFromIso(examDate)
  const full = d
    ? d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
    : examDate
  /* Past dates are not pickable, so a negative can only come from a date
     entered before the clock moved — say it rather than printing "-3 Days". */
  const count =
    days == null ? null : days < 0 ? 'Date has passed' : days === 0 ? 'Today' : `${days} ${days === 1 ? 'Day' : 'Days'}`
  return (
    <span style={EXAM_ROW}>
      <span aria-hidden style={EXAM_MARK_COL}>
        <CircleCheckSolid size={14} aria-hidden style={DONE_MARK} />
        <span style={EXAM_SPINE} />
      </span>
      <span style={EXAM_SCHEDULED_BODY}>
        <span style={EXAM_SCHEDULED_HEAD}>
          <span style={EXAM_SCHEDULED_LABEL}>Scheduled</span>
          {/* ⚠ EDIT ALONE, as the mock has it — Remove moved into the
              calendar's footer on 2026-10-20 ("move 'remove' to the left side
              of this line, make it a red link cta").

              ⚠ IT IS STILL REACHABLE, AND THAT MATTERS more than where it
              sits: the pace model reads this date, so the page must be able to
              give it up or it is acting on an input it cannot undo — the whole
              of the bug `main`'s copy was fixed for. Edit → Remove is one
              click deeper than it was, not gone. If Edit ever stops opening
              the calendar, the way out goes with it. */}
          <span style={EXAM_SCHEDULED_ACTIONS}>
            <button type="button" className="cre-compass-v2-link" style={EXAM_EDIT} onClick={onAdd}>
              Edit
            </button>
          </span>
        </span>
        <span style={EXAM_SCHEDULED_DATE}>
          {full}
          {count ? <span style={EXAM_SCHEDULED_COUNT}>{`  |  ${count}`}</span> : null}
        </span>
      </span>
    </span>
  )
}

/**
 * THE CALENDAR, INSIDE THE CARD — 2026-10-20, Jillienne: "jill atlass version
 * should be this version of the exam date set on default", with the mock
 * showing the month grid opening inside the Primary 100 card under its own
 * heading, Cancel and Set Exam Date beneath it.
 *
 * ⚠ IT IS `AtlasExamDateCard`'s GRID, extracted rather than retyped — see
 * `AtlasExamCalendar`. That card is the Figma component (224:4118) the mock was
 * drawn from, and it is NOT rendered on this version (`onWhite` is true here),
 * so the calendar had to come to the prompt. Extracting it is what kept the
 * product at two month grids instead of three.
 *
 * ⚠ AND IT RUNS ON THE PAGE'S CLOCK, which is the one thing the mock could not
 * show. `AtlasExamCalendar` defaults `today` to the wall clock — the behaviour
 * Eric's card keeps — and this passes the demo clock, so the month it opens on,
 * the day it rings as today, the count beside the scheduled date and the pace
 * it re-plans all read one "today". The mock had an exam in November against a
 * pace model anchored to May, which is why the same date showed "29 Days" in
 * one place and "18 days" in another.
 *
 * The heading and the sub-line stay above the grid: the card is still asking
 * the question while the learner answers it.
 */
function ExamDatePickerPanel({ today, onCancel, onSave, onRemove, examDate }: ExamPromptWiring) {
  return (
    <span style={{ ...EXAM_CARD, flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
      <span style={EXAM_CARD_TEXT}>
        <span style={EXAM_CARD_TITLE}>When is your exam?</span>
        <span style={EXAM_CARD_SUB}>
          Entering your exam date will help us structure your study plan.
        </span>
      </span>
      {/* The grid on its own white ground inside the tinted card, as drawn. */}
      <span style={EXAM_CAL_PANEL}>
        <AtlasExamCalendar
          initialDate={examDate ? dateFromIso(examDate) : null}
          today={today}
          onCancel={onCancel}
          onSave={(date) => onSave(isoFromDate(date))}
          /* ⚠ ONLY WHEN THERE IS A DATE TO REMOVE. Reached by Edit, never by
             Add Date, so the first-time flow is Cancel / Set Exam Date exactly
             as it was — a red Remove under a question nobody has answered is a
             destructive control with nothing to destroy. */
          onRemove={examDate ? onRemove : undefined}
        />
      </span>
    </span>
  )
}

/**
 * ⚠ WIRED 2026-10-20, and its own note above ("IT IS NOT WIRED, and never was:
 * Yes and Not Yet do nothing") is what this replaces. The pill is the prompt on
 * the DEFAULT screen — the card arm needs `?journey=full` — so leaving this one
 * dead would have meant Add Date worked only on a URL you had to know about,
 * and the pace card still could not be fed from the page you actually open.
 *
 * Yes opens the picker. Not Yet still only dismisses, which is all it ever did
 * and all a "no" can honestly do here.
 */
export function ExamDateQuestionPill(wiring: ExamPromptWiring) {
  const [notYet, setNotYet] = useState(false)
  const onNotYet = () => setNotYet(true)
  if (wiring.picking) {
    return (
      <div style={EXAM_DATE_PROMPT}>
        <ExamDatePickerPanel {...wiring} />
      </div>
    )
  }
  if (wiring.examDate) {
    return (
      <div style={EXAM_DATE_PROMPT}>
        <ExamDateScheduled
          examDate={wiring.examDate}
          today={wiring.today}
          onAdd={wiring.onAdd}
        />
      </div>
    )
  }
  /* Dismissed — and NOT remembered past this render tree, deliberately. "Not
     yet" is a statement about today, not a preference, and persisting it would
     be a reviewer's browser quietly hiding a prompt with nothing to explain it
     (the `cgp.examDate` trap, in miniature). */
  if (notYet) return null
  return (
    <div style={EXAM_DATE_PROMPT}>
      <div style={EXAM_DATE_PILL}>
        <p style={EXAM_DATE_QUESTION_PILL}>Do you know your state exam date?</p>
        <button type="button" style={EXAM_DATE_YES} onClick={wiring.onAdd}>
          Yes
        </button>
      </div>
      <button type="button" style={EXAM_DATE_NOT_YET} onClick={onNotYet}>
        Not Yet
        <AngleRightSolid size={11} aria-hidden style={{ width: 6 }} />
      </button>
    </div>
  )
}

/* ⚠ EXPORTED FOR THE DEV HANDOFF (2026-10-21). It is wholly prop-driven —
   `examDate`, `picking` and the four handlers all arrive from the Home, and it
   never touches `examDateStore` itself — so the handoff can draw all four of
   its screens with inert handlers and no risk of a preview writing the real
   `cgp.examDate`. That separation already existed; this just makes use of it
   rather than retyping the markup into a second component, which is how the
   handoff and the page come to disagree. */
export function ExamDatePrompt({
  onExamInfo,
  card = false,
  ...wiring
}: ExamPromptWiring & { onExamInfo?: () => void; card?: boolean }) {
  /* ⚠ THE PICKER REPLACES THE WHOLE PROMPT, both arms, rather than opening
     under it. In the card arm it is the card's own subject; in the row arm the
     row is a STOP on Step 2's journey, and a month grid hanging off a stop
     would read as a third step. Exam Information below is untouched either way
     — it is the other thing Step 2 offers and does not depend on this one. */
  if (wiring.picking) return <ExamDatePickerPanel {...wiring} />
  if (wiring.examDate) {
    return (
      <span style={EXAM_ROWS}>
        <ExamDateScheduled
          examDate={wiring.examDate}
          today={wiring.today}
          onAdd={wiring.onAdd}
        />
        {onExamInfo ? <StopLink label="Exam Information" onOpen={onExamInfo} /> : null}
      </span>
    )
  }
  return (
    /* ⚠ SPANS, NOT DIVS. `Step` renders its detail inside a `<p>`, and the
       pill this replaces was a `<div>` in there — invalid nesting that
       happened to render. Flex spans say the same thing legally. */
    <span style={EXAM_ROWS}>
      {/* ⚠ IT WEARS STEP 1's ROW (2026-10-19, Jillienne: "have that text
          style better match what is happening in step 1, include a Calendar
          icon instead of a circle icon", then "this icon should line up
          vertically with the other icons in step 1"). Step 2's prompt was
          its own thing — 13/14 bold in `text-primary` on a Primary 100 pill
          — beside a list of 13/18 regular rows, so two parts of one journey
          were set two different ways.

          ⚠ THE PILL HAD TO GO FOR THE ICONS TO LINE UP. Its 16 of side
          padding inset everything inside it, which is exactly the offset
          that put the calendar off Step 1's centre line. A ground that
          cannot be aligned with the list above it was the thing in the way,
          not a decoration to keep. */}
      {card ? (
        /* ⚠ THE CARD ARM (2026-10-19, Jillienne: "add a variant of this
           where the information is in a container, light blue to match the
           top widget, When is your exam is Bold, and there is a subtext of
           line explaining that entering your exam date will help us
           structure your study pace accordingly").

           It lifts the question OUT of the list — no ring, no spine, because
           a marker column inside a container would be aligning with a list
           the container has already stepped out of. The Primary 100 ground
           is the course card's own, which is what "match the top widget"
           names. Exam Information stays a stop below it either way. */
        <span style={EXAM_CARD}>
          <span style={EXAM_CARD_TEXT}>
            <span style={EXAM_CARD_TITLE}>When is your exam?</span>
            <span style={EXAM_CARD_SUB}>
              Entering your exam date will help us structure your study plan.
            </span>
          </span>
          <button
            type="button"
            className="cre-compass-secondary cre-atlas-home-secondary"
            style={EXAM_DATE_ADD}
            onClick={wiring.onAdd}
          >
            Add Date
          </button>
        </span>
      ) : (
      <span style={EXAM_ROW}>
        {/* ⚠ A CIRCLE, NOT A CALENDAR, AND A LINE UNDER IT (2026-10-19,
            Jillienne: "change the calendar icon to a circle icon, that is
            also blue outline bc user can do it"). The calendar said what the
            row was ABOUT; the open ring says what the learner can DO with
            it, which is the only thing Step 1's marks ever say. Both stops
            here are open, so both wear the live outline — and the spine
            between them is the journey's own, so Step 2 reads as a list
            rather than two loose lines. */}
        <span aria-hidden style={EXAM_MARK_COL}>
          <span style={MARK_CURRENT} />
          <span style={EXAM_SPINE} />
        </span>
        <span style={EXAM_PROMPT_LINE}>
          <span style={EXAM_DATE_QUESTION}>When is your exam?</span>
          {/* ⚠ "ADD DATE" — 2026-10-19, Jillienne: "change to Add Date. Make
              it a solid primary color", then, once the row had become a stop
              on the journey rather than a pill of its own: "make this a
              secondary style, no background color, reduce left and right
              padding on the button". It was "Yes", the outline half of a
              question's two answers, and with the line beside it now a
              question of its own a "Yes" answered nothing.

              ⚠ IT WENT FILLED AND CAME BACK, and the second call is the one
              that fits where it ended up: a filled button inside a list of
              stops shouted over Step 1's rows next to it. Secondary is the
              Course Overview button's own class pair on this page, so the
              two outline controls on Home match and the colour follows the
              brand skin rather than being typed here. */}
          <button
            type="button"
            className="cre-compass-secondary cre-atlas-home-secondary"
            style={EXAM_DATE_ADD}
            onClick={wiring.onAdd}
          >
            Add Date
          </button>
        </span>
      </span>
      )}
      {/* ⚠ A SECOND STOP UNDER IT (2026-10-19, Jillienne: "a 2nd option
          should be shown below that calendar icon that is a active circle
          link with 'Exam Information'"). Step 2 is two things a learner can
          do before the exam, not one — and the second is the sheet that says
          what the exam IS. It takes the journey's ACTIVE mark and the
          current stop's label colour, so it reads as live rather than as a
          stop still waiting its turn.

          ⚠ IT ACTUALLY OPENS, unlike most of this page. `onOpenStep` is one
          of the three sheet handlers exempt from `LINKS_OFF` (see the note
          there) — the same handler Quick Links' own Exam Information uses,
          with the same id, so the two cannot open different sheets. */}
      <StopLink label="Exam Information" onOpen={onExamInfo} />
    </span>
  )
}

/**
 * ONE STOP THAT IS A LINK — the journey's open mark and a label in the
 * current stop's colour (2026-10-19, Jillienne: "a 2nd option should be
 * shown below that calendar icon that is a active circle link with 'Exam
 * Information'", then the same under Step 3 for "Applying for a License").
 *
 * ⚠ ONE COMPONENT BECAUSE THEY ARE ONE THING. The second ask was the first
 * one again under a different heading, and two copies of a row this small is
 * how the two sheets' entrances start looking different from each other.
 *
 * ⚠ THESE OPEN, unlike most of this page. `onOpenStep` is one of the three
 * sheet handlers exempt from `LINKS_OFF` (see the note there) — and both
 * callers pass the same ids Quick Links' own links use, so a sheet cannot be
 * reached two ways and show two things.
 */
function StopLink({ label, onOpen }: { label: string; onOpen?: () => void }) {
  return (
    <span style={EXAM_ROW}>
      <span aria-hidden style={EXAM_MARK_COL}>
        <span style={MARK_CURRENT} />
      </span>
      {/* NO SHEET FOR NOW (2026-11-18, Eric: "keep their previous styling, just remove the link to the sheet, they will link to
          something at some point") — Exam Information under Step 2, Applying for a License under Step 3. Still the link's
          button, colour and hover; the click does nothing. Set STOP_LINKS_LIVE true to open their sheets again. */}
      <button
        type="button"
        className="cre-atlas-journey-link"
        onClick={STOP_LINKS_LIVE ? onOpen : () => {}}
        disabled={!onOpen}
        style={EXAM_INFO_LINK}
      >
        {label}
      </button>
    </span>
  )
}
/** The journey's stop links (Exam Information, Applying for a License) opening their sheets — off since 2026-11-18 (Eric). */
const STOP_LINKS_LIVE = false

function Step({
  number,
  title,
  detail,
  detailBlock = false,
  link,
  onLink,
}: {
  number: number
  title: string
  /** A node, not just a string, since 2026-10-16: Step 2's detail is the
   *  state-exam-date prompt on the walk, not a sentence. */
  detail?: ReactNode
  /** Render `detail` in a `div` rather than a `p`, for a detail that contains
   *  block content. See the note at the render. */
  detailBlock?: boolean
  link: string
  onLink?: () => void
}) {
  return (
    <section aria-label={title} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        <p style={STEP_EYEBROW}>Step {number}</p>
        <p className="cre-atlas-step-title" style={STEP_TITLE}>{title}</p>
      </div>
      {/* ⚠ A `div` ONLY WHERE BLOCK CONTENT CAN LAND — 2026-10-20, narrowed the
          same day it was widened.

          `AtlasExamCalendar` is a month grid of `p`s and `div`s, and inside a
          `<p>` the browser CLOSES the paragraph at the first block child and
          reparents the rest: it renders, detached from the card, with the
          styles that depend on the nesting silently gone. Same invalid nesting
          `ExamDatePrompt`'s own note records ("SPANS, NOT DIVS … invalid
          nesting that happened to render").

          ⚠ BUT IT WAS EVERY STEP AT FIRST, AND THAT WAS WRONG — caught by
          Jillienne comparing Step 3 against `main`. The two render identically
          (same 13/18, margin 0, same 335×18 box), so nothing was visibly
          broken; what was broken is that a file whose whole claim is "a
          verbatim copy of main's Home apart from the exam work" had a
          difference in it that the exam work did not need. Steps 1 and 3 are
          `<p>` again, exactly as main has them, and only Step 2 — the one
          holding the calendar — opts in. */}
      {detail ? (
        detailBlock ? (
          <div style={{ ...BODY_TEXT, margin: 0, fontSize: 13, lineHeight: '18px', color: 'var(--color-text-secondary)' }}>{detail}</div>
        ) : (
          <p style={{ ...BODY_TEXT, margin: 0, fontSize: 13, lineHeight: '18px', color: 'var(--color-text-secondary)' }}>{detail}</p>
        )
      ) : null}
      {onLink ? (
        <button type="button" className="cre-compass-v2-link" onClick={onLink} style={LINK}>
          {link} →
        </button>
      ) : null}
    </section>
  )
}


/* The exam-date prompt: a Primary 100 pill (24 in, 16 corners, 33 tall)
   with Yes in Primary 500, then Not Yet › 8 to its right. */
/* The journey's own 2px row gap, and how far down each row its mark sits —
   both read by `EXAM_SPINE`, which has to span them. */
const EXAM_ROWS_GAP = 2
const EXAM_MARK_PAD = 11
/* The two stops, stacked. */
const EXAM_ROWS: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: EXAM_ROWS_GAP,
  // 20 to Step 1, 4 under the column's 24 (2026-10-15, Eric's requests: 16,
  // then 4 more).
  marginBottom: -4,
}
/* One stop: the mark, then what it says. The journey's own 8 between them.
   `stretch`, so the first row's marker column can run a spine down to the
   second — the same shape `JourneyRow` uses. */
const EXAM_ROW: CSSProperties = {
  display: 'flex',
  alignItems: 'stretch',
  gap: 8,
  minHeight: 36,
}
/* ⚠ THE JOURNEY'S MARKER COLUMN, at its 14 — this is what puts the calendar
   and the circle on the same vertical line as Step 1's circles above them.
   Nothing may sit to the left of it, which is why the Primary 100 pill that
   used to wrap this went. No spine: these rows lead nowhere. */
const EXAM_MARK_COL: CSSProperties = {
  width: 14,
  flex: 'none',
  alignSelf: 'stretch',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 3,
  /* Centres the 14 mark in the 36 row, so it sits on the Add Date button's
     line rather than above it. `JourneyRow` uses 3 because its rows are a
     single line of text; this one carries a 33-tall button. */
  paddingTop: EXAM_MARK_PAD,
}
/* ── Eric's exam-date pill (the above-the-steps position) ───────────────── */
const EXAM_DATE_PROMPT: CSSProperties = {
  // Fits its content (2026-10-15, Eric's request; the design's fixed 460).
  width: 'max-content',
  // 20 to Step 1, 4 under the column's 24 (2026-10-15, Eric's requests: 16,
  // then 4 more).
  marginBottom: -4,
  // The ground takes in Yes and Not Yet too, 16 in at each end (2026-10-15,
  // Eric's request); the course card's Primary 100 (the design's Secondary
  // 200, on the question and Yes only).
  // 4 above and below Yes (2026-10-15, Eric's request) — 41 tall.
  boxSizing: 'border-box',
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '4px 16px',
  borderRadius: 16,
  background: 'var(--color-primary-100)',
}

/* The question and Yes, 10 apart. */
const EXAM_DATE_PILL: CSSProperties = {
  flex: 'none',
  display: 'flex',
  alignItems: 'center',
  gap: 10,
}

/* ⚠ `_PILL` ONLY TO KEEP ITS NAME OFF THE WALK'S. The walk's line is
   `EXAM_DATE_QUESTION`, 13/18 regular in secondary ink; this is the 13/14
   bold it was before that, and the two must not be confused for each other
   again. */
const EXAM_DATE_QUESTION_PILL: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontWeight: 700,
  fontSize: 13,
  lineHeight: '14px',
  letterSpacing: -0.2,
  color: 'var(--color-text-primary)',
  whiteSpace: 'nowrap',
}

const EXAM_DATE_YES: CSSProperties = {
  height: 33,
  boxSizing: 'border-box',
  padding: '0 24px',
  // White, its text in Primary 500 and its 1px border two levels lighter,
  // Primary 300 (2026-10-15, Eric's requests; the design's filled 500).
  border: '1px solid var(--color-primary-300)',
  // The standard button's corners, `COMPASS_BUTTON`'s (2026-10-15, Eric's
  // request; it was 16).
  borderRadius: COMPASS_BUTTON.borderRadius,
  background: 'var(--color-fixed-light)',
  fontFamily: 'var(--font-body)',
  fontWeight: 700,
  fontSize: 13.5,
  lineHeight: '20.25px',
  color: 'var(--color-primary-500)',
  cursor: 'pointer',
}

const EXAM_DATE_NOT_YET: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 4,
  padding: 0,
  border: 'none',
  background: 'none',
  fontFamily: 'var(--font-body)',
  fontWeight: 700,
  fontSize: 11,
  lineHeight: '11px',
  color: 'var(--color-primary-500)',
  whiteSpace: 'nowrap',
  cursor: 'pointer',
}

/* ⚠ THE CARD ARM'S CONTAINER. Primary 100 is the course card's ground at the
   top of this page — "light blue to match the top widget" — and the same one
   the pill here used to wear before Step 2 joined the list. It sits a little
   proud of the stop below it, which is the point of the variant: the
   question is being lifted out of the journey rather than placed in it. */
const EXAM_CARD: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 16,
  boxSizing: 'border-box',
  padding: '12px 16px',
  borderRadius: 'var(--atlas-card-radius, 12px)',
  background: 'var(--color-primary-100)',
  marginBottom: 6,
}
const EXAM_CARD_TEXT: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 2,
  minWidth: 0,
  flex: '1 1 0',
}
/* BOLD, as asked — it is a heading inside its own container here, where in
   the row arm it is one line of a list and takes the list's weight. */
const EXAM_CARD_TITLE: CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontWeight: 700,
  fontSize: 13,
  lineHeight: '18px',
  color: 'var(--color-text-primary)',
}
/* …and the line that says what the date buys. 11/15, the card's secondary
   ink — the same treatment the pace card's own explanation wears, so the two
   sentences on this page that explain a control read alike. */
const EXAM_CARD_SUB: CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontWeight: 400,
  fontSize: 11,
  lineHeight: '15px',
  color: 'var(--color-text-secondary)',
}
/* The prompt and its button, on one line while there is room for one.
   16 between them, not 10 (2026-10-19) — the gap was set when the button was
   filled and read as its own object; an outline one needs the air to stop
   looking like the end of the sentence. */
const EXAM_PROMPT_LINE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 16,
  minWidth: 0,
  flex: '1 1 0',
}
/* ⚠ STEP 1's ROW TYPE (2026-10-19) — 13/18 regular in `text-secondary`, the
   same as a journey stop's title. It was 13/14 bold in `text-primary`, which
   made the one line a learner has to ACT on look like a heading for the list
   above it. It wraps, too: `nowrap` was safe while this was a short question
   sized to its own pill, but a sentence pushes a `max-content` row past the
   column instead of using the second line it has room for. */
const EXAM_DATE_QUESTION: CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontWeight: 400,
  fontSize: 13,
  lineHeight: '18px',
  color: 'var(--color-text-secondary)',
  minWidth: 0,
}
/* The second stop's label — the CURRENT stop's treatment from Step 1 (600 in
   the current-stop colour), because its mark is the current stop's too.
   ⚠ NO `color` HERE. It is `.cre-atlas-journey-link`'s, so the hover rule can
   win — see that file. */
const EXAM_INFO_LINK: CSSProperties = {
  padding: 0,
  border: 'none',
  background: 'none',
  textAlign: 'left',
  fontFamily: 'var(--font-body)',
  fontWeight: 600,
  fontSize: 13,
  lineHeight: '18px',
  cursor: 'pointer',
}
const EXAM_DATE_ADD: CSSProperties = {
  /* ⚠ THE BUTTON DOES NOT SHRINK; THE SENTENCE WRAPS. Without the pill's
     `max-content` around them the row is the column's full width, and a
     flexible button broke "Add Date" over two lines rather than letting the
     line beside it use the second one it already had. */
  flex: 'none',
  whiteSpace: 'nowrap',
  height: 33,
  boxSizing: 'border-box',
  /* 12 a side, not 24 (2026-10-19). The wide padding was a filled button's,
     hugging its label on a pill of its own; in a row beside a sentence it
     was pushing the line it sits with onto a second one for no reason. */
  padding: '0 12px',
  /* The border is the secondary class's — declared here only so the box is
     the same size whichever skin paints it. */
  border: '1px solid transparent',
  // The standard button's corners, `COMPASS_BUTTON`'s (2026-10-15, Eric's
  // request; it was 16).
  borderRadius: COMPASS_BUTTON.borderRadius,
  fontFamily: 'var(--font-body)',
  fontWeight: 700,
  fontSize: 13.5,
  lineHeight: '20.25px',
  cursor: 'pointer',
}


/* ── Styles ─────────────────────────────────────────────────────────────── */

const BODY_TEXT: CSSProperties = { fontFamily: 'var(--font-body)' }

const PAGE: CSSProperties = {
  display: 'flex',
  // 32 between the course card and the right column (2026-10-07, Eric's
  // request; it was 40). V2 only.
  gap: 32,
  alignItems: 'flex-start',
  justifyContent: 'center',
}
/* Eric/Atlas White: 40 between the columns, and every eyebrow on the page in
   Neutral 800, #404040 (2026-10-14, Eric's request) — the page's eyebrow token
   and the progress figures' labels, re-pointed here so WIP is untouched. */
const WHITE_PAGE: CSSProperties = {
  ...PAGE,
  // 32 between Quick Links and the course card (2026-10-14: 40, then 8 less).
  gap: 32,
  ['--color-compass-page-eyebrow' as string]: 'var(--color-neutral-800)',
  ['--atlas-progress-label' as string]: 'var(--color-neutral-800)',
}
/* The Home course card's surface — 48 in, 14 radius (Figma). */
const CARD: CSSProperties = {
  // 830 — a 750 CONTENT area inside the 40s (2026-10-13, Eric's request:
  // 846 inside 48s earlier that day; 750 overall from 2026-10-07, and the
  // design's 711 before that).
  flex: '0 1 830px',
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: 24,
  // 24 on top, not 48 — the course tabs sit above the title (Figma 188:1006).
  // 40 a side and below, 48 until 2026-10-13 (Eric's request).
  // 16 above the course tabs (2026-10-13, Eric's request; it was 24). Written
  // as longhands: the no-tabs case overrides `paddingTop`, and React, moving
  // between a `padding` shorthand and that longhand, cleared the top to 0.
  paddingTop: 16,
  paddingRight: 40,
  paddingBottom: 40,
  paddingLeft: 40,
  boxSizing: 'border-box',
  borderRadius: 'var(--atlas-card-radius, 20px)', // the inner cards' 20 (2026-10-13, Eric's request); it was 14
  background: 'var(--color-compass-course-card)',
  // No outer stroke (2026-10-02, the designer's request); the Compass MEDIUM
  // shadow lifts it instead (the small one was tried the same day).
  boxShadow: 'var(--shadow-compass-md)',
}
/* The cover FILLS THE ROW'S HEIGHT — the eyebrow, title and buttons beside it
   (2026-10-06, Eric's request). A frame stretched by the row, the image
   absolutely inside it, so the photo's own proportions cannot set the row's
   height; `cover` crops. Switching course tabs no longer depends on the
   photos' proportions either (they set it from 2026-10-05 to 2026-10-06, at
   the L&H photo's 1312 × 980). */
/**
 * ERIC/ATLAS WHITE'S COURSE HEADER, INSIDE WIP'S CARD (2026-10-13) — Figma
 * 312:1650's arrangement as White draws it (`AtlasHomeEricWhite`), without
 * White's Primary 100 panel, since it sits in this card: a 130 cover beside
 * the eyebrow and title (bottom-aligned), then Course Overview under the cover
 * at its width and Begin Course at the right. The title has the card's width
 * less the cover, so a long one wraps less. Clicking the cover flips back.
 */
function WhiteStyleHead({
  cover,
  title,
  onCover,
  onOverview,
  onBegin,
  beginLabel,
  meta,
  eyebrow = 'Current course',
}: {
  cover?: string
  title: string
  onCover: () => void
  onOverview?: () => void
  onBegin?: () => void
  beginLabel: string
  /** The Expires · Days to complete row, under the title. */
  meta?: ReactNode
  /** "Expired" once access has ended — see `courseEyebrow` at the call site.
   *  Defaults to the label this layout has always carried. */
  eyebrow?: string
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', gap: 24, alignItems: 'stretch' }}>
        {cover ? (
          <button
            type="button"
            aria-label="Course header — layout 2 of 2. Press to show the next layout."
            onClick={onCover}
            style={{ ...WHITE_HEAD_COVER, ...COVER_TOGGLE }}
          >
            <img src={cover} alt="" style={COVER} />
          </button>
        ) : null}
        <div style={{ flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'flex-end' }}>
          <p style={EYEBROW}>{eyebrow}</p>
          <h2 className="cre-compass-course-title cre-atlas-home-course-title cre-atlas-home-v2-course-title" style={TITLE}>
            {title}
          </h2>
          {meta}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
        {onOverview ? (
          <button
            type="button"
            className="cre-compass-secondary cre-atlas-home-secondary"
            onClick={onOverview}
            style={{ ...HEADER_BUTTON, fontWeight: 500, width: 130, flex: 'none' }}
          >
            Course Overview
          </button>
        ) : null}
        <div style={{ flex: '1 1 0', display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="cre-compass-primary cre-compass-btn-primary"
            onClick={onBegin}
            disabled={!onBegin}
            style={HEADER_BUTTON}
          >
            {beginLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
/* White's cover (130 wide, at least 105 tall, 8 radius). */
const WHITE_HEAD_COVER: CSSProperties = {
  position: 'relative',
  width: 130,
  minHeight: 105,
  flex: 'none',
  alignSelf: 'stretch',
  borderRadius: 8,
  overflow: 'hidden',
}
/* The cover as the layout toggle: a bare button, the frame's own shape. */
const COVER_TOGGLE: CSSProperties = { display: 'block', padding: 0, border: 'none', background: 'none', cursor: 'pointer' }

/* The right rail's cards outlined in Primary 200 (2026-10-13, Eric's request)
   — WIP's own; both cards default to the nav rule elsewhere. …and padded 24
   all round, the exam-date card's own, so Quick Links matches it (same day;
   it was 24 / 32 / 32). */
const RAIL_CARD_BORDER: CSSProperties = { border: '1px solid var(--color-primary-200)', padding: 24 }

/* Figma 368:519: a rule above and below (Primary 100), 6 in, the two pairs 8
   either side of a 1px Primary 100 divider the row's height (2026-10-13; 24
   apart with no divider before), 4 inside each; Open Sans 11/14 — the label
   Medium in Neutral 700, the value SemiBold in the text colour. */
const META_ROW: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '6px 0',
  borderTop: '1px solid var(--color-primary-100)',
  borderBottom: '1px solid var(--color-primary-100)',
  fontFamily: 'var(--font-body)',
  fontSize: 11,
  lineHeight: '14px',
  whiteSpace: 'nowrap',
}
const META_PAIR: CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 4 }
// Primary 200, a step darker than the rules above and below (2026-10-13, Eric's request).
const META_DIVIDER: CSSProperties = { width: 1, alignSelf: 'stretch', flex: 'none', background: 'var(--color-primary-200)' }
const META_LABEL: CSSProperties = { fontWeight: 500, color: 'var(--color-neutral-700)' }
const META_VALUE: CSSProperties = { fontWeight: 600, color: 'var(--color-text-primary)' }

/* Eric/Atlas White's Progress + Readiness panel (Figma 286:9455, 2026-10-14):
   a Primary 200 outline, 20 corners, 24 / 32 in, 16 between. The hairline
   between them is the design's #E7E0D6 — tan 300 is the nearest token. */
const WHITE_PROGRESS_PANEL: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
  // 8 top and bottom (2026-10-14, Eric's request: 24, then 16 less) — the
  // cards inside keep their own 24.
  // 24 a side (2026-10-19). It was 32, briefly 40, and came back below both
  // when the column itself grew — see `V3_LEFT_W`. Tight sides on a wide
  // column is where the content ends up widest.
  padding: '8px 24px',
  boxSizing: 'border-box',
  borderRadius: 'var(--atlas-card-radius, 20px)',
  // No stroke, a Secondary 100 fill (2026-10-15, Eric's request; it had
  // Quick Links' border).
  background: 'var(--color-atlas-tan-100)',
}
const WHITE_PROGRESS_RULE: CSSProperties = { display: 'block', height: 1, background: 'var(--color-atlas-tan-300)' }

/* Eric/Atlas White's course head (2026-10-14): a Primary 100 panel, 24 in
   (32 at first, the same day),
   the card's 20 corners; 24 between the tabs and the header, the card's own
   gap. */
/* White's course-head padding. The cover is the left rail's width less this,
   so its right edge stays on the rail's below. */
// 32 on every side since 2026-12-10 (Eric: "change all of the outer padding in the course title card to 32 pixels");
// it was 40, with the band's 28 top and bottom, and 28 left, on top of it.
const WHITE_HEAD_PAD = 32
/* ⚠ TIGHTER TOP AND BOTTOM UNDER V2 — 2026-12-08, Jillienne, on the card
   with the row gone: "top and bottom padding can be reduced". The 40 was set
   around a head that carried the access row; without it the card is a title
   and two buttons in a space built for three things. 28, which keeps the
   sides at 40 and leaves the card's own 24 gap alone.

   ⚠ V1 KEEPS ITS 40. The row is still in the head there, and the padding is
   not what is being asked about — it follows the row out, and comes back
   with it. */
/* ⚠ AND THE BAND PULLS IN 8 (2026-12-08, Jillienne, on the head and the band together: "reduce padding between
   these"). The head carries `marginBottom: 8` for the PROGRESS ROW it used to sit above — with the section's own 24
   that is 32 between two panels that are about the same thing, far enough apart to read as unrelated furniture. 16
   reads as one block in two parts, which is what the band is.

   ⚠ WRITTEN AS A NEGATIVE MARGIN, deliberately, rather than by tightening the section's `gap`: that gap also sets
   the space to the progress section below the band, which nobody has asked to move. The 8 stays where it is and this
   takes it back only where the band is the next thing.

   ⚠ AND IT FOLLOWS THE BAND TO THE TOP. Expired, the band leads the page and the head's margin faces the progress
   row again — untouched — so the 8 comes off the head's TOP instead, and the pair sits 16 apart either way round. */
const HEAD_PAD_WHEN_BAND = (band: boolean, bandAbove: boolean): CSSProperties | null =>
  /* No padding of its own since 2026-12-10: the head is 32 on every side with or without the band (Eric: "change all
     of the outer padding in the course title card to 32 pixels"). It was 28 top and bottom here, then 28 left too. */
  /* 8 between head and band, was 16 (2026-12-10, Eric: "decrease the padding above the band to eight pixels"): the
     -8 above became -16, and the expired order follows so the pair sits 8 apart either way round. */
  band ? { ...(bandAbove ? { marginTop: -16 } : { marginBottom: -16 }) } : null

const WHITE_COURSE_HEAD: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  // 24 under the tabs (2026-10-14: 24, then 16, then 24 again).
  gap: 24,
  // The tab bar's rule — and the active tab, which shares it — in Primary 200,
  // so they show on the panel's Primary 100 (same day).
  ['--color-atlas-outlined-card' as string]: 'var(--color-primary-200)',
  // The active course tab at half the rule's Primary 200 (2026-11-10, Eric: "reduce the active tab fill color by 50%").
  ['--atlas-course-tab-active' as string]: 'color-mix(in srgb, var(--color-primary-200) 50%, transparent)',
  // 40 all round (2026-10-14, Eric's requests: 32, then 24, then 32 with the
  // top trimmed to 24, then 16, back to 32 once the tabs were hidden, 48, 40).
  // Longhands, so the top can be trimmed when the tabs show (2026-11-10) — React drops a longhand mixed with `padding`.
  paddingTop: WHITE_HEAD_PAD,
  paddingRight: WHITE_HEAD_PAD,
  paddingBottom: WHITE_HEAD_PAD,
  paddingLeft: WHITE_HEAD_PAD,
  // 8 more below it, before the Progress row (2026-10-14, Eric's requests:
  // 8, then 8 more; 8 less on 2026-10-15).
  marginBottom: 8,
  borderRadius: 'var(--atlas-card-radius, 20px)',
  background: 'var(--color-primary-100)',
}

const COVER: CSSProperties = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  objectFit: 'cover',
  display: 'block',
}
const EYEBROW: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 11,
  lineHeight: '16.5px',
  letterSpacing: '0.16em',
  textTransform: 'uppercase',
  color: 'var(--color-compass-page-eyebrow)',
}
/* Serif H4, as the V1 course card's title (38 / 40). */
const TITLE: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-heading-serif)',
  fontWeight: 400,
  fontSize: 'var(--type-atlas-h4-base-size, 38px)',
  lineHeight: 'var(--type-atlas-h4-base-line, 40px)',
  letterSpacing: '-0.01em',
  color: 'var(--color-compass-page-heading)',
}
// Page and step dividers in primary-100 (2026-10-09, Eric; briefly 200) — were the warm nav rule.
const RULE: CSSProperties = { display: 'block', height: 1, background: 'var(--color-primary-100)' }
/* The design's text links: Open Sans Bold 13, the brand's button colour. */
const LINK: CSSProperties = {
  alignSelf: 'flex-start',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  whiteSpace: 'nowrap',
  textAlign: 'left',
  padding: 0,
  border: 'none',
  background: 'none',
  cursor: 'pointer',
  fontFamily: 'var(--font-body)',
  // The left cards' links ("Edit My Study Pace", "Help me get ready →"): Bold
  // 11 / 13 (2026-10-09, Eric's request; SemiBold 13 / 19.5 since 2026-10-06).
  fontWeight: 700,
  fontSize: 11,
  lineHeight: '13px',
  color: 'var(--color-compass-page-button)',
}
/*
 * THE STEP EYEBROWS ARE THE PAGE'S EYEBROW (2026-10-19, Jillienne: "the Step
 * 1 eyebrow should match the styling of the other eyebrows").
 *
 * It had drifted on all four axes at once — 10/15 at 0.18em against the
 * column's 11/16.5 at 0.16em, and bold where nothing else on the page is.
 * None of that was a decision; it is what two constants describing one thing
 * do when they are edited on different days.
 *
 * ⚠ AN ALIAS, NOT A COPY. Spelling the values out again is exactly how the
 * drift happened; pointing the name at `EYEBROW` makes a second divergence
 * impossible. The name stays because "STEP_EYEBROW" says where it is used.
 *
 * ⚠ THE BOLD IS GONE, including the 600 on "· Study Journey". "Step 1" was
 * set apart from the section name by weight; the separator already does that
 * work, and an eyebrow that is heavier than the eyebrows beside it is the
 * mismatch being removed, not a hierarchy being kept. One `fontWeight` on
 * this constant brings it back if the step number should lead again.
 */
const STEP_EYEBROW: CSSProperties = EYEBROW
/* Serif H8 (20 / 24). */
const STEP_TITLE: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-heading-serif)',
  fontWeight: 400,
  fontSize: 'var(--type-atlas-h8-base-size, 20px)',
  lineHeight: 'var(--type-atlas-h8-base-line, 24px)',
  letterSpacing: '-0.01em',
  color: 'var(--color-text-primary)',
}
/* ⚠ THE GREY LOOK IS THINNER THAN THE LIVE ONE (2026-10-19, Jillienne: "when
   these are in the light gray look - have the stroke be slightly thinner").
   The untravelled track — the open rings and the line between them — was the
   same 2 as the green checks' line and the current stop's dot, so the part of
   the journey that has not happened carried the same weight as the part that
   has. Half a pixel is enough: it reads as quieter without turning into a
   hairline that disappears on a low-contrast screen. */
const GREY_STROKE = 1.5
const LIVE_STROKE = 2
/* ⚠ AN OUTLINE, NOT A DISC — 2026-10-19, Jillienne: "these should be circle
   strokes, not filled because they are currently being worked on". A filled
   mark is a finished one: it is what the green check is, and a solid dot a
   row above an unfinished stop said the same thing in a different colour.
   The current stop keeps the COLOUR, which is what makes it live, and gives
   up the fill, which is what made it look done. It stays at `LIVE_STROKE`
   while the stops below it are thinner — the ring is open, not faint. */
const MARK_CURRENT: CSSProperties = {
  width: 14,
  height: 14,
  boxSizing: 'border-box',
  borderRadius: '50%',
  // The current stop's title colour (XCEL: Secondary 600 brown).
  background: 'transparent',
  border: `${LIVE_STROKE}px solid var(--color-atlas-home-current-stop, var(--color-compass-page-button))`,
  flex: 'none',
}
/**
 * The REGULATED lock mark, in the ring's slot — 2026-10-15, the direct ask
 * ("show the small gray lock icon on the left instead of the outline circle").
 *
 * 12px, the ring's own box, so the spine it hangs on does not step sideways
 * when a row locks. `--color-border-subtle` is the ring's colour too: the lock
 * is `aria-hidden` decoration beside a label that is already dimmed, so it
 * should not outweigh the words it annotates — the same call Hybrid's
 * `MARK_LOCK` records for the same glyph.
 */
/* ⚠ THE EXPIRED MARK TAKES THE META LINE'S CHARCOAL, not the error red the
   urgent tier uses. Fourteen of these down one column in red would read as
   fourteen problems; the state is "closed", and the card's own line above
   is where the news is delivered once. */
const EXPIRED_MARK: CSSProperties = { flex: 'none', color: 'var(--color-neutral-800)' }
/* Version 1's bag, in the Home's icon colour (2026-12-15). */
const PURCHASE_MARK: CSSProperties = {
  width: 13,
  height: 13,
  flex: 'none',
  color: 'var(--color-atlas-home-icon, var(--color-compass-page-button))',
}
/* Version 3 (Figma 879:4562): the name, 4, and a 24 badge. One line, and a little wider than the column on a desktop, as
   designed; on the phone the badge drops under the name (home-breakpoints/mobile.css). */
const OPTIONAL_BADGE_ROW: CSSProperties = {
  ...BODY_TEXT,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  padding: 0,
  border: 'none',
  background: 'none',
  color: 'inherit',
  cursor: 'pointer',
  textAlign: 'left',
  whiteSpace: 'nowrap',
}
const OPTIONAL_BADGE: CSSProperties = {
  display: 'inline-block',
  flex: 'none',
  boxSizing: 'border-box',
  height: 24,
  padding: '2px 8px 4px',
  borderRadius: 'var(--radius-pill)',
  background: 'var(--color-primary-100)', // the "When is your exam?" box's fill (Eric), was the design's sage
  fontSize: 13,
  lineHeight: '18px',
  fontWeight: 400,
}
/* The optional purchases' pill (Figma 876:3668): 24 tall, 8 / 12 in, 4 to the lock (the design's bag-shopping-plus until 2026-12-29, Eric). Its fill and ink are
   `.cre-atlas-optional-pill`, so the hover can reach them. */
const OPTIONAL_PILL: CSSProperties = {
  ...BODY_TEXT,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  minHeight: 24,
  boxSizing: 'border-box',
  padding: '2px 12px 1px 8px',
  border: 'none',
  borderRadius: 'var(--radius-pill)',
  cursor: 'pointer',
  textAlign: 'left',
}

/* ⚠ THE COMBINED CARD IS HIDDEN (2026-12-15, Eric: "Hide this version") — kept whole, drawn only when this is true. */
const SHOW_COMBINED_CARD = false

/* The combined card's 1px rule between the course and the resources — the band's own divider colour. */
/* 16 under it rather than the panel's 24, and 24 under the resources rather than 32 (2026-12-15, Eric: 16 off each,
   then "add 8 px back to both"). */
const COMBINED_RULE: CSSProperties = { display: 'block', height: 1, flex: 'none', marginBottom: -8, background: 'var(--color-atlas-tan-300)' }

const LOCK_MARK: CSSProperties = {
  width: 12,
  height: 12,
  flex: 'none',
  color: 'var(--color-border-subtle)',
}

/* The completed stop's mark — the solid check, in the success green. Sized to
   the ring it replaces (12 + the icon's own 2 of inset) so the spine below it
   stays on the same centre line. */
const DONE_MARK: CSSProperties = { color: 'var(--color-success-500)', flex: 'none', marginTop: -1 }
const MARK: CSSProperties = {
  width: 12,
  height: 12,
  boxSizing: 'border-box',
  borderRadius: '50%',
  // Solid, not the design's dashed (2026-10-02, the designer's request) —
  // the rings and the spine both.
  border: `${GREY_STROKE}px solid var(--color-border-subtle)`,
  flex: 'none',
}
const SPINE: CSSProperties = {
  flex: '1 1 0',
  minHeight: 1,
  width: 0,
  borderLeft: `${GREY_STROKE}px solid var(--color-border-subtle)`,
}
/* The travelled half of the track — the same green as the check it hangs
   from (`DONE_MARK`), so the mark and its line read as one object rather
   than two things that happen to sit near each other. It keeps the FULL
   weight: thinning is what marks a stop as not yet reached, so a thin green
   line would be saying two things at once. */
const SPINE_DONE: CSSProperties = {
  ...SPINE,
  borderLeftWidth: LIVE_STROKE,
  borderLeftColor: 'var(--color-success-500)',
}
/* ⚠ THE SPINE HAS TO REACH THE NEXT MARK, and the mark it is reaching is
   inset by this row's own `paddingTop` plus the gap between the rows. Left
   to end at its row's edge it stopped 13 short — a line pointing at nothing.
   Pulled past by exactly that, it closes on the journey's own 3. */
const EXAM_SPINE: CSSProperties = {
  ...SPINE,
  marginBottom: -(EXAM_ROWS_GAP + EXAM_MARK_PAD - 3),
}
/* The course card's actions — the page's main button size (the Begin Course
   button's, 13.5 / 20.25 with 5×8 padding), side by side. */
/* The chevron beside a collapsible heading. */
const CHEVRON: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  padding: 0,
  height: 18,
  border: 'none',
  background: 'none',
  cursor: 'pointer',
  color: 'var(--color-compass-page-button)',
}
/* Hugs its label with 24 a side (2026-10-09, Eric) — it filled the column. */
const REQUIREMENTS: CSSProperties = {
  alignSelf: 'flex-start',
  padding: '0 24px',
  height: 40,
  borderRadius: 8,
  border: '1px solid',
  cursor: 'pointer',
  fontFamily: 'var(--font-body)',
  fontWeight: 700,
  fontSize: 14,
}

/* The DEMO bar's Progress control → the module's state, its figure, and the
   readiness band beside it (2026-10-16; it was the Design bar's until then).

   ⚠ ONE TABLE, THREE CARDS. The whole point of moving it was that a single
   pick has to leave the ring, the progress module and the Readiness card
   telling the same story — so the percentage and the band live here together
   rather than being derived twice.

   ⚠ READINESS IS NOT COMPLETION. "Ready" at 100% is the demo's shorthand and
   Jillienne flagged it the same day: somebody can finish a course and not be
   ready. When real scoring lands, THIS is the map that has to stop being a
   straight line from progress. */
/* ⚠ THE THREE TABLES ARE ONE LIST NOW — `atlasProgressLadder.ts`, 2026-10-16.
   The percentages, the readiness bands and the dropdown's labels each had
   their own copy of the same five states, so a rung could exist in one and
   not the others. `V3_READINESS_FOR` and `V3_PROGRESS_ORDER` were the other
   two; the ladder answers all three questions and the flag's variants are
   built from it.

   ⚠ READINESS IS NOT COMPLETION. "Ready" at the top is the demo's shorthand
   and Jillienne flagged it the same day: somebody can finish a course and not
   be ready. When real scoring lands, the ladder's `readiness` is the column
   that has to stop being a straight line from `percent`. */
/* ⚠ THE BASELINE'S `V3_EXPIRED` IS NOT HERE. It stood for a rung off the
   Progress picker; this ladder has six stages and no `expired` key, so
   nothing could ever resolve to it. The expired TREATMENT is untouched and
   comes from `expiryTier`, as it does on every other state. */

/* ── V3's left column (Figma 254:7973) ──────────────────────────────────── */


/* A link tile: a thin FA icon, a count over its noun, and "View ›". */
/* A STACKED link tile (Figma 269:8778): the thin icon at 38 over a centred
   two-line label, the whole tile the button. Tertiary 200, 8 radius, 12 / 16 /
   16; the design's soft 2px drop shadow on hover only. Fixed width when given, else it fills. */
function StackedTile({
  icon,
  count,
  noun,
  second,
  label,
  onView,
  width,
}: {
  icon: ReactNode
  count: number
  noun: string
  second: string
  label: string
  onView: () => void
  width?: number
}) {
  return (
    <button
      type="button"
      className="cre-atlas-link-tile"
      onClick={onView}
      aria-label={label}
      style={{ ...V3_STACKED_TILE, ...(width ? { width, flex: 'none' } : { flex: '1 1 0', minWidth: 0 }) }}
    >
      {/* Icons 20% under the design's 38 → 30 (2026-10-09, Eric); the line box with them. */}
      <span aria-hidden style={{ display: 'inline-flex', height: 35, alignItems: 'center', color: 'var(--color-primary-500)' }}>
        {icon}
      </span>
      <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, lineHeight: '14px', textAlign: 'center', color: 'var(--color-text-primary)', whiteSpace: 'nowrap' }}>
        <strong style={{ fontWeight: 700 }}>{count}</strong> {noun}
        <br />
        {second}
      </span>
    </button>
  )
}

function LinkTile({
  icon,
  count,
  noun,
  onView,
  grow = false,
}: {
  icon: ReactNode
  count: number
  noun: string
  onView: () => void
  grow?: boolean
}) {
  return (
    <div style={{ ...V3_TILE, ...(grow ? { flex: '1 1 0', minWidth: 0 } : { flex: 'none' }) }}>
      <span aria-hidden style={{ display: 'inline-flex', color: 'var(--color-primary-400)' }}>
        {icon}
      </span>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, paddingTop: 2, fontFamily: 'var(--font-body)', fontSize: 11, lineHeight: '12px' }}>
        <span style={{ color: 'var(--color-text-primary)', whiteSpace: 'nowrap' }}>
          <strong style={{ fontWeight: 700 }}>{count}</strong> {noun}
        </span>
        <button type="button" className="cre-compass-v2-link" onClick={onView} aria-label={`View ${noun.toLowerCase()}`} style={V3_VIEW}>
          View
          <AngleRightSolid size={9} aria-hidden />
        </button>
      </div>
    </div>
  )
}



/* The current stop's "Next" pill (Figma 265:8145): Primary 100 capsule, 2 / 6,
   SemiBold 11 / 14 in Primary 500. */
const NEXT_PILL: CSSProperties = {
  flex: 'none',
  padding: '2px 6px',
  borderRadius: 20,
  background: 'var(--color-primary-100)',
  fontFamily: 'var(--font-body)',
  fontWeight: 600,
  fontSize: 11,
  lineHeight: '14px',
  color: 'var(--color-primary-500)',
  whiteSpace: 'nowrap',
}

const V3_STACKED_TILE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 8,
  // 12px under the label (16 in Figma) and the cards' 20 radius (8 in Figma)
  // — 2026-10-09, Eric's request.
  padding: '12px 16px 12px',
  boxSizing: 'border-box',
  borderRadius: 20,
  border: 'none',
  background: 'var(--color-primary-100)', // Primary 100 (2026-10-09, Eric; was Tertiary 200)
  // The design's drop shadow shows on HOVER only (tokens.css, Eric 2026-10-09).
  transition: 'filter 150ms',
  cursor: 'pointer',
}

const V3_TILE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  padding: '12px 8px',
  boxSizing: 'border-box',
  borderRadius: 8,
  background: 'var(--color-primary-100)', // Primary 100 (2026-10-09, Eric; was Tertiary 200)
}
const V3_VIEW: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  padding: 0,
  border: 'none',
  background: 'none',
  cursor: 'pointer',
  fontFamily: 'var(--font-body)',
  fontWeight: 700,
  fontSize: 11,
  lineHeight: '12px',
  color: 'var(--color-compass-page-button)',
}

/* ─── the Scheduled stop (2026-10-20) ─────────────────────────────────────
   Set on Step 1's row type, not on a card's: the whole move of the third
   screen is that a booked exam stops being a prompt and joins the list. */
const EXAM_SCHEDULED_BODY: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 2,
  minWidth: 0,
  flex: '1 1 auto',
}
const EXAM_SCHEDULED_HEAD: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 12,
}
/* ⚠ GREEN, MATCHING ITS MARK. Every other stop label takes the journey's ink;
   this one is the only FINISHED stop on Step 2, and a green check over a
   neutral label read as a check that had come loose from its row. */
const EXAM_SCHEDULED_LABEL: CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontWeight: 600,
  fontSize: 13,
  lineHeight: '18px',
  color: 'var(--color-success-500)',
}
const EXAM_SCHEDULED_ACTIONS: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  flex: 'none',
}
const EXAM_SCHEDULED_DATE: CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  lineHeight: '18px',
  color: 'var(--color-text-primary)',
}
/* The count is a second fact on one line, so it steps back rather than wrapping
   — the separator is drawn with spaces in the string, as the mock has it. */
const EXAM_SCHEDULED_COUNT: CSSProperties = {
  color: 'var(--color-text-secondary)',
  whiteSpace: 'pre',
}
const EXAM_EDIT: CSSProperties = {
  padding: 0,
  border: 0,
  background: 'none',
  cursor: 'pointer',
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  lineHeight: '18px',
}
/* The calendar's white ground inside the Primary 100 card. 12 to the card's
   own 12, so the inner corner reads as concentric rather than coincidental. */
const EXAM_CAL_PANEL: CSSProperties = {
  display: 'block',
  padding: 12,
  borderRadius: 12,
  background: 'var(--color-surface-card)',
}

/* ─── The phone's tabbed progress panel (2026-11-04, Eric's request) ─── */

type PacePhoneTab = 'progress' | 'pace' | 'completion'

/* One line each (2026-11-04, Eric: 10px with normal tracking, the largest
   size at which all three fit across the 370 panel). They were two lines at
   the eyebrow's 11 and 0.16em. */
const PACE_PHONE_TABS: readonly { id: PacePhoneTab; label: string }[] = [
  { id: 'progress', label: 'Course progress' },
  { id: 'pace', label: 'Study pace' },
  { id: 'completion', label: 'Estimated completion' },
]

/** The tab strip's height — the panel drops by it, and the strip sits in the
 *  space above, its bottom on the panel's top edge. */
const PACE_TAB_H = 32
/** Each tab's side padding — as much as the 11px titles leave on a 402 phone. */
const PACE_TAB_PAD_X = 10
/** The tabs' and the panel's outline — Neutral 100, a step lighter than the
 *  subtle border's 200 and not the panel's Tan 100 fill, so it shows. The
 *  inactive tabs take it as their fill. */
const PACE_TAB_STROKE = 'var(--color-neutral-100)'

/** The headers as tabs over the panel's top edge, each on two lines. The
 *  active one takes the panel's fill and joins it; the others are an outline
 *  on three sides. The titles keep the eyebrow's colour either way. */
function PacePhoneTabs({ active, onSelect }: { active: PacePhoneTab; onSelect: (t: PacePhoneTab) => void }) {
  return (
    /* One pixel taller than the tabs and one left, so the active tab's
       outline meets the panel's own and its fill covers the panel's top
       stroke where they join; the inactive tabs stand on that stroke. */
    <div role="tablist" aria-label="Course progress panel" style={{ position: 'absolute', left: -1, right: -1, bottom: '100%', display: 'flex', alignItems: 'flex-start', gap: 4, height: PACE_TAB_H + 1, zIndex: 1 }}>
      {PACE_PHONE_TABS.map((t) => {
        const on = t.id === active
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onSelect(t.id)}
            style={{
              ...ATLAS_SECTION_EYEBROW,
              alignSelf: 'auto',
              display: 'block',
              // Across the panel's whole width, each by its title's length.
              flex: '1 1 auto',
              boxSizing: 'border-box',
              height: on ? PACE_TAB_H + 1 : PACE_TAB_H,
              /* The title 1 lower, so 1 less under it (same day): the
                 centred line's box starts 1 further down on both arms — the
                 active tab's extra pixel is the one that covers the join. */
              padding: on ? `1px ${PACE_TAB_PAD_X}px 0` : `2px ${PACE_TAB_PAD_X}px 0`,
              textAlign: 'center',
              // 11, with the sides cut to fit all three on one line (same day).
              fontSize: 11,
              letterSpacing: 'normal',
              whiteSpace: 'nowrap',
              cursor: on ? 'default' : 'pointer',
              borderRadius: '12px 12px 0 0',
              /* SWAPPED (2026-11-04, Eric's request): the ACTIVE tab has the
                 stroke and the panel's fill, joined to the panel's outline;
                 the inactive ones are a fill with no stroke. */
              border: on ? `1px solid ${PACE_TAB_STROKE}` : 'none',
              borderBottom: 'none',
              /* FLIPPED the same day: the active tab the darker Neutral 100,
                 the inactive ones the panel's lighter Tan 100 — and the
                 active title a weight up. */
              background: on ? PACE_TAB_STROKE : 'var(--color-atlas-tan-100)',
              // The active title another weight up — 600 (same day).
              fontWeight: on ? 600 : 400,
            }}
          >
            {t.label}
          </button>
        )
      })}
    </div>
  )
}

/** The bottom-left corner of the progress panel — an unmarked click target
 *  that cycles its three phone layouts, like the course head's cover. */
const PACE_LAYOUT_SWITCH: CSSProperties = {
  position: 'absolute',
  left: 0,
  bottom: 0,
  width: 40,
  height: 40,
  padding: 0,
  border: 'none',
  background: 'transparent',
  cursor: 'pointer',
  zIndex: 1,
}

/* The course boxes over the course card (2026-11-10, Eric): outlined, 8 apart, wrapping when the titles need two rows; 8 above
   the card's head (see COURSE_BOXES). (The picked course had a box too, SemiBold with a Regular angle-down, until the same day.) */
// 8 to the card: the section's 24 gap, less 16 (same day, Eric: 40 — the gap plus a 16 margin — then 16, then 8).
const COURSE_BOXES: CSSProperties = { display: 'flex', flexWrap: 'nowrap', alignItems: 'center', gap: 8, minWidth: 0, marginBottom: -16 }
// The tab strip's "Courses:" eyebrow (AtlasCourseTabs' LABEL), 4 clear of the first box — the row's 8 gap less 4 (same day,
// Eric: 12, then 8 less).
const COURSE_BOXES_LABEL: CSSProperties = {
  flex: 'none',
  marginRight: -4,
  fontFamily: 'var(--font-body)',
  fontSize: 11,
  lineHeight: '16.5px',
  letterSpacing: '0.16em',
  textTransform: 'uppercase',
  color: 'var(--color-compass-page-eyebrow)',
}
const COURSE_BOX: CSSProperties = {
  // The others give way: shrinkable down to an ellipsis, so the row stays one line.
  flex: '0 1 auto',
  minWidth: 0,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  paddingTop: 8,
  paddingRight: 14,
  paddingBottom: 8,
  paddingLeft: 14,
  borderStyle: 'solid',
  borderWidth: 1,
  borderColor: 'var(--color-secondary-200)', // (same day, Eric; Primary 200, then Secondary 100, then 200)
  borderRadius: 8,
  background: 'transparent',
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  lineHeight: '18px',
  fontWeight: 400,
  color: 'var(--color-text-primary)',
  textAlign: 'left',
  cursor: 'pointer',
}
/** The current query with `section` re-pointed and no `coursePage` — what `go` would set, as an href. */
function withSection(params: URLSearchParams, section: string): string {
  const next = new URLSearchParams(params)
  next.set('section', section)
  next.delete('coursePage')
  return next.toString()
}
/* The eyebrow with its Edit link at the right (2026-11-25): the label and the link on one line, the link in the Atlas text
   link's clothes — the course card's "Details →" — in sentence case against the eyebrow's capitals. */
const EYEBROW_WITH_EDIT: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }
const EYEBROW_EDIT: CSSProperties = {
  margin: 0,
  padding: 0,
  textDecoration: 'none',
  fontFamily: 'var(--font-body)',
  fontSize: 11,
  lineHeight: '16.5px',
  fontWeight: 700,
  letterSpacing: 0,
  textTransform: 'none',
  color: 'var(--color-primary-500)',
}
// The picked course never shrinks — its whole title, SemiBold, its angle-down 8 after it.
const COURSE_BOX_PICKED: CSSProperties = { ...COURSE_BOX, flex: 'none', fontWeight: 600, background: 'var(--color-secondary-100)' }
const COURSE_BOX_TITLE: CSSProperties = { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }
const COURSE_BOX_ICON: CSSProperties = { flex: 'none', width: 12, height: 12 }

/**
 * THE COURSE BOXES, SLIDING (2026-11-10, Eric: "instead of an instant transition make the course buttons use a horizontal slide
 * effect with some ease in and out"). A flex box cannot animate between its natural width and a shrunk one, so each box is
 * given a measured `max-width` and that transitions. Natural widths come from an invisible copy of the row with nothing cut;
 * the room left after the label is shared by water-filling — the OPEN box (the hovered one, else the picked one) at its whole
 * title, the others at most an even share of what remains, the narrow ones keeping their natural width.
 */
function CourseBoxes({ courses, pickedId, onPick }: { courses: AtlasCourseTab[]; pickedId: string; onPick: (id: string) => void }) {
  const [hovered, setHovered] = useState<string | null>(null)
  const rowRef = useRef<HTMLElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)
  const ghostRefs = useRef<(HTMLButtonElement | null)[]>([])
  const [natural, setNatural] = useState<number[]>([])
  const [room, setRoom] = useState(0)
  useLayoutEffect(() => {
    const row = rowRef.current
    if (!row) return
    const measure = () => {
      const label = labelRef.current?.getBoundingClientRect().width ?? 0
      // The row's gaps: one after the label (less its −4) and one between each box.
      setRoom(row.clientWidth - label - 4 - COURSE_BOXES_GAP * (courses.length - 1))
      const next = courses.map((_, i) => Math.ceil(ghostRefs.current[i]?.getBoundingClientRect().width ?? 0))
      setNatural((prev) => (prev.length === next.length && prev.every((v, i) => v === next[i]) ? prev : next))
    }
    measure()
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    ro?.observe(row)
    return () => ro?.disconnect()
  }, [courses, pickedId])
  const open = courses.findIndex((c) => c.id === (hovered ?? pickedId))
  const caps = natural.length === courses.length && room > 0 ? fillRow(natural, room, open) : []
  return (
    <nav ref={rowRef} aria-label="Your courses" style={{ ...COURSE_BOXES, position: 'relative' }}>
      <span ref={labelRef} style={COURSE_BOXES_LABEL}>Active Courses:</span>{/* "Active Courses:" (2026-11-12, Eric; "Courses:" before) — the tabs are My Courses' active cards. */}
      {courses.map((t, i) => {
        const picked = t.id === pickedId
        return (
          <button
            key={t.id}
            type="button"
            aria-current={picked ? 'true' : undefined}
            onClick={() => onPick(t.id)}
            onMouseEnter={() => setHovered(t.id)}
            onMouseLeave={() => setHovered((v) => (v === t.id ? null : v))}
            onFocus={() => setHovered(t.id)}
            onBlur={() => setHovered((v) => (v === t.id ? null : v))}
            // Hovered, a box takes the picked one's SemiBold (same day, Eric).
            style={{ ...(picked ? COURSE_BOX_PICKED : COURSE_BOX), ...(hovered === t.id ? { fontWeight: 600 } : null), flex: 'none', maxWidth: caps[i] ?? natural[i] ?? 'none', transition: COURSE_BOX_SLIDE }}
          >
            <span style={COURSE_BOX_TITLE}>{t.title}</span>
            {picked ? <AngleDownRegular aria-hidden style={COURSE_BOX_ICON} /> : null}
          </button>
        )
      })}
      {/* The measuring copy: every box at its whole title, in its own look, out of sight and out of the way. */}
      <span aria-hidden style={COURSE_BOXES_GHOST}>
        {courses.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              ghostRefs.current[i] = el
            }}
            type="button"
            tabIndex={-1}
            /* Every box measured at the hover's SemiBold (2026-11-19, Eric: no "…" on hover when the title fits). Measured at
               its resting weight, a hovered box went SemiBold — wider — inside the old width, and showed an ellipsis for the
               280ms the cap took to catch up. The cap only bounds the box, so a Regular box still sits at its own width. */
            style={{ ...(t.id === pickedId ? COURSE_BOX_PICKED : COURSE_BOX), fontWeight: 600, flex: 'none' }}
          >
            <span style={COURSE_BOX_TITLE}>{t.title}</span>
            {t.id === pickedId ? <AngleDownRegular style={COURSE_BOX_ICON} /> : null}
          </button>
        ))}
      </span>
    </nav>
  )
}

/** Water-fill: the open box whole, the rest no wider than an even share of what is left. Undefined = its natural width. */
function fillRow(natural: number[], room: number, open: number): (number | undefined)[] {
  const caps: (number | undefined)[] = natural.map(() => undefined)
  const rest = natural.map((_, i) => i).filter((i) => i !== open)
  let left = room - (open >= 0 ? natural[open] : 0)
  if (rest.reduce((sum, i) => sum + natural[i], 0) <= left) return caps
  const sorted = [...rest].sort((a, b) => natural[a] - natural[b])
  for (let k = 0; k < sorted.length; k++) {
    const share = left / (sorted.length - k)
    if (natural[sorted[k]] <= share) {
      left -= natural[sorted[k]]
      continue
    }
    for (const i of sorted.slice(k)) caps[i] = Math.max(48, Math.floor(share))
    break
  }
  return caps
}
const COURSE_BOXES_GAP = 8
const COURSE_BOX_SLIDE = 'max-width 280ms cubic-bezier(0.45, 0, 0.55, 1)' // ease-in-out
const COURSE_BOXES_GHOST: CSSProperties = {
  position: 'absolute',
  left: 0,
  top: 0,
  display: 'flex',
  gap: COURSE_BOXES_GAP,
  visibility: 'hidden',
  pointerEvents: 'none',
  whiteSpace: 'nowrap',
  // A 0×0 window: the boxes inside still lay out at their natural width, but nothing can widen the page.
  width: 0,
  height: 0,
  overflow: 'hidden',
}
