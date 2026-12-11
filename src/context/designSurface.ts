import { createContext, useContext, useEffect } from 'react'

/**
 * WHICH SURFACE OF THE PRODUCT IS ON SCREEN — 2026-10-16, so the Design
 * controls bar can carry a different set of controls inside Compass than on
 * Home.
 *
 * ⚠ WHY A CONTEXT AND NOT `?section=`. The bar resolves everything else it
 * shows from the URL — `?version=`, `?demo=1` — and the obvious move was to
 * read a section param here too. There isn't one. Compass is entered through
 * the launcher (`PlatformShell`: `launcherOpen && launcherStyle === 'compass'`)
 * and its own page (Overview / Learn / Study planner) is `useState` inside
 * `CompassLearningPage`. Neither reaches the address bar, so the bar could not
 * see Compass at all, let alone which page of it. Lifting both into the URL
 * would change how the product navigates — deep links, back-button behaviour,
 * the tests around both — to serve a control bar. This does not touch
 * navigation: the surface publishes what it is, and the bar reads it.
 *
 * ⚠ IT IS A HINT FOR CHROME, NOT ROUTING STATE. Nothing about what renders
 * depends on this. A surface that forgets to declare itself leaves the value
 * null, and `designControlsFor` then shows a flag wherever `versions` already
 * put it — exactly what every control did before this existed. The failure
 * mode is the old behaviour, not a blank bar.
 *
 * ⚠ A PLAIN `.ts` MODULE, and the provider lives next door in
 * `DesignSurfaceProvider.tsx`. Hooks and a component in one file trip
 * react-refresh's "only export components", the same rule that pushed
 * `HYBRID_COMPASS_PAGES` out of `CompassCoursePlayer.tsx`.
 */
export type DesignSurfaceId =
  /* ⚠ THE DASHBOARD'S OWN PAGES — 2026-12-02, Jillienne: "the design controls
     … should be showing based on the page the user is currently on. The Home
     page should never be showing the Courses card toggles, or the Certs &
     Transcripts rows."

     The rule was never broken; it had only ever been taught about Compass,
     the invite flow and Atlas Admin. Home, My Courses and Certificates &
     Transcript declared NOTHING, so all three read as "no surface" and every
     control naming none showed on all of them — which, once the Certificates
     and My Courses work landed, was nine page-specific controls on every
     learner page.

     ⚠ DECLARED BY THE SHELL, not by three pages. `PlatformShell` already
     resolves which section is on screen (`active`), so one hook there says
     what the surface is and changes it on navigation. Declaring from each
     page would be three effects racing the shell's, and the certificates
     page has two routes into it.

     ⚠ AND IT STANDS DOWN FOR COMPASS. The launcher opens Compass INSIDE the
     shell while the section is still `dashboard`, and Compass's own pages
     declare their surfaces deeper in the tree. Two declarations for one
     context is a fight nobody wins — the deeper one would clear the value on
     unmount and leave Home with no controls at all — so the shell declares
     null while the launcher is up. */
  | 'atlas:home'
  | 'atlas:courses'
  /* Both routes into the page — the nav row's `?section=certificates` and the
     profile dropdown's `?section=transcripts` — are one surface, because they
     render one body and a reviewer cannot tell which door they came through. */
  | 'atlas:transcripts'
  /* The Notifications page (the bell's View all) — 2026-12-08, Afsana, so
     the survey's Survey style control follows E's row there. */
  | 'atlas:notifications'
  /* The lesson itself (`CompassSessionPage`), mounted from `PlatformShell`
     rather than through `CompassLearningPage` — it is where Rubi's rail
     lives, so it declares itself separately from the pages around it. */
  | 'compass:session'
  | 'compass:overview'
  | 'compass:course'
  | 'compass:study-planner'
  | 'compass:progress'
  /* THE WORKSPACE — 2026-11-04, from Anjani's v4. Its own surface rather than
     a corner of `compass:course`, because it carries six design controls of
     its own and they are about the workspace's shape, not the course's: the
     layouts, the home views, the fill level, the session arrangement, the
     Rubi reply shape and the device frame. Scoped here, none of those six
     reach the Learn page, which renders no workspace at all. */
  | 'compass:workspace'
  /* JEFF'S COMPASS MVP — 2026-11-09. One surface for all thirteen of his
     pages rather than one per page, because the control that matters on it is
     the same everywhere: which version of Compass am I looking at. His rail is
     what moves between his pages, and a reviewer switching back expects the
     dropdown to still be on the bar wherever in his MVP they got to. */
  | 'compass:jeff-mvp'
  /* THE REFINED COMPASS — 2026-11-09. Jeff's shell with the Readiness page
     rebuilt against the research. Its own surface rather than his, so the
     Design bar names what is on screen — the bar's label is how a reviewer
     tells the three versions apart now that the pages carry no badge. */
  | 'compass:refined'
  /* ⚠ TWO OF REFINED'S PAGES DECLARE THEMSELVES — 2026-11-14, Jillienne:
     "can we only show the design tools for the actual page they should be
     on". Refined was one surface for all thirteen pages, so the Overview's
     three card arrangements rode along on Your Course where they draw
     nothing, and Your Course's five list controls rode along on the
     Overview. The same argument `compass:workspace` was split out on: a
     control about a page's shape belongs on that page.

     ⚠ ONLY THE TWO THAT CARRY CONTROLS OF THEIR OWN. The other eleven pages
     stay on `compass:refined`, which is also where the version switch lives
     — a reviewer has to be able to leave Refined from wherever they got to,
     so that one control names all three ids. */
  | 'compass:refined:overview'
  | 'compass:refined:learn'
  /* ⚠ THE INVITE & PURCHASE FLOW — 2026-10-22, Jillienne: "these design
     controls should not show when the Start is set to Invite & Checkout, they
     should display for Atlas."

     ⚠ DECLARED FROM THE ROUTE, unlike every Compass surface above. Compass
     needs a context because it is entered through a launcher and its page is
     `useState` — neither reaches the address bar. The invite flow DOES: every
     screen of it lives under `/end-to-end-demo`, and `isInviteFlowPath`
     already says so. It still goes through this context rather than a second
     route-matching field on the flag, because what matters is not how a
     surface is recognised but that `designControlsFor` treats every surface
     the same way — exclusive in BOTH directions. A parallel mechanism that was
     exclusive one way is what let Atlas's Brand, Affidavit, Long title and
     Readiness ride along on a checkout screen. */
  | 'invite'
  /* Atlas Admin (`/atlas-admin/*`, feat/atlas-admin) — the whole app is one
     surface, so the bar carries its own controls there and none of the
     dashboard's (Brand, Affidavit, Pace standing …), which draw nothing on
     an admin page. */
  | 'atlas-admin'
  /* INVITE FLOW V3, by model type — 2026-10-30. The same route as `invite`,
     declared instead of it while V3 is selected, so V3's model and flow
     controls show and V1/V2's flow control does not. One surface per model is
     what lets the bar show only that model's flows (`inviteFlowsV3.ts`). */
  | 'invite:v3-b2b'
  /* …and B2B's Direct Email flow, which adds the Email belongs to control
     (2026-11-04). */
  | 'invite:v3-b2b-direct-email'
  | 'invite:v3-b2c'
  /* …and B2C's signed-in OCD flow, which adds its cart and email controls
     (2026-11-02). */
  | 'invite:v3-b2c-signed-in'
  /* …and B2C's Log In flow, which adds Account found in (2026-11-20). */
  | 'invite:v3-b2c-log-in'

export type DesignSurfaceCtx = {
  surface: DesignSurfaceId | null
  setSurface: (id: DesignSurfaceId | null) => void
}

export const DesignSurfaceContext = createContext<DesignSurfaceCtx>({
  surface: null,
  setSurface: () => {},
})

/** What the bar reads. */
export function useDesignSurface(): DesignSurfaceId | null {
  return useContext(DesignSurfaceContext).surface
}

/**
 * What a surface calls to say what it is.
 *
 * ⚠ IT CLEARS ITSELF ON UNMOUNT, and that is the whole reason this is an
 * effect rather than a render-time set. Leaving Compass unmounts the page
 * without telling anyone, and a stale `compass:study-planner` would leave the
 * planner's controls sitting on Home — the exact noise this was added to
 * remove, just moved somewhere harder to spot.
 */
export function useDeclareDesignSurface(id: DesignSurfaceId | null) {
  const { setSurface } = useContext(DesignSurfaceContext)
  useEffect(() => {
    setSurface(id)
    return () => setSurface(null)
  }, [id, setSurface])
}

/**
 * What the Design bar calls the surface, in place of the dashboard version.
 *
 * ⚠ THE VERSION TAG WAS LYING BY OMISSION ON COMPASS — 2026-10-16. The bar
 * states what it is scoped to so a designer knows why the controls changed,
 * and on Compass it read "End-to-End Demo", because the Compass row opens
 * `?section=compass` with no `?version=` and that resolves to the default,
 * which is Eric's. True, and useless: the controls on Compass are scoped by
 * SURFACE, not by that version, and naming his made Anjani's pages look like
 * his. Name the thing actually doing the scoping.
 */
export const DESIGN_SURFACE_LABELS: Record<DesignSurfaceId, string> = {
  'atlas:home': 'Home',
  'atlas:courses': 'My Courses',
  'atlas:transcripts': 'Certificates & Transcript',
  'atlas:notifications': 'Notifications',
  'compass:session': 'Compass · Session',
  'compass:overview': 'Compass · Overview',
  'compass:course': 'Compass · Learn',
  'compass:study-planner': 'Compass · Study planner',
  'compass:progress': 'Compass · Progress',
  'compass:workspace': 'Compass · Workspace',
  'compass:jeff-mvp': 'Compass · Jeff’s MVP',
  'compass:refined': 'Compass · Refined',
  'compass:refined:overview': 'Compass · Refined · Overview',
  'compass:refined:learn': 'Compass · Refined · Course',
  invite: 'Invite & Checkout',
  'atlas-admin': 'Atlas Admin',
  'invite:v3-b2b': 'Invite Flow V3 · B2B2C',
  'invite:v3-b2b-direct-email': 'Invite Flow V3 · B2B2C',
  'invite:v3-b2c': 'Invite Flow V3 · B2C',
  'invite:v3-b2c-signed-in': 'Invite Flow V3 · B2C',
  'invite:v3-b2c-log-in': 'Invite Flow V3 · B2C',
}
