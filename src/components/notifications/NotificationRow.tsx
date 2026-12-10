import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { ALERT_TONES } from '@/components/ui/alertTones'
import { formatAge, type Notification } from '@/data/notificationsFixtures'

/**
 * One notification, in the bell's panel AND on the full-list page.
 *
 * Extracted the moment the second surface existed. The alternative — a
 * lookalike row on the page — is the fork this repo keeps paying for, and the
 * lesson is already written down twice: the Jump Back In card's rows became
 * the Study Plan's real `TaskRow` rather than something that merely matched
 * the visual language, and `studyStatusColors` moved so two calendars could
 * not colour a day differently. One component, two widths.
 */
export function NotificationRow({
  notification: n,
  onOpen,
  /** Roomier padding for the full-list page, which is not 380px wide. */
  size = 'compact',
}: {
  notification: Notification
  onOpen: () => void
  size?: 'compact' | 'full'
}) {
  /* THE ROW'S SECONDARY TYPE (2026-12-04) — the body AND its action link.
     See `rowBodySmallStyle` below for the numbers and the reasoning. Read
     here rather than at the three call sites because it is one type scale,
     not a per-surface decision: the whole point of this component is that the
     bell and the full page cannot drift.

     ⚠ THE KEY WAS `notification-body-type` FOR ONE DAY, while the change was
     the body alone. It covers the action link too now, and a key that names
     half of what it does is how a flag review ends up surprised. */
  const actionStyle = rowActionSmallStyle

  /* THE PANEL'S BODY IS ONE LINE (2026-12-04) — see `rowBodyClampStyle`.
     ⚠ COMPACT ONLY, AND THIS IS THE ONE PLACE `size` CHANGES WHAT IS SAID
     rather than how much room it is said in. Everywhere else the prop is
     padding; here it decides whether the body is whole, because the bell
     previews a feed and the page IS the feed. The flag is still read inside
     this component, so the two surfaces cannot be made to differ by a call
     site — only by which surface a row is drawn on. */
  const clamped = size === 'compact'
  const bodyStyle = {
    ...rowBodySmallStyle,
    ...(clamped ? rowBodyClampStyle : null),
  }
  const tone = ALERT_TONES[n.tone]
  const ToneIcon = tone.Icon
  // The tone word and the unread word are BOTH in the label. Neither is
  // carried by colour alone — the same rule the week strip's day cells follow.
  const label = `${tone.label}: ${n.title}. ${formatAge(n.hoursAgo)}.${
    n.read ? '' : ' Unread.'
  }`

  const inner = (
    <>
      {/* Unread rail. The design's 8px top border does not survive being
          stacked eight deep — it turns the list into a barcode. It becomes a
          3px LEADING rail here, which is the same "this row's tone, at the
          card's edge" idea rotated to suit a list. */}
      <span
        aria-hidden
        style={{ ...railStyle, background: n.read ? 'transparent' : tone.border }}
      />
      <span aria-hidden style={{ ...rowIconStyle, color: tone.icon }}>
        <ToneIcon size={18} aria-hidden />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={rowTopLineStyle}>
          <span style={{ ...rowTitleStyle, fontWeight: n.read ? 600 : 700 }}>{n.title}</span>
          <span style={rowAgeStyle}>{formatAge(n.hoursAgo)}</span>
        </span>
        {n.from && <span style={rowFromStyle}>{n.from}</span>}
        <span style={bodyStyle}>{n.body}</span>
        {n.actionLabel && (
          <span className="cre-alert-action" style={actionStyle}>
            {n.actionLabel} →
          </span>
        )}
      </span>
    </>
  )

  const style: CSSProperties = {
    ...rowStyle,
    ...(size === 'full' ? fullRowStyle : null),
    background: n.read ? 'transparent' : 'var(--color-neutral-extra-light)',
  }

  // A notification with somewhere to go is a link; one without is a button
  // that only marks itself read. Rendering the second as an <a href="#"> is
  // what puts dead links in a menu.
  return n.href ? (
    <Link
      to={n.href}
      onClick={onOpen}
      className="cre-notification-row"
      aria-label={label}
      style={style}
    >
      {inner}
    </Link>
  ) : (
    <button
      type="button"
      onClick={onOpen}
      className="cre-notification-row"
      aria-label={label}
      style={{
        ...style,
        width: '100%',
        textAlign: 'left',
        /* ⚠ THREE SIDES, NOT `border: 'none'` (2026-12-10, Eric, on the row under one of these: "make sure this has the
           same one pixel rule above it as it does below it"). The shorthand cleared the button's chrome and took the row's
           own bottom rule with it, so a row with no link drew no line under itself while every link row did. Restating
           `borderBottom` after it does not work: the key is already in `style` from `rowStyle`, so it keeps that earlier
           place in the object and the shorthand still lands last. */
        borderTop: 'none',
        borderLeft: 'none',
        borderRight: 'none',
        font: 'inherit',
        cursor: 'pointer',
      }}
    >
      {inner}
    </button>
  )
}

/* ─── styles ──────────────────────────────────────────────────────── */

const rowStyle: CSSProperties = {
  position: 'relative',
  display: 'flex',
  gap: 10,
  alignItems: 'flex-start',
  /* The Notifications page's padding in the bell's panel too (2026-12-10, Eric: "make the left right top and bottom
     padding in these rows match the pattern of the rows on the Notification page"). Was 12 16 12 19; the left is the
     3px rail plus 20, as on the page. Then 8 more on the right (Eric, the same day: "add eight more pixels of padding
     to the right side of the rows"), so 28 — the bell's panel only; the page's rows keep `fullRowStyle`'s 20. */
  padding: '16px 28px 16px 23px',
  borderBottom: '1px solid var(--color-border-subtle)',
  textDecoration: 'none',
  color: 'inherit',
}

const fullRowStyle: CSSProperties = {
  gap: 12,
  padding: '16px 20px 16px 23px',
}

const railStyle: CSSProperties = {
  position: 'absolute',
  left: 0,
  top: 0,
  bottom: 0,
  width: 3,
}

const rowIconStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  flexShrink: 0,
  marginTop: 2,
}

const rowTopLineStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'baseline',
  justifyContent: 'space-between',
  gap: 8,
}

const rowTitleStyle: CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  lineHeight: '20px',
  color: 'var(--color-text-primary)',
  minWidth: 0,
}

const rowAgeStyle: CSSProperties = {
  flexShrink: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 12,
  fontWeight: 600,
  color: 'var(--color-text-tertiary)',
  whiteSpace: 'nowrap',
}

const rowFromStyle: CSSProperties = {
  display: 'block',
  marginTop: 2,
  fontFamily: 'var(--font-body)',
  fontSize: 12,
  fontWeight: 600,
  color: 'var(--color-text-secondary)',
}

/** Main's body type, and the flag's off arm. */
const rowBodyStyle: CSSProperties = {
  display: 'block',
  marginTop: 2,
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  lineHeight: '19px',
  color: 'var(--color-text-secondary)',
}

/**
 * THE SMALLER BODY — 2026-12-04, Jillienne, reading the bell: "reduce the
 * font size for the subtext under each notification".
 *
 * ⚠ 12, NOT 12.5 OR 11, BECAUSE 12 IS ALREADY IN THIS ROW. The age stamp and
 * the `from` line both sit at 12, so this adds no step to the scale — it
 * moves the body onto one the row already uses, and takes the title-to-body
 * gap from 1px to 2px, which is a hierarchy rather than a wobble.
 *
 * The line height follows at 17 (a hair under 1.45, the ratio 13/19 was). A
 * body that shrinks while its leading stays put reads looser, not smaller,
 * which is the usual way this change goes wrong.
 *
 * ⚠ THE ACTION LINK CAME WITH IT, a few hours later and on the same ask. It
 * sat at 13 for one build, which left the row's one affordance LARGER than
 * the body above it — defensible on the reading that a CTA may outrank its
 * own explanation, and wrong in the event: it read bottom-heavy. At 12 the
 * link is told apart by WEIGHT and COLOUR (600, the action token) rather than
 * by size, which is the distinction that survives being scanned eight rows
 * deep. See `rowActionSmallStyle`.
 */
const rowBodySmallStyle: CSSProperties = {
  ...rowBodyStyle,
  fontSize: 12,
  lineHeight: '17px',
}

/**
 * ONE LINE IN THE PANEL — 2026-12-04, Jillienne: “clamp it”.
 *
 * The cap took the bell to five rows and five of these rows is 536px, because
 * a row is ~107: a title that can wrap, two or three lines of body, and an
 * action link. On a build where the Atlas header sits part-way down the page
 * that still does not fit, so the cap bought a shorter list and not a list you
 * can see. One line takes the row to about 85 and five to ~430, which fits in
 * a window the panel can actually open in.
 *
 * ⚠ WHAT IS LOST, SAID PLAINLY. “Chapters 6 and 7 were due Friday. Your plan
 * still gets you to exam day if you clear them this week” becomes the first
 * sentence and an ellipsis. That is a real cost and it is paid knowingly: the
 * TITLE carries the event, the body carries the detail, and a preview that
 * shows every row's detail shows four rows. The full page keeps the whole
 * body, which is what `size: 'full'` has been for since the row was extracted
 * and the first thing it has done with it.
 *
 * ⚠ `-webkit-line-clamp`, NOT `nowrap` + `text-overflow`. Both give one line;
 * the second cuts mid-word, which at this width lands inside a word most of
 * the time. The clamp breaks at the last word that fits. It is prefixed and
 * universally supported — the prefix is the spelling, not an experiment.
 */
const COMPACT_BODY_LINES = 1

const rowBodyClampStyle: CSSProperties = {
  display: '-webkit-box',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: COMPACT_BODY_LINES,
  overflow: 'hidden',
}

/** Main's action type, and the flag's off arm. */
const rowActionStyle: CSSProperties = {
  display: 'inline-block',
  marginTop: 6,
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  fontWeight: 600,
  // Colour comes from `.cre-alert-action` — it has to change with the theme.
}

/**
 * The action link at the body's size — 2026-12-04, the follow-on ask.
 *
 * ⚠ NO LINE HEIGHT, as on the off arm. The link is one line and it inherits
 * a 1.5 ratio, so pinning one here would only create a number to keep in step
 * with `fontSize`. The body pins its own BECAUSE it wraps.
 *
 * The weight stays 600 and the colour stays the action token, so the link is
 * still the loudest thing under the title — by contrast rather than by scale,
 * which is what a row read eight deep in a 380px panel can actually carry.
 *
 * ⚠ THE PANEL'S OWN CONTROLS KEEP 13 and are not this style's business:
 * "Mark all read" and "View all" share the `.cre-alert-action` class but live
 * OUTSIDE any row, in `AtlasNotificationsMenu`. They outrank the rows by one
 * step now, which is the right way round — they act on the whole list. A
 * later change that unifies the class across both would flatten that, so the
 * test scopes its query to `.cre-notification-row .cre-alert-action`.
 */
const rowActionSmallStyle: CSSProperties = {
  ...rowActionStyle,
  fontSize: 12,
}
