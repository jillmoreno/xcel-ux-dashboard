import { describe, expect, it } from 'vitest'
import { FEATURE_FLAGS, designControlsFor } from '@/context/FeatureFlagContext'

/**
 * THE DESIGN BAR CARRIES THE PAGE'S OWN CONTROLS — 2026-12-02, Jillienne:
 * "the design controls are not right, they should be showing based on the
 * page the user is currently on. The Home page should never be showing the
 * Courses card toggles, or the Certs & Transcripts rows. What happened to our
 * flag rules that only showed the toggles that were relevant to the page the
 * user was on."
 *
 * ⚠ NOTHING WAS BROKEN; THE RULE HAD NEVER BEEN TAUGHT ABOUT THESE PAGES.
 * `surfaces` on a flag plus `useDeclareDesignSurface` on a page have been
 * exclusive in both directions since 2026-10-16, and Compass, the invite flow
 * and Atlas Admin all declared themselves. Home, My Courses and Certificates
 * & Transcript never did — so all three read as "no surface", and every
 * control that named none showed on all of them. The day the Certificates
 * and My Courses work landed, that was nine page-specific controls on every
 * learner page.
 *
 * What this file pins is the half that is easy to undo by accident: a new
 * control landing without `surfaces` shows up on pages it does nothing on,
 * and nothing errors.
 */
const onBar = (versionId: string, owner: 'jill' | 'eric', surface: string | null) =>
  designControlsFor(versionId, owner, surface).map((f) => f.key)

describe('every page carries its own controls', () => {
  it('Home carries the journey switch and neither other page’s controls', () => {
    const home = onBar('jill-atlas-main', 'jill', 'atlas:home')
    expect(home).toContain('atlas-affidavit-journey')
    expect(home).not.toContain('atlas-courses-card-prd-fields')
    expect(home).not.toContain('transcripts-row-sheet')
    expect(home).not.toContain('transcripts-cell-columns')
  })

  it('My Courses carries the card control and nothing from Home', () => {
    const courses = onBar('jill-atlas-main', 'jill', 'atlas:courses')
    expect(courses).toContain('atlas-courses-card-prd-fields')
    expect(courses).not.toContain('atlas-affidavit-journey')
    expect(courses).not.toContain('transcripts-row-sheet')
  })

  it('Certificates & Transcript carries its four and nothing else', () => {
    const transcripts = onBar('jill-atlas-main', 'jill', 'atlas:transcripts')
    for (const key of [
      'transcripts-row-sheet',
      'transcripts-cell-columns',
      'transcripts-download-link',
      'transcripts-empty-state',
    ]) {
      expect(transcripts, key).toContain(key)
    }
    expect(transcripts).not.toContain('atlas-affidavit-journey')
    expect(transcripts).not.toContain('atlas-courses-card-prd-fields')
  })

  it('and Compass still carries none of the dashboard’s', () => {
    /* The other direction, which is what the surface rule was built for. */
    const compass = onBar('jill-atlas-main', 'jill', 'compass:overview')
    expect(compass).not.toContain('atlas-affidavit-journey')
    expect(compass).not.toContain('transcripts-row-sheet')
  })
})

describe('the skin is not a page', () => {
  /* ⚠ THE LIST IS PINNED so a sixth has to be argued for. `everywhere` skips
     the surface test, which is the one way back to the noise this change
     removed — a control that acts on one page names that page. */
  const EVERYWHERE = FEATURE_FLAGS.filter((f) => f.everywhere).map((f) => f.key).sort()

  it('is five controls, and all five are chrome', () => {
    expect(EVERYWHERE).toEqual([
      'atlas-background',
      'atlas-brand-skin',
      'atlas-brand-skin-v3',
      'atlas-header-v2',
      'atlas-heading-font',
    ])
  })

  it('shows on every page of the product it belongs to, declared or not', () => {
    /* Eric's V3, which is where Brand and Background are scoped. Before
       `everywhere` existed they reached these pages by naming no surface —
       and the moment Home declared itself, that same silence would have taken
       them off it. */
    for (const surface of ['atlas:home', 'atlas:courses', 'atlas:transcripts', null]) {
      const bar = onBar('eric-atlas-v3', 'eric', surface)
      expect(bar, String(surface)).toContain('atlas-brand-skin-v3')
      expect(bar, String(surface)).toContain('atlas-background')
    }
  })

  it('still answers to the version — everywhere is not everyone', () => {
    /* A surface narrows WHERE a control shows; it never hands one a pass into
       a version it was not written for. Brand V3 is Eric's V3 and White. */
    expect(onBar('jill-atlas-main', 'jill', 'atlas:home')).not.toContain('atlas-brand-skin-v3')
  })
})

describe('the two bars', () => {
  const def = (key: string) => FEATURE_FLAGS.find((f) => f.key === key)

  it('keeps the stage and the survey OFF the design bar', () => {
    /* 2026-12-02: "I think we need to move the Affidavit stage to the demo
       tools". What a learner is in the middle of is a statement about the
       product for a stakeholder; whether a course asks for a survey is a fact
       about the course, like the bar's own Course and Expires. Neither is a
       decision a designer still has open. `surface` is the field that means
       "draw me on the design bar", so its absence is the move. */
    expect(def('atlas-affidavit-stage')?.surface).toBeUndefined()
    expect(def('atlas-survey-required')?.surface).toBeUndefined()
    /* …and the version list stays as the record of where they apply — the
       demo bar gates on the same list. */
    expect(def('atlas-affidavit-stage')?.versions).toEqual(['jill-atlas-main'])
    expect(def('atlas-survey-required')?.versions).toEqual(['jill-atlas-main'])
  })

  it('keeps the journey switch ON it — which Home renders is a design choice', () => {
    expect(def('atlas-affidavit-journey')?.surface).toBe('design')
    expect(def('atlas-affidavit-journey')?.surfaces).toEqual(['atlas:home'])
  })

  it('names the survey’s arms something `?ff=` can actually pin', () => {
    /* ⚠ `on` AND `off` ARE THE TOGGLE GRAMMAR. `readUrlFlagOverrides` reads
       `key:on` as "enable this flag" and never reaches the variant, so a
       variant called `on` is a value no shared link can pin and no `?ff=`
       test can reach — silently, with the control still showing the default. */
    const values = def('atlas-survey-required')?.variants?.map((v) => v.value) ?? []
    expect(values).toEqual(['none', 'required'])
    expect(values).not.toContain('on')
    expect(values).not.toContain('off')
  })
})
