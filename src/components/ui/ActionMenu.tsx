import { MoreVertical } from '@/icons'
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'

export type ActionMenuItem = {
  id: string
  label: string
  icon?: ReactNode
  onSelect: () => void
  danger?: boolean
  /**
   * A second line under the label, for a menu whose items are near-synonyms.
   *
   * Opt-in: most menus are verbs on an obvious subject ("Delete", "Duplicate")
   * and a description under those is noise. It earns its place where two rows
   * would otherwise differ by one word — "Share Link" and "Share Demo" sat
   * together for weeks and the difference between them was discoverable only by
   * sending one and seeing what the recipient got.
   */
  description?: string
}

type Props = {
  label: string
  items: ActionMenuItem[]
  /**
   * Visible text beside the kebab, turning the icon-only trigger into a labelled
   * button (e.g. "Actions").
   *
   * Opt-in because the icon-only form is right where the menu sits ON the thing
   * it acts on — a row, a card — and the context supplies the meaning. It is
   * wrong where the menu stands alone next to an unrelated primary button, which
   * is where a bare kebab becomes a guess.
   *
   * Does NOT replace `label`: that stays the accessible name, so the button is
   * announced the same either way and the visible word is additive.
   */
  triggerLabel?: string
  /**
   * Override the icon-only trigger's box, for a kebab that has to sit in a
   * cluster of other icon buttons rather than on the row it acts on.
   *
   * ⚠ OPT-IN, AND IT MUST STAY THAT WAY. This component is the kebab for task
   * rows, calendar events and cards as well as the demo bar; changing the
   * default here to suit one cluster would move every one of them. Merged in
   * from the caller, so anything not named keeps the shared value.
   */
  triggerStyle?: CSSProperties
  /**
   * Hover treatment for that overridden trigger — applied on enter and undone
   * on leave. Paired with `triggerStyle` rather than folded into it because the
   * bar's other icon buttons do their hover the same way (inline handlers, not
   * CSS), and a kebab that hovered differently from its two neighbours is the
   * thing this exists to stop.
   */
  triggerHover?: { background?: string; borderColor?: string }
  /** The trigger's icon, in place of the kebab. For a menu whose rows are
   *  all one kind of thing, where the icon can say what kind (2026-12-14:
   *  the prototype bar's share menu). */
  triggerIcon?: ReactNode
}

export function ActionMenu({ label, items, triggerLabel, triggerStyle, triggerHover, triggerIcon }: Props) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState<number>(-1)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const id = useId()

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      const target = e.target as Node
      if (!menuRef.current?.contains(target) && !triggerRef.current?.contains(target)) {
        setOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setOpen(false)
        triggerRef.current?.focus()
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActiveIndex((i) => (i + 1) % items.length)
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActiveIndex((i) => (i - 1 + items.length) % items.length)
      }
      if (e.key === 'Home') {
        e.preventDefault()
        setActiveIndex(0)
      }
      if (e.key === 'End') {
        e.preventDefault()
        setActiveIndex(items.length - 1)
      }
      if (e.key === 'Enter' || e.key === ' ') {
        if (activeIndex >= 0) {
          e.preventDefault()
          items[activeIndex].onSelect()
          setOpen(false)
          triggerRef.current?.focus()
        }
      }
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, items, activeIndex])

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => {
          setOpen((v) => !v)
          setActiveIndex(0)
        }}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: triggerLabel ? 6 : 0,
          // Labelled, this is the shared Button's `secondary` variant in every
          // dimension that matters — 40px tall, `--radius-md`, 16px side
          // padding, transparent on an `--color-action` stroke — so it sits
          // beside a primary CTA as its outlined peer rather than as a
          // differently-shaped control. Icon-only, it stays the 32px pill every
          // row and card kebab already uses.
          width: triggerLabel ? 'auto' : 32,
          height: triggerLabel ? 40 : 32,
          padding: triggerLabel ? '0 16px' : 0,
          borderRadius: triggerLabel ? 'var(--radius-md)' : 'var(--radius-pill)',
          background: 'transparent',
          border: triggerLabel ? '1px solid var(--color-action)' : 'none',
          // The icon-only trigger keeps the accent it has always used — at 16px,
          // sitting on the row it acts on, it reads as an affordance rather than
          // as text. The LABELLED variant cannot: `--color-secondary-500`
          // resolves to amber on Elite and measures 1.6:1 against the page as
          // 14px text.
          //
          // The stroke is `--color-action` (a border is a UI component: 3:1, and
          // it measures 4.2). The LABEL is one stop darker at
          // `--color-action-hover` — `--color-action` itself is only 4.2:1 on
          // `--color-surface-page`, under the 4.5 AA needs at 14px. Same teal
          // family, 5.99:1. NOTE the shared Button's `secondary` variant sets
          // its foreground to `--color-action` and has the same shortfall on
          // this surface; worth a separate pass.
          color: triggerLabel ? 'var(--color-action-hover)' : 'var(--color-secondary-500)',
          fontFamily: 'var(--font-body)',
          fontSize: 14,
          fontWeight: 600,
          lineHeight: 1,
          cursor: 'pointer',
          // Caller's overrides last, so a named property wins and everything
          // else keeps the shared value above.
          ...triggerStyle,
        }}
        onMouseEnter={
          triggerHover
            ? (e) => {
                if (triggerHover.background) e.currentTarget.style.background = triggerHover.background
                if (triggerHover.borderColor) e.currentTarget.style.borderColor = triggerHover.borderColor
              }
            : undefined
        }
        onMouseLeave={
          triggerHover
            ? (e) => {
                /* Back to what the MERGED style says, not to a hardcoded
                   transparent — the override may have set either of these. */
                e.currentTarget.style.background = String(triggerStyle?.background ?? 'transparent')
                e.currentTarget.style.borderColor = 'transparent'
              }
            : undefined
        }
      >
        {triggerIcon ?? <MoreVertical size={16} aria-hidden />}
        {triggerLabel}
      </button>
      {open && (
        <div
          ref={menuRef}
          id={id}
          role="menu"
          aria-label={label}
          style={{
            position: 'absolute',
            right: 0,
            top: 'calc(100% + 6px)',
            /* ⚠ THE FLOOR MOVES, NOT THE CAP, and that was the fix. A
               `maxWidth` alone does nothing here: with `whiteSpace: normal` the
               descriptions simply WRAP to the 180 floor rather than widening
               the menu, which is how the share rows first rendered as a column
               of two-word lines. A menu carrying descriptions needs a wider
               floor; one of plain verbs still sizes to 180. */
            minWidth: items.some((it) => it.description) ? 272 : 180,
            maxWidth: 340,
            background: 'var(--color-surface-card)',
            border: '1px solid var(--color-border-subtle)',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-popover)',
            padding: 4,
            zIndex: 60,
          }}
        >
          {items.map((item, i) => (
            <button
              key={item.id}
              role="menuitem"
              type="button"
              tabIndex={-1}
              onClick={() => {
                item.onSelect()
                setOpen(false)
                triggerRef.current?.focus()
              }}
              onMouseEnter={() => setActiveIndex(i)}
              style={{
                display: 'flex',
                /* ⚠ TOP, NOT CENTRE, WHEN A ROW HAS TWO LINES — the icon has to
                   sit against the LABEL, not float halfway down beside the
                   description. Centre is still right for the single-line rows
                   that share the menu, which is why it switches per item. */
                alignItems: item.description ? 'flex-start' : 'center',
                gap: 10,
                width: '100%',
                padding: item.description ? '9px 10px' : '8px 10px',
                background: i === activeIndex ? 'var(--color-neutral-100)' : 'transparent',
                color: item.danger ? 'var(--color-secondary-700)' : 'var(--color-text-primary)',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                fontFamily: 'var(--font-body)',
                fontSize: 14,
                fontWeight: 500,
                textAlign: 'left',
              }}
            >
              {/* The glyph's own box is 15px on a 14/1.4 line, so nudging it by
                  1 puts its optical centre on the label's x-height rather than
                  1px proud of it. Only on the two-line rows — the single-line
                  ones are centred as a whole. */}
              <span style={{ display: 'inline-flex', flexShrink: 0, marginTop: item.description ? 1 : 0 }}>
                {item.icon}
              </span>
              {item.description ? (
                <span style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                  <span style={{ lineHeight: 1.3 }}>{item.label}</span>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 400,
                      lineHeight: 1.35,
                      color: 'var(--color-text-secondary)',
                      whiteSpace: 'normal',
                    }}
                  >
                    {item.description}
                  </span>
                </span>
              ) : (
                item.label
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
