import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AffidavitModal } from '@/components/e2e/AffidavitModal'
import { AffidavitModalV2, LinkedDocument } from '@/components/e2e/AffidavitModalV2'
import { resolveAffidavit, withoutMiddle } from '@/components/e2e/affidavitModalV2Util'
import { MemoryRouter } from 'react-router-dom'
import { FEATURE_FLAGS, FeatureFlagProvider, designControlsFor, useFeatureFlags } from '@/context/FeatureFlagContext'
import { ENTRIES, FIELD_ROWS, FORMS, NAMED_FORMS, SIGNED_FORMS, COMPLETION_DATE_NOTE, PROCTOR_FORMS, SSN_REASON, STATE_SPECIFIC_FORMS, STATES, bareId, type AffField, type AffidavitMoment } from '@/data/affidavitForms'

/**
 * AFFIDAVIT V2 — 2026-11-03, Afsana. The first change V2 makes: the modal
 * does not cover the review chrome. jsdom has no layout, so each case stands
 * the bars up as elements with a faked `getBoundingClientRect`, which is the
 * one thing `useChromeBottom` reads.
 */

/** A stand-in bar: an element with the bar's class whose box ends at `bottom`. */
function bar(className: string, bottom: number, height = 40): HTMLElement {
  const el = document.createElement('div')
  el.className = className
  el.getBoundingClientRect = () =>
    ({ top: bottom - height, bottom, height, left: 0, right: 0, width: 0, x: 0, y: 0 }) as DOMRect
  document.body.appendChild(el)
  return el
}

function scrimOf(): HTMLElement {
  return screen.getByRole('dialog').parentElement as HTMLElement
}

afterEach(() => {
  cleanup()
  document.body.innerHTML = ''
})

describe('AffidavitModalV2', () => {
  /* 2026-11-10, Afsana: Home does not scroll behind the modal, and every
     affidavit is the same size — Link out no longer shrinks to its content. */
  it('locks Home’s scrolling while it is open, and gives it back on close', () => {
    const { unmount } = render(<AffidavitModalV2 onClose={() => {}} moment="post" state="CA" />)
    expect([document.documentElement.style.overflow, document.body.style.overflow]).toEqual(['hidden', 'hidden'])
    unmount()
    expect([document.documentElement.style.overflow, document.body.style.overflow]).toEqual(['', ''])
  })

  it('is one size whatever the form or pattern: CA after the exam (Link out) as CT (pages)', () => {
    const cls = (state: string) => {
      const { unmount } = render(<AffidavitModalV2 onClose={() => {}} moment="post" state={state} />)
      const c = screen.getByRole('dialog').className
      unmount()
      return c
    }
    /* The Design bar's skin class rides along on the root (2026-11-10); what
       this pins is that the SIZE does not change with the form or pattern,
       so compare the two rather than spelling the class out. */
    expect(cls('CA')).toBe(cls('CT'))
    expect(cls('CA')).not.toMatch(/is-tall/)
    const css = readFileSync(resolve(__dirname, '../components/e2e/affidavitModalV2.css'), 'utf8')
    expect(css).toMatch(/\.aff2-modal \{[^}]*\bheight: 688px;/)
    expect(css).not.toMatch(/is-tall/)
  })

  it('dims the page from below the lowest bar, not from the top of the window', () => {
    bar('cre-prototype-bar', 44)
    bar('cre-demo-controls', 96)
    bar('cre-demo-controls', 140) // the design bar is a DemoBar too
    render(<AffidavitModalV2 onClose={() => {}} />)
    expect(scrimOf().style.top).toBe('140px')
  })

  it('follows the design bar when it is opened while the modal is up', async () => {
    bar('cre-prototype-bar', 44)
    render(<AffidavitModalV2 onClose={() => {}} />)
    expect(scrimOf().style.top).toBe('44px')
    await act(async () => {
      bar('cre-demo-controls', 120)
      await Promise.resolve() // MutationObserver callbacks are microtasks
    })
    expect(scrimOf().style.top).toBe('120px')
  })

  it('ignores a bar that is mounted but closed (zero height)', () => {
    bar('cre-prototype-bar', 44)
    bar('cre-demo-controls', 300, 0)
    render(<AffidavitModalV2 onClose={() => {}} />)
    expect(scrimOf().style.top).toBe('44px')
  })

  it('centres the modal on Home — the area below the bars — both ways', () => {
    bar('cre-prototype-bar', 44)
    render(<AffidavitModalV2 onClose={() => {}} />)
    expect(scrimOf().style.alignItems).toBe('center')
    expect(scrimOf().style.justifyContent).toBe('center')
  })

  it('covers the whole window when no bar is on screen (?chrome=off)', () => {
    render(<AffidavitModalV2 onClose={() => {}} />)
    expect(scrimOf().style.top).toBe('0px')
  })

  it('sits under the bars’ dropdown menus (60) and over the product shell (51)', () => {
    render(<AffidavitModalV2 onClose={() => {}} />)
    const z = Number(scrimOf().style.zIndex)
    expect(z).toBeGreaterThan(51)
    expect(z).toBeLessThan(60)
  })

  it('leaves V1 as it was: the whole window, at 1000', () => {
    bar('cre-prototype-bar', 44)
    render(<AffidavitModal onClose={() => {}} />)
    expect(scrimOf().style.top).toBe('')
    expect(scrimOf().style.zIndex).toBe('1000')
  })

  /* 2026-11-11, Afsana, on Amrita's word: the documents are kept as they are
     and carry both languages, so there is no language to choose — the modal
     is English, and the Spanish forms stay in the data, unwired. */
  it('has no language control: Florida and Non-state specific open in English', () => {
    expect(FEATURE_FLAGS.find((f) => f.key === 'affidavit-v2-language')).toBeUndefined()
    for (const v of ['jill-atlas-main', 'eric-atlas-e2e'])
      expect(designControlsFor(v, v === 'jill-atlas-main' ? 'jill' : 'eric').map((f) => f.label), v).not.toContain('Affidavit language')
    render(<AffidavitModalV2 onClose={() => {}} moment="pre" state="FL" />)
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(FORMS.FL_LH_EN!.title)
    cleanup()
    render(<AffidavitModalV2 onClose={() => {}} moment="pre" state="GEN" />)
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(FORMS.GEN_PRE_EN!.title)
    // Kept, so a restore is a re-wire.
    expect([FORMS.FL_LH_ES, FORMS.FL_PC_ES, FORMS.GEN_PRE_ES].every(Boolean)).toBe(true)
  })

  it('is on by default on this branch, scoped to both Homes that open it — and off the Design bar since 2026-11-19', () => {
    for (const key of ['atlas-affidavit-v2', 'affidavit-v2-moment', 'affidavit-v2-state', 'affidavit-v2-pattern', 'affidavit-v2-loa']) {
      const flag = FEATURE_FLAGS.find((f) => f.key === key)
      expect(flag?.defaultEnabled, key).toBe(true)
      // Off the learner bar (Eric: "hide all design controls, except for breakpoint") — the Feature Flag panel still has it.
      expect(flag?.surface, key).toBeUndefined()
      // jill-atlas-main is where the invite flow lands (END_TO_END_VERSION).
      expect(flag?.versions, key).toEqual(['jill-atlas-main', 'eric-atlas-e2e'])
    }
  })
})

/* The Affidavit Explorer's forms and patterns (2026-11-03). jsdom has no
   layout, so every page reads as scrolled to its end on arrival — the scroll
   gate itself is a browser check; what is pinned here is the rest. */
/* 2026-12-03, the width study: the filled banner is gone. What survives is
   ONE LINE on the five two-page forms, merged with the page indicator — it
   names the page and then whose page it is. Single-actor forms draw nothing,
   because telling a learner they are the learner was the half that said
   nothing. `actor()` reads that line; there is at most one. */
const actor = () => document.querySelector('.aff2-actor')?.textContent

describe('AffidavitModalV2 — the explorer’s forms', () => {
  /* Link out is the only pattern (2026-11-10): the document's text is behind
     its link. Since the same day the link only marks it opened and the modal
     shows no document, so this clicks it, checks nothing opened, and renders
     the (unwired) LinkedDocument for that form on its own to read it. */
  const openDoc = (moment: AffidavitMoment, state: string, language = 'English') => {
    fireEvent.click(document.querySelector('.aff2-link') as HTMLElement)
    expect(screen.queryByRole('document')).toBeNull()
    const { container } = render(<LinkedDocument form={resolveAffidavit(moment, state, language).form!} onBack={() => {}} />)
    return within(container)
  }
  const readAndSwear = () => fireEvent.click(screen.getByLabelText(/I have read .* and swear/))
  const ready = () => act(async () => { await new Promise((r) => requestAnimationFrame(() => r(null))) })

  it('lists every explorer state on the State control, then Non-state specific, and defaults to Florida before the course begins', () => {
    const states = Object.keys(STATES).filter((k) => k !== 'GEN')
    expect(FEATURE_FLAGS.find((f) => f.key === 'affidavit-v2-state')?.variants?.map((v) => v.value)).toEqual([
      ...states.sort((a, b) => STATES[a]!.localeCompare(STATES[b]!)),
      'GEN',
    ])
    render(<AffidavitModalV2 onClose={() => {}} />)
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(FORMS.FL_LH_EN!.title)
  })

  it('reads the Florida notice in Spanish when the course language is Spanish', () => {
    render(<AffidavitModalV2 onClose={() => {}} language="Spanish" />)
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(FORMS.FL_LH_ES!.title)
    expect(screen.getByRole('dialog').getAttribute('lang')).toBe('es')
  })

  it('picks Florida’s before-course notice by line of authority and language — all four', () => {
    const cases: [string, string, string][] = [
      ['Life & Health', 'English', 'FL_LH_EN'],
      ['Life & Health', 'Spanish', 'FL_LH_ES'],
      ['Property & Casualty', 'English', 'FL_PC_EN'],
      ['Property & Casualty', 'Spanish', 'FL_PC_ES'],
    ]
    for (const [loa, language, key] of cases) {
      render(<AffidavitModalV2 onClose={() => {}} moment="pre" state="FL" lineOfAuthority={loa} language={language} />)
      expect(screen.getByRole('heading', { level: 2 }).textContent, key).toBe(FORMS[key]!.title)
      cleanup()
    }
  })

  it('shows a state’s own line when it has no form for the chosen one', () => {
    // Ohio signs one after-exam form, for Property; asking for Life & Health still shows it.
    expect(resolveAffidavit('post', 'OH', 'English', 'Life & Health').form).toBe(FORMS.OH_POST_P)
    // A state with one form for every line ignores the control.
    expect(resolveAffidavit('pre', 'IL', 'English', 'Property & Casualty').form).toBe(FORMS.IL_PRE)
  })

  it('offers every line of authority the forms name — and Florida is the only state left that names one', () => {
    /* ⚠ COVERS, NOT EQUALS, SINCE 2026-11-13. California's and Ohio's
       post-exam affidavits were keyed to Life & Health and Property, which
       implied a split compliance's inventory does not have: one post-exam
       affidavit per state, signed by every line. Both are plain forms now,
       so Florida's two pre-course notices are the only variants left — and
       the `Property` ARM IS KEPT DELIBERATELY, because it is stored in
       `?ff=` pins and saved flag state and dropping it would silently move
       anyone holding it to Life & Health. */
    const lines = [...new Set(ENTRIES.flatMap((e) => Object.keys(e.variants ?? {})))].sort()
    expect(lines).toEqual(['Life & Health', 'Property & Casualty'])
    const arms = FEATURE_FLAGS.find((f) => f.key === 'affidavit-v2-loa')?.variants?.map((v) => v.value) ?? []
    for (const line of lines) expect(arms, line).toContain(line)
    expect(arms.filter((a) => !lines.includes(a))).toEqual(['Property'])
    /* …and the states that name a line are Florida alone. */
    expect([...new Set(ENTRIES.filter((e) => e.variants).map((e) => e.st))]).toEqual(['FL'])
  })

  it('says so when a state has no affidavit at that moment', () => {
    render(<AffidavitModalV2 onClose={() => {}} moment="post" state="FL" />)
    expect(screen.getByText(/Florida has no affidavit after course exam/)).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Confirm' }) as HTMLButtonElement).disabled).toBe(true)
  })

  /* 2026-11-10, Afsana: the Affidavit pattern is Link out and nothing else;
     Pagination is part of the forms that need it (after the course exam). */
  it('links out before the course exam, and offers no Pagination on the Design bar', () => {
    const flag = FEATURE_FLAGS.find((f) => f.key === 'affidavit-v2-pattern')!
    expect(flag.variants!.map((v) => v.value)).toEqual(['link'])
    expect(flag.defaultVariant).toBe('link')
    for (const [moment, state] of [['pre', 'IL'], ['pre', 'OH'], ['pre', 'KY'], ['exam', 'FL'], ['exam', 'GEN'], ['exam', 'CO']] as const) {
      const { unmount } = render(<AffidavitModalV2 onClose={() => {}} moment={moment} state={state} />)
      expect(screen.getByLabelText(/I have read .* and swear/), `${moment} ${state}`).toBeTruthy()
      expect(screen.queryByRole('button', { name: 'Continue' }), `${moment} ${state}`).toBeNull()
      unmount()
    }
  })

  it('pages through a form that needs it — Colorado after the exam — and back', async () => {
    render(<AffidavitModalV2 onClose={() => {}} moment="post" state="CO" />)
    expect(document.querySelectorAll('.aff2-prog i')).toHaveLength(FORMS.CO_POST!.pages.length)
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull()
    fireEvent.change(screen.getAllByLabelText(/^Signature/)[0]!, { target: { value: 'Jordan Navarro' } })
    fireEvent.click(screen.getByLabelText(/I confirm that the above information is accurate/))
    await ready()
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(actor()).toBe('Page 2 of 2 · Proctor — to be completed by exam monitor')
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(actor()).toBe('Page 1 of 2 · You — to be completed and signed by you')
  })

  /* 2026-12-02, the width study: Wisconsin collapsed 407px between page 1
     and page 2, moving the buttons out from under the cursor at the moment
     the learner had just pressed one. Colorado and Connecticut moved 177px.
     The scrolling region holds at the tallest page seen, so it never shrinks
     going forward and never jumps coming Back. jsdom reports every height as
     0, so what is pinned here is the mechanism: a floor that only grows. */
  it('holds a two-page form at the height of its taller page', async () => {
    render(<AffidavitModalV2 onClose={() => {}} moment="post" state="WI" />)
    const region = () => document.querySelector('.aff2-terms') as HTMLElement
    const floor = () => Number((region().style.minHeight || '0').replace('px', ''))
    // The measurement is real: jsdom gives 0, so no floor is written at all.
    expect(region().style.minHeight).toBe('')
    fireEvent.click(document.querySelector('.aff2-head') as HTMLElement) // the quick-fill
    await ready()
    Object.defineProperty(region(), 'scrollHeight', { value: 900, configurable: true })
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(floor()).toBe(900)
    // Page 2 is shorter — the floor does not follow it down.
    Object.defineProperty(region(), 'scrollHeight', { value: 493, configurable: true })
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(floor()).toBe(900)
  })

  /* 2026-11-11, Afsana: the sentence said to click the link and named the
     document an attestation or an affidavit by its title.
     ⚠ 2026-12-02, the width study: it named the document three times in
     about forty pixels — in the sentence, on the link and on the checkbox
     under it — and never said why the learner had been stopped. It now
     states the obligation and the moment it bites: three strings, one per
     moment, in place of the previous eight.
     ⚠ THE STATE'S NAME, OUR WORDS. "[State] requires you to…" is question 5
     to Chi; until it is answered the generic set says "You need to…", which
     is also what anything with no state name falls back to. */
  it('says why the learner was stopped, and when it bites — not what to click', () => {
    for (const [moment, state, line] of [
      ['pre', 'IL', 'Illinois requires you to read and sign this before you start the course.'],
      ['pre', 'KY', 'Kentucky requires you to read and sign this before you start the course.'],
      ['pre', 'OH', 'Ohio requires you to read and sign this before you start the course.'],
      ['exam', 'CO', 'Colorado requires you to read and sign this before you take the exam.'],
      ['exam', 'PA', 'Pennsylvania requires you to read and sign this before you take the exam.'],
      ['post', 'NY', 'New York requires you to read and sign this before your certificate is issued.'],
      // XCEL's own forms claim nothing on a state's behalf.
      ['pre', 'GEN', 'You need to read and sign this before you start the course.'],
      ['exam', 'GEN', 'You need to read and sign this before you take the exam.'],
    ] as const) {
      const { unmount } = render(<AffidavitModalV2 onClose={() => {}} moment={moment} state={state} />)
      expect(screen.getByText(/read and sign this before/).textContent, `${moment} ${state}`).toBe(line)
      // The document is named once now, on the link — not three times.
      expect(screen.queryByText(/^Before you begin/), `${moment} ${state}`).toBeNull()
      unmount()
    }
  })

  it('links out: the button waits for the document to be opened and the box to be ticked', () => {
    const form = FORMS.IL_PRE!
    render(<AffidavitModalV2 onClose={() => {}} moment="pre" state="IL" />)
    fireEvent.change(screen.getByLabelText(/^Signature/), { target: { value: 'Jordan Navarro' } })
    fireEvent.click(screen.getByLabelText(/I confirm that the above information is accurate/))
    /* `Confirm` is the default now (2026-11-13); `agreeLabel` survives only
       for the three Spanish forms, which name their own button. */
    const agree = screen.getByRole('button', { name: form.agreeLabel ?? 'Confirm' }) as HTMLButtonElement
    fireEvent.click(screen.getByLabelText(/I have read .* and swear/))
    /* ⚠ THE GATE IS NOW A REFUSAL, NOT A DISABLED BUTTON (2026-12-03). The
       press is taken and answered — "Open … first" — which is the whole
       point: a disabled button is skipped by a screen reader, so the reason
       was unreachable by anyone who needed it. */
    fireEvent.click(agree)
    expect(agree.disabled).toBe(false)
    expect(screen.getByRole('alert').textContent).toMatch(/Open .* first/)
    fireEvent.click(screen.getByRole('button', { name: new RegExp(form.title) }))
    expect(screen.getByRole('status').textContent).toMatch(/Document opened/)
    // 2026-11-10, Afsana: the link shows no document — only the banner.
    expect(screen.queryByRole('document')).toBeNull()
    expect(screen.queryByText(/TERMS AND CONDITIONS|Acknowledgement/)).toBeNull()
    fireEvent.click(agree)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  /* 2026-11-10, Afsana: after the exam, only the forms with an exam monitor's
     page show in full; the rest link out like every other moment. */
  it('links out after the course exam too, unless the exam monitor has a page', () => {
    for (const state of ['CA', 'IL', 'OH', 'NY']) {
      const { unmount } = render(<AffidavitModalV2 onClose={() => {}} moment="post" state={state} />)
      expect(screen.getByLabelText(/I have read .* and swear/), state).toBeTruthy()
      expect(document.querySelector('.aff2-prog'), state).toBeNull()
      unmount()
    }
    for (const state of ['CO', 'CT', 'MN', 'WV', 'WI']) {
      const { unmount } = render(<AffidavitModalV2 onClose={() => {}} moment="post" state={state} />)
      expect(screen.queryByLabelText(/I have read .* and swear/), state).toBeNull()
      expect(document.querySelector('.aff2-prog'), state).not.toBeNull()
      unmount()
    }
  })

  /* 2026-12-03, the width study: Today's Date is no longer a greyed input
     with a required asterisk on something nobody can edit. It reads as a
     footer eyebrow beside the button, and the value rides in a hidden input
     so nothing downstream changes. The month is spelled out, because
     11/12/2026 reads as two different days either side of the Atlantic. */
  it('pre-fills the learner, and dates the form in the footer rather than asking for it', () => {
    render(<AffidavitModalV2 onClose={() => {}} moment="pre" state="KY" />)
    expect(screen.queryByLabelText(/Today.s Date/)).toBeNull()
    const eyebrow = document.querySelector('.aff2-dated')!
    expect(eyebrow.textContent).toMatch(/^Dated \d{1,2} [A-Z][a-z]+ \d{4}$/)
    expect(eyebrow.closest('.aff2-foot')).not.toBeNull()
    const hidden = [...document.querySelectorAll('input[type="hidden"]')] as HTMLInputElement[]
    expect(hidden.map((x) => x.name)).toContain('date')
    expect(hidden.find((x) => x.name === 'date')!.value).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect((screen.getByLabelText(/^City/) as HTMLInputElement).value).toBe('Frankfort')
  })

  it('asks the learner to confirm pre-filled details without boxing the checkbox in red', () => {
    render(<AffidavitModalV2 onClose={() => {}} moment="pre" state="KY" />)
    const confirm = screen.getByLabelText(/I confirm that the above information is accurate/) as HTMLInputElement
    expect(confirm.closest('.aff2-flag')).toBeNull()
    expect(confirm.checked).toBe(false) // never pre-ticked: the learner vouches for it
  })

  it('puts back the bullets and numbers Tailwind’s reset takes off every list', () => {
    // jsdom applies no stylesheet, so the rule itself is what is pinned.
    const css = readFileSync(resolve(__dirname, '../components/e2e/affidavitModalV2.css'), 'utf8')
    expect(css).toMatch(/\.aff2-terms ul,\s*\.aff2-docbody ul \{ list-style: disc; \}/)
    expect(css).toMatch(/\.aff2-terms ol,\s*\.aff2-docbody ol \{ list-style: decimal; \}/)
    // Kentucky's "I received… / I understand… / My signature…" are a bulleted list, not a plain one.
    const statements = FORMS.KY_PRE!.pages
      .flatMap((p) => p.blocks ?? [])
      .find((b) => b.ulh?.some((t) => t.startsWith('I received a copy of the catalog')))
    expect(statements?.ulh).toHaveLength(3)
    expect(statements?.plain).toBeUndefined()
  })

  it('Illinois after the exam: no roster heading and no red box, the SSN field kept, with the sheet’s reason for it', () => {
    render(<AffidavitModalV2 onClose={() => {}} moment="post" state="IL" />)
    const last = FORMS.IL_POST!.pages.length - 1
    for (let i = 0; i < last; i++) fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.queryByText('Course Completion Roster upload form')).toBeNull()
    const ssn = screen.getByLabelText(/Full SSN/)
    expect(ssn.closest('.aff2-flag')).toBeNull()
    expect(screen.queryByText(/Education providers are required to collect/)).toBeNull()
    expect(screen.getByText(SSN_REASON)).toBeTruthy()
  })

  it('California after the exam: no roster heading, the sheet’s SSN reason in place of the old sentence', () => {
    render(<AffidavitModalV2 onClose={() => {}} moment="post" state="CA" />)
    const last = FORMS.CA_POST_LH!.pages.length - 1
    for (let i = 0; i < last; i++) fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.queryByText('Course Completion Roster upload form')).toBeNull()
    expect(screen.queryByText(/Education providers are required to collect/)).toBeNull()
    expect(screen.getByText(SSN_REASON)).toBeTruthy()
    expect(screen.getByLabelText(/Last 4 of SSN/)).toBeTruthy() // one spelling since 2026-12-02
    // Since 2026-11-09: no red box round the name, and no "Student Legal Name" heading.
    expect(screen.queryByText('Student Legal Name (first and last name)')).toBeNull()
    expect(screen.getByLabelText(/^First Name/).closest('.aff2-flag')).toBeNull()
  })

  /* 2026-11-09, Afsana: Ohio's registration loses "TO BE COMPLETED BY
     STUDENT:" (the banner says it), Ohio's after-exam affidavit loses its red
     box, and "The date on this affidavit is the course completion date." is
     smaller print on every form that has it. */
  it('Ohio: no "to be completed by student" heading before the course, no red box after the exam', async () => {
    const { unmount } = render(<AffidavitModalV2 onClose={() => {}} moment="pre" state="OH" />)
    expect(screen.getByLabelText(/^First Name/)).toBeTruthy()
    expect(screen.queryByText(/TO BE COMPLETED BY STUDENT/i)).toBeNull()
    expect(openDoc('pre', 'OH').queryByText(/TO BE COMPLETED BY STUDENT/i)).toBeNull()
    unmount()
    const { container } = render(<AffidavitModalV2 onClose={() => {}} moment="post" state="OH" />)
    expect(container.ownerDocument.querySelector('.aff2-flag')).toBeNull()
    expect(screen.getByLabelText(/Last 4 of SSN/)).toBeTruthy()
  })

  it('Colorado and Connecticut after the exam: no signature or exam-monitor headings, no date hint', () => {
    // Wisconsin's exam-monitor heading went too (2026-11-11): the amber banner says it.
    expect(JSON.stringify(FORMS.WI_POST).toLowerCase()).not.toContain('to be completed and signed by exam monitor')
    // And West Virginia's "TO BE COMPLETED BY THE PROCTOR", the same day and for the same reason.
    expect(JSON.stringify(FORMS.WV_POST).toLowerCase()).not.toContain('to be completed by the proctor')
    expect(JSON.stringify(FORMS.WV_POST).toLowerCase()).not.toContain('to be completed by the student')
    for (const key of ['CO_POST', 'CT_POST']) {
      const text = JSON.stringify(FORMS[key])
      expect(text, key).not.toContain('Student Signature:')
      expect(text, key).not.toContain('To be completed and Signed by Exam Monitor')
      expect(text, key).not.toContain('street address, city, state, zip code')
      expect(text, key).not.toContain('mm/dd/yyyy')
    }
  })

  it('takes the proctor’s name, signature and address the way it takes the student’s — never pre-filled', async () => {
    expect(PROCTOR_FORMS.sort()).toEqual(['CO_POST', 'CT_POST', 'MN_POST', 'WI_POST', 'WV_POST'])
    for (const key of PROCTOR_FORMS) {
      const ids = FORMS[key]!.pages.filter((p) => p.who === 'proctor').flatMap((p) => flatAll(p.fields)).map((x) => x.id)
      for (const id of ['p_first', 'p_middle', 'p_last', 'p_sig']) expect(ids, `${key} ${id}`).toContain(id)
      expect(ids, key).not.toContain('p_name')
      expect(ids.indexOf('p_last'), key).toBeLessThan(ids.indexOf('p_sig'))
      const labels = FORMS[key]!.pages.flatMap((p) => flatAll(p.fields)).map((x) => x.label ?? '')
      expect(labels.filter((l) => /^Proctor/.test(l)), key).toEqual([])
      expect(JSON.stringify(FORMS[key]), key).not.toContain('Proctor E-Signature')
    }
    render(<AffidavitModalV2 onClose={() => {}} moment="post" state="WV" />)
    // The student's names are pre-filled; on the next page the proctor's are not.
    expect((screen.getByLabelText(/^First Name/) as HTMLInputElement).value).toBe('Jordan')
    fireEvent.change(screen.getByLabelText(/^Signature/), { target: { value: 'Jordan Navarro' } })
    fireEvent.click(screen.getByLabelText(/I confirm that the above information is accurate/))
    await ready()
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    /* ⚠ ONE LINE, MERGED WITH THE PAGE INDICATOR (2026-12-03). The filled
       box said the same thing twice in about 60px; what it is really for is
       the handover, and that is what it says now. */
    expect(screen.getByRole('note').textContent).toBe('Page 2 of 2 · Proctor — to be completed by the proctor')
    expect((screen.getByLabelText(/^First Name/) as HTMLInputElement).value).toBe('')
    expect((screen.getByLabelText(/^Signature/) as HTMLInputElement).value).toBe('')
  })

  it('Wisconsin after the exam: the exam monitor’s banner says "completed and signed"', async () => {
    render(<AffidavitModalV2 onClose={() => {}} moment="post" state="WI" />)
    fireEvent.change(screen.getByLabelText(/^Signature/), { target: { value: 'Jordan Navarro' } })
    fireEvent.click(screen.getByLabelText(/I confirm that the above information is accurate/))
    await ready()
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    const monitorNote = screen.getByRole('note')
    /* ⚠ "signed" IS GONE FROM THE LINE, and deliberately. The old text
       varied by whether the proctor signed on that page; the new line is
       about WHOSE page it is, and the signature field below says the rest.
       The document's own word for them — "exam monitor" on WI, CO and CT,
       "the proctor" on WV and MN — is what survives. */
    expect(monitorNote.textContent).toBe('Page 2 of 2 · Proctor — to be completed by exam monitor')
    expect(monitorNote.className).toContain('is-proctor')
    expect(screen.getByLabelText(/^Phone Number/)).toBeTruthy()
  })

  /* 2026-11-10, Afsana: in Link out the enrollment agreements' "By clicking on
     the confirmation button below…" is left to the linked document. */
  it('keeps none of a document’s text in the modal in Link out — Minnesota’s Student Attestation included', () => {
    expect(Object.entries(FORMS).filter(([, f]) => f!.linkKeep != null).map(([k]) => k)).toEqual([])
    render(<AffidavitModalV2 onClose={() => {}} moment="exam" state="MN" />)
    expect(screen.queryByText(/I declare that I will personally complete this exam/)).toBeNull()
    expect(screen.getByLabelText(/^First Name/)).toBeTruthy() // the fields stay
    expect(openDoc('exam', 'MN').getByText(/I declare that I will personally complete this exam/)).toBeTruthy()
  })

  it('Link out leaves the enrollment agreements’ last page — the sentence and its bullets — to the linked document', () => {
    const SENTENCE = /By clicking on the confirmation button below/
    for (const state of ['KY', 'NV', 'OR']) {
      render(<AffidavitModalV2 onClose={() => {}} moment="pre" state={state} />)
      expect(screen.queryByText(SENTENCE), state).toBeNull()
      expect(screen.queryByText(/I received a copy of the catalog/), state).toBeNull()
      expect(screen.getByLabelText(/^First Name/), state).toBeTruthy() // the fields stay
      const doc = openDoc('pre', state)
      expect(doc.getByText(SENTENCE), state).toBeTruthy()
      expect(doc.getByText(/I received a copy of the catalog/), state).toBeTruthy()
      cleanup() // the modal and the document rendered beside it
    }
  })

  /* 2026-11-10, Afsana: the proctor's banner names the document's word for
     them and, since every proctor page has a Signature, says "signed". */
  it('names the exam monitor on CO, CT and WI and the proctor on WV and MN', () => {
    const word = (k: string) => FORMS[k]!.proctorWord ?? 'the proctor'
    expect(['CO_POST', 'CT_POST', 'WI_POST'].map(word)).toEqual(['exam monitor', 'exam monitor', 'exam monitor'])
    expect(['WV_POST', 'MN_POST'].map(word)).toEqual(['the proctor', 'the proctor']) // "by the proctor" (2026-11-10)
    for (const key of PROCTOR_FORMS)
      expect(FORMS[key]!.pages.filter((p) => p.who === 'proctor').some((p) => flatAll(p.fields).some((x) => x.id === 'p_sig')), key).toBe(true)
  })

  it('titles Minnesota’s terms with the state’s name, as Illinois’s are not', () => {
    expect(FORMS.MN_PRE!.title).toBe('Minnesota Prelicensing Terms and Conditions Pre-Course Affidavit')
    expect(FORMS.IL_PRE!.title).toBe('Terms and Conditions Pre-Course Affidavit')
  })

  it('sets the course-completion-date sentence in smaller print wherever it appears', () => {
    const withIt = Object.entries(FORMS).filter(([, f]) => JSON.stringify(f).includes(COMPLETION_DATE_NOTE)).map(([k]) => k)
    expect(withIt.length).toBeGreaterThanOrEqual(4)
    for (const key of withIt) expect(JSON.stringify(FORMS[key]), key).not.toMatch(/"p":"The date on this affidavit is the course completion date\."(?!,"fine":true)/)
    render(<AffidavitModalV2 onClose={() => {}} moment="post" state="IL" />)
    expect(screen.getByText(COMPLETION_DATE_NOTE).className).toBe('aff2-fine')
  })

  /* THE SIX STATE-SPECIFIC FINAL AFFIDAVITS match their documents field for
     field (2026-11-04, Afsana's "State Specific Affidavit" folder) — the
     documents' own labels, in the documents' order — with one exception since
     2026-11-06: the student's name and signature are the standard block every
     signed form uses (First / Middle / Last Name, pre-filled, then an empty
     Signature), in the place of the document's own name and signature.
     The product's "I confirm that the above information is accurate" is kept
     on purpose and left out of these lists. */
  const SIGNER = ['First Name', 'Middle Name (Optional)', 'Last Name', 'Signature']
  /* And the proctor's name, signature and address the same way (2026-11-09). */
  const ADDRESS = ['Address Line 1', 'Address Line 2 (Optional)', 'City', 'State', 'ZIP']
  /* ⚠ MINNESOTA'S MAILING BLOCK IS THE EXCEPTION TO "OPTIONAL FIELDS SAY SO"
     (2026-12-02, the width study). Its heading already reads "Mailing
     Address (if different than above)", so marking each field would say it
     five more times — and Address Line 2 drops the "(Optional)" it carried,
     which implied its four siblings were required when none of them is. */
  const MAILING = ADDRESS.map((l) => (l === 'Address Line 2 (Optional)' ? 'Address Line 2' : l))
  const STATE_DOCUMENT_FIELDS: Record<string, string[]> = {
    NY_POST: [...SIGNER, 'Today’s Date'],
    CO_POST: ['Course Name', 'Date of Pre-licensing Final Exam', ...SIGNER, 'Date', 'Relationship to Examinee', ...ADDRESS, ...SIGNER],
    CT_POST: ['Course Name', 'Date of Prelicensing Final Exam', ...SIGNER, 'Date', 'Relationship to Examinee', ...ADDRESS, ...SIGNER],
    MN_POST: [
      'Name of Exam', 'Exam Completion Date', 'Time of Exam Completion', 'Company where exam was completed (Optional)', ...ADDRESS,
      'First Name', 'Middle Name (Optional)', 'Last Name', 'License # (Optional)', 'Date of Birth',
      ...ADDRESS, ...MAILING, 'Phone Number', 'Email Address', 'Signature', 'Today’s Date',
      'First Name', 'Middle Name (Optional)', 'Last Name', 'Relationship to Examinee', 'Signature', 'Today’s Date',
      'Employer', 'Job Title', ...ADDRESS, 'Phone Number', 'Email Address',
    ],
    WI_POST: [...SIGNER, 'Today’s Date', ...ADDRESS, 'Phone Number', ...SIGNER, 'Relationship to Examinee', 'Today’s Date'],
    WV_POST: [...SIGNER, 'Relationship to Examinee', ...SIGNER, 'Today’s Date'],
  }
  const flatAll = (l: AffField[] = []): AffField[] =>
    l.flatMap((x) => (x.flagGroup ? flatAll(x.flagGroup) : x.depGroup ? flatAll(x.items) : x.block ? [] : x.row ? x.row : [x]))
  const formFields = (key: string) => {
    const flat = (l: AffField[] = []): AffField[] =>
      l.flatMap((x) => (x.flagGroup ? flat(x.flagGroup) : x.depGroup ? flat(x.items) : x.block ? [] : x.row ? x.row : [x]))
    const f = FORMS[key]!
    return flat(f.pages.flatMap((p) => p.fields ?? []).concat(f.fields)).filter((x) => x.id !== 'agree')
  }

  it.each(Object.keys(STATE_DOCUMENT_FIELDS))('%s asks for the fields on its state document, signed the standard way', (key) => {
    // The data writes Today's Date with a straight apostrophe; compare the words.
    const norm = (s?: string) => (s ?? '').replace(/[’']/g, '’')
    expect(formFields(key).map((x) => norm(x.label))).toEqual(STATE_DOCUMENT_FIELDS[key])
  })

  /* 2026-11-11, Afsana: one label for a date of birth, whatever the document
     calls it — Oregon's said "Full Date of Birth". */
  it('labels every date of birth "Date of Birth"', () => {
    const dobs = Object.keys(FORMS).flatMap((key) =>
      formFields(key)
        .filter((x) => x.id === 'dob' || x.ac === 'bday' || /birth/i.test(x.label ?? ''))
        .map((x) => `${key}: ${x.label}`),
    )
    expect(dobs.length).toBeGreaterThan(0)
    for (const d of dobs) expect(d).toMatch(/: Date of Birth$/)
  })

  /* ONE WAY TO SIGN (2026-11-06, after the Nov 5 review): every form with a
     signature line or label shows the same block, whatever the document
     calls it. */
  it('signs every form that has a signature the same way: names pre-filled, the signature typed', () => {
    /* 15 since 2026-11-13: Mississippi's was the sixteenth, and the state
       requires nothing at any moment. */
    expect(SIGNED_FORMS).toHaveLength(15)
    for (const key of SIGNED_FORMS) {
      const ids = formFields(key).map((x) => x.id)
      for (const id of ['first', 'middle', 'last', 'sig']) expect(ids, `${key} ${id}`).toContain(id)
      for (const id of ['suffix', 'fullname', 'name']) expect(ids, `${key} ${id}`).not.toContain(id)
      expect(ids.filter((id) => id === 'sig'), key).toHaveLength(1)
      expect(ids.indexOf('last'), key).toBeLessThan(ids.indexOf('sig'))
      const f = FORMS[key]!
      const all = flatAll(f.fields.concat(...f.pages.map((p) => p.fields ?? [])))
      expect(all.some((x) => x.id === 'agree'), `${key} confirm box`).toBe(true)
    }
    render(<AffidavitModalV2 onClose={() => {}} moment="post" state="NY" />)
    expect((screen.getByLabelText(/^First Name/) as HTMLInputElement).value).toBe('Jordan')
    expect((screen.getByLabelText(/^Middle Name/) as HTMLInputElement).value).toBe('Lee')
    expect((screen.getByLabelText(/^Last Name/) as HTMLInputElement).value).toBe('Navarro')
    expect((screen.getByLabelText(/^Signature/) as HTMLInputElement).value).toBe('')
    expect(screen.queryByText('Student E-Signature:')).toBeNull() // dropped everywhere, 2026-11-09
    expect(screen.queryByLabelText(/Today.s Date/)).toBeNull() // the footer eyebrow since 2026-12-03
    expect(document.querySelector('.aff2-dated')!.textContent).toMatch(/^Dated /)
  })

  it('signs Illinois’s terms — a signature line and nothing else — with the names above it', () => {
    expect(formFields('IL_PRE').map((x) => x.id)).toEqual(['first', 'middle', 'last', 'sig'])
  })

  /* AND ONE WAY TO TAKE A NAME (2026-11-06): the forms that ask for a name
     with no signature take the same name block, and no signature box. */
  it('takes the name the same way on the forms with a name and no signature', () => {
    expect(NAMED_FORMS).toEqual(['CA_PRE', 'GEN_PRE_EN', 'GEN_PRE_ES', 'KY_PRE', 'NV_PRE', 'OR_PRE'])
    for (const key of NAMED_FORMS) {
      const ids = formFields(key).map((x) => x.id)
      for (const id of ['first', 'middle', 'last']) expect(ids, `${key} ${id}`).toContain(id)
      for (const id of ['suffix', 'fullname', 'name', 'sig']) expect(ids, `${key} ${id}`).not.toContain(id)
      const f = FORMS[key]!
      expect(flatAll(f.fields.concat(...f.pages.map((pg) => pg.fields ?? []))).some((x) => x.id === 'agree'), key).toBe(true)
    }
    expect(formFields('GEN_PRE_EN').map((x) => x.id)).toEqual(['first', 'middle', 'last'])
  })

  /* MIDDLE NAME IS UNDECIDED (2026-11-06): a Design bar control. */
  it('drops Middle Name when the Design bar’s Affidavit middle name is Off', () => {
    const flag = FEATURE_FLAGS.find((f) => f.key === 'affidavit-v2-middle')!
    // Off the Design bar since 2026-11-19 (Eric); the drop it drives still works from the Feature Flag panel.
    expect(flag.surface).toBeUndefined()
    expect(flag.defaultVariant).toBe('show')
    for (const key of SIGNED_FORMS) {
      const f = withoutMiddle(FORMS[key]!)
      const ids = flatAll(f.fields.concat(...f.pages.map((p) => p.fields ?? []))).map((x) => x.id)
      expect(ids, key).not.toContain('middle')
      expect(ids, key).toContain('first')
    }
  })

  /* 2026-11-10, Afsana: Minnesota after the exam follows OCD and the
     standard fields rather than the PDF. */
  it('Minnesota: where the exam was completed is the standard address, not boxed in red', () => {
    render(<AffidavitModalV2 onClose={() => {}} moment="post" state="MN" />)
    expect(screen.getByText('Address where exam was completed')).toBeTruthy()
    expect(document.querySelectorAll('.aff2-flag')).toHaveLength(0)
    for (const h of ['Student / Licensee Name and Certification', 'Student’s Full Legal Name, License Number, & DOB', 'Must match exam'])
      expect(screen.queryByText(h), h).toBeNull()
  })

  /* Sarah, 2026-11-10: what is on the state form is collected, whatever OCD
     skips — License #, the Mailing Address, Employer and Job Title (two fields since 2026-11-11), the
     proctor's e-mail. */
  it('Minnesota: collects what the state form asks for — the mailing address optional', () => {
    const fields = formFields('MN_POST')
    const req = (id: string) => fields.find((x) => x.id === id)?.required
    expect(['p_employer', 'p_jobtitle', 'p_email'].map(req)).toEqual([true, true, true])
    // License # is optional (2026-11-11): most learners are taking the exam that gets them one.
    expect(req('license')).toBeUndefined()
    // Company where exam was completed is optional too (Patrick, 2026-11-11): most learners won't sit it at a company.
    expect(req('loc_company')).toBeUndefined()
    expect(['mail_addr1', 'mail_city', 'mail_state', 'mail_zip'].map(req)).toEqual([undefined, undefined, undefined, undefined])
    render(<AffidavitModalV2 onClose={() => {}} moment="post" state="MN" />)
    expect(screen.getByText('Mailing Address (if different than above)')).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Pre-License Course Exam Proctor Affidavit')
    // 2026-11-11, Afsana: each address under a heading, like the exam's — the student's after License # and Date of Birth, the proctor's before its Address Line 1.
    const blocks = FORMS.MN_POST!.pages.map((p) => (p.fields ?? []).map((x) => x.block?.h4 ?? x.row?.map((r) => r.id).join('+') ?? x.id))
    // The address lines pair onto one row since 2026-12-02 — nothing reordered.
    expect(blocks[0].slice(blocks[0].indexOf('license+dob'), blocks[0].indexOf('license+dob') + 4)).toEqual(['license+dob', 'Business Address', 'addr1+addr2', 'city+state+zip'])
    expect(blocks[1].slice(blocks[1].indexOf('p_employer+p_jobtitle'), blocks[1].indexOf('p_employer+p_jobtitle') + 4)).toEqual(['p_employer+p_jobtitle', 'Business Address', 'p_addr1+p_addr2', 'p_city+p_state+p_zip'])
  })

  it('Minnesota: exam date and time pre-filled and locked; the student’s address pre-filled', () => {
    render(<AffidavitModalV2 onClose={() => {}} moment="post" state="MN" />)
    const date = screen.getByLabelText(/^Exam Completion Date/) as HTMLInputElement
    const time = screen.getByLabelText(/^Time of Exam Completion/) as HTMLInputElement
    expect([date.readOnly, time.readOnly, time.value]).toEqual([true, true, '10:30'])
    expect(date.value).not.toBe('')
    expect((screen.getAllByLabelText(/^Address Line 1/)[1] as HTMLInputElement).value).toBe('1420 Maple Avenue')
    expect((screen.getAllByLabelText(/^Address Line 1/)[0] as HTMLInputElement).value).toBe('') // where the exam was
    const ids = formFields('MN_POST').map((x) => x.id)
    for (const id of ['examdt', 'bus_addr', 'p_bus_addr']) expect(ids, id).not.toContain(id)
    const rel = formFields('MN_POST').find((x) => x.id === 'p_rel')!
    expect([rel.type, rel.label, rel.options]).toEqual(['radio', 'Relationship to Examinee', ['Co-Worker (neither above or below the line of supervision)', 'Librarian', 'Neighbor']])
  })

  /* NON-STATE SPECIFIC (2026-11-04) — XCEL's own forms, from Afsana's
     "Non-State Specific" folder. */
  it('Non-state specific, before the course begins, in English: the English terms only', async () => {
    const onClose = vi.fn()
    render(<AffidavitModalV2 onClose={onClose} moment="pre" state="GEN" language="English" />)
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('XCEL Generic Terms and Conditions')
    // The standard name block since 2026-11-06: pre-filled, so confirmed.
    expect((screen.getByLabelText(/^First Name/) as HTMLInputElement).value).toBe('Jordan')
    expect(screen.queryByLabelText(/^Signature/)).toBeNull()
    const agree = screen.getByRole('button', { name: 'Confirm' }) as HTMLButtonElement
    fireEvent.click(screen.getByLabelText(/I confirm that the above information is accurate/))
    readAndSwear()
    // The document not opened yet — the press is taken and answered (2026-12-03).
    fireEvent.click(agree)
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByRole('alert').textContent).toMatch(/Open .* first/)
    const doc = openDoc('pre', 'GEN')
    expect(doc.getByText('Acknowledgement of Terms and Conditions of Pre-licensing Course Completion')).toBeTruthy()
    expect(doc.queryByText(/Reconocimiento de los Términos y Condiciones/)).toBeNull()
    fireEvent.click(agree)
    expect(onClose).toHaveBeenCalled()
  })

  it('Non-state specific, before the course begins, in Spanish: the Spanish terms only, as Florida’s are', async () => {
    render(<AffidavitModalV2 onClose={() => {}} moment="pre" state="GEN" language="Spanish" />)
    expect(screen.getByRole('dialog').getAttribute('lang')).toBe('es')
    expect(screen.getByRole('button', { name: 'Acepto' })).toBeTruthy()
    const doc = openDoc('pre', 'GEN', 'Spanish')
    expect(doc.getByText(/Reconocimiento de los Términos y Condiciones/)).toBeTruthy()
    expect(doc.queryByText('Acknowledgement of Terms and Conditions of Pre-licensing Course Completion')).toBeNull()
  })

  it('Non-state specific, before the course exam: the general attestation, signed with Confirm', async () => {
    render(<AffidavitModalV2 onClose={() => {}} moment="exam" state="GEN" />)
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(
      'Prelicensing Education Insurance - Proctor Acknowledgement and Student Attestation',
    )
    expect(screen.queryByText('Student E-Signature:')).toBeNull()
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeTruthy()
    const doc = openDoc('exam', 'GEN')
    expect(doc.getByText('THIS EXAM MUST BE MONITORED BY A DISINTERESTED THIRD PARTY PROCTOR')).toBeTruthy()
    expect(doc.getByText('Student Attestation:')).toBeTruthy()
  })

  it('Non-state specific, after the course exam: none, and the modal says so in words that fit', () => {
    render(<AffidavitModalV2 onClose={() => {}} moment="post" state="GEN" />)
    expect(screen.getByText(/There’s no non-state specific affidavit after course exam/)).toBeTruthy()
  })

  /* BEFORE THE COURSE EXAM IN CO, CT, WV AND WI (2026-11-04) — one
     attestation. Its "I have read and understand the requirements above"
     box went on 2026-11-06; the button attests. */
  it.each([
    ['CO', 'Colorado'],
    ['CT', 'Connecticut'],
    ['WV', 'West Virginia'],
    ['WI', 'Wisconsin'],
  ])('%s before the course exam: the Pre-Exam Attestation, confirmed with its button alone', async (st, name) => {
    const onClose = vi.fn()
    render(<AffidavitModalV2 onClose={onClose} moment="exam" state={st} />)
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(`${name} Pre-Exam Attestation`)
    expect(screen.queryByLabelText(/I have read and understand the requirements above/)).toBeNull()
    // Link out's own "I have read …" box is the only one (2026-11-10).
    expect(screen.getAllByRole('checkbox')).toHaveLength(1)
    const doc = openDoc('exam', st)
    expect(doc.getByText(/I attest that I am the individual registered for this examination/)).toBeTruthy()
    expect(doc.getByText(/artificial intelligence tools/)).toBeTruthy()
    readAndSwear()
    const agree = screen.getByRole('button', { name: 'Confirm' }) as HTMLButtonElement
    expect(agree.disabled).toBe(false)
    fireEvent.click(agree)
    expect(onClose).toHaveBeenCalled()
  })

  /* THE SSN WORDING (2026-11-06): the compliance sheet's "SSN Veribage",
     directly above the SSN field on CA, IL and both Ohio forms. */
  it('puts the sheet’s SSN wording above every SSN field — directly above it on both Ohio forms', () => {
    const forms = { CA_POST_LH: 'ssn4', IL_POST: 'ssn', OH_PRE: 'ssn4', OH_POST_P: 'ssn4' }
    for (const [key, id] of Object.entries(forms)) {
      const flat = (fs: AffField[]): AffField[] => fs.flatMap((f) => (f.flagGroup ? flat(f.flagGroup) : [f]))
      const fields = flat(FORMS[key]!.fields)
      const at = fields.findIndex((f) => f.id === id)
      expect(at, key).toBeGreaterThan(0)
      const reason = fields.findIndex((f) => f.block?.p === SSN_REASON)
      expect(reason, key).toBeGreaterThanOrEqual(0)
      expect(reason, key).toBeLessThan(at)
      // CA and IL: where the old "Education providers …" sentence was (CA's sits above Date of Birth).
      if (key.startsWith('OH')) expect(reason, key).toBe(at - 1)
    }
  })

  /* WHOSE FIELDS (2026-11-09, Afsana). The six state-specific affidavits keep
     their student / proctor pages; every other form, all three moments, is
     the student's alone and says so once at the top. Every signature box is
     plain "Signature", and no form keeps a "Student E-Signature:" heading. */
  it('every non-state-specific form the student signs says so once, at the top', () => {
    expect(STATE_SPECIFIC_FORMS).toEqual(['CO_POST', 'CT_POST', 'MN_POST', 'NY_POST', 'WI_POST', 'WV_POST'])
    const sigLabels = (key: string) => flatAll(formFields(key)).filter((x) => x.id === 'sig').map((x) => x.label)
    for (const [key, f] of Object.entries(FORMS)) {
      const stateSpecific = STATE_SPECIFIC_FORMS.includes(key)
      expect(f!.who, key).toBe(stateSpecific ? undefined : 'student')
      for (const l of sigLabels(key)) expect(l, key).toBe('Signature')
      // Headings live in page blocks and in field blocks, at any depth.
      expect(JSON.stringify([f!.pages, f!.fields, f!.after]), key).not.toMatch(/"h4?":"Student E-Signature/)
    }
    /* 2026-12-03, the width study: a ONE-PAGE form says nothing about who
       signs it. There is only one person in the modal, and `who: 'student'`
       on the form is what the markup reads to decide a page's owner — it is
       no longer a sentence drawn over the fields. */
    for (const [moment, state] of [['pre', 'OH'], ['post', 'IL'], ['pre', 'IL']] as const) {
      const { unmount } = render(<AffidavitModalV2 onClose={() => {}} moment={moment} state={state} />)
      expect(screen.queryByRole('note'), `${moment} ${state}`).toBeNull()
      expect(document.querySelector('.aff2-actor'), `${moment} ${state}`).toBeNull()
      unmount()
    }
  })

  /* 2026-11-10, Afsana: a form the student signs says "completed and signed",
     in cyan; a form they don't sign says nothing.
     ⚠ 2026-12-03, the width study: the filled box went. Of 20 banners, 10
     sat on single-actor forms, telling a learner they are the learner, and
     the eyebrow repeated the sentence below it — about 60px saying one thing
     twice. What is left is the handover, on the five two-page forms only:
     one line, merged with the page indicator, named for whose page it is. */
  it('names whose page it is on the five forms that change hands — and says nothing on the ones that don’t', () => {
    for (const [moment, state] of [['pre', 'IL'], ['post', 'CA'], ['exam', 'GEN'], ['pre', 'KY'], ['pre', 'FL']] as const) {
      const { unmount } = render(<AffidavitModalV2 onClose={() => {}} moment={moment} state={state} />)
      expect(screen.queryByRole('note'), `${moment} ${state}`).toBeNull()
      expect(screen.queryByText(/Must be completed/i), `${moment} ${state}`).toBeNull()
      expect(screen.queryByText(/Student action required/i), `${moment} ${state}`).toBeNull()
      unmount()
    }
    // The handover, page 1: the student's, in cyan, and only one line of it.
    render(<AffidavitModalV2 onClose={() => {}} moment="post" state="CO" />)
    const note = screen.getByRole('note')
    expect(note.textContent).toBe('Page 1 of 2 · You — to be completed and signed by you')
    expect(note.classList.contains('is-proctor')).toBe(false)
    const css = readFileSync(resolve(__dirname, '../components/e2e/affidavitModalV2.css'), 'utf8')
    // It keeps the banner's own tokens — the student cyan, and a modifier for the proctor.
    expect(css).toMatch(/\.aff2-actor \{[^}]*--color-aff-banner-student-rule\)/)
    expect(css).toMatch(/\.aff2-actor\.is-proctor \{ border-left-color: var\(--color-aff-banner-rule\)/)
  })

  /* 2026-11-11, Afsana: the Student Certification Statement is no longer a
     third page of its own — it ends the student's page, after the last
     field, so the form is two pages: the student's, then the exam monitor's. */
  it.each(['CO', 'CT', 'WV', 'WI'])('%s after the exam: the certification statement ends the student’s page, two pages in all', (state) => {
    const f = FORMS[`${state}_POST`]!
    expect(f.pages.map((p) => p.who)).toEqual(['student', 'proctor'])
    const fields = f.pages[0]!.fields!
    const at = fields.findIndex((x) => x.block?.h === 'Student Certification Statement:')
    expect(at).toBeGreaterThan(0)
    // After every field but one: the statement's paragraph, then "I confirm …" as the last row.
    expect(fields.slice(at + 1, -1).every((x) => x.block)).toBe(true)
    expect(fields[fields.length - 1]!.id).toBe('agree')

    render(<AffidavitModalV2 onClose={() => {}} moment="post" state={state} />)
    expect(document.querySelectorAll('.aff2-prog i')).toHaveLength(2)
    expect(actor()).toBe('Page 1 of 2 · You — to be completed and signed by you')
    expect(screen.getByText('Student Certification Statement:')).toBeTruthy()
  })

  /* PENNSYLVANIA (2026-11-06), from the compliance sheet. Not in the PRD —
     an open question; affidavitForms.ts has it. */
  it('Pennsylvania before the course exam: its affidavit, signed the standard way, with Attest', async () => {
    render(<AffidavitModalV2 onClose={() => {}} moment="exam" state="PA" />)
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Pennsylvania Pre-Licensing Affidavit')
    expect(screen.queryByText('Student E-Signature:')).toBeNull()
    expect(openDoc('exam', 'PA').getByText(/sanction by the Pennsylvania Department of Insurance/)).toBeTruthy()
    expect((screen.getByLabelText(/^First Name/) as HTMLInputElement).value).toBe('Jordan')
    expect((screen.getByLabelText(/^Signature/) as HTMLInputElement).value).toBe('')
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeTruthy()
    expect(STATES.PA).toBe('Pennsylvania')
    expect(FEATURE_FLAGS.find((f) => f.key === 'affidavit-v2-state')!.variants!.some((v) => v.value === 'PA')).toBe(true)
  })

  /* ⚠ MISSISSIPPI IS GONE (2026-11-13), and its case with it. It had a
     pre-exam attestation here from 2026-11-11, read off a screenshot in its
     Word doc; the state removed that requirement during Covid and never had
     a post-exam one, so it signs nothing at any moment. What replaces the
     case is the rule, which is stronger: no list anywhere offers it. */
  it('offers Mississippi nothing, anywhere', () => {
    expect(ENTRIES.some((e) => e.st === 'MS')).toBe(false)
    expect(STATES.MS).toBeUndefined()
    expect(FEATURE_FLAGS.find((f) => f.key === 'affidavit-v2-state')!.variants!.some((v) => v.value === 'MS')).toBe(false)
  })

  /* OHIO SIGNS ITS ONE FINAL AFFIDAVIT AT BOTH MOMENTS (2026-11-16) — the
     combined Life & Health exam. One document, two entries. */
  it('opens Ohio’s final affidavit before the course exam as well as after', () => {
    const before = ENTRIES.find((e) => e.m === 'exam' && e.st === 'OH')
    const after = ENTRIES.find((e) => e.m === 'post' && e.st === 'OH')
    expect(before?.form).toBe('OH_POST_P')
    expect(after?.form).toBe('OH_POST_P')
    /* …so the state control has to offer Ohio at that moment. */
    const hidden = FEATURE_FLAGS.find((f) => f.key === 'affidavit-v2-state')!.variantsHiddenWhen!.hide
    expect(hidden.exam).not.toContain('OH')
  })

  it('resolves every ready entry in the explorer to a form', () => {
    for (const e of ENTRIES) {
      const r = resolveAffidavit(e.m, e.st, 'English')
      if (e.status === 'ready' || e.variants) expect(r.form, `${e.m} ${e.st}`).not.toBeNull()
      else expect(r.form, `${e.m} ${e.st}`).toBeNull()
    }
  })
})

/* THE HOUSE STYLE IS A SWITCH, NOT A SECOND MODAL (2026-11-10, Jill). The
   Design bar's "Affidavit modal" puts one class on the root and a block of
   scoped CSS does the rest, so the two arms share their markup and cannot
   drift. These pin all three halves of that: the class follows the flag, the
   CSS that differs is scoped to it, and the parts the Current skin hides are
   still in the DOM. */
/* QUICK-FILL (2026-11-11, Afsana): a click on the top of the modal fills the
   required fields still empty, so the primary CTA comes on without typing. */
describe('the quick-fill on the top of the modal', () => {
  afterEach(() => {
    cleanup()
    document.body.innerHTML = ''
  })

  const head = () => document.querySelector('.aff2-head') as HTMLElement
  const primary = () => {
    const btns = [...document.querySelectorAll<HTMLButtonElement>('.aff2-foot .aff2-btn:not(.is-sec)')]
    return btns[btns.length - 1]
  }

  /* Every form the Design bar can reach: each moment and state, in each
     language and line of authority the entry offers. */
  const cases = [...new Set(ENTRIES.map((e) => `${e.m}|${e.st}`))].flatMap((k) => {
    const [m, st] = k.split('|') as [AffidavitMoment, string]
    return ['English', 'Spanish'].flatMap((language) =>
      ['Life & Health', 'Property & Casualty', 'Property'].map((loa) => ({ m, st, language, loa, form: resolveAffidavit(m, st, language, loa).form })),
    )
  }).filter((c, i, all) => c.form && all.findIndex((d) => d.form === c.form) === i)

  /*
   * ⚠ THE BUTTON IS NO LONGER DISABLED — 2026-12-03, the width study's
   * second audit: "a disabled button is not focusable and screen readers
   * skip it, so a learner who could not finish had no way to find out why."
   * So the assertion moved from "is it enabled" to what that gate was
   * always FOR: pressing it unfilled refuses with a reason, and pressing it
   * filled goes through. That is a stronger case than the one it replaces —
   * an always-enabled button that silently did nothing would have passed
   * the old one by being enabled.
   */
  it.each(cases.map((c) => [`${c.st} ${c.m} ${c.language} ${c.loa}`, c] as const))('%s: refuses unfilled, goes through after one click on the top', (_, c) => {
    const onAgree = vi.fn()
    render(
      <AffidavitModalV2
        onClose={() => {}}
        onAgree={onAgree}
        moment={c.m}
        state={c.st}
        language={c.language}
        lineOfAuthority={c.loa}
      />,
    )
    /* Unfilled: the press is refused and the footer says why. */
    fireEvent.click(primary())
    expect(onAgree).not.toHaveBeenCalled()
    expect(document.querySelector('.aff2-summary')).toBeTruthy()
    fireEvent.click(head())
    // Pagination: Continue carries each page, through to the last.
    for (let i = 0; i < 6 && primary().textContent === 'Continue'; i++) {
      fireEvent.click(primary())
    }
    fireEvent.click(primary())
    expect(onAgree).toHaveBeenCalledTimes(1)
    /* …and the summary is gone, because nothing is outstanding. */
    expect(document.querySelector('.aff2-summary')).toBeNull()
  })

  it('leaves what is already there — the profile’s pre-fill and what the reviewer typed', () => {
    render(<AffidavitModalV2 onClose={() => {}} moment="post" state="MN" />)
    const city = screen.getAllByLabelText(/^City/)[1] as HTMLInputElement // the Business Address, pre-filled
    const before = city.value
    const sig = screen.getAllByLabelText(/^Signature/)[0] as HTMLInputElement // the student's
    fireEvent.change(sig, { target: { value: 'J. Navarro' } })
    fireEvent.click(head())
    expect(city.value).toBe(before)
    expect(sig.value).toBe('J. Navarro')
  })

  it('the ✕ closes without filling', () => {
    const onClose = vi.fn()
    render(<AffidavitModalV2 onClose={onClose} moment="pre" state="OH" />)
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledTimes(1)
    /* Nothing was filled, so a press would still be refused. */
    fireEvent.click(primary())
    expect(document.querySelector('.aff2-summary')).toBeTruthy()
  })
})

/* MN after the exam: Name of Exam is asterisked like the other required
   fields (2026-11-11, Afsana), and being read-only it still counts as filled. */
it('Minnesota: Name of Exam carries its asterisk', () => {
  render(<AffidavitModalV2 onClose={() => {}} moment="post" state="MN" />)
  expect((screen.getByLabelText('Name of Exam *') as HTMLInputElement).readOnly).toBe(true)
  cleanup()
  document.body.innerHTML = ''
})

describe('the Design bar’s Affidavit modal skin', () => {
  function Skin() {
    const { setVariant } = useFeatureFlags()
    return (
      <>
        <button type="button" onClick={() => setVariant('affidavit-modal-house-style', 'current')}>Current</button>
        <button type="button" onClick={() => setVariant('affidavit-modal-house-style', 'house-style')}>House style</button>
        <AffidavitModalV2 onClose={() => {}} moment="pre" state="OH" />
      </>
    )
  }

  function renderSkin() {
    render(
      <MemoryRouter>
        <FeatureFlagProvider>
          <Skin />
        </FeatureFlagProvider>
      </MemoryRouter>,
    )
    return () => screen.getByRole('dialog').className
  }

  it('wears is-house by default, drops it on Current, and takes it back', () => {
    const cls = renderSkin()
    // Default House style — the branch rule: a flag's default is ON on the
    // branch that introduces it, so the branch build shows the work.
    expect(cls()).toContain('is-house')
    fireEvent.click(screen.getByRole('button', { name: 'Current' }))
    expect(cls()).toBe('aff2-modal')
    fireEvent.click(screen.getByRole('button', { name: 'House style' }))
    expect(cls()).toContain('is-house')
  })

  /* ⚠ ONE MARKUP IS THE WHOLE POINT OF THE SWITCH — the two skins differ by
     a block of scoped CSS and nothing else, so neither arm can grow a node
     the other lacks. The filled banner is what proved it on 2026-12-03: it
     could not be dropped under the house style and kept under Afsana's, so
     it went from both, component and rules together. This reads that back —
     the same nodes on both arms, and no banner on either. */
  it('keeps one markup: the two skins render the same nodes, banner included — it is on neither', () => {
    const nodes = () =>
      [...screen.getByRole('dialog').querySelectorAll('*')].map((el) => el.className.toString()).join('|')
    renderSkin()
    const house = nodes()
    expect(house).not.toContain('aff2-banner')
    expect(screen.queryByRole('note')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Current' }))
    expect(nodes()).toBe(house)
    const css = readFileSync(resolve(__dirname, '../components/e2e/affidavitModalV2.css'), 'utf8')
    expect(css).not.toContain('.aff2-banner')
  })

  it('scopes every rule that differs, so Afsana’s skin is the file’s default', () => {
    const css = readFileSync(resolve(__dirname, '../components/e2e/affidavitModalV2.css'), 'utf8')
    // Her originals, unqualified.
    expect(css).toMatch(/\.aff2-head \{[^}]*background: var\(--color-aff-navy\)/)
    expect(css).toMatch(/\.aff2-foot \{[^}]*border-top: 1px solid var\(--color-aff-line\)/)
    expect(css).toMatch(/\.aff2-btn \{[^}]*background: var\(--color-aff-navy\)/)
    // The house style, every rule behind the class.
    for (const sel of ['.aff2-head', '.aff2-close', '.aff2-terms', '.aff2-foot', '.aff2-btn']) {
      expect(css, sel).toContain(`.aff2-modal.is-house ${sel}`)
    }
    // The CTA colour appears only inside the house-style block.
    const house = css.slice(css.indexOf('.aff2-modal.is-house'))
    expect(css.indexOf('--color-aff-cta')).toBeGreaterThan(css.indexOf('.aff2-modal.is-house'))
    expect(house).toContain('--color-aff-cta')
  })

  /* 2026-11-11, Afsana: "disabled until they can click". The house rule
     outranked `.aff2-btn:disabled`, so a disabled CTA looked live. */
  it('greys a disabled CTA under the house style too, not only under the original', () => {
    const css = readFileSync(resolve(__dirname, '../components/e2e/affidavitModalV2.css'), 'utf8')
    expect(css).toMatch(/\.aff2-btn:disabled \{[^}]*background: var\(--color-aff-disabled\)/)
    expect(css).toMatch(/\.aff2-modal\.is-house \.aff2-btn:disabled \{[^}]*background: var\(--color-aff-disabled\)/)
    // And it comes after the house button rule, so it wins on order as well as weight.
    expect(css.indexOf('.aff2-modal.is-house .aff2-btn:disabled')).toBeGreaterThan(css.indexOf('.aff2-modal.is-house .aff2-btn {'))
  })

  it('draws Back as an outlined grey secondary under the house style, not a navy primary', () => {
    const css = readFileSync(resolve(__dirname, '../components/e2e/affidavitModalV2.css'), 'utf8')
    const rule = css.match(/\.aff2-modal\.is-house \.aff2-btn\.is-sec \{([^}]*)\}/)?.[1] ?? ''
    expect(rule).toContain('border: 1px solid var(--color-aff-input-rule)')
    expect(rule).toContain('background: var(--color-fixed-light)')
    expect(rule).not.toContain('--color-aff-cta')
    expect(css.indexOf('.aff2-modal.is-house .aff2-btn.is-sec {')).toBeGreaterThan(css.indexOf('.aff2-modal.is-house .aff2-btn {'))
  })
})

/* LINE OF AUTHORITY LEAVES THE BAR FOR NON-STATE SPECIFIC (2026-11-04) —
   `hiddenWhen` on `affidavit-v2-loa`, read live by `designControlsFor`. */
describe('the Design bar’s affidavit controls', () => {
  function Probe() {
    const { setVariant } = useFeatureFlags()
    const keys = designControlsFor('jill-atlas-main', 'jill').map((f) => f.key)
    return (
      <>
        <output data-testid="controls">{keys.join(' ')}</output>
        <button type="button" onClick={() => setVariant('affidavit-v2-state', 'GEN')}>Non-state specific</button>
        <button type="button" onClick={() => setVariant('affidavit-v2-state', 'FL')}>Florida</button>
      </>
    )
  }

  /* ⚠ SKIPPED SINCE 2026-11-19 — the affidavit controls are off the Design bar (Eric: "on the learner side hide all design
     controls, except for breakpoint"), and this is the bar's own narrowing, which nothing exercises while they are off it.
     Unskip with `surface: 'design'` on the affidavit flags in FeatureFlagContext. */
  it.skip('drops Line of authority while State is Non-state specific, and brings it back after', () => {
    render(
      <MemoryRouter>
        <FeatureFlagProvider>
          <Probe />
        </FeatureFlagProvider>
      </MemoryRouter>,
    )
    const controls = () => screen.getByTestId('controls').textContent!.split(' ')
    expect(controls()).toContain('affidavit-v2-loa')
    fireEvent.click(screen.getByRole('button', { name: 'Non-state specific' }))
    expect(controls()).not.toContain('affidavit-v2-loa')
    expect(controls()).toContain('affidavit-v2-state') // only that one goes
    fireEvent.click(screen.getByRole('button', { name: 'Florida' }))
    expect(controls()).toContain('affidavit-v2-loa')
  })

  /* N/A STATES LEAVE THE LIST (2026-11-06): each moment lists the states that
     have a form at it. */
  it('lists, for each moment, only the states that have a form at it — worked out from the forms', () => {
    const rule = FEATURE_FLAGS.find((f) => f.key === 'affidavit-v2-state')!.variantsHiddenWhen!
    expect(rule.flag).toBe('affidavit-v2-moment')
    for (const m of ['pre', 'exam', 'post'] as const) {
      const none = Object.keys(STATES).filter((st) => !resolveAffidavit(m, st, 'English').form)
      expect([...rule.hide[m]!].sort(), m).toEqual(none.sort())
    }
  })

  /* ⚠ SKIPPED SINCE 2026-11-19 — the affidavit controls are off the Design bar (Eric: "on the learner side hide all design
     controls, except for breakpoint"), and this is the bar's own narrowing, which nothing exercises while they are off it.
     Unskip with `surface: 'design'` on the affidavit flags in FeatureFlagContext. */
  it.skip('narrows Affidavit state as Affidavit moment changes, keeping the state picked', () => {
    function States() {
      const { setVariant } = useFeatureFlags()
      const state = designControlsFor('jill-atlas-main', 'jill').find((f) => f.key === 'affidavit-v2-state')!
      return (
        <>
          <output data-testid="states">{state.variants!.map((v) => v.value).join(' ')}</output>
          {(['off', 'pre', 'exam', 'post'] as const).map((m) => (
            <button key={m} type="button" onClick={() => setVariant('affidavit-v2-moment', m)}>{m}</button>
          ))}
        </>
      )
    }
    render(
      <MemoryRouter>
        <FeatureFlagProvider>
          <States />
        </FeatureFlagProvider>
      </MemoryRouter>,
    )
    const states = () => screen.getByTestId('states').textContent!.split(' ')
    expect(states()).toContain('NY') // Off: every state
    fireEvent.click(screen.getByRole('button', { name: 'pre' }))
    expect(states()).not.toContain('NY')
    expect(states()).toContain('FL')
    fireEvent.click(screen.getByRole('button', { name: 'post' }))
    expect(states()).toContain('FL') // no form after the exam, but it is the one picked
    expect(states()).not.toContain('KY')
    expect(states()).toContain('NY')
  })
})

/* ── THE FORM-DEFINITION PASS (2026-12-02, the Affidavit Width Study) ──────
   Everything the study decided that lives in the data rather than the
   markup. `AffidavitWidthStudy` on the Hub's Design board is the page; each
   case names the decision it reads back. */
describe('the width study’s form-definition pass', () => {
  const every = (l: AffField[] = []): AffField[] =>
    l.flatMap((x) => (x.flagGroup ? every(x.flagGroup) : x.depGroup ? every(x.items) : x.row ? every(x.row) : [x]))
  const allFields = Object.values(FORMS).flatMap((f) => every(f.fields.concat(...f.pages.map((p) => p.fields ?? []))))
  const allRows = Object.values(FORMS).flatMap((f) =>
    f.fields.concat(...f.pages.map((p) => p.fields ?? [])).filter((x) => x.row),
  )

  /* ⚠ NOTHING IS REORDERED — ONLY PAIRED. A run folds only where the fields
     are already adjacent and already in this order, so a form that puts them
     somewhere else keeps what its document does. */
  it('pairs the three rows, wherever the fields sit and whoever they belong to', () => {
    for (const want of FIELD_ROWS) {
      const found = allRows.filter((r) => r.row!.map((x) => bareId(x.id)).join(',') === want.join(','))
      expect(found.length, want.join('+')).toBeGreaterThan(0)
    }
    // No form left a run of them stacked — the pass reaches every definition,
    // including the ones built by `pick()` and `stdAddr()`.
    for (const [key, f] of Object.entries(FORMS)) {
      const lists = [f.fields, ...f.pages.map((p) => p.fields ?? [])]
      for (const list of lists) {
        const ids = list.map((x) => (x.row ? null : bareId(x.id)))
        for (const want of FIELD_ROWS) {
          const at = ids.findIndex((_, i) => want.every((id, k) => ids[i + k] === id))
          expect(at, `${key}: ${want.join('+')} still stacked`).toBe(-1)
        }
      }
    }
    // The proctor's and the mailing block's lay out the same way as the learner's.
    expect(allRows.some((r) => r.row!.map((x) => x.id).join(',') === 'p_addr1,p_addr2')).toBe(true)
    expect(allRows.some((r) => r.row!.map((x) => x.id).join(',') === 'mail_city,mail_state,mail_zip')).toBe(true)
  })

  /* One spelling: five labels read "ZIP" against fifteen "Zip", and one
     "Last four of SSN" against two "Last 4 of SSN". */
  it('spells ZIP and Last 4 of SSN one way', () => {
    const labels = allFields.map((x) => x.label ?? '')
    expect(labels.filter((l) => /zip/i.test(l)).every((l) => l === 'ZIP')).toBe(true)
    // Oregon asks for the whole number, which is a different question — the
    // one spelling is for the three that ask for the last four of it.
    expect([...new Set(labels.filter((l) => /SSN/.test(l)))].sort()).toEqual(['Full SSN', 'Last 4 of SSN'])
    expect(labels.filter((l) => l === 'ZIP').length).toBeGreaterThan(10)
  })

  /* Required is the majority, so the exceptions carry the marker. */
  it('marks the optional fields optional — except where the heading already says it', () => {
    for (const x of allFields) {
      if (x.type === 'checkbox' || x.type === 'radio' || x.id === 'suffix') continue
      const optional = !x.required
      const says = /\(Optional\)$/.test(x.label ?? '')
      if (says) expect(optional, x.label).toBe(true)
    }
    const named = (id: string) => allFields.find((x) => x.id === id)?.label
    expect(named('middle')).toBe('Middle Name (Optional)')
    expect(named('loc_company')).toBe('Company where exam was completed (Optional)')
    expect(named('license')).toBe('License # (Optional)')
    // Minnesota's mailing block: the heading says it, so the fields don't.
    expect(FORMS.MN_POST!.pages[0]!.fields!.some((x) => x.block?.h4 === 'Mailing Address (if different than above)')).toBe(true)
    for (const id of ['mail_addr1', 'mail_addr2', 'mail_city', 'mail_state', 'mail_zip']) {
      expect(named(id), id).not.toMatch(/\(Optional\)/)
    }
  })

  /* ⚠ THE CHECKBOX WAS NOT A SQUARE (Jillienne, 2026-12-03, pointing at the
     Ohio form). `.aff2-fld input` draws the text box — 44px tall,
     `padding: 0 12px` — and the checkbox rules had only ever overridden
     width and height. Under `box-sizing: border-box` a box cannot be
     narrower than its own padding plus its border, so every checkbox in the
     modal rendered 26 wide against the height it was given: 26 × 18 before
     this pass, and it would have been 26 × 24 after it.

     ⚠ AND THE HOUSE SKIN WAS STILL PINNING 18px, which outranked the 24
     the study asked for. A 24px minimum is a target-size decision, not a
     house-style one, so the skin keeps the colour and gives up the size. */
  it('draws the checkbox and the radio square-on at 24px, in both skins', () => {
    const css = readFileSync(resolve(__dirname, '../components/e2e/affidavitModalV2.css'), 'utf8')
    const box = css.match(/\.aff2-fld \.aff2-chk input\[type='checkbox'\] \{([^}]*)\}/)?.[1] ?? ''
    expect(box).toMatch(/width: 24px/)
    expect(box).toMatch(/height: 24px/)
    // The field's padding cleared — this is what made it a rectangle.
    expect(box).toMatch(/padding: 0;/)
    expect(css).toMatch(/\.aff2-fld \.aff2-radio input \{[^}]*padding: 0;/)
    // Neither skin may set the size: the house block keeps colour only.
    const house = css.match(/\.aff2-modal\.is-house \.aff2-fld \.aff2-chk input \{([^}]*)\}/)?.[1] ?? ''
    expect(house).not.toMatch(/width|height/)
    expect(house).toMatch(/accent-color/)
  })

  /* About a hundred of them said what the label above already said. The ones
     that show a format or give examples stay — and a <select>'s "placeholder"
     is its empty option, which is the unselected state, not a repeat. */
  it('keeps only the placeholders that show a format or give an example', () => {
    const KEEP = new Set([
      '(555) 000-0000', '000-00-0000', '0000', 'Apt, suite, unit, etc.', 'Street address',
      'Street, city, state, ZIP', 'Street address, city, state, zip code',
      'Type your full name', 'Proctor types full name', 'Full legal name', 'name@example.com',
    ])
    for (const x of allFields) {
      if (!x.placeholder || x.type === 'select') continue
      expect(KEEP.has(x.placeholder), `${x.label}: ${x.placeholder}`).toBe(true)
      // And none of them simply echoes its label.
      expect(x.placeholder.toLowerCase(), x.label).not.toBe((x.label ?? '').toLowerCase())
    }
    // "Enter email address" spent three words restating the label.
    expect(allFields.filter((x) => x.type === 'email').every((x) => x.placeholder === 'name@example.com')).toBe(true)
  })
})
