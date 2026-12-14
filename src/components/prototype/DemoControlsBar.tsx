import { PACE_SCENARIOS, PACE_SCENARIO_FLAG_KEY, resolvePaceScenario } from '@/components/compass/paceDateStatus'
import { BranchNotesButton } from './BranchNotesSheet'
import { createPortal } from 'react-dom'
import { X } from '@/icons'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  defaultDiscoverabilityVersionFor,
  isQualifyingEducationVersion,
  isAtlasCompassNavVersion,
  dashboardVersionLabel,
} from '@/data/dashboardVersions'
import { useDashboardVersionsPanel } from '@/components/dashboard/DashboardVersionsPanelContext'
import { useInviteFlowVersionsPanel } from '@/components/e2e/InviteFlowVersionsPanelContext'
import {
  INVITE_FLOW_VERSION_FLAG,
  inviteFlowVersionLabel,
  isInviteFlowPath,
  resolveInviteFlowVersion,
} from '@/data/inviteFlowVersions'
import { INVITE_FLOW_FLAG, resolveInviteFlow } from '@/data/inviteFlows'
import { clearInviteWalk, inviteWalkStart } from '@/data/inviteWalk'
/* ⚠ THE THREE PARAM CONSTANTS ONLY — not the pickers. Reset still clears the
   Atlas axes, and they are still URL params until the conversion to
   `surface: 'design'` flags lands. The dropdowns that used to set them are
   gone from this bar; these three keep Reset honest in the meantime. */
import { ATLAS_SKIN_PARAM } from '@/components/layout/atlasBrandSkin'
import { ATLAS_FONT_PARAM } from '@/components/layout/atlasFontSets'
import { ATLAS_NAV_PARAM } from '@/components/layout/atlasNavVersion'
import {
  UserSlash,
  Check,
  ChevronDown,
  Grid,
  ArrowsRotate,
} from '@/icons'
import { useDemoShareRegistry } from './demoShareActionsUtil'
import { DemoBar, DemoDropdown } from './DemoBar'
import { licensedProfessionsFor } from '@/data/licensedStatesFixtures'
import { readDemoDayOffset, setDemoDayOffset } from '@/data/demoDay'
import { resolveStartPoint } from '@/pages/endToEndDemo'
import { versionInScope } from '@/data/dashboardVersions'
import {
  PACE_STYLE_FLAG_KEY,
  PACE_STYLE_LABELS,
  PACE_STYLE_ORDER,
  resolvePaceStyle,
} from '@/lib/studyPace'
import {
  useDemoMenus,
  DEMO_HOVER_FILL,
} from './demoBarUtil'
import {
  defaultMemberTier,
  membershipTierOptionsFor,
  supportsMembership,
  multiMembershipsFor,
  tierToneFor,
  useAccount,
  type Brand,
  type MembershipTier,
  type MembershipTierTone,
} from '@/context/AccountContext'
import { tierBadgeIcon } from '@/components/ui/membershipTierBadge'
import {
  useFeatureFlag,
  useFeatureFlags,
  FEATURE_FLAGS,
  narrowVariants,
  type FeatureFlagDefinition,
  type FeatureFlagState,
} from '@/context/FeatureFlagContext'
import {
  DASHBOARD_PROGRESS_PICKER,
  dashboardEducationSupported,
} from '@/data/dashboardProgressFixtures'
import { READINESS_PICKER } from '@/data/readinessFixtures'
import {
  COURSE_FLAG_KEY,
  COURSE_PICKER,
  DEFAULT_EXPIRY,
  DEFAULT_SELECTION,
  DEFAULT_SEQUENCING,
  EXPIRY_FLAG_KEY,
  EXPIRY_PICKER,
  SEQUENCING_PICKER,
  expiryLabelFor,
  resolveExpiry,
  resolveSelection,
  resolveSequencing,
} from '@/data/courseFixtures'
import { railHidesSection } from '@/components/layout/dashboardRail'
import { educationTypesFor } from '@/data/onboarding/onboardingContent'
import { PROTOTYPE_SHARE_ORIGIN, copyToClipboard } from './shareLink'
import {
  DEFAULT_EDUCATION,
  DEFAULT_PROGRESS,
  personasForBrand,
  isDemoControlsEnabled,
  mergeDemoSearch,
  professionSlug,
  readDemoParams,
  resolvePersonaFlags,
  type DemoPersona,
} from './demoControlsUtil'

/**
 * Stakeholder Demo Controls bar — a friendly, always-visible front-end to the
 * SAME account/flag state the hidden UI/UX (robot) menu drives, so non-technical
 * reviewers can switch tier / professions / memberships and copy a shareable
 * deep-link without opening the robot menu.
 *
 * Laid out as a SINGLE banner row: a "Demo Controls" label + quick dropdowns
 * (Quick views · Membership · Professions · Memberships) + Reset / Copy — the
 * same click-to-open dropdown pattern the robot menu uses (white `surface-card`
 * panels of `.cre-menu-item` rows, outside-click / Escape to close).
 *
 * SCOPE GUARDRAIL — demo page only. Renders ONLY on `/dashboard-rebrand` (via
 * `isDemoControlsEnabled`) and is mounted in `AppLayout` above the shell — never
 * inside `PlatformShell` / `Header` / any production component. The hidden robot
 * menu is untouched; both coexist.
 *
 * Off (any non-`/dashboard-rebrand` route, or a locked-down production build):
 * the component returns null; no demo controls are rendered.
 *
 * State reuse (never a second source of truth):
 *   • Tier        → useAccount().tier + setTier (Elite: non-member / low = Passport
 *                   Lite / high = Passport), labels/tones from the brand tier table.
 *   • Professions → the `profession-count` flag (2+ selected ⇒ multiple, else single).
 *   • Memberships → the on/off `membership-count` flag (2+ selected ⇒ on, else off).
 *     The app has no per-membership subset selector, so the chips drive the
 *     single⇄multiple flag the rail already reads; the exact selection is the
 *     bar's own UI. TODO(demo): wire a subset override if the rail ever filters.
 */
/**
 * The Pacing control's rows.
 *
 * LABELS ARE THE CARD'S OWN, not the flag's variant values — a reviewer picks
 * "Focused & Quick" here and reads "Focused & Quick Study Pace" on the card.
 * They come from `paceBadgeLabel`'s vocabulary; if that renames again, this
 * renames with it or the bar starts describing a heading nobody sees.
 */
/** The Navigation A/B — which course-content body Resume opens. Labels are
 *  deliberately bare: a moderator reads them out and a participant must not be
 *  told which one is "the new one". */
/**
 * WHICH CONTROLS THE BAR DRAWS — trimmed on `jill/navigation-exploration`,
 * 2026-09-29, the direct ask: "clean up the demo controls for this branch
 * specifically. Remove the persona, readiness, pacing, and education."
 *
 * ⚠ A SWITCH, NOT A DELETION, and that is the whole point of doing it this
 * way. This branch is a NAVIGATION exploration: Persona, Readiness, Pacing and
 * Education drive the dashboard's CONTENT, and a reviewer asked to judge where
 * the nav should live does not need four ways to change what is underneath it.
 * None of them is retired — they are all still in the flag catalog, still
 * reachable from the Feature Flag panel and still settable with `?ff=`, so
 * nothing about the demo site or `main` changes. Flip a line here to get one
 * back.
 *
 * ⚠ IT IS BRANCH-LOCAL BY INTENT. If this branch is ever promoted, this is a
 * file to look at — shipping the trim would take four controls off the demo
 * site for everyone, which is not what was asked for.
 */
/* ⚠ FIVE KEYS WENT ON 2026-10-05 — `pacing`, `navLayout`, `navHelp`,
   `journeyScale` and `stopMark` — with the dropdowns they gated. The note at
   their render site carries the reasoning; the short version is that all five
   were flag-backed design variants the Feature Flag panel already offered, and
   all five were `wip`, so the bar was showing them to designers only while
   being the stakeholders' bar.

   ⚠ ONE OF THOSE KEYS CARRIED AN ARGUMENT AGAINST THIS, and it is kept rather
   than deleted because it may still be right: `journeyScale` / `stopMark` were
   put here on 2026-10-02 precisely because "a sheet two menus deep is where a
   comparison stops being made". The ask overrides it, and if the Testing 3
   timeline comparison quietly stops happening, this is the change that did
   it. */
type ControlKey =
  /* START — 2026-10-16, Jillienne. Where the demo OPENS, and the first
     control on the bar because it is the first decision: the invite flow, its
     checkout, the password step, the Atlas dashboard or Compass. It replaces
     Eric's `Page` design control (`atlas-e2e-page`, archived) and is on this
     bar rather than that one because where a stakeholder enters the product
     is what the PRODUCT demos, not what one exploration explores. */
  | 'start'
  | 'persona'
  | 'progress'
  | 'readiness'
  /* PACING — 2026-10-20, Jillienne: "pacing can be Crammer, Average, or
     Thorough … we need to figure out how to show the different pacings within
     the Design Controls". It landed HERE rather than on the design bar, on
     her call, by this bar's own rule: how hard a learner studies is a property
     of the LEARNER, like progress and the access window, not a decision open
     inside one exploration. It also means a stakeholder meets all three
     pacings without being told the robot menu exists. */
  | 'pace'
  | 'education'
  | 'version'
  /* ⚠ `navLayout` WENT AGAIN ON 2026-10-20 — "Top nav has been decided." It
     had come BACK on 2026-10-05, hours after being trimmed, because the nav
     axis was open and the bar was the only place a stakeholder could see the
     treatments side by side. A decided axis needs no control. The key is
     removed rather than left `false`, because `SHOW_CONTROL` is the list of
     what the PRODUCT demos and a permanently-off entry is a question nobody
     is asking. See `demo-nav-layout-control` in archivedItems.ts. */
  /* COURSE — 2026-10-15, Jillienne's brief. It belongs on THIS bar rather
     than the design one by the two-bar table's own rule: which course a
     learner is taking is a fact about the PRODUCT a stakeholder is being
     shown — the same kind of thing as Progress and Education — not a decision
     still open inside one designer's exploration. */
  | 'course'
  /* EXPIRES — 2026-10-15, the direct ask. Same bar, same reasoning: how much
     access a learner has left is a fact about the PRODUCT a stakeholder is
     being shown, like Progress and Course beside it. */
  | 'expiry'

const SHOW_CONTROL: Record<ControlKey, boolean> = {
  /* ON. The control exists to be the way into the invite flow, which has no
     other door on the bar — off, there is no way to reach it from a dashboard
     except by typing the route. */
  start: true,
  persona: false,
  progress: true,
  readiness: false,
  /* ON. The axis is new and the whole point of it is that a stakeholder can
     see the dashboard re-resolve for a second course; a control they have to
     be told about is one nobody uses. */
  course: true,
  /* ON. It drives the one date three surfaces read, and two of its rows reach
     states the bar could not otherwise show — the expiring-soon badge, and the
     pace card's "no honest pace fits". */
  expiry: true,
  /* ON. It is the axis the Study pace card is ABOUT, and it moves four figures
     at once (the week goal, the hours a week, the completion date and the
     pace's own name) — the kind of change a stakeholder has to see move rather
     than be told about. */
  pace: true,
  /* DASHBOARD VERSION — 2026-10-05, the direct ask. It is the one control here
     that chooses WHICH DASHBOARD renders rather than who the learner is, and it
     is on the bar for a reason the rest of that line does not cover: the robot
     icon is the only other route to it and `PrototypeChrome` does not render
     the robot on the PUBLIC site at all, so stakeholders had no way to reach
     the picker. A control nobody in the audience can find is not a control. */
  version: true,
  education: false,
  /* ON — this bar's branch is the navigation exploration, and the axis is the
     thing being explored. */
}

/**
 * The navigation AXIS `jill/navigation-exploration` compares — two arms as of
 * 2026-10-01, the restructure ("Left Nav Options, or Top Nav Options").
 *
 * It was four numbered options. Two of them (`hybrid`, `hybrid-tabs`) drew the
 * header AND something else, and the numbering was carrying the argument that
 * these were four peers when they were really one axis with two answers and two
 * experiments bolted on. They are still RESOLVABLE by URL
 * (`?ff=nav-placement:hybrid`) while the decision is open; they are simply not
 * offered here, because this bar is the review control and offering a reviewer
 * a superseded option is how one gets chosen by accident.
 *
 * ⚠ NOT THE SAME AXIS AS `NAVIGATION_PICKER` BELOW, which is
 * `dashboard-navigation` — where the Compass experience sits. Two dropdowns
 * about navigation, two different questions; the labels are what keeps them
 * apart now that neither says "Option N".
 */

/* ⚠ FIVE PICKER CONSTANTS WERE HERE AND WENT WITH THEIR DROPDOWNS —
   2026-10-05. `NAV_LAYOUT_PICKER`, `NAV_HELP_PICKER`, `JOURNEY_SCALE_PICKER`,
   `STOP_MARK_PICKER` and `PACE_PRESET_PICKER`.

   ⚠ THEY ARE NOT LOST, and that is why nothing was archived: every one of them
   was a hand-written LABEL LIST for a flag whose own `variants` already carry
   labels, and the Feature Flag panel renders from those. The bar duplicated the
   catalog; deleting the duplicate leaves the original.

   ⚠ THEY HAD TO GO rather than being left unreferenced. `noUnusedLocals` is on,
   so an unused const is a tsc error and therefore a FAILED DEPLOY — the
   "unwire but keep it" shape this repo prefers does not survive that.

   `NAVIGATION_PICKER` went the same way on 2026-10-01, with a flag that WAS
   archived — see `archivedItems.ts`. The difference is the point: that one took
   a design out of the product, these five took a control out of one menu. */

export function DemoControlsBar({
  open = true,
  fullBleed = false,
  only,
  controls,
  resetInRail = false,
  panel,
}: {
  open?: boolean
  /**
   * THE SCENE PANEL — 2026-12-14, the Atlas demo link only (`?journey=full`,
   * see `PrototypeChrome`). Given, the bar draws its controls stacked in a
   * dark panel fixed to the right, under the rail, in place of the amber
   * strip, and `onClose` closes it. Same controls, same state, one mount:
   * the closed bar is still the thing that publishes the share links and
   * Reset to the rail. See `SceneControl.tsx`.
   */
  panel?: { onClose: () => void }
  /** Reset and Branch Notes are drawn in the review rail instead
   *  (`PrototypeChrome`, 2026-12-14, ported from Compass); the bar leaves
   *  them out. The user-test view has no rail and keeps both here. */
  resetInRail?: boolean
  /**
   * Override the branch trim above, per control.
   *
   * ⚠ IT EXISTS FOR THE SUITES, and that is a deliberate seam rather than a
   * hole: the four controls this branch hides are not retired, so the tests
   * that cover them must still be able to render them. A suite asserting
   * "Persona offers these rows" is testing the control, not the branch's
   * decision to draw it — the two questions are separated here so trimming the
   * bar never quietly deletes coverage of what was trimmed.
   */
  controls?: Partial<Record<ControlKey, boolean>>
  /** Full-bleed (Demo frame): span the whole screen width, skipping the 1440
   *  cap — used when the chrome sits outside the centered device window. */
  fullBleed?: boolean
  /**
   * SHOW ONLY THESE CONTROLS — 2026-09-23, for the moderated user-test link
   * (`?test=1`, see `PrototypeChrome`). Ids are the dropdowns' own
   * (`persona`, `progress`, `readiness`, `pacing`, `education`, `quick`,
   * `brand`) plus `actions` for the Reset + kebab block.
   *
   * ⚠ A WHITELIST, NOT A HIDE-LIST, deliberately. A participant must never see
   * a control the session did not intend, and a hide-list fails OPEN: the next
   * dropdown added to this bar would appear in every test link until someone
   * remembered to add it. This fails closed.
   *
   * Undefined ⇒ everything, which is every normal load.
   */
  only?: readonly string[]
  /* `lens` WAS HERE — the `?as=demo` INDICATOR, removed 2026-10-01 with the
     View as demo button that was its only reader.

     ⚠ THE LENS ITSELF IS UNAFFECTED. The filtering has always come from `only`,
     which `PrototypeChrome` still computes from `?as=demo`; this prop existed
     purely so the bar could SAY it was being looked through.

     ⚠ WHAT IS LOST, stated plainly: a bar in the lens now drops controls
     SILENTLY. That was the prop's whole argument ("would look like a bug to the
     person who put them there"), and it held while a button could toggle the
     lens by accident. It is weaker now that `?as=demo` has to be typed by hand
     — but it is not nothing, and it is the thing to put back first if the lens
     is ever given a control again. See `archivedItems.ts`. */
}) {
  /** Is this control in the session's whitelist? See `only`. */
  const show = (id: string) => only == null || only.includes(id)
  /* `markWip` stood here — the dot on the axes a stakeholder would not get.
     The demo site is retired (2026-10-15) and `maturity` with it; every
     control here is for everyone. */
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { brand, membership, tier, setTier, setBrand } = useAccount()
  const { openPanel: openVersionsPanel } = useDashboardVersionsPanel()
  /* THE VERSION CONTROL ANSWERS TO THE SURFACE YOU ARE ON — 2026-10-22, with
     the invite flow's own versions. On the four `/end-to-end-demo` routes this
     button opened DASHBOARD Versions, which is the wrong catalog twice over:
     the invite flow pins `version=eric-atlas-e2e` on mount regardless of what
     is picked, so every card in that sheet was inert there, and the control
     announced a dashboard the reviewer was not looking at.

     ⚠ IT REPLACES RATHER THAN JOINS the dashboard picker on those routes. A
     second button would be two grids side by side, one of which does nothing
     where it is shown — and the dashboard version becomes pickable again the
     moment the flow hands off to `/dashboard-rebrand`, which is where it
     starts mattering.

     Null when no provider is mounted (test harnesses) — the bar then keeps its
     dashboard behaviour everywhere, exactly as before. */
  const inviteVersionsPanel = useInviteFlowVersionsPanel()
  /* The version the picker would open on — the URL's if it has one, else the
     brand's committed default. The SAME resolution `PlatformShell` uses, so the
     pill cannot name a different version from the one on screen. */
  const activeVersionId =
    searchParams.get('version') ?? defaultDiscoverabilityVersionFor(brand)
  const { flags, definitions, setEnabled, setVariant, setSecondaryVariant, clearUrlOverrides } =
    useFeatureFlags()
  /* WHICH VERSION THIS ROUTE'S CONTROL IS ABOUT. On the invite flow it is the
     `invite-flow-version` flag; everywhere else the dashboard id above. One
     pair of values so the label, the aria-label and the sheet the button opens
     cannot disagree about which surface is being versioned. */
  const onInviteFlow = isInviteFlowPath(pathname) && inviteVersionsPanel != null
  const versionControl = onInviteFlow
    ? {
        noun: 'Invite flow version',
        label: inviteFlowVersionLabel(
          resolveInviteFlowVersion(flags[INVITE_FLOW_VERSION_FLAG]?.variant),
        ),
        open: inviteVersionsPanel.openPanel,
      }
    : {
        noun: 'Dashboard version',
        label: dashboardVersionLabel(activeVersionId),
        open: openVersionsPanel,
      }
  // Read current count flags so the bar can reflect reality on open (without
  // mutating anything until the reviewer interacts).
  const professionCount = useFeatureFlag('profession-count')
  // Progress / compliance state + QE·CE education type — both variant-only flags
  // the two new dropdowns drive directly (they persist via FeatureFlagContext).
  const progressState = useFeatureFlag('dashboard-progress-state')
  const showControl = { ...SHOW_CONTROL, ...controls }
  /* ⚠ FOUR `useFeatureFlag` READS WENT WITH THE DROPDOWNS (2026-10-05):
     `nav-placement`, `nav-help`, `journey-scale-style`, `journey-stop-mark`.
     The bar no longer renders those controls, so it no longer needs to know
     their state. They are still captured into `?ff=` by Share Link, which
     loops the WHOLE catalog rather than these reads — so a shared link still
     reproduces them exactly as before. */
  const educationTypeFlag = useFeatureFlag('dashboard-education-type')
  // Readiness state — the Exam Readiness section's own axis. Deliberately NOT
  // threaded into the share-link codec alongside prog/edu: those two are the
  // dashboard's headline demo axes and every shared link carries them, while
  // this one belongs to one section. Add it to `readDemoParams` if a shared
  // link ever needs to open on a specific readiness state.
  const readinessState = useFeatureFlag('readiness-state')
  /* THE COURSE AXIS — 2026-10-15. Read as the raw flag rather than through
     `useCourseDemo`, because this control is the thing that WRITES it: the
     hook resolves a course into a state code and a path id, which is what a
     consuming surface wants and not what a picker needs. The picker needs to
     know which row to tick. */
  const courseState = useFeatureFlag(COURSE_FLAG_KEY)
  const activeCourse = resolveSelection(courseState.variant)
  const activeSequencing = resolveSequencing(courseState.secondaryVariant)
  /* THE ACCESS-WINDOW AXIS — 2026-10-15. Read raw here for the same reason the
     course is: this control WRITES the flag, so it needs the selection to tick
     a row, not the resolved day count a consuming surface wants. */
  const activeExpiry = resolveExpiry(useFeatureFlag(EXPIRY_FLAG_KEY).variant)
  /* THE PACING AXIS — 2026-10-20. Read raw for the same reason Course and
     Expires are: the picker needs to know which row to tick, not what the
     value resolves to. `resolvePaceStyle` guards the stored value, because a
     browser holding `quick` from before the 2026-10-20 rename would otherwise
     tick nothing and silently run at Average. */
  const activePaceStyle = resolvePaceStyle(useFeatureFlag(PACE_STYLE_FLAG_KEY).variant)
  /* PACE STATUS — 2026-12-11. It was gated on `atlas-home-pacing`; that flag
     was decided ON and retired the same day, so the control always stands. */
  const activePaceScenario = resolvePaceScenario(useFeatureFlag(PACE_SCENARIO_FLAG_KEY).variant)
  // The What's New / Featured toggle was removed 2026-09-16 with its flag (see
  // the note in the Persona dropdown below). `whatsNewOn` is pinned off so the
  // persona resolver and the `?wn=` codec keep working unchanged.
  const whatsNewOn = false

  // Options come from the brand's membership fixture — never hardcoded.
  const professionOptions = useMemo(() => {
    const seen = new Set<string>()
    const out: { slug: string; label: string }[] = []
    // Professions come from the learner's MEMBERSHIP records on brands that
    // sell one. A brand with no membership still has professions — XCEL's five
    // lines of authority are the whole product — so fall back to its LICENCES,
    // which is where they live for it (`licensedStatesFixtures`, the same
    // source the Recommended for You Profession row reads). Without this the
    // dropdown is empty and every persona selects nothing.
    const source = multiMembershipsFor(brand).length
      ? multiMembershipsFor(brand).map((m) => m.profession)
      : licensedProfessionsFor(brand)
    for (const profession of source) {
      const slug = professionSlug(profession)
      if (!seen.has(slug)) {
        seen.add(slug)
        out.push({ slug, label: profession })
      }
    }
    return out
  }, [brand])

  const membershipOptions = useMemo(
    () =>
      multiMembershipsFor(brand).map((m) => ({
        id: m.id,
        label: `${m.profession} · ${m.state}`,
        profSlug: professionSlug(m.profession),
      })),
    [brand],
  )

  // Bar-local selections. Tier is global (useAccount); professions/memberships
  // drive the count flags, so their exact subset is the bar's own state.
  const [profs, setProfs] = useState<string[]>([])
  const [mems, setMems] = useState<string[]>([])
  // Which persona row (if any) has its nested count sub-list expanded. The
  // "Multiple learning paths" and "Multiple memberships" persona rows use this;
  // reset whenever the persona dropdown isn't the open one (see the effect below).
  const [expandedPersona, setExpandedPersona] = useState<string | null>(null)
  const initRef = useRef(false)
  // Menu open-state + outside-click / Escape dismiss + the bar root ref, shared
  // with the Onboarding demo bar via the `useDemoMenus` primitive.
  const { openId, toggle, close, barRef } = useDemoMenus()

  // Collapse the persona count sub-list whenever the Persona dropdown closes, so
  // it re-opens flat next time.
  useEffect(() => {
    if (openId !== 'persona') setExpandedPersona(null)
  }, [openId])

  const onRebrand = isDemoControlsEnabled(pathname)

  // One-time init: restore a deep-linked view (`?tier=&prof=&mem=`), else seed
  // the selection from the current flags so the bar mirrors reality.
  useEffect(() => {
    if (!onRebrand || initRef.current) return
    initRef.current = true
    const parsed = readDemoParams(window.location.search)
    // Restore the progress + education selections independently of tier/prof/mem
    // so a `?prog=`/`?edu=`-only link doesn't disturb the profession/membership
    // flags.
    if (parsed.prog) setVariant('dashboard-progress-state', parsed.prog)
    if (parsed.edu) setVariant('dashboard-education-type', parsed.edu)
    const hasTPM = Boolean(parsed.tier || parsed.profs.length || parsed.mems.length)
    if (hasTPM) {
      if (parsed.tier) setTier(parsed.tier)
      setProfs(parsed.profs)
      setMems(parsed.mems)
      setEnabled('profession-count', true)
      setVariant('profession-count', parsed.profs.length >= 2 ? 'multiple' : 'single')
      // `membership-count` was removed from the catalog 2026-09-16 (the XCEL
      // flag audit — XCEL sells no membership, so `multiMembershipsFor` is
      // empty and this selector has nothing to select). `?mem=` is still parsed
      // and still round-trips through the bar's own state; it simply no longer
      // writes a flag.
    } else {
      // Reflect the live flags without changing them (multiple ⇒ pre-select all).
      if (professionCount.enabled && professionCount.variant === 'multiple') {
        setProfs(professionOptions.map((o) => o.slug))
      }
    }
    // Intentionally run once on mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onRebrand])

  // Push a full state to the real setters + merge the URL (replace, no history
  // spam). Never touches params other than tier/prof/mem.
  const apply = (nextTier: MembershipTier, nextProfs: string[], nextMems: string[]) => {
    setTier(nextTier)
    setProfs(nextProfs)
    setMems(nextMems)
    setEnabled('profession-count', true)
    setVariant('profession-count', nextProfs.length >= 2 ? 'multiple' : 'single')
    const next = new URLSearchParams(searchParams)
    next.set('tier', nextTier)
    if (nextProfs.length) next.set('prof', nextProfs.join(','))
    else next.delete('prof')
    if (nextMems.length) next.set('mem', nextMems.join(','))
    else next.delete('mem')
    setSearchParams(next, { replace: true })
  }

  // Write the progress + education selections into the URL (replace, preserving
  // every other param) so Share Link reproduces them. Each is written only when
  // it differs from its default, keeping a plain On-Track / CE view's URL clean.
  const writeProgEdu = (nextProg: string, nextEdu: string, nextTier?: MembershipTier) => {
    const next = new URLSearchParams(searchParams)
    if (nextProg && nextProg !== DEFAULT_PROGRESS) next.set('prog', nextProg)
    else next.delete('prog')
    if (nextEdu && nextEdu !== DEFAULT_EDUCATION) next.set('edu', nextEdu)
    else next.delete('edu')
    // When a member-only control (Progress / Education) promotes a non-member to
    // a member tier so the selection is visible, carry the tier in the URL too so
    // Share Link reproduces the member view.
    if (nextTier) next.set('tier', nextTier)
    setSearchParams(next, { replace: true })
  }

  // The compliance persona (Progress) + Education now drive the dashboard for
  // non-members too (`personaEnabled = showExtras` in MembershipOverview), so
  // picking one of these NO LONGER promotes a non-member to a member tier — a
  // reviewer can hold a non-member account and still preview an "at risk"
  // license (the upsell moment). Kept as a no-op hook so the two callsites +
  // their URL-tier threading stay unchanged.
  const ensureMemberForPersona = (): MembershipTier | undefined => undefined

  // What's New On/Off — the top-of-dropdown toggle. Since the Marketing Focused
  // band (CLP + What's New carousel) was archived (see src/data/archivedItems.ts),
  // the toggle no longer swaps the top band — the combined CLP + Jump Back In band
  // (`dashboard-clp-fullwidth`, the committed default) is always the top band now.
  // The toggle just shows/hides the standalone Featured hero (`dashboard-featured`):
  // On = hero hidden, Off = hero shown. `?wn=on` rides the URL for Share Link.

  // Progress / compliance dropdown — the 5 compliance states, current selection
  // on the trigger.
  const progressLabel =
    DASHBOARD_PROGRESS_PICKER.find((o) => o.variant === progressState.variant)?.label ?? 'Progress'

  const readinessLabel =
    READINESS_PICKER.find((o) => o.state === (readinessState.variant ?? 'on-track'))?.label ??
    'Readiness'
  /* IS THERE A READINESS SECTION TO DRIVE? — 2026-09-22. Both pacing versions
     drop the Readiness rail row (`TESTING_HIDDEN_RAIL_SECTIONS`), and Testing
     is now the brand default — so the bar's own default state was a pill
     reading "READINESS: On Track" over a dashboard with no Readiness on it and
     no way to reach one.

     ASKED OF THE RAIL, not re-listed here. `railHidesSection` derives from the
     same constant the rail and the phone drawer read, so the day the row comes
     back (or a Readiness component lands on the pacing versions) this control
     re-enables itself — no second edit, and no chance of the bar and the rail
     disagreeing about what the page has on it. It stays LIVE on QE Focused,
     Learner Focused and Marketing Focused, where the section is a rail click
     away and the dropdown does exactly what it says. */
  /* ⚠ THREE ATLAS CONTROLS WERE HERE — Brand skin, Heading fonts and Nav
     version (2026-09-29 / 09-30), removed from THIS BAR on 2026-10-05 when
     Eric's branch merged.

     They are designer controls — a brand skin, a heading face, a nav layout —
     and this bar is the DEMO bar: stakeholder scenario controls, owner-only,
     gated by `demoControlMaturity`. Three design controls on it was the
     collision the two-bar split exists to answer, so they come back on the
     DESIGN bar (`DesignControlsBar`) rather than here.

     ⚠ NOT A THREE-LINE MOVE, and it is worth saying so because it looks like
     one. Each is URL-param driven across six files — `atlasBrandSkin.ts`,
     `atlasFontSets.ts`, `atlasNavVersion.ts`, their readers in
     `PlatformShell`, and the Reset list below — so re-homing them is a
     conversion to `surface: 'design'` flags, not a cut and paste.

     ⚠ THE PARAMS STILL WORK. `ATLAS_SKIN_PARAM` / `ATLAS_FONT_PARAM` /
     `ATLAS_NAV_PARAM` are still imported below so Reset keeps clearing them,
     and a pinned `?atlasNav=` URL renders exactly as it did. What is gone is
     the dropdown, not the capability. */

  /* ⚠ KEPT FROM ERIC'S BRANCH THROUGH THE 2026-10-05 MERGE, and it is the one
     piece of his demo-bar work that stayed on the DEMO bar. It is not a design
     control — it is the same reachability rule `railHidesSection` already
     encodes, asked of the one version that is not in the rail's trim list. */
  const onAtlasVersion = isAtlasCompassNavVersion(
    searchParams.get('version') ?? defaultDiscoverabilityVersionFor(brand),
  )

  /* ⚠ DERIVED FROM THE CATALOG, NOT A HARDCODED LIST — changed 2026-10-05 when
     the control came back. Its first life carried its own `NAV_LAYOUT_PICKER`
     const, which is one more place to edit every time an arm is added, and the
     arm added that day (Eric's `expanding-top`) is exactly the kind that would
     have been added in the catalog and forgotten here. `variantsForDemo` then
     drops any arm marked `wip` on the demo site, the same gate every other
     variant picker on this bar goes through. */
  /* START — the options come from the catalog, not a second list here, so the
     bar cannot disagree with `EndToEndPageSync` about what the five are. */
  const startOptions = FEATURE_FLAGS.find((f) => f.key === 'demo-start-point')?.variants ?? []
  const startState = useFeatureFlag('demo-start-point')
  /* ⚠ RESOLVED FOR THE PICKER TOO — 2026-10-20. Four options became one, and
     the raw stored value is read in two places here: which row is ticked, and
     the trigger's label. A browser holding `checkout` would tick nothing and
     read "Atlas" while sitting on the checkout page. */
  const activeStart = resolveStartPoint(startState.variant)
  /* ERIC'S ATLAS PROGRESS — moved onto this bar 2026-10-16 because it now
     drives the READINESS bands as well as the ring, which makes it a
     statement about the product rather than one designer's axis.

     ⚠ IT REPLACES the generic Progress on the versions it names rather than
     sitting beside it (Jillienne's call): two "Progress" dropdowns on one bar,
     driving different cards, is the thing this avoids. The version list is the
     flag's own, so the bar and the catalog cannot disagree about where it
     applies. */
  const atlasProgressFlag = FEATURE_FLAGS.find((f) => f.key === 'atlas-v3-progress')
  const atlasProgressState = useFeatureFlag('atlas-v3-progress')
  /*
   * THE AFFIDAVIT JOURNEY'S LADDER, IN PROGRESS'S PLACE — 2026-12-02,
   * Jillienne: "we need to move the Affidavit stage to the demo tools, and
   * consider that the Student Progress/Affidavit stage should be combined."
   *
   * ⚠ COMBINED, NOT ADDED. This bar already replaces its generic Progress
   * with Eric's Atlas ladder rather than drawing both, and for the same
   * reason: two Progress dropdowns driving different cards is the thing that
   * decision avoided. So with the Affidavit journey ON, Progress IS the six
   * stages; with it off, Progress is the ten rungs again. One control,
   * always driving what is on screen.
   *
   * ⚠ THE JOURNEY SWITCH ITSELF STAYS ON THE DESIGN BAR. Which Home renders
   * is a design comparison — the exploration's own axis — and this is the
   * stakeholders' bar.
   */
  const affidavitJourneyFlag = FEATURE_FLAGS.find((f) => f.key === 'atlas-affidavit-journey')
  const affidavitJourneyState = useFeatureFlag('atlas-affidavit-journey')
  /* ⚠ TWO FACTS, NOT ONE. `affidavitJourneyVersion` is whether this version
     has the journey at all — which decides whether the bar draws the switch;
     `affidavitJourneyOn` is whether it is turned on, which decides what
     Progress draws. Folding them into one boolean is how the switch would
     disappear the moment a reviewer turned it off. */
  const affidavitJourneyVersion = versionInScope(affidavitJourneyFlag?.versions, activeVersionId)
  const affidavitJourneyOn = affidavitJourneyVersion && affidavitJourneyState.enabled
  /* ⚠ NARROWED, NOT RAW — 2026-12-03. The stage list is the AFFIDAVIT
     STATE's: the three gates (Before the course, At the exam door, Awaiting
     affidavit) exist only where that state has a document at that moment, so
     Kentucky offers five stages and Ohio seven. The rule is on the flag
     (`variantsHiddenWhen`, computed from `ENTRIES`); `narrowVariants` is what
     applies it, and it was the design bar's alone until this control moved
     here. */
  const affidavitStageFlag = FEATURE_FLAGS.find((f) => f.key === 'atlas-affidavit-stage')
  const affidavitStageDef = affidavitStageFlag ? narrowVariants(affidavitStageFlag) : undefined
  const affidavitStageState = useFeatureFlag('atlas-affidavit-stage')
  /* WHOSE COMPLIANCE THE JOURNEY DRAWS — the same flag the modal and the
     forked Home read, so the bar, the stage list and the document cannot
     name three different states (2026-12-03, Jillienne: "I do not see those
     changes in the flow"). It was a design-bar control for Afsana's explorer
     and a constant pinned to Colorado inside the Home; it is one control in
     one place now. */
  const affidavitStateFlag = FEATURE_FLAGS.find((f) => f.key === 'affidavit-v2-state')
  const affidavitStateState = useFeatureFlag('affidavit-v2-state')
  const surveyFlag = FEATURE_FLAGS.find((f) => f.key === 'atlas-survey-required')
  const surveyState = useFeatureFlag('atlas-survey-required')
  /* Which flag Progress writes, and which list it draws. */
  const progressFlagKey = affidavitJourneyOn ? 'atlas-affidavit-stage' : 'atlas-v3-progress'
  const progressDef = affidavitJourneyOn ? affidavitStageDef : atlasProgressFlag
  const progressPickState = affidavitJourneyOn ? affidavitStageState : atlasProgressState
  /* ⚠ `versionInScope`, NOT `.includes` — 2026-10-20. This decides whether the
     bar draws the ATLAS seven-state Progress ladder or falls back to the
     generic progress picker, and a literal match meant Jill/Atlas-Main — a
     duplicate of the End-to-End Demo — got the generic one. The symptom was a
     bar reading "On Track ~63%" on a Home whose whole progress story is the
     ladder, with nothing erroring. One rule for both readers of `versions`;
     see the helper. */
  const onAtlasProgressVersion = affidavitJourneyOn || versionInScope(atlasProgressFlag?.versions, activeVersionId)

  const readinessReachable = !railHidesSection(
    searchParams.get('version') ?? defaultDiscoverabilityVersionFor(brand),
    'readiness',
  )

  // Education (QE/CE) dropdown — only for brands with a QE dashboard persona
  // (CRE · McKissock · STC); brand-true labels ("Pre-Licensing" / "Qualifying
  // Ed" / "Exam Prep" vs "Continuing Ed").
  const showEducation = dashboardEducationSupported(brand)
  // QE Focused drops Continuing Ed from the list. That version resolves to a
  // QUALIFYING journey by definition (see `MembershipOverview`), so leaving the
  // CE row here would be a dropdown entry that changes nothing when clicked —
  // the defect the flag audit spent a pass removing. The two qualifying
  // journeys (Qualifying Ed / Exam Prep) still switch.
  // Shared with `MembershipOverview` via `isQualifyingEducationVersion` rather
  // than compared to an id here: this was a hardcoded
  // `=== 'discoverability-qe-focused'`, and the Testing version — which
  // inherits the page's QE resolution — silently fell out of it, leaving the
  // bar offering and displaying "Continuing Ed" over a pre-licensing path.
  const qeFocusedVersion = isQualifyingEducationVersion(
    searchParams.get('version') ?? defaultDiscoverabilityVersionFor(brand),
  )
  const educationOptions = educationTypesFor(brand).filter(
    (o) => !qeFocusedVersion || o.type !== 'ce',
  )
  // The label has to reflect what the PAGE resolved, not the raw flag: on QE
  // Focused a stored `ce` renders as Qualifying Ed, and a bar reading
  // "Continuing Ed" over a pre-licensing path is worse than no label.
  const effectiveEducation = qeFocusedVersion
    ? educationTypeFlag.variant === 'exam-prep'
      ? 'exam-prep'
      : 'qe'
    : (educationTypeFlag.variant ?? 'ce')
  const educationLabel =
    educationOptions.find((o) => o.type === effectiveEducation)?.label ?? 'Education'

  // Brand dropdown — switches the whole prototype brand live (relights tokens +
  // per-brand fixtures/personas). Not threaded into the share-link codec: the
  // Dashboard Rebrand page code-seeds Elite once on entry, so a `?brand=` link
  // would be overridden on load; the switch is an in-session demo control.
  const brandLabel = DEMO_BRANDS.find((b) => b.brand === brand)?.label ?? 'Brand'
  const pickBrand = (b: Brand) => {
    setBrand(b)
    // Keep the Education control coherent — not every brand supports QE, so reset
    // to CE (and drop ?edu=) on a brand switch.
    setVariant('dashboard-education-type', DEFAULT_EDUCATION)
    writeProgEdu(progressState.variant ?? DEFAULT_PROGRESS, DEFAULT_EDUCATION)
    close()
  }

  // Quick views = the ACTIVE BRAND's membership tiers (Non-Member + each member
  // tier), so CRE shows Non-Member / Plus / Pro / Premier, Elite shows
  // Non-Member / Passport Lite / Passport, STC shows Non-Member / Member, etc.
  // Picking one switches only the membership tier, preserving the current
  // professions/memberships (the Persona control owns the scenario shape).
  // A brand with no membership has no tiers to switch between — the whole
  // dropdown is dropped rather than shown with a single dead option. (The
  // Progress + Education dropdowns stay: they are learning state, not
  // membership state, and their `ensureMemberForPersona()` promotion is a
  // no-op here because such a brand is never a non-member.)
  const showTierSwitch = supportsMembership(brand)
  // Persona rows a brand can actually demonstrate — drops the
  // membership-count one for a brand with no membership.
  const brandPersonas = useMemo(() => personasForBrand(brand), [brand])
  const quickViews = useMemo(() => membershipTierOptionsFor(brand), [brand])
  const activeQuickView = quickViews.find((v) => v.tier === tier)
  const applyQuickView = (t: MembershipTier) => {
    apply(t, profs, mems)
    close()
  }

  // Persona = a Quick view (tier + professions/memberships) PLUS a set of
  // feature-flag overrides, applied in one click. `apply` seats the tier + count
  // flags + URL; the flag loop then applies the managed-flag baseline merged with
  // the persona's overrides (so the persona lands on a deterministic state).
  const applyPersona = (persona: DemoPersona, countVariant?: string, dayOffset?: number) => {
    // Resolve the persona's scope against THIS brand's options rather than a
    // hardcoded slug list — `primary` takes the first, `all` takes every one.
    const personaProfs =
      persona.profScope === 'all'
        ? professionOptions.map((o) => o.slug)
        : professionOptions.slice(0, 1).map((o) => o.slug)
    const memIds =
      persona.profScope === 'all'
        ? membershipOptions.map((o) => o.id)
        : membershipOptions.slice(0, 1).map((o) => o.id)
    // Apply state (preserve the CURRENT tier — a persona sets the learning/
    // dashboard shape, not membership). `apply` also writes tier/prof/mem to the
    // URL, but the consolidated write below wins so prog + version land with them.
    apply(tier, personaProfs, memIds)
    const resolved = resolvePersonaFlags(persona, whatsNewOn)
    for (const op of resolved) {
      // A persona with a nested count picker passes the chosen variant here — it
      // overrides the managed baseline for that persona's count flag: the
      // Multiple learning paths row drives `learning-paths-count`, the Multiple
      // memberships row drives `membership-count`, so the count comes from the
      // sub-menu selection.
      let variant = op.variant
      if (countVariant) {
        if (persona.pathCountOptions && op.key === 'learning-paths-count') variant = countVariant
      }
      if (op.enabled !== undefined) setEnabled(op.key, op.enabled)
      if (variant !== undefined) setVariant(op.key, variant)
      if (op.secondaryVariant !== undefined) setSecondaryVariant(op.key, op.secondaryVariant)
    }
    // One consolidated URL write — tier/prof/mem + prog/edu (+ version when the
    // persona forces one), preserving the shell's other params.
    const prog = resolved.find((o) => o.key === 'dashboard-progress-state')?.variant ?? DEFAULT_PROGRESS
    // Prefer a persona's own education-type override (e.g. the QE multi-category
    // persona) so the share-link URL reflects it.
    const edu =
      resolved.find((o) => o.key === 'dashboard-education-type')?.variant ??
      educationTypeFlag.variant ??
      DEFAULT_EDUCATION
    const next = new URLSearchParams(searchParams)
    next.set('tier', tier)
    if (personaProfs.length) next.set('prof', personaProfs.join(','))
    else next.delete('prof')
    if (memIds.length) next.set('mem', memIds.join(','))
    else next.delete('mem')
    if (prog && prog !== DEFAULT_PROGRESS) next.set('prog', prog)
    else next.delete('prog')
    if (edu && edu !== DEFAULT_EDUCATION) next.set('edu', edu)
    else next.delete('edu')
    // What's New toggle rides along in `?wn=` (On = Featured hero hidden; see
    // applyWhatsNew). It no longer pins a dashboard version — the Marketing
    // Focused carousel band it used to surface was archived, so the persona's
    // own `version` (if any) always wins.
    if (whatsNewOn) next.set('wn', 'on')
    else next.delete('wn')
    if (persona.version) next.set('version', persona.version)
    else next.delete('version')
    setSearchParams(next, { replace: true })
    close()
    /* THE CLOCK LAST, AND IT RELOADS — so it has to come after the URL write,
       which would otherwise never run.

       `FIXTURE_TODAY` is evaluated once at module load and read by ~30 call
       sites, several of them plain data modules with no React context to
       subscribe to. Reloading is what makes the header countdown, the study
       calendar and the pace card all agree it is Thursday, rather than the card
       moving alone — the cross-surface disagreement this repo treats as a
       defect. See `demoDay.ts`.

       A persona with NO `dayOffset` clears the shift rather than inheriting the
       last one: a clock that persisted across persona changes would be a hidden
       fifth variable on a bar that shows four. And it only reloads when the day
       actually changes, so picking a persona at the anchor stays instant. */
    const nextOffset = dayOffset ?? 0
    if (nextOffset !== readDemoDayOffset()) setDemoDayOffset(nextOffset)
  }

  // The full captured demo state as URL params. Brand + membership live in
  // localStorage (not the URL), so `mergeDemoSearch` alone would drop them and
  // the link would fall back to the rebrand's default Elite seed — capture them
  // explicitly here so a shared link reproduces the exact brand/tier for ANY
  // viewer. `?tier=` (+ the invisible/visible DemoControlsBar init) restores the
  // specific member tier on top of the seeded membership.
  const shareParams = () => {
    const p = new URLSearchParams(
      mergeDemoSearch(
        window.location.search,
        tier,
        profs,
        mems,
        progressState.variant ?? DEFAULT_PROGRESS,
        educationTypeFlag.variant ?? DEFAULT_EDUCATION,
        whatsNewOn,
      ),
    )
    p.set('brand', brand)
    p.set('membership', membership)
    // Bake EVERY non-default panel flag the reviewer set (card styles, band
    // backgrounds, layout variants, the upsell sheet…) into `?ff=` so a shared
    // link reproduces the exact widget configuration — not just the account
    // params. `?ff=` is read-only on the recipient, so it never mutates their
    // saved sandbox. Flags already carried by dedicated demo params
    // (prog/edu/prof/mem) are skipped to avoid double-encoding. Preserves any
    // `ff` tokens already on the URL + dedupes by key.
    for (const def of definitions) {
      if (FF_CAPTURE_EXCLUDE.has(def.key)) continue
      const token = encodeFlagToken(def, flags[def.key])
      if (token) putFfToken(p, def.key, token)
    }
    return p
  }

  /* ⚠ PUBLISHED TO THE PROTOTYPE BAR — 2026-10-05, when the kebab moved up
     beside the device toggle. Assigned on EVERY render and ABOVE the early
     return below, so the menu's callbacks are never stale and still work while
     this bar is toggled off. See `demoShareActions.tsx`. */
  const shareRegistry = useDemoShareRegistry()

  const copyLink = () => {
    const url = `${PROTOTYPE_SHARE_ORIGIN}${window.location.pathname}?${shareParams().toString()}`
    copyToClipboard(url)
      .then(() => shareRegistry?.notifyCopied())
      .catch(() => window.prompt('Copy this link:', url))
    close()
  }

  // Share Demo — the same captured view + demo state as Share Link, plus
  // `?present=1`: the recipient opens straight into the Demo frame (app in a
  // browser window on the dark stage) with NO prototype bar and NO demo
  // controls — a clean, presentation-ready screen. (present drives the frame in
  // DeviceFrameContext + hides the chrome in PrototypeChrome, which still mounts
  // the DemoControlsBar invisibly so the captured state applies.)
  const copyDemoLink = () => {
    const params = shareParams()
    params.set('present', '1')
    const url = `${PROTOTYPE_SHARE_ORIGIN}${window.location.pathname}?${params.toString()}`
    copyToClipboard(url)
      .then(() => shareRegistry?.notifyCopied())
      .catch(() => window.prompt('Copy this link:', url))
    close()
  }

  // Written after EVERY render (no dependency list, on purpose) so the
  // prototype bar's kebab always reads the handlers closed over the current
  // captured state. An effect calling the provider's own `publish`, rather than
  // a render-time `ref.current =`: the React Compiler lint refuses a mutation
  // of a value returned from a hook, and a click can only happen after the
  // effect has run, so nothing is lost by waiting. (Common LMS hub, 2026-10-26.)
  /* RESET, AS A FUNCTION — 2026-12-14, so the review rail can press it. The
     rail's Reset (`DemoResetButton`) is the bar's own, published below with
     the share links: the bar holds the tier, profession and walk state that a
     reset has to put back, and a second copy of this list in the rail would
     drift from it the first time a control was added. */
  const resetDemo = () => {
    // Full reset in ONE URL write (avoids a second setSearchParams
    // clobbering the first from stale state): tier → the brand's default
    // member tier (the Demo's baseline — Elite · Passport Lite; NOT
    // non-member, which would strand the member-only Progress /
    // Education / persona controls in a silent no-op state — a non-member can
    // still be reached via the "New non-member" Quick view), clear
    // professions/memberships + prog/edu, restore the flag defaults.
    const resetTier = defaultMemberTier(brand)
    setTier(resetTier)
    setProfs([])
    setMems([])
    setEnabled('profession-count', true)
    setVariant('profession-count', 'single')
    setVariant('dashboard-progress-state', DEFAULT_PROGRESS)
    /* …and the Atlas learner stage — 2026-12-14, with the rail's stage
       stepper. Reset put the generic Progress back and left Eric's ladder
       and the affidavit stages where the last demo had them, so the next one
       opened on somebody else's learner (Compass fixed the same gap on
       2026-12-13). From the catalog, so the defaults have one home. */
    for (const key of ['atlas-v3-progress', 'atlas-affidavit-stage']) {
      const def = definitions.find((d) => d.key === key)
      if (def?.defaultVariant) setVariant(key, def.defaultVariant)
    }
    setVariant('dashboard-education-type', DEFAULT_EDUCATION)
    /* The Course axis back to Florida / Unregulated — the committed
    defaults. Both halves, because Reset means "what a plain load
    of this build shows" and a bar that restored the course while
    leaving the lessons locked would be the worse half of each. */
    setVariant(COURSE_FLAG_KEY, DEFAULT_SELECTION)
    setSecondaryVariant(COURSE_FLAG_KEY, DEFAULT_SEQUENCING)
    // …and the access window back to each state's own.
    setVariant(EXPIRY_FLAG_KEY, String(DEFAULT_EXPIRY))
    // …and the pace status back to following the learner.
    setVariant(PACE_SCENARIO_FLAG_KEY, 'auto')
    // (dashboard-clp-layout removed 2026-08-17 — V1 is baked in.)
    // What's New back to Off (the combined band restored).
    setEnabled('dashboard-clp-fullwidth', true)
    setVariant('dashboard-clp-fullwidth', 'variant-d')
    setSecondaryVariant('dashboard-clp-fullwidth', 'always')
    const next = new URLSearchParams(searchParams)
    next.set('tier', resetTier)
    next.delete('prof')
    next.delete('mem')
    next.delete('prog')
    next.delete('edu')
    next.delete('wn')
    next.delete('version')
    next.delete(ATLAS_SKIN_PARAM)
    next.delete(ATLAS_FONT_PARAM)
    next.delete(ATLAS_NAV_PARAM)
    // Clear the read-only `?ff=` flag override too — otherwise a shared
    // link's pinned flags (e.g. membership-count:five) keep winning over
    // the flags Reset just restored, so Reset would appear to do nothing.
    // Both halves are needed: remove it from the URL AND drop the
    // already-seeded override in the flag store (it was read once at page
    // load, so a URL edit alone wouldn't take effect until a reload).
    next.delete('ff')
    clearUrlOverrides()
    /* ⚠ AND THE INVITE WALK GOES BACK TO ITS FIRST SCREEN — 2026-10-23,
    Jillienne: "this button should refresh the current Start, and
    invite flow at the beginning screen, it doesnt seem to be
    working?" It wasn't: Reset restored the DASHBOARD's scenario and
    left the walk standing on whatever screen it had reached, still
    holding the state, line of authority, package, partner answer and
    email validation it had collected. Pressing it mid-walk changed one
    query parameter nobody was looking at.

    ⚠ THE START AND THE FLOW SURVIVE — "the CURRENT Start, and invite
    flow". Reset restarts the walk you are ON; choosing a different one
    is the Invite flow control's job, and it already lands you on that
    flow's own first screen.

    ⚠ THE ONE PLACE THIS BAR NAVIGATES, and the exception is worth
    naming because the Start control immediately below deliberately
    does NOT — it sets the flag and lets `EndToEndPageSync` jump, so
    one jump has one owner. That sync fires on a CHANGE of start, and
    Reset changes nothing it watches: there is no flag edit that means
    "the same walk, from the top". Restarting is the action here, so
    this does it rather than inventing a signal for the sync to
    decode. */
    const walk = clearInviteWalk(next)
    if (isInviteFlowPath(pathname)) {
      /* ⚠ THE FLOW IS RE-ASSERTED BEFORE THE PIN IS DROPPED, and
      missing this made Reset do something stranger than nothing.
      `flags` already has the `?ff=` override merged in, so this reads
      the flow that is ACTUALLY on screen; writing it back as the
      stored variant is what carries it through the `clearUrlOverrides`
      above. Without it, Reset on a guest walk reached by a pinned link
      dropped the pin, the flow fell back to whatever that browser had
      stored, `InviteFlowEntrySync` saw a flow CHANGE and bounced the
      reviewer to a different flow's first screen — Reset silently
      switching journeys, which is the one thing it must not do. */
      const flow = resolveInviteFlow(flags[INVITE_FLOW_FLAG]?.variant)
      setVariant(INVITE_FLOW_FLAG, flow)
      navigate(
        { pathname: inviteWalkStart(flow), search: walk.toString() },
        { replace: true },
      )
    } else {
      setSearchParams(walk, { replace: true })
    }
    close()
  }

  useEffect(() => {
    shareRegistry?.publish(onRebrand ? { copyLink, copyDemoLink, reset: resetDemo } : null)
  })

  // Off-state: render nothing on any other route, or when the PrototypeBar's
  // "Demo" toggle has hidden the banner (all hooks above have run).
  if (!onRebrand || !open) return null

  const bar = (
    <>
      <DemoBar
        barRef={barRef}
        ariaLabel="Demo controls"
        align="left"
        fullBleed={fullBleed}
        stacked={!!panel}
        /* ⚠ `trailing`, NOT A CHILD, SINCE 2026-10-16 — as a child of a
           WRAPPING row with `margin-left: auto` these landed on whichever
           row wrapped last. The slot pins them to the top, as on the
           design bar. */
        trailing={
          show('actions') ? (
          <div style={ACTIONS}>
          {/* ⚠ LO-FI MOVED TO THE DESIGN BAR — 2026-10-05, the direct ask. It was
          a dropdown here, then a switch here, and it was never a
          stakeholder control: its own note always said lo-fi is "a tool for
          the people DESIGNING the thing". The design bar is where that
          sentence finally has somewhere to point.

          ⚠ IT TOOK THIS BAR'S LAST `wip` CONTROL WITH IT. Everything left
          on the demo bar is `ready`, which means the maturity gate is no
          longer EXERCISED by anything that renders — see the note in
          `PublicGateway.test.tsx`, which had been using Lo-fi as its one
          remaining subject and now says the gate is untested rather than
          pretending otherwise. */}
          {/* BRANCH NOTES — 2026-12-11, Jillienne: "i want it in the demo bar
          header." Opens a sheet of every notes page on this build; it draws
          its own trigger in Reset's shape. First of the tools, so the
          destructive one keeps its place. See `BranchNotesSheet.tsx`. */}
          {resetInRail ? null : <BranchNotesButton />}
          {/* RESET — an icon since 2026-10-05, the direct ask ("circle arrow
          style"), matching the two icon buttons beside it.

          ⚠ ITS ACCESSIBLE NAME IS STILL EXACTLY "Reset". The word was
          visible text and is now an `aria-label`, so nothing about what a
          screen reader hears changed — and `PublicGateway.test.tsx` matches
          it on `/^Reset$/`, because Reset is the control that gets a
          stakeholder out of a state they wandered into and the suite checks
          the demo site keeps it.

          ⚠ IT IS THE ONLY DESTRUCTIVE CONTROL ON THIS BAR, and it just lost
          its word. An icon-only control that re-baselines the whole demo is
          a worse mis-click than an icon-only one that opens a sheet — worth
          watching, and the reason the tooltip says what it does rather than
          just naming it. */}
          {resetInRail ? null : (
          <button
          type="button"
          className="cre-demo-controls-btn"
          aria-label="Reset"
          title="Reset the demo to its defaults"
          style={resetIconStyle}
          onClick={resetDemo}
          onMouseEnter={(e) => {
          e.currentTarget.style.background = DEMO_HOVER_FILL
          e.currentTarget.style.borderColor = 'rgba(255,255,255,0.3)'
          }}
          onMouseLeave={(e) => {
          e.currentTarget.style.background = 'transparent'
          e.currentTarget.style.borderColor = 'transparent'
          }}
          >
          <ArrowsRotate size={16} aria-hidden />
          </button>
          )}
          {/* DASHBOARD VERSION — an icon button, right of Reset, opening the
          versions sheet (2026-10-05, the direct ask).

          ⚠ IT SITS WITH RESET AND THE KEBAB because those are the bar's
          TOOLS — things you do to the demo — rather than its scenario
          controls. The version is the one of the three that changes what is
          on screen, which is why it was a labelled pill leading the row
          first; this places it by shape instead.

          ⚠ ICON-ONLY COSTS THE READOUT, and that is the trade to know. The
          pill said which version you were on without being pressed; this
          does not, so the only way to read the current version from the bar
          is to hover or open the sheet. `title` + `aria-label` carry it for
          a pointer and for a screen reader — the one audience left with
          nothing is a sighted stakeholder glancing at the bar, and they are
          who the control was added for.

          ⚠ BORDERED LIKE RESET, not bare like the kebab. It opens a sheet
          that changes the product; the kebab opens a menu. Matching Reset
          groups it with the control that also does something.

          ⚠ THE GRID, swapped with Lo-fi's sliders on 2026-10-05. A grid of
          panes is what a dashboard LAYOUT looks like, which is what this
          picker chooses between — the sliders it had read as "settings",
          which is every control on this bar. */}
          {showControl.version && show('version') && (
          <button
          type="button"
          className="cre-demo-controls-btn"
          aria-label={`${versionControl.noun}: ${versionControl.label}`}
          title={`${versionControl.noun}: ${versionControl.label}`}
          style={versionTriggerStyle}
          onClick={() => {
          versionControl.open()
          close()
          }}
          onMouseEnter={(e) => {
          e.currentTarget.style.background = DEMO_HOVER_FILL
          e.currentTarget.style.borderColor = 'rgba(255,255,255,0.3)'
          }}
          onMouseLeave={(e) => {
          e.currentTarget.style.background = 'transparent'
          e.currentTarget.style.borderColor = 'transparent'
          }}
          >
          <Grid size={16} aria-hidden />
          </button>
          )}
          {/* ⚠ THE FLAG ICON MOVED TO THE DESIGN BAR, hours after landing here
          (2026-10-05, the direct choice). It opens the Feature Flag sheet,
          which is a DESIGNER's tool scoped to the current version — so it
          belongs beside the design controls it is the long form of, not
          beside the stakeholder ones. See `DesignControlsBar`. */}
          {/* ⚠ THE KEBAB WAS HERE AND MOVED UP — 2026-10-05, the direct ask:
          it now sits in the PrototypeBar to the right of the device
          toggle. Its three actions are about the PROTOTYPE (copy a link to
          this view, copy a presentation link, open the Demo Hub), not about
          the learner's scenario, which is what every other control on this
          bar sets.

          ⚠ THE HANDLERS DID NOT MOVE WITH IT. `copyLink` / `copyDemoLink`
          bake this bar's whole captured state into the URL, so they stay
          here and are published through `demoShareActions.tsx`. */}
          </div>
          ) : null
        }
      >
        {/* Brand — switch the whole prototype brand live. Hidden while this repo
            ships a single brand; see BRAND_PICKER. */}
        {BRAND_PICKER && (
        <DemoDropdown
          id="brand"
          square
          hidden={!show('brand')}
          label={brandLabel}
          eyebrow="Brand"
          openId={openId}
          onToggle={toggle}
          panelRole="radiogroup"
          panelLabel="Brand"
          panelMinWidth={220}
        >
          {DEMO_BRANDS.map((b) => {
            const active = b.brand === brand
            return (
              <button
                key={b.brand}
                type="button"
                role="radio"
                aria-checked={active}
                tabIndex={active ? 0 : -1}
                className={`cre-menu-item cre-demo-controls-btn${active ? ' is-active' : ''}`}
                onClick={() => pickBrand(b.brand)}
              >
                <span style={{ flex: 1 }}>{b.label}</span>
                {active && <Check size={15} aria-hidden />}
              </button>
            )
          })}
        </DemoDropdown>
        )}

        {/* ⚠ THREE ATLAS CONTROLS WERE HERE — Brand, Headings and Nav Version.
            They came off this bar in the 2026-10-05 merge with main, which made
            it owner-only: a designer's own axes belong on the DESIGN bar now,
            reached by marking their flag `surface: 'design'`.

            ⚠ THEY ARE NOT FLAGS YET. All three read URL params
            (ATLAS_SKIN_PARAM / ATLAS_FONT_PARAM / ATLAS_NAV_PARAM) in
            atlasBrandSkin.ts, atlasFontSets.ts and atlasNavVersion.ts, so
            moving them is a conversion rather than a re-tag — see the handoff
            note. Until that lands, the three axes are reachable only by their
            `?atlasSkin=` / `?atlasFont=` / `?atlasNav=` params. */}

        {/* Quick views — the active brand's membership tiers (Non-Member + each
            member tier). The trigger shows the current tier so the closed pill
            reads e.g. "Quick view: Premier". Radiogroup: one tier is always
            in effect. */}
        {showTierSwitch && (
        <DemoDropdown
          id="quick"
          square
          hidden={!show('quick')}
          label={activeQuickView ? activeQuickView.label : 'Quick views'}
          eyebrow={activeQuickView ? 'Quick view' : undefined}
          openId={openId}
          onToggle={toggle}
          panelRole="radiogroup"
          panelLabel="Membership tier"
          panelMinWidth={240}
        >
          {quickViews.map((opt) => {
            const active = opt.tier === tier
            return (
              <button
                key={opt.tier}
                type="button"
                role="radio"
                aria-checked={active}
                tabIndex={active ? 0 : -1}
                className={`cre-menu-item cre-demo-controls-btn${active ? ' is-active' : ''}`}
                onClick={() => applyQuickView(opt.tier)}
              >
                <span style={{ flex: 1 }}>{opt.tier === 'non-member' ? 'Non-member' : opt.label}</span>
                <TierChip brand={brand} tier={opt.tier} />
                {active && <Check size={15} aria-hidden />}
              </button>
            )
          })}
        </DemoDropdown>
        )}

        {/* ⚠ THE DASHBOARD VERSION CONTROL MOVED TO THE ACTIONS BLOCK, right of
            Reset — 2026-10-05, the direct ask. It led this row as a labelled
            pill for about an hour. See the note at its new home for what the
            move costs. */}

        {/* Persona — the learning/dashboard SCENARIO, layered on top of the
            membership tier set by Quick views (a persona does NOT change tier).
            Sits alongside Quick views; doesn't replace it. */}
        {showControl.persona && (
        <DemoDropdown
          id="persona"
          square
          hidden={!show('persona')}
          label="Persona"
          eyebrow="Persona"
          openId={openId}
          onToggle={toggle}
          panelLabel="User personas"
          panelMinWidth={420}
        >
          {/* The "Hide Featured Section" toggle was removed 2026-09-16 with the
              `dashboard-featured` flag it wrote (the XCEL flag audit).
              `whatsNewFeaturedFor('xcel')` is an empty fixture, so the Featured
              hero never renders here and the switch showed / hid nothing.
              `FeaturedHero` and `resolvePersonaFlags`' whatsNewOn arm are kept —
              author XCEL slides and re-add this row to bring it back. */}
          <div aria-hidden style={WN_DIVIDER} />
          {brandPersonas.map((persona, i) => {
            const countOptions = persona.pathCountOptions ?? persona.memCountOptions
            /* THREE KINDS OF EXPANDER NOW. `dayOptions` is the demo clock's —
               it carries an offset rather than a flag variant, which is why it
               is a third shape beside the two count lists rather than another
               entry in them. */
            const dayOptions = persona.dayOptions
            const isExpander = !!countOptions?.length || !!dayOptions?.length
            const expanded = expandedPersona === persona.id
            // No persona rows are disabled by the What's New toggle anymore. That
            // gate existed only because the (now-archived) Marketing Focused
            // carousel had no room in the full-takeover views; the toggle now just
            // shows/hides the Featured hero, which never conflicts with a persona.
            // (`persona.disabledWhenWhatsNewOn` is retained but inert.)
            /* …but a persona CAN be withheld because the state it applies has no
               agreed design yet (`unavailable`). Both doors to
               `dashboard-progress-state` — this list and the Progress dropdown —
               have to agree, or greying one just moves the click. */
            const disabled = persona.unavailable != null
            return (
              <div key={persona.id}>
                <button
                  type="button"
                  role="menuitem"
                  aria-haspopup={isExpander ? 'menu' : undefined}
                  aria-expanded={isExpander ? expanded : undefined}
                  aria-disabled={disabled || undefined}
                  disabled={disabled}
                  title={persona.unavailable}
                  className="cre-menu-item cre-demo-controls-btn"
                  onClick={() =>
                    disabled
                      ? undefined
                      : isExpander
                        ? setExpandedPersona(expanded ? null : persona.id)
                        : applyPersona(persona)
                  }
                  style={{ alignItems: 'flex-start', opacity: disabled ? 0.4 : 1, cursor: disabled ? 'not-allowed' : 'pointer' }}
                >
                  <span aria-hidden style={NUM_BADGE}>{i + 1}</span>
                  <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2, textAlign: 'left' }}>
                    <span style={{ fontWeight: 700 }}>
                      {persona.label}
                      {disabled && (
                        <span style={{ fontWeight: 600, opacity: 0.8 }}> · not designed yet</span>
                      )}
                    </span>
                    {/* The REASON replaces the description on a withheld row.
                        The description sells a state the reviewer cannot open;
                        what they need instead is why not. */}
                    <span style={{ fontSize: 11, opacity: 0.7, lineHeight: 1.3 }}>
                      {persona.unavailable ?? persona.description}
                    </span>
                  </span>
                  {isExpander && (
                    <ChevronDown
                      size={14}
                      aria-hidden
                      style={{ marginTop: 3, transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }}
                    />
                  )}
                </button>
                {isExpander && expanded && (
                  <div
                    role="menu"
                    aria-label={
                      dayOptions
                        ? 'Day of the week'
                        : persona.memCountOptions
                          ? 'Number of memberships'
                          : 'Number of learning paths'
                    }
                    style={SUBMENU}
                  >
                    {dayOptions
                      ? dayOptions.map((opt) => (
                          <button
                            key={opt.dayOffset}
                            type="button"
                            role="menuitem"
                            className="cre-menu-item cre-demo-controls-btn"
                            onClick={() => applyPersona(persona, undefined, opt.dayOffset)}
                          >
                            <span style={{ flex: 1 }}>{opt.label}</span>
                          </button>
                        ))
                      : countOptions!.map((opt) => (
                          <button
                            key={opt.countVariant}
                            type="button"
                            role="menuitem"
                            className="cre-menu-item cre-demo-controls-btn"
                            onClick={() => applyPersona(persona, opt.countVariant)}
                          >
                            <span style={{ flex: 1 }}>{opt.label}</span>
                          </button>
                        ))}
                  </div>
                )}
              </div>
            )
          })}
        </DemoDropdown>
        )}

        {/* Professions + Memberships dropdowns were removed — the "Multiple
            learning paths" persona above sets `profession-count`, `state-count`,
            and `learning-paths-count` to multiple (via `apply` + its flag
            overrides), so the multi-license demo no longer needs the per-item
            multi-selects. */}

        {/* START — where the demo opens (2026-10-16). FIRST on the bar: it is
            the only control that changes which SCREEN you are on rather than
            who the learner is, and the one a stakeholder reaches for before
            any of the others. `EndToEndPageSync` does the navigating and the
            route-is-the-truth sync; this is only the picker. */}
        {showControl.start && (
          <DemoDropdown
            id="start"
            square
            hidden={!show('start')}
            label={startOptions.find((o) => o.value === activeStart)?.label ?? 'Atlas'}
            eyebrow="Start"
            openId={openId}
            onToggle={toggle}
            panelRole="radiogroup"
            panelLabel="Where the demo opens"
            panelMinWidth={220}
          >
            {startOptions.map((opt) => {
              const active = opt.value === activeStart
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  tabIndex={active ? 0 : -1}
                  className={`cre-menu-item cre-demo-controls-btn${active ? ' is-active' : ''}`}
                  onClick={() => {
                    /* Setting the flag is the whole action — `EndToEndPageSync`
                       watches it and navigates. Doing the navigation here too
                       would be two sources of truth for one jump. */
                    setVariant('demo-start-point', opt.value)
                    close()
                  }}
                >
                  <span style={{ flex: 1 }}>{opt.label}</span>
                  {active && <Check size={15} aria-hidden />}
                </button>
              )
            })}
          </DemoDropdown>
        )}
        {/* THE AFFIDAVIT JOURNEY — 2026-12-02, Jillienne: "now move the
            affidavit journey toggle to the demo tools too."

            ⚠ BEFORE PROGRESS, because it decides what Progress MEANS: on, the
            dropdown below is the six stages; off, it is the ten rungs. A
            control that changes the meaning of the next one along reads
            wrong anywhere but in front of it. */}
        {affidavitJourneyVersion && (
          <DemoDropdown
            id="atlas-affidavit-journey"
            square
            hidden={!show('progress')}
            label={affidavitJourneyOn ? 'On' : 'Off'}
            eyebrow="Affidavit journey"
            openId={openId}
            onToggle={toggle}
            panelRole="radiogroup"
            panelLabel="Colorado’s affidavit journey"
            panelMinWidth={200}
          >
            {[
              { value: true, label: 'On', note: 'Four steps, the two affidavits, the six stages' },
              { value: false, label: 'Off', note: 'Home as it is on main' },
            ].map((opt) => {
              const active = opt.value === affidavitJourneyOn
              return (
                <button
                  key={opt.label}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  tabIndex={active ? 0 : -1}
                  className={`cre-menu-item cre-demo-controls-btn${active ? ' is-active' : ''}`}
                  onClick={() => {
                    setEnabled('atlas-affidavit-journey', opt.value)
                    close()
                  }}
                >
                  <span style={{ flex: 1 }}>{opt.label}</span>
                  {active && <Check size={15} aria-hidden />}
                </button>
              )
            })}
          </DemoDropdown>
        )}
        {/* WHOSE COMPLIANCE — the affidavit state, ahead of Progress because
            it decides which stages Progress offers (2026-12-03). A statement
            about the learner's jurisdiction, which is the product's business
            and not a design question, so it is on this bar rather than the
            other one; and it is the SAME flag the modal reads, so the
            document that opens is always the state named here.

            ⚠ ONLY WITH THE JOURNEY ON, like Survey. Off the journey, the
            Home is main's and nothing on it asks for an affidavit, so the
            control would name a jurisdiction nothing on screen answers to. */}
        {affidavitJourneyOn && (
          <DemoDropdown
            id="atlas-affidavit-state"
            square
            hidden={!show('progress')}
            label={
              (affidavitStateFlag?.variants ?? []).find((o) => o.value === affidavitStateState.variant)?.label ??
              'Colorado'
            }
            eyebrow="State"
            openId={openId}
            onToggle={toggle}
            panelRole="radiogroup"
            panelLabel="Which state’s affidavits the journey asks for"
            panelMinWidth={220}
          >
            {(affidavitStateFlag?.variants ?? []).map((opt) => {
              const active = opt.value === affidavitStateState.variant
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  tabIndex={active ? 0 : -1}
                  className={`cre-menu-item cre-demo-controls-btn${active ? ' is-active' : ''}`}
                  onClick={() => {
                    setVariant('affidavit-v2-state', opt.value)
                    close()
                  }}
                >
                  <span style={{ flex: 1 }}>{opt.label}</span>
                  {active && <Check size={15} aria-hidden />}
                </button>
              )
            })}
          </DemoDropdown>
        )}
        {/* ERIC'S ATLAS PROGRESS, in the generic one's place on his versions
            (2026-10-16). Five states that step the ring AND the readiness
            bands together: Not Started 0% · Beginner 14% · Developing 36% ·
            Proficient 75% · Ready 100%.
            …or the affidavit journey's six stages, in ITS place, when that
            journey is on (2026-12-02) — see `affidavitJourneyOn`. One
            Progress at a time, whichever ladder the Home on screen reads. */}
        {onAtlasProgressVersion && (
          <DemoDropdown
            id="atlas-progress"
            square
            hidden={!show('progress')}
            label={
              (progressDef?.variants ?? []).find((o) => o.value === progressPickState.variant)?.label ??
              (progressDef?.variants ?? [])[0]?.label ??
              'Not Started 0%'
            }
            eyebrow="Progress"
            openId={openId}
            onToggle={toggle}
            panelRole="radiogroup"
            panelLabel={affidavitJourneyOn ? 'Stage of the affidavit journey' : 'Course progress and readiness'}
            panelMinWidth={240}
          >
            {(progressDef?.variants ?? []).map((opt) => {
              const active = opt.value === progressPickState.variant
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  tabIndex={active ? 0 : -1}
                  className={`cre-menu-item cre-demo-controls-btn${active ? ' is-active' : ''}`}
                  onClick={() => {
                    setVariant(progressFlagKey, opt.value)
                    close()
                  }}
                >
                  <span style={{ flex: 1 }}>{opt.label}</span>
                  {active && <Check size={15} aria-hidden />}
                </button>
              )
            })}
          </DemoDropdown>
        )}
        {/* DOES THE COURSE ASK FOR A SURVEY (2026-12-02) — beside Progress,
            because it is a fact about the course like Course and Expires, and
            it only means anything while the journey that draws the row is on. */}
        {affidavitJourneyOn && (
          <DemoDropdown
            id="atlas-survey"
            square
            hidden={!show('progress')}
            label={(surveyFlag?.variants ?? []).find((o) => o.value === surveyState.variant)?.label ?? 'Not required'}
            eyebrow="Survey"
            openId={openId}
            onToggle={toggle}
            panelRole="radiogroup"
            panelLabel="Whether the course asks for a completion survey"
            panelMinWidth={200}
          >
            {(surveyFlag?.variants ?? []).map((opt) => {
              const active = opt.value === surveyState.variant
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  tabIndex={active ? 0 : -1}
                  className={`cre-menu-item cre-demo-controls-btn${active ? ' is-active' : ''}`}
                  onClick={() => {
                    setVariant('atlas-survey-required', opt.value)
                    close()
                  }}
                >
                  <span style={{ flex: 1 }}>{opt.label}</span>
                  {active && <Check size={15} aria-hidden />}
                </button>
              )
            })}
          </DemoDropdown>
        )}
        {/* Progress / compliance state — single-select radiogroup.
            ⚠ NOT DRAWN on the versions above: theirs replaces it, so the bar
            never shows two Progress dropdowns. */}
        <DemoDropdown
          id="progress"
          square
          hidden={!show('progress') || onAtlasProgressVersion}
          label={progressLabel}
          eyebrow="Progress"
          openId={openId}
          onToggle={toggle}
          panelRole="radiogroup"
          panelLabel="Progress / compliance state"
          panelMinWidth={240}
        >
          {DASHBOARD_PROGRESS_PICKER.map((opt) => {
            const active = opt.variant === progressState.variant
            /* A STATE THE DESIGN HAS NOT ANSWERED YET — 2026-09-22, Expired.
               The flag and the fixtures both resolve it, so picking it renders
               SOMETHING; what it renders is just not a screen anyone has agreed
               on. Offering it unmarked invites a stakeholder to read an
               unreviewed page as the proposal. See `unavailable` on
               `ProgressPickerOption` for why the row is greyed rather than cut. */
            const unavailable = opt.unavailable
            return (
              <button
                key={opt.variant}
                type="button"
                role="radio"
                aria-checked={active}
                /* `aria-disabled`, NOT `disabled` — the same call the pace
                   sheet's unpickable row documents. A disabled button drops out
                   of the tab order and out of most screen-reader element lists,
                   so the one row that most needs to explain itself becomes the
                   one that cannot be reached to hear the explanation. The click
                   is refused in the handler instead. */
                aria-disabled={unavailable ? true : undefined}
                aria-describedby={unavailable ? `${opt.variant}-why` : undefined}
                tabIndex={active ? 0 : -1}
                title={unavailable}
                style={
                  unavailable
                    ? { opacity: 0.45, cursor: 'not-allowed', alignItems: 'flex-start' }
                    : undefined
                }
                className={`cre-menu-item cre-demo-controls-btn${active ? ' is-active' : ''}`}
                onClick={() => {
                  if (unavailable) return
                  setVariant('dashboard-progress-state', opt.variant)
                  const promotedTier = ensureMemberForPersona()
                  writeProgEdu(
                    opt.variant,
                    educationTypeFlag.variant ?? DEFAULT_EDUCATION,
                    promotedTier,
                  )
                  close()
                }}
              >
                <span style={{ flex: 1 }}>
                  {opt.label}
                  {unavailable && (
                    /* The reason IN THE ROW, not only on `title`: a tooltip is
                       mouse-only, and "why is this greyed out" is the whole
                       question the row has to answer. */
                    <span
                      id={`${opt.variant}-why`}
                      style={{ display: 'block', fontSize: 11, fontWeight: 500, opacity: 0.85 }}
                    >
                      Not designed yet
                    </span>
                  )}
                </span>
                {/* STILL CHECKED WHEN ACTIVE, withheld or not. The row is
                    unpickable, but the flag is still reachable by `?ff=` and the
                    Feature Flag panel — and a bar that hid the tick would be
                    misreporting the state the page is actually in. */}
                {active && <Check size={15} aria-hidden />}
              </button>
            )
          })}
        </DemoDropdown>

        {/* COURSE — which pre-licensing course the dashboard demos, plus how
            its content tree sequences. 2026-10-15, Jillienne's brief.

            ⚠ TWO GROUPS IN ONE PANEL, which is why `panelRole` is `menu` here
            and `radiogroup` on every other dropdown on this bar. A radiogroup
            holding two independent sets of radios is one group announcing
            four options when there are two questions; the role goes on each
            inner group instead, so each announces its own count and its own
            label.

            ⚠ THE SEQUENCING ROW IS NESTED UNDER THE COURSE, not beside it on
            the bar. It is a property OF the course — "is this course
            regulated" — and a pill of its own would read as a third demo axis
            with equal standing, which is three words of chrome for a toggle
            that only means anything once a course is chosen. */}
        {showControl.course && (
          <DemoDropdown
            id="course"
            square
            hidden={!show('course')}
            label={COURSE_PICKER.find((c) => c.course === activeCourse)?.label ?? 'Course'}
            eyebrow="Course"
            openId={openId}
            onToggle={toggle}
            panelLabel="Course"
            panelMinWidth={300}
          >
            <div role="radiogroup" aria-label="Course">
              {COURSE_PICKER.map((opt) => {
                const active = opt.course === activeCourse
                return (
                  <button
                    key={opt.course}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    tabIndex={active ? 0 : -1}
                    className={`cre-menu-item cre-demo-controls-btn${active ? ' is-active' : ''}`}
                    onClick={() => {
                      setVariant(COURSE_FLAG_KEY, opt.course)
                      close()
                    }}
                  >
                    <span style={{ flex: 1 }}>{opt.label}</span>
                    {active && <Check size={15} aria-hidden />}
                  </button>
                )
              })}
            </div>
            {/* The divider and its eyebrow, inline rather than as a shared
                constant: no other panel on this bar has two groups, and a
                style constant for one caller is a thing to find later for no
                reason. Lift it if a second panel ever needs one. */}
            <div
              style={{
                marginTop: 6,
                paddingTop: 6,
                borderTop: '1px solid var(--color-border-subtle)',
              }}
            >
              <p
                style={{
                  margin: '0 0 2px',
                  padding: '0 10px',
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                  color: 'var(--color-text-tertiary)',
                }}
              >
                Sequencing
              </p>
              <div role="radiogroup" aria-label="Sequencing">
                {SEQUENCING_PICKER.map((opt) => {
                  const active = opt.mode === activeSequencing
                  return (
                    <button
                      key={opt.mode}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      tabIndex={active ? 0 : -1}
                      className={`cre-menu-item cre-demo-controls-btn${active ? ' is-active' : ''}`}
                      onClick={() => {
                        /* `setSecondaryVariant`, which already exists on
                           `useFeatureFlags` and is already called below by the
                           Reset block — a new caller, not new plumbing. */
                        setSecondaryVariant(COURSE_FLAG_KEY, opt.mode)
                        close()
                      }}
                    >
                      <span style={{ flex: 1 }}>{opt.label}</span>
                      {active && <Check size={15} aria-hidden />}
                    </button>
                  )
                })}
              </div>
            </div>
          </DemoDropdown>
        )}

        {/* EXPIRES — how much course access is left. 2026-10-15, the direct
            ask. Its OWN pill rather than a third group nested under Course:
            eight rows is too many to bury, and a reviewer reaching for "what
            does one day left look like" should not have to open a menu about
            jurisdictions to find it. */}
        {showControl.expiry && (
          <DemoDropdown
            id="expiry"
            square
            hidden={!show('expiry')}
            label={expiryLabelFor(activeExpiry)}
            eyebrow="Expires"
            openId={openId}
            onToggle={toggle}
            panelRole="radiogroup"
            panelLabel="Course access remaining"
            panelMinWidth={200}
          >
            {EXPIRY_PICKER.map((opt) => {
              const active = opt.value === activeExpiry
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  tabIndex={active ? 0 : -1}
                  className={`cre-menu-item cre-demo-controls-btn${active ? ' is-active' : ''}`}
                  onClick={() => {
                    setVariant(EXPIRY_FLAG_KEY, String(opt.value))
                    close()
                  }}
                >
                  <span style={{ flex: 1 }}>{opt.label}</span>
                  {active && <Check size={15} aria-hidden />}
                </button>
              )
            })}
          </DemoDropdown>
        )}

        {/* PACING — Crammer / Average / Thorough, single-select. Beside Expires
            because the two are the pace card's two inputs: how long the
            learner has, and how hard they work in it. */}
        {showControl.pace && (
          <DemoDropdown
            id="pace"
            square
            hidden={!show('pace')}
            label={PACE_STYLE_LABELS[activePaceStyle]}
            eyebrow="Pacing"
            openId={openId}
            onToggle={toggle}
            panelRole="radiogroup"
            panelLabel="How hard the learner studies"
            panelMinWidth={240}
          >
            {PACE_STYLE_ORDER.map((id) => {
              const active = id === activePaceStyle
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  tabIndex={active ? 0 : -1}
                  className={`cre-menu-item cre-demo-controls-btn${active ? ' is-active' : ''}`}
                  onClick={() => {
                    setVariant(PACE_STYLE_FLAG_KEY, id)
                    close()
                  }}
                >
                  <span style={{ flex: 1 }}>{PACE_STYLE_LABELS[id]}</span>
                  {active && <Check size={15} aria-hidden />}
                </button>
              )
            })}
          </DemoDropdown>
        )}

        {/* PACE STATUS — every status the pacing Home's column can reach from a
            rate, one row each (2026-12-11, Jillienne: "add a demo tool to show
            all the different variants possible here"). Beside Pacing because
            it is the third of the column's inputs: how long the learner has,
            how hard the plan asks them to work, and how they are actually
            doing. Each row sets a rate — and an exam date where the status is
            about one — and the status is computed; see `PACE_SCENARIOS`.
            Not Started and Finished are Progress's rows, not these. */}
        {showControl.pace && (
          <DemoDropdown
            id="paceStatus"
            square
            hidden={!show('pace')}
            label={PACE_SCENARIOS.find((s) => s.value === activePaceScenario)?.label ?? 'Auto'}
            eyebrow="Pace status"
            openId={openId}
            onToggle={toggle}
            panelRole="radiogroup"
            panelLabel="How the learner is doing against their dates"
            panelMinWidth={260}
          >
            {PACE_SCENARIOS.map((opt) => {
              const active = opt.value === activePaceScenario
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  tabIndex={active ? 0 : -1}
                  className={`cre-menu-item cre-demo-controls-btn${active ? ' is-active' : ''}`}
                  onClick={() => {
                    setVariant(PACE_SCENARIO_FLAG_KEY, opt.value)
                    close()
                  }}
                >
                  <span style={{ flex: 1 }}>{opt.label}</span>
                  {active && <Check size={15} aria-hidden />}
                </button>
              )
            })}
          </DemoDropdown>
        )}

        {/* Readiness state — single-select radiogroup. Drives the Exam Readiness
            section only; it does not touch the dashboard's own progress axis,
            which is a different question (how far through the COURSE you are,
            not how ready for the exam). A learner can be 90% through and not
            ready, which is the whole reason the section exists. */}
        {/* ⚠ THREE CONDITIONS, AND THE LAST TWO ARE ERIC'S — restored 2026-10-05
            after the merge dropped them. An unreachable axis is HIDDEN, not
            disabled: the disabled-pill props below are left in place but
            unreached today, so a version that gains the section shows the
            control again with no edit here. `DemoControlsBar.test.tsx` pins both
            halves — the rail rule and the Atlas version.

            ⚠ THE BRACES ARE LOAD-BEARING. Written bare, this rendered as TEXT
            across the demo bar on both live sites — a JS comment in JSX CHILDREN
            position is a text node, not a comment. Nothing failed: it type-checks,
            and every test here queries by role, so a paragraph of prose in the bar
            was invisible to all of them. Caught by looking at the page. */}
        {/* ⚠ NAVIGATION CAME OFF THE BAR — 2026-10-20, Jillienne: "Top nav has
            been decided. we can remove that option from the Demo controls
            completely". The control offered Left nav / Top nav / Expanding
            top nav (Atlas); the decision is Top, which is `nav-placement`'s
            committed default, so the product is unchanged and what went is
            the question.

            ⚠ SECOND TIME THIS CONTROL HAS LEFT THE BAR, and the first removal
            is why the note it replaces was so emphatic. It was trimmed on
            2026-10-05 with four other flag-backed variants, then put straight
            back the same day — "it is no longer a design variant among
            several, it is the ONE axis that every navigation treatment
            resolves through … and it cannot be answered from the Feature Flag
            panel, which is design-site-only." That argument held while the
            axis was open. It is closed now, which is the difference.

            The flag, its three variants and `navPlacement.ts` are all intact;
            `?ff=nav-placement:expanding-top` and the Feature Flag panel still
            reach the other two. See `demo-nav-layout-control` in
            archivedItems.ts. */}
        {showControl.readiness && readinessReachable && !onAtlasVersion && (
        <DemoDropdown
          id="readiness"
          square
          hidden={!show('readiness')}
          /* NOT the resolved state when there is no section: a greyed pill
             still reading "On Track" is the same false claim, just dimmer. */
          label={readinessReachable ? readinessLabel : 'Not on this version'}
          eyebrow="Readiness"
          openId={openId}
          onToggle={toggle}
          panelRole="radiogroup"
          panelLabel="Readiness state"
          panelMinWidth={240}
          disabledNote={
            readinessReachable
              ? undefined
              : 'This version hides the Readiness section, so there is nothing for this control to change. Switch to QE Focused, Learner Focused or Marketing Focused to use it.'
          }
        >
          {READINESS_PICKER.map((opt) => {
            const active = opt.state === (readinessState.variant ?? 'on-track')
            return (
              <button
                key={opt.state}
                type="button"
                role="radio"
                aria-checked={active}
                tabIndex={active ? 0 : -1}
                className={`cre-menu-item cre-demo-controls-btn${active ? ' is-active' : ''}`}
                onClick={() => {
                  setVariant('readiness-state', opt.state)
                  close()
                }}
              >
                <span style={{ flex: 1 }}>{opt.label}</span>
                {active && <Check size={15} aria-hidden />}
              </button>
            )
          })}
        </DemoDropdown>
        )}

        {/* ⚠ FIVE DESIGN-VARIANT DROPDOWNS WERE HERE AND MOVED OUT — 2026-10-05,
            the direct ask: "these things should live in the feature flags panel
            not in the demo controls."

            They were PACING, NAV LAYOUT, HELP, TIMELINE and STOP MARKS, and all
            five were already in the Feature Flag panel, so the bar was a second
            copy of controls that live somewhere else. Every one was also `wip`,
            which means it rendered on the DESIGN site with an amber "(not on
            the demo site)" mark and nowhere else — a control on a bar built for
            stakeholders, hidden from stakeholders.

            ⚠ THE LINE IS SCENARIO vs DESIGN, and it is what makes this
            repeatable rather than a tidy-up. The bar says WHO this learner is
            and how the page is shown — progress, readiness, education, persona,
            tier, fidelity, Reset. The panel says WHICH DESIGN renders. A
            flag-backed control under comparison belongs in the panel until it
            is promoted; one that seeds the scenario belongs here.

            ⚠ WHAT THIS COSTS, because the notes that put two of them here said
            it plainly: "switching between the two is the whole review task" and
            "a sheet two menus deep is where a comparison stops being made".
            That was true and is the trade accepted here — the robot icon is one
            press from anywhere, but it is still further than a pill on the bar.
            If a comparison stops happening, this is the change that did it.

            Nothing was archived: all five flags are live, unchanged, and in the
            panel. `DEMO_CONTROLS` lost their rows the same day. */}

        {/* ⚠ FIDELITY MOVED DOWN TO THE ACTIONS BLOCK — 2026-10-05, the
            direct ask ("leave it on the bar but make it a simple on/off switch
            next to the reset button"). It is the one control here that is
            neither a scenario nor a design variant, so it sits with Reset: both
            act on the VIEW rather than on what is being shown. See below. */}
        {/* NAVIGATION WAS HERE — ARCHIVED 2026-10-01, the direct ask ("remove
            this demo control as it's no longer needed").

            It switched which course page Resume opened, so a moderator could
            put the Compass player and the full-screen `CourseContentV2` in
            front of different participants. Option 1 won; with one arm left the
            control chose nothing, so the flag and this went together. It was
            also the one entry in `?test=1`'s whitelist with a cost — a
            participant who saw a control labelled "Option 1 / Option 2" had
            been told a comparison existed. See `archivedItems.ts`. */}

        {/* Education type (QE / CE) — single-select radiogroup, brands with a QE
            dashboard persona only */}
        {showControl.education && showEducation && (
          <DemoDropdown
            id="education"
            square
            hidden={!show('education')}
            label={educationLabel}
            eyebrow="Education"
            openId={openId}
            onToggle={toggle}
            panelRole="radiogroup"
            panelLabel="Education type"
            panelMinWidth={240}
          >
            {educationOptions.map((opt) => {
              const active = opt.type === effectiveEducation
              return (
                <button
                  key={opt.type}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  tabIndex={active ? 0 : -1}
                  className={`cre-menu-item cre-demo-controls-btn${active ? ' is-active' : ''}`}
                  onClick={() => {
                    setVariant('dashboard-education-type', opt.type)
                    const promotedTier = ensureMemberForPersona()
                    writeProgEdu(progressState.variant ?? DEFAULT_PROGRESS, opt.type, promotedTier)
                    close()
                  }}
                >
                  <span style={{ flex: 1 }}>{opt.label}</span>
                  {active && <Check size={15} aria-hidden />}
                </button>
              )
            })}
          </DemoDropdown>
        )}

        {/* Actions — Reset + the kebab. Gated like the dropdowns: a participant
            pressing Reset mid-session would silently re-baseline the demo. */}
        {/*
          VIEW AS DEMO WAS HERE — the design site's lens (2026-09-24), REPLACED
          2026-10-01 by "Go to Demo Hub" in the kebab below, the direct ask.

          It wrote `?as=demo` and re-rendered THIS bar with the demo site's own
          control list, answering "what does a stakeholder actually get?"
          without a second deploy. The hub link answers the same question by
          going to the demo site itself, which is the stronger answer: it is the
          real build rather than a preview of one, so it cannot drift from what
          the lens believes.

          ⚠ THE LENS STILL WORKS — `?as=demo` is untouched and `PrototypeChrome`
          still reads it; only the button went, so this is URL-only now. See the
          `demo-lens-button` row in `archivedItems.ts`.
        */}

      </DemoBar>

      {/* ⚠ THE "Link copied" TOAST MOVED to `DemoShareProvider` — 2026-10-05,
          with the kebab. It has to live above this bar now: the bar returns
          null when the demo toggle is off, and the kebab that triggers the copy
          is one bar up and still visible, so a toast rendered here would
          silently not appear in exactly the case the move created. */}
    </>
  )
  if (!panel) return bar
  /* The panel: the design panel's shape (`cre-design-panel`), the demo
     bar's amber dot (`--demo`). No scrim, so the page changes in view as a
     control is picked. Esc closes it unless a dropdown is open. */
  return createPortal(
    <aside
      className="cre-demo-controls cre-design-panel cre-design-panel--demo"
      role="region"
      aria-label="Scene"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !openId) panel.onClose()
      }}
    >
      <header className="cre-design-panel__head">
        <div>
          <p className="cre-design-panel__eyebrow">
            <span aria-hidden className="cre-design-panel__dot" />
            Demo controls
          </p>
          <h2 className="cre-design-panel__title">Scene</h2>
          <p className="cre-design-panel__stage">Who the learner is, and where they are.</p>
        </div>
        <button
          type="button"
          className="cre-demo-controls-btn cre-design-panel__x"
          aria-label="Close demo controls"
          title="Close demo controls"
          onClick={panel.onClose}
        >
          <X size={18} aria-hidden />
        </button>
      </header>
      <div className="cre-design-panel__body">{bar}</div>
    </aside>,
    document.body,
  )
}

/** Flags whose full state is already carried by a dedicated demo param, so the
 *  `?ff=` capture skips them to avoid double-encoding: progress → `?prog=`,
 *  education → `?edu=`, professions → `?prof=`, memberships → `?mem=`. */
const FF_CAPTURE_EXCLUDE = new Set<string>([
  'dashboard-progress-state',
  'dashboard-education-type',
  'profession-count',
])

/** Encode a flag's CURRENT state as an `?ff=` token, or null when it matches the
 *  catalog default (a default view keeps a clean URL). Grammar matches
 *  `readUrlFlagOverrides`: `key:off` (disabled), `key:on` (enabled from a
 *  default-off flag), `key:variant`, or `key:variant:secondaryVariant` (both
 *  axes — e.g. the Recommended band's background + card style). */
function encodeFlagToken(def: FeatureFlagDefinition, state?: FeatureFlagState): string | null {
  if (!state) return null
  // Disabled: only meaningful when the flag defaults ON (a toggled-off widget).
  if (!state.enabled) return def.defaultEnabled ? `${def.key}:off` : null
  const variantDiff = state.variant !== undefined && state.variant !== def.defaultVariant
  const secondaryDiff =
    state.secondaryVariant !== undefined && state.secondaryVariant !== def.defaultSecondaryVariant
  if (!variantDiff && !secondaryDiff) {
    // Enabled + both axes at default → only worth a token if the flag defaults
    // OFF (i.e. the reviewer turned it on).
    return def.defaultEnabled === false ? `${def.key}:on` : null
  }
  // Carry the current variant (anchoring the secondary segment when present).
  const v = state.variant ?? def.defaultVariant ?? 'on'
  return secondaryDiff ? `${def.key}:${v}:${state.secondaryVariant}` : `${def.key}:${v}`
}

/** Set/replace the `?ff=` token for a key on `p`, preserving every other token
 *  and deduping by key so a flag never appears twice. `token` includes the key
 *  prefix (e.g. `dashboard-whats-new-layout:grid-2x2:primary-800`). */
function putFfToken(p: URLSearchParams, key: string, token: string) {
  const tokens = (p.get('ff') ?? '').split(',').filter(Boolean).filter((t) => t.split(':')[0] !== key)
  tokens.push(token)
  p.set('ff', tokens.join(','))
}

/** The prototype brands for the Brand dropdown. One, now that this repo ships
 *  XCEL alone. Labels mirror the Onboarding demo bar. NOT type-checked against
 *  `Brand` being exhaustive — a new brand must be added here by hand. */
const DEMO_BRANDS: { brand: Brand; label: string }[] = [
  { brand: 'xcel', label: 'XCEL (Insurance)' },
]

/** Whether to render the Brand dropdown. Suppressed at one brand: a dropdown
 *  whose menu holds a single item invites the reviewer to open it looking for
 *  the others. Returns automatically if `Brand` ever widens. */
const BRAND_PICKER = DEMO_BRANDS.length > 1

/** Tier chip shown on a quick-view row — pairs the tier tone COLOR with a GLYPH
 *  + the BRAND-CORRECT tier LABEL (Plus / Pro / Premier · Passport Lite /
 *  Passport · Member · Non-member), never color alone. */
function TierChip({ brand, tier }: { brand: Brand; tier: MembershipTier }) {
  if (tier === 'non-member') {
    return (
      <span style={{ ...TIER_CHIP, background: 'var(--color-neutral-75)', color: 'var(--color-neutral-600)' }}>
        <UserSlash size={11} aria-hidden />
        Non-member
      </span>
    )
  }
  const tone: MembershipTierTone = tierToneFor(brand, tier)
  const Icon = tierBadgeIcon(tone)
  const { bg, fg } = TIER_CHIP_TONE[tone] ?? TIER_CHIP_TONE.primary
  const shortLabel = membershipTierOptionsFor(brand).find((o) => o.tier === tier)?.shortLabel ?? 'Member'
  return (
    <span style={{ ...TIER_CHIP, background: bg, color: fg }}>
      <Icon size={11} aria-hidden />
      {shortLabel}
    </span>
  )
}

/** Tier tone → chip fill/text. The glyph comes from `tierBadgeIcon` (Bolt / Gem
 *  / Crown), so the chip reads on-brand for any brand's tier set. */
const TIER_CHIP_TONE: Record<string, { bg: string; fg: string }> = {
  primary: { bg: 'var(--color-primary-100)', fg: 'var(--color-primary-700)' },
  tertiary: { bg: 'var(--color-tertiary-100)', fg: 'var(--color-tertiary-700)' },
  warning: { bg: 'var(--color-warning-200)', fg: 'var(--color-warning-700)' },
  secondary: { bg: 'var(--color-secondary-100)', fg: 'var(--color-secondary-700)' },
}

/* ─── styles — bar shell / dropdown / panel come from `demoBarUtil`; only the
   DemoControlsBar-specific chrome (tier chip + actions) lives here. ─────────── */

// Nested count sub-list under the "Multiple learning paths" persona row — inset
// + a faint left rule so it reads as a child of the row above it.
const SUBMENU: CSSProperties = {
  margin: '2px 0 4px 30px',
  paddingLeft: 8,
  borderLeft: '2px solid var(--color-secondary-100)',
  display: 'flex',
  flexDirection: 'column',
  gap: 2,
}

// The Persona dropdown's "Hide Featured Section" switch was removed 2026-09-16
// with the `dashboard-featured` flag (the XCEL flag audit) — its WN_TOGGLE_ROW /
// WN_SWITCH / WN_SWITCH_LABEL / WN_SWITCH_KNOB styles went with it, since an
// unused const does not compile here. WN_DIVIDER stays: it still separates the
// persona rows.
const WN_DIVIDER: CSSProperties = {
  height: 1,
  margin: '2px 8px 4px',
  background: 'var(--color-border-subtle)',
}




const NUM_BADGE: CSSProperties = {
  flexShrink: 0,
  width: 20,
  height: 20,
  marginTop: 1,
  borderRadius: 999,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: 11,
  fontWeight: 700,
  lineHeight: 1,
  background: 'var(--color-secondary-100)',
  color: 'var(--color-secondary-700)',
}

const TIER_CHIP: CSSProperties = {
  fontSize: 11,
  fontWeight: 700,
  padding: '1px 7px',
  borderRadius: 999,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  flexShrink: 0,
}

/* The Version pill. Matched BY HAND to `DemoDropdown`'s trigger rather than
   shared with it: that component's styling is bound up with its open/closed
   panel state, and this control has no panel of its own to open. If the two
   ever drift visibly, extracting the trigger is the fix — not giving this a
   dropdown it does not use. */
/* Reset's icon button — the version trigger's geometry exactly. They sit next
   to each other and are the same size and shape, which is what lets the row
   read as a group of tools rather than three unrelated buttons. */
/* ⚠ THE BORDER IS TRANSPARENT, NOT ABSENT — 2026-10-05, the direct ask
   ("remove the outline, show it on hover only"). A button with no border at
   rest and a 1px one on hover grows by 2px the moment a pointer touches it, and
   the row of icons beside it shifts. Reserving the box and only colouring it is
   what keeps the row still.

   ⚠ KEYBOARD USERS LOSE NOTHING. `.cre-demo-controls-btn:focus-visible` in
   `tokens.css` draws its own 1.5px outline, so focus never depended on this
   edge — which is the thing that would otherwise make "outline on hover" an
   accessibility regression rather than a style. */
const resetIconStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 38,
  height: 38,
  padding: 0,
  background: 'transparent',
  border: '1px solid transparent',
  borderRadius: 'var(--radius-md)',
  color: 'var(--color-text-inverse)',
  cursor: 'pointer',
  transition: 'background .15s, border-color .15s',
}

const versionTriggerStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  /* 38 SQUARE, which is what Reset beside it MEASURES in the browser — not what
     its padding suggests. I reasoned 34 from `8px 14px` on 13/1.2 text, shipped
     it, and measured 38 against Reset's 38: the font's own line box is taller
     than the ratio implies. The kebab's 32 would be shorter still. Measure
     again rather than re-deriving if either button's padding changes. */
  width: 38,
  height: 38,
  padding: 0,
  background: 'transparent',
  /* Reset's border exactly. ⚠ ALL THREE SHARE THIS NOW — the kebab joined on
     2026-10-05 (it was "deliberately bare", which read as an oversight next to
     two buttons that take a hover fill and a stroke). The kebab passes this
     whole object as `triggerStyle`, so its 38px box, its `--color-text-inverse`
     and its radius all come from here and the cluster cannot drift apart. */
  border: '1px solid transparent',
  borderRadius: 'var(--radius-md)',
  color: 'var(--color-text-inverse)',
  cursor: 'pointer',
  transition: 'background .15s, border-color .15s',
}

/* No `margin-left: auto` since 2026-10-16 — `DemoBar`'s `trailing` slot puts
   this block at the bar's top-right, and an auto margin inside the slot
   would do nothing but confuse the next reader. */
const ACTIONS: CSSProperties = {
  display: 'flex',
  gap: 8,
}

/* ⚠ `GHOST_BTN` WENT ON 2026-10-05 — it styled Reset and the Lo-fi switch, and
   both became icon buttons (Lo-fi moved to the design bar, Reset took the
   circle arrow). `noUnusedLocals` makes an unused const a tsc error and so a
   failed deploy; `resetIconStyle` above is what replaced it. */

