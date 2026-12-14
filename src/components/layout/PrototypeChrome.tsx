import { RailTip } from '@/components/prototype/RailTip'
import { HubExitRobot } from './HubExitRobot'
import { StageGroundToggle } from './StageGroundToggle'
import { ATLAS_RAIL_NAME } from '@/components/prototype/prototypeLink'
import { DemoResetButton } from '@/components/prototype/DemoResetButton'
import { BranchNotesButton } from '@/components/prototype/BranchNotesSheet'
import { SceneControl, StageStepper } from '@/components/prototype/SceneControl'
import { isFullJourney } from '@/pages/endToEndDemo'
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { isPublicGateway, isTestSession } from '@/data/gatewayMode'
import { PrototypeBar } from './PrototypeBar'
import { DeviceFrameToggle, useDeviceFrame } from './DeviceFrameContext'
import { DemoControlsBar } from '@/components/prototype/DemoControlsBar'
import { isDemoControlsEnabled } from '@/components/prototype/demoControlsUtil'
import { DesignControlsBar } from '@/components/prototype/DesignControlsBar'
import { Flag, Splat } from '@/icons'
import { useFeatureFlagPanel } from '@/components/account/FeatureFlagPanelContext'
import { DemoShareProvider } from '@/components/prototype/demoShareActions'

/**
 * The prototype "chrome" — the dark PrototypeBar + the navy stakeholder Demo
 * Controls banner. Extracted from `Header` so `DeviceFrame` can render it
 * OUTSIDE the centered browser-window card in the Demo frame: the bars span the
 * full screen width while the app itself sits in the rounded, centered window
 * below them. Outside the Demo frame it renders inline above the app, unchanged.
 *
 * Self-contained — it only needs the route (for the Demo toggle gate) and the
 * shared Demo-controls visibility store; none of Header's heavy panel state.
 */
/**
 * The only demo controls a `?test=1` participant session shows.
 *
 * ⚠ `navigation` WAS HERE, by direct ask (2026-09-23), and was the entry to
 * think twice about: it was the `dashboard-navigation` A/B's own independent
 * variable, so putting it in front of a participant told them a comparison
 * existed — most of what a moderated session is trying not to say. It was in
 * anyway because switching arms mid-session beat reloading and re-pasting the
 * session link. BOTH the control and the flag were archived on 2026-10-01 when
 * Option 1 won, so the trade-off is moot; see `archivedItems.ts`.
 *
 * `progress` is the survivor, for the plainer reason that a moderator changes
 * it between tasks ("now imagine you are two weeks in").
 *
 * ⚠ IT IS A ONE-ENTRY LIST NOW. Kept as a list rather than collapsed to a
 * single value — the whitelist is the mechanism, and the next control a
 * session needs should be an array entry, not a re-plumb.
 */
const TEST_VIEW_CONTROLS = ['progress'] as const


export function PrototypeChrome() {
  const { pathname, search } = useLocation()
  /* ⚠ THE ATLAS DEMO LINK — the product at `?journey=full`, the address the
     Prototypes card hands out — draws the review rail ALONE since
     2026-12-14, ported from Compass's Final MVP: no amber demo bar and no
     cyan design strip; their controls open as panels from the rail. Every
     other version keeps both bars. Up here with the other hooks: the
     returns below are conditional. */
  const atlasDemo = pathname === '/dashboard-rebrand' && isFullJourney(new URLSearchParams(search))
  /* The Scene panel's open state. Not persisted: it opens on a click and a
     reload closes it, as Compass's does. */
  const [sceneOpen, setSceneOpen] = useState(false)
  /* ⚠ BOTH CONTROL SETS ARE SLIDE-OUT PANELS ON EVERY VERSION, CLOSED ON
     LOAD (2026-12-14, the second pass). Jillienne: "the Demo and Design
     controls should not show at the top on default, they should be in the
     slide out panel now." The first pass did this on the demo link only and
     left the amber bar and the cyan strip on every other version, and the
     design controls kept their persisted open-by-default store
     (`cgp.designControlsOpen`), so they opened on load. Neither panel is
     persisted now: a click opens it and a reload closes it, as Compass's
     Scene does. `demoControlsVisibility.ts` stays for the unwired
     `AdminToolsMenu`. */
  const [designOpen, setDesignOpen] = useState(false)
  const toggleDesign = () => setDesignOpen((o) => !o)
  // In the Demo frame the bars run edge-to-edge (full screen width) instead of
  // the rebrand's 1440-capped, left-anchored strip.
  const framed = useDeviceFrame().device === 'desktop-framed'

  /*
   * SHIFT+D — HIDE (AND BRING BACK) BOTH BARS AT ONCE — 2026-10-15, Jillienne's
   * ask, porting the single-key hide Anjani's standalone prototypes
   * (`xcel-compass-*.html`) already carry. One key, both existing stores: if
   * either bar is open, this hides whichever one(s) are; with both already
   * hidden, it brings both back. Each bar KEEPS ITS OWN persisted visibility
   * (`demoControlsVisibility.ts`'s two separate keys) — this does not merge
   * them into one store, it just drives both toggles from one keystroke for
   * whoever wants a single "clear the screen" gesture instead of the two
   * pills / the robot menu.
   *
   * ⚠ GUARDED THE SAME WAY HER PROTOTYPES GUARD IT — skipped while the target
   * is a text field, so typing a capital D into a form (the QA Notes composer,
   * a flag search, anything on the page) never fires it.
   *
   * ⚠ RUNS WHEREVER `PrototypeChrome` MOUNTS, which per `AppLayout` is the
   * product app shell (`/dashboard-rebrand`, `/end-to-end-demo`, the
   * onboarding flow) — not the gateway at `/`. Harmless on a route where
   * neither bar is shown: the effect just flips a store nothing is reading.
   */
  /* Since the panels (2026-12-14) Shift+D only CLOSES: with both bars
     gone there is nothing at the top to bring back, and a key that slid a
     panel over the page would be the opposite of "clear the screen". */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.shiftKey || (e.key !== 'D' && e.key !== 'd')) return
      const target = e.target as HTMLElement | null
      if (target?.isContentEditable) return
      if (target && /input|textarea|select/i.test(target.tagName)) return
      setSceneOpen(false)
      setDesignOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
  // A share link can hide ALL prototype chrome — the dark `PrototypeBar` AND the
  // navy stakeholder `DemoControlsBar` — with `?chrome=off`, so a URL pasted to a
  // stakeholder (e.g. the Recommended Card A/B links) reads as a real web session:
  // just the app header + the page, no prototype scaffolding. It's URL-only (never
  // persisted), so it affects only that shared session and every normal load is
  // unchanged. `PlatformShell` preserves unknown params on its own URL syncs, so
  // the flag survives in-shell navigation on the shared link. (After all hooks —
  // rules-of-hooks.)
  const params = new URLSearchParams(search)
  /* `?as=demo` — the design site's preview lens — stood here 2026-09-24 →
     2026-10-15. It rendered the bar as the demo site would. No demo site, no
     lens. THE STAKEHOLDER VIEW is now the testing build alone: derived once
     and handed to both the robot and the design bar, because those two have
     to agree — the robot's dropdown is the only way to a bar that starts
     hidden. */
  const stakeholderView = isPublicGateway()
  /* ⚠ THE DESIGN TOGGLE WAS GATED ON `hasDesignControls` AND NO LONGER IS
     (2026-10-05). The gate existed because the bar returned null on a version
     with no design flags, and a toggle revealing an empty strip reads as
     broken. Lo-fi moving onto that bar removed the empty case entirely — it now
     always carries Lo-fi and the flag icon — so the gate was protecting against
     something that cannot happen, and `designControlsFor` / `flagOwner` /
     `DISCOVERABILITY_DASHBOARD_VERSIONS` left this file with it. */
  if (params.get('chrome') === 'off') return null
  // `?present=1` (the "Share Demo" link) — the shared presentation view: hide
  // the prototype bar + demo controls (like `chrome=off`) but keep the Demo
  // frame (forced in DeviceFrameContext). The `DemoControlsBar` is still MOUNTED
  // here — invisibly (`open={false}` → it renders null) — so its one-time
  // deep-link init applies the captured demo state (`?tier=&prof=&mem=&prog=&edu=`)
  // even though no controls are shown.
  if (params.get('present') === '1') return <DemoControlsBar open={false} />
  /*
   * `?test=1` — THE MODERATED USER-TEST VIEW, 2026-09-23. The link
   * `promote-to-testing` builds, and the third shape of this bar rather than a
   * rename of either above it.
   *
   * WHAT IT KEEPS, and why it is not `chrome=off`: the dark demo STAGE and the
   * browser-window frame stay (forced in `DeviceFrameContext`, like
   * `present=1`), and so does the demo controls bar — carrying the PROGRESS
   * dropdown and nothing else. The direct ask was to keep the bar and the
   * background and hide the rest; `chrome=off` removes all three, which is why
   * it is the wrong tool here even though it looks like the right one.
   *
   * WHAT SURVIVES: the control a moderator uses DURING a session — Progress
   * ("now imagine you are two weeks in"). Everything else either re-baselines
   * the demo (Reset, the kebab), swaps the whole scenario (Persona, Education)
   * or moves a treatment the session is holding still (Pacing, Readiness).
   * ⚠ Navigation was the second survivor until `dashboard-navigation` was
   * archived; `TEST_VIEW_CONTROLS` is the list, and it is down to one.
   *
   * ⚠ A WHITELIST, so it fails CLOSED — see `DemoControlsBar`'s `only`. The
   * next dropdown added to that bar does NOT appear in test links by default,
   * which is the right direction for a control a participant must never meet.
   */
  if (isTestSession(search)) {
    /*
     * `?controls=off` — 2026-10-07, the direct ask: "the demo controls should
     * be completely hidden for this link."
     *
     * ⚠ NOT `chrome=off`, WHICH IS THE OBVIOUS WRONG TOOL and the note above
     * already says why: that also takes the dark stage and the browser-window
     * frame, and a participant session wants those. This removes the BAR and
     * nothing else.
     *
     * ⚠ NOR `present=1`, which draws exactly the chrome this wants — it also
     * sets `noHeaderNav` in `Header`, inerting the logo and the account menu.
     * That is right for a presentation nobody clicks and fatal for a session
     * whose whole subject is where people click.
     *
     * ⚠ MOUNTED, NOT ABSENT (`open={false}` renders null) — the same shape
     * `present=1` uses, and for the same reason: the bar carries the one-time
     * deep-link init that applies `?prog=` and friends. Returning `null` here
     * would silently drop any demo state a session link carried.
     *
     * OPT-IN, so no existing session link changes. The moderator's `?test=0`
     * link is unaffected either way — it takes the branch below and gets the
     * full bar, which is where Progress is set before the laptop is handed
     * over.
     */
    if (params.get('controls') === 'off') return <DemoControlsBar open={false} />
    return <DemoControlsBar open fullBleed={framed} only={TEST_VIEW_CONTROLS} />
  }
  /*
   * WHERE THE "Demo" PILL IS OFFERED — 2026-10-19, Jillienne: "demo controls
   * should always be available".
   *
   * ⚠ IT WAS A SECOND, STALER COPY OF THE SAME ROUTE LIST. `isDemoControlsEnabled`
   * is "the one place that decides whether the Demo Controls bar renders", and
   * it grew `/end-to-end-demo` on 2026-10-16 when the Start control started
   * moving reviewers into the invite flow. This line did not. The result was a
   * bar that RENDERS on the invite pages but, once hidden, has no pill to bring
   * it back — the toggle persists per browser, so switching Demo off anywhere
   * stranded it off for the whole flow. Deriving from the gate rather than
   * restating it is what stops the two drifting again.
   *
   * ⚠ `/onboarding-flow` LOSES THE PILL, and that is the same bug seen from
   * the other side: the gate returns false there, so `DemoControlsBar` renders
   * null and the pill was toggling nothing at all. A control that reveals an
   * empty strip is the thing `PrototypeBar`'s `designToggle` note warns about.
   * If that page should carry the bar, the fix is to add it to the GATE — and
   * then the pill follows on its own.
   */
  const showDemoToggle = isDemoControlsEnabled(pathname)
  return (
    /* ⚠ WRAPS BOTH BARS, and it has to: the kebab renders in the PrototypeBar
       while its handlers are owned by the DemoControlsBar below — see
       `demoShareActions.tsx` for why they could not move together. It also owns
       the "Link copied" toast, so copying still confirms while the demo bar is
       toggled off. */
    <DemoShareProvider>
      <PrototypeBar
        /*
         * THE ROBOT IS DESIGN-SITE ONLY — 2026-09-24, the direct ask.
         *
         * It is the Admin Tools trigger, and on `/dashboard-rebrand` it opens
         * the FULL Feature Flag sheet — every flag in the catalog, `wip` ones
         * included. That is the exact leak the maturity work exists to close:
         * trimming the demo bar to the finished axes means nothing while a
         * stakeholder is one click from the raw catalog behind it.
         *
         * ⚠ IT IS HIDDEN AT REST, which made it easy to miss. `opacity: 0` with
         * a hover/focus reveal in tokens.css is not a gate — it is discoverable
         * by accident, reachable by Tab, and fully clickable the whole time.
         *
         * Undefined rather than hidden: the slot is optional, so not passing it
         * means the button is never in the DOM at all. A `display: none` would
         * still ship the panel's mount and leave it findable.
         *
         * Participant sessions (`?test=1`) already never reach here — that
         * branch returns above with the demo bar alone and no PrototypeBar.
         */
        /* ⚠ THE ROBOT IS NO LONGER WITHHELD HERE (2026-10-06) — it carries a
           different payload instead, which is what the 2026-09-24 gate was
           actually for. Its words were "the robot opens the FULL Feature Flag
           sheet, so it routes straight around the maturity gate"; `stakeholder`
           shuts that door and opens one row onto the design bar. See
           `AdminToolsMenu`, where the subtraction is spelled out row by row. */
        /* ⚠ THE ROBOT IS THE EXIT, NOT THE MENU, IN EVERY VIEW (2026-12-14).
           `AdminToolsMenu` is unwired: its two rows were the flag sheet,
           which the design controls open, and the stakeholder's way to the
           design controls, which is the splat beside the robot now. The
           Archive row `admin-tools-menu` has the re-wire. */
        adminTools={<HubExitRobot />}
        flagTrigger={stakeholderView ? undefined : <FlagSheetTrigger />}
        deviceToggle={<DeviceFrameToggle />}
        groundToggle={<StageGroundToggle />}
        siteLabel={atlasDemo ? ATLAS_RAIL_NAME : undefined}
        /* ⚠ THE DEMO LINK HAS NO AMBER BAR. The stage stepper is the one
           demo control left on the rail's face; the rest are in the Scene
           panel. So there is no Demo pill there either: it would show and
           hide nothing. Impersonate, which leads Compass's rail, is not
           ported yet: it needs Atlas walks of its own. */
        leadTools={atlasDemo && showDemoToggle ? <StageStepper /> : undefined}
        sceneTrigger={
          showDemoToggle ? (
            <SceneControl
              open={sceneOpen}
              onToggle={() => {
                /* One panel at a time: both are fixed to the same edge. */
                if (!sceneOpen && designOpen) toggleDesign()
                setSceneOpen((o) => !o)
              }}
            />
          ) : undefined
        }
        /* Reset and Branch Notes, up from the demo bar (2026-12-14, as
           Compass did on 2026-12-13). Wherever the Demo pill is offered, and
           they stay when the pill hides the bar. */
        resetControl={
          showDemoToggle ? (
            <>
              <BranchNotesButton rail />
              <DemoResetButton />
            </>
          ) : undefined
        }
        /* No Demo pill on any version since 2026-12-14: the demo controls
           are the Scene panel. `DemoControlsToggle` is kept below, unwired
           (Archive row `demo-pill`). */
        designToggle={
          /* ⚠ THE PILL IS DESIGN-SITE-ONLY AND THE BAR IS NOT (2026-10-06),
             which looks inconsistent and IS the ask. The controls are available
             to a stakeholder; they are not ON DISPLAY. A pill sitting on the
             prototype bar is display; the robot's dropdown, invisible until
             hovered, is not. So the two surfaces own the same toggle on their
             own sites, and the state behind both is one store either way. */
          /* ⚠ AND FOR THE STAKEHOLDER VIEW TOO since 2026-12-14. Jillienne:
             "wait, there already is an icon", and then "the design controls
             do not need to be hidden, put those by the demo controls". So
             the splat is on display beside the Scene icon in every view.
             What stays out of a stakeholder's reach is the flag sheet: the
             panel withholds its link there (`stakeholder`) and the hidden
             flag icon is not drawn. */
          <DesignControlsToggle
            active={designOpen}
            onToggle={() => {
              if (!designOpen) setSceneOpen(false)
              toggleDesign()
            }}
          />
        }
        fullBleed={framed}
      />
      {/* The demo site gets the FINISHED axes only, derived from each control's
          `maturity` — see `demoSiteControls()`. `undefined` on the design site,
          which is every control, with the unfinished ones marked. `?as=demo`
          borrows the demo site's answer without being the demo site. */}
      <DemoControlsBar
        /* Still mounted on the demo link, as the Scene panel or closed: it
           owns the share links, Reset and the deep-link init. */
        open={sceneOpen}
        panel={{ onClose: () => setSceneOpen(false) }}
        fullBleed={framed}
        resetInRail={showDemoToggle}
      />
      {/* THE DESIGN BAR, under the demo one — 2026-10-05.

          ⚠ IT REACHES THE DEMO HUB NOW (2026-10-06, the direct ask), and the
          design-site-only rule this comment used to carry is gone. What
          replaces it sits a level up rather than here: the demo site lists
          `maturity: 'ready'` VERSIONS only, and `designControlsFor` scopes
          every control to the version on screen. Choosing what a stakeholder
          may touch is still a deliberate act — it is promoting a version, not
          hiding a bar.

          ⚠ BUT IT STARTS HIDDEN THERE, and the robot's dropdown is the only
          way to it — see `demoControlsVisibility`, where the default is now
          per-site, and `AdminToolsMenu`, which is back on the Demo Hub carrying
          that one row. Available, not on display.

          ⚠ WHAT DOES NOT CROSS IS THE FEATURE FLAG SHEET, withheld by
          `stakeholder` on this bar and on the robot both. It opens the FULL
          catalog, `wip` rows included — the exact leak the robot's old
          demo-site gate existed to close. Lo-fi DOES cross: its objection was
          that a stakeholder should not be HANDED a control that greys the
          product out, and behind a hidden menu and a hidden bar nobody is
          handed it.

          ⚠ AND `?as=demo` NOW SHOWS IT, for precisely the reason it used to
          hide it. The lens answers "what does a stakeholder get", so it is
          wrong in whichever direction it disagrees with the demo build. ⚠ The
          one thing it cannot borrow is the hidden-by-default start: the toggle
          persists per browser, so a designer previewing sees their own stored
          choice. Reachability is what the lens answers for. */}
      {designOpen ? (
        /* `onClose`: on the demo link the controls are a panel that slides
           out from the right, and the splat is its trigger (2026-12-14). */
        <DesignControlsBar
          fullBleed={framed}
          stakeholder={stakeholderView}
          onClose={toggleDesign}
        />
      ) : null}
    </DemoShareProvider>
  )
}

/** "Demo" show/hide toggle in the PrototypeBar (rebrand shell only). A pill on
 *  the dark strip: filled with a teal status dot when the Demo Controls banner
 *  is shown, outlined + dim dot when hidden. `aria-pressed` + the dot signal
 *  state (never color alone). Colors stay on white overlays + the brand teal so
 *  they read on the theme-stable dark bar. */
/**
 * The DESIGN bar's show/hide toggle — 2026-10-05, the direct ask.
 *
 * ⚠ THE SAME PILL AS `DemoControlsToggle`, one word and one dot colour apart.
 * They hide two different bars and a reader has to tell them apart instantly;
 * making them LOOK the same is what says "these are the same kind of control",
 * and the dot is what says which. Forking the shape would have made them read
 * as unrelated.
 *
 * ⚠ LIGHT CYAN, matching its bar's rule, the way the demo pill's dot matches
 * its amber one. The colour is the only tell on either bar, so it has to be the
 * same tell in both places — `DESIGN_ACCENT`, not a literal.
 *
 * ⚠ IT IS NEVER RENDERED WITHOUT CONTROLS BEHIND IT — see `hasDesignControls`
 * in `PrototypeChrome`. A toggle that reveals an empty strip reads as broken.
 */
function DesignControlsToggle({ active, onToggle }: { active: boolean; onToggle: () => void }) {
  /* ⚠ AN ICON SINCE 2026-12-14, with the other tools at the rail's
     right-hand end. Jillienne: "lets introduce an icon for the design flags
     that replaces the pill, is there a 'splat' icon". It was a labelled
     "Design" pill beside the Demo one. The splat is paint, which is what the
     design controls are; it takes the design accent while they are open. */
  return (
    <RailTip tip={active ? 'Hide design controls' : 'Design controls'}>
      <button
        type="button"
        className="cre-rubi-trigger cre-design-trigger"
        onClick={onToggle}
        aria-pressed={active}
        aria-label={active ? 'Hide design controls' : 'Show design controls'}
      >
        <Splat size={16} aria-hidden />
      </button>
    </RailTip>
  )
}

/**
 * THE HIDDEN FLAG ICON — 2026-12-14. Jillienne: "its the 'flag' icon that
 * should be hidden, that triggers the old sheet style". Beside the robot,
 * invisible until that corner is hovered, it opens the Feature Flag sheet,
 * which was the robot's own single click until the robot became the exit.
 */
function FlagSheetTrigger() {
  const { openPanel } = useFeatureFlagPanel()
  return (
    <RailTip tip="All feature flags">
      <button
        type="button"
        className="cre-admin-tools-trigger cre-flag-trigger"
        onClick={openPanel}
        aria-haspopup="dialog"
        aria-label="All feature flags"
      >
        <Flag size={15} aria-hidden />
      </button>
    </RailTip>
  )
}

/** ⚠ UNWIRED 2026-12-14 — the demo controls are the Scene panel on every
 *  version. Exported only so the file keeps it; Archive row `demo-pill`. */
export function DemoControlsToggle({ active, onToggle }: { active: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={active}
      aria-label={active ? 'Hide demo controls' : 'Show demo controls'}
      title={active ? 'Hide demo controls' : 'Show demo controls'}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 7,
        height: 26,
        padding: '0 12px',
        borderRadius: 'var(--radius-pill)',
        border: '1px solid rgb(255 255 255 / 0.28)',
        background: active ? 'rgb(255 255 255 / 0.16)' : 'transparent',
        color: 'var(--color-neutral-50)',
        fontFamily: 'var(--font-body)',
        fontSize: 12,
        fontWeight: 700,
        letterSpacing: '0.04em',
        cursor: 'pointer',
        whiteSpace: 'nowrap',
      }}
    >
      <span
        aria-hidden
        style={{
          width: 7,
          height: 7,
          borderRadius: '50%',
          background: active ? 'var(--color-nav-active)' : 'rgb(255 255 255 / 0.4)',
          boxShadow: active ? '0 0 0 3px rgb(255 255 255 / 0.14)' : 'none',
        }}
      />
      Demo
    </button>
  )
}
