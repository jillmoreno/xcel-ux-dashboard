import { useEffect, type KeyboardEvent, type RefObject } from 'react'

const STOPS = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * WHERE FOCUS GOES WITH A V4 DIALOG — 2026-12-23, the Revised eCommerce and
 * Identity Designs page: "focus moves into the dialog when it opens", so a
 * screen reader hears its name and description, and closing it sends focus
 * back to what opened it.
 */
export function useDialogFocusV4(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const before = document.activeElement
    ref.current?.focus({ preventScroll: true })
    return () => {
      if (before instanceof HTMLElement && before !== document.body && before.isConnected) {
        before.focus({ preventScroll: true })
      }
    }
  }, [ref])
}

/** Tab stays inside the dialog: past the last stop it returns to the first.
 *  Put on the dialog's own `onKeyDown`. */
export function keepTabInside(e: KeyboardEvent<HTMLElement>) {
  if (e.key !== 'Tab') return
  const stops = [...e.currentTarget.querySelectorAll<HTMLElement>(STOPS)].filter((el) => el.tabIndex >= 0)
  if (stops.length === 0) {
    e.preventDefault()
    return
  }
  const at = document.activeElement
  const first = stops[0]
  const last = stops[stops.length - 1]
  if (e.shiftKey ? at === first || at === e.currentTarget : at === last) {
    e.preventDefault()
    ;(e.shiftKey ? last : first).focus()
  }
}
