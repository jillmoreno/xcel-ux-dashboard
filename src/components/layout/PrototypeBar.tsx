import { RailTip } from '@/components/prototype/RailTip'
import { type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowLeft, House } from '@/icons'
import {
  clearPrototypeWalkthrough,
  readPrototypeWalkthrough,
} from './prototypeWalkthrough'
import { prototypeFeatureById } from '@/data/prototypeFeatures'
import { ActionMenu } from '@/components/ui/ActionMenu'
import { useDemoShareActions } from '@/components/prototype/demoShareActionsUtil'
import { Share2, BrowserWindow } from '@/icons'
import { isBranchDeploy } from '@/data/deployContext'
import { useFeatureFlag } from '@/context/FeatureFlagContext'

/* ⚠ THE QUOTE WENT ON 2026-12-13 — "i want to remove the quote in the top
   header, and shift the ellipsis over". The strip's right-hand end now holds
   tools: the Rubi nudge trigger (a slot, Final MVP only), the ellipsis, and
   the robot. The quotes are in `src/data/prototypeQuotes.ts`, unwired; the
   Archive row `prototype-bar-quote` says how to bring the line back. */

/**
 * Dark (neutral-800) ~40px utility bar pinned to the very top of the
 * prototype. Carries the prototype navigation (back to the gateway
 * home), the "UI/UX Prototype" label, and the guiding quote — all in
 * white against the dark strip.
 *
 * `showHomeLink` (default `true`) renders the top-left house icon that
 * jumps back to the gateway home (and clears any active walkthrough).
 * The gateway landing page itself passes `false` — there's nowhere
 * "home" to go from home.
 *
 * When the reviewer is mid feature walkthrough (a feature id is stashed
 * in session — see `prototypeWalkthrough`) and is NOT on a gateway
 * route, a "← Back" pill appears next to the house and returns to that
 * feature's page (`/prototype/:featureId`).
 *
 * `adminTools` is an optional slot pinned to the far-right edge of the bar
 * (just right of the quote). The in-app Header injects `<AdminToolsMenu />`
 * here; the gateway landing page passes nothing (the menu depends on
 * AppLayout contexts that don't exist on the gateway).
 */
/** The prototype bar's height. Exported because it is `position: sticky` at
 *  z-index 60, so anything else that pins to the top of a page carrying this bar
 *  has to offset by it or be hidden underneath — which is exactly what happened
 *  to the feature gateway's sticky tab bar on 2026-08-31. */
export const PROTOTYPE_BAR_HEIGHT = 40

export function PrototypeBar({
  showHomeLink = true,
  adminTools,
  demoToggle,
  designToggle,
  flagTrigger,
  deviceToggle,
  rubiTrigger,
  walkTrigger,
  leadTools,
  siteLabel,
  groundToggle,
  sceneTrigger,
  resetControl,
  back,
  fullBleed = false,
}: {
  /** A tool at the right-hand end, left of the ellipsis: the Final MVP's
   *  Rubi nudge trigger. The bar draws whatever it is given. */
  rubiTrigger?: ReactNode
  /** The Final MVP's Impersonate trigger, a Play icon (2026-12-14). */
  walkTrigger?: ReactNode
  /** In place of the Demo pill at the left: the Final MVP's labelled
   *  Impersonate button and its learner-stage stepper (2026-12-14). */
  leadTools?: ReactNode
  /** The Final MVP's Scene sheet trigger, a sliders icon (2026-12-14). */
  sceneTrigger?: ReactNode
  /** The wordmark at the left, in place of "Design Hub". On the Final MVP
   *  it is "Compass Prototype" (`CODED_PROTOTYPE_RAIL_NAME`, 2026-12-14),
   *  so a stakeholder is not told they are on the Design Hub. */
  siteLabel?: string
  /** Light or dark behind the product window (2026-12-14). */
  groundToggle?: ReactNode
  /** The demo's Reset, in the rail since 2026-12-13; it was at the demo
   *  bar's right-hand end. Passed only where the demo controls exist. */
  resetControl?: ReactNode
  showHomeLink?: boolean
  adminTools?: ReactNode
  /** Stakeholder "Demo" show/hide toggle, positioned to the left of the
   *  "UI/UX Prototype" label (just before the device toggle). The in-app
   *  Header injects it only on the Dashboard Discoverability shell (where the
   *  Demo Controls banner lives). */
  demoToggle?: ReactNode
  /** DESIGN controls show/hide toggle, sitting immediately after the Demo one
   *  — 2026-10-05. Injected only on the design site, and only when the current
   *  dashboard version actually has design controls; a toggle that reveals an
   *  empty bar is worse than no toggle. See `PrototypeChrome`. */
  designToggle?: ReactNode
  /** The hidden icon beside the robot that opens the Feature Flag sheet. */
  flagTrigger?: ReactNode
  /** Device-size preview toggle, sitting left of the "UI/UX Prototype" label
   *  (just after the Demo toggle). The in-app Header injects
   *  `<DeviceFrameToggle />` here; the gateway bar passes nothing (no
   *  DeviceFrameProvider out there). */
  deviceToggle?: ReactNode
  /** Explicit "← Back" pill target — overrides the session-walkthrough
   *  back and shows regardless of route (e.g. the dev-handoff detail
   *  page links back to its feature gateway). */
  back?: { to: string; label?: string; title?: string }
  /** In the Demo frame the bar runs edge-to-edge (full screen width) — drops the
   *  rebrand's 1440-cap / left-anchor so the dark strip + its content span the
   *  whole viewport above the centered browser window. */
  fullBleed?: boolean
}) {
  /* `search` WENT WITH THE SECTION CHIP, 2026-10-05 — it was read only to
     resolve `?section=` / `?demo=1` into the chip's label. The Hub label that
     replaced it asks the SITE, not the URL. */
  const { pathname } = useLocation()
  const walkthroughFeatureId = readPrototypeWalkthrough()
  // On the gateway itself (home or a feature page) there's nothing to go
  // "back" to — the session-walkthrough Back pill only shows on platform
  // screens. An explicit `back` prop wins and shows anywhere.
  const onGatewayRoute = pathname === '/' || pathname.startsWith('/prototype')
  // On the rebrand shell the bar is LEFT-anchored (no `mx-auto`) so it shares
  // the shell's coordinate system — rail flush-left, rail+content capped at
  // 1440 — matching the app header + Demo Controls bar.
  const platformNav = pathname === '/dashboard-rebrand'
  // Both of the bar's routes INTO the gateway — the house icon and the
  // walkthrough "← Back" pill — are dropped on a branch deploy. Those builds
  // carry the full gateway (see `deployContext.ts`), and a stakeholder reaching
  // a branch URL through a public Refinement row must not find a button to it.
  // An explicit `back` prop still wins: it is passed by gateway pages, where
  // the reviewer is already inside the gateway and removing Back would only
  // strand them. `prototype-bar-branch-home` puts both back on a branch build.
  const branchHome = useFeatureFlag('prototype-bar-branch-home').enabled
  const gatewayLinks = showHomeLink && (!isBranchDeploy() || branchHome)
  const backTarget: { to: string; label: string; title?: string } | null = back
    ? { to: back.to, label: back.label ?? 'Back', title: back.title }
    : gatewayLinks && walkthroughFeatureId && !onGatewayRoute
      ? {
          // Explore walkthroughs open the platform directly (no curated
          // gateway), so their Back returns to the Common Dashboard landing;
          // guided walkthroughs return to their feature gateway.
          to:
            prototypeFeatureById(walkthroughFeatureId)?.kind === 'explore'
              ? '/'
              : `/prototype/${walkthroughFeatureId}`,
          label: 'Back',
        }
      : null
  return (
    <div
      className="cre-prototype-bar"
      style={{
        position: 'sticky',
        top: 0,
        // Above the platform header (z 50), which sticks just below this
        // bar at top: 40 — so both stay pinned and always visible.
        zIndex: 60,
        height: PROTOTYPE_BAR_HEIGHT,
        background: 'var(--color-neutral-800)',
        color: 'var(--color-neutral-50)',
        // On the rebrand shell the bar is capped at the 1440 rail+content width
        // and left-anchored (matching the app header + Demo Controls bar), so on
        // wider screens the area to the right shows the page background rather
        // than the dark strip running past the content edge. In the Demo frame
        // (`fullBleed`) that cap is dropped so the strip spans the full screen.
        ...(platformNav && !fullBleed ? { maxWidth: 1440, alignSelf: 'flex-start', width: '100%' } : null),
      }}
    >
      <div
        className={`flex items-center${platformNav || fullBleed ? '' : ' mx-auto'}`}
        style={{
          height: '100%',
          maxWidth: fullBleed ? 'none' : 1440,
          padding: '0 24px',
          width: '100%',
          gap: 16,
        }}
      >
        {gatewayLinks && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            {/* ⚠ NO HOUSE ON THE PRODUCT DOOR since 2026-12-14. Jillienne:
                "normal stakeholders should not be going back to the design
                hub". On `/dashboard-rebrand` the way back is a double-click on the
                robot at the far right (`HubExitRobot`). Hub pages and
                feature gateways keep the house, and so does a designer who
                has switched `prototype-bar-branch-home` on in their own
                browser: that flag already meant "give me the house". */}
            {(!platformNav || branchHome) && <PrototypeHomeIcon />}
            {/* WHICH HUB YOU ARE ON — 2026-10-05, the direct ask, replacing the
                per-route section chip that sat by the "UI/UX Prototype" label.

                ⚠ IT NAMES THE SITE, NOT THE ROUTE, and that is the change. The
                chip it replaces read Demo / Research / Design & Dev depending on
                where you had clicked to; this answers the question a reviewer
                opening a shared link actually has — which of the two builds am I
                looking at. Beside the home icon because that is the control that
                takes you back to the hub it names. */}
            <span style={hubLabelStyle}>{siteLabel ?? 'Design Hub'}</span>
          </span>
        )}
        {/* The "← Back" pill — from an explicit `back` prop (shows regardless of
            route, e.g. the landing's section → overview) or the session
            walkthrough (feature gateways). */}
        {backTarget && (
          <FeatureBackLink
            to={backTarget.to}
            label={backTarget.label}
            title={backTarget.title}
          />
        )}
        {(gatewayLinks || backTarget) && (
          <span
            aria-hidden
            className="cre-prototype-bar__rule"
            style={{
              width: 1,
              height: 16,
              background: 'rgba(255, 255, 255, 0.25)',
              flexShrink: 0,
            }}
          />
        )}
        {/* "Demo" show/hide toggle (Discoverability shell only) + the
            device-size preview toggle — kept as ONE flex child with a tight
            inner gap, positioned to the LEFT of the "UI/UX Prototype" label. */}
        {(demoToggle || leadTools || designToggle || deviceToggle) && (
          <span style={{ flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            {demoToggle}
            {leadTools}
            {/* The Design toggle was here, as a pill, until 2026-12-14. It is an
                icon at the right-hand end now, with the other tools. */}
          </span>
        )}
        {/* ⚠ THE "UI/UX PROTOTYPE" LABEL WAS HERE AND WENT — 2026-10-05, the
            direct ask, and it goes for the same reason as the section chip
            above it: the Hub label beside the home icon already names what this
            is, and more usefully, because it says WHICH hub. Two headings in
            one 40px strip, one of them constant on every route, was the bar
            spending its width telling a reviewer something they could see.

            ⚠ THE SURROUNDING NOTES STILL SAY "left of the UI/UX Prototype
            label" — several props and comments position themselves against it
            (the demo/design toggles, the device toggle). They are left as
            written because the ORDER they describe is unchanged; read it as
            "left of where that label was", which is still left of the quote. */}
        {/* ⚠ THE SECTION CHIP WAS HERE AND WENT — 2026-10-05. It read Demo /
            Research / Design & Dev off the current route
            (`prototypeSectionLabel`, removed with it — `noUnusedLocals` will
            not keep an unreferenced local, so the function is in git at this
            commit rather than parked here).
            The Hub label beside the home icon replaced it: a reviewer opening a
            shared link wants to know which BUILD they are on, and the chip
            answered a question about navigation they had just performed
            themselves. */}
        {/* The right-hand end: tools. `marginLeft: auto` is what the quote
            used to carry (the quote went on 2026-12-14, with the Compass
            rail; Archive row `prototype-bar-quote`). */}
        <span style={{ marginLeft: 'auto', flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          {/* The view picker: one icon and a menu, at this end with the
              other tools. */}
          {deviceToggle}
          {groundToggle}
          {sceneTrigger}
          {designToggle}
          {rubiTrigger}
          {walkTrigger}
          {resetControl}
          {(demoToggle || leadTools || designToggle || deviceToggle) && <PrototypeActionsMenu />}
        </span>
        {/* THE HIDDEN CORNER. The flag sheet's icon and the robot, both
            invisible until the corner is hovered or one is focused. The
            wrapper carries `cre-admin-tools` so one hover reveals both. */}
        {flagTrigger || adminTools ? (
          <span className="cre-admin-tools cre-hidden-corner">
            {flagTrigger}
            {adminTools}
          </span>
        ) : null}
      </div>
    </div>
  )
}

/**
 * Top-left house icon → gateway home (`/`). Always visible (unlike the
 * hover-revealed admin-tools robot it's modeled on), white on the dark
 * strip with a subtle hover tint. Clears any active walkthrough so the
 * reviewer lands home with a clean slate.
 */
/**
 * The prototype's own actions — moved here from the demo bar on 2026-10-05 and
 * sat to the RIGHT OF THE DEVICE TOGGLE, which is the ask and also the right
 * grouping: these three are about the PROTOTYPE (copy a link to this view, copy
 * a presentation link, open the Design Hub), where every control on the bars
 * below sets the learner's scenario.
 *
 * ⚠ RENDERS NOTHING UNTIL THE DEMO BAR PUBLISHES. `useDemoShareActions` is null
 * off the rebrand, so the kebab is simply absent on routes where there is no
 * captured state to share rather than being present and inert.
 */
function PrototypeActionsMenu() {
  const actions = useDemoShareActions()
  if (!actions) return null
  return (
    <RailTip tip="Share this view">
      <ActionMenu
        label="Share"
        triggerIcon={<Share2 size={15} aria-hidden />}
        triggerStyle={barIconBtnStyle}
        triggerHover={{ background: 'rgb(128 128 128 / 0.24)' }}
        items={[
          {
            id: 'share',
            label: 'Share Link',
            icon: <Share2 size={15} aria-hidden />,
            /* ⚠ THE TWO SHARE ROWS DIFFER BY ONE WORD AND BY A WHOLE AUDIENCE,
               which is why they now carry descriptions. This one keeps the
               prototype chrome: the recipient lands on the same view with the
               bars still there and can keep changing things. */
            description: 'This exact view, with the review bars. They can keep exploring.',
            onSelect: actions.copyLink,
          },
          {
            id: 'share-demo',
            label: 'Share Demo',
            icon: <BrowserWindow size={15} aria-hidden />,
            /* `?present=1` — the frame, no bars. Written as what the RECIPIENT
               sees rather than as the param, because the person choosing between
               these two rows is choosing an audience, not a URL. */
            description: 'The same view full-screen, no bars. For showing, not exploring.',
            onSelect: actions.copyDemoLink,
          },
          /* ⚠ "GO TO DESIGN HUB" WAS THE THIRD ROW AND WENT ON 2026-12-14.
             Jillienne: "remove the Go to Design Hub link, no longer needed."
             It opened the production Hub in a new tab. The way back to the
             Hub from the product is the robot's double-click (`HubExitRobot`),
             and a stakeholder is not offered one. With it gone every row is a
             share link, so the trigger is the Share icon and not a kebab. */
        ]}
      />
    </RailTip>
  )
}

/* The bar's own icon-button box — 32, matching the home icon and the device
   toggle's buttons beside it rather than the 38 the DEMO bar's cluster uses.
   Two different bars, two different scales; what matters is that each cluster
   is internally consistent. */
const barIconBtnStyle = {
  width: 32,
  height: 32,
  padding: 0,
  borderRadius: 'var(--radius-pill)',
  background: 'transparent',
  border: 'none',
  color: 'var(--color-neutral-50)',
  transition: 'background 120ms ease',
} as const

/* The Hub label beside the home icon. Deliberately NOT the chip's pill: the
   chip was a status badge about where you had navigated, this is a name for the
   place, so it reads as a wordmark next to the control that goes there. Same
   13px uppercase heading as "UI/UX Prototype" for that reason. */
const hubLabelStyle = {
  fontFamily: 'var(--font-heading)',
  fontSize: 13,
  fontWeight: 700,
  letterSpacing: '0.04em',
  textTransform: 'uppercase' as const,
  whiteSpace: 'nowrap' as const,
  flexShrink: 0,
  color: 'var(--color-neutral-50)',
}

function PrototypeHomeIcon() {
  return (
    <Link
      to="/"
      onClick={() => clearPrototypeWalkthrough()}
      aria-label="Hub home"
      title="Hub home"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 32,
        height: 32,
        borderRadius: 'var(--radius-pill)',
        background: 'transparent',
        color: 'var(--color-neutral-50)',
        flexShrink: 0,
        transition: 'background 120ms ease',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = 'rgb(128 128 128 / 0.24)'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = 'transparent'
      }}
    >
      <House size={18} aria-hidden />
    </Link>
  )
}

/**
 * "← Back" pill in the prototype bar. Used both mid-walkthrough (back to
 * the originating feature gateway) and by sub-pages like the dev-handoff
 * detail (back to its feature). White-outline pill, brightens on hover.
 */
function FeatureBackLink({
  to,
  label,
  title,
}: {
  to: string
  label: string
  title?: string
}) {
  return (
    <Link
      to={to}
      aria-label={title ?? label}
      title={title ?? label}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '5px 12px',
        borderRadius: 'var(--radius-pill)',
        border: '1px solid rgba(255, 255, 255, 0.3)',
        background: 'transparent',
        color: 'var(--color-neutral-50)',
        fontFamily: 'var(--font-body)',
        fontSize: 13,
        fontWeight: 600,
        textDecoration: 'none',
        whiteSpace: 'nowrap',
        flexShrink: 0,
        transition: 'border-color 120ms ease, background 120ms ease',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.7)'
        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.3)'
        e.currentTarget.style.background = 'transparent'
      }}
    >
      <ArrowLeft size={14} aria-hidden />
      {label}
    </Link>
  )
}
