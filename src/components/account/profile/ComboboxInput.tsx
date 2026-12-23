import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Check, ChevronDown } from '@/icons'

/**
 * A DROPDOWN THAT OPENS BELOW ITS FIELD (2026-12-23, Afsana, of State on Edit
 * Personal Information: "it should show below the field"). It was a native
 * `<select>`: on a Mac its menu lines the picked option up with the field, so
 * fifty-one states covered the form, and nothing on the page can move it.
 *
 * Click, type or press an arrow to open; typing filters, and Enter takes the
 * highlighted match. Tab alone does not open it. Leaving with text that is not
 * an option puts the picked one back; leaving it empty clears it, so the
 * field's required error can speak. The two-letter value counts as a match
 * ("NC"). The look is `.cre-acct-*` in tokens.css.
 */
type Option = { value: string; label: string }

export function ComboboxInput({
  id,
  value,
  onChange,
  options,
  label,
  placeholder = 'Select',
  emptyText,
  invalid,
  describedBy,
}: {
  id: string
  value: string
  onChange: (v: string) => void
  options: readonly Option[]
  /** Names the list. The field takes its name from its own `<label>`. */
  label: string
  placeholder?: string
  /** Shown in the list's place when nothing matches. */
  emptyText: string
  invalid?: boolean
  describedBy?: string
}) {
  const listId = `${id}-list`
  const popupRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const [open, setOpen] = useState(false)
  /** What is being typed; null while the field shows the picked option. */
  const [query, setQuery] = useState<string | null>(null)
  const [active, setActive] = useState(-1)

  const picked = options.find((o) => o.value === value)
  const matches = query == null ? options : matching(options, query)

  const show = () => {
    if (open) return
    setOpen(true)
    setActive(options.findIndex((o) => o.value === value))
  }
  const close = () => {
    setOpen(false)
    setQuery(null)
    setActive(-1)
  }
  const pick = (o: Option) => {
    onChange(o.value)
    close()
  }

  const leave = () => {
    if (query != null) {
      const typed = query.trim().toLowerCase()
      const exact = options.find((o) => o.label.toLowerCase() === typed || o.value.toLowerCase() === typed)
      if (typed === '') onChange('')
      else if (exact) onChange(exact.value)
    }
    close()
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) return show()
      if (matches.length === 0) return
      if (e.key === 'ArrowDown') setActive((i) => (i + 1) % matches.length)
      else setActive((i) => (i <= 0 ? matches.length - 1 : i - 1))
    } else if (e.key === 'Enter' && open) {
      e.preventDefault()
      if (matches[active]) pick(matches[active])
    } else if (e.key === 'Escape' && open) {
      /* Close the list, not the sheet it sits in. */
      e.stopPropagation()
      close()
    }
  }

  /* Opening near the foot of the sheet: bring the whole list into view. */
  useLayoutEffect(() => {
    if (open) popupRef.current?.scrollIntoView?.({ block: 'nearest' })
  }, [open])

  /* Keep the highlighted option in view — by the list's own scroll, so the
     sheet behind it stays still. */
  useLayoutEffect(() => {
    const list = listRef.current
    const item = list?.children[active] as HTMLElement | undefined
    if (!open || !list || !item) return
    if (item.offsetTop < list.scrollTop) list.scrollTop = item.offsetTop
    else if (item.offsetTop + item.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTop = item.offsetTop + item.offsetHeight - list.clientHeight
  }, [open, active, query])

  return (
    <div className="cre-acct-select">
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={open && matches.length > 0 ? listId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={open && matches[active] ? `${listId}-${matches[active].value}` : undefined}
        aria-required="true"
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        autoComplete="off"
        placeholder={placeholder}
        value={query ?? picked?.label ?? ''}
        onChange={(e) => {
          setQuery(e.target.value)
          setOpen(true)
          /* The best match is ready for Enter; an emptied field has none. */
          setActive(e.target.value.trim() ? 0 : -1)
        }}
        onClick={(e) => {
          /* The whole word selected, so typing replaces it. */
          if (!open) e.currentTarget.select()
          show()
        }}
        onBlur={leave}
        onKeyDown={onKeyDown}
        className="cre-acct-field"
      />
      <ChevronDown size={14} aria-hidden />
      {open ? (
        /* mousedown is held so a press on the list or its scrollbar does not
           take the cursor out of the field and close it. */
        <div ref={popupRef} className="cre-acct-popup" onMouseDown={(e) => e.preventDefault()}>
          {matches.length > 0 ? (
            <ul ref={listRef} id={listId} role="listbox" aria-label={label} className="cre-acct-options">
              {matches.map((o, i) => (
                <li
                  key={o.value}
                  id={`${listId}-${o.value}`}
                  role="option"
                  aria-selected={o.value === value}
                  data-active={i === active || undefined}
                  onClick={() => pick(o)}
                  onMouseMove={() => setActive(i)}
                >
                  {o.label}
                  {o.value === value ? <Check size={14} aria-hidden /> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p role="status" className="cre-acct-options-empty">
              {emptyText}
            </p>
          )}
        </div>
      ) : null}
    </div>
  )
}

/** The two-letter value first, then names that start with what was typed, then
 *  names that contain it. */
function matching(options: readonly Option[], query: string): readonly Option[] {
  const q = query.trim().toLowerCase()
  if (q === '') return options
  const rank = (o: Option) => {
    const name = o.label.toLowerCase()
    if (o.value.toLowerCase() === q) return 0
    if (name.startsWith(q)) return 1
    return name.includes(q) ? 2 : 3
  }
  return options.filter((o) => rank(o) < 3).sort((a, b) => rank(a) - rank(b))
}
