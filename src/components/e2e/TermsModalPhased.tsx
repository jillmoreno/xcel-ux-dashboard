import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { acquireBodyScrollLock } from '@/utils/bodyScrollLock'
import { ArrowUpRightFromSquare, Check, CircleExclamation, FileText, X } from '@/icons'
import { useFeatureFlag } from '@/context/FeatureFlagContext'
import { FORMS, type AffBlock, type AffForm } from '@/data/affidavitForms'
import { US_STATES } from '@/data/atlasAdmin/pricing'
import {
  PROFILE,
  dayStamp,
  fieldError,
  fieldsFor,
  firstInvalid,
  isTcPhase,
  receiptStamp,
  type TcAddressMode,
  type TcFieldId,
  type TcPhase,
  type TcSubmitOutcome,
  type TcVals,
} from './termsModalPhasedUtil'
import './termsModalPhased.css'

/**
 * THE TERMS & CONDITIONS MODAL, IN PHASES — 2026-11-30, from Jillienne's
 * "XCEL T&C Modal — Phases" doc. A sibling of `AffidavitModalV2` (untouched),
 * opened over Home by the Design bar's "T&C phase" control (`tc-modal-phase`)
 * so a developer can see every phase the doc describes, and walk the sequence
 * from any of them.
 *
 * ⚠ IT IS A SEQUENCE, NOT A FORM. The learner earns each control by
 * completing the one before it, and the modal shows which step it is on:
 *   0  Opening            the shell while entitlement and the T&C version resolve
 *   1  Review required    only the document row is live; nothing is red
 *   2  Document opened    the green receipt, with the time, unlocks the tick
 *   3  Attest             the tick reveals the identity block
 *   4  Identify           names (and, for the states that print it, the address)
 *   5  Ready              Confirm turns primary; the helper says what is recorded
 *   6  Submitting         every input locked, the close suppressed
 *   7a Confirmed          held ~800ms, then into the course
 *   7b Failed             the one banner at the top; nothing is re-ticked
 *   —  Abandoned          the X at 1–5 asks before leaving
 * The phase is DERIVED from what the learner has done (`phaseOf`), never
 * stored; the control only sets up the facts a phase is made of (`seed`).
 *
 * ⚠ VALIDATION TIMING. A field validates on blur after its first interaction,
 * and everything validates on Confirm; a control never focused never shows an
 * error. The helper line at the foot names the next action instead of
 * counting failures, in one voice with the inline errors.
 *
 * ⚠ THE ADDRESS (the doc's second section). `addressMode` — Off; With the
 * terms (CO, CT, MN, OH, FL: the block is part of phase 4, pre-filled from the
 * profile, under the accuracy tick); Before you begin (AR, GA: no document,
 * so phases 1–3 do not exist and the modal opens at 4 with the address, Not
 * now closes it without blocking the course).
 *
 * ⚠ NO SERVER. Confirm waits ~1.2s and answers what the "T&C confirm result"
 * control says. Phase 0 and 6 are held when the control opens the modal on
 * them (click the opening shell to resolve it); reached by walking, they move
 * on by themselves.
 *
 * The chrome rule is V2's: the scrim starts below the review bars and sits at
 * z-index 55, so every bar control still answers while the modal is open.
 */

export type { TcAddressMode, TcPhase, TcSubmitOutcome }

const CHROME_SELECTOR = '.cre-prototype-bar, .cre-demo-controls'

/** The window y where the review chrome ends, 0 when none is on screen — V2's `useChromeBottom`, copied not shared. */
function useChromeBottom(): number {
  const [bottom, setBottom] = useState(0)
  useLayoutEffect(() => {
    const measure = () => {
      let max = 0
      document.querySelectorAll(CHROME_SELECTOR).forEach((el) => {
        const r = el.getBoundingClientRect()
        if (r.height > 0) max = Math.max(max, r.bottom)
      })
      setBottom(Math.max(0, Math.round(max)))
    }
    measure()
    const observer = new MutationObserver(measure)
    observer.observe(document.body, { childList: true, subtree: true })
    window.addEventListener('scroll', measure, true)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', measure, true)
      window.removeEventListener('resize', measure)
    }
  }, [])
  return bottom
}

/* ── The facts a phase is made of ──────────────────────────────────────── */

type Facts = {
  /** Phase 0: entitlement and the T&C version not yet resolved. */
  resolving: boolean
  /** When the document was opened — the receipt. `null` until it is. */
  openedAt: Date | null
  /** "I have read … and swear …" */
  attested: boolean
  /** The learner has been into the identity block (focused or edited a field) — 3 becomes 4. */
  identityTouched: boolean
  /** "I confirm that the above information is accurate" — re-armed by any edit. */
  accurate: boolean
  submitting: boolean
  result: 'ok' | 'failed' | null
  /** The confirm-to-leave dialog is up. */
  leaving: boolean
}

const FRESH: Facts = {
  resolving: false,
  openedAt: null,
  attested: false,
  identityTouched: false,
  accurate: false,
  submitting: false,
  result: null,
  leaving: false,
}

/** The facts that put the modal on a given phase. Under Before you begin
 *  there is no document and no attestation, so 1–3 are 4 and Abandoned is 1
 *  (the X simply closes there). */
function seed(phase: TcPhase, mode: TcAddressMode, now: Date): Facts {
  const noDoc = mode === 'before-you-begin'
  const opened: Partial<Facts> = noDoc ? {} : { openedAt: now }
  const attested: Partial<Facts> = noDoc ? {} : { ...opened, attested: true }
  switch (phase) {
    case '0':
      return { ...FRESH, resolving: true }
    case '1':
      return noDoc ? { ...FRESH, identityTouched: true } : FRESH
    case '2':
      return noDoc ? { ...FRESH, identityTouched: true } : { ...FRESH, ...opened }
    case '3':
      return noDoc ? { ...FRESH, identityTouched: true } : { ...FRESH, ...attested }
    case '4':
      return { ...FRESH, ...attested, identityTouched: true }
    case '5':
      return { ...FRESH, ...attested, identityTouched: true, accurate: true }
    case '6':
      return { ...FRESH, ...attested, identityTouched: true, accurate: true, submitting: true }
    case '7a':
      return { ...FRESH, ...attested, identityTouched: true, accurate: true, result: 'ok' }
    case '7b':
      return { ...FRESH, ...attested, identityTouched: true, accurate: true, result: 'failed' }
    case 'abandoned':
      return noDoc ? { ...FRESH, identityTouched: true } : { ...FRESH, leaving: true }
  }
}

/** Which phase the facts amount to. `valid`: every required field is filled. */
function phaseOf(f: Facts, mode: TcAddressMode, valid: boolean): TcPhase {
  if (f.resolving) return '0'
  if (f.result === 'ok') return '7a'
  if (f.submitting) return '6'
  if (f.result === 'failed') return '7b'
  if (mode === 'before-you-begin') return valid ? '5' : '4'
  if (!f.openedAt) return '1'
  if (!f.attested) return '2'
  if (f.accurate && valid) return '5'
  return f.identityTouched ? '4' : '3'
}

/* ── The document, shown over the modal when its row is opened ─────────── */

const html = (s: string) => ({ __html: s })

function DocBlocks({ blocks }: { blocks: AffBlock[] }) {
  return (
    <>
      {blocks.map((b, i) => {
        if (b.h) return <h3 key={i}>{b.h}</h3>
        if (b.h4) return <h4 key={i}>{b.h4}</h4>
        if (b.p) return <p key={i} dangerouslySetInnerHTML={html(b.p)} />
        if (b.ol) return <ol key={i}>{b.ol.map((t, k) => <li key={k}>{t}</li>)}</ol>
        if (b.olh) return <ol key={i}>{b.olh.map((t, k) => <li key={k} dangerouslySetInnerHTML={html(t)} />)}</ol>
        if (b.ulh) return <ul key={i}>{b.ulh.map((t, k) => <li key={k} dangerouslySetInnerHTML={html(t)} />)}</ul>
        if (b.ul)
          return (
            <ul key={i}>
              {b.ul.map((t, k) => (typeof t === 'string' ? <li key={k}>{t}</li> : <li key={k}>{t.t}</li>))}
            </ul>
          )
        return null
      })}
    </>
  )
}

/** The terms, drawn over the modal with a way back. Opening this is what
 *  the receipt records — the prototype's answer to "what counts as opened"
 *  is "the document rendered", logged as open in the handoff. */
function TermsDocument({ form, onBack }: { form: AffForm; onBack: () => void }) {
  const back = useRef<HTMLButtonElement>(null)
  useEffect(() => back.current?.focus(), [])
  return (
    <div className="tcm-docview" role="document" aria-label={form.title}>
      <div className="tcm-docview__tab"><b>{form.title}</b></div>
      <div className="tcm-docview__body" tabIndex={0}>
        {form.docHeader ? <p className="tcm-docview__dt">{form.docHeader}</p> : null}
        {form.pages.map((p, i) => <DocBlocks key={i} blocks={p.blocks ?? []} />)}
      </div>
      <div className="tcm-docview__foot">
        <button ref={back} type="button" className="tcm-btn" onClick={onBack}>Back to the terms</button>
      </div>
    </div>
  )
}

/* ── The modal ──────────────────────────────────────────────────────────── */

const LABELS: Record<TcFieldId, string> = {
  first: 'First name',
  middle: 'Middle name',
  last: 'Last name',
  addr1: 'Address line 1',
  addr2: 'Address line 2',
  city: 'City',
  state: 'State',
  zip: 'ZIP',
}
const AUTOCOMPLETE: Record<TcFieldId, string> = {
  first: 'given-name',
  middle: 'additional-name',
  last: 'family-name',
  addr1: 'address-line1',
  addr2: 'address-line2',
  city: 'address-level2',
  state: 'address-level1',
  zip: 'postal-code',
}
const REQUIRED: TcFieldId[] = ['first', 'last', 'addr1', 'city', 'state', 'zip']

export function TermsModalPhased({
  onClose,
  initialPhase: initialProp,
  addressMode: modeProp,
  submitOutcome: outcomeProp,
  state: stateProp,
  form: formProp,
}: {
  onClose: () => void
  /** Overrides for the Design bar's three controls — tests and the handoff. */
  initialPhase?: TcPhase
  addressMode?: TcAddressMode
  submitOutcome?: TcSubmitOutcome
  /** The course's state — pre-selects the address's State. */
  state?: string
  /** The terms. The generic XCEL Terms and Conditions unless a state's own are passed. */
  form?: AffForm
}) {
  const phaseFlag = useFeatureFlag('tc-modal-phase')
  const modeFlag = useFeatureFlag('tc-modal-address').variant
  const outcomeFlag = useFeatureFlag('tc-modal-confirm').variant
  const initialPhase: TcPhase = initialProp ?? (phaseFlag.enabled && isTcPhase(phaseFlag.variant) ? phaseFlag.variant : '1')
  const mode: TcAddressMode = modeProp ?? ((modeFlag === 'with-terms' || modeFlag === 'before-you-begin') ? modeFlag : 'off')
  const outcome: TcSubmitOutcome = outcomeProp ?? (outcomeFlag === 'failed' ? 'failed' : 'confirmed')
  const noDoc = mode === 'before-you-begin'
  const courseState = stateProp ?? (noDoc ? 'GA' : 'FL')
  const form = formProp ?? FORMS.GEN_PRE_EN
  const chromeBottom = useChromeBottom()

  /* The profile pre-fills the names; the address too, where the profile has
     one (With the terms). Before you begin opens BECAUSE the address is
     incomplete, so its block is empty but for the course's State. */
  const [vals, setVals] = useState<TcVals>(() =>
    noDoc ? { ...PROFILE, addr1: '', addr2: '', city: '', state: courseState, zip: '' } : { ...PROFILE, state: courseState },
  )
  const [touched, setTouched] = useState<Partial<Record<TcFieldId, true>>>({})
  const [submitAttempted, setSubmitAttempted] = useState(false)
  const [facts, setFacts] = useState<Facts>(() => seed(initialPhase, mode, new Date()))
  const [docOpen, setDocOpen] = useState(false)
  /* Phases 0, 6 and 7a hold when the control opened the modal on them, so
     they can be looked at; walked to, they move on by themselves. */
  const held = useRef<TcPhase | null>(initialPhase)

  const fields = fieldsFor(mode)
  const valid = fields.every((id) => !fieldError(id, vals[id]))
  const phase = phaseOf(facts, mode, valid)
  const locked = phase === '6' || phase === '7a'

  useEffect(() => acquireBodyScrollLock(), [])

  /* ── Moving between phases ── */
  const openDocument = () => {
    setDocOpen(true)
    setFacts((f) => (f.openedAt ? f : { ...f, openedAt: new Date() }))
  }
  const setField = (id: TcFieldId, value: string) => {
    setVals((v) => ({ ...v, [id]: value }))
    /* The accuracy tick vouches for what is on screen, so an edit after it
       was ticked re-arms it (the doc's phase 4). */
    setFacts((f) => ({ ...f, identityTouched: true, accurate: false }))
  }
  const blurField = (id: TcFieldId) => setTouched((t) => (t[id] ? t : { ...t, [id]: true }))
  const submit = () => {
    held.current = null
    setSubmitAttempted(true)
    setFacts((f) => ({ ...f, submitting: true, result: null }))
  }
  const tryConfirm = () => {
    if (phase === '5' || phase === '7b') return submit()
    /* Confirm with gaps (phase 4): everything validates, focus moves to the
       first unmet control and its inline error shows. */
    setSubmitAttempted(true)
    const id = firstInvalid(mode, vals)
    const el = document.getElementById(id ? `tcm-${id}` : 'tcm-accurate')
    el?.focus()
  }
  const requestClose = useCallback(() => {
    if (locked) return
    /* Before you begin never blocks the course, so its X just closes; the
       T&C's X at 1–5 and 7b asks first, since leaving returns the learner to
       the course list (the doc's Abandoned row). */
    if (noDoc) return onClose()
    setFacts((f) => ({ ...f, leaving: true }))
  }, [locked, noDoc, onClose])

  /* The pretend server: ~1.2s, then what the control says. */
  useEffect(() => {
    if (!facts.submitting || held.current === '6') return
    const t = window.setTimeout(() => {
      setFacts((f) => ({ ...f, submitting: false, result: outcome === 'confirmed' ? 'ok' : 'failed' }))
    }, 1200)
    return () => window.clearTimeout(t)
  }, [facts.submitting, outcome])
  /* 7a: held long enough to be seen (~800ms), then into the course. */
  useEffect(() => {
    if (facts.result !== 'ok' || held.current === '7a') return
    const t = window.setTimeout(onClose, 800)
    return () => window.clearTimeout(t)
  }, [facts.result, onClose])

  /* Escape is the X; at 6 and 7a nothing dismisses. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (docOpen) return setDocOpen(false)
      if (facts.leaving) return setFacts((f) => ({ ...f, leaving: false }))
      requestClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [docOpen, facts.leaving, requestClose])

  /* ── Focus: lands on the one live control as each phase arrives — the
        document at 1, the tick at 2 (where the learner stays at 3: a focus
        on the names would count as being in them), Try again at 7b, Keep
        going on the leave dialog — and stays inside the dialog (Tab wraps). ── */
  const root = useRef<HTMLDivElement>(null)
  const liveTarget = facts.leaving
    ? 'tcm-keep-going'
    : phase === '1'
      ? 'tcm-document'
      : phase === '2'
        ? 'tcm-attest'
        : phase === '7b'
          ? 'tcm-confirm'
          : null
  useEffect(() => {
    if (docOpen) return
    const el = liveTarget ? document.getElementById(liveTarget) : null
    if (el) el.focus()
    else if (!root.current?.contains(document.activeElement)) root.current?.focus()
  }, [liveTarget, docOpen])
  const onKeyDownTrap = (e: ReactKeyboardEvent) => {
    if (e.key !== 'Tab' || !root.current) return
    const items = Array.from(
      root.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex="0"]'),
    ).filter((el) => el.offsetParent !== null)
    if (items.length === 0) return
    const first = items[0]
    const last = items[items.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  /* ── What the helper line says: the next action, never a count of failures ── */
  const fullName = [vals.first, vals.middle, vals.last].map((s) => s.trim()).filter(Boolean).join(' ')
  const recorded = `${fullName || 'you'} accepted the ${form.title} on ${dayStamp(new Date())}`
  const helper =
    phase === '1'
      ? 'Open the document above to continue'
      : phase === '2'
        ? 'Confirm you’ve read the terms'
        : phase === '3' || phase === '4'
          ? noDoc
            ? 'Add your home address, then confirm'
            : mode === 'with-terms'
              ? 'Check your name and address are correct, then confirm'
              : 'Check your name is correct, then confirm'
          : phase === '5' || phase === '7b'
            ? noDoc
              ? 'Ready to submit — this address is saved to your profile, so you won’t be asked again'
              : `Ready to submit — we’ll record that ${recorded}`
            : phase === '6'
              ? 'Confirming…'
              : ''

  const title = noDoc ? 'Before you begin' : form.title
  const showError = (id: TcFieldId) => (touched[id] || submitAttempted) && fieldError(id, vals[id])
  const identityOpen = noDoc || facts.attested

  const field = (id: TcFieldId): ReactNode => {
    const err = showError(id)
    const required = REQUIRED.includes(id)
    const common = {
      id: `tcm-${id}`,
      disabled: locked,
      'aria-invalid': err ? true : undefined,
      'aria-describedby': err ? `tcm-${id}-err` : undefined,
      autoComplete: AUTOCOMPLETE[id],
      onBlur: () => blurField(id),
      onFocus: () => setFacts((f) => (f.identityTouched ? f : { ...f, identityTouched: true })),
    }
    return (
      <div className={err ? 'tcm-field is-error' : 'tcm-field'} key={id}>
        <label htmlFor={`tcm-${id}`}>
          {LABELS[id]}
          {required ? null : <span className="tcm-opt"> (optional)</span>}
        </label>
        {id === 'state' ? (
          <select {...common} value={vals.state} onChange={(e) => setField('state', e.target.value)}>
            <option value="">Choose a state</option>
            {US_STATES.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
        ) : (
          <input
            {...common}
            type="text"
            value={vals[id]}
            inputMode={id === 'zip' ? 'numeric' : undefined}
            maxLength={id === 'zip' ? 10 : undefined}
            onChange={(e) => setField(id, e.target.value)}
          />
        )}
        {err ? <span id={`tcm-${id}-err`} className="tcm-err" role="alert">{err}</span> : null}
      </div>
    )
  }

  const confirmLabel = phase === '7b' ? 'Try again' : phase === '6' ? 'Confirming…' : 'Confirm'
  const confirmDisabled = !noDoc && (phase === '1' || phase === '2' || phase === '3') ? true : phase === '6'
  const confirmClass = phase === '5' || phase === '6' || phase === '7b' ? 'tcm-btn' : 'tcm-btn is-sec'

  return createPortal(
    <div className="tcm-scrim" style={{ ...SCRIM, top: chromeBottom }} data-phase={phase}>
      <div
        ref={root}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tcm-title"
        aria-busy={phase === '0' || phase === '6' || undefined}
        className="tcm-modal"
        tabIndex={-1}
        onKeyDown={onKeyDownTrap}
      >
        {phase === '0' ? (
          /* Phase 0 — the shell while entitlement and the T&C version resolve.
             Held when the control opened the modal on it; a click resolves. */
          <div
            className="tcm-opening"
            title="Click to resolve"
            onClick={() => {
              held.current = null
              setFacts((f) => ({ ...f, resolving: false }))
            }}
          >
            <div className="tcm-head">
              <h2 id="tcm-title">Opening your course</h2>
            </div>
            <div className="tcm-body">
              <div className="tcm-skeleton" aria-hidden>
                <i style={{ width: '82%' }} />
                <i style={{ width: '100%', height: 46 }} />
                <i style={{ width: '64%' }} />
              </div>
              <p className="tcm-helper" role="status">
                <span className="tcm-spin" aria-hidden /> Checking your course’s terms…
              </p>
            </div>
          </div>
        ) : phase === '7a' ? (
          /* 7a — brief success, then the course. */
          <div className="tcm-done" role="status" aria-live="polite">
            <span className="tcm-done__mark" aria-hidden><Check size={30} /></span>
            <h2 id="tcm-title">{noDoc ? 'Address saved' : 'Terms confirmed'}</h2>
            <p>{noDoc ? 'Opening your course…' : 'Opening your course…'}</p>
          </div>
        ) : (
          <>
            <div className="tcm-head">
              <h2 id="tcm-title">{title}</h2>
              {/* The close goes at 6 (and 7a), where a dismiss would orphan the record. */}
              {!locked ? (
                <button type="button" className="tcm-close" aria-label="Close" onClick={requestClose}>
                  <X size={18} aria-hidden />
                </button>
              ) : null}
            </div>
            <div className="tcm-body">
              {phase === '7b' ? (
                <div className="tcm-banner" role="alert">
                  <CircleExclamation size={16} aria-hidden />
                  <span>
                    <b>We couldn’t save your confirmation.</b> Nothing you entered is lost — try again, or close this and come
                    back later.
                  </span>
                </div>
              ) : null}

              {noDoc ? (
                <p className="tcm-intro">
                  Your state and license type require a home address on your certificate. Add it now and we’ll have it
                  ready when you finish. This is saved to your profile, so you won’t be asked again.
                </p>
              ) : (
                <>
                  <p className="tcm-intro">
                    Before you begin, you must open the link below to review the terms and conditions, then confirm that
                    you have read them.
                  </p>
                  {/* Phase 1's one live control. Inert once the modal is submitting. */}
                  <button
                    type="button"
                    id="tcm-document"
                    className={facts.openedAt ? 'tcm-doc is-opened' : 'tcm-doc'}
                    disabled={locked}
                    onClick={openDocument}
                  >
                    <FileText size={22} aria-hidden />
                    <span>{form.title}</span>
                    <ArrowUpRightFromSquare size={16} aria-hidden className="tcm-doc__ext" />
                  </button>
                  {/* Phase 2's receipt: what was recorded, with the time, for the life of the modal. */}
                  <div className="tcm-receipt-slot" role="status" aria-live="polite">
                    {facts.openedAt ? (
                      <div className="tcm-receipt">
                        <Check size={16} aria-hidden />
                        <span>
                          Document opened · <time dateTime={facts.openedAt.toISOString()}>{receiptStamp(facts.openedAt)}</time>
                        </span>
                      </div>
                    ) : null}
                  </div>
                  {/* The attestation — live from phase 2, the legal act in full. */}
                  <label className={`tcm-chk${facts.openedAt ? '' : ' is-inert'}`} htmlFor="tcm-attest">
                    <input
                      id="tcm-attest"
                      type="checkbox"
                      checked={facts.attested}
                      disabled={!facts.openedAt || locked}
                      aria-describedby="tcm-attest-note"
                      onChange={(e) => setFacts((f) => ({ ...f, attested: e.target.checked }))}
                    />
                    <span>I have read the {form.title} and swear the statements above are true</span>
                  </label>
                  <span id="tcm-attest-note" className="tcm-sr" aria-live="polite">
                    {facts.openedAt && !facts.attested ? 'You can now confirm you have read the terms.' : ''}
                  </span>
                </>
              )}

              {/* The identity block — revealed by the tick (phases 3–5); on
                  Before you begin it is the whole modal. Unticking collapses it
                  and keeps what was typed. */}
              {identityOpen ? (
                <div className={`tcm-identity${noDoc ? '' : ' has-rule'}`}>
                  {!noDoc ? (
                    <>
                      <p className="tcm-identity__lead">Your legal name, as it will appear on your certificate.</p>
                      <div className="tcm-row is-names">{(['first', 'middle', 'last'] as TcFieldId[]).map(field)}</div>
                    </>
                  ) : null}
                  {mode !== 'off' ? (
                    <div className="tcm-address">
                      {!noDoc ? <p className="tcm-identity__lead">Your home address, as it will appear on your certificate.</p> : null}
                      {field('addr1')}
                      {field('addr2')}
                      <div className="tcm-row is-address">{(['city', 'state', 'zip'] as TcFieldId[]).map(field)}</div>
                    </div>
                  ) : null}
                  {!noDoc ? (
                    <label className={`tcm-chk is-accuracy${showAccuracyError(submitAttempted, facts, valid) ? ' is-error' : ''}`} htmlFor="tcm-accurate">
                      <input
                        id="tcm-accurate"
                        type="checkbox"
                        checked={facts.accurate}
                        disabled={locked}
                        onChange={(e) => setFacts((f) => ({ ...f, accurate: e.target.checked, identityTouched: true }))}
                      />
                      <span>
                        I confirm that the information above is accurate
                        {showAccuracyError(submitAttempted, facts, valid) ? (
                          <span className="tcm-err" role="alert">Tick to confirm your details</span>
                        ) : null}
                      </span>
                    </label>
                  ) : null}
                </div>
              ) : null}
            </div>
            <p className="tcm-helper" role="status" aria-live="polite">
              {phase === '6' ? <span className="tcm-spin" aria-hidden /> : null}
              {helper}
            </p>
            <div className="tcm-foot">
              {noDoc && phase !== '6' ? (
                <button type="button" className="tcm-btn is-sec" onClick={onClose}>Not now</button>
              ) : null}
              <button
                type="button"
                id="tcm-confirm"
                className={confirmClass}
                disabled={confirmDisabled}
                aria-disabled={confirmDisabled || undefined}
                onClick={tryConfirm}
              >
                {confirmLabel}
              </button>
            </div>
          </>
        )}

        {docOpen ? <TermsDocument form={form} onBack={() => setDocOpen(false)} /> : null}

        {/* Abandoned — the X at any phase before 6 asks first, and says where leaving goes. */}
        {facts.leaving ? (
          <div className="tcm-leave" role="alertdialog" aria-modal="true" aria-labelledby="tcm-leave-title" aria-describedby="tcm-leave-body">
            <div className="tcm-leave__card">
              <h3 id="tcm-leave-title">Leave without confirming?</h3>
              <p id="tcm-leave-body">
                Your course stays locked until you’ve confirmed the terms. Leaving now takes you back to your course list;
                you can come back any time.
              </p>
              <div className="tcm-leave__foot">
                <button
                  type="button"
                  id="tcm-keep-going"
                  className="tcm-btn is-sec"
                  onClick={() => setFacts((f) => ({ ...f, leaving: false }))}
                >
                  Keep going
                </button>
                <button type="button" className="tcm-btn" onClick={onClose}>Leave</button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  )
}

/** The accuracy tick shows its one error only after Confirm was pressed
 *  with every field filled and the tick still off — the field errors come
 *  first, in reading order. */
function showAccuracyError(submitAttempted: boolean, facts: Facts, valid: boolean): boolean {
  return submitAttempted && valid && !facts.accurate && !facts.submitting && facts.result !== 'ok'
}

/* The page dimmed below the review chrome, the modal centred on what is left
   of it — V2's rule. `top` is set at render, so the centre moves with the bars. */
const SCRIM: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 55,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '24px 16px',
  boxSizing: 'border-box',
  background: 'var(--color-aff-scrim)',
}
