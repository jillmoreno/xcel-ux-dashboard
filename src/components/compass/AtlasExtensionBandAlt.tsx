/* ERIC'S ALTERNATE EXTENSION BAND (2026-12-10, Eric: "duplicate this right below it so I can work on an alternate
   version"). A straight copy of Jillienne's `AtlasExtensionBand.tsx` as it stood that day, renamed and with its own test
   ids, drawn directly under the original on Home so the two can be compared. The original is not touched — change this
   one. erics-atlas-primary only. */
import type { CSSProperties, MouseEvent } from 'react'
import { CalendarExclamationThin, HourglassClockThin } from '@/icons'
import { useFeatureFlag } from '@/context/FeatureFlagContext'
import { WhiteCourseMeta } from './WhiteCourseMeta'
import { HEADER_BUTTON, INLINE_LINK } from './compassButton'
import { ICON_RULE, ICON_RULE_INSET } from './compassRules'
import { atlasSectionEyebrow } from './atlasSectionEyebrow'
import { accessDateLabel } from './atlasCourseAccess'
import type { CourseExpiryTier } from '@/data/courseExpiry'
import { STORE_URL } from './AtlasCourseCardFigmaV2'

/**
 * THE STANDING EXTENSION OFFER — a band under the course head on the
 * End-to-End Demo's Home, offering to buy more time OUTSIDE the seven-day
 * window the offer lives in today.
 *
 * ⚠ IT REPLACES THE HEAD'S BUTTON, IT DOES NOT STAND BESIDE IT (2026-12-07,
 * Jillienne: "I want the band to simply replace the logic in the course
 * head"). `atlas-extension-offer` picks between the two:
 *
 *   V1 — today. No band; the head's `onPurchaseExtension` arm draws the
 *        button, on this Home at one usable day or fewer.
 *   V2 — this band, standing from the moment the course has an access date,
 *        and the head's pre-expiry button suppressed at the call site.
 *
 * The comparison is the point: V1 offers an extension only at the very end,
 * V2 offers it all along. Both are drawn from one deadline.
 *
 * ⚠ AND IT STANDS WHEN ACCESS HAS GONE (2026-12-08, reversing the call of
 * the day before). The band used to stop at the expiry line and hand the
 * expired state back to the head's own primary button — which meant the one
 * state where buying is the only thing left to do was the one state this
 * band sat out. The head's button is suppressed in every tier now, so the
 * offer is still made exactly once; V1, which draws no band, keeps it.
 *
 * ⚠ THE BAND CARRIES THE ACCESS ROW ITSELF — 2026-12-08, Jillienne: under V2
 * the row comes out of the header area and goes in here. Not a copy of it:
 * `WhiteCourseMeta`, the same component the head draws, handed the same
 * props. That is why the old Band date toggle is gone — it drew a second,
 * lesser version of a line this now owns whole, and two switches for one line
 * is one more than the question needs.
 *
 * ⚠ SO THE HEAD MUST NOT STILL BE DRAWING IT. Each Home passes `meta`
 * conditionally: V2 hands it here and gives the head nothing. Getting that
 * half wrong puts the deadline on the screen twice, four rules in a stack,
 * and nothing errors.
 *
 * ⚠ THE CTA LEAVES THE LMS. `STORE_URL` — the storefront the card sheet's own
 * Purchase Extension already goes to, imported rather than retyped, because
 * an extension is bought there and "which page sells one" is still open in
 * the `xcel-purchase-extension` handoff.
 *
 * Anatomy is `WhatsNewUpsellBand`'s `card` variant: icon + two-line copy +
 * pill CTA, 16/24 padding — on the course head card's radius 20.
 */
export function AtlasExtensionBandAlt({
  endsOn,
  days,
  tier,
  complete = false,
  onPurchase,
}: {
  /** "Purchase an extension" — the page's own sheet (2026-12-17, Eric). Absent, the link goes nowhere, as before. */
  onPurchase?: () => void
  /** The access row's props, exactly as the course head would have had them —
   *  the band is drawing the head's row, not one of its own. */
  endsOn: Date
  days: number
  tier: CourseExpiryTier
  complete?: boolean
}) {
  /* One presentation question, read here rather than threaded through the
     page: it does not change WHEN the offer is made, only how it looks.
     Which Home draws the band at all is the call site's decision, because
     the same answer also suppresses the head's button and its access row. */
  const ground = useFeatureFlag('atlas-extension-band-style').variant ?? 'quiet'
  /* ⚠ V3 IS A TREATMENT, NOT A SECOND BAND (2026-12-08, Jillienne: "lets do
     a V3 of this banner that uses a text link style cta"). Same band, same
     deadline row, same icon — the offer stops being a button and becomes the
     end of the sentence that asks the question. Read here for the same reason
     the ground is: it changes how the offer LOOKS, not when it is made, and
     the call sites already answer the only question that is theirs (whether
     the band stands at all, which also suppresses the head's button). */
  const offer = useFeatureFlag('atlas-extension-offer').variant ?? 'v1'
  /* ⚠ THE STATE OUTRANKS THE FLAG (2026-12-08, Jillienne: "when the
     expiration is 7 days or less, I want the UI to shift completely to an
     amber themed block … when it is expired, I want the UI to shift to the
     red UI block"). Two of the four states now name their own ground, so
     `atlas-extension-band-style` is the question "what does the band look
     like while nothing is wrong" — it still answers all three ways, and only
     in the normal state does it decide anything.

     That is deliberate, not a side effect: a quiet/beige/solid switch that
     went on working at two days would let the band be chosen to look calm in
     the state the whole escalation exists for. Previewing solid at seven days
     is the thing being given up, and it is worth it. */
  const escalation = tier === 'expired' ? 'expired' : tier === 'soon' || tier === 'urgent' ? 'amber' : null
  /* ⚠ ONLY `solid` IS A DARK GROUND, and that is the only thing the rest of
     the band needs to know: it decides the icon's opacity trick and whether
     the access row flips its ink. Beige is a light ground like quiet, so it
     borrows quiet's ink wholesale and changes only what it sits on. Amber and
     red are light grounds too — and an escalated band is never solid, so the
     row never flips. */
  const solid = ground === 'solid' && !escalation
  const tone =
    escalation === 'expired'
      ? EXPIRED
      : escalation === 'amber'
        ? AMBER
        : solid
          ? SOLID
          : ground === 'beige'
            ? BEIGE
            : ground === 'beige-deep'
              ? BEIGE_DEEP
              : QUIET
  /* ⚠ V3'S LINK IS A RESTING-STATE TREATMENT, and the escalation takes it
     back. The ladder the two arms climb together is link → outline button →
     filled button: V3 starts a rung below V2 and they converge, which is what
     rising urgency is supposed to look like. Leaving V3 as a text link at two
     days would have the loudest ground in the set carrying the quietest
     offer in it — and V3's own sentence, "Need more time to complete your
     course? Purchase an extension.", is a normal-state sentence that the
     escalated copy no longer ends in. */
  const asLink = offer === 'v3' && !escalation
  /* FILLED, ONCE THERE IS NOTHING LEFT TO LOSE (the same note). Buying is no
     longer one of the things a learner could do on this page; it is the only
     one, so it stops being an outline. `cre-compass-btn-primary` is the head's
     own primary, the same pair every Begin button on this Home wears.

     ⚠ AND IT IS NOT RED, DELIBERATELY. Each skin fills this class with its
     own CTA — steel on `global`, crimson on XCEL, teal on CRE — so on the
     Home this band actually runs on, the button lands as a steel-blue fill on
     a pale red ground. That reads as the action rather than as more of the
     warning, which a red button on a red ground would not. The ground is the
     state; the button is the way out of it. Pinning it to the error ramp
     instead would also have been the one place in this file inventing a
     colour rather than taking the page's. */
  /* ⚠ THE EXPIRED SEGMENT IS ONE LINE, NOT TWO (2026-12-08, Jillienne:
     "just show the eyebrow text but update it to Your Course Access Ended
     on: mmddyyyy"). Everywhere else this column is a label over a figure,
     the way every section in the column beside it is built — because
     everywhere else there is a count to put under the date, and the row is
     what carries it.

     Expired there is no count. `WhiteCourseMeta` already drops it ("there is
     nothing left to count", 2026-10-21), so the row was reduced to a date on
     a line of its own under a label naming the same thing, and the segment
     was two lines doing one line's work. The eyebrow takes the sentence
     whole.

     ⚠ SO THE ROW IS NOT DRAWN AT ALL IN THIS STATE, which is why `label`'s
     past-tense arm ("Ended on:") is now unreachable from this band. It stays
     in `WhiteCourseMeta`: a wording arm with only a present tense would say
     "Ends on:" about a date that has gone the moment anything draws the row
     expired again, and that is a quieter failure than an unused string. */
  const expired = tier === 'expired'
  const ctaClass = escalation === 'expired'
    ? 'cre-compass-primary cre-compass-btn-primary'
    : 'cre-compass-secondary cre-atlas-home-secondary'
  return (
    <div
      style={{ ...BAND, ...tone.band }}
      data-testid="atlas-extension-band-alt"
      /* The ground ACTUALLY DRAWN, which is the flag's answer only in the
         normal state. `data-tier` beside it is what decided. */
      data-style={escalation ?? ground}
      data-tier={tier}
    >
      {/* ⚠ THE ICON IS PART OF THE STATE (2026-12-08, Jillienne: the
          "hourglass icon, when in amber style/expiring soon should update to
          the month-exclamation point icon … follow that same logic for the
          actual expired card too"). An hourglass is time passing, which is
          the right picture while there is time to pass; once the window is
          inside a week it is a flagged date, and once it is gone it is a
          date that went by. Both escalated states take the same mark — the
          ground and the row's own words already tell them apart, and a third
          icon would be a distinction carried only by a 34px glyph. */}
      {/* ICON AND DEADLINE ARE ONE AREA (2026-12-10, Eric, on the Course Access text: "move this text to the left of the
          divider on the left, making it part of the same area as the icon"). The hairline that stood between them is
          gone; the one left divides this group from the question. */}
      <div style={{ ...ICON_GROUP, ...(expired ? DEADLINE_WIDE : null) }}>
      <span
        aria-hidden
        style={{ ...ICON, ...tone.icon }}
        /* Names which mark is meant to be here, so the test that pins the
           swap reads an intention rather than a `viewBox`. It checks both:
           the attribute says which, the glyph proves it changed. */
        data-icon={escalation ? 'calendar-exclamation' : 'hourglass-clock'}
      >
        {escalation ? <CalendarExclamationThin size={34} /> : <HourglassClockThin size={34} />}
      </span>
      {/* ⚠ THE STUDY PACE CARD'S ROW, NOT A LOOKALIKE — 2026-12-08,
          Jillienne: "have the icon and the Course Access Ends UI better
          follow what we did with the steady pace UI, and then have a divider
          line on the right showing the Need more time...text". That card is
          icon, hairline, text (Figma 593:729), so the band is icon, hairline,
          deadline, hairline, question — one line, segmented, rather than a
          block of two stacked lines.

          `rule="none"` on the meta row is what makes it work: the row's own
          HORIZONTAL rule was dividing the two lines when they were stacked,
          and these vertical ones divide the segments now. Both at once would
          be a grid. */}
      {/* ⚠ THE SHAPE IS SHARED, THE COLOUR CANNOT BE. `ICON_RULE` carries
          the geometry — stretch to the row, 1px, 3 short at each end — which
          is what "the same as the steady pace UI" means and what would
          otherwise drift. Its colour is a neutral grey for a white card, and
          every one of these grounds has to answer for itself. */}
      <div style={{ ...DEADLINE, ...(expired ? DEADLINE_WIDE : null) }}>
        {/* ⚠ THE COLUMN'S OWN EYEBROW, IMPORTED (2026-12-08, Jillienne:
            "add a Course Access eyebrow style text", selecting the Course
            progress one). `atlasSectionEyebrow` is where Study pace, Course
            progress and Exam readiness all get theirs — 11 / 16.5 at 0.16em
            — so the band's label is the same label rather than a fourth
            thing that happens to measure the same today. Left, as all four
            of those are. */}
        <p style={{ ...EYEBROW, ...(expired ? EYEBROW_BOLD : null), ...tone.eyebrow }}>
          {expired ? `Your course access ended on: ${accessDateLabel(endsOn)}` : 'Course access'}
        </p>
        {expired ? null : (
        /* NOTHING BETWEEN THE EYEBROW AND THE ROW (2026-12-10, Eric, on "Course access": "remove the padding below this
           text"). The row carries 6 of vertical padding of its own, for the course head where it sits between a title
           and buttons; this takes the top 6 back here only. `WhiteCourseMeta` is shared, so it is not changed.
           The bottom 6 too, the same day (Eric, on the icon and this text: "center this area's text vertically"): left
           in, it hung empty under "Ends on:" and set the words 3 above the icon's centre. */
        <div style={{ marginTop: -6, marginBottom: -6 }}>
        <WhiteCourseMeta
          endsOn={endsOn}
          days={days}
          tier={tier}
          complete={complete}
          inverse={solid}
          rule="none"
          /* ⚠ NEUTRAL IN HERE, ALWAYS — no 13px mark, no tier ink — and
             `true` flat rather than `escalation`, because the two say the
             same thing and only one of them keeps saying it. The row tints
             and marks itself in exactly the three tiers that escalate
             (`soon`, `urgent`, `expired`); in `normal` it is already
             neutral. So the conditional would be a choice that never has two
             outcomes, and would quietly become wrong the day a tier is added
             or the escalation line moves. */
          plain
          /* "Ends on:", not "Course Access Ends:" — the eyebrow directly
             above this row already says Course Access (2026-12-08). */
          label="ends-on"
        />
        </div>
        )}
      </div>
      </div>
      {/* ⚠ THE SECOND HAIRLINE AND THE QUESTION GO TOGETHER ONCE ACCESS HAS
          ENDED (2026-12-08, Jillienne, selecting the question: "remove").
          The eyebrow above had just taken the whole sentence — "YOUR COURSE
          ACCESS ENDED ON: 05/08/2026" — and the question under the rule
          beside it said "Your course access has ended." The band was telling
          the learner the same thing twice in a row, in two type treatments.

          The RULE goes with it, and that is not a second decision: it exists
          to divide the deadline from the question about it, and with the
          question gone it would be a line between a sentence and a button.
          The expired band is icon, hairline, sentence, button — four things,
          one divider, which is what is left when the fifth leaves. */}
      {expired ? null : (
      <>
      <span aria-hidden style={{ ...ICON_RULE, ...ICON_RULE_INSET, ...RULE_GAP, ...tone.rule }} />
      <p style={{ ...TITLE, ...tone.title, ...ON_ENDS_ON_BASELINE }}>
        {QUESTIONS[tier]}
        {asLink ? (
          <>
            {' '}
            {/* The full stop sits OUTSIDE the link — the pace card's
                "customize your pace here." does the same, and a period
                inside the link reads as part of what you are clicking. */}
            {/* ⚠ STYLED AS A LINK, GOING NOWHERE FOR NOW (2026-12-15, Eric: "keep the link styling but remove the actual
                link for now"). It opened STORE_URL in a new tab; restoring it is putting back href={STORE_URL},
                target="_blank" and rel="noopener noreferrer". */}
            <a
              className="cre-atlas-band-link"
              // 2 more before it than the word space (2026-12-15, Eric: "add 2 px padding before this").
              style={{ ...INLINE_LINK, ...BAND_LINK, ...tone.link, marginLeft: 2 }}
              /* Opens the My Courses card's Course Details sheet for this course (2026-12-17, Eric). */
              {...(onPurchase
                ? {
                    href: '#',
                    role: 'button',
                    onClick: (e: MouseEvent) => {
                      e.preventDefault()
                      onPurchase()
                    },
                  }
                : null)}
              data-testid="atlas-extension-band-alt-cta"
            >
              Purchase an extension
            </a>
            .
          </>
          ) : null}
      </p>
      </>
      )}
      {/* "Purchase Extension", the course head's own label, unchanged — the
          two are the same offer and a learner comparing builds should not have
          to work out whether they are. V3 has already made the offer in the
          sentence above; a button here as well would make it twice. */}
      {asLink ? null : (
      <a
        href={STORE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={ctaClass}
        style={{ ...CTA, ...tone.cta }}
        data-testid="atlas-extension-band-alt-cta"
      >
        Purchase Extension
      </a>
      )}
    </div>
  )
}

const BAND: CSSProperties = {
  display: 'flex',
  /* ONE ROW in this copy (2026-12-10): left-aligned, the question at its own width would push the CTA onto a second
     line; held on one row, the question wraps instead and the CTA stays beside it. */
  flexWrap: 'nowrap',
  alignItems: 'center',
  // 12 — the Study Pace card's gap, since this is now its row (2026-12-08).
  gap: 12,
  /* ⚠ 31, NOT 32, AND THAT IS THE POINT (2026-12-08, Jillienne: the icon
     "should be lined up vertically in the same line" as the Study Pace and
     Course progress icons below). Those cards are inset 32 and their icons
     sit flush at the inset, so the band's icon has to start at 32 too — and
     the band carries a 1px border on EVERY ground (transparent on three of
     them, so switching grounds cannot change its height). The border is the
     other pixel. At 24 the icon stood 7px left of the column below it, which
     is the kind of gap that reads as a mistake rather than a margin. */
  /* 32 ON THE PADDING ITSELF in this copy (2026-12-10, Eric, on the band: "I want this to have 32 pixel left and right
     padding"). The 31 + 1 above put the icon at 32 already, but the padding read 31; here the transparent border is
     gone and the padding carries all 32, with 17 top and bottom so the band stays the same height. */
  padding: '17px 32px',
  /* ⚠ TRANSPARENT, AND IT HAS TO EXIST. Quiet carried a visible outline
     until 2026-12-08 ("remove the outline stroke"), and with it gone no
     ground draws an edge — but the border cannot simply go, because it is
     the 32nd pixel of the 31 + 1 inset that lines the icon up with the cards
     below. Delete it and every ground loses a pixel and the column breaks.
     Here rather than per ground now that all three agree. */
  border: 'none',
  /* The course head card's OWN radius, the variable it reads (2026-12-10, Eric: "this should also have the same corner
     radius as the title card"). The original hard-codes 20, and the head reads `--atlas-card-radius`, which is 16
     here — so the two had drifted apart. */
  /* LEFT-JUSTIFIED, 16 CORNERS, 32 IN (2026-12-10, Eric: "all instances of this banner should have corners that are 16 pixel radius. They should all be left justified with 32 pixels of padding on the left side"). */
  borderRadius: 16,
}

/* 34 and the THIN cut — the Study Pace card's gauge exactly (2026-12-08,
   Jillienne: "same weight and style as the other icons below"). It was the
   Light cut at 30, which next to a column of Thin 34s read as a heavier
   family rather than a smaller one. */
/* The eyebrow over the deadline it names. `alignSelf: 'stretch'` is the
   column's, and here would stretch this segment to the band's full height. */
const EYEBROW: CSSProperties = { ...atlasSectionEyebrow('left'), alignSelf: 'auto' }

/* ⚠ THE EXPIRED ONE ALONE (2026-12-08, Jillienne, selecting it: "make this
   a bold"). In every other state this is a LABEL — "Course access" over the
   date it names — and it is 400 because the four eyebrows down the column
   beside it are, and a label that outweighs its own figure reads as the
   wrong thing being emphasised.

   Expired it is not a label. It is the whole of what the segment says, with
   nothing under it, and at 400 the one sentence carrying the state was the
   lightest thing in the loudest band on the page. The style stays the
   eyebrow's — same size, same tracking, same uppercase, so it still belongs
   to that family; only the weight moves. */
const EYEBROW_BOLD: CSSProperties = { fontWeight: 700 }

/* The deadline segment: its label over its figure, the way every section in
   the column beside it is built. `flex: none` so it keeps its content width
   — the row inside is `nowrap`, and the question is the segment that gives
   way. */
const DEADLINE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  flex: 'none',
}

/* ⚠ AND IT IS THE SEGMENT THAT GIVES WAY ONCE THE QUESTION IS GONE
   (2026-12-08). `TITLE` carries `flex: 1 1 0%` and is what pushes the CTA to
   the right-hand edge; remove it in the expired state and the button walks
   back up the band to sit against the sentence. The deadline takes the basis
   over — 0%, not `auto`, for the reason written on `TITLE`: on `auto` this
   segment claims its own max-content width while the line is being filled,
   which is how the CTA ended up on a second row the last time. */
/* LEFT-JUSTIFIED, 16 CORNERS, 32 IN (2026-12-10, Eric: "all instances of this banner should have corners that are 16 pixel radius. They should all be left justified with 32 pixels of padding on the left side"). */
const DEADLINE_WIDE: CSSProperties = { minWidth: 0 }
/* ⚠ MORE AIR AFTER EACH DIVIDER THAN BEFORE IT (2026-12-08, Jillienne,
   selecting the first rule: "add a bit more padding to the right of the
   dividers in this section"). The band's `gap` is 12 and sets both sides, so
   on its own each rule sat equidistant between the thing it closes and the
   thing it opens — which reads as a column of three loose items rather than
   as two groups with a line between them. 8 more on the right makes the rule
   belong to what precedes it.

   ⚠ LOCAL, NOT ON `ICON_RULE`. That constant is the Study pace card's
   geometry, shared so the two cannot drift; the spacing around it is this
   band's own layout and the pace card has never asked for it. */
/* 32 EITHER SIDE OF A DIVIDER (2026-12-10, Eric: "make the padding on the left and right of the dividers 32 pixels") —
   20 of margin plus the band's 12 of gap. Was 8 on the right only. */
const RULE_GAP: CSSProperties = { marginLeft: 20, marginRight: 20 }

/* The icon and the Course Access text as one area (2026-12-10): the band's own 12 between them, centred together. */
const ICON_GROUP: CSSProperties = { display: 'flex', alignItems: 'center', gap: 12, flex: 'none', alignSelf: 'center' }

/* THE QUESTION ON "ENDS ON:"'S BASELINE (2026-12-10, Eric: "make sure this text is on the same baseline as the ends on:
   text to its left"). `last baseline` on both this and `ICON_GROUP` puts the two in one baseline group, so the
   question's last line sits on the same baseline as the group's last line, "Ends on: …". The icon, the divider and the
   CTA keep the band's own centring.
   CENTRED INSTEAD, the same day (Eric, on the question: "center text vertically") — on "Ends on:"'s baseline the
   one-line question sat at the band's bottom; now it and the icon group both centre in the band, like the divider. */
const ON_ENDS_ON_BASELINE: CSSProperties = {
  alignSelf: 'center',
  /* 32 to the CTA, as on every other side (2026-12-10, Eric: "make the left and right pattern 32 pixels"): the band
     is 32 in from its edges and 32 either side of the divider, and this was the band's 12 gap. 20 more makes 32. */
  marginRight: 20,
  /* LEFT-ALIGNED (2026-12-10, Eric, on the band: "left align the content in here"). `TITLE`'s `flex: 1 1 0%` stretched
     the question across the band and pushed the CTA to the right-hand edge; at its own width the question and the CTA
     follow the divider, 32 apart, and the space is left over at the right. */
  flex: '0 1 auto',
}

const ICON: CSSProperties = {
  flexShrink: 0,
  display: 'grid',
  placeItems: 'center',
}

/**
 * THE QUESTION, PER STATE — 2026-12-08, Jillienne: "work on the different
 * variants possible for expired, expiring soon etc."
 *
 * ⚠ ONE QUESTION PER TIER, SHARED BY BOTH ARMS. V2 and V3 ask the same thing
 * and differ only in how the offer is made ("Yes, match them", the same day):
 * a clause that moves between the two is a difference nobody chose, it just
 * reads as one of them being out of date. One table, both arms, so the next
 * rewording cannot land on one of them.
 *
 * ⚠ THE ROW ABOVE ALREADY ESCALATES; THIS IS THE SENTENCE CATCHING UP. The
 * deadline goes amber at seven usable days and red at two, and until today
 * the question under it said the same mild thing in all four states — so the
 * band shouted and murmured at once. The wording steps with it.
 *
 * ⚠ AND IT OVERRIDES THE BRIEF'S "do not reword", knowingly, as the shared
 * question already did: that instruction was written when the band was one
 * design with one line of copy.
 *
 * FIRST PASS, DELIBERATELY PLAIN. These four are a starting point to react
 * to, not a decided voice — the escalation is the thing being proposed, and
 * which words carry it is the open question.
 */
const QUESTIONS: Record<CourseExpiryTier, string> = {
  normal: 'Need more time to complete your course?',
  soon: 'Running out of time to complete your course?',
  urgent: 'Your course access is about to end.',
  /* ⚠ PAST TENSE, AND NO QUESTION MARK. Asking someone whether they need
     more time once their access has gone is asking about something that has
     already happened to them. The offer is still the same offer. */
  expired: 'Your course access has ended.',
}

const TITLE: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  /* 11 — 2026-12-08, Jillienne: "have the font sizes match the same as the
     course acess ends font size". The access row is 11, so the question is
     11, and the band now sets ONE size for everything in it.

     It went 16 → 14 ("normal body text size") → 11 within the day, and the
     reason it kept moving is that the band is not body copy: it is a strip
     of two short lines, and the only scale it has to agree with is the row
     directly above the question. `INLINE_LINK` is `font: inherit`, so V3's
     offer follows this down without a second number to keep in step. */
  fontSize: 11,
  /* ⚠ BASIS 0, NOT `auto`, AND `minWidth: 0` WITH IT. The question is the
     only segment that CAN give way — the icon and the hairlines are fixed,
     the deadline is `nowrap`, and V2's button is a button — so it has to be
     the one that yields. On `flex: 1 1 auto` it instead claimed its whole
     max-content width while the line was being filled, which put the row 8px
     over on a 798-wide band and threw the BUTTON onto a second line, left
     aligned under the icon, 112px tall. Eight pixels: wide enough to miss at
     one window size and find at another. */
  flex: '1 1 0%',
  minWidth: 0,
  /* 500 — 2026-12-08, Jillienne: "reduce weight, doesnt need to be bold". It
     was 800, inherited from `WhatsNewUpsellBand`, whose title is a PITCH that
     has to carry the band on its own. This one is a question with the access
     row and the CTA under it, and at 800 it was competing with the course
     title two rules above rather than answering it. */
  fontWeight: 500,
  lineHeight: 1.3,
}

/* ⚠ THE INK IS SET PER GROUND, NOT HERE — the light arms take
   `--color-text-secondary` (2026-12-08, Jillienne, selecting the question and
   a Journey row's "Certification Exam" together: "font color should match the
   font color used here"), which is the third step down the Home's own ladder:
   the course title, the step headings, then the rows a learner has not reached
   yet. The question belongs on that step — it is an aside under the deadline,
   not an announcement. It was the page HEADING ink, which is the course
   title's, so it arrived a full step too loud.
   Solid keeps `--color-text-inverse`: Neutral 600 on CTA 700 is not a quieter
   question, it is an unreadable one. */

/* ⚠ THE COURSE HEAD'S OWN BUTTON — 2026-12-08, Jillienne: "this cta should
   match the same size and styling as the ctas in the main header component".
   `HEADER_BUTTON`, imported rather than approximated, so the band's offer and
   the head's cannot end up two sizes of the same thing. It was 14px/800 at
   10 / 22 on a `radius-md`, which read a size larger than everything it sat
   under. Only the colours are the band's, and they have to be: each arm's
   ground decides what can be seen on it.

   `textDecoration` because this one is an anchor — it leaves for the store,
   where the head's are buttons wired to nothing.

   ⚠ AND THE HEAD'S OWN CLASSES, NOT HAND-ROLLED COLOURS (2026-12-08,
   Jillienne: "hovering over this should not change the size, and also there
   should be no white background of the button"). Both were the same mistake.

   `.cre-compass-secondary` is already `background: transparent` with the
   head's ink and border and an 8%-tint hover; this painted Neutral 50 over
   the ground instead and gave itself no hover at all. And the SIZE JUMP was
   never ours: the app-wide text-link rule (tokens.css, Eric 2026-11-18, "do
   not underline text links, increase the weight 1 level on hover") steps
   `a:not([class])` from inline 700 to 800, and `:not([class])` is its whole
   test for "this anchor is a text link". A classless button-shaped anchor is
   the one thing that rule cannot tell apart from a link — so it bolded, and a
   `nowrap` button whose width is its text grew. The head's buttons were never
   caught because they are `<button>`. Wearing the class is the fix for both
   at once, and it is also what "match the ctas in the main header component"
   meant: the colours now track the brand the way the head's do rather than
   agreeing with it only on XCEL, where `--color-atlas-cta` and the secondary
   ink happen to be the same steel. */
const CTA: CSSProperties = {
  ...HEADER_BUTTON,
  textDecoration: 'none',
}

/* ⚠ THE INLINE UNDERLINE HAS TO GO, AND THAT IS THE WHOLE FIX — 2026-12-08,
   Jillienne: "hovering over this link should darken the blue and have an
   underline effect, not get larger".

   `INLINE_LINK` declares `textDecoration: 'underline'` for one reason: it is
   the selector the app-wide block matches on to step a link's WEIGHT by 100
   on hover. That is what made this one grow — 700 to 800 on a line whose
   width is its text. Taking the declaration away takes the link out of that
   rule, and `.cre-atlas-band-link` puts back the behaviour she actually
   wants, which is the one the transcript links have had since 2026-12-01:
   ink a step darker, an underline, nothing moving.

   Both halves are needed. The class alone still leaves the inline underline
   in the style attribute, and the weight step would go on firing. */
const BAND_LINK: CSSProperties = {
  textDecoration: 'none',
  /* And the offset is the CLASS'S, not `INLINE_LINK`'s 2 — the shared rule
     sets 3 so the line does not cut the descenders, and an inline 2 would
     quietly win and leave this link underlined a pixel tighter than the
     transcript ones it is meant to match. `undefined` rather than 3: React
     omits the property, so there is one number, in the rule. */
  textUnderlineOffset: undefined,
}

/* QUIET — the band belongs to the page: the emphasis fill on a hairline, the
   page's own heading and body ink, and the CTA in Atlas's crimson on white. */
const QUIET = {
  band: { background: 'var(--color-emphasis-fill)' },
  icon: { color: 'var(--color-atlas-cta)' },
  title: { color: 'var(--color-text-secondary)' },
  cta: {},
  link: {},
  eyebrow: {},
  /* The page's card border, not `ICON_RULE`'s default: `--color-border-subtle`
     is a neutral grey built for white, and on the emphasis fill it is barely
     a line. This was also the band's own outline until that was removed
     (2026-12-08) — the inner rules keep the colour, which is now the only
     place on the quiet arm that line survives. */
  rule: { background: 'var(--color-compass-page-card-border)' },
} satisfies Record<string, CSSProperties>

/* BEIGE — Tan 100 (249 248 246), the Course progress PANEL's own fill.
 *
 * ⚠ 2026-12-08, Jillienne, on the deep band: "this beige should be the
   lighter beige". It carried `--color-atlas-nav-rule` (224 219 205), the
   Course progress dial's own track, asked for that morning as "the darker
   beige color used in the progress" — that arm is not gone, it has moved to
   `BEIGE_DEEP` below so the two can be put side by side on the bar rather
   than one replacing the other in the file.

   ⚠ THIS IS THE BEIGE THAT WAS DROPPED THIS MORNING, PUT BACK ON PURPOSE
   ("try Tan 100", same day). It was the first one built, and it went
   because against a 251 251 251 page it read as a faintly warm white — next
   to quiet it was mostly the absence of quiet's blue rather than a beige of
   its own. That objection has not stopped being true; it has been
   overruled, and it was overruled with the deep arm on the bar beside it,
   which is the comparison it lost the first time without.

   Tan 200 (240 238 233) was the middle step, and it held this arm for about
   an hour between the two. If the band ever needs to be warmer than this
   without going all the way to the dial's track, that is the value — it
   wants no other change, the rule included.

   A light ground, so quiet's ink. No hairline (2026-12-08, "drop the
   hairline"): the panel it belongs beside has no edge either. Transparent
   rather than `none`, as on the solid arm — quiet's 1px border is part of
   the band's height, and a ground measuring a pixel shorter than the others
   would move the page when you switch between them. */
const BEIGE = {
  band: { background: 'var(--color-atlas-tan-100)' },
  icon: { color: 'var(--color-atlas-cta)' },
  title: { color: 'var(--color-text-secondary)' },
  cta: {},
  link: {},
  eyebrow: {},
  /* ⚠ A WARM LINE ON A WARM GROUND, and two steps shallower than the deep
     arm's. `ICON_RULE`'s `--color-border-subtle` is a cool grey built for
     white and reads as nothing on either tan. Tan 500 on this ground would
     be a hard line on the quietest band in the set — the same ink over
     twice the distance — so the rule moves with the ground: Tan 300 here,
     Tan 500 there, each about 25 units down from what it sits on. */
  rule: { background: 'var(--color-atlas-tan-300)' },
} satisfies Record<string, CSSProperties>

/* BEIGE (DEEP) — "the darker beige color used in the progress" (2026-12-08,
   Jillienne, pointing at the Course progress dial). That is
   `--color-atlas-nav-rule`, the dial's own track, used here as a GROUND,
   which the token's name does not suggest — so: it is this token and not a
   fill-ramp step because the ask was to match a colour on screen, and this
   is the colour on screen. `--color-atlas-tan-300` is a near-twin (225 221
   210 against 224 219 205) and would read tidier, but near-twin is exactly
   what "matches the progress" rules out.

   ⚠ AND IT WAS ON THE BAR WITHOUT BEING WIRED. `beige-deep` has been a
   variant of `atlas-extension-band-style` since the two beiges were first
   drawn; when the lighter one was dropped that morning the deep colour took
   over the `beige` key and this arm was left pointing at nothing, so picking
   it on the design bar drew the QUIET band — a control that silently does
   something other than what it says. Both arms are real now. */
const BEIGE_DEEP = {
  ...BEIGE,
  band: { background: 'var(--color-atlas-nav-rule)' },
  rule: { background: 'var(--color-atlas-tan-500)' },
} satisfies Record<string, CSSProperties>

/* SOLID — the band is its own object: the upsell band's plum ground, white
   copy, and the outline CTA that treatment already uses. The icon at 55%
   white is `WhatsNewUpsellBand`'s own, for the same reason — a soft
   affordance on the ground rather than a hard tile. */
const SOLID = {
  band: { background: 'var(--color-cta-700)' },
  icon: { color: 'rgb(255 255 255 / 0.55)' },
  title: { color: 'var(--color-text-inverse)' },
  /* `INLINE_LINK`'s steel is a light-page colour; on CTA 700 the offer would
     be the least readable thing in the band. */
  link: {
    color: 'var(--color-text-inverse)',
    /* ⚠ AND THE HOVER INK WITH IT. `.cre-atlas-band-link` darkens to
       Primary 700 on hover, which on this ground is nearly black on blue —
       the link would vanish at the moment it is being pointed at. White, and
       the underline does the work. */
    '--cre-link-hover-ink': 'var(--color-text-inverse)',
  } as CSSProperties,
  /* `--color-border-subtle` is a light-page hairline; on CTA 700 it is not
     a quieter rule, it is no rule at all. The same translucent white the
     access row's own rules use on this ground. */
  rule: { background: 'rgb(255 255 255 / 0.3)' },
  /* The eyebrow's `--color-compass-page-eyebrow` is a mid grey for a light
     card; on CTA 700 it is the first thing to disappear. */
  eyebrow: { color: 'rgb(255 255 255 / 0.7)' },
  /* ⚠ THE VARIABLE, NOT THE THREE PROPERTIES. `.cre-atlas-home-secondary`
     reads `--color-atlas-home-secondary-ink` for its ink, its border and the
     8% tint it mixes for hover, and it sets `border-color` with `!important`
     — so an inline border on a dark ground would lose, and the hover would
     go on mixing the light-ground steel into a tint that cannot be seen.
     Repointing the variable moves all three together, through the channel
     each brand's skin already uses. */
  cta: { '--color-atlas-home-secondary-ink': 'var(--color-text-inverse)' } as CSSProperties,
} satisfies Record<string, CSSProperties>

/* AMBER — seven usable days or fewer (2026-12-08, Jillienne: "when the
   expiration is 7 days or less, I want the UI to shift completely to an amber
   themed block with a secondary style cta"). `soon` AND `urgent` both, since
   urgent is the last two days of the same seven: the row inside goes from
   amber to red on its own at two, which is the escalation that still has
   somewhere to go once the band has changed colour. One more ground for the
   last two days would have spent the red before the state that needs it.

   Warning 100 ground, 300 rules, 700 icon — one ramp, three steps.

   ⚠ AND THE TEXT IS NOT ON IT (2026-12-08, Jillienne, selecting the
   eyebrow, the row's label and the question together: "keep this text the
   black font from normal variant"). The first pass tinted every element in
   the band, ink included, on the reasoning that the block should read as one
   temperature. What it actually read as was a brown band: at 11px a warm
   dark ink is not a quieter black, it is a different typeface's worth of
   difference, and the three things a learner is here to READ — the label,
   the date, the question — were the three hardest to.

   So the ground, the icon and the rules carry the state, and the words stay
   the words. That is also why the row goes in `plain` (see the call site):
   it keeps a tier ink of its own in the head, and inside this block it
   would be the fourth telling of a fact the ground has already told.

   ⚠ AND THE CONTRAST HOLDS HERE. The normal inks are #666 for the question
   and Neutral 700 for the row's label; on Warning 100 those are 4.7:1 and
   5.0:1, comfortably over AA for 11px. They were under it on the red ground
   this arm's twin used to carry — see the note below, which is why that
   ground is no longer red.

   ⚠ THE CTA KEEPS ITS BRAND INK. The ground, the icon and the rules are
   tinted; the button is not, because an amber outline button on an amber
   ground stops reading as something to press and starts reading as part of
   the warning. It is the same offer as the quiet state's, and it should
   look like it. */
const AMBER = {
  band: { background: 'var(--color-warning-100)' },
  icon: { color: 'var(--color-warning-700)' },
  title: { color: 'var(--color-text-secondary)' },
  cta: {},
  link: {},
  eyebrow: {},
  rule: { background: 'var(--color-warning-300)' },
} satisfies Record<string, CSSProperties>

/* EXPIRED — access has gone. The CTA becomes the head's own filled primary
   (see `ctaClass`), and the icon and rules take the error ramp at the same
   two steps amber takes the warning ramp.

   ⚠ THE GROUND IS THE COURSE CARD'S, NOT THE RAMP'S (2026-12-08, Jillienne:
   "change this to the gray background color used in expired course cards").
   It was Error 100 for about an hour, from "when it is expired, i wnat the
   ui to shift to the red ui block, with a primary cta button" — and with
   the text held at the normal variant's inks the same morning, a saturated
   tint under black copy was a lot of red for a band that no longer shouts
   in words. `--color-primary-100` is what `WHITE_COURSE_HEAD` is drawn on,
   named rather than matched: the band and the card under it are then one
   material, which is the whole of what she asked for.

   ⚠ NOT `--color-atlas-tan-100`, WHICH WAS TRIED FIRST and is the other
   reading of "the gray used in expired course cards" — the ground the Jill
   Homes give the HEAD when access has gone (2026-10-20, "a lighter gray
   style"). At 249 248 246 on a white page it is not a grey band, it is no
   band: the icon and the button float. That is the same failure the lighter
   beige arm was dropped for this morning, and it is why the card's own fill
   is the right one even though the tan is the one with "expired" in its
   history.

   ⚠ AND THE CONTRAST QUESTION GOES WITH THE RED. Nothing but the bold
   eyebrow is drawn on this ground now, and the two inks that were marginal
   on Error 100 are not on this one. */
const EXPIRED = {
  band: { background: 'var(--color-primary-100)' },
  icon: { color: 'var(--color-error-600)' },
  title: { color: 'var(--color-text-secondary)' },
  /* The primary class carries its own fill, border and ink — nothing to
     repoint, unlike the secondary arms, which are outlines that have to be
     told what colour to be. */
  cta: {},
  link: {},
  eyebrow: {},
  rule: { background: 'var(--color-error-300)' },
} satisfies Record<string, CSSProperties>
