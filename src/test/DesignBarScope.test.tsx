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
  it('Home carries neither other page’s controls — nor anything else', () => {
    /* EMPTY WAS THE RULING UNTIL 2026-12-07, and it was the end of a
       clear-out rather than a bar against Home ever carrying a question
       again. The journey switch was the last learner-side control and moved
       to the demo bar with the stage and the survey (2026-12-02), which put
       Home back where Eric left it on 2026-11-19: "on the learner side hide
       all design controls, except for breakpoint". Then the extension offer
       arrived with a live question — which surface makes it — and Jillienne:
       "can we put that toggle in the design bar which is what is supposed to
       be used for".

       ⚠ SO THIS CASE IS A LIST NOW, NOT A LENGTH, and that is the point. What
       it has always caught is another page's control arriving here, and an
       exact list still catches it; `toEqual([])` would only have gone on
       working by keeping Home empty forever. Anything appearing here that is
       not an extension control is the regression.

       ⚠ THESE THREE REACH THIS VERSION BY FAMILY, NOT BY NAME. They are
       scoped to `eric-atlas-e2e` and `versionInScope` hands them to its copy,
       so they are on Jill/Atlas-Main's bar while `AtlasExtensionBand` is
       mounted on the demo alone. Known and accepted when the bar was asked
       for; mounting the band here too is the fix. */
    const home = onBar('jill-atlas-main', 'jill', 'atlas:home')
    /* ⚠ EMPTY AGAIN — 2026-12-11. The three it carried (`atlas-extension-offer`,
       `atlas-extension-band-style`, `atlas-home-pacing`) were all decided and
       retired that day: V3, Beige, On. Still an exact list, for the reason
       above — the next live question on Home goes in here by name.
       ⚠ ONE, since 2026-12-29: `atlas-home-pacing-kpis`, the pace column as
       the Study planner's V4 KPI card. It is Home's own question and names
       `atlas:home`, so it is here and on no other page's bar.
       TWO, since 2026-12-30: `atlas-resources-cart`, whether the resource pop-ups' Add to Cart opens the cart. */
    expect([...home].sort()).toEqual(['atlas-home-pacing-kpis', 'atlas-resources-cart'])
    expect(home).not.toContain('atlas-courses-card-prd-fields')
    expect(home).not.toContain('transcripts-row-sheet')
  })

  it('My Courses carries the affidavit-stage and access-ended card controls and nothing from the other pages', () => {
    /* The Old card / New card control was retired on 2026-12-02 with the new card decided; the same day the card gained
       a control — whether Home's course's card follows the demo bar's Affidavit stage. 2026-12-14 added the
       access-ended states (Chi's review). The extension-always control came and went on 2026-12-18, retired at its ship. */
    const courses = onBar('jill-atlas-main', 'jill', 'atlas:courses')
    expect(courses).toEqual([
      'atlas-resources-cart',
      'atlas-courses-card-affidavit',
      'atlas-courses-access-ended',
      'atlas-courses-resource-upsell',
    ])
  })

  it('Certificates & Transcript carries its empty-state toggle and nothing else', () => {
    /* Its rows, cell and Download Transcript controls were retired on 2026-12-02 with their decisions made. */
    const transcripts = onBar('jill-atlas-main', 'jill', 'atlas:transcripts')
    expect(transcripts).toEqual(['transcripts-empty-state'])
  })

  it('and Compass still carries none of the dashboard’s', () => {
    /* The other direction, which is what the surface rule was built for. */
    const compass = onBar('jill-atlas-main', 'jill', 'compass:overview')
    expect(compass).not.toContain('atlas-courses-card-prd-fields')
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

  it('keeps all three of the journey’s controls OFF the design bar', () => {
    /* 2026-12-02, in two steps: "move the Affidavit stage to the demo tools",
       then "now move the affidavit journey toggle to the demo tools too".
       What a learner is in the middle of, whether their course asks for a
       survey, and which Home a stakeholder is being shown are all statements
       about the PRODUCT — none of them is a detail a designer is still
       choosing between. `surface` is the field that means "draw me on the
       design bar", so its absence is the move. */
    for (const key of ['atlas-affidavit-journey', 'atlas-affidavit-stage', 'atlas-survey-required']) {
      expect(def(key)?.surface, key).toBeUndefined()
      /* …and no `surfaces` either: both fields are the design bar's, and a
         page scope on a demo control is a rule nothing reads. */
      expect(def(key)?.surfaces, key).toBeUndefined()
      /* The version list stays as the record of where they apply — the demo
         bar gates on the same list. */
      expect(def(key)?.versions, key).toEqual(['jill-atlas-main'])
    }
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
