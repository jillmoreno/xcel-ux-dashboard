import { CalendarExclamation, TriangleExclamation } from '@/icons'
import type { CourseExpiryTier } from '@/data/courseExpiry'
import { accessCountLabel, accessDateLabel } from './atlasCourseAccess'
import { META_LABEL, META_PAIR, META_ROW, META_VALUE } from './courseMetaStyles'

/**
 * THE COURSE-ACCESS ROW AND ITS STYLES — its own module since 2026-12-08.
 *
 * It was in `AtlasHomeEricE2E.tsx`, which was fine while the page and its
 * handoff were the only two things drawing it. The extension band draws it
 * now as well, and the band is imported BY that page — so leaving the
 * component there would have made a cycle between the two modules. Nothing
 * about the row changed in the move except the `inverse` arm below; the Home
 * imports its own `META_*` back from here, so there is still one copy.
 */

/** The rules above and below: Primary 200 on the page, a translucent white on
 *  the band's dark arm, where any ramp colour reads as a smudge. */
const RULE_INK = (inverse: boolean) =>
  inverse ? 'rgb(255 255 255 / 0.3)' : 'var(--color-primary-200)'

/**
 * THE COURSE-ACCESS META ROW under the course title — "Course Access Ends:
 * 06/10/2026, 29 days to complete", ruled above and below.
 *
 * Its own component since 2026-10-21, for the same reason `WhiteStyleHead` is:
 * the dev handoff renders the course head live, and anything the page builds
 * inline has to be rebuilt there by hand. One implementation, drawn by the page
 * and by its own handoff.
 *
 * THREE ARMS, not a `complete` boolean (2026-10-21):
 *
 *  - `counting` — the normal row. The date, then the days still needed.
 *  - `complete` — the date alone. "18 days to complete" is time the learner
 *    still needs; at the end it is time they no longer have any use for, and a
 *    countdown beside a finished course reads as something still owed. ⚠ THE
 *    CONGRATULATION MOVED TO THE EYEBROW (2026-10-21, Jillienne: "when
 *    completed, change the Eyebrow to this Congrats message") — it sat here
 *    from 2026-10-19, which put a celebration in the row that answers "how
 *    long have I got" and left the eyebrow saying "Current course" about a
 *    course that is finished.
 *  - `expired` — past tense, with a calendar mark: "Course Access Ended:
 *    05/08/2026". No count at all; there is nothing left to count.
 *
 * THE ACCESS DATE STAYS IN ALL THREE — access really does end then,
 * certificate or no certificate.
 */
export function WhiteCourseMeta({
  endsOn,
  days,
  tier,
  complete = false,
  inverse = false,
  rule = 'both',
  plain = false,
  label = 'course-access',
}: {
  endsOn: Date
  /** USABLE days left — expiry minus one, clamped at 0. See `usableDaysLeft`. */
  days: number
  /** The urgency tier, from `courseExpiryTier`. */
  tier: CourseExpiryTier
  /** 100%: the count goes and the congratulation moves to the EYEBROW. */
  complete?: boolean
  /** ⚠ ON A DARK GROUND — the extension band's solid arm (2026-12-08). The
   *  row's own ink is Neutral 700 on Text Primary, which is unreadable on
   *  CTA 700, and so are the Warning 700 / Error 600 tones. This does not
   *  restyle the row: it moves the SAME three states up the same ramps to
   *  their light steps, so the tier still reads as a tier and the cue that
   *  survives a greyscale screen — the icon — is untouched. */
  inverse?: boolean
  /** ⚠ ONE RULE, NOT TWO — the extension band (2026-12-08, Jillienne: "only
   *  have the bottom divider line"). In the head the row sits BETWEEN the
   *  title and the buttons and is ruled on both sides because it interrupts
   *  them. In the band it leads, so the top rule would only draw a line under
   *  the band's own padding, and the bottom one is doing the real work:
   *  separating the deadline from the question about it. */
  rule?: 'both' | 'bottom' | 'none'
  /** ⚠ DRAW THE ROW NEUTRAL — no tier mark, no tier ink (2026-12-08,
   *  Jillienne: "this smaller icon should be removed", then, selecting this
   *  label, the eyebrow and the question together: "keep this text the black
   *  font from normal variant").
   *
   *  ONE PROP FOR BOTH, because they are one decision. In the head this row
   *  is the only thing on screen that knows the state, so it carries the
   *  cue three ways — a 13px mark, a tier ink, a bolder count — and there
   *  all three stay. Inside the extension band the BLOCK carries it: an
   *  amber or red ground, the exclamation-marked calendar at 34px, and a
   *  sentence that says it in words. The row is then the one place a learner
   *  reads a date and a number, and it should be the easiest thing in the
   *  band to read rather than the fourth telling.
   *
   *  ⚠ IT IS NOT A STYLE SWITCH. `plain` says "something around me already
   *  carries the state", which is why it turns off the mark and the ink
   *  together: a caller that wanted one and not the other would be claiming
   *  the block says half of it. */
  plain?: boolean
  /** ⚠ WHAT THE ROW CALLS ITSELF — 2026-12-08, Jillienne, selecting this
   *  label in the band: 'Change this to "Ends on:"'.
   *
   *  `course-access` is the head's, and the head needs every word of it:
   *  the row sits between a course title and two buttons with nothing above
   *  it to say what the date is for. The band puts a COURSE ACCESS eyebrow
   *  directly over the same row, so "Course Access Ends: 05/18/2026" spends
   *  its first two words repeating the line above it — and they are the two
   *  widest words in the segment that has to stay `nowrap`.
   *
   *  ⚠ BOTH TENSES MOVE TOGETHER. The row has said "Ended" in the past
   *  tense since 2026-10-21 and that is not a wording choice to re-open here,
   *  so `ends-on` carries its own pair rather than a single string. */
  label?: 'course-access' | 'ends-on'
}) {
  const expired = tier === 'expired'
  const urgent = tier === 'urgent'
  const soon = tier === 'soon'
  /* ⚠ THE TIER IS NOT THIS COMPONENT'S TO DECIDE (2026-10-21, reconciling two
     branches). It used to take a five-arm `state` of its own and derive amber
     from a 15-day constant that lived next door; `courseExpiryTier` had
     already settled the question — 7 usable days amber, 2 red, counted in
     days a learner can actually study in — and it is what the Home, the pace
     model and `resolveCeiling` all read. Two spans for one deadline is the
     drift this component exists to prevent, so the caller passes the tier and
     this draws it.

     ⚠ AND THE TONES ARE THE HOME'S, not a second palette: Warning 700, Error
     600, Neutral 800. Picking "near enough" stops here would put the handoff
     preview a shade off the page it documents. */
  /* ⚠ IN `inverse` THE TONE IS NEVER UNDEFINED, and that is what makes the
     arm one line rather than a second palette: every span below already
     falls back to `color: 'inherit'` as soon as a tone is set, so giving the
     normal tier a tone of its own turns the whole row inverse without
     touching a single span. */
  /* ⚠ `plain` DROPS THE TIER CUE, NOT THE INK. On a dark ground the row
     still has to be legible, and `inverse`'s normal-tier answer is exactly
     the white it needs — so the two props compose rather than one cancelling
     the other. Written as a flat `undefined` this read as neutral Neutral 700
     on CTA 700, which is the one combination in this component that renders
     as nothing at all. */
  const tone = plain
    ? (inverse ? 'var(--color-text-inverse)' : undefined)
    : inverse
    ? soon
      ? 'var(--color-warning-300)'
      : urgent
        ? 'var(--color-error-300)'
        : 'var(--color-text-inverse)'
    : soon
      ? 'var(--color-warning-700)'
      : urgent
        ? 'var(--color-error-600)'
        : expired
          ? 'var(--color-neutral-800)'
          : undefined
  /* ⚠ THE ICON IS PART OF THE STATE, NOT DECORATION. It is the cue that
     survives a greyscale screen, where the tone alone says nothing. */
  const icon = plain ? null : soon ? (
    <TriangleExclamation size={13} aria-hidden style={{ color: tone, flex: 'none' }} />
  ) : urgent || expired ? (
    <CalendarExclamation size={13} aria-hidden style={{ color: tone, flex: 'none' }} />
  ) : null
  /* ⚠ ZERO IS "TODAY IS THE LAST DAY", NOT "0 DAYS". On the last usable day
     there are no further days to study in, and a literal "0 days to complete"
     reads as a bug rather than as urgency. */
  const lastDay = urgent && days === 0
  const counts = !complete && !expired
  return (
    <div
      /* Primary 200 rules on the panel's Primary 100 (2026-10-14), where the
         card's own 100 would not show. */
      style={{
        ...META_ROW,
        /* ⚠ `none`, NOT "leave it out" — `META_ROW` already carries a
           Primary 100 top rule of its own, so omitting the override here
           did not remove the line, it just left the paler one showing.
           That is also why the test below reads the style ATTRIBUTE:
           jsdom will not expand a shorthand holding a `var()`, so
           `style.borderTopWidth` came back empty and the case passed over
           a rule that was plainly on screen. */
        borderTop: rule === 'both' ? `1px solid ${RULE_INK(inverse)}` : 'none',
        /* ⚠ AND `none` HERE FOR THE SAME REASON — `META_ROW`'s own rules are
           what is being overridden, not an empty default. `rule="none"` is
           the extension band (2026-12-08, Jillienne: "remove the divider
           line"): inside a band of two short lines the rule was dividing a
           sentence from the fact it answers. */
        borderBottom: rule === 'none' ? 'none' : `1px solid ${RULE_INK(inverse)}`,
        ...(tone ? { color: tone } : null),
      }}
    >
      <span style={META_PAIR}>
        {icon}
        {/* ⚠ `data-short` IS THE PHONE'S COPY, not a second opinion. The
            mobile breakpoint hides this label and draws `attr(data-short)`
            in its place, so the two have to say the same thing in different
            numbers of words — and on the `ends-on` arm there is no shorter
            way to put it, so it is the same string. Leave it off and the
            label disappears on a phone. */}
        <span
          style={{ ...META_LABEL, ...(tone ? { color: 'inherit' } : null) }}
          className="cre-atlas-meta-label"
          data-short={LABELS[label][expired ? 'short' : 'shortPresent']}
        >
          {LABELS[label][expired ? 'past' : 'present']}
        </span>
        <span style={{ ...META_VALUE, ...(tone ? { color: 'inherit' } : null) }}>
          {accessDateLabel(endsOn)}
          {/* Inside the value, so no gap before it; in the label's weight. The
              comma only earns its place when something follows it. */}
          {counts ? <span style={{ ...META_LABEL, ...(tone ? { color: 'inherit' } : null) }}>,</span> : null}
        </span>
      </span>
      {counts ? (
        /* One line — "…05/29/2026, 18 days to complete" — no divider
           (2026-10-14, Eric's request). The COUNT is the part that carries the
           tone: it is the figure the learner is being asked to act on. */
        /* `cre-atlas-meta-count` is the phone's hook: in the extension band the mobile breakpoint puts this
           pair on a line of its own (2026-12-10, Eric — see `home-breakpoints/mobile.css`). */
        <span className="cre-atlas-meta-count" style={{ ...META_PAIR, marginLeft: -4 }}>
          <span style={{ ...META_VALUE, ...(tone ? { color: 'inherit', fontWeight: 700 } : null) }}>
            {lastDay ? 'Today is the last day!' : accessCountLabel(days)}
          </span>
          {lastDay ? null : (
            <span style={{ ...META_LABEL, ...(tone ? { color: 'inherit' } : null) }}>
              {soon || urgent ? 'left to complete' : 'to complete'}
            </span>
          )}
        </span>
      ) : null}
    </div>
  )
}

/* The two ways this row names its own date. `course-access` is the head's,
   where nothing above it says what the date is for; `ends-on` is the
   extension band's, which puts a COURSE ACCESS eyebrow directly over it. */
const LABELS = {
  'course-access': {
    present: 'Course Access Ends:',
    past: 'Course Access Ended:',
    shortPresent: 'Access Ends:',
    short: 'Access Ended:',
  },
  'ends-on': {
    present: 'Ends on:',
    past: 'Ended on:',
    shortPresent: 'Ends on:',
    short: 'Ended on:',
  },
} as const
