import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
} from 'react'
import { createPortal } from 'react-dom'
import { acquireBodyScrollLock } from '@/utils/bodyScrollLock'
import { ArrowUpRightFromSquare, Check, FileText, X } from '@/icons'
import { useFeatureFlag } from '@/context/FeatureFlagContext'
import {
  DOCS,
  MOMENTS,
  STATES,
  STATUS,
  bareId,
  docWordFor,
  FIELD_ROWS,
  introLineFor,
  type AffBlock,
  type AffEntry,
  type AffField,
  type AffForm,
  type AffidavitMoment,
} from '@/data/affidavitForms'
import type { AffidavitKind } from './AffidavitModal'
import { resolveAffidavit, withoutMiddle } from './affidavitModalV2Util'
import './affidavitModalV2.css'

/**
 * THE AFFIDAVIT MODAL, V2 — 2026-11-03, Afsana. A fork of `AffidavitModal`
 * (untouched, still what main shows), chosen at the call site by the
 * `atlas-affidavit-v2` flag.
 *
 * ⚠ IT IS HER AFFIDAVIT EXPLORER, IN THE PRODUCT. Every form, state and
 * moment comes from `affidavitForms.ts`, ported from the explorer verbatim;
 * this file is the explorer's `buildScreen` rebuilt in React, desktop only.
 * The explorer's filters are on the Design bar instead of on the page —
 * Moment (`affidavit-v2-moment`), State (`affidavit-v2-state`), Pattern
 * (`affidavit-v2-pattern`) and Line of authority (`affidavit-v2-loa`), the
 * last for the states that sign a form per line. Language left the bar on
 * 2026-11-11 (the documents carry both languages; see FeatureFlagContext). Left behind on purpose: the Full scroll pattern, the View
 * (device) control, the Question bank and the Notes.
 *
 * ⚠ THREE MOMENTS, NOT TWO. The explorer's are Before course begins, Before
 * course exam and After course exam, and V2 follows them. V1 and the Study
 * Journey still say "Pre-course" and "Study-manual Notice" (after the
 * coursework) — which is where the explorer has Florida's Study-manual notice
 * BEFORE the course. Afsana's call, 2026-11-03: V2 follows the explorer; the
 * journey's row names are not changed here. So the `kind` the call sites pass
 * (from Eric's Affidavit control or `?affidavit=1`) only OPENS the modal —
 * which affidavit it shows is the Moment control's.
 *
 * THE TWO PATTERNS, as the explorer gates them:
 *   · Pagination — one page at a time under progress segments. Next unlocks
 *     when the page has been scrolled to its end and its required fields are
 *     filled; the last page carries the form's own button (I Agree, Attest,
 *     Acepto…). Proctor / exam-monitor pages never block, so a reviewer can
 *     walk through without playing the proctor.
 *   · Link out — the document as a link (opening it shows it over the
 *     modal), an "I have read … and swear" checkbox, and the fields. Not
 *     offered after the course exam, or on a form marked `noLink`: those
 *     fall back to Pagination, as the explorer falls back to Full scroll.
 * Agreeing closes the modal onto Home, as V1's Continue does.
 *
 * ⚠ THE REVIEW CHROME STAYS UNCOVERED (V2's first change). The scrim starts
 * below the lowest `.cre-prototype-bar` / `.cre-demo-controls` and sits at
 * z-index 55 — above the product shell (≤ 51), under the bars' menus (60) —
 * so every bar control still answers while the modal is open.
 */
export type { AffidavitKind }

export type AffidavitPattern = 'page' | 'link'

/** Every bar that sits above the product — the dark review bar, then the demo
 *  and design controls. */
const CHROME_SELECTOR = '.cre-prototype-bar, .cre-demo-controls'

/** The window y where the review chrome ends, 0 when none is on screen. */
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

/* ── Picking the form (the explorer's `current` / `resolve`) ────────────── */

const MOMENT_IDS = MOMENTS.map((m) => m.id)
const asMoment = (v: string | undefined): AffidavitMoment =>
  MOMENT_IDS.includes(v as AffidavitMoment) ? (v as AffidavitMoment) : 'pre'

const docLabel = (id?: string) => DOCS.find((d) => d.id === id)?.label ?? 'Affidavit'
const formLabel = (e: AffEntry) =>
  e.m === 'pre' ? docLabel(e.doc) : e.m === 'exam' ? 'Pre-exam attestation' : 'Post-exam attestation'

/* ── Fields (the explorer's `flatList` / `prefillVals` / `filled`) ──────── */

type Vals = Record<string, string>

const flatList = (l: AffField[] | undefined): AffField[] =>
  (l ?? []).flatMap((x) =>
    x.flagGroup
      ? flatList(x.flagGroup)
      : x.depGroup
        ? flatList(x.items).map((y) => ({ ...y, _dep: x.depGroup }))
        : x.block
          ? []
          : x.row
            ? x.row
            : [x],
  )
const flatFields = (f: AffForm) => flatList(f.pages.flatMap((p) => p.fields ?? []).concat(f.fields))

const isoToday = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const SAMPLE_ADDR: Record<string, [string, string]> = {
  KY: ['Frankfort', '40601'], NV: ['Las Vegas', '89104'], OR: ['Portland', '97205'], OH: ['Columbus', '43215'],
  CA: ['Sacramento', '95814'], IL: ['Springfield', '62701'], MN: ['Saint Paul', '55102'], FL: ['Tallahassee', '32301'],
}

/** The learner's profile pre-populates the form, as in the explorer: Jordan
 *  Navarro, the invite flow's learner. Today's date is filled and locked. */
function prefillVals(f: AffForm, st: string): { vals: Vals; readOnly: string[] } {
  const today = isoToday()
  const [city, zip] = SAMPLE_ADDR[st] ?? ['Springfield', '62701']
  const P: Vals = {
    first: 'Jordan', middle: 'Lee', last: 'Navarro', addr1: '1420 Maple Avenue', addr2: 'Apt 3B', city, state: st, zip,
    phone: '(555) 214-7788', email: 'jordan.navarro@example.com', date: today, s_date: today, sigdate: today,
    examdate: today, examdt: `${today}T10:30`, examtime: '10:30', course: `${STATES[st] ?? ''} Life & Health Prelicensing`,
    // The name-only forms that keep one Full Name line (2026-11-04). On every
    // form with a signature the name is First / Middle / Last, pre-filled, and
    // the Student Signature box is left empty for the learner (2026-11-06).
    fullname: 'Jordan Lee Navarro',
  }
  const vals: Vals = {}
  const skip = f.noPrefill ?? []
  flatFields(f).forEach((x) => {
    if (!x.id || skip.includes(x.id)) return
    const fromProfile = x.sameAs ? P[x.sameAs] : P[x.id]
    if (fromProfile != null && (!x.options || x.options.includes(fromProfile))) vals[x.id] = fromProfile
  })
  const readOnly = ['date', 's_date', 'sigdate', ...(f.lock ?? [])].filter((k) => k in vals)
  return { vals, readOnly }
}

type FlatField = AffField & { _dep?: string }

function isFilled(list: FlatField[], vals: Vals): boolean {
  return list
    .filter((x) => x.required && !(x._dep && vals[x._dep] === 'y'))
    .every((x) => {
      // A read-only field carries its own value (MN's Name of Exam).
      const v = (x.readonly ? (x.value ?? '') : (vals[x.id ?? ''] ?? '')).trim()
      if (v === '') return false
      if (x.type === 'email' && v.indexOf('@') <= 0) return false
      if (x.digits && !new RegExp(`^\\d{${x.digits}}$`).test(v.replace(/[\s-]/g, ''))) return false
      return true
    })
}

/** A sample answer for one field, for the quick-fill below. Prefixed ids
 *  (`p_` the proctor's, `loc_` / `mail_` an address) borrow the profile's
 *  value for the bare id; the proctor is a second person, Alex Morgan. */
function sampleFor(x: FlatField, st: string): string {
  const id = x.id ?? ''
  const bare = id.replace(/^(p_|loc_|mail_)/, '')
  const proctor = id.startsWith('p_')
  if (x.type === 'checkbox') return 'y'
  if (x.type === 'radio' || x.type === 'select') return x.options?.includes(st) ? st : (x.options?.[0] ?? '')
  if (x.type === 'date') return isoToday()
  if (x.type === 'time') return '10:30'
  if (x.type === 'tel') return proctor ? '(555) 389-1204' : '(555) 214-7788'
  if (x.type === 'email') return proctor ? 'alex.morgan@example.com' : 'jordan.navarro@example.com'
  if (x.digits) return '123456789'.slice(0, x.digits)
  const [city, zip] = SAMPLE_ADDR[st] ?? ['Springfield', '62701']
  const S: Vals = {
    first: proctor ? 'Alex' : 'Jordan', middle: proctor ? 'J' : 'Lee', last: proctor ? 'Morgan' : 'Navarro',
    name: proctor ? 'Alex Morgan' : 'Jordan Lee Navarro', fullname: proctor ? 'Alex Morgan' : 'Jordan Lee Navarro',
    sig: proctor ? 'Alex Morgan' : 'Jordan Lee Navarro', addr1: proctor ? '88 Library Lane' : '1420 Maple Avenue', addr: '88 Library Lane',
    city, zip, license: '1234567', employer: 'Hennepin County Library', jobtitle: 'Librarian',
  }
  return S[bare] ?? 'Sample'
}

/** QUICK-FILL (2026-11-11, Afsana): a click on the top of the modal fills
 *  every required field still empty, so a review can reach the primary CTA
 *  without typing. What is already there — the profile's pre-fill, anything
 *  the reviewer typed, a locked field — is left as it is. */
function quickFill(f: AffForm, st: string, vals: Vals, readOnly: string[]): Vals {
  const next = { ...vals }
  flatFields(f).forEach((x) => {
    if (!x.id || !x.required || x.readonly || readOnly.includes(x.id)) return
    if (isFilled([x], next)) return
    next[x.id] = sampleFor(x, st)
  })
  return next
}

/* ── Rendering blocks and fields ────────────────────────────────────────── */

/** `p`, `ulh` and `olh` are HTML in the explorer's data (bold, links, line
 *  breaks) — authored copy in this repo, not user input. */
const html = (s: string) => ({ __html: s })

function Blocks({ blocks, whole = false }: { blocks: AffBlock[]; whole?: boolean }) {
  return (
    <>
      {blocks.map((b, i) => {
        if (whole && b.pageOnly) return null
        if (b.h) return <h3 key={i} className={b.u ? 'is-u' : undefined}>{b.h}</h3>
        if (b.h4) return <h4 key={i}>{b.h4}</h4>
        if (b.olh) return <ol key={i}>{b.olh.map((t, k) => <li key={k} dangerouslySetInnerHTML={html(t)} />)}</ol>
        if (b.ol) return <ol key={i}>{b.ol.map((t, k) => <li key={k}>{t}</li>)}</ol>
        if (b.closing) return <p key={i} className="aff2-closing">{b.closing}</p>
        if (b.p) return <p key={i} className={b.fine ? 'aff2-fine' : undefined} dangerouslySetInnerHTML={html(b.p)} />
        if (b.table)
          return (
            <table key={i} className="aff2-tbl">
              <thead>
                <tr><th colSpan={b.table.head.length}>{b.table.title}</th></tr>
                <tr>{b.table.head.map((c, k) => <th key={k}>{c}</th>)}</tr>
              </thead>
              <tbody>
                {b.table.rows.map((r, k) => <tr key={k}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}
              </tbody>
            </table>
          )
        if (b.ulh)
          return (
            <ul key={i} className={b.plain ? 'is-plain' : undefined}>
              {b.ulh.map((t, k) => <li key={k} dangerouslySetInnerHTML={html(t)} />)}
            </ul>
          )
        if (b.ul)
          return (
            <ul key={i}>
              {b.ul.map((t, k) =>
                typeof t === 'string' ? (
                  <li key={k}>{t}</li>
                ) : (
                  <li key={k}>{t.t}<ul>{t.sub.map((s, j) => <li key={j}>{s}</li>)}</ul></li>
                ),
              )}
            </ul>
          )
        return null
      })}
    </>
  )
}

type FieldCtx = {
  uid: string
  form: AffForm
  vals: Vals
  readOnly: string[]
  set: (id: string, value: string) => void
  /** The ids a failed submit named, so the field can mark itself. Empty
   *  until the learner presses the button — see `AffidavitBody`. */
  bad: string[]
}

/**
 * THE LABEL, WITH ITS ASTERISK AND — AFTER A FAILED SUBMIT — ITS FLAG.
 *
 * ⚠ A NODE, NOT A STRING. It was interpolated (`${label} *`), which left
 * nowhere to put the "Required" flag except a second element under the
 * field — and a message line that appears on submit makes the form grow and
 * reflow under the cursor. In the label it costs no height.
 */
function FieldLabel({ x, bad }: { x: AffField; bad: boolean }) {
  return (
    <>
      {x.label ?? ''}
      {x.required ? ' *' : ''}
      {bad ? <span className="aff2-req">Required</span> : null}
    </>
  )
}

function Field({ x, ctx }: { x: AffField; ctx: FieldCtx }) {
  const id = `${ctx.uid}-${x.id}`
  /* ⚠ BOTH THE CLASS AND THE ATTRIBUTE, from the one source. The CSS needs
     `[aria-invalid]` to outrank the resting border rules, and a screen
     reader needs it to announce the field as invalid; setting one without
     the other is how the red border silently stops appearing. */
  const bad = !!x.id && ctx.bad.includes(x.id)
  const invalid = bad || undefined
  const label = <FieldLabel x={x} bad={bad} />
  const v = ctx.vals[x.id ?? ''] ?? ''
  const set = (value: string) => x.id && ctx.set(x.id, value)

  if (x.type === 'staticsig')
    return (
      <div className="aff2-sig">
        <span>{x.label}</span>
        <img src={x.img} alt="Signature of the XCEL Solutions Compliance Manager" width={290} height={95} />
      </div>
    )
  if (x.readonly)
    return (
      <div>
        <label htmlFor={id}>{label}</label>
        <input id={id} type="text" readOnly value={x.value ?? ''} className="is-ro" />
      </div>
    )
  if (x.type === 'radio')
    return (
      <fieldset className="aff2-radio">
        <legend>{label}</legend>
        {(x.options ?? []).map((o, i) => (
          <label key={o} htmlFor={`${id}-${i}`}>
            <input
              type="radio"
              id={`${id}-${i}`}
              name={id}
              value={o}
              checked={o === v}
              required={x.required}
              onChange={() => set(o)}
            />
            <span>{o}</span>
          </label>
        ))}
      </fieldset>
    )
  if (x.type === 'checkbox')
    return (
      <label className="aff2-chk" htmlFor={id}>
        <input
          id={id}
          type="checkbox"
          checked={v === 'y'}
          required={x.required}
          aria-invalid={invalid}
          onChange={(e) => set(e.target.checked ? 'y' : '')}
        />
        <span>{label}</span>
      </label>
    )
  if (x.type === 'select')
    return (
      <div>
        <label htmlFor={id}>{label}</label>
        <select
          id={id}
          value={v}
          required={x.required}
          aria-invalid={invalid}
          autoComplete={x.ac}
          onChange={(e) => set(e.target.value)}
        >
          <option value="">{x.placeholder}</option>
          {(x.options ?? []).map((o) => <option key={o}>{o}</option>)}
        </select>
      </div>
    )
  const ro = !!x.id && ctx.readOnly.includes(x.id)
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={x.type ?? 'text'}
        value={v}
        readOnly={ro}
        required={x.required && !ro}
        aria-invalid={invalid}
        aria-readonly={ro || undefined}
        className={ro ? 'is-ro' : undefined}
        autoComplete={x.ac}
        inputMode={x.inputmode as HTMLAttributes<HTMLInputElement>['inputMode']}
        maxLength={x.maxlength}
        placeholder={x.placeholder}
        onChange={(e) => set(e.target.value)}
      />
      {x.help ? <span className="aff2-hint">({x.help})</span> : null}
    </div>
  )
}

function FieldItem({ x, ctx }: { x: AffField; ctx: FieldCtx }): ReactNode {
  if (x.depGroup)
    return (
      <div className="aff2-dep" hidden={ctx.vals[x.depGroup] === 'y'}>
        {(x.items ?? []).map((y, i) => <FieldItem key={y.id ?? i} x={y} ctx={ctx} />)}
      </div>
    )
  if (x.flagGroup)
    return (
      <div className="aff2-flag aff2-flag-grp">
        {x.flagGroup.map((y, i) => <FieldItem key={y.id ?? i} x={y} ctx={ctx} />)}
      </div>
    )
  /* ⚠ `flagFields` IS NOT DRAWN (2026-11-04, Afsana: "remove the red
     highlite for the checkbox"). In the explorer it boxes one field in red,
     and on every form that uses it the field is the same one — "I confirm
     that the above information is accurate". That box is there because the
     form is pre-populated, in full or in part, from the learner's profile,
     and the learner has to vouch for what was filled in for them; it stays
     required, it just no longer looks like an error. Dropped here rather
     than in `affidavitForms.ts`, which stays verbatim with the explorer.
     The red `flagGroup` sections (names, SSN) are a different setting and
     are untouched. */
  if (x.block) return <div className="aff2-fblock"><Blocks blocks={[x.block]} /></div>
  if (x.row)
    return (
      <div className={`aff2-row${rowKind(x.row)}`}>
        {x.row.map((y, i) => <Field key={y.id ?? i} x={y} ctx={ctx} />)}
      </div>
    )
  /* ⚠ THE SIGNING DATE IS NOT DRAWN AS A FIELD (2026-12-03). It reads
     "DATED 3 DECEMBER 2026" in the footer instead — see `DATED_IDS`. */
  if (x.id && DATED_IDS.includes(x.id)) return null
  return <Field x={x} ctx={ctx} />
}

/**
 * WHICH OF THE THREE PAIRINGS A ROW IS, by the ids in it.
 *
 * ⚠ DERIVED, NOT DECLARED. The alternative was a `kind` on the row in
 * `affidavitForms.ts` — fifty-odd rows to label by hand across fifteen
 * states, each one a chance to label it wrong, on a file that is otherwise
 * verbatim from the source documents. The ids already say what the row is.
 *
 * ⚠ AND IT READS THE SAME LIST THAT MADE THE ROW. `FIELD_ROWS` is what
 * pairs the fields in `affidavitForms.ts`; this gives each pairing its
 * ratios. One list, so a row cannot exist with no class or a class with no
 * row. `bareId` comes from there too: the proctor's address (`p_addr1`),
 * the exam location's (`loc_city`) and Minnesota's mailing block
 * (`mail_zip`) get the same ratios as the learner's own, because three
 * people's addresses laying out differently would read as three different
 * kinds of address.
 */
/** One class per entry in FIELD_ROWS, in its order. */
const ROW_CLASSES = [' aff2-row--addr', ' aff2-row--csz', ' aff2-row--pe']
function rowKind(row: AffField[]): string {
  const ids = row.map((y) => bareId(y.id)).join(',')
  const at = FIELD_ROWS.findIndex((want) => want.join(',') === ids)
  return at < 0 ? '' : (ROW_CLASSES[at] ?? '')
}

/**
 * THE FIELDS THAT ARE TODAY'S DATE — filled and locked by `prefillVals`,
 * and as of 2026-12-03 not drawn in the field stack at all.
 *
 * ⚠ `examdate` IS NOT ONE OF THEM. The date of the exam is a question the
 * learner answers; these three are the date the system is recording. The
 * audit counted fourteen of them — a greyed input carrying a required
 * asterisk on something nobody can edit.
 *
 * ⚠ THE VALUE STILL RIDES ALONG, in a hidden input, so nothing downstream
 * changes. What goes is the row, not the data.
 */
const DATED_IDS = ['date', 's_date', 'sigdate']

/** "3 DECEMBER 2026" — the month spelled out, because 11/12/2026 reads as
 *  two different days either side of the Atlantic. */
function datedLabel(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  return `${d} ${MONTHS[m - 1]} ${y}`
}
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

function Fields({ list, ctx }: { list: AffField[] | undefined; ctx: FieldCtx }) {
  if (!list || list.length === 0) return null
  return <div className="aff2-fld">{list.map((x, i) => <FieldItem key={x.id ?? i} x={x} ctx={ctx} />)}</div>
}

/**
 * WHO MUST ACT — one line, and only where two people touch one document.
 *
 * ⚠ THE FILLED BOX IS GONE (2026-12-03, the width study's second audit).
 * It spent about 60px saying one thing twice: "STUDENT ACTION REQUIRED"
 * over "Must be completed and signed by the student" carry identical
 * information. Of twenty banners, TEN sat on single-actor forms — telling
 * a learner, in a modal only the learner can open, that they are the
 * learner. Those render nothing now.
 *
 * ⚠ WHAT SURVIVES IS THE HANDOVER. On the five two-page forms the document
 * genuinely changes hands, and there the line is the page indicator's: it
 * names the page and then who that page belongs to. That is the one case
 * where the information was never redundant.
 *
 * ⚠ AND IT GOES FROM BOTH SKINS, which is worth stating plainly. The
 * Design bar's "Affidavit modal" switch is ONE markup and a block of
 * scoped CSS — that is the whole point of it — so there was no way to drop
 * the filled box under the house style and keep it under Afsana's. The
 * `Banner` component and its `.aff2-banner` rules are gone with it.
 */
function WhoBanner({
  who,
  form,
  signs,
  page,
  pages,
}: {
  who?: 'student' | 'proctor'
  form: AffForm
  signs?: AffField[]
  /** 0-based, and only passed on the paginated path. */
  page?: number
  pages?: number
}) {
  if (!who) return null
  /* ⚠ SINGLE-ACTOR FORMS DRAW NOTHING. One page, or a form whose every page
     is the same person's — there is nobody to hand it to. */
  if (!pages || pages < 2) return null
  const student = who === 'student'
  if (student && !flatList(signs).some((x) => x.id === 'sig')) return null
  // The document's word for them — "exam monitor" on CO, CT and WI, "the proctor" on WV and MN —
  // and "signed" when they sign there (2026-11-10, Afsana).
  const text = student
    ? 'to be completed and signed by you'
    : `to be completed by ${form.proctorWord ?? 'the proctor'}`
  return (
    <p className={student ? 'aff2-actor' : 'aff2-actor is-proctor'} role="note">
      Page {(page ?? 0) + 1} of {pages} · <b>{student ? 'You' : 'Proctor'}</b> — {text}
    </p>
  )
}

/* ── The modal ──────────────────────────────────────────────────────────── */

export function AffidavitModalV2({
  onClose,
  onAgree,
  moment: momentProp,
  state: stateProp,
  language: languageProp,
  lineOfAuthority: loaProp,
}: {
  /** Accepted for parity with V1's call sites; V2's Moment control decides
   *  which affidavit shows (see the header). */
  kind?: AffidavitKind
  onClose: () => void
  /**
   * SIGNING IS NOT THE SAME EVENT AS LEAVING — 2026-12-01,
   * `feat/atlas-affidavit-stages`.
   *
   * The form's own button (I Agree, Attest, Acepto…) fired `onClose`, which
   * a caller cannot tell from the ✕ or Escape. The affidavit journey needs
   * them apart: attesting opens the exam, walking away leaves the learner at
   * the door.
   *
   * ⚠ OPTIONAL, AND ABSENT IS WHAT THIS MODAL ALWAYS DID — it falls back to
   * `onClose`, so every existing call site is unchanged by construction.
   */
  onAgree?: () => void
  /* ⚠ A `dismissible` PROP LIVED HERE FOR A DAY (2026-12-01 to 2026-12-02)
     and is gone. It hid the ✕ and stopped Escape, for the reading that the
     post-exam affidavit being "the only way forward" meant the modal itself
     had to be the wall. Jillienne, 2026-12-02: "there should be an X in all
     of the forms to be able to close out. it will not progress them forward,
     they will still be blocked." The wall is the STAGE — closing returns the
     learner to a Home that still withholds the certificate — so EVERY
     affidavit closes, and this modal is back to one way out and one way on.
     Nothing in it was kept: the ✕ and the Escape listener are
     unconditional again. */
  /** Overrides for the Design bar's controls — tests and the handoff. */
  moment?: AffidavitMoment
  state?: string
  language?: string
  lineOfAuthority?: string
  initialAgreed?: boolean
}) {
  const momentFlag = useFeatureFlag('affidavit-v2-moment').variant
  const stateFlag = useFeatureFlag('affidavit-v2-state').variant
  /* The Design bar's "Affidavit modal" (Jill, 2026-11-10) — Afsana's original
     skin, or the house style. One class on the root; every rule that differs
     is scoped to it in `affidavitModalV2.css`, so the markup is identical
     either way and the two arms cannot drift. */
  const houseStyle = useFeatureFlag('affidavit-modal-house-style').variant === 'house-style'
  const loaFlag = useFeatureFlag('affidavit-v2-loa').variant
  const middleFlag = useFeatureFlag('affidavit-v2-middle').variant
  const moment = asMoment(momentProp ?? momentFlag)
  const state = stateProp ?? stateFlag ?? 'FL'
  /* No language control since 2026-11-11 (Afsana, on Amrita's word): a
     document in both languages is shown whole, so the modal is English. The
     prop stays so the kept Spanish forms can still be rendered by a test. */
  const language = languageProp ?? 'English'
  const lineOfAuthority = loaProp ?? loaFlag ?? 'Life & Health'
  const chromeBottom = useChromeBottom()
  /* The quick-fill, reached from the header (see `quickFill`). */
  const body = useRef<{ fill: () => void }>(null)

  /* Home stays put while the modal is up (2026-11-10, Afsana): only the
     modal scrolls, and the learner leaves by agreeing or by its X. The same
     refcounted lock the shared Modal and Sheet use, so <html> is locked too. */
  useEffect(() => acquireBodyScrollLock(), [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const resolved = resolveAffidavit(moment, state, language, lineOfAuthority)
  const { entry, loa } = resolved
  const form = resolved.form && middleFlag === 'hide' ? withoutMiddle(resolved.form) : resolved.form
  /* LINK OUT IS THE PATTERN (2026-11-10, Afsana): the Design bar's Pagination
     choice is gone. Pagination is not a choice but part of the forms that
     need it — where the student and the exam monitor each have a page (CO,
     CT, MN, WV, WI after the exam), and any `noLink` form — which show in
     full. Every other form links out, after the exam too (CA, IL, OH, NY). */
  const pattern: AffidavitPattern = form?.noLink || form?.pages.some((p) => p.who === 'proctor') ? 'page' : 'link'
  const title = form
    ? form.title
    : entry
      ? `${STATES[entry.st]}: ${formLabel(entry)}${loa ? ` (${loa})` : ''}`
      : `${STATES[state] ?? state}: no affidavit`

  return createPortal(
    <div style={{ ...SCRIM, top: chromeBottom }}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="affidavit-v2-title"
        lang={form?.lang}
        className={houseStyle ? 'aff2-modal is-house' : 'aff2-modal'}
      >
        {/* A click anywhere on the top fills the required fields (2026-11-11,
            Afsana) — a review shortcut, so it has no visible affordance
            beyond the tooltip. The ✕ stops the click from reaching it. */}
        <div className="aff2-head" onClick={() => body.current?.fill()} title="Click to fill the required fields">
          <h2 id="affidavit-v2-title">{title}</h2>
          <button
            type="button"
            className="aff2-close"
            aria-label="Close"
            onClick={(e) => {
              e.stopPropagation()
              onClose()
            }}
          >
            <X size={18} aria-hidden />
          </button>
        </div>
        {form ? (
          /* Keyed so a new form, state or pattern starts from page one with
             fresh answers — the explorer's Reset preview, done by the bar. */
          <AffidavitBody
            key={`${moment}|${state}|${lineOfAuthority}|${language}|${pattern}|${middleFlag}`}
            form={form}
            moment={moment}
            state={state}
            pattern={pattern}
            onAgree={onAgree ?? onClose}
            ref={body}
          />
        ) : (
          <>
            <div className="aff2-empty">
              <b>{entry ? STATUS[entry.status] : 'No affidavit here'}</b>
              {entry && entry.status === 'received'
                ? `The ${formLabel(entry).toLowerCase()} for ${STATES[entry.st]} hasn’t been added yet.`
                : entry
                  ? 'There’s no document to show for this state yet.'
                  : `${
                      // `GEN` is not a state, so it does not read as one.
                      state === 'GEN' ? 'There’s no non-state specific affidavit' : `${STATES[state] ?? state} has no affidavit`
                    } ${MOMENTS.find((m) => m.id === moment)?.label.toLowerCase()}. Pick another state or moment on the Design bar.`}
            </div>
            <div className="aff2-foot">
              <button type="button" className="aff2-btn" disabled>Confirm</button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  )
}

/** The linked document, drawn over the affidavit with a "Back to the
 *  affidavit" button. ⚑ UNWIRED 2026-11-10, Afsana: clicking the link in
 *  Link out now only marks the document opened ("Document opened." stays),
 *  and nothing shows what the document looks like. Kept so bringing it back
 *  is a re-wire: in AffidavitBody's Link out branch, add a `docOpen` state,
 *  set it in the link's onClick beside `setOpened(true)`, and render
 *  `{docOpen ? <LinkedDocument form={form} onBack={() => setDocOpen(false)} /> : null}`
 *  after `.aff2-foot`. The `.aff2-doc` styles were never removed. The tests
 *  still render it directly, to pin each document's text. */
export function LinkedDocument({ form, onBack }: { form: AffForm; onBack: () => void }) {
  return (
    <div className="aff2-doc" role="document" aria-label={form.title}>
      <div className="aff2-tab"><b>{form.title}</b></div>
      <div className="aff2-docbody" tabIndex={0}>
        {form.docHeader ? <p className="aff2-dt">{form.docHeader}</p> : null}
        {form.pages.map((p, i) => <Blocks key={i} blocks={p.blocks ?? []} whole />)}
      </div>
      <div className="aff2-docfoot">
        <button type="button" className="aff2-btn" onClick={onBack}>
          Back to the affidavit
        </button>
      </div>
    </div>
  )
}

function AffidavitBody({
  form,
  moment,
  state,
  pattern,
  onAgree,
  ref,
}: {
  form: AffForm
  moment: AffidavitMoment
  state: string
  pattern: AffidavitPattern
  onAgree: () => void
  ref?: Ref<{ fill: () => void }>
}) {
  const uid = 'aff2'
  const [{ vals, readOnly }, setForm] = useState(() => prefillVals(form, state))
  const [page, setPage] = useState(0)
  const [reached, setReached] = useState<Record<number, boolean>>({})
  const [opened, setOpened] = useState(false)
  const terms = useRef<HTMLDivElement>(null)
  /*
   * ⚠ A TWO-PAGE FORM HOLDS AT ITS TALLER PAGE (2026-12-02, the width study).
   *
   * Wisconsin collapsed 407px between page 1 and page 2 — the buttons moved
   * out from under the cursor at the exact moment the learner had just
   * pressed one. Colorado and Connecticut moved 177px.
   *
   * ⚠ IT IS A FLOOR, NOT A HEIGHT. The tallest page seen so far becomes a
   * `min-height` on the scrolling region, so the box never shrinks on the
   * way forward and never jumps on the way Back. `max-height` still caps it,
   * so a long page scrolls rather than pushing the modal off-screen.
   *
   * ⚠ MEASURED, NOT DECLARED — the pages are 34 forms' worth of state
   * documents and nothing in the data knows how tall they render. jsdom has
   * no layout, so `scrollHeight` is 0 there and this stays inert in the
   * suite; what the tests can pin is that it only ever grows.
   */
  const [floor, setFloor] = useState(0)
  useLayoutEffect(() => {
    const h = terms.current?.scrollHeight ?? 0
    if (h > floor) setFloor(h)
  }, [page, floor])
  const last = form.pages.length - 1

  /*
   * WHAT A FAILED SUBMIT FOUND — the ids it named, and the sentence for the
   * summary. Empty until the learner presses the button: `:invalid` and a
   * red border on an untouched form would be scolding someone for not
   * having filled in a form they have just opened.
   */
  const [bad, setBad] = useState<string[]>([])
  const [problem, setProblem] = useState<string | null>(null)
  const summary = useRef<HTMLDivElement>(null)

  const set = useCallback((id: string, value: string) => {
    setForm((prev) => ({ ...prev, vals: { ...prev.vals, [id]: value } }))
    /* Answering a field clears its own flag, so the red does not sit there
       while the learner works through the list. */
    setBad((prev) => (prev.includes(id) ? prev.filter((k) => k !== id) : prev))
  }, [])
  const ctx: FieldCtx = { uid, form, vals, readOnly, set, bad }

  /* The quick-fill also clears the two gates that are not fields: the
     document counts as opened (Link out), and every page as read to its
     end (Pagination), so the primary CTA comes on. */
  useImperativeHandle(ref, () => ({
    fill: () => {
      // `linkread` is Link out's own "I have read …" box, not one of the form's fields.
      const extra: Vals = pattern === 'link' ? { linkread: 'y' } : {}
      setForm((prev) => ({ ...prev, vals: { ...quickFill(form, state, prev.vals, prev.readOnly), ...extra } }))
      setOpened(true)
      setReached(Object.fromEntries(form.pages.map((_, i) => [i, true])))
    },
  }), [form, state, pattern])

  /* Scrolled to the end of this page? A page shorter than the box is read on
     arrival. Pagination only — Link out has no scroll gate. */
  const check = useCallback(() => {
    const el = terms.current
    if (!el || pattern !== 'page') return
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 8) setReached((r) => (r[page] ? r : { ...r, [page]: true }))
  }, [page, pattern])
  useEffect(() => {
    terms.current?.scrollTo?.({ top: 0 })
    const id = requestAnimationFrame(check)
    return () => cancelAnimationFrame(id)
  }, [page, check])

  /* Proctor / exam-monitor pages don't block Pagination (the explorer's
     `skipProc`), so a walkthrough can move on without filling them. */
  const procPages = form.pages.filter((p) => p.who === 'proctor')
  const required = (list?: AffField[]): FlatField[] => {
    if (pattern !== 'page') return list ? flatList(list) : flatFields(form)
    if (list) return procPages.some((p) => p.fields === list) ? [] : flatList(list)
    return flatList(form.pages.filter((p) => p.who !== 'proctor').flatMap((p) => p.fields ?? []).concat(form.fields))
  }
  /** The required fields of this list that are still unanswered, in the
   *  order they are drawn — so the summary names them the way the form
   *  reads rather than the way the data happens to be stored. */
  const missing = (list?: AffField[]): FlatField[] =>
    required(list).filter((x) => !isFilled([x], vals))

  /*
   * ⚠ THE BUTTON IS ALWAYS ENABLED, AND THIS IS WHY IT HAS TO BE. A
   * disabled button is not focusable and screen readers skip it, so a
   * learner who could not finish the form had no way to find out WHAT was
   * stopping them — the only signal was a `title` on a control they could
   * not reach. The gate has not moved; it has become something that
   * answers back.
   *
   * ⚠ AND IT ANSWERS IN THE FOOTER. `.aff2-terms` scrolls, so a message
   * rendered there can sit above or below the visible area — in production
   * one does, with its own label out of view. The footer never scrolls.
   *
   * ⚠ THE COUNT IS IN THE SENTENCE. Production says "Still needed: complete
   * the required fields" whether one field is missing or six.
   */
  const names = (list: FlatField[]) =>
    list.map((x) => (x.label ?? '').replace(/\s*\*$/, '')).filter(Boolean)
  const say = (list: FlatField[]) => {
    const n = names(list)
    if (n.length === 0) return 'Something on this page is still needed.'
    if (n.length === 1) return `${n[0]} is still needed.`
    if (n.length <= 4) return `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]} are still needed.`
    return `${n.length} fields are still needed, starting with ${n[0]}.`
  }
  /** Runs the gates in the order the learner meets them, and returns the
   *  first thing in the way — or null when there is nothing. */
  const block = (list: FlatField[], gate?: string | null): string | null => {
    if (gate) return gate
    return list.length ? say(list) : null
  }
  const refuse = (list: FlatField[], message: string) => {
    setBad(list.map((x) => x.id ?? '').filter(Boolean))
    setProblem(message)
    /* Moves focus to the summary rather than to the first bad field: the
       summary says how many there are, and a learner dropped straight into
       field three of six has no way to know that. */
    requestAnimationFrame(() => summary.current?.focus())
  }
  const pass = () => {
    setBad([])
    setProblem(null)
  }
  /* ⚠ `Confirm` IS THE WORD (2026-11-13, decided in the affidavit review).
     It was `I Agree`, with six variations carried per form; the attestation
     is already made by the checkboxes above the button, so the button is the
     act of submitting and says so once. `agreeLabel` survives for the three
     Spanish forms, which name their own button in their own text. */
  const agreeLabel = form.agreeLabel ?? 'Confirm'

  /*
   * THE DATE THIS WILL BE SIGNED ON, as a statement in the footer.
   *
   * ⚠ THE VALUE RIDES IN A HIDDEN INPUT so nothing downstream changes — the
   * form still carries `date` / `s_date` / `sigdate`, they are simply no
   * longer drawn as greyed boxes with a required asterisk on something
   * nobody can type in.
   */
  const datedIso = DATED_IDS.map((k) => vals[k]).find(Boolean)
  const dated = datedIso ? (
    <>
      <span className="aff2-dated">Dated {datedLabel(datedIso)}</span>
      {DATED_IDS.filter((k) => vals[k]).map((k) => <input key={k} type="hidden" name={k} value={vals[k]} />)}
    </>
  ) : null
  /* The one loud element. `tabIndex={-1}` so focus can be moved to it
     without putting a stop in the tab order. */
  const summaryNode = problem ? (
    <div ref={summary} className="aff2-summary" role="alert" tabIndex={-1}>
      <span>
        <b>Not quite finished</b>
        <span>{problem}</span>
      </span>
    </div>
  ) : null

  if (pattern === 'link') {
    /*
     * ⚠ THE GATES ARE NOW MESSAGES, in the order the learner meets them:
     * open the document, swear to it, then answer what is left. Each one
     * used to be an invisible reason a disabled button did nothing.
     */
    const onSubmit = () => {
      const gate = !opened
        ? `Open ${form.title} first — the ${docWordFor(form)} has to be reviewed before you can confirm.`
        : vals.linkread !== 'y'
          ? 'Tick the box to swear the statements above are true.'
          : null
      const out = missing().filter((x) => x.id !== 'linkread')
      const why = block(out, gate)
      if (why) return refuse(gate ? [] : out, why)
      pass()
      onAgree()
    }
    const hasFields = flatFields(form).length > 0
    return (
      <form className="aff2-form" noValidate onSubmit={(e) => { e.preventDefault(); onSubmit() }}>
        <div ref={terms} className="aff2-terms" tabIndex={0} aria-label="Affidavit text">
          <WhoBanner who={form.who} form={form} signs={flatFields(form)} />
          {/* ⚠ WHY, NOT HOW (2026-12-02, the width study). It named the
              document three times in forty pixels and never said why the
              learner had been stopped; `introLineFor` in affidavitForms.ts
              carries the decision and the question still open on it. */}
          <p>{introLineFor(moment, state)}</p>
          <button
            type="button"
            className="aff2-link"
            onClick={() => setOpened(true)}
          >
            <FileText size={26} aria-hidden />
            <span>{form.title}</span>
            <ArrowUpRightFromSquare size={20} aria-hidden className="aff2-ext" />
          </button>
          {opened ? (
            <div className="aff2-status" role="status">
              <Check size={18} aria-hidden />
              Document opened.
            </div>
          ) : null}
          <Fields
            ctx={ctx}
            list={[
              {
                id: 'linkread',
                type: 'checkbox',
                required: true,
                label: `I have read ${form.title} and swear the statements above are true`,
              },
            ]}
          />
          {hasFields ? (
            <>
              <hr className="aff2-rule" />
              {form.linkKeep != null ? <Blocks blocks={form.pages[form.linkKeep]?.blocks ?? []} /> : null}
              {form.pages.map((p, i) =>
                p.fields ? (
                  <div key={i}>
                    <WhoBanner who={p.who} form={form} signs={p.fields} />
                    <Fields list={p.fields} ctx={ctx} />
                  </div>
                ) : null,
              )}
              <Fields list={form.fields} ctx={ctx} />
              <Blocks blocks={form.after ?? []} />
            </>
          ) : null}
        </div>
        <div className="aff2-foot">
          {summaryNode}
          {dated}
          <button type="submit" className="aff2-btn">
            {agreeLabel}
          </button>
        </div>
      </form>
    )
  }

  const current = form.pages[page]
  const pageFields = current?.fields
  /*
   * ⚠ ENTER SUBMITS THE PAGE, NOT THE FORM. On a two-page affidavit page
   * one hands the document to the proctor; Enter there has to reach
   * Continue, and only the last page's Enter may reach Confirm. One
   * `onSubmit` on the wrapping form, branching on the page, is what gets
   * that right — a second `<form>` per page would nest, which is invalid.
   */
  const onSubmit = () => {
    const scrolled = !!reached[page]
    const gate = scrolled ? null : 'Scroll to the end of this page first.'
    if (page < last) {
      const out = missing(pageFields)
      const why = block(out, gate)
      if (why) return refuse(gate ? [] : out, why)
      pass()
      setPage(page + 1)
      return
    }
    const out = missing()
    const why = block(out, gate)
    if (why) return refuse(gate ? [] : out, why)
    pass()
    onAgree()
  }
  return (
    <form className="aff2-form" noValidate onSubmit={(e) => { e.preventDefault(); onSubmit() }}>
      <div className="aff2-prog" style={{ gridTemplateColumns: `repeat(${form.pages.length}, minmax(0, 1fr))` }}>
        {form.pages.map((_, k) => <i key={k} className={k <= page ? 'is-on' : undefined} />)}
      </div>
      <div
        ref={terms}
        className="aff2-terms"
        tabIndex={0}
        aria-label="Affidavit text"
        onScroll={check}
        style={floor ? { minHeight: floor } : undefined}
      >
        {/* A form that is the student's alone carries its banner at the top of the first page (2026-11-09). */}
        {current?.who ? (
          <WhoBanner who={current.who} form={form} signs={current.fields} page={page} pages={form.pages.length} />
        ) : (
          <WhoBanner
            who={page === 0 ? form.who : undefined}
            form={form}
            signs={flatFields(form)}
            page={page}
            pages={form.pages.length}
          />
        )}
        <Blocks blocks={current?.blocks ?? []} />
        <Fields list={pageFields} ctx={ctx} />
        {page === last ? (
          <>
            <Fields list={form.fields} ctx={ctx} />
            <Blocks blocks={form.after ?? []} />
          </>
        ) : null}
      </div>
      <div className="aff2-foot">
        {summaryNode}
        {page > 0 ? (
          <button
            type="button"
            className="aff2-btn is-sec"
            onClick={() => {
              pass()
              setPage(page - 1)
            }}
          >
            Back
          </button>
        ) : null}
        {page === last ? dated : null}
        <button type="submit" className="aff2-btn">
          {/* ⚠ `Continue`, NOT `Next` (2026-11-13). Page one of a two-page
              form submits nothing — it hands the form to the proctor — and
              `Next` reads as pagination rather than as passing a sworn
              document on. */}
          {page < last ? 'Continue' : agreeLabel}
        </button>
      </div>
    </form>
  )
}

/* The page dimmed below the review chrome, the modal centred on what is left
   of it — Home, not the whole window (2026-11-04, Afsana: "the modal needs to
   be at the center of the learner home screen"; the explorer pinned it 36
   down). `top` is set at render, so the centre moves with the bars. */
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
