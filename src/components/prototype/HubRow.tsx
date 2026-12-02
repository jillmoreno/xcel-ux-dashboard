import { useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRightFromSquare, ChevronRight } from '@/icons'
import { ActionMenu, type ActionMenuItem } from '@/components/ui/ActionMenu'
import {
  HUB_CHEVRON_W,
  HUB_KEBAB_W,
  hubBlurbStyle,
  hubBodyStyle,
  hubCaptionStyle,
  hubIconTagStyle,
  hubNameStyle,
  hubRowLinkStyle,
  hubRowWrapStyle,
  hubTagAreaStyle,
  hubTagStackStyle,
  hubTagStyle,
  hubTitleRowStyle,
} from './hubRowStyles'

/**
 * THE HUB ROW — every section's row (2026-11-01).
 *
 * One card: [thumbnail] [title · description · caption] [a stack of up to
 * three outlined tags · an optional status column] [chevron] and, outside
 * the clickable part, the kebab. It is the Prototypes rows' anatomy, lifted
 * out of `ProjectRow` so the other seven sections can wear it rather than
 * approximate it — Jillienne, 2026-11-01: "Thumbnail, title, short
 * description, and the 3 tags on the right - with the ellipsis for
 * additional actions. I want ALL of the pages to follow this similar UI."
 *
 * It is PRESENTATION ONLY. What the three tags say, what the thumbnail is,
 * what the kebab offers — those are the section's facts, and each caller
 * decides them (`ProjectRow` for the feature rows, `LinksPanel` for the four
 * boards, and so on). What this component owns is that the facts land in
 * the same places at the same sizes on every page.
 *
 * ── Three ways a row opens ───────────────────────────────────────────────
 *   `href`                a real link — a `<Link>` for a path on this site,
 *                         an `<a target=_blank>` when `external`. With
 *                         `onOpen` beside it a PLAIN click is intercepted
 *                         (the in-frame gateway) and a modified click still
 *                         gets the real page in a new tab.
 *   `onOpen` alone        a `<button>` — a row that opens a sheet.
 *   neither               inert: drawn, not linked. A `placeholder` is the
 *                         dimmed form of this, with `aria-disabled`.
 *
 * ── Alignment is the whole point ─────────────────────────────────────────
 * The tag column is a fixed width, the status column is present on every
 * row of a section that has one, a row with no chevron keeps the chevron's
 * width, and a row with no kebab keeps the kebab's. Everything lines up
 * down the list whatever any one row carries.
 */

export type HubRowTag = {
  key: string
  text: ReactNode
  icon?: ReactNode
  /** Read aloud before the text, never shown — "Owner: " before a name. */
  srPrefix?: string
  /** Overrides on the outlined tag — a hue for a product, a status colour. */
  style?: CSSProperties
  title?: string
}

/** The secondary control a row can carry beside its chevron — the Design
 *  board's "View Design" (2026-12-01).
 *
 *  An `<a>`, not a button with a handler: it opens an address, so it should
 *  middle-click, cmd-click and "copy link address" like every other link on
 *  the page. It is rendered OUTSIDE the card's own anchor (see `tail`), so it
 *  needs no `stopPropagation` — the click never reaches the card, because the
 *  card is not its ancestor.
 *
 *  Quieter than the board's primary Add button and louder than the kebab:
 *  bordered, card-coloured, the row's own type size. */
export function HubRowTrailingButton({
  href,
  text,
  label,
}: {
  href: string
  text: string
  /** The accessible name — "View Design for <row title>", so a screen-reader
   *  user running the links list hears which row each one belongs to. */
  label: string
}) {
  const [over, setOver] = useState(false)
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      onMouseEnter={() => setOver(true)}
      onMouseLeave={() => setOver(false)}
      style={{
        flex: 'none',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        font: 'inherit',
        fontSize: 12,
        fontWeight: 600,
        padding: '5px 10px',
        borderRadius: 7,
        border: '1px solid var(--ux-border)',
        background: over ? 'var(--ux-bg)' : 'var(--ux-card)',
        color: over ? 'var(--ux-accent)' : 'var(--ux-text-2)',
        textDecoration: 'none',
        whiteSpace: 'nowrap',
      }}
    >
      {text}
      <ArrowUpRightFromSquare size={10} aria-hidden style={{ flex: 'none' }} />
    </a>
  )
}

export type HubRowProps = {
  /** `data-row` — what the tests and the smoke suite find a row by. */
  id: string
  /** A tighter row for a board whose tags are short and whose thumbnail is an
   *  icon rather than a picture (2026-11-20, the Research board). Narrows the
   *  tag column and pushes the tags right, against the chevron — the width it
   *  gives up goes to the description. The caller sizes its own thumbnail;
   *  this is only about the right-hand side. */
  compact?: boolean
  thumb: ReactNode
  title: ReactNode
  /** Drawn beside the title at its size — an external-link glyph, an id. */
  titleAdornment?: ReactNode
  /** Visually-hidden text after the title — " — opens in a new tab". */
  titleSr?: string
  description?: ReactNode
  caption?: ReactNode
  /** Draw the caption directly UNDER THE TITLE, above the description
   *  (2026-12-01, Jillienne, on the Design board: "have the branch link
   *  directly under the title"). The link boards set it; the caption there is
   *  the branch build's host, which identifies the row faster than its note
   *  does. Everywhere else the caption stays last, where it reads as a
   *  footnote to the description rather than as part of the heading. */
  captionAbove?: boolean
  tags: HubRowTag[]
  /** The status column's content. The column exists when `statusWidth` is
   *  set, whether or not this is. */
  status?: ReactNode
  statusWidth?: number
  href?: string
  external?: boolean
  onOpen?: () => void
  /** The kebab. Empty or absent → a spacer of the kebab's width. */
  actions?: ActionMenuItem[]
  menuLabel?: string
  /** An inset left stroke, stacked into the card shadow — Ready for Dev's
   *  green, a QA finding's severity. */
  stroke?: string
  /** Drawn disabled: dimmed, no link, no chevron, no kebab. */
  placeholder?: boolean
  /** The `aria-label` for the button form. */
  openLabel?: string
  className?: string
  titleClassName?: string
  /** Extra data attributes on the card — `data-placeholder`, a test hook. */
  data?: Record<string, string>
  /** A control drawn immediately LEFT OF THE CHEVRON, inside the card
   *  (2026-12-01: the Design board's "View Design"). It sits inside the
   *  row's own anchor, so whatever goes here must stop its click from
   *  reaching the card — see `HubRowTrailingButton`, which does. */
  trailing?: ReactNode
  /** Rendered after the kebab, outside the card's grid — a Toast. */
  children?: ReactNode
}

export function HubRow({
  id,
  thumb,
  title,
  titleAdornment,
  titleSr,
  description,
  caption,
  captionAbove = false,
  tags,
  status,
  statusWidth,
  compact = false,
  href,
  external,
  onOpen,
  actions,
  menuLabel,
  stroke,
  placeholder,
  openLabel,
  className,
  titleClassName,
  data,
  trailing,
  children,
}: HubRowProps) {
  const [hover, setHover] = useState(false)
  const opens = !placeholder && (Boolean(href) || Boolean(onOpen))
  const hasKebab = !placeholder && Boolean(actions && actions.length > 0)

  const dataAttrs: Record<string, string> = { 'data-row': id }
  for (const [k, v] of Object.entries(data ?? {})) dataAttrs[`data-${k}`] = v

  const chevron = opens ? (
    <ChevronRight
      aria-hidden
      size={HUB_CHEVRON_W}
      style={{ flex: 'none', color: hover ? 'var(--ux-accent)' : 'var(--ux-text-3)' }}
    />
  ) : (
    // Keeps the chevron's column so the tags line up with the rows above.
    <span aria-hidden style={{ flex: 'none', width: HUB_CHEVRON_W }} />
  )

  /* What sits between the card's anchor and its kebab: the trailing control
     and, on those rows only, the chevron that moved out to make room. */
  const tail = trailing ? (
    <>
      {trailing}
      {chevron}
    </>
  ) : null

  const inner = (
    <>
      {thumb}

      <span style={hubBodyStyle}>
        <span style={hubTitleRowStyle}>
          <span className={titleClassName} style={hubNameStyle}>
            {title}
            {titleSr && <span className="cre-visually-hidden">{titleSr}</span>}
          </span>
          {titleAdornment}
        </span>
        {captionAbove && caption != null && caption !== '' && (
          <span style={hubCaptionStyle}>{caption}</span>
        )}
        {description != null && description !== '' && (
          // Two lines on a compact board — a quick summary, not the note.
          <span style={hubBlurbStyle(compact ? 2 : 3)}>{description}</span>
        )}
        {!captionAbove && caption != null && caption !== '' && (
          <span style={hubCaptionStyle}>{caption}</span>
        )}
      </span>

      {/* The tags in their own column, so they line up down the list instead
          of starting at whatever x-position the description happened to end
          on. */}
      <span style={hubTagAreaStyle(statusWidth, compact)}>
        <span style={hubTagStackStyle(compact)}>
          {tags.map((t) => (
            <span
              key={t.key}
              title={t.title}
              style={{
                ...(t.icon ? hubIconTagStyle : hubTagStyle),
                // Right against the chevron in compact mode; left-aligned in
                // the full one, which is where every other section wants them.
                ...(compact ? { justifySelf: 'end', maxWidth: '100%' } : null),
                ...t.style,
              }}
            >
              {t.icon}
              {t.srPrefix && <span className="cre-visually-hidden">{t.srPrefix}</span>}
              {t.text}
            </span>
          ))}
        </span>
        {statusWidth !== undefined && <span style={{ display: 'flex', alignItems: 'center', minWidth: 0 }}>{status}</span>}
      </span>

      {/* THE CHEVRON LEAVES THE ANCHOR when the row has a trailing control
          (2026-12-01). `inner` is rendered INSIDE the card's `<a>`, and a
          button nested in an anchor is not conforming HTML — the browser is
          entitled to unnest it, and the two controls then fight over the
          click. So a row with a trailing control draws both it and the
          chevron outside, as siblings of the anchor; see `tail` below.

          The trade, stated plainly: on those rows the chevron is decoration
          that cannot be clicked. The card behind it still navigates, and the
          chevron is `aria-hidden` either way, so nothing is lost to a
          keyboard or a screen reader — only a 15px target at the card's edge
          that the other 90% of the card duplicates. Every row WITHOUT a
          trailing control is unchanged, chevron inside the anchor as before. */}
      {!trailing && chevron}
    </>
  )


  /* The stroke joins the card shadow in ONE `boxShadow`: a second declaration
     would replace the first, not add to it. An inset shadow rather than a
     `border-left` because the row's padding is fixed and a border would push
     every cell 3px right, off the rows above. */
  const wrap: CSSProperties = {
    ...hubRowWrapStyle,
    background: hover && opens ? 'var(--ux-bg)' : 'var(--ux-card)',
    boxShadow: stroke ? `inset 3px 0 0 ${stroke}, var(--shadow-card)` : 'var(--shadow-card)',
  }
  const handlers = {
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => setHover(false),
    onFocus: () => setHover(true),
    onBlur: () => setHover(false),
  }

  if (placeholder) {
    return (
      <div style={wrap} aria-disabled="true" className={className} {...dataAttrs}>
        <span style={{ ...hubRowLinkStyle, flex: 1, opacity: 0.62, cursor: 'default' }}>{inner}</span>
        <span aria-hidden style={{ flex: 'none', width: HUB_KEBAB_W }} />
      </div>
    )
  }

  let body: ReactNode
  if (href) {
    const linkProps = {
      style: { ...hubRowLinkStyle, flex: 1 },
      ...handlers,
      // Only a plain primary click is intercepted — a modified click is the
      // reviewer asking for a new tab, and that should still get the real page.
      onClick: onOpen
        ? (e: ReactMouseEvent<HTMLAnchorElement>) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
            e.preventDefault()
            onOpen()
          }
        : undefined,
    }
    body = external ? (
      <a href={href} target="_blank" rel="noopener noreferrer" {...linkProps}>
        {inner}
      </a>
    ) : (
      <Link to={href} {...linkProps}>
        {inner}
      </Link>
    )
  } else if (onOpen) {
    body = (
      <button
        type="button"
        onClick={onOpen}
        aria-label={openLabel}
        aria-haspopup="dialog"
        style={{ ...hubRowLinkStyle, flex: 1, width: '100%' }}
        {...handlers}
      >
        {inner}
      </button>
    )
  } else {
    body = <span style={{ ...hubRowLinkStyle, flex: 1, cursor: 'default' }}>{inner}</span>
  }

  return (
    <div
      style={wrap}
      className={className}
      onMouseEnter={handlers.onMouseEnter}
      onMouseLeave={handlers.onMouseLeave}
      {...dataAttrs}
    >
      {body}
      {tail}
      {hasKebab ? (
        <span style={{ flex: 'none' }}>
          {/* Gray, not the amber accent the shared kebab defaults to —
              2026-10-14, Jillienne on the preview ("make the ellipsis gray").
              On a row the dots are the quietest thing in it; amber made them
              the loudest. `--ux-text-3` is the chevron's resting colour. */}
          <ActionMenu label={menuLabel ?? 'Actions'} items={actions!} triggerStyle={{ color: 'var(--ux-text-3)' }} />
        </span>
      ) : (
        <span aria-hidden style={{ flex: 'none', width: HUB_KEBAB_W }} />
      )}
      {children}
    </div>
  )
}

/**
 * A 160×110 picture box for a row whose picture is a FILE — a screenshot, a
 * capture. `cover` from the top, so a tall capture shows its header rather
 * than its middle; the box is the same one `GeneratedThumb` draws, so a list
 * mixing the two reads as one column of tiles.
 */
export function HubImageThumb({ src, width, height }: { src: string; width: number; height: number }) {
  const [failed, setFailed] = useState<string | null>(null)
  return (
    <span
      aria-hidden
      style={{
        display: 'block',
        width,
        height,
        flex: 'none',
        overflow: 'hidden',
        borderRadius: 'var(--radius-md)',
        border: failed === src ? '1px dashed var(--ux-border)' : '1px solid var(--ux-border)',
        background: 'var(--ux-bg)',
      }}
    >
      {failed !== src && (
        <img
          src={src}
          alt=""
          loading="lazy"
          onError={() => setFailed(src)}
          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top', display: 'block' }}
        />
      )}
    </span>
  )
}

/**
 * A 160×110 live miniature of a SAME-ORIGIN page — the Hub's own guides.
 * Inert (no pointer, out of the tab order), lazy, and drawn at the page's
 * desktop width scaled down, which is exactly what the Prototypes rows do
 * for the product's pages. ⚠ Same origin only: a cross-origin page behind a
 * password renders its password box here — see `GeneratedThumb.tsx`.
 */
export function HubPageThumb({ src, width, height }: { src: string; width: number; height: number }) {
  const frameW = 1440
  const scale = width / frameW
  return (
    <span
      aria-hidden
      style={{
        display: 'block',
        width,
        height,
        flex: 'none',
        overflow: 'hidden',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--ux-border)',
        background: 'var(--ux-bg)',
      }}
    >
      <iframe
        src={src}
        title=""
        tabIndex={-1}
        loading="lazy"
        style={{
          width: frameW,
          height: height / scale,
          border: 0,
          transform: `scale(${scale})`,
          transformOrigin: 'left top',
          pointerEvents: 'none',
        }}
      />
    </span>
  )
}
