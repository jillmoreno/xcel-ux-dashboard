import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import type { ReactElement } from 'react'
import { AppLayout } from '@/components/layout/AppLayout'
import { UxDashboardPage } from '@/pages/UxDashboardPage'
import { PrototypeFeaturePage } from '@/pages/PrototypeFeaturePage'
import { PrototypeHandoffDetailPage } from '@/pages/PrototypeHandoffDetailPage'
import { ResearchRationalePage } from '@/pages/ResearchRationalePage'
import { PrdsPage } from '@/pages/PrdsPage'
import { ComponentReviewPage } from '@/pages/ComponentReviewPage'
import { VariantDeckPage } from '@/pages/VariantDeckPage'
import { AtlasHeaderPreviewPage } from '@/pages/AtlasHeaderPreviewPage'
import { ComparePage } from '@/pages/ComparePage'
import { InviteV3StartPage } from '@/pages/InviteV3StartPage'
import {
  XcelKeycloakLogInPage,
  XcelLogInAccountPage,
  XcelLogInPartnerCodePage,
  XcelOcdExistingLogInPage,
  XcelOcdLogInPage,
} from '@/pages/XcelLogInPages'
import { ResetPasswordPageV3 } from '@/pages/ResetPasswordPageV3'
import { AccountPanelsReviewPage } from '@/pages/AccountPanelsReviewPage'
/* THE INVITE FLOW IS VERSIONED SINCE 2026-10-22, so these four routes name a
   SWITCH rather than a page — each picks V1's page or its V2 fork from the
   `invite-flow-version` flag. The paths, and everything that depends on them,
   are unchanged. See `InviteFlowRoutes.tsx` and `inviteFlowVersions.ts`.
   The QR code joined them with V3 (2026-10-30). */
import {
  QrInviteRoute,
  InviteEmailRoute,
  InvitedProductDetailRoute,
  InvitedCheckoutRoute,
  InvitedConfirmationRoute,
} from '@/pages/InviteFlowRoutes'
/* THE GUEST JOURNEY STARTS ON THE PUBLIC SITE (2026-10-22) — two screens ahead
   of Invited Product Detail: xcelsolutions.com's course finder, then the
   packages a (state, line of authority) pair resolves to. Under the same
   `/end-to-end-demo` prefix so the demo bars, the version pin and
   `isInviteFlowPath` all keep working unchanged. */
import { TwoPackageProductDetailPage } from '@/pages/TwoPackageProductDetailPage'
import { XcelFindCoursePage } from '@/pages/XcelFindCoursePage'
import { XcelPackagesPage } from '@/pages/XcelPackagesPage'
import { XcelCartPage } from '@/pages/XcelCartPage'
import { XcelPartnerCodePage } from '@/pages/XcelPartnerCodePage'
import { XcelOrderConfirmationPage } from '@/pages/XcelOrderConfirmationPage'
import { XcelActivationEmailPage } from '@/pages/XcelActivationEmailPage'
import { AtlasAdminApp } from '@/pages/atlasAdmin/AtlasAdminApp'
import { DashboardPage } from '@/pages/DashboardPage'
import { DashboardRebrandPage } from '@/pages/DashboardRebrandPage'
import { RecommendedCardABComparePage } from '@/pages/RecommendedCardABComparePage'
import { OnboardingFlowPage } from '@/pages/OnboardingFlowPage'
import { CatalogPage } from '@/pages/CatalogPage'
import { LearningPathPage } from '@/pages/LearningPathPage'
import { MyCoursesPage } from '@/pages/MyCoursesPage'
import { CertificatesPage } from '@/pages/CertificatesPage'
import { MyPodcastsPage } from '@/pages/MyPodcastsPage'
import { MembershipLandingPage } from '@/pages/MembershipLandingPage'
import { LearningRecapPage } from '@/pages/LearningRecapPage'
import { PassportProductPage } from '@/pages/PassportProductPage'
import { CourseDetailPage } from '@/pages/CourseDetailPage'
import { ResourceDetailPage } from '@/pages/ResourceDetailPage'
import { ResourceUpdatesPage } from '@/pages/ResourceUpdatesPage'
import { AchievementsPage } from '@/pages/AchievementsPage'
import { PlaceholderPage } from '@/pages/PlaceholderPage'
import { PrintViewPage } from '@/pages/PrintViewPage'
import { TranscriptPrintPage } from '@/pages/TranscriptPrintPage'
import { CertificatePrintPage } from '@/pages/CertificatePrintPage'
import { PrelicensingTranscriptPrintPage } from '@/pages/PrelicensingTranscriptPrintPage'
import { useFeatureFlag } from '@/context/FeatureFlagContext'
import { useAccount, supportsMembership } from '@/context/AccountContext'
import {
  GIFT_RECIPIENTS_DEMO_BRAND,
  supportsGiftRecipients,
} from '@/data/giftRecipientsFixtures'
import { recCardEnvTarget, recCardTestPath } from '@/data/recCardTest'
import { demoEnvTarget } from '@/data/demoPin'
import { isTestingGateway } from '@/data/gatewayMode'

/**
 * On the PUBLIC Netlify project (`VITE_GATEWAY_MODE=public`) the gated
 * sections are not locked, they are absent — and a route that opens one of
 * their rows has to be absent too, or the nav hides what a pasted URL still
 * reaches. Wraps `/prototype/:featureId` and its handoff detail: a row that is
 * not in Demo redirects home. On the full build it renders the page unchanged.
 *
 * `/research-rationale` and `/prds` redirect into the gateway shell, and the product app's own routes
 * (`/dashboard-rebrand` and the ~28 under `AppLayout`) are untouched — the Demo
 * row opens the product, and the product links between its own routes.
 */
/**
 * THE USER-TEST BUILD HAS NO GATEWAY AT ALL — 2026-09-23. Every one of its
 * routes lands in the product instead.
 *
 * ⚠ `replace`, so the gateway is not in the participant's history either. A
 * Back button that walks them into a project list is the same disclosure as a
 * link to one, arriving by a different door.
 */
function TestingGate({ children }: { children: ReactElement }) {
  if (isTestingGateway()) return <Navigate to="/dashboard-rebrand" replace />
  return children
}

/* `PublicGate` and `GatedPrototypeRoute` stood here until 2026-10-15: on the
   public build a gated feature's gateway redirected home. The public build is
   retired (see `gatewayMode.ts`), so a feature route is gated by the testing
   build alone, like every other gateway route. */

/**
 * Gates the classic `/dashboard` route behind the `dashboard-tab` flag (OFF by
 * default). While the flag is off the Dashboard tab is hidden from the top nav
 * and the route redirects to the Learning Path page — the learner must turn the
 * flag on (from the Learning Path Feature Flag panel) to reach the dashboard.
 */
function DashboardRoute() {
  /* ⚠ `dashboard-tab` WAS A FLAG, retired 2026-10-05 with the Learning Path
     flag page. Its committed default was OFF, so this redirect is what the
     product already did for everyone — retiring it makes today's behaviour
     permanent rather than changing it.

     ⚠ `DashboardPage` IS NOT DELETED, and the branch is kept as a constant so
     restoring is one edit here plus one in `Header`. See ARCHIVED_ITEMS. */
  const showDashboard = false
  return showDashboard ? <DashboardPage /> : <Navigate to="/my-learning/path" replace />
}

/**
 * Gift Recipients lives INSIDE the Dashboard Rebrand shell (`?section=
 * gift-recipients`) — the shell's left rail is the navigation and it owns the
 * section title, same as Profile. This classic account route only redirects
 * there, so the page never renders with the old top nav + account sub-nav.
 *
 * Still gated by the `gift-recipients` flag (ON by default): with the flag off
 * the account dropdown drops the row and this route falls back to Purchases, so
 * the feature can be turned off whole. Brand support is handled INSIDE the
 * panel — a brand with no purchase-for-others data renders the section's empty
 * state rather than redirecting, so a reviewer switching brands mid-demo sees
 * why it's blank.
 */
/**
 * The classic `/membership` page assumes the brand sells one. XCEL does not
 * (`supportsMembership`), so the route redirects into the rebrand shell rather
 * than opening a plan comparison for a product that doesn't exist. Paired with
 * the rail item + the `?section=membership` fallback in `PlatformShell` — all
 * three routes into the page have to be closed, not just the visible one.
 */
function MembershipRoute() {
  const { brand } = useAccount()
  if (!supportsMembership(brand)) return <Navigate to="/dashboard-rebrand" replace />
  return <MembershipLandingPage />
}

function GiftRecipientsRoute() {
  const enabled = useFeatureFlag('gift-recipients').enabled
  const { brand } = useAccount()
  if (!enabled) return <Navigate to="/account/purchases" replace />
  // Carry `?brand=` so the shell skips its default Elite seed — otherwise this
  // STC-only section would always open on the empty state. Keeps the ACTIVE
  // brand when it has records; falls back to the brand that does.
  const target = supportsGiftRecipients(brand) ? brand : GIFT_RECIPIENTS_DEMO_BRAND
  return (
    <Navigate to={`/dashboard-rebrand?section=gift-recipients&brand=${target}`} replace />
  )
}

export default function App() {
  // Recommended Card A/B single-arm test builds: a Netlify project that sets the
  // VITE_REC_CARD_ARM env var is pinned to that arm, so a bare visit to its root
  // auto-lands on the arm's NON-MEMBER Home (chrome hidden) — the clean single URL
  // "just works". Only the ROOT is intercepted — deep links pass through. The
  // main site sets no such var, so it's unaffected. Rendered as a synchronous
  // <Navigate> so there's no flash of the prototype landing before the redirect.
  const { pathname } = useLocation()
  const armPin = recCardEnvTarget()
  if (armPin && pathname === '/') {
    return <Navigate to={recCardTestPath(armPin.variant, armPin.membership)} replace />
  }
  // Env-var DEMO pin: a Netlify project that sets VITE_DEMO_TARGET pins its ROOT
  // to a specific Share Demo view (the black-background Demo frame). Same rules
  // as the arm pin — root only, deep links pass through, main site unaffected.
  const demoPin = demoEnvTarget()
  if (demoPin && pathname === '/') {
    return <Navigate to={demoPin} replace />
  }
  return (
    <Routes>
      {/* Print views sit outside AppLayout so the new tab opens with
          no header / nav chrome — acts as a PDF-style viewer that
          hands off to the browser's Print → Save-as-PDF dialog. */}
      <Route path="/print/study-calendar" element={<PrintViewPage />} />
      {/* The printed transcript (2026-11-02) — both of the Transcripts page's
          actions open it. Outside AppLayout for the same reason as above. */}
      <Route path="/print/transcript" element={<TranscriptPrintPage />} />
      {/* The certificate's print view (2026-11-30) — what View Certificate on a transcript row opens. Outside AppLayout for
          the same reason. */}
      <Route path="/print/certificate/:id" element={<CertificatePrintPage />} />
      {/* The pre-licensing transcript's print view (2026-12-01) — what Download Transcript under the PRD page's count opens.
          Outside AppLayout for the same reason. */}
      <Route path="/print/transcript/prelicensing" element={<PrelicensingTranscriptPrintPage />} />
      {/* Prototype gateway also sits outside AppLayout so it reads as a
          distinct landing surface (no platform header). `/` is the front
          door; each guided feature gets its own curated page list. */}
      <Route path="/" element={<TestingGate><UxDashboardPage /></TestingGate>} />
      <Route
        path="/prototype/:featureId"
        element={
          <TestingGate>
            <PrototypeFeaturePage />
          </TestingGate>
        }
      />
      {/* The exploration's own route, kept so links already shared still work.
            It renders the same page as "/". */}
        <Route path="/ux-dashboard" element={<TestingGate><UxDashboardPage /></TestingGate>} />
        <Route path="/research-rationale" element={<TestingGate><ResearchRationalePage /></TestingGate>} />
      {/* `/qa-notes` (→ `?section=qa-notes`), `/links` (→ `?section=links`) and
          the retired-link screen `/prototype-unavailable[/:featureId]`
          (2026-11-17) stood here until 2026-11-21 — their sections went with
          the advanced Hub (`qa-notes-section`, `resources-section`,
          `prototypes-section` in `archivedItems.ts`; the pages are on
          `hub-advanced`). `/prds` redirects into the gateway shell, which owns
          the section chrome — see the note at the top of the page. */}
      <Route path="/prds" element={<TestingGate><PrdsPage /></TestingGate>} />
      {/* One component, every variant, stacked — the page a Refinement row
          points at when a designer wants the team to review ONE widget rather
          than their whole branch. Takes its entire definition from the URL, so
          it needs no per-component code. See `ComponentReviewPage`. */}
      <Route path="/review" element={<TestingGate><ComponentReviewPage /></TestingGate>} />
      {/* The V3 invite flow on its own — the link a Jira ticket carries
          (2026-11-17, Afsana). One Start per flow, no Hub or demo chrome, and
          the walk stops at Setting up your account. See `InviteV3StartPage`. */}
      <Route path="/invite-v3" element={<TestingGate><InviteV3StartPage /></TestingGate>} />
      {/* Variants & Copy decks — every state of a model, on every surface it
          feeds, with the exact strings it produces (carried from the Common
          LMS hub 2026-10-26; no deck is registered here yet). The one handoff
          surface aimed at stakeholders. */}
      <Route path="/variants/:deckId" element={<TestingGate><VariantDeckPage /></TestingGate>} />
      {/* One surface, two versions, widget by widget — each block drawn by the
          real component, side by side or stacked, with every variant on a
          switch and a note under each row (2026-11-16). Decks are listed in
          `src/data/compareDecks.ts`; the Readiness one is the first. */}
      <Route path="/compare/:compareId" element={<TestingGate><ComparePage /></TestingGate>} />
      {/* The Atlas header on its own, not wired into the shell. See `AtlasHeader`. */}
      <Route path="/atlas-header-preview" element={<TestingGate><AtlasHeaderPreviewPage /></TestingGate>} />
      {/* Update Password and Update Email Address on their own, for the dev
          team (2026-11-19) — `/invite-v3`'s pattern. See `AccountPanelsReviewPage`. */}
      <Route path="/account-panels" element={<TestingGate><AccountPanelsReviewPage /></TestingGate>} />
      {/* The End-to-End Demo's first page, before its dashboard: blank under the
          partner header. "Invited Product Detail" — see `InvitedProductDetailPage`. */}
      {/* Under the app's providers and prototype chrome — the demo and design
          bars — but not its Header: the pages draw their own (`bare`). */}
      <Route element={<AppLayout bare />}>
        {/* ⚠ THE FLOW STARTS ONE STEP EARLIER NOW (2026-10-19, Jillienne:
            "we need to add a page to the first part of the Invite flow that
            shows the email the user is starting from"). `/end-to-end-demo`
            itself is UNCHANGED and still the Product Detail page — the email
            is a page before it, not a new front door, so every link, every
            `?ff=` pin and the Prototypes row all still land where they did.
            See `InviteEmailPage`. */}
        {/* The public site a GUEST starts on, before any of the invited
            flow's pages. See `XcelFindCoursePage`. */}
        {/* THE QR / SOCIAL ARM'S FIRST SCREEN — the partner's share card
            (2026-10-23). `entryPathFor('qr-social')` points here. */}
        <Route path="/end-to-end-demo/qr" element={<TestingGate><QrInviteRoute /></TestingGate>} />
        <Route path="/end-to-end-demo/find" element={<TestingGate><XcelFindCoursePage /></TestingGate>} />
        <Route path="/end-to-end-demo/packages" element={<TestingGate><XcelPackagesPage /></TestingGate>} />
        {/* …and the cart, which is where the guest journey leaves the
            marketing site for the flow's own checkout. */}
        <Route path="/end-to-end-demo/cart" element={<TestingGate><XcelCartPage /></TestingGate>} />
        {/* "Do you have a Partner Code?" as its own step — the `page` arm of
            the `partner-code-ask` toggle. The `modal` arm draws the same
            question over the checkout instead. */}
        <Route path="/end-to-end-demo/partner-code" element={<TestingGate><XcelPartnerCodePage /></TestingGate>} />
        {/* The public site's order confirmation — the GUEST journey's ending.
            The invited flows end on Confirmation & Password instead; see
            `XcelOrderConfirmationPage` for why they are two pages. */}
        <Route path="/end-to-end-demo/order-confirmation" element={<TestingGate><XcelOrderConfirmationPage /></TestingGate>} />
        {/* The activation email the split confirmation sends the learner to —
            its link is what brings them back able to sign in. */}
        <Route path="/end-to-end-demo/activation-email" element={<TestingGate><XcelActivationEmailPage /></TestingGate>} />
        <Route path="/end-to-end-demo/email" element={<TestingGate><InviteEmailRoute /></TestingGate>} />
        <Route path="/end-to-end-demo" element={<TestingGate><InvitedProductDetailRoute /></TestingGate>} />
        {/* THE TWO-PACKAGE PDP (2026-10-27, feat/pdp-multi-product) — Standard and Premier on one page; a sibling of
            Invited Product Detail, not one of the versioned invite-flow switches. See `TwoPackageProductDetailPage`. */}
        <Route path="/end-to-end-demo/two-package" element={<TestingGate><TwoPackageProductDetailPage /></TestingGate>} />
        {/* …and its checkout, which Purchase Now opens. See `InvitedCheckoutPage`. */}
        <Route path="/end-to-end-demo/checkout" element={<TestingGate><InvitedCheckoutRoute /></TestingGate>} />
        {/* …then Confirmation & Password, which Place your order opens. */}
        <Route path="/end-to-end-demo/confirmation" element={<TestingGate><InvitedConfirmationRoute /></TestingGate>} />
        {/* ATLAS ADMIN (2026-10-19, feat/atlas-admin) — the admin app rebuilt
            from colibri-b2b.vercel.app, its own sidebar and header inside the
            demo chrome, behind the `atlas-admin` flag. See `AtlasAdminApp`. */}
        <Route path="/atlas-admin/*" element={<TestingGate><AtlasAdminApp /></TestingGate>} />
        {/* …and Reset your password, the page the reset email's link opens in a
            new tab — not a step of the checkout's modal (2026-11-19, Afsana). */}
        <Route path="/end-to-end-demo/reset-password" element={<TestingGate><ResetPasswordPageV3 /></TestingGate>} />
        {/* …and V3's Log In flow (2026-11-20, Afsana — PRD 5.7): the header's
            Log In, the live site's two questions, then OCD's log-in page asking
            for the email alone, and Keycloak's when it knows it. See
            `XcelLogInPages`. */}
        <Route path="/end-to-end-demo/log-in" element={<TestingGate><XcelLogInPartnerCodePage /></TestingGate>} />
        <Route path="/end-to-end-demo/log-in/account" element={<TestingGate><XcelLogInAccountPage /></TestingGate>} />
        <Route path="/end-to-end-demo/log-in/sign-in" element={<TestingGate><XcelOcdLogInPage /></TestingGate>} />
        <Route path="/end-to-end-demo/log-in/keycloak" element={<TestingGate><XcelKeycloakLogInPage /></TestingGate>} />
        <Route path="/end-to-end-demo/log-in/ocd" element={<TestingGate><XcelOcdExistingLogInPage /></TestingGate>} />
      </Route>
      <Route
        path="/prototype/:featureId/handoff/:componentId"
        element={
          <TestingGate>
            <PrototypeHandoffDetailPage />
          </TestingGate>
        }
      />
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<DashboardRoute />} />
        {/* Rebranded dashboard — the left-nav shell, opened from the
            "Dashboard Rebrand" tile on the prototype home. */}
        <Route path="/dashboard-rebrand" element={<DashboardRebrandPage />} />
        {/* Recommended Card A/B — the Home band card-style compare page (CRE). */}
        <Route path="/recommended-card-ab" element={<RecommendedCardABComparePage />} />
        {/* Standalone Onboarding Flow — the new-user setup wizard extracted from
            Dashboard Discoverability into its own explorable section. */}
        <Route path="/onboarding-flow" element={<OnboardingFlowPage />} />
        {/* Standalone Learning Resources Updates demo — resource viewer with the
            new combined right rail (attachments + suggested topics). Not the
            rebrand shell; a focused page reached from its prototype tile. */}
        <Route path="/resource-updates" element={<ResourceUpdatesPage />} />
        <Route path="/catalog" element={<CatalogPage />} />
        <Route path="/my-learning/path" element={<LearningPathPage />} />
        <Route path="/my-learning/courses" element={<MyCoursesPage />} />
        <Route path="/my-learning/certificates" element={<CertificatesPage />} />
        <Route path="/my-learning/podcasts" element={<MyPodcastsPage />} />
        <Route path="/membership" element={<MembershipRoute />} />
        <Route path="/membership/recap" element={<LearningRecapPage />} />
        <Route path="/membership/passport/:productId" element={<PassportProductPage />} />
        <Route path="/membership/plans" element={<PlaceholderPage title="Membership Plans" />} />
        <Route path="/membership/benefits" element={<PlaceholderPage title="Membership Benefits" />} />
        {/* Profile lives inside the Dashboard Rebrand left-nav shell (reached
            from the top-right account dropdown). The classic account route
            redirects into the shell so it never renders with the top nav. */}
        <Route
          path="/account/profile"
          element={<Navigate to="/dashboard-rebrand?section=profile" replace />}
        />
        <Route path="/account/achievements" element={<AchievementsPage />} />
        {/* The rest of the account area also lives in the shell now, so each
            classic route redirects to its section — one canonical URL per
            section, and a shared link never opens the top-nav layout. They were
            PlaceholderPages outside the shell, which is why the account sub-nav
            had nowhere to point. */}
        <Route
          path="/account/notifications"
          element={<Navigate to="/dashboard-rebrand?section=notifications" replace />}
        />
        {/* ARCHIVED 2026-09-30 — `/account/licenses` redirected to
            `?section=licenses` here, and `/account/payment-methods` to
            `?section=payment-methods` below Transcripts. Both sections are
            archived; the routes went with them, so the paths now fall through
            to the `*` Not Found route. See `account-licenses-section` /
            `account-payment-methods-section` in archivedItems.ts. */}
        <Route
          path="/account/transcripts"
          element={<Navigate to="/dashboard-rebrand?section=transcripts" replace />}
        />
        <Route
          path="/account/purchases"
          element={<Navigate to="/dashboard-rebrand?section=purchases" replace />}
        />
        <Route path="/account/gift-recipients" element={<GiftRecipientsRoute />} />
        <Route path="/account/career-opportunities" element={<PlaceholderPage title="Career Opportunities" />} />
        <Route path="/account/tutoring" element={<PlaceholderPage title="Tutoring" />} />
        <Route path="/courses/:id" element={<CourseDetailPage />} />
        <Route path="/resources/:id" element={<ResourceDetailPage />} />
        <Route path="*" element={<PlaceholderPage title="Not Found" />} />
      </Route>
    </Routes>
  )
}
