import type { CSSProperties } from 'react'
import { CalendarRegular, CircleCheckRegular } from '@/icons'
import { COMPASS_BUTTON } from './compassButton'

/**
 * THE ATLAS COURSE CARD — Figma "Atlas-UX-Design" node 213:3619, 2026-10-06,
 * Eric's request: "Remove existing course cards and replace with the attached
 * card styling and content". Drawn by the Atlas My Courses page in place of the
 * shared `CourseCard` grid.
 *
 * Image (150 tall, 4 radius) with an optional status badge on its top-left
 * corner (the functional WARNING ramp — "Due Soon") · the title in the heading serif at Medium 18/23
 * over a hairline · "Available until" with the date Bold and the time Regular ·
 * a full-width primary button.
 */
export type AtlasCourseCardData = {
  id: string
  title: string
  imageUrl: string
  /** e.g. "Due Soon"; omitted → no badge. */
  badge?: string
  /** Bold part of the availability line, e.g. "October 19, 2026". */
  availableDate: string
  /** The rest of it, e.g. "5:49 PM CDT". */
  availableTime?: string
  /**
   * THE DATE ROW'S LABEL, when "Available until:" is wrong — 2026-11-02, for
   * the real library (`atlasCoursesFor`): most courses carry no expiry, so the
   * row reads "Enrolled:" over the enrolment date instead.
   *
   * ⚠ IT DOES NOT APPLY TO A COMPLETED CARD. `completed` already fixes both the
   * label ("Completed:") and the glyph (the circle-check), and it is the
   * stronger statement of the two — a finished course is not "enrolled since".
   * Setting both is not an error; `completed` simply wins.
   */
  dateLabel?: string
  actionLabel: string
  /** `secondary`: the outline button — white fill, brand-red border and label
   *  (2026-10-06, for the Begin Course cards). Default `primary`. */
  actionStyle?: 'primary' | 'secondary' | 'expired' // `expired`: Purchase Extension's pink outline (2026-11-12, Eric; Figma card only)
  /** A COMPLETED course (2026-10-06): the date line reads "Completed:" with
   *  the FA circle-check (regular), `availableDate` is the completion date, and
   *  the button is an inactive "Completed" — disabled, in neutral greys. */
  completed?: boolean
  /* THE FIGMA 706:2416 CARD'S FACTS (2026-11-12, Eric) — read by `AtlasCourseCardFigma` only; a row with nothing to say is
     not drawn. */
  /** "Florida". */
  state?: string
  /** "Licensing". */
  category?: string
  /** "Life and Health". */
  lineOfAuthority?: string
  /** The Course Details sheet's paragraph under the facts — what the course's package is and who it suits (2026-11-18, Eric).
   *  Invented demo copy; absent → no paragraph. */
  packageSummary?: string
  /** 0–100; the progress row and its bar. Absent → read off the lifecycle (Completed 100, Begin 0). */
  progress?: number
  /* THE MY COURSES PRD'S FIELDS (section 3, Chi Wang, 2026-11-16) — read by `AtlasCourseCardFigmaV2` only
     (2026-11-23; its `atlas-courses-card-prd-fields` flag retired 2026-12-02, the PRD card the card). The card before it ignores every one of them. */
  /** The course's own blurb under its title. Absent → the V2 card draws "Description coming soon" — the PRD's
   *  fallback, not an empty row. */
  description?: string
  /** Final score %, when the platform knows it. Failed: drawn as its own line. Completed: on the date line
   *  ("Completed: [date] · Score N%"). Absent → the line omits the number rather than inventing one. */
  score?: number
  /** ISO yyyy-mm-dd — the access date the five date shapes are built from. Carried so a card can be re-dated
   *  without re-authoring its line. */
  expiresAt?: string
  /** ISO yyyy-mm-dd — a completed course's completion date. */
  completedOn?: string
  /** Where a completed card's View Certificate goes. `atlasCourseCardFor` resolves it through
   *  `certificatePdfUrl`; a course with no issued certificate falls back to the certificates page, because the
   *  PRD's "No dead ends" rules out a dead button. */
  certificateHref?: string
  /** ISO yyyy-mm-dd — the day a completed course's certificate expires, where the state's certificate does. Past it, the
   *  course can no longer be extended, only bought again (2026-12-14, Chi). Read by `accessEndedFor`. */
  certificateExpiresAt?: string
  /** A completed course whose certificate is NOT YET ISSUED — something still owed (an affidavit, a survey, a proctor's
   *  sign-off). The PRD card's foot says "Certificate Pending" with an hourglass instead of linking, and the sheet offers
   *  no View Certificate (2026-11-24). `certificateStateForCourse` sets it on the library's records. */
  certificatePending?: boolean
  /** A course at the affidavit stage — the lessons and the exam behind her, the affidavit the one thing left (2026-12-02,
   *  the Affidavit journey's "Awaiting affidavit 99%"). The PRD card draws an "Awaiting Affidavit" pill and status row,
   *  and its action reads Sign Affidavit. `affidavitCourseCardFor` sets it from the ladder. */
  affidavitPending?: boolean
}

export function AtlasCourseCard({
  data,
  onAction,
  onOpen,
  activeFill,
}: {
  data: AtlasCourseCardData
  onAction?: () => void
  /** The card itself clicked, anywhere but its button — Home in this card's
   *  course and progress (2026-11-04, Eric's request). The button keeps its
   *  own action. */
  onOpen?: () => void
  /** The fill of an ACTIVE (not completed) card, in place of the course-card
   *  surface — Eric/Atlas White's Primary 100 (2026-10-14). Such a card drops
   *  its outline too (transparent, so it keeps its size). */
  activeFill?: string
}) {
  return (
    // A completed card has NO FILL, only its outline (2026-10-06) — it steps
    // back from the courses still in play.
    <article
      aria-label={data.title}
      onClick={onOpen}
      onKeyDown={
        onOpen
          ? (e) => {
              if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault()
                onOpen()
              }
            }
          : undefined
      }
      tabIndex={onOpen ? 0 : undefined}
      data-cta-id={onOpen ? 'my-courses.card-open-home' : undefined}
      style={{
        ...(data.completed
          ? { ...CARD, background: 'transparent' }
          : activeFill
            ? { ...CARD, background: activeFill, borderColor: 'transparent' }
            : CARD),
        ...(onOpen ? { cursor: 'pointer' } : null),
      }}
    >
      {/* The badge rides the image's top-left corner, 6px up and left of its
          frame — into the card's padding, which is left as it is (2026-10-06,
          Eric's request; it sat above the title). */}
      <div style={{ position: 'relative' }}>
        <img src={data.imageUrl} alt="" aria-hidden style={IMAGE} />
        {data.badge ? (
          <span style={{ ...BADGE, position: 'absolute', top: -6, left: -6 }}>
            <CalendarRegular size={11} aria-hidden />
            {data.badge}
          </span>
        ) : null}
      </div>
      {/* 16 from the image to the title text (the card's 8 gap + the title's
          8 padding) — 8 less than before (2026-10-06); the wrapper's own 8 went. */}
      <h3 style={TITLE}>{data.title}</h3>
      {/* 16 under the dates, 8 more than the design (2026-10-06). */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, paddingBottom: 16, color: 'var(--color-text-secondary)' }}>
        {/* The icon flush left with the date under it (it sat centred in a
            16px box), and both lines 1px larger — 12 and 11 (2026-10-06). */}
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-body)', fontSize: 12, lineHeight: '18px' }}>
          {data.completed ? <CircleCheckRegular size={12} aria-hidden /> : <CalendarRegular size={12} aria-hidden />}
          {data.completed ? 'Completed:' : (data.dateLabel ?? 'Available until:')}
        </span>
        <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, lineHeight: '18px', whiteSpace: 'nowrap' }}>
          <strong style={{ fontWeight: 700 }}>{data.availableDate}</strong>
          {data.availableTime ? ` ${data.availableTime}` : null}
        </span>
      </div>
      {data.completed ? (
        <button
          type="button"
          disabled
          // A disabled button swallows its click, so let it fall to the card.
          style={{ ...BUTTON, ...BUTTON_DONE, ...(onOpen ? { pointerEvents: 'none' as const } : null) }}
        >
          Completed
        </button>
      ) : (
        <button
          type="button"
          className={
            data.actionStyle === 'secondary'
              ? 'cre-compass-secondary cre-atlas-card-secondary'
              : 'cre-compass-primary cre-compass-btn-primary'
          }
          onClick={(e) => {
            // The button's own action, not the card's.
            e.stopPropagation()
            onAction?.()
          }}
          disabled={!onAction}
          style={!onAction && onOpen ? { ...BUTTON, pointerEvents: 'none' } : BUTTON}
        >
          {data.actionLabel}
        </button>
      )}
    </article>
  )
}

/* 24 in, 12 radius, the warm hairline (Figma #E0DBCD — the Atlas rule).
   A SUBGRID of four rows — image, title, dates, button — on the row of cards
   (2026-10-06, Eric's request: titles "expand vertically to match the depth of
   the longest one"). Each title row takes the tallest title in the row, so the
   rules under the titles, the dates and the buttons all line up. The parent
   must be a grid; `PlatformShell`'s My Courses grid is. */
const CARD: CSSProperties = {
  display: 'grid',
  gridRow: 'span 4',
  gridTemplateRows: 'subgrid',
  rowGap: 8,
  padding: 24,
  boxSizing: 'border-box',
  borderRadius: 'var(--atlas-card-radius, 12px)',
  border: '1px solid var(--color-atlas-nav-rule)',
  // The Course Overview course card's fill (2026-10-06, Eric's request).
  background: 'var(--color-compass-course-card)',
  minWidth: 0,
}
const IMAGE: CSSProperties = {
  display: 'block',
  width: '100%',
  height: 150,
  objectFit: 'cover',
  borderRadius: 4, // 2 under the Figma's 6 (2026-10-06)
}
/* Solid in the functional warning 400, #FAC353, no border, a black Bold
   label with the FA calendar (regular) before it (2026-10-06, Eric's requests —
   a run of them: 100 fill / 400 stroke / 700 ink, then solid 400 with white,
   600, 500, then this). Black (#202020) on #FAC353 is about 10:1, so it passes AA
   comfortably — the white labels before it did not. */
const BADGE: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  // A capsule — fully round ends — and 2px more each side (2026-10-06).
  padding: '4px 10px',
  borderRadius: 999,
  background: 'var(--color-warning-400)',
  color: 'var(--color-neutral-900)',
  fontFamily: 'var(--font-body)',
  fontWeight: 700, // Bold (2026-10-06); it was SemiBold 600
  // 11 / 14, a size up from 10 / 13 (2026-10-06); the 4×8 padding is kept,
  // so the tag grows around it.
  fontSize: 11,
  lineHeight: '14px',
  whiteSpace: 'nowrap',
}
/* Heading serif, Medium 18 / 23 (Figma: Source Serif 4 Medium). Deliberately
   NOT `.cre-compass-course-title`, which would take it to 400 under Source
   Serif 4; the face's heading rule holds it at the design's 500. */
const TITLE: CSSProperties = {
  alignSelf: 'stretch',
  margin: 0,
  // 16 under the title, above its rule — 8 more than the design (2026-10-06).
  padding: '8px 0 16px',
  borderBottom: '1px solid var(--color-border-subtle)',
  fontFamily: 'var(--font-heading-serif)',
  fontWeight: 500,
  fontSize: 18,
  lineHeight: '23px',
  color: 'var(--color-text-primary)',
}
const BUTTON: CSSProperties = {
  ...COMPASS_BUTTON,
  // At the foot of its subgrid row, so the buttons line up across the row.
  alignSelf: 'end',
  width: '100%',
  height: 35,
  minHeight: 0,
  padding: '5px 8px',
  fontSize: 13.5,
  lineHeight: '20.25px',
}
/* The completed card's button: INACTIVE — disabled, no brand colour, neutral
   fill and border with the secondary text (#666666, about 4.8:1 on the
   #ECECEC fill; the tertiary grey was 4.0:1). No class, so no hover or press
   state reaches it. */
const BUTTON_DONE: CSSProperties = {
  background: 'var(--color-neutral-100)',
  border: '1px solid var(--color-neutral-200)',
  color: 'var(--color-text-secondary)',
  cursor: 'default',
}
