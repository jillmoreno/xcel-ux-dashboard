import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ChevronDown, ChevronRight, Flag, HelpCircle, X } from '@/icons'
import { Tooltip } from '@/components/ui/Tooltip'
import { Select } from '@/components/ui/Select'
import { acquireBodyScrollLock } from '@/utils/bodyScrollLock'
import {
  FEATURE_FLAG_PAGES,
  useFeatureFlags,
  NAV_SECTION_FLAGS,
  navSectionFlagKey,
  type FeatureFlagDefinition,
  type FeatureFlagPage,
  type FeatureFlagPageId,
  type FeatureFlagState,
  type FeatureFlagVariant,
  FLAG_DESIGNERS,
  flagOwner,
  type DesignerId,
} from '@/context/FeatureFlagContext'
import {
  DISCOVERABILITY_DASHBOARD_VERSIONS,
  defaultDiscoverabilityVersionFor,
  type DashboardVersion,
} from '@/data/dashboardVersions'
import { useFeatureFlagPanel } from './FeatureFlagPanelContext'
import { useAccount } from '@/context/AccountContext'

/* ⚠ `readOwnerTab` / `writeOwnerTab` AND THEIR `cgp.featureFlags.ownerTab` KEY
   WENT ON 2026-10-05, with the tab strip. Nothing persists a designer choice
   here any more — the panel reads the owner off the ACTIVE VERSION, so there is
   no choice of its own to remember. A stored key from the day it existed is
   simply ignored. */

/**
 * Map the current pathname to the FeatureFlagPageId that owns it, so
 * the panel can auto-select the page the learner is currently viewing
 * when they open it. Returns `null` when the route doesn't correspond
 * to any cataloged page (e.g. /account/*, /resources/:id) — the panel
 * falls back to the page selector in that case.
 *
 * Listed routes mirror the surfaces enumerated in `FEATURE_FLAG_PAGES`
 * (see FeatureFlagContext.tsx). When a new page is added to that
 * catalog, add the matching pathname prefix here too.
 */
function flagPageIdForPath(pathname: string): FeatureFlagPageId | null {
  if (pathname.startsWith('/dashboard-rebrand')) return 'dashboard-rebrand'
  if (pathname.startsWith('/onboarding-flow')) return 'onboarding-flow'
  if (pathname.startsWith('/resource-updates')) return 'learning-resources'
  if (pathname.startsWith('/dashboard')) return 'dashboard'
  if (pathname.startsWith('/membership')) return 'membership'
  if (pathname.startsWith('/my-learning/courses')) return 'my-courses'
  if (pathname.startsWith('/my-learning/podcasts')) return 'my-podcasts'
  if (pathname.startsWith('/my-learning/certificates')) return 'certificates'
  /* ⚠ `/my-learning/path` AND `/catalog` RETURN null SINCE 2026-10-05 — their
     flag PAGES were retired, not their routes. Both routes still render, and
     their surviving flags were re-filed to `dashboard-rebrand`, which is where
     the components that read them actually draw. null means the panel opens on
     the page selector rather than scoping to a page that no longer exists. */
  return null
}

/**
 * Per-feature flag scope (Dashboard Rebrand). When on `/dashboard-rebrand` the
 * panel surfaces ONLY the relevant flag keys; every other route shows all flags
 * (the "Explore Dashboard" default). Audited: the rebrand renders the membership
 * overview + reused pages (not the flag-driven DashboardV1–V5 widgets) and pins
 * Elite (so STC-only Learning Path flags never surface).
 *
 * The rebrand ships two layouts (Marketing Focused — the default — and Learner
 * Focused), both of which replace the top Your-Learning row with a joined band.
 * The flags that only tuned the retired Stacked/Vibrant layout + the dead
 * Featured Products flag were removed in the flag audit (see `REBRAND_FLAGS`).
 * The Membership KPI-band flags (`membership-summary-style`,
 * `membership-savings-cta`) never surface here — that band was removed from the
 * stacked layout (it lives only on the standalone `/membership` V7 page now). The
 * retired Side-by-side / Vibrant versions used to widen this scope.
 */
// The rebrand ships two layouts — Marketing Focused (default) + Learner Focused
// — both of which replace the top Your-Learning row with a joined band. The
// flags that only tuned the retired Stacked/Vibrant layout (jump-back-in
// color/style, learning-path width/breakdown, learning-vibrant) + the dead
// Featured Products flag were removed in the flag audit.
const REBRAND_FLAGS = [
  // Exam date — one store for the calendar and the Schedule State Exam widget.
  'exam-date-single-store',
  // Compass Learning — whose surface renders there, and the planner's concept.
  'compass-surface',
  'compass-dashboard-nudge',
  'compass-dashboard-state',
  // Her Workspace and its six axes (2026-11-04, from v4). Listed here as well
  // as on the Design bar: the bar scopes them to `compass:workspace`, and a
  // reviewer who is not on that page still needs a way to reach them.
  'compass-workspace',
  'compass-workspace-layout',
  'compass-workspace-home',
  'compass-workspace-story',
  'compass-workspace-sessions',
  'compass-workspace-rubi',
  'compass-workspace-view',
  'compass-panel',
  // Which version of the lesson renders — Anjani's, Jeff's, or the refined one
  // (2026-11-05). Listed here as well as on the Design bar for the same reason
  // the Workspace axes are: the bar scopes it to `compass:session`, and a
  // reviewer who is not inside a lesson still needs a way to reach it.
  'compass-content-version',
  // Jeff's own demo controls, ported as flags (2026-11-05).
  'compass-jeff-start',
  'compass-jeff-exam-tips',
  'compass-jeff-pointers',
  // The Readiness prototype (2026-11-05) and which of its sixteen states.
  'compass-overview-version',
  'compass-readiness-stage',
  // Jeff's thirteen-page Compass MVP (2026-11-09). Here for the same reason
  // `compass-content-version` is: the bar scopes it to his own surface and the
  // Overview, and a reviewer who has landed anywhere else in Compass still
  // needs a way to reach it.
  'compass-mvp-version',
  // The Refined Readiness page's hero — single ring vs the tested three rings
  // (2026-11-09). Only bites on the Refined arm of Compass version.
  // The Overview's merged Progress + Next step card (2026-11-11) — three
  // arrangements, flipped from the bar while the shape is being decided.
  'compass-course-rows',
  'compass-course-blurb',
  'compass-course-fold',
  'compass-course-exam',
  'compass-refined-ground',
  'compass-course-image',
  'compass-course-mark',
  'compass-course-status',
  'compass-overview-focus',
  'compass-overview-focus-swap',
  'compass-overview-pace-note',
  'compass-overview-next-mark',
  'compass-refined-readiness-hero',
  'compass-planner-rubi',
  'compass-planner-return',
  'compass-planner-under',
  'compass-planner-day-off',
  'compass-planner-absence',
  // My Purchases — order ledger vs. the not-built-yet placeholder, and the
  // cards-vs-table layout A/B on top of it.
  'account-purchases-ledger',
  'purchases-layout',
  // Appearance Preferences row in the account dropdown — off by default.
  'account-appearance-preferences',
  // NOTE: `dashboard-progress-state` and `dashboard-education-type` were
  // intentionally dropped from this rebrand scope — the always-visible Demo
  // Controls bar (`DemoControlsBar`) exposes them as dedicated Progress /
  // Education dropdowns on `/dashboard-rebrand`, so surfacing them in the panel
  // here too was a redundant, worse copy of a control sitting right in the bar.
  // Both flags are still fully defined in the catalog and still surface in the
  // panel on every other (unscoped) route.
  // Personalize-profile nudge band on the overview.
  // Free Content promo bands (blog + podcast) under the upsell band.
  // Full-width course header above the overview — off by default.
  // Study Journey rail treatment — compact rail / syllabus card.
  'dashboard-journey-style',
  // Current Course Progress stats treatment — bare cells / stat card. A
  // separate axis from the block style, so the two combine.
  // Current Course Progress block treatment — light / big-number / navy card.
  // Variant-only; a treatment rather than a different set of facts.
  'dashboard-course-header',
  // HOW HARD THE LEARNER STUDIES — Crammer / Average / Thorough (2026-10-20).
  // A demo axis like Course and Expires, not a treatment: it is a `studyPace`
  // input, so it moves the week goal, the hours a week, the completion date,
  // the pace's name and its icon together. On the amber bar as "Pacing"; here
  // because `FlagPanelScope.test.ts` is right that a flag claiming this page
  // and absent from the panel is reachable only by hand-editing `?ff=`.
  'dashboard-pace-style',
  // THE EXAM DATE PROMPT's two shapes — Card / Row (as a stop), 2026-10-20.
  // It was a design-bar control until Card was decided; the arms are kept and
  // this is now the only place to reach Row, which is why it is listed rather
  // than left `?ff=`-only.
  'atlas-exam-prompt',
  // THE HOME COLUMN's alignment — Centred / Left aligned, 2026-10-20. Design-bar
  // control until Centred was decided; listed here so Left stays reachable.
  'atlas-home-align',
  // THE STUDY PACE CARD's two shapes — Ring / States (as it was), 2026-10-20.
  // Same story. ⚠ Losing `surface: 'design'` also makes this a
  // promote-to-prototype candidate, which it was deliberately not before.
  'atlas-pace-card',
  'atlas-course-tabs-place',
  // THE DEVICE BREAKPOINT the app is framed at — Live / Mobile / Tablet / Desktop / Wide, 2026-10-30 (Eric). A design-bar
  // control; listed so it is reachable from the panel too.
  'home-breakpoint',
  'course-launcher-style',
  'dashboard-clp-style',
  // Pacing tile treatment on the Testing version — lo-fi / rate / runway /
  // balance. Variant-only, and inert on every other version, where the tile is
  // still half of the square pair.
  // Heading font on the overview — Sans (brand) ⇄ Serif. Variant-only; see the
  // catalog entry for why the serif is a system stand-in rather than the face
  // on the live site.
  'dashboard-heading-font',
  /* ⚠ ON THE DESIGN BAR *AND* HERE — 2026-10-05. `atlas-heading-font` is
     `surface: 'design'`, so its control lives on the Design bar; this list is
     what makes it reachable in the PANEL as well, and `FlagPanelScope.test.ts`
     fails any flag claiming the rebrand page that is missing from it. The two
     are not alternatives: the bar is the fast route while you are looking at
     the page, the panel is where every flag is findable. */
  'atlas-heading-font',
  'atlas-affidavit',
  'atlas-affidavit-v2',
  'affidavit-modal-house-style',
  'affidavit-v2-moment',
  'affidavit-v2-state',
  'affidavit-v2-pattern',
  'affidavit-v2-middle',
  'affidavit-v2-loa',
  /* The affidavit JOURNEY — the Colorado stages, 2026-12-01. Both are
     `surface: 'design'` on `jill-atlas-main`; these two lines are what make
     them findable in the panel as well. */
  'atlas-affidavit-journey',
  'atlas-affidavit-stage',
  'atlas-survey-required',
  // The optional survey's four presentations, 2026-12-08 (Afsana).
  'atlas-survey-presentation',
  'atlas-home-long-title',
  'atlas-sheet-title-serif',
  // Eric's Figma pass on the ring card, 2026-10-30 — on/off.
  'atlas-pace-card-figma',
  // The profile menu's Learner / Admin mode, 2026-11-03 — on/off.
  'atlas-header-mode-switch',
  // The course count beside Quick Links' My Courses, 2026-11-03 — on/off.
  'atlas-quick-links-course-count',
  // The account pages in the learning pages' layout, 2026-11-03 — on/off.
  'atlas-account-quick-links',
  // Every container at a 16 corner, 2026-11-03 — on/off.
  'atlas-card-radius-16',
  'atlas-exam-date-step',
  // Step 2's Flashcards and On-demand Lecture Videos, Eric's Version 3 — on/off (2026-12-29).
  'atlas-optional-purchases',
  'atlas-resources-cart', // 2026-12-30 — Add to Cart in those pop-ups opens the cart
  // The demo bar's Pace status — which status the pacing column is walked to, 2026-12-11.
  'atlas-pace-scenario',
  'atlas-home-pacing-kpis',
  'atlas-admin',
  'atlas-admin-left-nav',
  'atlas-admin-student-analysis',
  'atlas-admin-background',
  'atlas-admin-flow',
  'atlas-v3-progress',
  'atlas-v3-link-tiles',
  'atlas-wip-quick-links-side',
  'atlas-background',
  'demo-start-point',
  /* B2B vs B2C at Secure Checkout — 2026-10-22. On the Design bar AND here,
     for the reason spelled out above `atlas-heading-font`: the bar is the fast
     route while you are on the checkout, the panel is where it is findable
     from anywhere in the version. */
  'invite-flow-journey',
  /* Invite Flow V3's model type and its two flow lists — 2026-10-30. */
  'invite-v3-model',
  'invite-v3-flow-b2b',
  'invite-v3-eric-pdp',
  'pdp-products',
  'invite-v3-flow-b2c',
  'invite-v3-cart',
  'invite-v3-email-account',
  'partner-code-ask',
  'order-confirmation-style',
  'split-journey-rail',
  'pdp-products',
  'pdp-single-head',
  'pdp-course-cards',
  'invite-missing-details',
  'e2e-ends-at-password',
  'e2e-loading-opens-home',
  'e2e-course-overview-opens-compass',
  'e2e-begin-opens-compass-session',
  'feedback-survey-notifications',
  'e2e-session-keeps-atlas-header',
  /* The Atlas learning pages (2026-11-02) — My Courses' data source and its
     buttons, and whether a certificate card opens. Listed here for the reason
     `FlagPanelScope.test.ts` enforces: a flag claiming `dashboard-rebrand` and
     missing from this list is reachable only by hand-editing `?ff=`. */
  'atlas-home-opens-learning-pages',
  'atlas-pages-quick-links',
  'atlas-courses-card-style',
  'atlas-courses-from-library',
  'atlas-courses-card-affidavit', // 2026-12-02 — the Home course's card follows the demo bar's Affidavit stage
  'atlas-courses-access-ended', // 2026-12-14 — Access Ended states on My Courses, from Chi's review
  'atlas-courses-resource-upsell', // 2026-12-30 — Additional Resources on the Florida Life and Health card and its sheet
  'atlas-courses-open-course',
  'atlas-certificates-card-style',
  'atlas-certificates-open-detail',
  'atlas-certificates-transcripts-body',
  'transcripts-certificate-statuses', // 2026-11-25 — the Certificates & Transcript page to the PRD, on a copy of the panel
  'atlas-account-nav-page-title', // 2026-11-30 — the profile pages' nav titled by the page, no rule, no title in the body
  'atlas-header-nav-borderless', // 2026-12-01 — Home and My Courses in the header without their outline
  'atlas-phone-menu-desktop-items', // 2026-12-01 — the phone's three-bar menu lists the desktop's items
  'transcripts-empty-state', // 2026-12-01 — the Certificates & Transcript page's empty state, My Courses' card by value, on the design bar
  'atlas-rail-account-group',
  'atlas-header-my-courses',
  'atlas-account-profile-nav',
  'e2e-walk-journey-steps',
  'atlas-header-v2',
  'atlas-white-top-nav',
  'atlas-brand-skin',
  'atlas-brand-skin-v3',
  'hybrid-lesson-block',
  'hybrid-course-expiry',
  'compass-session-chrome',
  'compass-session-centred',
  'compass-key-terms-rating',
  'compass-check-confidence',
  'compass-infographic-chart',
  'atlas-pace-standing',
  'atlas-readiness-section',
  'compass-resume-opens-session',
  'hybrid-pace-standing',
  'hybrid-title-lesson',
  'hybrid-quick-links-style',
  /* ⚠ RE-FILED TO THIS PAGE 2026-10-05 when the `learning-path` flag page was
     retired. They draw inside the rebrand shell (`InlineStudyCalendar`, twice),
     so this is where they belong — the old page was a standalone LMS surface
     this platform does not have. */
  'study-calendar-state',
  'study-calendar-status',
  // Text ramp for the whole rebrand app — Neutral (the brand guide's Charcoal
  // and Gray) ⇄ Tiers (the sign-in prototype's warm ink / muted / faint).
  // Variant-only; light theme only. See the catalog entry.
  'dashboard-text-tiers',
  // Study Pace card's lower half — Prose (three sentences) ⇄ Stats (three
  // divided cells). Variant-only; see the catalog entry.
  'study-pace-readout',
  // Which preset the Study Pace card opens on — the Pacing demo control's
  // flag. Variant-only; see the catalog entry.
  'study-pace-preset',
  /* ⚠ ADDED 2026-09-28, AND THEY SHOULD HAVE BEEN HERE FROM THE START. Six
     flags shipped with `page: 'dashboard-rebrand'` and were still invisible in
     the panel on that route, because `page` drives the page CARD and its count
     while THIS LIST drives what the panel renders. Setting one without the
     other leaves a flag reachable only by hand-editing `?ff=` — which is how
     all six were being demoed. */
  'course-entry-style',
  'exam-card-placement',
  'home-tile-style',
  'journey-scale-style',
  'journey-stop-mark',
  'combined-progress-bar',
  'course-entry-details',
  /* `exam-step-style` was listed here until 2026-09-29; it was retired when its
     `ask-first` arm became unconditional. These two are what remain of that
     card's controls — both only do anything on the arm that won. */
  'exam-calendar-style',
  'exam-card-background',
  'journey-quick-links',
  'journey-step-order',
  'study-pace-hidden',
  'nav-rail-icons',
  'nav-rail-captions',
  /* Left rail ⇄ top nav — the nav-placement exploration. It leads the
     Navigation group, which is where a control that decides whether the rail
     exists at all belongs. */
  'nav-placement',
  'nav-help',
  /* Whether the rail paints its own surface on Home. */
  'nav-rail-surface',
  /* ⚠ ADDED 2026-09-28 AFTER A REVIEW, and these are OLDER misses than the
     seven above. Git history says none of the four was ever in this list — they
     were never removed, just never added, going back to their own introducing
     commits. Each drives something on the rebrand page and none has a control
     anywhere else. */
  'study-pace-widget',
  'dashboard-journey-complete',
  'header-notifications',
  'notification-state',
  /* What the feed CARRIES, beside each other because they are one surface
     read from two headers. The bell's own shape — that it opens a dropdown
     at all, and that the dropdown stops at five rows — stopped being a
     question on 2026-12-09 and left this list with its flags. */
  'course-expiry-notifications',
  // The Notifications PRD, built (2026-12-15): N-15's timing and the six it added.
  'access-reminders-prd',
  'inactivity-notifications',
  'falling-behind-notifications',
  'course-complete-notifications',
  'action-needed-notifications',
  'completion-reversed-notification',
  'compliance-message-notification',
  'affidavit-notifications',
  'purchase-notifications',
  // Whether View receipt on those rows opens My Purchases (2026-12-15).
  'bell-receipt-travels',
  /* The certificate notifications in the bell (2026-12-03, five since
     2026-12-04) — the Certificates & Transcript page's statuses, as a feed.
     Beside its two neighbours because it is the same surface. */
  'transcript-notifications',
  // How the Study Pace card offers a choice — the clickable week Strip, or
  // three named Options. Variant-only; see the catalog entry.
  'study-pace-chooser',
  // Recommended for You band — show/hide the whole section.
  'dashboard-recommended',
  // Recommended card blurb — show/hide the "what this is" line on the cards.
  // Recommended band layout — ON = horizontal carousel (scroll); OFF = a
  // fit-to-screen grid that shows only as many whole cards as fit (no scroll),
  // keeping the See All link and every Card style (Shelf / Large / Trending).
  // Recommended card A/B — a dedicated two-way toggle (Compact square ⇄ What's
  // Trending) that overrides the band's card style on the live Home. OFF leaves
  // the band on its normal Card style. Drives the "Recommended Card A/B" tile.
  // Single ⇄ multiple professions — drives the Resource Library Profession filter row.
  'profession-count',
  // Resource Library hero — full custom hero ⇄ compact standard section hero.
  // Resource Library card style — compact shelf cards ⇄ classic image-header cards.
  // "Your study weeks" band above Recommended for You.
  'dashboard-week-summary',
  // Whether the Continuing Ed path has a study plan at all. Gates the content
  // the flag below renders, so the two belong together in the panel.
  'ce-study-plan',
  // Jump Back In card layout inside that band — Up Next courses ⇄ today's
  // study-plan tasks.
  // Full-width Current Learning Path band (navy CLP + Jump Back In) — variant
  // D/E, or Jump Back In only. (Its "When to show" secondary axis was removed
  // 2026-09-16 with `dashboard-whats-new-layout`.)
  'dashboard-clp-fullwidth',
  // Career Tools section — show/hide the Rubi AI tool cards at the bottom of
  // the dashboard overview.
  // Left-nav SECTION VISIBILITY — one toggle per rail item (Home excepted; see
  // NAV_SECTION_FLAGS). Spread from the same list the catalog and the rail read,
  // so a new rail item is in scope automatically rather than being authored
  // into the catalog and then silently missing from the panel on the one route
  // where the left nav actually lives.
  ...NAV_SECTION_FLAGS.map((n) => navSectionFlagKey(n.section)),
  // Left Nav Color Options — the single rail-color flag: the six shipped rails
  // (Navy / Graphite / Brand 800 / Light 1–3) plus any Nectar Neutral ramp step
  // (050–950), in one dropdown. Wins over the Appearance preference while on.
  // (Merged the former `platform-nav-color` flag into this one, 2026-08-17.)
  'nav-gray-scale',
  // The Learning Paths count flag drives the Current Learning Path widget's
  // "View All (N)" + the My Learning Paths sheet.
  'learning-paths-count',
  // Which version of the "Learning Path" rail item shows — V1 single path +
  // Switch Learning Path sheet, or V2 the searchable landing page.
  'learning-path-version',
  // Hide the Courses page's left filter rail (list expands full-width).
  // Show the Courses page Card / Table view toggle (+ table view).
  // Show the Learning Paths landing Grid / Table view toggle (+ table view).
  // Learning Paths status labels — compliance (On Track/At Risk…) ⇄ status
  // (In Progress/Expiring Soon…).
  // Current Learning Path → Details sheet: status Style (band ⇄ color-coded
  // callout) + Placement (in Progress tab ⇄ above the tabs).
  // Single ⇄ multiple states — drives the Learning Paths landing State filter row.
  'state-count',
  // Purchase Course upsell flow — which sheet opens when a shopper clicks a
  // course card: CURRENT single-screen Purchase Course sheet ⇄ NEW two-step
  // "Choose how to enroll → Complete purchase" upsell. Included here (not just
  // the dev-handoff route) so it's toggleable from the Dashboard Discoverability
  // panel — it also drives the dashboard Recommended band cards, which route
  // through CourseSheetSwitch.
  // Purchase Course sheet price copy — when a member is already entitled, show
  // the original price struck through as a savings anchor beside the "Included
  // with Membership" chip (ON) or the chip alone (OFF, default). Never "$0.00".
  // Course Catalog cards — a 6px tier-colored accent along the bottom of the
  // card image on products included in the member's current membership.
  // Purchases → Gift Recipients (purchase-for-others tracking). The section
  // renders INSIDE this shell (`?section=gift-recipients`), so its flags have to
  // be in this scope to be reachable while a reviewer is looking at it. They
  // carry `page: 'account-purchases'`, so the scoped panel groups them under
  // their own "Purchases" page card rather than under Dashboard Rebrand.
  'gift-recipients',
  'gift-recipients-layout',
  // The Atlas/Compass version's own flags (feat/atlas-compass-global-nav). They
  // were added to the catalog without this scope on 2026-09-28/30, so the panel
  // never showed them on /dashboard-rebrand — added 2026-09-30.
  'atlas-xcel-palette',
  'atlas-right-rail-layout',
  'atlas-home-layout',
  'prototype-bar-branch-home',
]

/**
 * The standalone Onboarding Flow's flags — the new-user setup wizard axes
 * (extracted from the Dashboard Rebrand scope): the wizard-variant / goal-step
 * shape, the QE/CE education type, single ⇄ multiple licenses + states, and the
 * per-option Goal toggles (Elite CE).
 */
/* EMPTY since 2026-12-11 — every onboarding flag was retired at its default
   (Archive rows `onboarding-journey-flags` and `setup-goal-step-flags`). The
   scope stays so the route still narrows the panel. */
const ONBOARDING_FLAGS: string[] = []

/**
 * Learning Resources Updates scope — the standalone `/resource-updates`
 * demo page. Surfaces only the resource-viewer flags (attachments block +
 * suggested-topics pane and its two sub-toggles).
 */
/* EMPTY since 2026-12-11 — the four `resource-*` flags were retired at their
   defaults (Archive row `resource-rail-flags`). The scope stays so the route
   still narrows the panel instead of falling through to every flag. */
const RESOURCE_UPDATES_FLAGS: string[] = []

/**
 * The in-scope flag keys for a route, or `null` when unscoped (show all).
 *
 * Exported so tests can COUNT the scope rather than hardcoding its size. That
 * number was literal in four assertions and every flag added to the scope
 * broke all four — the size was never the subject, the panel honouring the
 * scope is.
 */
export function flagScopeForPath(pathname: string): string[] | null {
  if (pathname.startsWith('/dashboard-rebrand')) {
    return REBRAND_FLAGS
  }
  if (pathname.startsWith('/onboarding-flow')) {
    return ONBOARDING_FLAGS
  }
  if (pathname.startsWith('/resource-updates')) {
    return RESOURCE_UPDATES_FLAGS
  }
  return null
}

/**
 * Left-anchored slide-over for the platform-wide feature-flag editor.
 * (Opened from the admin tools menu; all admin-tools surfaces slide in
 * from the left so they don't collide with the right-anchored account
 * menu chrome.)
 * Two-step UI:
 *
 *   Step 1 — Page selector:
 *     A list of every platform surface that *could* host flags
 *     (Dashboard, Membership, My Courses, etc.). Each row shows the
 *     page label, a one-line description, and either the flag count
 *     or "No flags yet". Click → step 2.
 *
 *   Step 2 — Flag list for the selected page:
 *     The same flag-card list this panel used to render, but
 *     filtered to flags whose `page` field matches the selection.
 *     The header gains a back affordance ("← Dashboard") so
 *     reviewers can hop back to the page list without closing the
 *     panel.
 *
 * Adding a new page is a one-line change in `FEATURE_FLAG_PAGES`
 * (see FeatureFlagContext.tsx). New flags pick their page via the
 * `page` field on the definition.
 *
 * Anatomy + lifecycle mirror `<SwitchAccountPanel>`:
 *   - portal-rendered overlay + dialog
 *   - focus trap, Esc-to-close, body scroll lock
 *   - restores prior focus on close
 *
 * Open state is owned by `FeatureFlagPanelContext` so AccountMenu
 * (or any future entry point) can pop the panel without
 * prop-drilling.
 */
export function FeatureFlagPanel() {
  const { open, closePanel } = useFeatureFlagPanel()
  const {
    flags,
    definitions,
    setEnabled,
    setVariant,
    setSecondaryVariant,
    reset,
    saveAsDefault,
    restoreOriginals,
    hasCustomDefaults,
    demoMode,
  } = useFeatureFlags()
  // Transient "saved" confirmation after Set as default.
  const [justSavedDefault, setJustSavedDefault] = useState(false)
  /*
   * WHOSE FLAGS ARE SHOWING — derived from the DASHBOARD VERSION you are on,
   * 2026-10-05, replacing the tab strip that used to ask.
   *
   * ⚠ THE VERSION OWNS THE ANSWER. A flag is read inside whichever version is
   * rendering, so "which flags matter here" is a question the version already
   * answers — asking it again with a second tab strip was two controls for one
   * fact.
   *
   * ⚠ WHAT THIS COSTS, and it is the thing to watch: a flag belongs to ONE
   * designer, so selecting Eric's version hides every flag of Jill's — which
   * today is all of them. It is invisible right now because every version and
   * every flag is hers, and it will become very visible the day Eric has a
   * version. The empty state below is what has to carry that; if it reads as a
   * broken panel rather than a filter, this is the decision to revisit.
   *
   * ⚠ THE SAME RESOLUTION THE DEMO BAR USES — `?version=` else the brand
   * default. Reading only the param would make the panel default to Jill on
   * every fresh load regardless of which version is actually on screen.
   */
  const [params] = useSearchParams()
  const { brand } = useAccount()
  const activeVersionId = params.get('version') ?? defaultDiscoverabilityVersionFor(brand)
  const owner = flagOwner(
    DISCOVERABILITY_DASHBOARD_VERSIONS.find((v) => v.id === activeVersionId) ?? {},
  )
  const location = useLocation()
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const previouslyFocused = useRef<HTMLElement | null>(null)
  const titleId = useId()

  // Selected page — `null` means "show the page selector". On open
  // the panel auto-selects whichever cataloged page the learner is
  // currently viewing (e.g. opening from /my-learning/path lands
  // directly on the Learning Path flag list). Falls back to the page
  // selector when the current route isn't in the catalog. Reset on
  // close so the next open reads from the fresh location.
  const [selectedPageId, setSelectedPageId] =
    useState<FeatureFlagPageId | null>(null)

  useEffect(() => {
    if (!open) return
    previouslyFocused.current = (document.activeElement as HTMLElement) ?? null
    dialogRef.current?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        closePanel()
        return
      }
      // Focus trap — Tab cycles within the dialog.
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, input, [tabindex]:not([tabindex="-1"])',
        )
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        const active = document.activeElement
        if (e.shiftKey && active === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && active === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    const releaseScrollLock = acquireBodyScrollLock()
    return () => {
      document.removeEventListener('keydown', onKey)
      releaseScrollLock()
      previouslyFocused.current?.focus?.()
    }
  }, [open, closePanel])

  // Seed the page selection from the current route every time the
  // panel opens. Auto-selects the page the learner is viewing so they
  // don't have to drill through the page selector first. Falls back
  // to `null` (page selector) when the route doesn't map to a
  // cataloged page. Resets on close so the next open re-reads the
  // location. Doesn't fire mid-session — the panel is a focus trap,
  // so route changes only happen while it's closed.
  useEffect(() => {
    // Intentional: the page selection is seeded from the route on open and
    // reset on close — it can't be derived during render because the user
    // also mutates it by picking pages inside the panel.
    //
    // ⚠ THE `eslint-disable` / `eslint-enable` PAIR FOR
    // `react-hooks/set-state-in-effect` WAS HERE AND WENT ON 2026-10-05. The
    // rule stopped reporting on this effect once the designer tabs landed
    // (`setOwner` called `setSelectedPageId` outside any effect), and a
    // directive that suppresses nothing is itself a lint warning — so keeping
    // it traded one warning for another. That note said to put the pair back
    // if the rule ever reported here again.
    //
    // ⚠ IT DID, SAME DAY. The tabs moved to the Dashboard Versions sheet, the
    // out-of-effect `setSelectedPageId` went with them, and the rule resumed —
    // so the pair is back, exactly as instructed. Worth knowing that this
    // directive's presence tracks a call site in a DIFFERENT part of the
    // component: it will come and go again.
    /* eslint-disable react-hooks/set-state-in-effect */
    if (!open) {
      setSelectedPageId(null)
      return
    }
    // Scoped features start at the (filtered) page selector rather than
    // deep-linking into a page; unscoped routes auto-select the current page.
    setSelectedPageId(
      flagScopeForPath(location.pathname) != null
        ? null
        : flagPageIdForPath(location.pathname),
    )
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [open, location.pathname, location.search])

  // Auto-clear the "Default saved" confirmation a moment after it shows.
  useEffect(() => {
    if (!justSavedDefault) return
    const t = window.setTimeout(() => setJustSavedDefault(false), 1800)
    return () => window.clearTimeout(t)
  }, [justSavedDefault])

  if (!open) return null

  // Per-feature scope (route-based). `null` ⇒ show every flag; otherwise the
  // catalog is filtered to the in-scope keys.
  const scope = flagScopeForPath(location.pathname)
  const scopeDefinitions = scope
    ? definitions.filter((d) => scope.includes(d.key))
    : definitions
  /*
   * WHOSE FLAGS ARE SHOWING — 2026-10-05, the direct ask for two designer tabs.
   *
   * ⚠ A SECOND FILTER OVER THE FIRST, not a replacement. `scope` already
   * narrows the catalog to the feature being previewed; this narrows that to
   * one designer. Collapsing them into one pass would make a scoped preview
   * silently ignore the tab, which is the kind of thing that looks like the
   * filter "not working" rather than like two rules meeting.
   *
   * ⚠ IT IS A FILTER, NOT A PERMISSION — both tabs are always offered, and
   * `?ff=` still resolves every flag regardless of whose tab it is in.
   */
  const ownedDefinitions = scopeDefinitions.filter((d) => flagOwner(d) === owner)
  const ownedVersions = DISCOVERABILITY_DASHBOARD_VERSIONS.filter(
    (v: DashboardVersion) => flagOwner(v) === owner,
  )
  const scopedDefinitions = ownedDefinitions
  // A scoped feature with nothing in scope (e.g. Dashboard Rebrand) shows a
  // dedicated empty state instead of the page selector.
  const scopedEmpty = scope != null && scopeDefinitions.length === 0
  /* ⚠ THE OWNER'S EMPTY STATE IS NOT `scopedEmpty`, and the two must not be
     merged. `scopedEmpty` means "this feature has no flags"; this means "this
     designer has nothing yet", which is Eric's expected state on day one and
     wants different words. A tab that rendered the scoped empty state would
     tell him his FEATURE was empty. */
  const ownerEmpty =
    !scopedEmpty && ownedDefinitions.length === 0 && ownedVersions.length === 0

  const selectedPage = selectedPageId
    ? FEATURE_FLAG_PAGES.find((p) => p.id === selectedPageId) ?? null
    : null
  const flagsForPage = selectedPageId
    ? scopedDefinitions.filter(
        (d) => d.page === selectedPageId || d.extraPages?.includes(selectedPageId),
      )
    : []

  return createPortal(
    <div
      role="presentation"
      className="cre-sheet-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) closePanel()
      }}
      style={{
        position: 'fixed',
        /* ⚠ UNDER THE 40px RAIL AND WITH NO DIMMING since 2026-12-14, like
           the Scene, Rubi and design panels it now matches. Jillienne, of
           this sheet: "would be great if we could update that style of the
           flags". A click outside still closes it; the overlay is only the
           thing that catches that click. */
        inset: '40px 0 0 0',
        zIndex: 200,
        display: 'flex',
        justifyContent: 'flex-end',
        background: 'transparent',
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="cre-sheet-panel--right cre-flag-panel"
        style={{
          width: '100%',
          /* 460, not the other panels' 420: the widest row is five version
             pills, and at 420 the body scrolled sideways. */
          maxWidth: 460,
          height: '100%',
          background: 'var(--color-fixed-dark)',
          boxShadow: '-8px 0 24px rgb(0 0 0 / 0.35)',
          outline: 'none',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 16,
            padding: '22px 24px 16px',
            borderBottom: '1px solid var(--color-border-subtle)',
          }}
        >
         <div style={{ minWidth: 0 }}>
          <p className="cre-design-panel__eyebrow">
            <span className="cre-design-panel__dot cre-flag-panel__dot" aria-hidden />
            Designer tools
          </p>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              minWidth: 0,
              marginTop: 6,
            }}
          >
            {selectedPage ? (
              // Step 2 header — back arrow + selected page label.
              // Clicking the arrow returns to the page selector.
              <button
                type="button"
                onClick={() => setSelectedPageId(null)}
                aria-label="Back to all pages"
                style={backArrowButtonStyle}
              >
                <ArrowLeft size={16} aria-hidden />
              </button>
            ) : (
              <span aria-hidden style={flagBadgeStyle}>
                <Flag size={14} aria-hidden />
              </span>
            )}
            <h2 id={titleId} style={headerTitleStyle}>
              {selectedPage ? selectedPage.label : 'Feature Flags'}
            </h2>
          </div>
         </div>
          <button
            type="button"
            aria-label="Close Feature Flag panel"
            onClick={closePanel}
            className="cre-design-panel__x"
          >
            <X size={18} aria-hidden />
          </button>
        </header>

        <div style={bodyStyle}>
          {/* ⚠ THE DESIGNER TAB STRIP WAS HERE FOR A DAY AND MOVED TO THE
              DASHBOARD VERSIONS SHEET — 2026-10-05, the direct ask ("the jill
              and eric tab should be in that Dashboard Versions and removed from
              the feature flag side of things").

              It is the better home: a VERSION is the thing a designer owns, and
              the flags are read INSIDE whichever version is rendering. Two tab
              strips asking the same question in two sheets was the duplication
              that made it obvious.

              ⚠ THE FILTER DID NOT GO WITH IT — see `owner` below. This panel
              still shows one designer's flags; it just no longer asks WHOSE.
              The answer comes from the version you are on. */}
          {/* ⚠ THE DEMO-VIEW NOTICE WAS HERE AND WAS REMOVED — 2026-10-05, the
              direct ask ("remove this"). It read "Demo view — changes preview
              here only and reset when you leave." and rendered under `demoMode`.

              WHAT IT WAS DOING, so the cost is on the record rather than
              rediscovered: demo mode suspends flag persistence BY DESIGN, and
              the footer's "Set as default" / "Restore original defaults" are
              dropped under `demoMode` too. This sentence explained both. Without
              it a reviewer flips a flag here, leaves, comes back and finds it
              reverted, with nothing on screen to say why — and the missing
              footer buttons have no explanation either.

              `AdminToolsMenu` still carries its own copy of the sentence for
              the non-rebrand dropdown, so the wording is not lost.

              ⚠ ITS TWO STYLE CONSTS WENT WITH IT, and had to —
              `noUnusedLocals` is on, so an unused `demoNoticeStyle` is a tsc
              error and therefore a FAILED DEPLOY, not a lint warning. The
              repo's usual "unwire but keep the file" shape does not survive
              that. Restoring is this block plus a flex row: 8px gap,
              `0 0 14px` margin, `8px 12px` padding, `--radius-md`,
              `--color-neutral-100` on a `--color-border-subtle` hairline,
              `--font-body` 12/17 in `--color-text-secondary`, led by a 6px
              `--color-text-tertiary` dot with `aria-hidden`. */}
          {/* ⚠ THE DASHBOARD VERSION ROW WAS HERE AND WENT ON 2026-10-05, the
              direct choice that the version gets ONE route rather than two.

              It now has its own control on the DEMO CONTROLS BAR — an icon plus
              the version you are on, opening the same `DashboardVersionsPanel`
              this row opened. That move was about REACH: `PrototypeChrome` does
              not render the robot on the public site, so a stakeholder had no
              way to reach the picker at all, and adding the bar control while
              keeping this row would have put the same destination in two places
              — the duplication just removed from the bar, in the other
              direction.

              ⚠ WHAT IT COSTS, stated rather than discovered: this panel is
              where a designer configures a version's FLAGS, and the version
              switch is no longer on that screen. Changing which dashboard those
              flags apply to now means leaving the sheet. If that turns out to
              be the wrong trade, restoring is this block, the `Sliders` icon,
              `useDashboardVersionsPanel`'s `openPanel`, the `onRebrand` check
              and five style consts — all of which had to go with it, because
              `noUnusedLocals` turns an unused import into a tsc error and
              therefore a failed deploy. Git has them; this note is the pointer. */}
          {/* The "Membership Version" drill-in row was removed 2026-09-16 with the
              `membership-page-version` flag it wrote — see the note in `Header`.
              XCEL cannot reach the standalone Membership page it configured. */}
          {scopedEmpty ? (
            <ScopedEmptyState />
          ) : ownerEmpty ? (
            <OwnerEmptyState owner={owner} />
          ) : selectedPage ? (
            <FlagListView
              page={selectedPage}
              definitions={flagsForPage}
              flags={flags}
              onToggle={setEnabled}
              onVariantChange={setVariant}
              onSecondaryVariantChange={setSecondaryVariant}
            />
          ) : (
            <PageSelectorView
              definitions={scopedDefinitions}
              onSelect={setSelectedPageId}
              hideEmptyPages={scope != null}
            />
          )}
        </div>

        <footer style={footerStyle}>
          <div style={footerRowStyle}>
            {/* "Set as default" persists the baseline (cgp.featureFlags.customDefaults).
                Hidden in the Demo view so a demoer can't redefine what "pure"
                means — the Demo baseline is only ever changed from the sandbox. */}
            {selectedPageId && !demoMode && (
              <button
                type="button"
                onClick={() => {
                  saveAsDefault(flagsForPage.map((d) => d.key))
                  setJustSavedDefault(true)
                }}
                style={setDefaultButtonStyle}
              >
                {justSavedDefault ? 'Default saved ✓' : 'Set as default'}
              </button>
            )}
            <button type="button" onClick={reset} style={resetButtonStyle}>
              Reset to defaults
            </button>
          </div>
          {/* Restore-originals clears the persisted custom defaults — also a
              sandbox-only action, hidden in the Demo view. */}
          {hasCustomDefaults && !demoMode && (
            <button
              type="button"
              onClick={restoreOriginals}
              style={restoreOriginalsStyle}
            >
              Restore original defaults
            </button>
          )}
        </footer>
      </div>
    </div>,
    document.body,
  )
}

/* ─── Scoped empty state ───────────────────────────────────────────── */

/** Shown when the current feature scopes the panel to zero flags (e.g. the
 *  Dashboard Rebrand). */
function ScopedEmptyState() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        textAlign: 'center',
        padding: '48px 24px',
        color: 'var(--color-text-secondary)',
      }}
    >
      <span
        aria-hidden
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 44,
          height: 44,
          borderRadius: 'var(--radius-pill)',
          background: 'var(--color-neutral-100)',
          color: 'var(--color-text-tertiary)',
        }}
      >
        <Flag size={18} aria-hidden />
      </span>
      <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: 15, fontWeight: 600, color: 'var(--color-text-primary)' }}>
        No flags apply to this feature
      </p>
      <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: 13, maxWidth: 280 }}>
        This view doesn’t expose any toggles. Open the Feature Flag panel from
        Explore Dashboard to see the full set.
      </p>
    </div>
  )
}

/**
 * A DESIGNER WITH NOTHING YET — 2026-10-05, the direct ask ("Erics will be
 * empty for now until I promote things into it").
 *
 * ⚠ IT IS NOT `ScopedEmptyState`, and that is the whole reason it is a second
 * component rather than a prop. That one means "this FEATURE exposes no
 * toggles" and tells the reader to open the panel from somewhere else. Here
 * nothing is wrong and there is nowhere else to go: the tab is empty because
 * nothing has been put in it, and the words have to say so or Eric reads a
 * working panel as broken.
 *
 * ⚠ IT SAYS HOW THINGS GET HERE. An empty state that only reports emptiness
 * makes the reader go and ask someone; naming `owner` means the next person to
 * add a flag can act on it without this conversation.
 */
function OwnerEmptyState({ owner }: { owner: DesignerId }) {
  const label = FLAG_DESIGNERS.find((d) => d.id === owner)?.label ?? owner
  return (
    <div style={ownerEmptyWrapStyle}>
      <span aria-hidden style={ownerEmptyIconStyle}>
        <Flag size={18} aria-hidden />
      </span>
      <p style={ownerEmptyTitleStyle}>Nothing in {label}’s tab yet</p>
      <p style={ownerEmptyBodyStyle}>
        Flags and dashboard versions appear here once they carry{' '}
        <code style={ownerEmptyCodeStyle}>owner: &apos;{owner}&apos;</code>.
        Everything else is under {FLAG_DESIGNERS.find((d) => d.id !== owner)?.label ?? 'the other tab'}.
      </p>
    </div>
  )
}

const ownerEmptyWrapStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 10,
  textAlign: 'center',
  padding: '48px 24px',
  color: 'var(--color-text-secondary)',
}

const ownerEmptyIconStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 44,
  height: 44,
  borderRadius: 'var(--radius-pill)',
  background: 'var(--color-neutral-100)',
  color: 'var(--color-text-tertiary)',
}

const ownerEmptyTitleStyle: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 15,
  fontWeight: 600,
  color: 'var(--color-text-primary)',
}

const ownerEmptyBodyStyle: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  lineHeight: '19px',
  maxWidth: 300,
}

/* A code span rather than a token: this is a literal someone types into
   `FEATURE_FLAGS`, and prose styling would hide that it is one. */
const ownerEmptyCodeStyle: CSSProperties = {
  fontFamily: 'var(--font-mono, ui-monospace, monospace)',
  fontSize: 12,
  padding: '1px 5px',
  borderRadius: 'var(--radius-sm)',
  background: 'var(--color-neutral-100)',
  color: 'var(--color-text-primary)',
}

/* ─── Step 1: Page selector ────────────────────────────────────────── */

function PageSelectorView({
  definitions,
  onSelect,
  hideEmptyPages = false,
}: {
  definitions: FeatureFlagDefinition[]
  onSelect: (id: FeatureFlagPageId) => void
  /** When scoped to a feature, drop pages that have no in-scope flags so the
   *  selector only lists pages relevant to the feature. */
  hideEmptyPages?: boolean
}) {
  // Count flags per page so each row can show "9 flags" / "No flags
  // yet". Recomputing here keeps the page catalog the single source
  // of truth — page rows render regardless of whether they have any
  // flags today.
  const flagCounts: Record<FeatureFlagPageId, number> = {} as Record<
    FeatureFlagPageId,
    number
  >
  for (const def of definitions) {
    flagCounts[def.page] = (flagCounts[def.page] ?? 0) + 1
    // A flag can also surface under additional page cards (e.g. the
    // profession/state filters drive both Learning Paths + Recommended for You).
    for (const extra of def.extraPages ?? []) {
      flagCounts[extra] = (flagCounts[extra] ?? 0) + 1
    }
  }

  return (
    <>
      <p style={introCopyStyle}>
        Select a page to view its feature flags. Selections persist
        across reloads and only affect this browser.
      </p>
      <ul style={pageListStyle}>
        {FEATURE_FLAG_PAGES.filter(
          (page) => !hideEmptyPages || (flagCounts[page.id] ?? 0) > 0,
        ).map((page) => {
          const count = flagCounts[page.id] ?? 0
          return (
            <li key={page.id}>
              <button
                type="button"
                onClick={() => onSelect(page.id)}
                style={pageRowStyle(count > 0)}
              >
                <div style={pageRowTextStyle}>
                  <span style={pageRowLabelStyle}>{page.label}</span>
                  <span style={pageRowDescriptionStyle}>
                    {page.description}
                  </span>
                </div>
                <div style={pageRowMetaStyle}>
                  <span style={flagCountStyle(count > 0)}>
                    {count > 0
                      ? `${count} flag${count === 1 ? '' : 's'}`
                      : 'No flags yet'}
                  </span>
                  <ChevronRight
                    size={16}
                    aria-hidden
                    style={{ color: 'var(--color-text-tertiary)' }}
                  />
                </div>
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}

/* ─── Step 2: Flag list for the selected page ──────────────────────── */

// Section order for grouped flags in the panel — mirrors the dashboard's
// top-to-bottom layout. Groups not listed here render after these, in
// the order they first appear in the catalog.
const FLAG_GROUP_ORDER = [
  // Navigation leads: it controls what the rail shows, so it frames every
  // other group below it — a reviewer hiding a page here changes which of
  // those pages is even reachable.
  'Navigation',
  'KPI Card',
  'Jump Back In Card',
  'Learning Path Card',
  'Courses Card',
  'Membership Card',
  'Right Rail',
  'Home Page',
  'Right Rail Layout',
  'Not MVP',
]

function FlagListView({
  page,
  definitions,
  flags,
  onToggle,
  onVariantChange,
  onSecondaryVariantChange,
}: {
  page: FeatureFlagPage
  definitions: FeatureFlagDefinition[]
  flags: Record<string, FeatureFlagState>
  onToggle: (key: string, enabled: boolean) => void
  onVariantChange: (key: string, value: string) => void
  onSecondaryVariantChange: (key: string, value: string) => void
}) {
  // Collapsed groups, remembered per viewer. The panel is long — Navigation
  // alone is ten rows — and a reviewer usually works inside one group at a
  // time. Default is EXPANDED for every group, so someone who has never
  // collapsed anything sees exactly what they saw before.
  //
  // localStorage rather than component state alone: the panel unmounts on
  // close, and re-opening it to find every group expanded again is the thing
  // that makes collapsing not worth doing. Reads and writes are wrapped —
  // private mode and blocked site-data both throw on access, and a flag panel
  // that cannot open is a worse failure than one that forgets.
  const listId = useId()
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(() => {
    try {
      const raw = window.localStorage.getItem(COLLAPSED_GROUPS_KEY)
      const parsed = raw ? JSON.parse(raw) : null
      return parsed && typeof parsed === 'object' ? parsed : {}
    } catch {
      return {}
    }
  })
  const toggleGroup = (group: string) => {
    setCollapsed((prev) => {
      const next = { ...prev, [group]: !prev[group] }
      try {
        window.localStorage.setItem(COLLAPSED_GROUPS_KEY, JSON.stringify(next))
      } catch {
        // ignore — the session keeps the state in memory either way
      }
      return next
    })
  }

  // Group flags by their `group` so the panel mirrors the dashboard's
  // on-page sections. Ungrouped flags render first as a flat list; then
  // each group renders under a subhead, ordered by FLAG_GROUP_ORDER
  // (groups not listed there fall back to first-appearance order). A
  // flag's catalog order is preserved within its group, so the catalog
  // stays the source of truth for intra-group ordering.
  const ungrouped: FeatureFlagDefinition[] = []
  const byGroup = new Map<string, FeatureFlagDefinition[]>()
  const firstSeen: string[] = []
  for (const def of definitions) {
    if (!def.group) {
      ungrouped.push(def)
      continue
    }
    if (!byGroup.has(def.group)) {
      byGroup.set(def.group, [])
      firstSeen.push(def.group)
    }
    byGroup.get(def.group)!.push(def)
  }
  const orderedGroups = [
    ...FLAG_GROUP_ORDER.filter((g) => byGroup.has(g)),
    ...firstSeen.filter((g) => !FLAG_GROUP_ORDER.includes(g)),
  ]

  return (
    <>
      <p style={introCopyStyle}>{page.description}</p>
      {definitions.length === 0 ? (
        <p style={emptyStateStyle}>
          No flags registered for {page.label} yet. New flags for this
          page will appear here automatically once they land in the
          catalog.
        </p>
      ) : (
        <ul style={flagListStyle}>
          {ungrouped.map((def) => (
            <li key={def.key}>
              <FlagRow
                def={def}
                state={flags[def.key]}
                onToggle={(enabled) => onToggle(def.key, enabled)}
                onVariantChange={(value) => onVariantChange(def.key, value)}
                onSecondaryVariantChange={(value) =>
                  onSecondaryVariantChange(def.key, value)
                }
              />
            </li>
          ))}
          {orderedGroups.map((group) => {
            const defs = byGroup.get(group)!
            const open = !collapsed[group]
            const bodyId = `${listId}-group-${slugifyGroup(group)}`
            return (
              <li key={`group:${group}`}>
                <button
                  type="button"
                  onClick={() => toggleGroup(group)}
                  aria-expanded={open}
                  aria-controls={bodyId}
                  style={groupHeaderButtonStyle}
                >
                  <ChevronDown
                    size={12}
                    aria-hidden
                    style={{
                      flexShrink: 0,
                      transition: 'transform 120ms ease',
                      transform: open ? 'rotate(0deg)' : 'rotate(-90deg)',
                    }}
                  />
                  <span style={groupHeaderLabelStyle}>{group}</span>
                  <span aria-hidden style={groupHeaderRuleStyle} />
                  <span style={groupHeaderCountStyle}>{defs.length}</span>
                </button>
                <ul id={bodyId} hidden={!open} style={groupBodyStyle}>
                  {defs.map((def) => (
                    <li key={def.key}>
                      <FlagRow
                        def={def}
                        state={flags[def.key]}
                        onToggle={(enabled) => onToggle(def.key, enabled)}
                        onVariantChange={(value) =>
                          onVariantChange(def.key, value)
                        }
                        onSecondaryVariantChange={(value) =>
                          onSecondaryVariantChange(def.key, value)
                        }
                      />
                    </li>
                  ))}
                </ul>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}

/* ─── FlagRow ──────────────────────────────────────────────────────── */

function FlagRow({
  def,
  state,
  onToggle,
  onVariantChange,
  onSecondaryVariantChange,
}: {
  def: FeatureFlagDefinition
  state: FeatureFlagState | undefined
  onToggle: (enabled: boolean) => void
  onVariantChange: (value: string) => void
  onSecondaryVariantChange: (value: string) => void
}) {
  // `state` should always be present (loadInitial seeds the entire
  // catalog) but fall back to definition defaults if a freshly-added
  // flag races provider hydration.
  const enabled = state?.enabled ?? def.defaultEnabled
  const variant = state?.variant ?? def.defaultVariant
  const hasVariants = !!def.variants && def.variants.length > 0
  const activeVariant = def.variants?.find((v) => v.value === variant)
  const hasSecondaryVariants =
    !!def.secondaryVariants && def.secondaryVariants.length > 0
  const secondaryVariant = state?.secondaryVariant ?? def.defaultSecondaryVariant
  const activeSecondaryVariant = def.secondaryVariants?.find(
    (v) => v.value === secondaryVariant,
  )
  // Per-flag opt-in: surfaces an "Apply and Refresh" button under the
  // variant chips. Used by `study-calendar-status` so reviewers can
  // hard-reload the page after switching pacing override — keeps the
  // banner / stat band / calendar grid in lockstep with the new
  // status across the entire route (any consumer that read the flag
  // value at mount-time refreshes too).
  const showApplyAndRefresh = def.key === 'study-calendar-status'
  const { closePanel } = useFeatureFlagPanel()
  const handleApplyAndRefresh = () => {
    closePanel()
    // Defer a tick so the panel close animation can settle before the
    // hard reload yanks the page out from under it.
    window.setTimeout(() => window.location.reload(), 0)
  }

  return (
    <article
      style={{
        border: '1px solid var(--color-border-subtle)',
        borderRadius: 'var(--radius-md)',
        padding: '14px 16px',
        background: 'var(--color-surface-card)',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 12,
        }}
      >
        <div
          style={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <h3
            style={{
              margin: 0,
              fontFamily: 'var(--font-heading)',
              fontSize: 15,
              fontWeight: 600,
              lineHeight: '20px',
              color: 'var(--color-text-primary)',
            }}
          >
            {def.label}
          </h3>
          {def.description && (
            <Tooltip content={def.description}>
              <button
                type="button"
                aria-label={`About ${def.label}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 0,
                  border: 'none',
                  background: 'none',
                  color: 'var(--color-text-tertiary)',
                  cursor: 'help',
                  lineHeight: 0,
                  flexShrink: 0,
                }}
              >
                <HelpCircle size={14} aria-hidden />
              </button>
            </Tooltip>
          )}
        </div>
        <ToggleSwitch
          ariaLabel={`Toggle ${def.label}`}
          checked={enabled}
          onChange={onToggle}
        />
      </div>

      {hasVariants && enabled && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: 'var(--color-text-tertiary)',
            }}
          >
            Variant
          </span>
          <VariantControl
            ariaLabel={`${def.label} variant`}
            options={def.variants!}
            value={variant}
            onChange={onVariantChange}
          />
          {activeVariant?.description && (
            <p
              style={{
                margin: '4px 0 0',
                fontFamily: 'var(--font-body)',
                fontStyle: 'italic',
                fontSize: 11,
                lineHeight: '14px',
                color: 'var(--color-text-tertiary)',
              }}
            >
              {activeVariant.description}
            </p>
          )}
          {showApplyAndRefresh && (
            <button
              type="button"
              onClick={handleApplyAndRefresh}
              style={applyAndRefreshBtnStyle}
            >
              Apply and Refresh
            </button>
          )}
        </div>
      )}

      {hasSecondaryVariants &&
        (def.secondaryVariantWhenDisabled ? !enabled : enabled) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: 'var(--color-text-tertiary)',
            }}
          >
            {def.secondaryVariantLabel ?? 'Variant'}
          </span>
          <VariantControl
            ariaLabel={`${def.label} ${def.secondaryVariantLabel ?? 'variant'}`}
            options={def.secondaryVariants!}
            value={secondaryVariant}
            onChange={onSecondaryVariantChange}
          />
          {activeSecondaryVariant?.description && (
            <p
              style={{
                margin: '4px 0 0',
                fontFamily: 'var(--font-body)',
                fontStyle: 'italic',
                fontSize: 11,
                lineHeight: '14px',
                color: 'var(--color-text-tertiary)',
              }}
            >
              {activeSecondaryVariant.description}
            </p>
          )}
        </div>
      )}
    </article>
  )
}

// A segmented control works up to ~6 short options; beyond that it wraps /
// crowds, so the variant picker falls back to a dropdown. Currently only the
// 9-option What's New layout flag crosses it; the 6-option daily-tasks flag and
// every smaller flag keep the pills.
const VARIANT_DROPDOWN_THRESHOLD = 6

/** Variant picker — a segmented radiogroup for a few options, or a `Select`
 *  dropdown once the list grows past `VARIANT_DROPDOWN_THRESHOLD`. Shared by the
 *  primary + secondary variant axes. The active variant's description still
 *  renders below it (owned by the caller), so it shows for either control. */
function VariantControl({
  ariaLabel,
  options,
  value,
  onChange,
}: {
  ariaLabel: string
  options: FeatureFlagVariant[]
  value: string | undefined
  onChange: (value: string) => void
}) {
  if (options.length > VARIANT_DROPDOWN_THRESHOLD) {
    return (
      <Select
        label={ariaLabel}
        value={value ?? options[0]?.value}
        onChange={(e) => onChange(e.currentTarget.value)}
        options={options.map((o) => ({ value: o.value, label: o.label }))}
        style={{ alignSelf: 'flex-start', minWidth: 240, maxWidth: '100%' }}
      />
    )
  }
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      style={{
        display: 'inline-flex',
        padding: 3,
        gap: 2,
        background: 'var(--color-neutral-100)',
        borderRadius: 'var(--radius-pill)',
        alignSelf: 'flex-start',
      }}
    >
      {options.map((v) => (
        <button
          key={v.value}
          type="button"
          role="radio"
          aria-checked={value === v.value}
          onClick={() => onChange(v.value)}
          style={variantPillStyle(value === v.value)}
        >
          {v.label}
        </button>
      ))}
    </div>
  )
}

function variantPillStyle(active: boolean): CSSProperties {
  return {
    padding: '6px 14px',
    minHeight: 28,
    borderRadius: 'var(--radius-pill)',
    border: 'none',
    background: active ? 'var(--flag-pill-on, var(--color-surface-card))' : 'transparent',
    boxShadow: active ? 'var(--shadow-sm)' : 'none',
    color: active
      ? 'var(--flag-pill-on-ink, var(--color-text-primary))'
      : 'var(--color-text-secondary)',
    fontFamily: 'var(--font-body)',
    fontSize: 12,
    fontWeight: active ? 600 : 500,
    cursor: 'pointer',
    transition: 'background 120ms ease, color 120ms ease',
  }
}

/* ─── ToggleSwitch — minimal inline switch primitive ──────────────── */

function ToggleSwitch({
  checked,
  onChange,
  ariaLabel,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  ariaLabel: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      style={{
        position: 'relative',
        width: 40,
        height: 22,
        borderRadius: 999,
        border: 'none',
        cursor: 'pointer',
        padding: 0,
        flexShrink: 0,
        background: checked
          ? 'var(--color-primary-600)'
          : 'var(--color-neutral-300)',
        transition: 'background 160ms ease',
      }}
    >
      <span
        aria-hidden
        style={{
          position: 'absolute',
          top: 2,
          left: checked ? 20 : 2,
          width: 18,
          height: 18,
          borderRadius: '50%',
          background: 'var(--color-fixed-light)',
          boxShadow: '0 1px 2px rgb(0 0 0 / 0.25)',
          transition: 'left 160ms ease',
        }}
      />
    </button>
  )
}

/* ─── shared styles ────────────────────────────────────────────────── */

const flagBadgeStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 28,
  height: 28,
  borderRadius: 'var(--radius-pill)',
  background: 'var(--color-primary-100)',
  color: 'var(--color-primary-700)',
}

const backArrowButtonStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 28,
  height: 28,
  borderRadius: 'var(--radius-pill)',
  background: 'var(--color-neutral-100)',
  color: 'var(--color-text-primary)',
  border: 'none',
  cursor: 'pointer',
  padding: 0,
}

const headerTitleStyle: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-heading)',
  fontSize: 24,
  lineHeight: 1.2,
  fontWeight: 500,
  color: 'var(--color-text-primary)',
}

const bodyStyle: CSSProperties = {
  padding: '16px 24px 24px',
  overflowY: 'auto',
  /* The five-pill version row is a few pixels wider than the body; without
     this the whole sheet grew a sideways scrollbar. */
  overflowX: 'hidden',
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
  flex: 1,
}

const introCopyStyle: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  lineHeight: '18px',
  color: 'var(--color-text-secondary)',
}

const emptyStateStyle: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  lineHeight: '18px',
  color: 'var(--color-text-tertiary)',
  fontStyle: 'italic',
}

const pageListStyle: CSSProperties = {
  listStyle: 'none',
  margin: 0,
  padding: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
}

function pageRowStyle(hasFlags: boolean): CSSProperties {
  return {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    width: '100%',
    padding: '14px 16px',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--color-border-subtle)',
    background: 'var(--color-surface-card)',
    cursor: 'pointer',
    textAlign: 'left',
    // Subtle visual hierarchy — pages with flags get the standard
    // surface; empty pages stay a touch muted so the active set
    // reads first.
    opacity: hasFlags ? 1 : 0.85,
    transition: 'border-color 120ms ease, background 120ms ease',
  }
}

const pageRowTextStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 2,
  minWidth: 0,
}

const pageRowLabelStyle: CSSProperties = {
  fontFamily: 'var(--font-heading)',
  fontSize: 15,
  fontWeight: 600,
  color: 'var(--color-text-primary)',
}

const pageRowDescriptionStyle: CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontSize: 12,
  lineHeight: '17px',
  color: 'var(--color-text-secondary)',
}

const pageRowMetaStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  flexShrink: 0,
}

function flagCountStyle(hasFlags: boolean): CSSProperties {
  return {
    fontFamily: 'var(--font-body)',
    fontSize: 12,
    fontWeight: 600,
    color: hasFlags
      ? 'var(--color-primary-700)'
      : 'var(--color-text-tertiary)',
    whiteSpace: 'nowrap',
  }
}

const flagListStyle: CSSProperties = {
  listStyle: 'none',
  margin: 0,
  padding: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
}

/** Where a viewer's collapsed groups live. Group NAMES are the keys, so the
 *  set is shared across flag pages — "Navigation" collapsed on one page is
 *  collapsed on the next, which is what a reviewer scanning several pages
 *  for one group actually wants. */
const COLLAPSED_GROUPS_KEY = 'cgp.featureFlagPanel.collapsedGroups'

/** Group name → a DOM-id-safe fragment for `aria-controls`. Group names carry
 *  spaces ("Jump Back In Card") and the id has to be stable across renders. */
function slugifyGroup(group: string): string {
  return group.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

const groupHeaderButtonStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  marginTop: 8,
  width: '100%',
  padding: '4px 0',
  border: 'none',
  background: 'none',
  color: 'var(--color-primary-700)',
  cursor: 'pointer',
  textAlign: 'left',
}

const groupHeaderCountStyle: CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontSize: 11,
  fontWeight: 600,
  color: 'var(--color-text-tertiary)',
  flexShrink: 0,
}

const groupBodyStyle: CSSProperties = {
  listStyle: 'none',
  margin: 0,
  padding: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
}

const groupHeaderLabelStyle: CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: 'var(--color-primary-700)',
  whiteSpace: 'nowrap',
}

const groupHeaderRuleStyle: CSSProperties = {
  flex: 1,
  height: 1,
  background: 'var(--color-border-subtle)',
}

const footerStyle: CSSProperties = {
  padding: '12px 20px',
  borderTop: '1px solid var(--color-border-subtle)',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-end',
  gap: 6,
}

const footerRowStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 8,
  width: '100%',
}

const resetButtonStyle: CSSProperties = {
  background: 'transparent',
  border: 'none',
  padding: '6px 8px',
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  fontWeight: 600,
  color: 'var(--color-text-secondary)',
  cursor: 'pointer',
  textDecoration: 'underline',
  textUnderlineOffset: 3,
}

// "Set as default" — a filled CTA so it reads as the committed action
// in the footer, distinct from the underlined text reset/restore links.
const setDefaultButtonStyle: CSSProperties = {
  background: 'var(--color-cta-500)',
  color: '#ffffff',
  border: 'none',
  borderRadius: 'var(--radius-md)',
  padding: '7px 14px',
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  fontWeight: 600,
  cursor: 'pointer',
}

// Escape hatch — clears the saved custom default back to catalog
// originals. Quiet text link so it doesn't compete with the row above.
const restoreOriginalsStyle: CSSProperties = {
  background: 'transparent',
  border: 'none',
  padding: '2px 8px',
  fontFamily: 'var(--font-body)',
  fontSize: 12,
  fontWeight: 600,
  color: 'var(--color-text-tertiary)',
  cursor: 'pointer',
  textDecoration: 'underline',
  textUnderlineOffset: 3,
}

// Filled CTA used by per-flag "Apply and Refresh" affordances. CTA
// blue background so the action reads as the row's committed
// follow-up rather than an extra option in the variant picker.
const applyAndRefreshBtnStyle: CSSProperties = {
  alignSelf: 'flex-start',
  marginTop: 4,
  background: 'var(--color-cta-500)',
  color: '#ffffff',
  border: 'none',
  borderRadius: 'var(--radius-md)',
  padding: '6px 12px',
  fontFamily: 'var(--font-body)',
  fontSize: 12,
  fontWeight: 600,
  cursor: 'pointer',
}
