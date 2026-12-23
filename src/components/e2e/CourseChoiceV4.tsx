import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { FieldErrorV4 } from '@/components/e2e/inviteV4Parts'
import { keepTabInside, useDialogFocusV4 } from '@/components/e2e/useDialogFocusV4'
import { useV3DialogLayer } from '@/components/e2e/useV3DialogLayer'
import { INVITE_STATES } from '@/data/inviteMissingDetails'
import { matchState } from '@/data/inviteFlowsV3'
import { FINDER_LINES_OF_AUTHORITY, type FinderLineOfAuthority } from '@/data/xcelCourseFinder'
import '@/pages/inviteFlowV4.css'

/**
 * "SELECT YOUR STATE AND LINE OF AUTHORITY", V4 — rows 12 and 13 of the
 * Revised eCommerce and Identity Designs page (2026-12-23, Afsana). As V3's
 * `CourseChoiceCard`, ONE CARD IN TWO PLACES: on the page as the QR flow's
 * second step (`CourseChoiceCardV4`, no ✕), and over the product page as the
 * modal Change state/line of authority opens (`CourseChoiceDialogV4`). What
 * the pass changes:
 *
 *   - Continue stays ON. Pressed too early it says "Choose a state from the
 *     list." and "Choose a line of authority." together, and focus goes to
 *     the first one to fix. V3's is grey, with no word why;
 *   - the state list scrolls in a 200px box;
 *   - the lines of authority are one Tab stop, moved through with the arrows;
 *   - the "i" is a real button: its tip opens on hover, focus or a tap, is
 *     read as its description, and Escape closes the tip and not the modal;
 *   - the modal takes focus when it opens and gives it back when it closes.
 */

type Choice = { state: string; lineOfAuthority: string }
type OnChoose = (state: string, lineOfAuthority: FinderLineOfAuthority) => void

export function CourseChoiceCardV4({
  idPrefix,
  initial,
  onChoose,
  children,
}: {
  idPrefix: string
  /** Where the fields start — blank on the page, the current course in the
   *  modal. */
  initial?: Choice
  onChoose: OnChoose
  /** What the card carries last — the modal's ✕, the last Tab stop. */
  children?: ReactNode
}) {
  const [typed, setTyped] = useState(initial?.state ?? '')
  const [loa, setLoa] = useState<FinderLineOfAuthority | null>(
    () => FINDER_LINES_OF_AUTHORITY.find((l) => l === initial?.lineOfAuthority) ?? null,
  )
  const [stateMissing, setStateMissing] = useState(false)
  const [loaMissing, setLoaMissing] = useState(false)
  const card = useRef<HTMLFormElement>(null)
  /* Set while a failed Continue puts focus back in State: the list stays shut
     so the messages under it can be read. */
  const quiet = useRef(false)
  return (
    <form
      ref={card}
      className="cre-inv4"
      style={CARD}
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        const state = matchState(typed)
        setStateMissing(state == null)
        setLoaMissing(loa == null)
        if (state == null) {
          quiet.current = true
          card.current?.querySelector<HTMLElement>('[role="combobox"]')?.focus()
          quiet.current = false
        } else if (loa == null) {
          card.current?.querySelector<HTMLElement>('[role="radio"]')?.focus()
        } else onChoose(state, loa)
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h2 id={`${idPrefix}-title`} style={TITLE}>
          Select your state and line of authority
        </h2>
        <p style={LEAD}>This will help us show you the course that aligns with you.</p>
      </div>
      <StateField
        idPrefix={idPrefix}
        value={typed}
        onChange={(value) => {
          setTyped(value)
          if (matchState(value)) setStateMissing(false)
        }}
        missing={stateMissing}
        quiet={quiet}
      />
      <LineOfAuthorityField
        idPrefix={idPrefix}
        value={loa}
        onChange={(value) => {
          setLoa(value)
          setLoaMissing(false)
        }}
        missing={loaMissing}
      />
      <button type="submit" className="cre-inv4-cta">
        Continue
      </button>
      {children}
    </form>
  )
}

function StateField({
  idPrefix,
  value,
  onChange,
  missing,
  quiet,
}: {
  idPrefix: string
  value: string
  onChange: (value: string) => void
  missing: boolean
  quiet: React.RefObject<boolean>
}) {
  const inputId = `${idPrefix}-state`
  const listId = `${idPrefix}-states`
  const errorId = `${idPrefix}-state-error`
  const [open, setOpen] = useState(false)
  /* The option the arrows are on; hovering only tints a row. */
  const [active, setActive] = useState(-1)
  const list = useRef<HTMLUListElement>(null)
  const picked = matchState(value)
  const typed = value.trim().toLowerCase()
  /* Everything until something is typed, and everything again once a whole
     state is, so picking a second time still shows the list. */
  const options = typed && !picked ? INVITE_STATES.filter((s) => s.toLowerCase().includes(typed)) : INVITE_STATES
  const showing = open && options.length > 0
  useEffect(() => {
    if (showing && active >= 0) list.current?.children[active]?.scrollIntoView?.({ block: 'nearest' })
  }, [showing, active])
  const pick = (state: string) => {
    onChange(state)
    setOpen(false)
    setActive(-1)
  }
  return (
    <div style={FIELD}>
      <label htmlFor={inputId} style={LABEL}>
        State
      </label>
      <div style={{ position: 'relative' }}>
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={showing}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showing && active >= 0 ? `${listId}-${active}` : undefined}
          aria-required
          aria-invalid={missing ? true : undefined}
          aria-describedby={missing ? errorId : undefined}
          autoComplete="off"
          placeholder="Start typing a state"
          value={value}
          onChange={(e) => {
            onChange(e.target.value)
            setOpen(true)
            setActive(-1)
          }}
          onFocus={() => {
            if (!quiet.current) setOpen(true)
          }}
          onClick={() => setOpen(true)}
          onBlur={() => {
            setOpen(false)
            setActive(-1)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              setOpen(true)
              const n = options.length
              if (n === 0) return
              setActive((i) => (e.key === 'ArrowDown' ? (i + 1) % n : i <= 0 ? n - 1 : i - 1))
            } else if (e.key === 'Enter' && showing && active >= 0) {
              e.preventDefault()
              pick(options[active])
            } else if (e.key === 'Escape' && showing) {
              /* Close the list, not the modal it may sit in. */
              e.stopPropagation()
              setOpen(false)
              setActive(-1)
            }
          }}
          className="cre-inv4-field has-search"
        />
        <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={SEARCH}>
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        {showing ? (
          <ul ref={list} id={listId} role="listbox" aria-label="States" style={LIST}>
            {options.map((s, i) => (
              <li
                key={s}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={s === picked}
                className={i === active ? 'cre-inv4-option is-active' : 'cre-inv4-option'}
                /* mousedown, not click: a click lands after the field's blur
                   has already closed the list. */
                onMouseDown={(e) => {
                  e.preventDefault()
                  pick(s)
                }}
              >
                {s}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {missing ? <FieldErrorV4 id={errorId}>Choose a state from the list.</FieldErrorV4> : null}
    </div>
  )
}

function LineOfAuthorityField({
  idPrefix,
  value,
  onChange,
  missing,
}: {
  idPrefix: string
  value: FinderLineOfAuthority | null
  onChange: (value: FinderLineOfAuthority) => void
  missing: boolean
}) {
  const errorId = `${idPrefix}-loa-error`
  const move = (e: KeyboardEvent<HTMLButtonElement>, at: number) => {
    const step =
      e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (step === 0) return
    e.preventDefault()
    const n = FINDER_LINES_OF_AUTHORITY.length
    const next = (at + step + n) % n
    onChange(FINDER_LINES_OF_AUTHORITY[next])
    ;(e.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus()
  }
  return (
    <div style={FIELD}>
      <div style={{ ...LABEL, display: 'flex', alignItems: 'center', gap: 6 }}>
        <span id={`${idPrefix}-loa-label`}>Line of authority</span>
        <LineOfAuthorityTip id={`${idPrefix}-loa-tip`} />
      </div>
      <div
        role="radiogroup"
        aria-labelledby={`${idPrefix}-loa-label`}
        aria-required
        aria-invalid={missing ? true : undefined}
        aria-describedby={missing ? errorId : undefined}
        style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}
      >
        {FINDER_LINES_OF_AUTHORITY.map((option, i) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={value === option}
            /* One Tab stop: the picked one, or the first. */
            tabIndex={value === option || (value == null && i === 0) ? 0 : -1}
            className={missing ? 'cre-inv4-pill is-bad' : 'cre-inv4-pill'}
            onClick={() => onChange(option)}
            onKeyDown={(e) => move(e, i)}
          >
            {option}
          </button>
        ))}
      </div>
      {missing ? <FieldErrorV4 id={errorId}>Choose a line of authority.</FieldErrorV4> : null}
    </div>
  )
}

function LineOfAuthorityTip({ id }: { id: string }) {
  const [open, setOpen] = useState(false)
  return (
    <span style={{ position: 'relative', display: 'inline-flex' }}>
      <button
        type="button"
        className="cre-inv4-help"
        aria-label="What is a line of authority?"
        aria-describedby={id}
        aria-expanded={open}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={(e) => {
          if (document.activeElement !== e.currentTarget) setOpen(false)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && open) {
            e.stopPropagation()
            setOpen(false)
          }
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
          <circle cx="12" cy="12" r="10" />
          <path d="M12 11v6M12 7.5h.01" />
        </svg>
      </button>
      <span id={id} role="tooltip" hidden={!open} style={open ? TIP : undefined}>
        Your line of authority is the type of insurance your license will let you sell.
        <span aria-hidden style={TIP_POINT} />
      </span>
    </span>
  )
}

export function CourseChoiceDialogV4({
  initial,
  onChoose,
  onCancel,
}: {
  initial: Choice
  onChoose: OnChoose
  onCancel: () => void
}) {
  const layer = useV3DialogLayer()
  const dialog = useRef<HTMLDivElement>(null)
  useDialogFocusV4(dialog)
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])
  return createPortal(
    <div style={{ ...SCRIM, ...layer.scrim }} onClick={onCancel}>
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="course-choice-v4-title"
        tabIndex={-1}
        style={{ maxWidth: '100%', borderRadius: 5, outline: 'none', ...layer.card }}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={keepTabInside}
      >
        <CourseChoiceCardV4 idPrefix="course-choice-v4" initial={initial} onChoose={onChoose}>
          <button type="button" aria-label="Close" onClick={onCancel} className="cre-inv4-close" style={CLOSE}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </CourseChoiceCardV4>
      </div>
    </div>,
    document.body,
  )
}

const SCRIM: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 1000,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 24,
  background: 'var(--color-xcel-overlay)',
}

const CARD: CSSProperties = {
  position: 'relative',
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
  gap: 20,
  width: 560,
  maxWidth: '100%',
  margin: 0,
  padding: 28,
  borderRadius: 5,
  background: 'var(--color-fixed-light)',
  boxShadow: '0 0 12px 2px var(--color-xcel-modal-shadow)',
}

const TITLE: CSSProperties = {
  margin: 0,
  paddingRight: 32,
  fontFamily: 'var(--font-body)',
  fontWeight: 700,
  fontSize: 20,
  lineHeight: '28px',
  color: 'var(--color-inv4-body)',
}

const LEAD: CSSProperties = { margin: 0, fontSize: 16, lineHeight: '24px', color: 'var(--color-inv4-body)' }

const FIELD: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }

const LABEL: CSSProperties = {
  fontWeight: 600,
  fontSize: 14,
  lineHeight: '19px',
  color: 'var(--color-inv4-text)',
}

const SEARCH: CSSProperties = {
  position: 'absolute',
  right: 14,
  top: '50%',
  transform: 'translateY(-50%)',
  color: 'var(--color-inv4-muted)',
  pointerEvents: 'none',
}

const LIST: CSSProperties = {
  position: 'absolute',
  top: 'calc(100% + 4px)',
  left: 0,
  right: 0,
  zIndex: 5,
  margin: 0,
  padding: '4px 0',
  listStyle: 'none',
  maxHeight: 200,
  overflowY: 'auto',
  background: 'var(--color-fixed-light)',
  border: '1px solid var(--color-e2e-card-outline)',
  borderRadius: 4,
  boxShadow: 'var(--shadow-popover)',
}

const TIP: CSSProperties = {
  position: 'absolute',
  left: '50%',
  bottom: 'calc(100% + 8px)',
  zIndex: 6,
  transform: 'translateX(-50%)',
  boxSizing: 'border-box',
  width: 260,
  padding: 12,
  borderRadius: 8,
  background: 'var(--color-inv4-body)',
  color: 'var(--color-fixed-light)',
  fontWeight: 400,
  fontSize: 13,
  lineHeight: '18px',
  textAlign: 'center',
}

const TIP_POINT: CSSProperties = {
  position: 'absolute',
  top: '100%',
  left: '50%',
  transform: 'translateX(-50%)',
  border: '5px solid transparent',
  borderTopColor: 'var(--color-inv4-body)',
}

const CLOSE: CSSProperties = { top: 12, right: 12, width: 32, height: 32 }
