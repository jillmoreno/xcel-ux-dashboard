import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'

/**
 * ATLAS HEADER — one dropdown (2026-10-13). The trigger is a header pill; the
 * panel opens 8px below it, aligned to its left or right edge.
 *
 * The keyboard model is `ActionMenu`'s (src/components/ui/ActionMenu.tsx),
 * re-stated here because that component's trigger and panel are its own and
 * cannot take this design without being edited:
 *
 *   - click the trigger to open, again to close; a click outside closes
 *   - opened from the keyboard (Enter / Space / ArrowDown), focus moves to the
 *     first item; ArrowUp / ArrowDown / Home / End move between items
 *   - Escape closes and returns focus to the trigger; Tab closes
 *
 * Items are the `[role="menuitem"]` elements inside `children`, in order.
 */
export function AtlasHeaderMenu({
  trigger,
  triggerLabel,
  align,
  selected = false,
  panelStyle,
  triggerClassName,
  popup = 'menu',
  panelLabel,
  children,
}: {
  /** What the pill shows. */
  trigger: ReactNode
  /** Accessible name for the trigger, when the visible text is not enough. */
  triggerLabel?: string
  /** Which trigger edge the panel lines up with. */
  align: 'left' | 'right'
  /** The trigger names the current page: filled, like a current nav pill. */
  selected?: boolean
  panelStyle: CSSProperties
  /** Classes added to the trigger pill — the phone's three-bar menu takes the
   *  icon pill and the class that shows it only at the Mobile breakpoint. */
  triggerClassName?: string
  /**
   * WHAT KIND OF POPUP THIS IS (2026-12-03) — `menu` (default) is every
   * dropdown this component shipped for: a list of destinations, where the
   * arrow keys walk the items and Tab leaves. `dialog` is the notification
   * feed, and it is a genuinely different control.
   *
   * ⚠ THE DIFFERENCE IS NOT COSMETIC. A feed is rows of links with their own
   * buttons inside them — "Mark all read", a close control, "View all". Under
   * `role="menu"` that markup is invalid (a menu's children must be
   * menuitems), and the arrow-key model is wrong on top of it: ArrowDown
   * through a menu moves between destinations, while in a feed the reader
   * wants Tab to reach the controls INSIDE a row. So `dialog` keeps the
   * outside-click close and Escape-closes-and-refocuses, and drops
   * item navigation, focus-the-first-item, and close-on-Tab.
   *
   * This exists so the Atlas header has ONE dropdown rather than two: the
   * classic header's `NotificationsMenu` is a second implementation of
   * exactly this shell, and porting the bell by copying it again is what
   * would leave a third to drift.
   */
  popup?: 'menu' | 'dialog'
  /** The dialog's accessible name. Required in practice when `popup` is
   *  `dialog` — an unlabelled dialog announces as nothing. */
  panelLabel?: string
  /**
   * The panel's contents. As a FUNCTION it is handed the panel's own close,
   * which is how a `dialog` shuts itself: a menu closes on any menuitem
   * click, but a feed must stay open when a row is marked read and close when
   * one is opened, and only the row knows which it did.
   */
  children: ReactNode | ((close: () => void) => ReactNode)
}) {
  const isDialog = popup === 'dialog'
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  // Set when the menu is opened from the keyboard, so focus follows into it.
  const focusFirst = useRef(false)
  const id = useId()

  const items = () => Array.from(panelRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])

  useEffect(() => {
    if (!open) return
    if (focusFirst.current) {
      focusFirst.current = false
      // A dialog is not entered at "the first item" — it has no item list.
      if (!isDialog) items()[0]?.focus()
    }
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open, isDialog])

  /* THE DIALOG'S OWN CLOSE, handed to a function `children`. Stable, and it
     reads no ref: `close(false)` would do the same thing, but building that
     closure during render makes `triggerRef` a render-time ref access. It
     deliberately does NOT refocus the trigger — a row that closes this panel
     has just navigated, and pulling focus back to the bell afterwards would
     undo the move. */
  const closePanel = useCallback(() => setOpen(false), [])

  const close = (refocus: boolean) => {
    setOpen(false)
    if (refocus) triggerRef.current?.focus()
  }

  const onPanelKey = (e: KeyboardEvent) => {
    /* A DIALOG TAKES ESCAPE AND NOTHING ELSE. Tab must move WITHIN the feed
       (a row, then its action, then the next row), and the arrow keys belong
       to the page behind it — a feed that swallowed ArrowDown would stop the
       panel scrolling. */
    if (isDialog) {
      if (e.key === 'Escape') {
        e.preventDefault()
        close(true)
      }
      return
    }
    const list = items()
    const at = list.indexOf(document.activeElement as HTMLElement)
    const move = (i: number) => {
      e.preventDefault()
      list[(i + list.length) % list.length]?.focus()
    }
    if (e.key === 'ArrowDown') move(at + 1)
    else if (e.key === 'ArrowUp') move(at - 1)
    else if (e.key === 'Home') move(0)
    else if (e.key === 'End') move(list.length - 1)
    else if (e.key === 'Escape') {
      e.preventDefault()
      close(true)
    } else if (e.key === 'Tab') close(false)
  }

  return (
    <div ref={rootRef} style={{ position: 'relative', display: 'flex' }}>
      <button
        ref={triggerRef}
        type="button"
        className={`cre-atlas-hdr-pill${selected ? ' is-selected' : ''}${triggerClassName ? ` ${triggerClassName}` : ''}`}
        aria-haspopup={popup}
        aria-expanded={open}
        aria-controls={id}
        aria-label={triggerLabel}
        // `detail` is 0 for a click made with Enter or Space.
        onClick={(e) => {
          if (!open && e.detail === 0) focusFirst.current = true
          setOpen((o) => !o)
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !open) {
            e.preventDefault()
            focusFirst.current = true
            setOpen(true)
          } else if (e.key === 'Escape' && open) {
            e.preventDefault()
            close(true)
          }
        }}
      >
        {trigger}
      </button>
      <div
        ref={panelRef}
        id={id}
        role={popup}
        aria-label={panelLabel}
        hidden={!open}
        onKeyDown={onPanelKey}
        // A pick closes the menu. A dialog closes itself — its rows decide,
        // because "mark read" must NOT close while "open this" must.
        onClick={(e) => {
          if (isDialog) return
          if ((e.target as HTMLElement).closest('[role="menuitem"]')) close(false)
        }}
        style={{
          position: 'absolute',
          top: 'calc(100% + 8px)',
          ...(align === 'left' ? { left: 0 } : { right: 0 }),
          zIndex: 40,
          boxSizing: 'border-box',
          background: 'var(--atlas-hdr-surface)',
          boxShadow: 'var(--atlas-hdr-shadow)',
          ...panelStyle,
        }}
      >
        {typeof children === 'function' ? children(closePanel) : children}
      </div>
    </div>
  )
}

/** A row in a dropdown. `href` is `#` until real destinations exist. */
export function AtlasHeaderMenuItem({
  href = '#',
  icon,
  onSelect,
  trailing,
  children,
}: {
  href?: string
  icon?: ReactNode
  onSelect?: () => void
  /** After the label, at the row's far end — the Quick Links hover's
   *  angle-right on the profile menu (2026-11-03). */
  trailing?: ReactNode
  children: ReactNode
}) {
  return (
    <a
      role="menuitem"
      tabIndex={-1}
      href={href}
      className="cre-atlas-hdr-item"
      onClick={
        onSelect
          ? (e) => {
              e.preventDefault()
              onSelect()
            }
          : undefined
      }
    >
      {icon ? (
        <span aria-hidden style={{ display: 'inline-flex', justifyContent: 'center', width: 20, flex: 'none', color: 'var(--atlas-hdr-item-icon)' }}>
          {icon}
        </span>
      ) : null}
      {children}
      {trailing ? (
        <span aria-hidden className="cre-atlas-hdr-item-trailing" style={{ display: 'inline-flex', marginLeft: 'auto' }}>
          {trailing}
        </span>
      ) : null}
    </a>
  )
}

export function AtlasHeaderMenuDivider() {
  return <div role="separator" style={{ height: 1, margin: '4px 0', background: 'var(--atlas-hdr-menu-rule)' }} />
}
