import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from 'react'
import { ATLAS_SKIN_PARAM, ATLAS_SKINS, atlasSkinFor } from './atlasBrandSkin'
import { ATLAS_FONT_PARAM, ATLAS_FONTS, atlasFontFor, atlasFontHref } from './atlasFontSets'
import { useSearchParams } from 'react-router-dom'
import { useAccount, supportsMembership, type Brand } from '@/context/AccountContext'
import {
  defaultDiscoverabilityVersionFor,
  resolveDashboardVersion,
  isAtlasCompassNavVersion,
  isE2ELikeVersion,
  isEricAtlasWhiteLike,
  isHybridVersion,
  type DashboardLayout,
} from '@/data/dashboardVersions'
import { SectionContent } from '@/components/membership/v7/MembershipV7'
import { ArrowLeft } from '@/icons'
import { ResourceDetailPage } from '@/pages/ResourceDetailPage'
import { CourseLauncherProvider, useCourseLauncher } from './CourseLauncherContext'
import { ResourceLauncherProvider, useResourceLauncher } from './ResourceLauncherContext'
import { CatalogPage } from '@/pages/CatalogPage'
import { MyCoursesPage } from '@/pages/MyCoursesPage'
import { AtlasAccountLinksCard, AtlasJourneyLinksCard, QUICK_LINKS_W } from '@/components/compass/AtlasJourneyLinksCard'
import { useAtlasAccountPages } from '@/components/account/useAtlasAccountPages'
import { AtlasCourseCardFigmaV2 } from '@/components/compass/AtlasCourseCardFigmaV2'
import { AtlasCourseCardFigmaV4 } from '@/components/compass/AtlasCourseCardFigmaV4'
import { RESOURCE_UPSELL_COURSE } from '@/components/compass/AtlasResourceUpsell'
import {
  ATLAS_COURSE_CARD_W,
  ATLAS_MY_COURSES,
  ATLAS_MY_COURSES_ACCESS_ENDED,
  ATLAS_MY_COURSES_ASIDE_W,
  ATLAS_MY_COURSES_WIDTH,
  ATLAS_HOME_COURSE_PARAM,
  atlasCoursesFor,
  CERTIFICATES_PAGE,
  atlasHomeStateFor,
} from '@/data/atlasCourseCards'
import { affidavitCourseCardFor } from '@/data/affidavitCourseCard'
import type { AtlasCourseCardData } from '@/components/compass/AtlasCourseCard'
import { WHITE_COURSE_PARAM } from '@/data/atlasWhiteCourses'
import { LearningPathPage } from '@/pages/LearningPathPage'
import { LearningPathsHome } from '@/components/learning/LearningPathsHome'
import { useLearningPathsPanel } from '@/components/learning/LearningPathsPanelContext'
import { isHomeActive } from '@/components/learning/learningPathsHomeUtil'
import { useLearningPathSummariesForBrand } from '@/data/learningPathsCountVariant'
import { activePathIdFor, learningPathsFor } from '@/data/learningFixtures'
import { hasStudyCalendarFor, studyCalendarFor } from '@/data/studyCalendarFixtures'
import { COURSE_FLAG_KEY, EXPIRY_FLAG_KEY, isCourseErrorSelection, isCoursePathCe, isNoCoursesSelection } from '@/data/courseFixtures'
import { AtlasNoCoursesState } from '@/components/courses/AtlasNoCoursesState'
import { AtlasCourseErrorState } from '@/components/courses/AtlasCourseErrorState'
import { InlineStudyCalendar } from '@/components/learning/study-calendar/InlineStudyCalendar'
import { useCeStudyPlanEnabled, useCourseDemo, useFeatureFlag, useFeatureFlags } from '@/context/FeatureFlagContext'
import { useDeclareDesignSurface } from '@/context/designSurface'
import { StudyWeekSummary } from '@/components/learning/study-calendar/StudyWeekSummary'
import { LoFiWidgetBody } from '@/components/lo-fi/LoFiPlaceholders'
import { useTheme, type NavVariant } from '@/context/ThemeContext'
import { CertificatesPage } from '@/pages/CertificatesPage'
import { ProfilePage } from '@/pages/ProfilePage'
import {
  AccountSectionLayout,
  AccountSectionPlaceholder,
} from '@/components/account/AccountSectionLayout'
import { isAccountSection, type AccountSectionId } from '@/components/account/accountSections'
import { TranscriptsPanel } from '@/components/account/TranscriptsPanel'
import { TranscriptsPanelV2 } from '@/components/account/TranscriptsPanelV2'
import { AtlasProfileNav } from '@/components/account/AtlasProfileNav'
import { PROFILE_NAV_ROWS } from '@/components/account/profileNavRows'
import { AtlasProfileNavV2 } from '@/components/account/AtlasProfileNavV2'
import { usePhoneLayout } from './usePhoneLayout'
import { NotificationsPanel } from '@/components/notifications/NotificationsPanel'
import { GiftRecipientsPanel } from '@/components/account/purchases/GiftRecipientsPanel'
import { PurchasesSection } from '@/components/account/purchases/PurchasesPanel'
import { LibraryPanel } from '@/components/membership/LibraryPanel'
import { LearningLibraryHero } from '@/components/membership/LearningLibraryHero'
import { EmptyState } from '@/components/ui/EmptyState'
import { Podcast, X } from '@/icons'
import { Avatar } from '@/components/ui/Avatar'
import { MembershipBadge } from '@/components/ui/MembershipBadge'
import { tierBadgeIcon } from '@/components/ui/membershipTierBadge'
import { useDeviceFrame } from './DeviceFrameContext'
import { useMobileNav } from './MobileNavContext'
import { MembershipBenefitsPanel } from '@/components/membership/MembershipBenefitsPanel'
import { MembershipStandalonePage } from '@/components/membership/MembershipStandalonePage'
import { PartnerOfferingsPanel } from '@/components/membership/PartnerOfferingsPanel'
import { partnerOfferingsFor } from '@/data/membership/partnerOfferingsFixtures'
import { ResourcesPanel } from '@/components/membership/ResourcesPanel'
import { dashboardProgressPersonaFor } from '@/data/dashboardProgressFixtures'
import { displayedProgressPct } from '@/components/learning/learningPathsHomeUtil'
import { CompassCoursePlayer } from '@/components/learning/CompassCoursePlayer'
import { ReadinessPanel } from '@/components/readiness/ReadinessPanel'
import { resourcesCopyFor, resourcesFor } from '@/data/membership/resourcesFixtures'
import { NonMemberUpsellHero } from '@/components/membership/NonMemberUpsellHero'
import { RecommendedForYouPanel } from '@/components/dashboard/recommended/RecommendedForYouPanel'
import { HelpSupportPanel } from '@/components/support/HelpSupportPanel'
import { BenefitUpsellHero } from '@/components/membership/BenefitUpsellHero'
import { MembershipSectionHero } from './MembershipSectionHero'
import {
  sectionHeroMetaFor,
  LIGHT_HERO_SECTION_META,
  type BrandHeroSection,
  type LightHeroSection,
  type SectionHeroMeta,
} from '@/data/membership/sectionHeroMeta'
import {
  PlatformSideNav,
  RAIL_GUTTER,
  RAIL_GUTTER_COLLAPSED,
  type PlatformNavVariant,
  type PlatformSection,
} from './PlatformSideNav'
import { AtlasCompassSideNav } from './AtlasCompassSideNav'
import { AtlasCourseSideNav } from './AtlasCourseSideNav'
import { AtlasCompassCourseRail } from './AtlasCompassCourseRail'
import { AtlasCompassPlayerBar } from './AtlasCompassPlayerBar'
import { AtlasCompassRubiRail } from './AtlasCompassRubiRail'
import { CompassCourseContent } from '@/components/compass/CompassCourseContent'
import { AtlasCompassCourseFooter } from './AtlasCompassCourseFooter'

import { useAtlasCourse } from './useAtlasCourse'
import { AtlasRailToggle } from './AtlasRailToggle'

/* THE ATLAS RAIL'S COLLAPSE (2026-10-01): 260 open, 61 closed (the closed
   toggle's own frame, `AtlasRailToggle` — 21, then 36), over 360ms on an
   ease-in-out curve. */
const ATLAS_RAIL_W = 260
const ATLAS_RAIL_TOGGLE_W = 61
const ATLAS_RAIL_MS = 360
const ATLAS_RAIL_SLIDE = `${ATLAS_RAIL_MS}ms cubic-bezier(0.65, 0, 0.35, 1)`
import { CompassCourseOverview } from '@/components/compass/CompassCourseOverview'
import {
  showsRail,
  useNavExploration,
  useNavPlacement,
  useSectionBreadcrumb,
} from './navPlacement'
import { CompassLearningPage } from '@/components/learning/CompassLearningPage'
/* ⚠ THE DISPATCHER, NOT THE SESSION ITSELF — 2026-11-05. The Design bar's
   Course content version control picks between Anjani's session, Jeff's
   version and the refined one; `CompassLessonVersion` is where that choice is
   made, and this is the only place the lesson mounts. */
import { CompassLessonVersion } from '@/components/learning/CompassLessonVersion'
import { HomePageHeader } from './HomePageHeader'
import { AtlasInfoSheets } from '@/components/compass/AtlasInfoSheets'
import { AtlasSectionPageHeader } from './AtlasSectionPageHeader'
import { SectionBackCrumb, SectionPageHeader } from './SectionPageHeader'
import { ATLAS_HEADER_V2_HEIGHT, useAtlasHeaderV2 } from './atlasHeaderV2'
import { useAtlasBackgroundSwitch } from './atlasBackground'
import { useCompassCourseFigures } from '@/components/learning/compassCourseFigures'

/**
 * Elite-only platform shell (the `platform-left-nav` flag). Renders on
 * `/dashboard` as a persistent landing surface: a full-bleed dark left
 * rail + a content column. Clicking a rail item swaps the content column
 * IN PLACE (controlled state) — the rail never leaves. The only escape is
 * Course Catalog in the top header (a real route, with a back breadcrumb).
 *
 * Sections:
 *   - `dashboard` → the membership "Your Membership" overview, reused as
 *     the landing content (the overview content was moved here from the
 *     Membership group, which no longer carries a "Your Membership" item).
 *   - `learning-path` / `courses` / `certificates` / `podcasts` → the
 *     existing My Learning pages, reused in place.
 *   - `m-*` → the matching `MembershipV7` section, reused in place.
 *   - `catalog` → the Course Catalog (`CatalogPage`), reused in place under
 *     the "Explore Products" group.
 */

// `m-whats-new` (Explore Membership) is handled specially in `renderBody`
// (it renders the benefit-heroes view), so it's intentionally absent here.
const MEMBERSHIP_MAP: Record<string, string> = {
  'm-learning-library': 'learning-library',
  'm-exam-prep': 'exam-prep',
  'm-career-tools': 'career-tools',
  'm-more': 'more',
}

import {
  atlasCoursePageFor,
  dashboardLayoutForVersion,
  hiddenRailSectionsFor,
  type AtlasCoursePageId,
} from '@/components/layout/dashboardRail'

const VALID_SECTIONS: PlatformSection[] = [
  'dashboard',
  /* Compass Learning — reachable by deep link under EITHER navigation, not
     only from the top nav that opens it. A section the rail cannot reach
     still resolves; that is this list's whole rule. */
  'compass',
  'study-plan',
  'course',
  'readiness',
  'recommended',
  'learning-path',
  'courses',
  'certificates',
  'podcasts',
  'm-whats-new',
  'm-learning-library',
  'm-exam-prep',
  'm-career-tools',
  'm-more',
  'membership',
  'catalog',
  'resources',
  'support',
  'profile',
  // The rest of the account area — one shell section each, so the account
  // sub-nav has somewhere real to point (they used to be top-nav
  // placeholders outside the shell).
  'notifications',
  // 'licenses' and 'payment-methods' sat here (after Notifications, and after
  // Transcripts) until 2026-09-30 — archived, so a `?section=licenses` deep
  // link is no longer valid and falls back to the dashboard.
  'transcripts',
  'purchases',
  'gift-recipients',
]

/* MY COURSES' PAGE WIDTH — three 265 cards beside Quick Links, inside the 40 gutters, and 9 to spare (2026-11-12, Eric: "allow
   three columns on a row, increasing the width of the body if needed"). The other pages keep 1180 (1172 under the top nav). */
const MY_COURSES_PAGE_W = Math.max(1180, ATLAS_MY_COURSES_WIDTH + 80 + 9)

export function PlatformShell() {
  // Wrap the shell in the in-shell course-launcher provider so a card deep in
  // the content (the Jump Back In tile) can open the Learning Launcher in place.
  return (
    <CourseLauncherProvider>
      <ResourceLauncherProvider>
        <PlatformShellBody />
      </ResourceLauncherProvider>
    </CourseLauncherProvider>
  )
}

function PlatformShellBody() {
  const { brand, membership } = useAccount()
  const isMember = membership === 'member'
  // A brand with no membership (XCEL) has no Membership page and no Partner
  // Offers — both are rail items the rail already drops for it, so a stale
  // `?section=` deep link must not smuggle them back in. Falls back to the
  // dashboard, matching how the archived `?section=resources` degrades (it is
  // simply absent from VALID_SECTIONS, so it resolves to null → dashboard).
  const hasMembership = supportsMembership(brand)
  // Seed the initial section from `?section=` when valid (lets the rail be
  // deep-linked / survive a refresh); default to the Dashboard landing —
  // except in the MVP nav (`?nav=mvp`), which drops "Home" (added later), so it
  // lands on Learning Path instead of an orphaned dashboard with no rail entry.
  const [params, setParams] = useSearchParams()
  const requested = params.get('section')
  const mvpNav = params.get('nav') === 'mvp'
  // Active section is URL-driven via `?section=` (default: Dashboard — or
  // Learning Path in the MVP nav, which has no Home item). Keeping it in the URL
  // lets the header logo return Home by navigating to `/dashboard-rebrand` (no
  // `?section=`), and makes a section deep-linkable / refresh-stable.
  // The "Membership" page is part of the Demo as well as the sandbox now, so the
  // resolved section is no longer guarded against `?demo=1` — a
  // `?demo=1&section=membership` deep link opens the page instead of falling
  // back to the dashboard. Paired with the rail item in PlatformSideNav; BOTH
  // gates had to go, since the rail item alone still bounced off this one.
  //
  // The cancellation flow stays out of the Demo as a stubbed CTA — see
  // `demoMode` in ManageMembershipPanel.
  // ARCHIVED 2026-08-25 — `m-whats-new` (What's New / Explore Membership) was
  // unwired: its rail item is gone and any `?section=m-whats-new` resolves to
  // the Membership section instead, so an old link or bookmark lands somewhere
  // real rather than on a section with no way back to it. The id stays in
  // VALID_SECTIONS only so this redirect can recognise it.
  const requestedSection = requested === 'm-whats-new' ? 'membership' : requested
  const requested2: PlatformSection | null =
    requestedSection && (VALID_SECTIONS as string[]).includes(requestedSection)
      ? (requestedSection as PlatformSection)
      : null
  const resolved: PlatformSection | null =
    !hasMembership && (requested2 === 'membership' || requested2 === 'm-more')
      ? null
      : requested2
  const active: PlatformSection =
    resolved
      ? resolved
      : mvpNav
        ? 'learning-path'
        : 'dashboard'
  const launcher = useCourseLauncher()
  const resourceLauncher = useResourceLauncher()
  // The Learning Launcher is an orphan surface with no rail item of its own
  // (it's reached from Catalog, What's New, Recommended, My Courses, …). While
  // it's open, the rail shows NO active row — we pass a section the rail never
  // renders (`profile`) so nothing highlights, keeping the active state honest.
  // Orientation is carried by the launcher's "Back to {origin}" link instead;
  // the origin is the section the launcher overlays (the URL-driven `active`,
  // which is left unchanged while the launcher is open).
  const launcherOpen = launcher.courseId != null
  /* Which surface the launcher opens — see `course-launcher-style`. Read
     UNCONDITIONALLY, above the early return below, because a hook after a
     conditional return is the `rules-of-hooks` trap three notes in
     `LearnerFocusedBand` already record. */
  const launcherStyle = useFeatureFlag('course-launcher-style').variant ?? 'lo-fi'
  /*
   * WHICH PAGE THE DESIGN BAR IS ON — 2026-12-02, Jillienne: "the design
   * controls … should be showing based on the page the user is currently on.
   * The Home page should never be showing the Courses card toggles, or the
   * Certs & Transcripts rows."
   *
   * ⚠ THE MECHANISM WAS ALREADY THERE and had simply never been taught about
   * these pages: a flag names `surfaces`, a surface declares itself, and
   * `designControlsFor` is exclusive in both directions. Compass, the invite
   * flow and Atlas Admin all declared themselves; the dashboard's own pages
   * never did, so every control naming no surface showed on all of them.
   *
   * ⚠ ONE DECLARATION, HERE, rather than three in three pages. This is where
   * `active` is resolved, so navigation moves the surface for free and the
   * certificates page's two routes land on one id.
   *
   * ⚠ NULL WHILE THE LAUNCHER IS UP. Compass opens INSIDE this shell with the
   * section still `dashboard`, and its own pages declare their surfaces
   * deeper in the tree; two declarations for one context means the deeper one
   * clears the value when it unmounts and Home is left with no controls at
   * all. Standing down is what keeps Compass's own scoping working.
   */
  useDeclareDesignSurface(
    launcherOpen
      ? null
      : active === 'dashboard'
        ? 'atlas:home'
        : active === 'courses'
          ? 'atlas:courses'
          : active === 'certificates' || active === 'transcripts'
            ? 'atlas:transcripts'
            : active === 'notifications'
              ? 'atlas:notifications'
              : null,
  )
  /* Which course page Resume opens — see the branch below. Named
     `courseNavVariant` because `navVariant` is already this file's RAIL style;
     two different navigations, and the shorter name was taken. Read with the
     other flags, unconditionally, well above any early return. */
  /*
   * WHAT THE PLAYER IS A PLAYER FOR comes from the OPENER, not from a lookup
   * here — `launcher.meta`, supplied by the card that called `open()`.
   *
   * FOUR DERIVATIONS WERE TRIED IN THIS SPOT FIRST and every one rendered
   * something wrong, which is why the context grew a field instead:
   *
   *   - THE PERSONA'S PATH via `dashboard-education-type`. That flag's catalog
   *     default is `ce` while the Testing version is qualifying education, so
   *     the sidebar read "Florida Life & Health CE" beside a card naming the
   *     New York pre-licensing course. The VERSION decides this, not the flag.
   *   - `findLearningCourseById`, the standalone `CourseDetailPage`'s resolver.
   *     It searches learning-path COURSE ids; the launcher passes a jumpBackIn
   *     id. Null every time, falling through to the persona above — failing
   *     SILENTLY, which is what made the first fix look like it worked.
   *   - `myCoursesFor(brand)`, the list the card falls back to when no course
   *     is passed. A persona-driven path supplies its own, so this missed too.
   *   - `learningPathsFor(brand)` matched on `jumpBackIn.id`. The closest of
   *     the four and still wrong: the path is a PERSONA OVERRIDE and is not in
   *     that list at all.
   *
   * The common thread is that no registry the shell can reach holds the object
   * the card is rendering. The card is holding it, so the card passes it.
   */
  const launchedTitle = launcher.meta.title ?? ''
  const launchedPercent = launcher.meta.percentComplete ?? 0
  /*
   * MANUAL COLLAPSE, layered over the automatic one — 2026-09-17.
   *
   * `null` means "no opinion, follow the launcher", which is what makes the
   * auto-collapse and the toggle coexist rather than fight: opening Compass
   * still collapses the rail, and the learner can push it back open without
   * that choice becoming permanent.
   *
   * IT SELF-INVALIDATES ON EVERY LAUNCHER TRANSITION, and getting there took
   * two goes.
   *
   * The bug first: the override reset only on CLOSE, so a learner who expanded
   * the rail on the dashboard carried that choice INTO the launcher and the
   * auto-collapse silently did not fire. Measured — expand at home, open
   * Compass, rail still 220.
   *
   * Then the mechanism: resetting it from a `useEffect` on `launcherOpen`
   * works, and it is a `setState` inside an effect — a cascading render, and a
   * lint error this repo does not otherwise carry. So the override REMEMBERS
   * WHICH SCOPE IT WAS MADE IN and is ignored once that changes. Pure
   * derivation, no effect, and it cannot go stale by construction.
   *
   * The scope is the COURSE ID, not a boolean, and that detail is the second
   * bug: with a boolean, a choice made inside one course matched the NEXT
   * course too, because both were simply "in the launcher". Keyed by id, each
   * course gets its own.
   *
   * SO: opening a course you have not adjusted collapses the rail; an expand
   * inside it lasts as long as that course; leaving restores the dashboard's
   * default. **Reopening the SAME course in one session restores the width you
   * chose for it** — a deliberate consequence rather than the rule as stated
   * ("clicking Compass auto-collapses"), and the one place the two differ. It
   * reads as the product remembering a correction rather than re-imposing
   * something the learner just undid; forcing the collapse every time needs a
   * per-open counter, which needs a hook into the launcher's own open.
   *
   * Deliberately NOT persisted. A rail width remembered across reloads is a
   * real feature, and it wants the `cgp.*` treatment plus a decision about
   * whether it is per-browser or per-account; this is session-local until
   * someone asks for that.
   */
  // The Compass Rubi right rail (Figma 49:3053) — open by default on the
  // Compass Course page, closed by its own × and toggled by the player bar's
  // Rubi button. Session-local, like the rail collapse below.
  const [rubiOpen, setRubiOpen] = useState(true)
  // The Atlas left rail's COLLAPSE (2026-10-01, Figma 174:1562): the button
  // at the rail's top right slides the rail closed to just its own frame.
  const [atlasRailClosed, setAtlasRailClosed] = useState(false)
  const [collapseOverride, setCollapseOverride] = useState<{
    /** The launcher's course id, or `null` for the dashboard. */
    scope: string | null
    collapsed: boolean
  } | null>(null)
  // Atlas/Compass Global Navigation swaps in its own rail (Figma 49:3365),
  // which has no collapse control — so it never collapses, not even for the
  // Compass launcher. A collapsed column with no way to re-open it would strand
  // the learner in a 76px strip.
  /* Hybrid V1 specifically — it answers true to `isAtlasCompassNavVersion` too
     (it takes the Atlas chrome), so anything that must differ between the two
     asks this instead. */
  /* ⚠ RESOLVED, NOT RAW — 2026-10-06. `atlasNav` below already did this and
     `hybridVersion` did not, which is the split that drew the Atlas top nav
     over Testing 3's course card on the day Hybrid V1 became the default. One
     spelling now, in `resolveDashboardVersion`, which carries the full note. */
  const shellVersion = resolveDashboardVersion(params.get('version'), brand)
  /* ⚠ THE FAMILY, NOT THE ID — 2026-10-07. The pacing fork is a copy of
     Hybrid V1 and must wear the same chrome; asking for V1's id here would
     have given it Eric's header and his section rail instead. */
  const hybridVersion = isHybridVersion(shellVersion)
  const atlasNav = isAtlasCompassNavVersion(shellVersion)
  // The two-row Atlas header (2026-10-13): read here, above the mobile
  // return, for the header height further down. RESOLVED, not raw, since
  // 2026-10-14 (End-to-End Demo became the default): `Header` resolves too,
  // so the two cannot disagree on a bare `?demo=1`.
  const atlasHeaderV2 = useAtlasHeaderV2(shellVersion)
  // The Design bar's Background control ↔ WIP / White (2026-10-14).
  useAtlasBackgroundSwitch()
  // Nav Version → Expanding Top Nav (2026-10-01, the designer's request): NO
  // left rail on any page — the header's slide-out links carry the navigation.
  // The rail's grid column stays (at 0 / a centring 1fr) so the grid's
  // children do not change; only its contents go.
  // …and on the Top Nav version's HOME page (2026-10-01, the designer's
  // request): its header buttons are Home's way around; the other pages keep
  // the rail. MY COURSES joined it 2026-10-05 — its journey-links card is the
  // way around there.
  /* ⚠ DECLARED HERE, ABOVE THE ATLAS DERIVATIONS — moved up 2026-10-05 when
     `atlasNoRail` started reading it. It sat beside `topNav` a hundred lines
     below; both still read this one value, which is the point of the
     unification. Unconditional, so moving it changes no hook order. */
  const navPlacement = useNavPlacement()
  /* ⚠ THE UNIFIED AXIS — 2026-10-05, replacing a second read of `?nav=`.
     `expanding-top` drops the rail on EVERY page; `top` drops it on Home only
     and the inner pages keep it. That asymmetry is Eric's and is the whole
     difference between his two top-nav arms, so it survives the unification
     rather than being flattened into "top means no rail". */
  // Which page of the `course` section is showing. Overview drops the param, as
  // Home drops `section`. Declared here rather than beside the rest of the
  // course logic because `atlasNoRail` below has to read it.
  const coursePage = atlasCoursePageFor(params.get('coursePage')).id
  // An actual Compass LMS course page — the course rail's "Course" row. It
  // gets the Compass rail (Figma 49:2922) instead of the Atlas course rail.
  const compassCourseRail = atlasNav && active === 'course' && coursePage === 'course'
  /* ⚠ HYBRID V1 HAS NO SECTION RAIL AT ALL — 2026-10-06, the direct ask: "when
     clicking into courses or certificates, i do NOT want this left rail to show
     up, i just want the back to home link at the top left."

     ⚠ EXCEPT THE COMPASS COURSE PLAYER, which is the one thing this must not
     take with it. `atlasNoRail` empties the whole rail COLUMN, and the player's
     contents tree is drawn inside it — so a flat `hybridVersion` here would
     have left the course player with no way to move between its pages. The ask
     was about the section pages; the player's rail is its own surface.

     ⚠ AND IT ALSO RETIRES THE COLLAPSE TRAP that prompted this. `atlasRailToggle`
     is `!atlasNoRail`, so Hybrid never renders the toggle and `atlasRailClosed`
     can never be set — which is what used to survive a trip through Home and
     leave Courses looking empty until a reload. */
  const hybridNoSectionRail = hybridVersion && !compassCourseRail
  // …and Eric/Atlas WIP's CERTIFICATES (2026-10-13, Eric's request): no rail,
  // Quick Links at the right of the cards, as its My Courses. (My Courses is
  // exempt from the asymmetry: no rail under `top` either.)
  // …and Eric/Atlas White's, which shows WIP's Certificates page (2026-10-14).
  const wipCertificates =
    active === 'certificates' && (shellVersion === 'eric-atlas-v3' || isEricAtlasWhiteLike(shellVersion))
  /* QUICK LINKS OFF THE LEARNING PAGES on the baseline (2026-11-02) — read
     here as well as in the two sections, because the Atlas page HEADER sets
     its own width and has to stop centring when the cards stop centring.
     See `atlas-pages-quick-links`; `MyCoursesSection` has the long note. */
  /* ⚠ READ UNCONDITIONALLY, THEN ANDed — the same trap as in
     `MyCoursesSection`. `isE2ELikeVersion(...) && useFeatureFlag(...)`
     short-circuits the hook, so switching version in the picker changes the
     hook COUNT between renders and React throws the shell away. */
  const atlasQuickLinksMode = useFeatureFlag('atlas-pages-quick-links').variant
  const atlasQuickLinksHidden = isE2ELikeVersion(shellVersion) && atlasQuickLinksMode !== 'shown'
  /* …and with the rail SHOWN on the left (2026-11-03, Eric's request, as his
     breakpoints branch): the title over the first card rather than over Quick
     Links, which rises to the crumb's line — see `E2E_QUICK_LINKS_LIFT`. */
  const e2eQuickLinksLeft = useFeatureFlag('atlas-wip-quick-links-side').variant !== 'right'
  /* …and the account pages, in the same layout (2026-11-03) — see
     `useAtlasAccountPages`. */
  const atlasAccountPage = useAtlasAccountPages() && isAccountSection(active)
  /* …except with the rail hidden (2026-11-19, Eric — Transcripts first, then every account page "for now"): no column to
     step over, so the title is not indented and runs the page's width, as My Courses' and Certificates' do. */
  // …and back in that frame when the profile pages' own nav stands there instead (`atlas-account-profile-nav`, Figma 754:2026).
  const profileNavFlag = useFeatureFlag('atlas-account-profile-nav').enabled
  const accountRailFrame = atlasAccountPage && (!atlasQuickLinksHidden || profileNavFlag)
  /* THE ACCOUNT PAGES IN ADMIN'S LAYOUT (2026-11-19, Eric: "the same format as the admin left nav … align the page content
     left as on the admin pages") — the full window, no centred section header; `AccountSection` draws the sidebar and the
     title. */
  const profileAdminLayout = atlasAccountPage && profileNavFlag
  /* The containers' 16 — see `--atlas-card-radius` on the grid. Read
     unconditionally, ANDed after (the hook-count trap). */
  const cardRadiusFlag = useFeatureFlag('atlas-card-radius-16').enabled
  const cardRadius16 = cardRadiusFlag && atlasNav && isE2ELikeVersion(shellVersion)
  const e2eSectionIndent =
    accountRailFrame ||
    (isE2ELikeVersion(shellVersion) && !atlasQuickLinksHidden && e2eQuickLinksLeft && (active === 'courses' || active === 'certificates'))
      ? /* The title over the page lines up with the page under it (2026-11-12, Eric): Certificates' aside is 5.5 wider and
           My Courses' 1, for Home's gutter — so their titles move with them. */
        E2E_QUICK_LINKS_COLUMN_W + 24 + (atlasAccountPage ? 5 : active === 'certificates' ? 5.5 : active === 'courses' ? 1 : 0) -
        // 40 closer to the Profile nav than to the rail (2026-11-19, Eric) — `PROFILE_NAV_GAP_TRIM`.
        (accountRailFrame && profileNavFlag ? PROFILE_NAV_GAP_TRIM : 0)
      : undefined
  /* ⚠ THE ACCOUNT PAGES HAVE THEIR OWN NAV, AND IT IS NOT THIS ONE
     (2026-10-19, Jillienne: "clicking on profile should not show this random
     left nav. remove it"). Profile, Notifications, Transcripts, My Purchases
     and Purchased for Others each draw `AccountSubNav` down their left side;
     the learning rail beside it is a SECOND vertical nav that cannot reach
     the page you are on — its rows are Home, Study Plan, Course,
     Certificates, Resources, Get Help, and none of them is where you are.

     ⚠ `isAccountSection`, NOT A LIST OF IDS. That predicate already exists
     and already means "does this section get the sub-nav" — which is exactly
     the question being asked here. A second list would be the same set
     written twice, and `gift-recipients` is behind a flag, so the two would
     part company the day it moves. */
  const atlasNoRail =
    atlasNav &&
    (isAccountSection(active) ||
      hybridNoSectionRail ||
      navPlacement === 'expanding-top' ||
      (navPlacement === 'top' && (active === 'dashboard' || active === 'courses' || wipCertificates)))
  // Wherever an Atlas rail is drawn it can collapse; collapsed, its column is
  // the toggle's own width, so only that frame stays at the left edge.
  const atlasRailToggle = atlasNav && !atlasNoRail
  const atlasRailClosedNow = atlasRailToggle && atlasRailClosed
  const atlasRailW = atlasRailClosedNow ? ATLAS_RAIL_TOGGLE_W : ATLAS_RAIL_W
  // The rail's TRACK. Collapsed on any page but the course player, the track
  // grows to whatever centres the page's capped column in the window — half of
  // what the column leaves — never under the toggle's own 61 (2026-10-01, the
  // designer's request). A percentage of the grid, so it eases from 260 like
  // a plain width. The player keeps 61: its content fills the window.
  const atlasRailTrack = (cap: number) =>
    atlasRailClosedNow && !compassCourseRail
      ? `max(${ATLAS_RAIL_TOGGLE_W}px, calc((100% - ${cap}px) / 2))`
      : `${atlasRailW}px`
  // The Atlas Style Guide palette (`atlas-xcel-palette`) — an attribute on
  // <html>, like `data-theme`, so the brand ramps it re-points resolve for
  // everything on the page, portalled sheets included. See tokens.css,
  // "ATLAS XCEL PALETTE".
  const atlasPalette = useFeatureFlag('atlas-xcel-palette').enabled && atlasNav
  useEffect(() => {
    if (!atlasPalette) return
    const root = document.documentElement
    root.dataset.atlasPalette = 'xcel'
    return () => {
      delete root.dataset.atlasPalette
    }
  }, [atlasPalette])
  /* The Atlas BRAND SKIN — which Colibri brand's logo and colours the Atlas
     pages wear. Mirrored onto <html data-atlas-brand> only while the Atlas
     palette is on; see atlasBrandSkin.ts.

     ⚠ THE FLAG IS THE CONTROL NOW (`atlas-brand-skin`, on the DESIGN bar,
     2026-10-05) — it was the Demo Controls' Brand dropdown writing `?skin=`.
     Same conversion as the heading font below, and `?skin=` stays as an ALIAS
     so every Atlas link shared before today keeps working. `atlasSkinFor`
     validates, so an unknown spelling falls through to the flag. */
  const atlasSkinParam = params.get(ATLAS_SKIN_PARAM)
  // V3 has its own Brand control, Global by default (2026-10-09).
  const atlasSkinFlagAll = useFeatureFlag('atlas-brand-skin')
  const atlasSkinFlagV3 = useFeatureFlag('atlas-brand-skin-v3')
  // …and Eric/Atlas White, WIP's duplicate (2026-10-12), shares it.
  const atlasSkinFlag = (shellVersion === 'eric-atlas-v3' || isEricAtlasWhiteLike(shellVersion)) ? atlasSkinFlagV3 : atlasSkinFlagAll
  const atlasSkin = atlasSkinFor(
    atlasSkinParam && ATLAS_SKINS.some((s) => s.skin === atlasSkinParam)
      ? atlasSkinParam
      : (atlasSkinFlag.variant ?? null),
  )
  useEffect(() => {
    if (!atlasPalette) return
    const root = document.documentElement
    root.dataset.atlasBrand = atlasSkin
    return () => {
      delete root.dataset.atlasBrand
    }
  }, [atlasPalette, atlasSkin])
  /* The Atlas HEADING FONT — mirrored onto <html data-atlas-font>, with the
     chosen face loaded from Google Fonts on demand so the other faces are never
     downloaded. See atlasFontSets.ts.

     ⚠ THE FLAG IS THE CONTROL NOW (`atlas-heading-font`, on the DESIGN bar,
     2026-10-05) — it was the Demo Controls' Fonts dropdown writing `?fonts=`.
     A typeface comparison is a design decision, and the demo bar is the
     stakeholders' bar.

     ⚠ `?fonts=` STILL WINS WHEN PRESENT, as an alias rather than a second
     source — the same shape `useNavPlacement` uses for `?nav=`. Every Atlas
     font link shared before today carries one of these spellings, and a pinned
     URL that quietly stopped meaning what it said would be the worst outcome of
     moving the control. `atlasFontFor` validates, so an unknown spelling falls
     through to the flag rather than to a third behaviour. */
  const atlasFontParam = params.get(ATLAS_FONT_PARAM)
  const atlasFontFlag = useFeatureFlag('atlas-heading-font')
  const atlasFont = atlasFontFor(
    atlasFontParam && ATLAS_FONTS.some((f) => f.font === atlasFontParam)
      ? atlasFontParam
      : (atlasFontFlag.variant ?? null),
  )
  useEffect(() => {
    if (!atlasPalette) return
    const root = document.documentElement
    root.dataset.atlasFont = atlasFont
    const href = atlasFontHref(atlasFont)
    let link: HTMLLinkElement | null = null
    if (href) {
      link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = href
      link.dataset.atlasFont = atlasFont
      document.head.appendChild(link)
    }
    return () => {
      delete root.dataset.atlasFont
      link?.remove()
    }
  }, [atlasPalette, atlasFont])
  const railCollapsed =
    /* ⚠ THE ATLAS RAIL NEVER COLLAPSES ON LAUNCH — Eric's arm, kept through the
       2026-10-05 merge. It has its own toggle (`AtlasRailToggle`) and its own
       widths, so the shared "collapse while a course is open" rule would fight
       a control the learner can see. False short-circuits before the override
       is read, which is why it sits outside the ternary rather than inside it. */
    atlasNav
      ? false
      : collapseOverride && collapseOverride.scope === launcher.courseId
        ? collapseOverride.collapsed
        : launcherOpen
  /* LEFT RAIL ⇄ TOP NAV — `nav-placement`, the navigation exploration. Under
     `top` the header draws `PlatformTopNav` and this shell drops its rail
     column entirely; under `left` (and whenever the flag is off) nothing below
     changes at all, which is what keeps option 1 the shipped product rather
     than a variant of it. */
  /* ⚠ `topNav` MEANS "NO RAIL", NOT "TOP NAV IS SHOWING" — and under Option 3
     those are different things. The shell's only question is whether it draws
     the rail column; the header asks its own. Named for the layout it produces
     rather than for the arm that produces it, because `hybrid` answers yes to
     both questions and a `=== 'top'` here would have dropped the rail under it. */
  const topNav = !showsRail(navPlacement)
  /* `nav-rail-surface: none` drops the rail's own fill on Home, so the column
     sits on the page instead of reading as a docked panel. Home only — see the
     flag's description for why that is the screen it applies to. */
  const railSurfaceFlag = useFeatureFlag('nav-rail-surface')
  const railSurface =
    railSurfaceFlag.enabled && active === 'dashboard' ? railSurfaceFlag.variant : 'filled'
  const plainRail = railSurface === 'none' || railSurface === 'none-aligned'
  /* ⚠ 16 IS MEASURED, NOT A NUDGE. With the rail's own 12px top padding the
     first nav row's top edge sits 16px above the top of the content column's
     first card; +16 puts the two on the same line. Re-measure it if either the
     rail's padding or the content column's first card moves. */
  const loweredRail = railSurface === 'none-aligned'
  /* HOME'S PAGE HEADER — the greeting + title the Figma draws (765:3801).
     Home is the one section with no `SectionShell` title of its own, so there
     is nothing for this to collide with.

     ⚠ EVERY ARM NOW, NOT JUST THE HYBRID — 2026-10-01, the direct ask ("ALL
     options should include the greeting that we added to option 3"). It was
     `navPlacement === 'hybrid'`, which meant switching arms changed the
     navigation AND whether Home had a title: two variables moving at once, so a
     reviewer reacting to one could not tell which. Keyed to the EXPLORATION
     rather than to a placement, so the shipped dashboard — flag off — is
     untouched and does not quietly grow a header. */
  const navExploration = useNavExploration()
  /* …but NOT on the Atlas versions (2026-10-06, Eric's request: "remove this
     from the home page") — Atlas Home V2 opens on its course card. */
  const homeHeader = navExploration && active === 'dashboard' && !atlasNav
  /* COURSES AND CERTIFICATES GET THE SAME HEADER, with a crumb where the
     greeting is — 2026-10-02, the direct ask. `useSectionBreadcrumb` owns the
     whole condition so this, `SectionShell`'s suppression of the title it
     replaces, and each page's restacked controls cannot drift apart. */
  const sectionHeader = useSectionBreadcrumb(active)
  const compassFigures = useCompassCourseFigures()
  const railActive: PlatformSection = launcherOpen ? 'profile' : active
  /* Via `titleFor` so the Course section's back link names its sub-page
     ("Back to Overview"), matching the heading the learner just left. Eric's
     change — base and main both read `SECTION_TITLES[active]` here. */
  const launcherBackLabel = titleFor(active, false, params.get('coursePage'))
  /*
   * THE TOP NAV CANNOT CLOSE A LAUNCHER, SO THE SHELL DOES IT.
   *
   * `handleSelect` — the rail's path — closes both launchers before it writes
   * the section, because a course player left open would cover whatever the
   * learner just navigated to. `PlatformTopNav` writes the same param but
   * renders in `Header`, which sits in `AppLayout` ABOVE these providers and
   * therefore cannot reach `close()`.
   *
   * Reacting to `active` here closes the same two launchers for the same
   * reason, and only under `top`: leaving option 1 to `handleSelect` keeps the
   * shipped path byte-for-byte what it was. Opening a launcher does not change
   * `active`, so this never fires on its own actions.
   */
  useEffect(() => {
    if (!topNav) return
    launcher.close()
    resourceLauncher.close()
    // Section changes only — the two `close` identities are not the trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, topNav])

  /*
   * A NEW SECTION STARTS AT THE TOP — 2026-10-02, the direct ask, raised on the
   * Home tiles: "the screen should automatically scroll to the top of the page
   * on the new pages".
   *
   * The shell swaps sections IN PLACE — `?section=` with `replace`, no route
   * change — so the browser has no navigation to reset the scroll for. Click My
   * Courses from the bottom of Home and you arrive at My Courses already
   * scrolled past its own header, which reads as a half-loaded page.
   *
   * ⚠ EVERY SECTION, NOT JUST THE TWO THAT PROMPTED IT. The ask came from the
   * tiles, but the defect is the shell's, and the alternative is worse: Courses
   * resetting while Compass Learning keeps your scroll is the kind of
   * inconsistency that gets filed as a bug against the one that resets.
   *
   * ⚠ NOT ON MOUNT. A reload mid-page restores the browser's own scroll
   * position, and yanking that to the top would be undoing something the user
   * did rather than something a navigation did. The ref is what tells the two
   * apart — `active` is already set on the first render.
   *
   * ⚠ INSTANT, NOT SMOOTH. The repo's other `scrollTo` calls animate because
   * they move WITHIN a page the reader is looking at; this one lands on
   * different content, and sliding 600px through a section that is being
   * replaced as you go reads as a glitch rather than as motion.
   */
  const lastSection = useRef<PlatformSection | null>(null)
  useEffect(() => {
    if (lastSection.current !== null && lastSection.current !== active) {
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
    lastSection.current = active
  }, [active])
  // Selecting a rail item closes any open launcher + writes the section to the
  // URL (Dashboard drops the param so the logo's `/dashboard-rebrand` reads as
  // Home). `replace` keeps history clean — the same in-place feel as before.
  const handleSelect = (id: PlatformSection) => {
    launcher.close()
    resourceLauncher.close()
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (id === 'dashboard') next.delete('section')
        else next.set('section', id)
        // The Course page's sub-page belongs to that page: leaving it drops the
        // param, so the next visit lands on Overview rather than wherever the
        // learner last was inside a course they have since left.
        next.delete('coursePage')
        return next
      },
      { replace: true },
    )
  }
  // The Atlas COURSE rail's sub-pages (Figma 49:3536) — `?coursePage=` inside
  // the `course` section. Overview drops the param, as Home drops `section`.
  /* ⚠ `coursePage` AND `compassCourseRail` ARE DECLARED FURTHER UP, beside
     `atlasNoRail` — 2026-10-06. That predicate has to know whether the Compass
     course rail is in play, and a second copy of the expression here would be
     the drift this file keeps paying for. */
  const selectCoursePage = (id: AtlasCoursePageId) => {
    launcher.close()
    resourceLauncher.close()
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (id === 'overview') next.delete('coursePage')
        else next.set('coursePage', id)
        return next
      },
      { replace: true },
    )
  }
  // Dashboard Current Learning Path card → the Learning Path section drilled
  // into that path's detail: set `?id=` (so v2's landing grid yields to the
  // single-path detail) and switch the section in place.
  const openLearningPathDetail = (pathId: string) => {
    launcher.close()
    resourceLauncher.close()
    setParams(
      (prev) => {
        const merged = new URLSearchParams(prev)
        merged.set('id', pathId)
        merged.set('section', 'learning-path')
        return merged
      },
      { replace: true },
    )
  }
  // Dashboard layout variant (the Discoverability feature's "Dashboard Version"
  // picker). **Marketing Focused is the default** — a fresh visit (no `?version=`)
  // lands on the joined CLP + What's New marketing-carousel top-section card;
  // `?version=discoverability-learner-focused` → the Jump Back In joined band.
  // Read reactively so flipping the picker re-skins the dashboard in place.
  // (The earlier Side-by-side, Vibrant, and Stacked-cards explorations were
  // retired — the rebrand ships only these two layouts.)
  // Navigation variant — `?nav=mvp` renders the trimmed MVP rail (Figma
  // 53:5290) instead of the full Explore group. Read reactively so the
  // walkthrough deep-links land on the right rail.
  const navVariant: PlatformNavVariant = mvpNav ? 'mvp' : 'full'
  // With no `?version=` the layout comes from the BRAND's default, not a
  // hardcoded one — XCEL leads with Learner Focused (see
  // `defaultDiscoverabilityVersionFor`, which the Header's picker reads too so
  // the "Default" pill and the page can't disagree).
  const versionParam = params.get('version') ?? defaultDiscoverabilityVersionFor(brand)
  const dashboardLayout: DashboardLayout = dashboardLayoutForVersion(versionParam)


  /*
   * THE TESTING VERSION'S RAIL — 2026-09-21, the direct ask: no Study Plan, no
   * Readiness, no Resources, no Rubi Insights, and no Collapse Menu.
   *
   * It leaves **Home · My Courses · Certificates**, then Support. That is the
   * rail for a candidate working one booked exam, and it is the same editorial
   * argument the demo baseline already makes for Browse Catalog — the four
   * rows that go are either answered on Home (the Study Plan's pacing is the
   * thing this version's own Pacing tile is exploring) or are tools beside the
   * work rather than the work.
   *
   * ROWS ONLY. Every section still resolves — `?section=readiness` still opens
   * Readiness — which is the rule `NAV_SECTION_FLAGS` states and what makes a
   * trimmed rail editorial rather than a feature cut.
   *
   * NOT `NAV_SECTION_FLAGS`, deliberately, and this is the decision worth
   * recording. Those flags are the DEMO BASELINE: one committed rail that
   * `NavSectionFlags.test.tsx` asserts whole and in order. Flipping four of
   * them here would change what QE Focused — XCEL's default, the version a
   * stakeholder lands on — shows, which is not what "for this version" asked
   * for. So the trim is a property of the LAYOUT and the baseline is untouched.
   */
  /* BOTH pacing versions, as of 2026-09-21 — the direct ask on Testing 2
     ("update Testing 2 to have these nav elements, hide all others").
     `'testing-2'` joined the trim rather than getting one of its own: the two
     versions are a matched pair asking different questions of ONE tile, and a
     rail that differed between them would be a second variable in that
     comparison. QE Focused — the baseline this deliberately did not touch — is
     still untouched. The set lives in `hiddenRailSectionsFor`, which the phone
     drawer reads too. */
  const trimmedRailSections = hiddenRailSectionsFor(dashboardLayout)
  const testingLayout = trimmedRailSections != null
  // Mobile preview (the PrototypeBar device toggle → 390px frame) swaps the
  // left-rail desktop shell for a native-feeling single-column mobile layout:
  // a navy profile band on top + a fixed bottom tab bar. The rail's content
  // sections are reused; the dashboard is forced to the single-column stacked
  // layout (the wide rail/side-by-side layouts can't fit 390px).
  const { device } = useDeviceFrame()

  // Shared rail color. Off flag → the rail follows the user's Appearance
  // preference (ThemeContext → navVariant); on flag → an explicit demo override.
  // Both speak the same six-treatment vocabulary — three DARK rails (navy /
  // graphite / brand-800) that keep the light-on-dark fg tokens, and three LIGHT
  // rails (Light 1/2/3) that swap in the dark-on-light fg token set + a hairline
  // right border + the accessible selected state (near-black active icon +
  // secondary-700 left bar; the pale tint fill alone isn't ≥3:1). A light rail
  // would glare on the dark charcoal page, so in dark theme light rails fall back
  // to graphite.
  // "Left Nav Color Options" — one demo flag that forces the rail to any of the
  // six named rails (navy / graphite / brand-800 / Light 1–3) OR any Nectar 2.0
  // Neutral step (050 #FFFFFF → 950 #000000). Off → the rail follows the user's
  // Appearance preference. (Merged from the old platform-nav-color + nav-gray-scale.)
  const navColorFlag = useFeatureFlag('nav-gray-scale')
  const { theme, navVariant: railVariant } = useTheme()

  // The Nectar 2.0 Neutral ramp (Figma node 192:1787). `light` = which steps get
  // the dark-text light-rail treatment vs the white-text dark-rail treatment
  // (chosen so black text clears AA on 050–600 and white text on 700–950).
  const NECTAR_GRAYS: Record<string, { hex: string; light: boolean }> = {
    '050': { hex: '#ffffff', light: true },
    '075': { hex: '#f5f5f5', light: true },
    '100': { hex: '#ececec', light: true },
    '200': { hex: '#d9d9d9', light: true },
    '300': { hex: '#c7c7c7', light: true },
    '400': { hex: '#848484', light: true },
    '500': { hex: '#a2a2a2', light: true },
    '600': { hex: '#818181', light: true },
    '700': { hex: '#616161', light: false },
    '800': { hex: '#404040', light: false },
    '900': { hex: '#202020', light: false },
    '950': { hex: '#000000', light: false },
  }
  // The flag's active value — a named rail (navy/…/light-3) or a gray step
  // (050–950). Only meaningful while the flag is on.
  const navColorValue = navColorFlag.enabled ? (navColorFlag.variant ?? 'navy') : undefined
  const isGrayStep = navColorValue != null && navColorValue in NECTAR_GRAYS

  type RailKind = 'navy' | 'graphite' | 'brand-800' | 'neutral-800' | 'light-1' | 'light-2' | 'light-3'
  const railFromFlag = (v: string | undefined): RailKind => {
    switch (v) {
      case 'graphite':
        return 'graphite'
      case 'brand-800':
        return 'brand-800'
      case 'light':
        return 'light-1'
      case 'light-2':
        return 'light-2'
      case 'light-3':
        return 'light-3'
      default:
        return 'navy'
    }
  }
  const railFromNav = (v: NavVariant): RailKind => (v === 'light' ? 'light-1' : v)

  // A named-rail selection wins over Appearance; a gray-step selection is
  // applied below (bypasses railKind); off → follow Appearance.
  let railKind: RailKind =
    navColorFlag.enabled && !isGrayStep
      ? railFromFlag(navColorValue)
      : railFromNav(railVariant)
  const isLightKind = railKind === 'light-1' || railKind === 'light-2' || railKind === 'light-3'
  if (isLightKind && theme === 'dark') railKind = 'graphite' // light rail glares on the dark page

  const useLightRail = railKind === 'light-1' || railKind === 'light-2' || railKind === 'light-3'
  const DARK_RAIL_SURFACE: Record<'navy' | 'graphite' | 'brand-800' | 'neutral-800', string> = {
    navy: '#17233f',
    graphite: '#2b2d31',
    'brand-800': 'var(--color-primary-800)', // the brand's Primary 800 (per brand)
    'neutral-800': 'var(--color-neutral-800)', // Dim rail
  }
  const LIGHT_RAIL_SURFACE: Record<'light-1' | 'light-2' | 'light-3', string> = {
    'light-1': 'var(--color-neutral-50)',
    'light-2': '#e7eaef',
    // Light 3 = a light brand tint — the brand's Primary 100 mixed 25% with
    // white (per brand), so it reads as a quiet on-brand wash, not the full ramp.
    'light-3': 'color-mix(in srgb, var(--color-primary-100) 25%, #fff)',
  }
  // Light rail — dark-on-light fg tokens. Selected state keeps Option C's soft
  // secondary tint fill, but the active ICON goes near-black and a secondary-700
  // left BAR supplies the ≥3:1 selected indicator. Reused by every light rail
  // (Light 1/2/3) AND the light Nectar-gray steps.
  const lightRailStyle = (surface: string): React.CSSProperties =>
    ({
      ['--color-nav-surface' as string]: surface,
      ['--color-nav-fg' as string]: '#1b1d21',
      ['--color-nav-fg-muted' as string]: '#565a63',
      // Group captions + the "Member since / Expires" meta line. The dark-rail
      // token is white@55%, which on the light rail flattened to #8a8f98 — only
      // 2.6:1 on the lightest surface (fails WCAG AA). #5f636c clears 4.5:1 on
      // every light surface while staying a touch lighter than the idle items.
      ['--color-nav-caption' as string]: '#5f636c',
      ['--color-nav-divider' as string]: 'rgb(0 0 0 / 0.08)',
      ['--color-nav-hover' as string]: 'rgb(0 0 0 / 0.045)',
      // No rail right border — the light rail blends into the content pane
      // (matches the dark rails, which keep this transparent).
      ['--color-nav-border' as string]: 'transparent',
      ['--color-nav-icon-active' as string]: '#1b1d21',
      // Selected-row primary accent on the light rail: darken the icon + left bar
      // to primary-700 (the light primary-200 used on the dark rails is
      // near-invisible on the pale surface). primary-700 clears ≥4.5:1 on the
      // shipped light surfaces.
      ['--color-nav-icon-active-primary' as string]: 'var(--color-primary-700)',
      ['--color-nav-active-bar-primary' as string]: 'var(--color-primary-700)',
      ['--color-nav-active-bar' as string]: 'var(--color-secondary-700)',
    }) as React.CSSProperties
  const darkRailStyle = (surface: string): React.CSSProperties =>
    ({ ['--color-nav-surface' as string]: surface }) as React.CSSProperties

  let navSurfaceStyle: React.CSSProperties
  if (isGrayStep) {
    const g = NECTAR_GRAYS[navColorValue!] ?? NECTAR_GRAYS['100']
    navSurfaceStyle = g.light ? lightRailStyle(g.hex) : darkRailStyle(g.hex)
  } else if (useLightRail) {
    navSurfaceStyle = lightRailStyle(LIGHT_RAIL_SURFACE[railKind as 'light-1' | 'light-2' | 'light-3'])
  } else {
    navSurfaceStyle = darkRailStyle(DARK_RAIL_SURFACE[railKind as 'navy' | 'graphite' | 'brand-800' | 'neutral-800'])
  }

  if (device === 'mobile') {
    return (
      <PlatformMobileShell
        active={active}
        railActive={railActive}
        isMember={isMember}
        onSelect={handleSelect}
        dashboardLayout={dashboardLayout}
        navVariant={navVariant}
        launcher={launcher}
        launcherBackLabel={launcherBackLabel}
        navSurfaceStyle={navSurfaceStyle}
      />
    )
  }

  // With the prototype bar hidden (`?chrome=off`), there's no 40px bar above the
  // app header, so the sticky offsets shift up by 40: the header pins at top:0
  // (handled in Header) and the rail pins right under the 72px header (top:72)
  // instead of below bar+header (112) — no gap, header stays fixed to the top.
  const chromeOff = params.get('chrome') === 'off'
  // The header is 60px on Atlas/Compass (2026-09-24), 72 everywhere else —
  // the same rule `Header` applies. Everything pinned under it (the rails, the
  // Compass player bar, the Rubi rail) reads this, so they move up together.
  // …96 when the two-row Atlas header is up (2026-10-13) — the same
  // `useAtlasHeaderV2` question `Header` asks, desktop only like it.
  const headerHeight = atlasHeaderV2 ? ATLAS_HEADER_V2_HEIGHT : atlasNav ? 60 : 72
  const railTop = (chromeOff ? 0 : 40) + headerHeight
  // The header's REAL bottom edge: in the Demo frame the header also sits under
  // the 38px browser-chrome strip (`Header`'s BROWSER_CHROME_H), which
  // `railTop` does not count.
  const headerBottom = railTop + (device === 'desktop-framed' ? 38 : 0)
  // Where the LEFT RAIL pins. On Atlas it is the header's real bottom edge
  // (2026-09-24, "do not allow the left rail to scroll vertically"): pinned at
  // `railTop` in the Demo frame it sat 38px too high and too tall, so it rode
  // up under the header as the page scrolled.
  const navRailTop = atlasNav ? headerBottom : railTop
  // …and its height leaves out the Demo stage's 44px of dark padding under the
  // window (`.cre-demo-stage`, tokens.css): a rail as tall as the viewport
  // below the header outgrew its column there and was shoved up at the end
  // of the scroll. The column's own white fills the 44px it gives up.
  const stageBottom = atlasNav && device === 'desktop-framed' ? 44 : 0
  const navRailHeight = `calc(100vh - ${navRailTop + stageBottom}px)`
  // `?focus=1` — the locked "kiosk" share view: collapse the left rail so the
  // page is a single content column with no way to navigate to other sections.
  // (The header's Cart / Account / hamburger + logo link are also neutralized —
  // see Header — and `?chrome=off` hides the prototype tools.)
  const focus = params.get('focus') === '1'

  /*
   * THE COMPASS TAKEOVER — `course-launcher-style: compass`.
   *
   * Returned BEFORE the shell grid, not rendered inside it, and that is the
   * whole structural point of the variant. The player draws its own 220px
   * contents sidebar in the space the dashboard rail occupies, so the two
   * cannot share a screen; `lo-fi` keeps the rail and renders in the content
   * column exactly as it always has, a few lines below.
   *
   * THE GLOBAL HEADER SURVIVES THIS because it is not ours — `<Header />` sits
   * in `AppLayout`, ABOVE this component, so an early return here drops the
   * rail and the content column and leaves the header where the design draws
   * it. Nothing had to be rebuilt or lifted.
   *
   * The title and the percentage are the persona's own — `displayedProgressPct`
   * on the path Home renders — for the reason the Study Plan tile's note
   * records: any other source reads the base fixture rather than the demo
   * persona's override, and the player would state a different percentage from
   * the dashboard it just covered.
   */
  /*
   * COMPASS LEARNING — `?section=compass`, the top nav's second destination
   * (Figma 765:3471).
   *
   * RETURNED BEFORE THE SHELL GRID, for the same structural reason the
   * launcher's compass takeover below is: the page draws its own 220px
   * sidebar, so it cannot also sit inside a grid that reserves a column for
   * one. The app header survives either way — `<Header />` is in `AppLayout`,
   * above this component — which is what keeps the top nav on screen with
   * Compass Learning lit, exactly as the frame draws it.
   *
   * ⚠ ABOVE THE LAUNCHER BRANCH ON PURPOSE. If a launcher is somehow open when
   * the section changes, the effect further up closes it — but ordering this
   * first means the nav's own destination wins the frame rather than racing
   * that effect for it.
   */
  if (active === 'compass') {
    /*
     * THE SESSION IS A PARAM ON THIS SECTION, NOT A SECTION OF ITS OWN —
     * `?section=compass&session=1`, what "Start session" opens.
     *
     * A param rather than a new section because leaving the session must land
     * back on Compass Learning, and a section would make Back a guess about
     * where the learner came from. It is still a URL, so the session is
     * deep-linkable and survives a refresh, which a `useState` on this page
     * would not.
     */
    if (params.get('session') === '1') {
      return (
        <CompassLessonVersion
          onExit={() =>
            setParams(
              (prev) => {
                const next = new URLSearchParams(prev)
                next.delete('session')
                /* LAND WHERE THEY CAME FROM (2026-10-16, Jillienne: "Back to
                   Lesson, or Back to Overview (based on where the user came
                   from)"). Leaving a lesson used to drop `session` and
                   nothing else, so `CompassLearningPage` remounted on its
                   default page and a reviewer was bounced to Overview as if
                   they had just arrived; then it always went to Learn, which
                   was wrong for anyone who started from the Tonight card.
                   `sessionFrom` is written when the session opens.

                   ⚠ THE DEFAULT IS `course`, not Overview, because the entry
                   with NO origin is Begin Course from Atlas Home — it opens
                   the session directly and never passes through a Compass
                   page. Learn is the nearest thing to where that walk was.
                   `compassPage` seeds the page once; see the note there for
                   why it is a seed rather than a binding. */
                next.set('compassPage', prev.get('sessionFrom') === 'overview' ? 'overview' : 'course')
                next.delete('sessionFrom')
                return next
              },
              { replace: true },
            )
          }
        />
      )
    }
    return (
      <CompassLearningPage
        onStartSession={(from) =>
          setParams(
            (prev) => {
              const next = new URLSearchParams(prev)
              next.set('session', '1')
              /* Where the learner was when they started, so the way out can
                 say so and go there. */
              if (from) next.set('sessionFrom', from)
              else next.delete('sessionFrom')
              return next
            },
            { replace: true },
          )
        }
        courseTitle={compassFigures.title}
        percentComplete={compassFigures.percentComplete}
        completedLessons={compassFigures.completedLessons}
        totalLessons={compassFigures.totalLessons}
        timeRemaining={compassFigures.timeRemaining}
        onLeave={() => handleSelect('dashboard')}
      />
    )
  }
  if (launcherOpen && launcherStyle === 'compass') {
    /*
     * ⚠ THE PLAYER IS UNCONDITIONAL AGAIN — `dashboard-navigation` ARCHIVED
     * 2026-10-01.
     *
     * A branch stood HERE choosing between this and `CourseContentV2`, the
     * full-screen course page with its own header and no breadcrumb. That was
     * the A/B a moderator assigned per participant; Option 1 won, so the
     * branch, the flag and the demo control all went together. The component
     * is kept unreferenced — see the `dashboard-navigation-ab` row in
     * `archivedItems.ts`, which names this spot as edit 2 of the re-wire.
     */
    return (
      <CompassCoursePlayer
        courseTitle={launchedTitle}
        percentComplete={launchedPercent}
        completedLessons={launcher.meta.completedLessons ?? 0}
        totalLessons={launcher.meta.totalLessons ?? 0}
        onClose={launcher.close}
      />
    )
  }

  return (
    <div
      // Stable hook so the prototype Live-Preview embed can neutralize the
      // `min-height: 100vh` floor (it injects a scoped override into the iframe
      // only, so the real app + full-screen tab keep the floor).
      className="cre-platform-shell-grid"
      style={{
        ...navSurfaceStyle,
        // The Atlas HOME sits on the Compass course pages' warm page
        // (`--color-compass-page`, #f8f6f3), at the designer's request
        // (2026-09-24), so Home and the course read as one surface. Set on the
        // grid so the right filler matches on wide screens; the rail keeps
        // its own white.
        // …and the Course pages too (2026-09-24), which are already on it, so
        // the width past 1440 in Atlas's 1608 window is not a grey stripe.
        // Where pinned content inside the page can stop: the header's bottom
        // edge, the same offset the rails pin at. Read by the Atlas home's
        // sticky left column (`LearnerFocusedBand`).
        ['--cre-shell-top' as string]: `${headerBottom}px`,
        /* EVERY CONTAINER AT 16 on the learner and account pages (2026-11-03,
           Eric's request) — the cards, panels and Quick Links read
           `var(--atlas-card-radius, <their own>)`, so with this unset they
           keep their own corners. Buttons and pills never read it. */
        ...(cardRadius16 ? { ['--atlas-card-radius' as string]: '16px' } : null),
        // Eric/Atlas White's Home is on WHITE (2026-10-12, Eric's request;
        // Figma 312:1649) — the course header keeps its own panel.
        // …and its My Courses and Certificates, WIP's pages on White's white
        // (2026-10-14, Eric's request).
        // …and the account pages in that layout (2026-11-03, Eric's request).
        ...((atlasNav &&
        (active === 'dashboard' || active === 'courses' || active === 'certificates') &&
        isEricAtlasWhiteLike(shellVersion)) || atlasAccountPage
          ? { background: 'var(--color-fixed-light)' }
          : atlasNav && (active === 'dashboard' || active === 'course' || active === 'resources')
            ? { background: 'var(--color-compass-page)' }
            : null),
        // Where the Quick Links card pins — the header's real bottom edge (2026-11-12, Eric).
        ['--atlas-header-bottom' as string]: `${headerBottom}px`,
        display: 'grid',
        /* Rail is a fixed column anchored flush to the viewport's LEFT edge at
           every width (no left filler), so the nav never floats inward on wide
           screens. Any extra width on ultra-wide screens falls to the right
           filler.
        
           220, DOWN FROM 264 — 2026-09-17, the direct ask ("seems excessively
           wide"). Measured: the widest label is "Rubi Insights" at 87px, and a
           row needs 141px for it (3px active border + 12 padding + 17 icon + 10
           gap + 87 + 12 padding) plus the rail wrapper's 20px each side — so
           181px is the floor. 264 left ~83px of slack; 220 leaves 39, which is
           room for a longer label without being a column of air.
        
           THE 44px WENT TO THE CONTENT COLUMN, not away: `264 + 1176 = 1440` is
           the app's own design width, and the prototype frame's
           `min(1440px, …)` cap in tokens.css is justified by that exact sum. So
           `220 + 1220` keeps it — narrowing the rail without moving the total
           would have silently shrunk the shell's intended width. */
        /* The rail narrows to 76 while the launcher is open, and the 144px it
           gives up goes to the CONTENT column — the sum stays 1440 either way,
           for the reason the note above gives. */
        /* The Atlas rail is 260 per its design; the content column gives up
           the 40 so the sum stays 1440. */
        // The Compass COURSE PLAYER fills the window (2026-09-24, the direct
        // ask): its content, player bar and footer take every pixel past the
        // rail, so the 1180 cap and the right filler go (filler kept at 0 so
        // the grid's children do not change).
        /* ⚠ CORRECTED 2026-10-05, AND THE EARLIER NOTE HERE WAS WRONG. The
           merge tested `topNav` FIRST on the grounds that "top nav means no
           rail". That is true for the shipped versions and FALSE for Eric's:
           his `top` arm drops the rail on HOME ONLY and keeps it on every
           inner page, which is the difference between his two top-nav arms.
           Testing `topNav` first flattened that and took his rail off all of
           them — caught by `QeFocusedVersion.test.tsx`, not by the merge.

           So the Atlas versions answer with `atlasNoRail`, which already knows
           about Home, and everything else answers with `topNav`. One question,
           two authorities, and the version decides which one is asked. */
        gridTemplateColumns: atlasNav
          ? profileAdminLayout
          ? // The account pages in admin's layout fill the window (2026-11-19) — their sidebar is at its left edge.
            '0px minmax(0, 1fr) 0px'
          : atlasNoRail
          ? // No rail: the course player still fills the window; every other
            // page centres its usual width (1278 Home, 1180 elsewhere).
            compassCourseRail
            ? '0px minmax(0, 1fr) 0px'
            : `minmax(0, 1fr) minmax(0, ${active === 'dashboard' ? 1278 : 1180}px) minmax(0, 1fr)`
          : compassCourseRail
          ? `${atlasRailW}px minmax(0, 1fr) 0px`
          : active === 'dashboard'
          ? // Atlas HOME: 1278, not 1180 — room for the 750px left column
            // (2026-09-24), a 40px gap and a ~376px right one, inside the 56px
            // gutters: 56 + 750 + 40 + 376 + 56.
            `${atlasRailTrack(1278)} minmax(0, 1278px) 1fr`
          : `${atlasRailTrack(1180)} minmax(0, 1180px) 1fr`
          : topNav
          ? 'minmax(0, 1fr)'
          : railCollapsed
            ? '76px minmax(0, 1364px) 1fr'
            : '220px minmax(0, 1220px) 1fr',
        // Not on the Compass course player, whose content column sizes itself
        // to the window (below) — this floor made the page taller than the
        // window, so the content box ran under the pinned footer.
        minHeight: compassCourseRail ? undefined : 'calc(100vh - 64px)',
        // The rail's collapse slides: the first track eases between its two
        // widths, and the content column takes up what it gives (Atlas only).
        transition: atlasRailToggle ? `grid-template-columns ${ATLAS_RAIL_SLIDE}` : undefined,
      }}
    >
      {/* THE RAIL IS THE WHOLE OF OPTION 1. Under `nav-placement: top` it is
          not hidden or collapsed — it does not render, and the grid above has
          no column for it, so the content is not sitting in a shell with an
          empty gutter where the nav used to be. */}
      {/* ⚠ `atlasNav ||` — the Atlas versions ALWAYS render this column, even
          with no rail in it. That is Eric's own arrangement (the column stays
          so the grid's cells do not shift; `atlasNoRail` empties it below) and
          the merge overrode it with main's `topNav`, which drops the column
          outright. Both are right for their own versions. */}
      {(atlasNav || !topNav) && (
        <>
        {/* Left nav rail — flush-left column. In the locked kiosk share view
            (`?focus=1`) the rail stays VISIBLE but is made `inert` (below), so a
            tester sees the full nav yet can't click into any other section. */}
        <div
          // Marks the Atlas rail so a skin can re-palette it alone (XCEL's rail
          // takes the Compass colours — tokens.css, 2026-10-06).
          data-atlas-rail={atlasNav ? '' : undefined}
          style={{
            /* ⚠ THE TWO BRAND COLOURS, PINNED ON THE COLUMN — 2026-09-29.

               Option 3 draws the rows in the Compass sidebar's treatment, which
               reads `--color-text-secondary` and `--color-primary-500`. Inside
               this column those resolved to the BASE ramp (#4f4f4f and the teal
               #028f81) rather than XCEL's (#666666 / #2d5872) — measured on the
               rendered rows, not guessed — so the same token name produced a
               different colour here than on the Compass page.

               The fix is the shape `lightRailStyle` already uses for the nav
               tokens: capture the value ONCE here, where it resolves correctly,
               under names of our own. These aliases are ordinary (unregistered)
               custom properties, so they inherit down to the rows normally —
               which is the half the originals were not doing.

               ⚠ ALIASES, NOT LITERALS. They still point at the brand tokens, so
               a brand switch still moves them; pinning `#666666` here would
               have fixed XCEL and broken the other five. */
            ['--color-rail-row-idle' as string]: 'var(--color-text-secondary)',
            ['--color-rail-row-active' as string]: 'var(--color-primary-500)',
            /* ⚠ FOUR SURFACES ON ONE PROPERTY, MERGED 2026-10-05 — Eric's two
               (no rail, or mid-collapse, go transparent; Atlas takes its own
               surface) and main's `plainRail`, which drops the fill on Home
               under `nav-rail-surface: none`. Atlas is tested BEFORE
               `plainRail` because both can be true at once and the Atlas
               surface is the more specific statement of the two. */
            background:
              atlasNoRail || atlasRailClosedNow
                ? 'transparent'
                : atlasNav
                ? 'var(--color-atlas-nav-surface)'
                : plainRail
                ? 'transparent'
                : 'var(--color-nav-surface)',
            // Collapsing: the column CLIPS the 260px rail (`clip`, not `hidden`,
            // which would make it the sticky rail's scroll box and unpin it),
            // and its surface and rule fade with the slide.
            ...(atlasRailToggle
              ? {
                  overflowX: 'clip' as const,
                  transition: `background-color ${ATLAS_RAIL_SLIDE}, border-color ${ATLAS_RAIL_SLIDE}`,
                }
              : null),
            // Rail right border — transparent in every mode (the rail blends
            // into the content pane); kept as a token hook in case a separator
            // is wanted later.
            // The Compass rail's own rule is the design's #d9d9d9, a shade apart
            // from the Atlas rail's #dfe3eb.
            borderRight: atlasNoRail
              ? 'none'
              : atlasRailClosedNow
              ? // No border at all closed: the column CLIPS at its inner edge,
                // so even a transparent 1px border cut off the toggle's own right
                // rule (its last pixel) — 2026-10-01.
                'none'
              : compassCourseRail
              ? '1px solid var(--color-compass-rail-rule)'
              : atlasNav
              ? '1px solid var(--color-atlas-nav-rule)'
              : '1px solid var(--color-nav-border)',
          }}
        >
          {/* Pin the rail: sticky within its column so it never scrolls away with
              page content. Height = viewport minus the sticky chrome above (72px
              header, +40px prototype bar when the bar is shown). The column
              stretches to full content height, so its surface fills below the
              pinned rail on long pages; the rail's own overflow logic handles
              short viewports. `inert` in focus mode disables every rail control
              (mouse + keyboard) while keeping it visible + on-brand. */}
          {atlasNoRail ? null : (
          <div
            inert={focus || undefined}
            style={{
              position: 'sticky',
              top: navRailTop,
              height: navRailHeight,
              /* Gutters from `PlatformSideNav`, which owns them: the collapse
                 toggle's negative margin cancels this exact value to sit flush on
                 the rail's right edge, and the collapsed 8 is what leaves a 76px
                 column room for a 20px icon over its label. */
              /* 12 ABOVE, RESTORED — 2026-09-17, the direct ask, and it reverses
                 a change made earlier the same day for a reason that no longer
                 holds.

                 It went to 0 to "shift this up" while the collapse toggle sat at
                 the TOP of the rail: that gave the nav a 28px row above the
                 groups, so the 12 was pushing an already-lowered list further
                 down and the rail started 12px below the content column.

                 The toggle moved to the foot, below Get Help. With nothing above
                 Home any more, 0 put the first row hard against the header's
                 bottom edge — so the padding is doing its original job again
                 rather than compounding a gap that has gone. */
              /* ⚠ TWO ARMS, MERGED 2026-10-05. Atlas keeps its design's
                 12 / 20 / 24; every other rail takes main's `loweredRail` — the
                 MEASURED 28 that lines the first nav row up with the content
                 column's first card under `nav-rail-surface: none-aligned`.
                 Neither is a nudge; re-measure the 28 if either the rail's
                 padding or that first card moves. */
              padding: atlasNav
                ? `12px ${RAIL_GUTTER}px 24px`
                : `${loweredRail ? 28 : 12}px ${
                    railCollapsed ? RAIL_GUTTER_COLLAPSED : RAIL_GUTTER
                  }px 40px`,
              boxSizing: 'border-box',
              // A subtle cue that the nav is locked, without looking broken.
              opacity: focus ? 0.85 : undefined,
              // Atlas: the rail's own width whatever its column is, so nothing
              // reflows as it collapses — the column clips it instead.
              ...(atlasRailToggle ? { width: ATLAS_RAIL_W } : null),
            }}
          >
            {atlasRailToggle ? (
              <AtlasRailToggle
                closed={atlasRailClosed}
                onToggle={() => setAtlasRailClosed((c) => !c)}
                besideBar={compassCourseRail}
              />
            ) : null}
            <div
              id="cre-atlas-rail-body"
              inert={atlasRailClosedNow || undefined}
              className={atlasRailToggle ? 'cre-atlas-rail-slide' : undefined}
              style={
                atlasRailToggle
                  ? {
                      transform: atlasRailClosedNow ? 'translateX(-100%)' : 'translateX(0)',
                      visibility: atlasRailClosedNow ? 'hidden' : 'visible',
                      transition: `transform ${ATLAS_RAIL_SLIDE}, visibility 0s linear ${atlasRailClosedNow ? ATLAS_RAIL_MS : 0}ms`,
                    }
                  : undefined
              }
            >
            {/* AUTO-COLLAPSED while the Compass launcher is open — 2026-09-17,
                the direct ask. Driven by `launcherOpen`, the same flag that
                already blanks the rail's active state, so the two cannot get out
                of step: a rail that highlighted nothing AND stayed full width
                would be the worst of both. */}
            {/* On Atlas, the COURSE page swaps the rail for the course's own
                (Figma 49:3536); its breadcrumb's home icon is the way back. Keyed
                on `active`, not `railActive`: the launcher opening over the
                course blanks the rail's highlight, and must not swap the rail. */}
            {/* COMPASS LMS COURSE LEFT RAIL NAVIGATION (Figma 49:2922) — on the
                course's own "Course" page, i.e. an actual Compass course page.
                The ONLY page using it today; see `AtlasCompassCourseRail`. */}
            {compassCourseRail ? (
              <AtlasCompassCourseRail
                onHome={() => handleSelect('dashboard')}
                onOverview={() => selectCoursePage('overview')}
                onGetHelp={() => handleSelect('support')}
              />
            ) : atlasNav && active === 'course' ? (
              <AtlasCourseSideNav
                page={coursePage}
                onSelectPage={selectCoursePage}
                onHome={() => handleSelect('dashboard')}
              />
            ) : atlasNav ? (
              <AtlasCompassSideNav active={railActive} onSelect={handleSelect} />
            ) : (
              <PlatformSideNav
                /* OPTION 3's RAIL — no group captions, and rows drawn the way
                   Compass Learning draws them, so the two columns read as one
                   component. Both are Option 3 only: Option 2 is the shipped
                   rail and has to stay the control condition. */
                captions={navPlacement === 'hybrid' ? false : undefined}
                compassRows={navPlacement === 'hybrid'}
                active={railActive}
                onSelect={handleSelect}
                variant={navVariant}
                hiddenSections={trimmedRailSections}
                /* COMPASS LEARNING AS A RAIL ROW — 2026-10-01, and it closes the
                   gap the left-nav arm shipped with: the top nav carries Compass
                   as its second pill, and under the rail there was no control for
                   it ANYWHERE, so the destination the whole branch was built
                   around was reachable only by deep link on half the options.

                   ⚠ THIS REVERSES THE NOTE ON `compass` IN `PlatformSideNav`,
                   deliberately. That note kept it off the rail so the two
                   navigations would not "offer different things" — written when
                   the rail held seven rows and the header three. Under the
                   restructure both arms are meant to reach the SAME five places
                   (Home, Compass, My Courses, Certificates, Help) and differ only
                   in where the controls sit, so the row is what makes them
                   comparable rather than what breaks it.

                   EXPLORATION ONLY. `navExploration`, not `navPlacement ===
                   'left'` — those read the same under the flag but the second is
                   also true with the flag OFF, which would put a Compass row in
                   the shipped rail for everyone. */
                compassRow={navExploration && navPlacement === 'left'}
                collapsed={railCollapsed}
                /*
                 * NO TOGGLE ON TESTING — 2026-09-21, the direct ask ("hide the
                 * collapse menu"). ONE WITHHELD PROP, which is the mechanism the
                 * rail already documents ("Omitted → no toggle renders, which is
                 * what the kiosk/menu embeds want") and the same shape as
                 * `onOpenLearningPath={qeFocused ? undefined : …}` on the band.
                 *
                 * `collapsed` is still PASSED, deliberately. The launcher
                 * auto-collapse is not the learner's control and must keep working:
                 * hiding the toggle removes the manual affordance, not the state.
                 */
                onToggleCollapse={
                  testingLayout
                    ? undefined
                    : () =>
                        setCollapseOverride({ scope: launcher.courseId, collapsed: !railCollapsed })
                }
              />
            )}
            </div>
          </div>
          )}
        </div>
        </>
      )}
      {/* Content column carries no padding of its own — every section is
          wrapped in `SectionShell`, which owns the uniform 40px gutter + the
          rail-matched title. When a course launcher is open, it replaces the
          section in place (the rail stays). */}
      {/* On the Compass Course page the column is a flex COLUMN, so the player
          area below the bar can stretch to the grid row's full height — the
          footer's container then reaches the page's base and the footer stays
          pegged to it at the end of the scroll (it rode up 48px before). */}
      <div
        style={{
          minWidth: 0,
          ...(compassCourseRail ? { display: 'flex', flexDirection: 'column' as const } : null),
          /* Under the top nav this column IS the page, so it carries the
             centering the rail's flush-left grid used to make unnecessary.
             1172 is the design's own content width — Figma 765:3801 insets it
             110 either side of a 1392 frame — and `SectionShell`'s 40px gutter
             lives inside it, unchanged.
             ⚠ NOT on the Compass COURSE PLAYER (2026-10-06, Eric's request): its
             content, player bar and footer fill whatever the rails leave, at
             every rail state — the 1172 cap (arriving with the 2026-10-05
             merge) boxed them into the middle with gaps either side. */
          /* Eric/Atlas White's Home takes the grid's full 1278 (2026-10-12):
             its left rail, page and exam-date rail need it. …and WIP's
             (2026-10-13): its course card grew to 846 (a 750 content area). */
          // Not the account pages in admin's layout (2026-11-19): they run the window's width, sidebar at its edge.
          ...(topNav && !compassCourseRail && !profileAdminLayout
            ? {
                maxWidth:
                  active === 'dashboard' && (shellVersion === 'eric-atlas-v3' || isEricAtlasWhiteLike(shellVersion))
                    ? 1278
                    : /* My Courses: wide enough for three 265 cards beside Quick Links — the 1172 grows by what they need
                         (2026-11-12, Eric: "allow three columns on a row, increasing the width of the body if needed"). */
                      active === 'courses'
                      ? MY_COURSES_PAGE_W
                      : 1172,
                width: '100%',
                /* My Courses grows to the RIGHT of the 1180 frame, not about its centre, so its left edge — and Quick Links
                   with it — stays where every other page has it (2026-11-12, Eric: "keep it positioned horizontally in the
                   same place"). */
                ...(active === 'courses'
                  ? { width: MY_COURSES_PAGE_W, marginLeft: 4, marginRight: 1172 + 4 - MY_COURSES_PAGE_W }
                  : { margin: '0 auto' }),
              }
            : null),
        }}
      >
        {/* ⚠ 56 ON HYBRID V1, matching the gutter its section below takes (see
            the `padding` on that `<section>`). Everything else keeps the shared
            40 — the greeting lines up with the card it heads either way, which
            is the thing that has to stay true. */}
        {homeHeader && !launcher.courseId ? (
          <HomePageHeader align={hybridVersion ? { inset: 56, maxWidth: 1200 } : undefined} />
        ) : null}
        {/* Same slot as Home's header and for the same reason: it sits ABOVE
            `SectionPanel` so the section keeps its own 40px gutter without the
            header being nested inside the padded `<section>`. `SectionShell`
            drops its top gutter in exchange — see `headerAbove` there. */}
        {/* The Quick Links' sheets over a section page, so they open where you are (2026-11-10) — see AtlasInfoSheets. */}
        {atlasNav && active !== 'dashboard' ? <AtlasInfoSheets /> : null}
        {sectionHeader && !launcher.courseId && !profileAdminLayout ? (
          // Atlas: its own copy — Serif H1 title, FA angle-left crumb (2026-10-06).
          atlasNav ? (
            <AtlasSectionPageHeader
              /* "My Certificates" on the Atlas pages (2026-11-02): the heading
                 read "Certificates" while the only link that reaches it — the
                 Quick Links row — said "My Certificates", and My Courses next
                 to it already carries the possessive.
                 ⚠ NOT `SECTION_TITLES`, deliberately. That map also labels the
                 left rail, the section tabs and the breadcrumb on every other
                 version; renaming it there would rename the nav for Testing,
                 Testing 2/3 and Hybrid as well. This is the page's own
                 heading, and only on the Atlas chrome that draws it. */
              // "Certificates and Transcripts" since 2026-11-18 (Eric), to match its Quick Links row; written with an
              // ampersand since 2026-11-19 (Eric), here and on the Quick Links row alike — the heading and the path's
              // last crumb both read it.
              title={active === 'certificates' ? 'Certificates & Transcript' : SECTION_TITLES[active]}
              onBack={() => handleSelect('dashboard')}
              /* THE MY ACCOUNT PAGES' PATH — "Home / My Account / Profile" on every width (2026-11-10, Eric; until then the
                 phone's alone, and through Profile: "Home / Profile / Transcripts"). My Account opens its first page, Profile. */
              // …and since 2026-11-12 (Eric: "remove My Account from the breadcrumb") just "Home / Profile".
              crumbs={undefined}
              // Every section page of the End-to-End family a path too since the same day — the Quick Links pages read "Home /
              // My Courses", "Home / My Certificates" (Eric: "make the quick links pages breadcrumb align with the profile pages").
              // Hybrid and the other Atlas versions keep Back to Home.
              path={isAccountSection(active) || isE2ELikeVersion(shellVersion)}
              // No crumb on the profile pages while their own nav stands beside them (2026-11-19, Eric).
              noCrumb={accountRailFrame && profileNavFlag}
              // My Courses centres its content; the header follows it — until
              // the rail goes and the cards run full width (2026-11-02).
              contentWidth={
                ((active === 'courses' || wipCertificates) && !atlasQuickLinksHidden) || accountRailFrame
                  ? ATLAS_MY_COURSES_WIDTH
                  : undefined
              }
              indent={e2eSectionIndent}
              // …and 16 lower, so the crumb's top is Quick Links' top (2026-11-03).
              extraTop={e2eSectionIndent != null ? E2E_PAGE_DROP : undefined}
            />
          ) : (
          <SectionPageHeader
            title={SECTION_TITLES[active]}
            onBack={() => handleSelect('dashboard')}
          />
          )
        ) : null}
        {launcher.courseId ? (
          <CourseLauncherView
            courseId={launcher.courseId}
            onBack={launcher.close}
            backLabel={launcherBackLabel}
          />
        ) : resourceLauncher.resourceId ? (
          <ResourceLauncherView
            resourceId={resourceLauncher.resourceId}
            onBack={resourceLauncher.close}
          />
        ) : compassCourseRail ? (
          /* THE PLAYER, REARRANGED — Figma 170:1037 / 170:1213 / 170:1331 /
             170:1362, 2026-10-01, the designer's request. The RUBI RIGHT RAIL
             now runs the full height beside the player — its header level with
             the controls bar — and the bar spans only the content column. Open,
             the bar has no Rubi button (the rail's own close is the way out);
             closed, the rail slides out right, the column widens to fill the
             window, and the bar's Rubi button comes back at its right end.
             It was bar-over-both, with the rail pinned under the bar. */
          <div style={{ display: 'flex', alignItems: 'stretch', flex: '1 1 auto' }}>
            {/* At least the window's remaining height, as a column, so the
                navigation footer sits at the bottom of the window even when
                the lesson is short — and stays pinned there when it is long. */}
            <div
              style={{
                flex: '1 1 0',
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                // From the header's REAL bottom edge, less the Demo stage's 44px
                // (the left rail's arithmetic, `navRailHeight`), so the content
                // box ends 56px above the footer instead of running under it.
                // The bar is inside this column now, so it is not subtracted.
                minHeight: `calc(100vh - ${headerBottom + stageBottom}px)`,
                // The course content sits on the Compass Overview's warm page
                // (`--color-compass-page`, #f8f6f3) — one surface for a
                // course's pages (2026-09-24). The footer keeps its own white.
                background: 'var(--color-compass-page)',
              }}
            >
              {/* COMPASS COURSE PLAYER CONTROLS BAR — pinned at the header's
                  real bottom edge (`headerBottom`), the same line the rails
                  pin at. See `AtlasCompassPlayerBar`. */}
              <AtlasCompassPlayerBar
                stickyTop={headerBottom}
                rubiOpen={rubiOpen}
                onRubi={() => setRubiOpen(true)}
                onClose={() => selectCoursePage('overview')}
              />
              {/* COMPASS COURSE CONTENT (Figma 49:3338, 2026-09-24) — replaces the
                  page's "Course" heading: a box that fills the column between
                  the player bar and the footer, 56px in on every side. */}
              {/* The page keeps its <h1>, hidden — the visible heading went. */}
              <h1 className="cre-visually-hidden">Course</h1>
              <CompassCourseContent />
              {/* COMPASS COURSE NAVIGATION FOOTER (Figma 31:1221). */}
              <AtlasCompassCourseFooter />
            </div>
            {/* Always mounted here, so it can slide OUT as well as in; `open`
                drives the motion. Pinned at the header's bottom edge, beside
                the bar rather than under it. */}
            <AtlasCompassRubiRail
              open={rubiOpen}
              stickyTop={headerBottom}
              bottomInset={stageBottom}
              onClose={() => setRubiOpen(false)}
            />
          </div>
        ) : (
          <SectionPanel
            active={active}
            isMember={isMember}
            onSelect={handleSelect}
            dashboardLayout={dashboardLayout}
            onOpenResource={resourceLauncher.open}
            onOpenLearningPathDetail={openLearningPathDetail}
          />
        )}
      </div>
      {/* Right filler — page background (absorbs extra width beyond 1440). */}
      <div aria-hidden />
    </div>
  )
}

/** In-shell Learning Launcher — the standalone `CourseDetailPage` (Figma
 *  "Learning Launcher") embedded in the content column so the left rail stays,
 *  opened by clicking a Jump Back In card. The launcher has no rail item of its
 *  own, so the rail shows nothing active (see PlatformShellBody); orientation is
 *  carried by this single contextual "Back to {origin}" link, which names the
 *  section the learner came from and returns there. No breadcrumb. */
function CourseLauncherView({
  onBack,
  backLabel,
}: {
  /* `courseId` is still PASSED by the caller and deliberately not destructured:
     the placeholder does not need it, and a restored `CourseDetailPage` does.
     Dropping it from the signature would make putting the page back a change at
     two call sites instead of one. */
  courseId?: string
  onBack: () => void
  backLabel: string
}) {
  return (
    <section style={{ padding: '24px 40px 64px' }}>
      <button
        type="button"
        onClick={onBack}
        className="cre-link-action"
        aria-label={`Back to ${backLabel}`}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          background: 'transparent',
          border: 'none',
          padding: 0,
          marginBottom: 16,
          cursor: 'pointer',
          fontFamily: 'var(--font-body)',
          fontSize: 14,
          fontWeight: 600,
          color: 'var(--color-action)',
        }}
      >
        <ArrowLeft size={14} aria-hidden />
        Back to {backLabel}
      </button>
      {/* A LO-FI PLACEHOLDER, where `<CourseDetailPage courseId embedded />`
          rendered — 2026-09-17, the direct ask: "remove this entire section,
          and place a large lo-fi square with simple message, this is where
          Compass Course content will live."

          WHY THIS IS A CALL-SITE CHANGE AND NOT A DELETION. `CourseDetailPage`
          is 638 lines and has TWO consumers: this launcher and the standalone
          `/courses/:id` route. Only the launcher is the Compass surface, so the
          page itself is untouched and still renders in full at its own route —
          nothing is archived, nothing is lost, and restoring this is swapping
          one element back.

          WHAT IT WAS SHOWING, and why a placeholder is the more honest state:
          the embedded page drew the Figma "Learning Launcher" against the
          catalogue fixture, which for this course meant `mm/dd/yyyy` for both
          Enrolled and Expires, "Not Started · 0%" under a resume action, a
          two-item table of contents, and an Enroll button on a course the
          learner is 62% through. A reviewer reading that would take it for the
          course player rather than for scaffolding. */}
      <div style={launcherPlaceholderStyle}>
        <LoFiWidgetBody rows={4} ariaLabel="Compass course content — placeholder" />
        <p style={launcherPlaceholderTextStyle}>
          This is where Compass Course content will live.
        </p>
      </div>
    </section>
  )
}

/* A LARGE square-ish block, not a full-height panel: it has to read as a
   reserved AREA rather than as a page that failed to load, and the "Back to
   {origin}" link above it has to stay in view so the learner is never stranded
   in it.
   
   `aspectRatio` with a `maxHeight` cap: square at a narrow column, and on a
   wide one it stops growing rather than pushing the link off screen. */
const launcherPlaceholderStyle: CSSProperties = {
  aspectRatio: '1 / 1',
  maxHeight: 560,
  minHeight: 320,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 24,
  padding: 40,
  borderRadius: 'var(--radius-lg)',
  /* The recessed fill the Jump Back In card uses, so the placeholder reads as
     the product's own empty surface rather than as a debug box. No border, for
     the reason that card has none: a stroke round a flat recessed fill reads as
     a card that has lost its edge. */
  background: 'color-mix(in srgb, var(--color-primary-500) 5%, var(--color-neutral-100))',
}

const launcherPlaceholderTextStyle: CSSProperties = {
  margin: 0,
  maxWidth: 360,
  textAlign: 'center',
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  lineHeight: '20px',
  color: 'var(--color-text-secondary)',
}

/** In-shell Resource Library resource viewer — the standalone
 *  `ResourceDetailPage` (Figma node 63:15230) embedded in the content column so
 *  the left rail stays, opened by clicking a Resource Library card. The
 *  ResourceDetailShell renders its own "Back to Resource Library" control (wired
 *  to `onBack`); this wrapper just supplies the 40px column gutter. */
function ResourceLauncherView({ resourceId, onBack }: { resourceId: string; onBack: () => void }) {
  return (
    <section style={{ padding: '24px 40px 64px' }}>
      <ResourceDetailPage resourceId={resourceId} embedded onBack={onBack} />
    </section>
  )
}

/* ------------------------------------------------------------------ *
 * Mobile shell (PrototypeBar → Mobile, 390px frame)
 *
 * A native-feeling single-column layout that replaces the desktop left rail:
 *   - top: the existing slim app Header (logo + utility icons) — already
 *     rendered by AppLayout inside the device frame.
 *   - a navy profile band (avatar + welcome + Passport Lite badge + dates),
 *     standing in for the rail's profile header (dashboard section only).
 *   - the active rail section's body, reused via `renderBody` at a mobile
 *     (16px) gutter; the dashboard is forced to the single-column `stacked`
 *     layout.
 *   - a fixed bottom tab bar (Dashboard · Learning · Courses · Explore ·
 *     Account) — the mobile primary nav. Design: Dash_Mobile.pdf.
 *
 * This is the foundation increment — the chrome + wiring + navigation. The
 * exact per-section content (the CLP/JBI cards, h-scroll rails, Career Tools)
 * gets mobile-specific polish in follow-ups.
 * ------------------------------------------------------------------ */

type LauncherLike = { courseId: string | null; close: () => void }

function PlatformMobileShell({
  active,
  railActive,
  isMember,
  onSelect,
  dashboardLayout,
  navVariant,
  launcher,
  launcherBackLabel,
  navSurfaceStyle,
}: {
  active: PlatformSection
  railActive: PlatformSection
  isMember: boolean
  onSelect: (id: PlatformSection) => void
  dashboardLayout: DashboardLayout
  navVariant: PlatformNavVariant
  launcher: LauncherLike
  launcherBackLabel: string
  navSurfaceStyle?: React.CSSProperties
}) {
  const isDashboard = active === 'dashboard'
  // Pluralize the Learning Path title only in V2 (multi-path landing) with 2+
  // paths; V1 opens a single path, so it stays singular "Learning Path".
  const multiplePaths = useLearningPathSummariesForBrand().length > 1
  const lpVersion = useFeatureFlag('learning-path-version').variant ?? 'v1'
  const pluralLP = lpVersion === 'v2' && multiplePaths
  // Mobile keeps the dashboard's chosen layout family — `marketing-focused`
  // (default) + `learner-focused` render their joined top band, which stacks its
  // two halves vertically at phone width. (The rebrand only ships these two, so
  // no remap is needed.)
  const layout = dashboardLayout
  return (
    <div
      style={{
        ...navSurfaceStyle,
        display: 'flex',
        flexDirection: 'column',
        minHeight: 'calc(100vh - 112px)',
        background: 'var(--color-surface-page)',
      }}
    >
      {/* Scroll body — clip horizontal overflow so the dashboard's full-bleed
          bands (negative-margin desktop bleeds) can't force a sideways scroll. */}
      <div style={{ flex: 1, overflowX: 'hidden', paddingBottom: 24 }}>
        {launcher.courseId ? (
          <CourseLauncherView
            courseId={launcher.courseId}
            onBack={launcher.close}
            backLabel={launcherBackLabel}
          />
        ) : isDashboard ? (
          <>
            <MobileProfileBand isMember={isMember} onSelect={onSelect} />
            {/* No top padding — the full-bleed Learning Path band butts directly
                against the navy profile band above (continuous navy header). */}
            <div style={{ padding: '0 16px 8px' }}>
              {renderBody('dashboard', isMember, onSelect, layout)}
            </div>
          </>
        ) : (
          <div style={{ padding: '20px 16px 8px' }}>
            <h1
              style={{
                margin: '0 0 16px',
                fontFamily: 'var(--font-heading)',
                fontWeight: 600,
                fontSize: 24,
                lineHeight: '30px',
                color: 'var(--color-text-primary)',
              }}
            >
              {titleFor(active, pluralLP)}
            </h1>
            {renderBody(active, isMember, onSelect, layout)}
          </div>
        )}
      </div>
      {/* The rail lives in a hamburger drawer (opened from the header). While the
          launcher is open, `railActive` shows nothing active (mirrors desktop). */}
      <MobileNavDrawer
        active={railActive}
        onSelect={onSelect}
        navVariant={navVariant}
        /* Derived from the SAME constant the desktop rail uses, off the layout
           this shell already has — so the phone and the desktop cannot show
           different sets. Re-deriving it here rather than threading a prop down
           keeps one owner for the rule. */
        hiddenSections={hiddenRailSectionsFor(dashboardLayout)}
      />
    </div>
  )
}

/** Navy profile band — the mobile stand-in for the rail's profile header.
 *  Avatar + "Welcome back, {name}" + (member) Passport Lite badge + member
 *  dates, or (non-member) a status line + "Explore Plans" CTA. */
function MobileProfileBand({
  isMember,
  onSelect,
}: {
  isMember: boolean
  onSelect: (id: PlatformSection) => void
}) {
  const { brand, user, tierLabel, tierTone, avatarTier } = useAccount()
  const hasMembershipBand = supportsMembership(brand)
  const name = `${user.firstName} ${user.lastName}`
  const memberSinceYear = user.memberSinceMonthYear.split(' ').pop()
  const dates = user.planExpiresOn
    ? `Member since ${memberSinceYear} · Expires ${user.planExpiresOn}`
    : `Member since ${memberSinceYear}`
  return (
    <div
      style={{
        background: 'var(--color-nav-surface)',
        padding: '18px 16px',
        display: 'flex',
        alignItems: 'center',
        gap: 14,
      }}
    >
      <Avatar
        size={52}
        initials={user.initials}
        imageUrl={user.avatarUrl}
        alt={name}
        tier={avatarTier}
      />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0 }}>
        <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--color-nav-fg-muted)' }}>
          Welcome back,
        </span>
        <span
          style={{
            fontFamily: 'var(--font-heading)',
            fontWeight: 600,
            fontSize: 19,
            lineHeight: '24px',
            color: 'var(--color-nav-fg)',
          }}
        >
          {name}
        </span>
        {/* No membership ⇒ no badge, no dates, and no "Explore Plans" CTA —
            the band is just the avatar + name. `tierLabel` is already null for
            such a brand (see `tierLabelFor`), so this guard is what stops the
            `?? 'Member'` fallback printing a tier that does not exist. */}
        {!hasMembershipBand ? null : isMember ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, alignItems: 'flex-start' }}>
            <MembershipBadge label={tierLabel ?? 'Member'} tone={tierTone} icon={tierBadgeIcon(tierTone)} />
            <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--color-nav-caption)' }}>
              {dates}
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onSelect('membership')}
            style={{
              alignSelf: 'flex-start',
              background: 'transparent',
              border: 'none',
              padding: 0,
              marginTop: 2,
              cursor: 'pointer',
              fontFamily: 'var(--font-body)',
              fontSize: 13,
              fontWeight: 700,
              color: 'var(--color-cta-300)',
            }}
          >
            Explore Plans →
          </button>
        )}
      </div>
    </div>
  )
}

/** Mobile nav drawer — the mobile primary nav, opened by the header hamburger
 *  (state shared via `useMobileNav`). Slides in from the left over the content,
 *  scoped to the phone frame (the device frame uses no transform, so a viewport
 *  `fixed` overlay is centered to the frame width instead of covering the whole
 *  browser). It reuses the real `PlatformSideNav` rail, so the menu stays in
 *  sync with the desktop nav; selecting a row switches the section + closes. */
function MobileNavDrawer({
  active,
  onSelect,
  navVariant,
  hiddenSections,
}: {
  active: PlatformSection
  onSelect: (id: PlatformSection) => void
  navVariant: PlatformNavVariant
  hiddenSections?: readonly PlatformSection[]
}) {
  const { open, setOpen } = useMobileNav()
  if (!open) return null
  const close = () => setOpen(false)
  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        bottom: 0,
        // Center the overlay over the phone frame (390px), since the frame
        // itself is `margin: 0 auto` with no transform to scope `fixed` to.
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'min(390px, 100vw)',
        zIndex: 60,
      }}
    >
      {/* Backdrop — click to dismiss. */}
      <button
        type="button"
        aria-label="Close menu"
        onClick={close}
        style={{
          position: 'absolute',
          inset: 0,
          border: 'none',
          padding: 0,
          background: 'rgb(0 0 0 / 0.5)',
          cursor: 'pointer',
        }}
      />
      {/* Sliding panel — the real rail on the dark surface. */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          width: 300,
          maxWidth: '86%',
          background: 'var(--color-nav-surface)',
          padding: '16px 16px 32px',
          overflowY: 'auto',
          boxShadow: '2px 0 24px rgb(0 0 0 / 0.4)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 4 }}>
          <button
            type="button"
            aria-label="Close menu"
            onClick={close}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 36,
              height: 36,
              borderRadius: 'var(--radius-pill)',
              border: 'none',
              background: 'var(--color-nav-hover)',
              color: 'var(--color-nav-fg-muted)',
              cursor: 'pointer',
            }}
          >
            <X size={18} aria-hidden />
          </button>
        </div>
        <PlatformSideNav
          active={active}
          onSelect={(id) => {
            onSelect(id)
            close()
          }}
          variant={navVariant}
          /* Threaded so the phone menu and the desktop rail cannot show
             different sets — this drawer reuses the real rail precisely so the
             two stay in sync, and a trim applied to one of them would undo
             that. It already renders no collapse toggle (no `onToggleCollapse`),
             so the other half of this version's trim needs nothing here. */
          hiddenSections={hiddenSections}
        />
      </div>
    </div>
  )
}

/** Section title = the rail label for that section. The shell owns this
 *  single title; each embedded page hides its own (subtitles stay). */
const SECTION_TITLES: Record<PlatformSection, string> = {
  dashboard: 'Home',
  compass: 'Compass Learning',
  'study-plan': 'Study Plan',
  course: 'Course',
  readiness: 'Readiness',
  recommended: 'Recommended for You',
  'learning-path': 'Learning Path',
  courses: 'My Courses',
  certificates: 'Certificates',
  podcasts: 'Podcasts',
  catalog: 'Browse Catalog',
  resources: 'Resources',
  'm-whats-new': "What's New",
  'm-learning-library': 'Resource Library',
  'm-exam-prep': 'Exam & Cert Prep',
  'm-career-tools': 'Rubi Insights',
  'm-more': 'Partner Offers',
  membership: 'Membership',
  support: 'Help & Support',
  profile: 'Profile',
  notifications: 'Notifications',
  transcripts: 'Transcripts',
  purchases: 'My Purchases',
  'gift-recipients': 'Purchased for Others',
}

/**
 * Side gutter for the account sections only — narrower than the 40px every
 * other section uses, because these are the only ones carrying a second nav
 * level (the 208px `AccountSubNav`) inside the same column. Paired with the
 * matching gap in `AccountSectionLayout`.
 *
 * Trade-off, deliberately accepted: the section `<h1>` now sits 16px further
 * left on an account section than on a My Learning / Explore one, so the
 * heading shifts slightly when switching between the two groups. Every hero
 * treatment was aligned to a single 40px-left `<h1>` for exactly that reason —
 * if the shift reads worse than the reclaimed width, put this back to 40 and
 * take the space out of `AccountSectionLayout`'s gap instead.
 */
const ACCOUNT_SECTION_GUTTER = 24

/** Section title, pluralizing "Learning Path" → "Learning Paths" only when the
 *  V2 multi-path landing is in play (matches the rail label). V1 (single path +
 *  Switch) always reads the singular. */
function titleFor(
  active: PlatformSection,
  pluralLP: boolean,
  coursePageParam: string | null = null,
): string {
  if (active === 'learning-path' && pluralLP) return 'Learning Paths'
  // The Course section is titled by the SUB-PAGE you are on (2026-09-22) —
  // "Overview" on landing, "Flashcards" after picking that row — so the page
  // heading and the course rail's breadcrumb name the same place. "Course" is
  // the section; nobody is ever on a page called that.
  if (active === 'course') return atlasCoursePageFor(coursePageParam).label
  return SECTION_TITLES[active]
}

/** Explore-group sections that lead with the brand `MembershipSectionHero`
 *  (gradient/plain via the hero-style flag; the hero owns the section `<h1>`) —
 *  the five Membership sections plus Course Catalog (also an Explore item, so
 *  it inherits the darker Explore hero rather than the light one). */
const HERO_SECTIONS: readonly BrandHeroSection[] = [
  'm-whats-new',
  'm-learning-library',
  'm-exam-prep',
  'm-career-tools',
  'm-more',
  'catalog',
  // Recommended for You leads with the same navy brand hero as What's New.
  'recommended',
  // Podcasts (Explore group) — same brand hero so it carries the membership
  // framing (eyebrow) like the other benefit sections.
  'podcasts',
  // Help & Support (Support group) — navy brand gradient hero, no eyebrow
  // (it's not a membership benefit) and no search.
  'support',
]

/** Explore-group sections whose brand hero carries the "Included with your
 *  membership" eyebrow (member-only). Course Catalog, Recommended for You AND
 *  Free Content are intentionally excluded — all three are open to ALL users
 *  (every tier + non-members), not membership benefits, so they carry no
 *  "Included with your membership" framing. Free Content in particular would be
 *  claiming the opposite of what the page says: it is the one section defined by
 *  needing no membership at all. Resource Library is handled separately (its
 *  full hero owns the eyebrow; only the compact variant needs it added here). */
const MEMBERSHIP_EYEBROW_SECTIONS: ReadonlySet<string> = new Set([
  'm-whats-new',
  'm-exam-prep',
  'm-career-tools',
  'm-more',
  'podcasts',
])

/** My Learning sections that lead with the clean plain header — black title +
 *  search on the page background, no band, no description (Figma 40:2). The
 *  remaining My Learning sections keep the plain rail-matched title.
 *  (Courses is NOT here — like the Learning Path homepage, it owns its own
 *  header so the grid/table toggle can sit inline to the right of the search.) */
const LIGHT_HERO_SECTIONS: readonly LightHeroSection[] = ['certificates']

/** Resolve the section hero: the brand (gradient/plain) hero for Explore-group
 *  sections, the light-tint hero for the My Learning Courses/Certificates
 *  sections, else none (a plain `<h1>`). */
function heroFor(
  active: PlatformSection,
  brand: Brand,
): { meta: SectionHeroMeta; tone: 'brand' | 'light' | 'plain'; hideDescription?: boolean } | null {
  // Resources carries the same brand band as its Explore siblings, but its copy
  // is NOT in `SECTION_HERO_META` — `resourcesCopyFor` already owns it, next to
  // the resource list and to the rule that copy has to follow ("say plainly
  // that it is free"). Authoring a second entry in the hero table would make
  // one sentence exist twice, which is the drift the rest of that file is at
  // pains to avoid. No eyebrow: see MEMBERSHIP_EYEBROW_SECTIONS.
  if (active === 'resources') {
    return {
      meta: {
        title: SECTION_TITLES.resources,
        description: resourcesCopyFor(brand).heroDescription,
        searchPlaceholder: 'Search resources',
      },
      tone: 'brand',
    }
  }
  if ((HERO_SECTIONS as readonly string[]).includes(active)) {
    // Brand-aware: most of the default copy says "included with your Passport"
    // / "with your membership", which is untrue for a brand that sells none.
    return { meta: sectionHeroMetaFor(brand, active as BrandHeroSection), tone: 'brand' }
  }
  // Courses + Certificates get the clean plain header — title + search only,
  // no band, no description (Figma 40:2).
  if ((LIGHT_HERO_SECTIONS as readonly string[]).includes(active)) {
    return { meta: LIGHT_HERO_SECTION_META[active as LightHeroSection], tone: 'plain', hideDescription: true }
  }
  return null
}

/** Uniform section frame: 40px left/right gutter. The header varies by
 *  section + membership:
 *    - Non-member **Explore Membership** → the A1 `BenefitSpotlightHero`
 *      (replaces the gradient hero; carries its own `<h1>`).
 *    - Non-member **Exam & Cert Prep / AI Career Tools** → the large
 *      `BenefitUpsellHero` upsell band (owns its own `<h1>`), over the same
 *      `SectionContent` body a member sees.
 *    - Other Membership-group sections → the gradient `MembershipSectionHero`.
 *    - Everything else (My Learning) → the plain rail-matched `<h1>`.
 *  Embedded pages render below with their own title hidden + gutter dropped. */
function SectionShell({
  active,
  isMember,
  onSelect,
  children,
}: {
  active: PlatformSection
  isMember: boolean
  onSelect: (id: PlatformSection) => void
  children: ReactNode
}) {
  const [shellParams] = useSearchParams()
  /* ⚠ HOISTED ABOVE THE VERSION READS — it used to be declared ~60 lines down,
     beside `hasMembership`, and the three predicates below need it now that
     they resolve the default rather than reading the raw param. */
  const { brand } = useAccount()
  const sectionVersion = resolveDashboardVersion(shellParams.get('version'), brand)
  const atlasHome = active === 'dashboard' && isAtlasCompassNavVersion(sectionVersion)
  /* Hybrid V1's Home only — it answers true to `atlasHome` as well (it takes
     the Atlas chrome), so this is tested FIRST at the padding below. */
  const hybridHome = active === 'dashboard' && isHybridVersion(sectionVersion)
  // The Atlas RESOURCES page in the Compass treatment (2026-10-01, the
  // designer's request): no brand band — a serif title and a plain lede on
  // the Compass page, at the Overview's 56px margin. See `ResourcesPanel`.
  const atlasResources = active === 'resources' && isAtlasCompassNavVersion(sectionVersion)
  /* ⚠ COURSES AND CERTIFICATES NO LONGER TITLE THEMSELVES FROM HERE.
     `SectionPageHeader` draws their title (at Home's size) above this shell, so
     both the hero and the `<h1>` below have to stand down — two titles is the
     failure this suppresses, and it would look like a styling bug rather than a
     missing branch. */
  const breadcrumbHeader = useSectionBreadcrumb(active)
  /* ⚠ A PAGE HEADER ABOVE ME MEANS I ADD NO TOP GUTTER. The exploration gives
     Home a greeting + title (`HomePageHeader`), which already carries the 24px off the
     top; leaving this section's own 24 in stacked the two and left a hole
     between the title and the first card. Read here rather than threaded as a
     prop — the condition is the same one the shell renders the header on, and
     two places deciding it separately is how they come to disagree. */
  const headerAbove =
    (useNavExploration() && active === 'dashboard') || breadcrumbHeader
  // Partner Offers for non-members gets its own marketing hero + locked cards
  // (Figma 63:16150) — NOT the generic LockedBenefitPage. Free Content is
  // OPEN TO ALL: non-members see the same page as members (free items keep their
  // CTA; member-exclusive items show the "Member Exclusive" pill), so it uses
  // the standard section hero — with no eyebrow for non-members (the "Included with
  // your membership" eyebrow is member-only).
  const partnerNonMember = active === 'm-more' && !isMember
  // Exam & Cert Prep + AI Career Tools non-members get the large upsell band
  // (`BenefitUpsellHero`) over the SAME body a member sees — the Resource
  // Library non-member pattern, generalized. (Resource Library itself uses its own
  // `LearningLibraryHero` non-member variant, handled via `libraryHero` below.)
  const benefitUpsell =
    !isMember && (active === 'm-exam-prep' || active === 'm-career-tools')
  // The Resource Library gets a custom hero that owns its own `<h1>`, in place
  // of the generic gradient section hero — the member variant (membership
  // eyebrow + benefit tiles + search, Figma 61:9476) or the non-member upsell
  // variant ("Unlock the Full Resource Library" + Unlock CTA, Figma 62:10377).
  // Both sit over the same browsable grid (renderBody handles the library body
  // for members AND non-members).
  // The `learning-library-hero` flag's `compact` variant swaps the member's
  // custom hero for the standard section hero (matching Course Catalog); the
  // non-member upsell hero always stays (it carries the join CTA).
  /* RETIRED 2026-12-11 — `learning-library-hero` frozen at `full`; Archive row `resource-library-flags`. */
  const libraryHeroCompact = false as boolean
  const libraryHero = active === 'm-learning-library' && !(isMember && libraryHeroCompact)
  // Non-member-upsell sections suppress the shell header — they render their own
  // hero (marketing band) instead.
  const lpCount = useLearningPathSummariesForBrand().length
  const multiplePaths = lpCount > 1
  // When the Learning Path homepage is showing, it owns the title + search
  // header (title-left / search-right, like Courses), so suppress the shell's
  // own title. The single-path detail keeps the shell title.
  const lpVersion = useFeatureFlag('learning-path-version').variant ?? 'v1'
  // Pluralize the Learning Path title only in V2 (the multi-path landing) with
  // 2+ paths. V1 opens a single path, so it always reads "Learning Path".
  const pluralLP = lpVersion === 'v2' && multiplePaths
  // A `?id=` selection drills into a single-path detail even in v2, so the shell
  // reclaims its own title there (the landing grid is no longer showing).
  const lpSelected = !!shellParams.get('id')
  const learningPathHomeActive =
    active === 'learning-path' && isHomeActive(lpCount, lpVersion, lpSelected)
  // Partner Offers + Free Content only show the hero search once the list
  // is long enough to be worth filtering (> 12 items); short lists drop it.
  const hasMembership = supportsMembership(brand)
  // Declared here rather than beside `libraryHero` above because `heroFor` is
  // brand-aware now and `brand` is not in scope until this line.
  const hero =
    /* ⚠ FIVE SUPPRESSORS, MERGED 2026-10-05. `atlasResources` and
       `breadcrumbHeader` arrive from different branches and say the same
       thing — something else is already drawing this page's title — so they
       join the same list rather than competing for it. */
    benefitUpsell || partnerNonMember || libraryHero || atlasResources || breadcrumbHeader
      ? null
      : heroFor(active, brand)
  const SEARCH_MIN_ITEMS = 12
  const heroSearchHidden =
    active === 'support' ||
    // Recommended for You is a curated, personalized surface — no search box
    // (all brands, member + non-member).
    active === 'recommended' ||
    (active === 'm-more' && partnerOfferingsFor(brand).length <= SEARCH_MIN_ITEMS) ||
    // Same rule for Resources — XCEL publishes four, so the box is hidden. It
    // is a rule rather than a constant `true` because the list is brand-keyed
    // and a later feed could make it worth filtering.
    (active === 'resources' && resourcesFor(brand).length <= SEARCH_MIN_ITEMS)
  return (
    // 64px bottom padding gives every section a footer space so content never
    // butts against the viewport edge (matches the other section wrappers).
    //
    // Account sections take a NARROWER side gutter (see ACCOUNT_SECTION_GUTTER):
    // they're the only sections that spend width on a second nav level, so the
    // 40px that reads as breathing room elsewhere stacks up with the 208px
    // sub-nav and its gap to push the content ~289px off the rail.
    //
    // Every OTHER section keeps 40px, and must: ~20 full-bleed bands and section
    // heroes cancel this gutter with a hardcoded `-40px` (DashboardRecommendedBand,
    // MembershipSectionHero, the v5 joined bands, WhatsNewQuickFilter, …). Change
    // the 40 below and they all overshoot the rail by the difference. Account
    // sections are safe to differ because none of them render a full-bleed band.
    <section
      style={{
        // The Atlas HOME takes the Compass Overview's 56px on every side
        // (`CompassCourseOverview`'s PAGE), at the designer's request
        // (2026-09-24), so Home and the course pages share one margin. Safe
        // despite the note above: the Testing home Atlas renders has no
        // full-bleed band cancelling a `-40px`.
        /* ⚠ THE ATLAS ARM KEEPS ITS FLAT 56, MERGED 2026-10-05 — `headerAbove`
           only reaches the OTHER arm. The two are answering different
           questions: 56 is a page margin Atlas sets on all four sides, while
           `headerAbove ? 0 : 24` is the top gutter standing down because
           `HomePageHeader` or `SectionPageHeader` already carried it. Atlas
           draws neither of those headers, so folding it in would have taken
           56px off the top of a page nothing was sitting above. */
        /* ⚠ HYBRID V1 DROPS THE TOP 56 — 2026-10-05, the direct ask, and it is
           scoped to that version on purpose. The 56 is Eric's page margin on
           all four sides and his home is built against it; changing the Atlas
           arm outright would move his screen to suit a fork of it. Sides and
           bottom are unchanged, so the card still sits on the same gutter. */
        padding: hybridHome
          ? '0 56px 56px'
        /* Eric/Atlas V3's Home sits 24px closer to the header — 32 on top, 56
           on the other sides (2026-10-09, Eric's request). */
        // …and White's 32 a side, for its two rails (2026-10-12; 24 briefly).
        // White takes WIP's padding with WIP's Home (2026-10-14); its own was
        // 32px 32px 56px, for its left rail and exam-date rail.
        // …and White's top 8 more, 40 (2026-10-14, Eric's request).
        : atlasHome && isEricAtlasWhiteLike(sectionVersion)
          ? '40px 56px 56px'
          : atlasHome && sectionVersion === 'eric-atlas-v3'
          ? '32px 56px 56px'
          : atlasHome || atlasResources
          ? 56
          : `${headerAbove ? 0 : 24}px ${
              // …except under the learning pages' header, which is set to 40.
              isAccountSection(active) && !breadcrumbHeader ? ACCOUNT_SECTION_GUTTER : 40
            }px 64px`,
      }}
    >
      {libraryHero ? (
        <LearningLibraryHero isMember={isMember} onUnlock={() => onSelect('membership')} />
      ) : benefitUpsell ? (
        <BenefitUpsellHero
          section={active as 'm-exam-prep' | 'm-career-tools'}
          onUnlock={() => onSelect('membership')}
        />
      ) : partnerNonMember ? (
        <NonMemberUpsellHero
          title="Unlock Exclusive Partner Savings"
          description="Access member-only discounts on products, education, apparel, insurance, wellness, and more from trusted nursing partners."
          onUnlock={() => onSelect('membership')}
        />
      ) : hero ? (
        <MembershipSectionHero
          section={active}
          title={hero.meta.title}
          description={hero.meta.description}
          searchPlaceholder={hero.meta.searchPlaceholder}
          tone={hero.tone}
          hideDescription={hero.hideDescription}
          hideSearch={heroSearchHidden}
          // Member-only "Included with your membership" eyebrow (label + a tier
          // chip) — on the benefit sections (+ the compact Resource Library).
          // `hasMembership` is the load-bearing half for XCEL: it KEEPS
          // Exam & Cert Prep and the AI Study Partner (they are its core
          // product and a headline feature), but nothing there is "included
          // with your membership" — there is no membership to include it in.
          membershipEyebrow={
            hasMembership &&
            isMember &&
            (MEMBERSHIP_EYEBROW_SECTIONS.has(active) ||
              (active === 'm-learning-library' && libraryHeroCompact))
          }
        />
      ) : atlasResources ? (
        <header style={{ margin: '0 0 32px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {/* ⚠ HYBRID ONLY, 2026-10-07 — the direct ask, and the same standing
              instruction that shaped the section rail: nothing changes for any
              other version. It is not an arbitrary scope. Hybrid is the family
              that drops the rail on its section pages
              (`hybridNoSectionRail`), so Resources there has no Home control
              on screen at all; Eric's Atlas versions keep the rail on inner
              pages, where a crumb would be a second way back to a place the
              learner can already see — the argument `useSectionBreadcrumb`
              makes for excluding the left-nav arm, applied here.

              ⚠ NOT ROUTED THROUGH `BREADCRUMB_SECTIONS`. That list swaps the
              page's title for Home's, which this page must not do — it owns a
              serif title and a lede. See `SectionBackCrumb`. */}
          {isHybridVersion(sectionVersion) ? (
            <SectionBackCrumb onBack={() => onSelect('dashboard')} />
          ) : null}
          {/* DM Serif Display — the Atlas heading face (`--font-heading-serif`,
              which the Headings dropdown can still swap) — at Serif H4, the
              Course Overview's title step. */}
          <h1
            style={{
              margin: 0,
              fontFamily: 'var(--font-heading-serif)',
              fontWeight: 400,
              fontSize: 'var(--type-atlas-h4-base-size, 38px)',
              lineHeight: 'var(--type-atlas-h4-base-line, 40px)',
              letterSpacing: '-0.01em',
              color: 'var(--color-compass-page-heading)',
            }}
          >
            {SECTION_TITLES.resources}
          </h1>
          <p
            style={{
              margin: 0,
              maxWidth: 640,
              fontFamily: 'var(--font-body)',
              fontSize: 14,
              lineHeight: '21px',
              color: 'var(--color-compass-page-muted)',
            }}
          >
            {resourcesCopyFor(brand).heroDescription}
          </p>
        </header>
      ) : learningPathHomeActive || active === 'courses' || breadcrumbHeader ? null : active ===
        'dashboard' ? (
        // Dashboard hides its page title visually — the content shifts up to the
        // top gutter — while keeping an `<h1>` in the document for a11y.
        // (Learning Path homepage + Courses own their own title + search header.)
        <h1 className="cre-visually-hidden">{SECTION_TITLES[active]}</h1>
      ) : (
        <h1
          style={{
            margin: '0 0 16px',
            fontFamily: 'var(--font-heading)',
            fontWeight: 500,
            fontSize: 'var(--text-heading-3xl)',
            lineHeight: 'var(--text-heading-3xl--line-height)',
            color: 'var(--color-text-primary)',
          }}
        >
          {titleFor(active, pluralLP, shellParams.get('coursePage'))}
        </h1>
      )}
      {children}
    </section>
  )
}

function SectionPanel({
  active,
  isMember,
  onSelect,
  dashboardLayout,
  onOpenResource,
  onOpenLearningPathDetail,
}: {
  active: PlatformSection
  isMember: boolean
  onSelect: (id: PlatformSection) => void
  dashboardLayout: DashboardLayout
  /** Opens a Resource Library resource in-shell (desktop only). */
  onOpenResource?: (resourceId: string) => void
  /** Opens the Learning Path section drilled into a specific path's detail. */
  onOpenLearningPathDetail?: (pathId: string) => void
}) {
  const [panelParams, setPanelParams] = useSearchParams()
  const atlasCourse = useAtlasCourse()
  const { user, brand } = useAccount()
  // The Compass course OVERVIEW (Figma 44:2211) — full-bleed on its own warm
  // page, so outside SectionShell like Membership below; it carries its own
  // (visually hidden) "Overview" <h1>. Atlas/Compass version only.
  if (
    active === 'course' &&
    isAtlasCompassNavVersion(resolveDashboardVersion(panelParams.get('version'), brand)) &&
    atlasCoursePageFor(panelParams.get('coursePage')).id === 'overview'
  ) {
    const openCoursePage = (page: AtlasCoursePageId) =>
      setPanelParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          next.set('coursePage', page)
          return next
        },
        { replace: true },
      )
    return (
      <CompassCourseOverview
        courseTitle={atlasCourse.title}
        firstName={user.firstName}
        onBegin={() => openCoursePage('course')}
        onLearnMore={() => openCoursePage('rubi-insights')}
      />
    )
  }
  // The ported "Membership" page owns its own full-bleed hero, so it renders
  // outside SectionShell (no 40px gutter, no shell title).
  if (active === 'membership') return <MembershipStandalonePage isMember={isMember} onOpenResource={onOpenResource} />
  return (
    <SectionShell active={active} isMember={isMember} onSelect={onSelect}>
      {renderBody(active, isMember, onSelect, dashboardLayout, onOpenResource, onOpenLearningPathDetail)}
    </SectionShell>
  )
}

/**
 * Learning Path section — two versions, driven by the `learning-path-version`
 * flag:
 *   - `v1` (default) → the single-path detail. When the learner has 2+ paths, a
 *     top-right "Switch Learning Path" link opens the My Learning Paths sheet;
 *     picking a path re-points the detail in place.
 *   - `v2` → the searchable landing page (grid / list / table). A card opens a
 *     path by setting `?id=` (detail in place); the detail's "← All learning
 *     paths" back link clears it.
 * The landing page also covers the 0-path empty state in both versions so the
 * detail never renders pathless.
 */
/**
 * The Study Plan as its own page (`?section=study-plan`), moved out of the
 * Learning Path page's tab row on 2026-09-09.
 *
 * It renders the SAME `InlineStudyCalendar` the tab did — the move is where it
 * lives, not what it is.
 *
 * Which plan it shows: `?id=` when present, so a link into a specific path's
 * plan keeps working and the Learning Path page can hand off to it; otherwise
 * the brand's active path. That mirrors `LearningPathSection` rather than
 * inventing a second rule, and it matters because XCEL has TWO paths with a
 * plan (Life & Health and P&C pre-licensing) — without `?id=` the section
 * would silently always show the first.
 *
 * A path with no plan is not an error: `InlineStudyCalendar` renders its own
 * empty / create state. The rail item is gated on `supportsStudyPlan` so a
 * brand without the feature never reaches this at all.
 */
function StudyPlanSection() {
  const [params] = useSearchParams()
  const { brand } = useAccount()
  const paths = useLearningPathSummariesForBrand()
  const idParam = params.get('id')
  // Which path this plan is FOR, and it follows Home.
  //
  // It used to be `activePathIdFor(brand)` — always the first path — so with
  // Education on Continuing Ed the dashboard showed the CE path while this
  // page showed the PRE-LICENSING plan. Two rail items apart, describing
  // different courses, with no way to tell from either screen. The persona's
  // own path id is what Home renders, so this reads that; `activePathIdFor`
  // stays as the fallback for a brand or education type with no persona.
  const progressVariant = useFeatureFlag('dashboard-progress-state').variant ?? 'progress-on-track'
  const educationType = (useFeatureFlag('dashboard-education-type').variant ?? 'ce') as 'ce' | 'qe'
  // The Course axis (2026-10-15). The shell resolves the path id every other
  // surface hangs off, so the course has to reach it here or Home switches
  // course while the Study Plan stays on the old one.
  const { course: demoCourse, expiryDays } = useCourseDemo()
  const homePersona = dashboardProgressPersonaFor(
    brand,
    progressVariant,
    educationType,
    demoCourse,
    expiryDays,
  )
  // Validated against the BRAND's paths, not `paths` — that list is filtered by
  // the `learning-paths-count` flag and holds one entry by default, so checking
  // membership there rejected the CE persona's own id and silently fell back to
  // the pre-licensing plan. The `?id=` param below still checks `paths`,
  // because that IS a user-supplied value and the visible list is the right
  // thing to validate it against.
  const brandPathIds = learningPathsFor(brand).map((p) => p.id)
  const homePathId =
    homePersona && brandPathIds.includes(homePersona.path.id)
      ? homePersona.path.id
      : activePathIdFor(brand)
  const pathId = idParam && paths.some((p) => p.id === idParam) ? idParam : homePathId
  // Same gate the Jump Back In card reads, via the same hook: with
  // `ce-study-plan` off the CE path has no plan, and this page must show the
  // empty branch rather than a plan the card is refusing to show.
  const ceStudyPlan = useCeStudyPlanEnabled()
  /* READ UNCONDITIONALLY, above the early return below. `flag && useX()` and a
     hook after a `return` are the same defect, and this file has hit it twice
     already — the CE branch below returns early, so a flag read placed with the
     strip would be a conditional hook call. */
  const weekSummaryOn = useFeatureFlag('dashboard-week-summary').enabled
  /* `isCoursePathCe`, NOT `=== XCEL_CE_PATH_ID` — 2026-10-15, when the Course
     control gave CE a second course. An equality against Florida's id let the
     Texas CE path straight through this gate, so `ce-study-plan` off would
     have suppressed the plan on one course and silently not on the other. */
  if (!ceStudyPlan && isCoursePathCe(pathId)) {
    return <InlineStudyCalendar />
  }
  // The Progress tile reports the SAME course progress Home and Readiness do —
  // `displayedProgressPct` on the persona's own path, which is the object Home
  // renders. Deriving it from `learningPathsFor` instead would read the base
  // fixture rather than the demo persona's override, and disagree again.
  //
  // Only when the plan is showing HOME's path: a `?id=` deep link into some
  // other plan must fall back to that plan's own task count, or the band would
  // report one course's progress over another's schedule.
  const coursePct =
    homePersona && pathId === homePersona.path.id
      ? displayedProgressPct(homePersona.path)
      : undefined
  // The strip reads THIS page's resolved plan, not the persona's — a `?id=`
  // deep link shows one plan's calendar, and a week strip summarising a
  // different one is the "two surfaces, two courses" defect this section's own
  // path resolution exists to prevent.
  const weekCalendar = hasStudyCalendarFor(brand, pathId) ? studyCalendarFor(pathId) : null
  /*
   * "THIS WEEK" CLOSES THE PAGE — 2026-09-17, the direct ask. It lived on Home,
   * directly above Recommended for You.
   *
   * It keeps its own flag (`dashboard-week-summary`) and its own guard:
   * `hasStudyCalendarFor`, NOT `supportsStudyPlan`, because `studyCalendarFor`
   * falls back to STC's Series 79 plan for any id it does not recognise, and
   * putting securities weeks under an insurance path is what its own docstring
   * calls worse than the empty state.
   *
   * WORTH KNOWING, because it is the tension this move creates: the strip is a
   * SUMMARY of the plan, and it is now under the plan itself. On Home that was
   * its whole value — the week's shape without leaving the dashboard. Here the
   * full month grid is directly above it, so the same days are stated twice on
   * one screen. It reads as a footer that recaps the current week, which is
   * defensible on a long scrolling calendar; if it starts to read as
   * duplication, this is the note that says why.
   */
  return (
    <>
      <InlineStudyCalendar pathId={pathId} coursePct={coursePct} />
      {weekSummaryOn && weekCalendar && (
        <div style={{ marginTop: 32 }}>
          <StudyWeekSummary calendar={weekCalendar} />
        </div>
      )}
    </>
  )
}

function LearningPathSection() {
  const [params, setParams] = useSearchParams()
  const paths = useLearningPathSummariesForBrand()
  const version = useFeatureFlag('learning-path-version').variant ?? 'v1'
  const { openPanel } = useLearningPathsPanel()
  const idParam = params.get('id')

  const setId = (id: string | null) =>
    setParams(
      (prev) => {
        const merged = new URLSearchParams(prev)
        if (id) merged.set('id', id)
        else merged.delete('id')
        return merged
      },
      { replace: true },
    )

  const showHome = isHomeActive(paths.length, version, !!idParam)

  if (showHome) {
    return <LearningPathsHome paths={paths} onSelect={(id) => setId(id)} />
  }
  // V2 reached a path via the landing page (`?id=`), so it gets the "← All
  // learning paths" back link. V1 has no landing page — switching happens
  // through the top-right "Switch Learning Path" sheet (shown for 2+ paths).
  const isV2 = version === 'v2'
  return (
    <LearningPathPage
      embedded
      onBackToPaths={isV2 && idParam && paths.length > 1 ? () => setId(null) : undefined}
      onSwitchPath={!isV2 && paths.length > 1 ? openPanel : undefined}
    />
  )
}

/** Resources, in the Compass treatment on the Atlas/Compass version
 *  (2026-10-01) — read here, so `ResourcesPanel` stays router-free. */
function ShellResourcesPanel() {
  const [params] = useSearchParams()
  const { brand } = useAccount()
  return (
    <ResourcesPanel
      compass={isAtlasCompassNavVersion(resolveDashboardVersion(params.get('version'), brand))}
    />
  )
}

/* My Courses in the shell. On the Atlas versions the filter column gives way to
   Home V2's journey-links card (2026-10-05, the designer's request) — or, on the
   BASELINE since 2026-11-02, to nothing at all: see `atlas-pages-quick-links`. */
function MyCoursesSection() {
  const [params, setParams] = useSearchParams()
  const { brand } = useAccount()
  /* ⚠ RESOLVED, NOT RAW — 2026-10-14, when End-to-End Demo became the default
     and a bare `?demo=1` had to render Eric's page. See `resolveDashboardVersion`. */
  const sectionVersion = resolveDashboardVersion(params.get('version'), brand)
  const atlas = isAtlasCompassNavVersion(sectionVersion)
  /* Eric/Atlas WIP (2026-10-13, Eric's request): Quick Links as a RIGHT rail,
     with its Home's links — everything but the course's own Flashcards and
     Exam Simulator. The other Atlas versions keep the left column and all. */
  // WIP's page — and Eric/Atlas White's, a duplicate of it on a white page
  // (2026-10-14, Eric's request).
  const wip = (sectionVersion === 'eric-atlas-v3' || isEricAtlasWhiteLike(sectionVersion))
  // `white` (isEricAtlasWhiteLike) fed the old card's activeFill; the Figma 706:2416 card is Primary 100 on every version.
  const quickLinksRight = useFeatureFlag('atlas-wip-quick-links-side').variant === 'right'
  /*
   * THE BASELINE — Jill/Atlas-Main and End-to-End Demo, the two versions the
   * Atlas Learning and End-to-End rows actually open.
   *
   * ⚠ IT IS NOT `wip`. `isEricAtlasWhiteLike` is a SUPERSET of this: it covers
   * White, the demo and Jill/Atlas-Main together, which is right for the
   * styling it was written for and wrong for ownership. Everything below that
   * says "the baseline only" asks THIS, so Eric's WIP and White keep the pages
   * he asked for on 2026-10-13 (2026-11-02, Jillienne's scope choice).
   */
  const baseline = isE2ELikeVersion(sectionVersion)
  /* THE LEARNER'S REAL LIBRARY, or the design's three cards (2026-11-02) — see
     `atlas-courses-from-library`. It governs the ATLAS card's content; the
     shared card reads the library inherently, because `MyCoursesPage` does.
     ⚠ ANDed WITH `baseline` LIKE THE REST. It was not, for one commit, and
     that silently replaced the content of ERIC's page: his WIP and White draw
     the Atlas card, so a library default of ON reached straight through them
     and swapped the three Figma cards for thirteen fixtures. His page, his
     content — `AtlasLearningPages.test.tsx` pins it by name now. */
  const fromLibraryFlag = useFeatureFlag('atlas-courses-from-library').enabled
  /* Whether the card goes anywhere on the baseline. Eric's WIP and White wire
     their first card themselves and are not gated on it. */
  const ctaOpensCourse = useFeatureFlag('atlas-courses-open-course').enabled
  // The Demo Controls' Course on No Courses (2026-11-19, Eric) — the Atlas empty state in the cards' place.
  const courseVariant = useFeatureFlag(COURSE_FLAG_KEY).variant
  const noCourses = isNoCoursesSelection(courseVariant)
  // …and Course Error, its duplicate (same day).
  const courseError = isCourseErrorSelection(courseVariant)
  /* Which card, and whether the rail is drawn — both the baseline's alone.
     ⚠ READ UNCONDITIONALLY, THEN ANDed. `baseline && useFeatureFlag(...)`
     short-circuits the hook, so switching versions in the picker would change
     the hook COUNT between renders — React throws, and the page goes white. */
  const cardStyle = useFeatureFlag('atlas-courses-card-style').variant
  /* VIEW CERTIFICATE STAYS IN THE SHELL (2026-11-23). The card's `certificateHref` is the product route,
     /my-learning/certificates — and `AppLayout`'s guard blocks exactly that from inside the rebrand with a toast ("the two
     are kept apart"), which would make the PRD's one working button a dead end. So this page re-points it to the shell's
     own certificates page, the way the shared card's title is re-pointed into `?section=course`. A REAL document URL — the
     day `certificatePdfUrl` stops being a stub — is not the page and passes straight through. Found by clicking it. */
  const certificateTo = (c: AtlasCourseCardData): string => {
    if (c.certificateHref && c.certificateHref !== CERTIFICATES_PAGE) return c.certificateHref
    const next = new URLSearchParams(params)
    next.set('section', 'certificates')
    next.delete('coursePage')
    return `?${next.toString()}`
  }
  const quickLinksMode = useFeatureFlag('atlas-pages-quick-links').variant
  const sharedCard = baseline && cardStyle !== 'atlas'
  const quickLinksHidden = baseline && quickLinksMode !== 'shown'
  const fromLibrary = baseline && fromLibraryFlag
  const showQuickLinks = atlas && !quickLinksHidden
  /* THE HOME COURSE'S CARD FOLLOWS THE AFFIDAVIT STAGE (2026-12-02, Jillienne: "when that affidavit progress is changed,
     can we change how that card also looks in the my courses based on the status") — on the baseline with the Affidavit
     journey on, the card for Home's course reads the demo bar's stage (`atlas-affidavit-stage`, the ladder the journey Home
     draws) through `affidavitCourseCardFor`: the ladder's percent, its status, and at 99% the Awaiting Affidavit pill.
     Behind `atlas-courses-card-affidavit` on the design bar. ⚠ READ UNCONDITIONALLY, THEN ANDed — the hook-count rule. */
  const affidavitJourneyOn = useFeatureFlag('atlas-affidavit-journey').enabled
  const affidavitStage = useFeatureFlag('atlas-affidavit-stage').variant
  const cardFollowsAffidavit = useFeatureFlag('atlas-courses-card-affidavit').enabled
  const journeyCourseId = params.get(ATLAS_HOME_COURSE_PARAM) ?? ATLAS_MY_COURSES[0]?.id
  const followAffidavit = baseline && affidavitJourneyOn && cardFollowsAffidavit
  /* THE ACCESS-ENDED STATES (2026-12-14, Chi's review) — `atlas-courses-access-ended`: V3's card, and the two completed
     courses whose access has ended placed right after the two expired ones, so the four access-ended cards sit together.
     ⚠ READ UNCONDITIONALLY, THEN ANDed — the hook-count rule. */
  const accessEndedOn = useFeatureFlag('atlas-courses-access-ended').enabled
  /* THE ACCESS-ENDED CARD IS V4 (2026-12-18) — V3's copy, whose sheet offers Purchase extension on every unfinished
     course and gives a finished course's certificate a green box. Its flag, `atlas-courses-extension-always`, was
     retired the day it shipped (Jillienne, at the flag review: "Retire it"); `AtlasCourseCardFigmaV3` is kept
     unreferenced — Archive row `atlas-courses-card-v3`. */
  /* THE RESOURCE UPSELL (2026-12-30, Eric) — see AtlasResourceUpsell. One card only. */
  const resourceUpsellOn = useFeatureFlag('atlas-courses-resource-upsell').enabled
  const designCards = accessEndedOn ? withAccessEndedCards(ATLAS_MY_COURSES) : ATLAS_MY_COURSES
  const baseCards = fromLibrary ? atlasCoursesFor(brand) : designCards
  const cards = followAffidavit ? baseCards.map((c) => (c.id === journeyCourseId ? affidavitCourseCardFor(c, affidavitStage) : c)) : baseCards
  /* THE CARD OPENS HOME IN ITS OWN STATE (2026-11-04, Eric's request) — see
     `atlasHomeStateFor`. The demo bar's Progress and Expires are set as if
     picked there, then Home opens on `?atlasCourse=`. */
  const { setVariant } = useFeatureFlags()
  const openHomeFor = (c: AtlasCourseCardData) => {
    const { progress, expiry } = atlasHomeStateFor(c)
    setVariant('atlas-v3-progress', progress)
    setVariant(EXPIRY_FLAG_KEY, expiry)
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      next.delete('section')
      next.delete('coursePage')
      next.delete(WHITE_COURSE_PARAM)
      next.set(ATLAS_HOME_COURSE_PARAM, c.id)
      return next
    })
    window.scrollTo(0, 0)
  }
  /* The Home course's card opens the Compass course page; the P&C card is the
     demo's invented course, so it is not wired. */
  const openCourse = () =>
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      next.set('section', 'course')
      next.set('coursePage', 'course')
      return next
    })
  /*
   * WHICH CARD'S BUTTON WORKS, and the two arms are two owners.
   *
   * THE BASELINE: the flag decides, for every card. `!isE2ELikeVersion(...)`
   * used to disable all three buttons here — Eric's promotion of 2026-10-15, so
   * the demo could not walk out of itself — which left a page of courses where
   * nothing at all was clickable.
   *
   * ERIC'S WIP / WHITE: unchanged, `i === 0` only. His surface, his call.
   *
   * ⚠ THE DESTINATION DOES NOT CARRY THE COURSE. Every card lands on the same
   * `?section=course&coursePage=course` — the demo has one real course behind
   * it. Logged as an open decision on the dev handoff rather than papered over
   * with an id the course page would ignore.
   */
  const actionFor = (i: number): (() => void) | undefined => {
    if (!baseline) return i === 0 ? openCourse : undefined
    return ctaOpensCourse ? openCourse : undefined
  }
  return (
    <MyCoursesPage
      embedded
      // 4.5 further left than the lifted card's 7.5, so its left edge is Certificates' and the account pages' (2026-11-12, Eric:
      // "keep it positioned horizontally in the same place").
      aside={showQuickLinks ? <AtlasJourneyLinksCard withoutCoursePages={wip} style={wip ? (baseline && !quickLinksRight ? { ...WIP_QUICK_LINKS_LIFTED, marginLeft: 3 } : WIP_QUICK_LINKS) : undefined} /> : undefined}
      // On the LEFT again on WIP (2026-10-13, Eric's request — its Home's
      // Quick Links moved left the same day); `asideRight` stays available.
      // …at the Home card's 230 (same day). The Design bar's Quick Links
      // control can put it on the right.
      asideRight={wip && quickLinksRight}
      titleStyle={atlas ? ATLAS_PAGE_TITLE : undefined}
      // Atlas: search, the status filter bar and View Archived are hidden — kept
      // for later, not removed (2026-10-06, Eric's request).
      hideListControls={atlas}
      /* ⚠ AND THE SEARCH BOX EXPLICITLY, which `hideListControls` does NOT
         cover. The page's header renders its own search whenever there is no
         `aside` — so dropping the rail would have put a 360px search box on a
         page whose every other control is deliberately hidden. */
      hideSearch={atlas}
      /* Centred at the October width while the rail is there; full width
         without it, so the cards "shift over to the left" (2026-11-02). */
      contentWidth={showQuickLinks ? ATLAS_MY_COURSES_WIDTH : undefined}
      // 1 wider — the gutter to the cards Home's to the pixel (2026-11-12).
      asideWidth={wip ? (baseline && !quickLinksRight ? E2E_QUICK_LINKS_COLUMN_W + 1 : WIP_QUICK_LINKS_W) : ATLAS_MY_COURSES_ASIDE_W}
      /* THE SHARED CARD'S TWO PROPS (2026-11-02, Jillienne: "use the shared
         course card, but update the course title to the serif font, do NOT put
         a cta on the card"). The shared card has never had a call to action, so
         "no CTA" is the card as it already is — what it has instead is a title
         that links, which `onActivateCourse` re-points into the Atlas shell so
         the learner does not lose the header on the way. */
      cardTitleSerif={sharedCard}
      onActivateCourse={sharedCard && ctaOpensCourse ? openCourse : undefined}
      /* ⚠ NO `cards` ON THE SHARED ARM — that is the whole mechanism. Passing
         nothing hands the list back to `MyCoursesPage`, which already renders
         the real fixtures in a responsive grid with the \u22ee wired to its own
         Course Details panel and an empty state behind it. */
      cards={
        atlas && noCourses ? (
          <AtlasNoCoursesState />
        ) : atlas && courseError ? (
          <AtlasCourseErrorState />
        ) : !atlas || sharedCard ? undefined : cards.length === 0 ? (
          /* AN EMPTY LIBRARY (2026-11-02). The Atlas arm replaces the page's
             list wholesale, so it has to carry its own empty state or an
             enrolment-free learner gets a title over blank space. */
          <EmptyState
            title="No courses yet"
            description="Courses you enroll in will appear here."
            actionLabel="Browse Catalog"
            actionTo="/catalog"
          />
        ) : (
          <div className="cre-atlas-courses-grid" style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, ${ATLAS_COURSE_CARD_W}px)`, gap: 16 }}>
            {cards.map((c, i) =>
              /* Figma 706:2416's card (2026-11-12, Eric: "rework the course cards to match") — `AtlasCourseCard`, the 213:3619
                 card, is kept unreferenced for the way back (White's Primary 100 fill was its `activeFill`; this card is Primary
                 100 already). Its PRD-fields copy, `AtlasCourseCardFigmaV2`, has been THE card since 2026-12-02, when the
                 "Old card / New card" flag (`atlas-courses-card-prd-fields`, 2026-11-23) was retired with the new card
                 decided; `AtlasCourseCardFigma`, the 2026-11-18 card, is kept unreferenced — Archive row
                 `atlas-courses-card-2026-11-18`. */
              (
                accessEndedOn ? (
                  <AtlasCourseCardFigmaV4
                    key={c.id}
                    data={c}
                    onAction={actionFor(i)}
                    onOpen={() => openHomeFor(c)}
                    certificateTo={c.completed ? certificateTo(c) : undefined}
                    resources={resourceUpsellOn && c.id === RESOURCE_UPSELL_COURSE}
                  />
                ) : (
                <AtlasCourseCardFigmaV2
                  key={c.id}
                  data={c}
                  // See `actionFor` — the baseline's flag, or Eric's first card.
                  onAction={actionFor(i)}
                  onOpen={() => openHomeFor(c)}
                  certificateTo={c.completed ? certificateTo(c) : undefined}
                  resources={resourceUpsellOn && c.id === RESOURCE_UPSELL_COURSE}
                />
                )
              ),
            )}
          </div>
        )
      }
    />
  )
}
/* An account page's frame: the shared sub-nav beside it, or — under
   `useAtlasAccountPages` (2026-11-03) — My Certificates' layout, with the
   account nav as a Quick Links card in Quick Links' place, at its width, lift
   and gap. A component so it can read the hook; `SectionContent` cannot. */
function AccountSection({
  active,
  onSelect,
  onHome,
  body,
}: {
  active: AccountSectionId
  onSelect: (id: AccountSectionId) => void
  /** Home — the account card's first row (2026-11-18, Eric). */
  onHome?: () => void
  body: ReactNode
}) {
  const atlas = useAtlasAccountPages()
  const railAccountGroup = useFeatureFlag('atlas-rail-account-group').enabled
  /* The account pages drop the rail with `atlas-pages-quick-links` hidden (2026-11-19, Eric: Transcripts, then "remove this
     nav for now" on the rest) — read unconditionally (hook count). */
  const railHidden = useFeatureFlag('atlas-pages-quick-links').variant !== 'shown'
  const profileNav = useFeatureFlag('atlas-account-profile-nav').enabled
  /* THE NAV TITLED BY THE PAGE (2026-11-30) — `AtlasProfileNavV2`, no rule, and the body's own title off, since the nav's
     title is the page's. Read unconditionally (hook count). */
  const navPageTitle = useFeatureFlag('atlas-account-nav-page-title').enabled
  /* ON A PHONE, WITH THE TITLED NAV (2026-12-01, with the transcripts' card list): the nav's crumb and title go across the
     top and its list goes — the header's three-bar menu lists the same pages — and the body takes the width under them,
     16 in. The same switch as Home's phone layout. Read unconditionally (hook count). */
  const phone = usePhoneLayout()
  const phoneStack = navPageTitle && phone
  /* THE PROFILE PAGES' OWN NAV (2026-11-19, Eric; Figma 754:2026) — `AtlasProfileNav` in the column the rail stood in, its
     "Profile:" title level with the crumb as the rail's top was. The same frame, so the page and its title sit where they
     did with the rail. */
  if (atlas && profileNav) {
    return (
      /* Admin's frame (AtlasAdminLayout): the sidebar against the window's left edge, under the header, and the page beside
         it left-aligned with admin's 32 / 40 padding. The negative margins step out of the section's own 40 gutter and 64
         foot, which admin does not have. */
      /* No fill of its own (2026-11-19, Eric: "remove the bg color from the body of the account pages") — it was admin's
         --admin-page. */
      /* At least as tall as the shell's content row — its own floor, `calc(100vh - 64px)` (2026-11-19, Eric: the nav's right
         rule "always goes full browser depth"). Without it a short page — My Purchases' four orders — ended the column, and
         its rule, halfway down the window. */
      /* With the nav titled by the page (2026-12-01) the frame still runs edge to edge — the body needs the width for the
         transcript table — and the NAV carries the alignment: its left inset is computed so its title starts where the
         section header puts My Courses' title (AtlasProfileNavV2's PINNED).
         A size container, so that inset reads this layout's width rather than the window's (2026-12-01) — inside the
         Hub's device frame the two differ, and the title sat right of My Courses'. */
      <div style={{ display: 'flex', flexDirection: phoneStack ? 'column' : 'row', alignItems: 'stretch', margin: '0 -40px -64px', minHeight: 'calc(100vh - 64px)', containerType: 'inline-size' }}>
        {navPageTitle ? <AtlasProfileNavV2 active={active} onSelect={onSelect} onHome={onHome} phone={phoneStack} /> : <AtlasProfileNav active={active} onSelect={onSelect} />}
        {/* With the nav titled by the page (2026-11-30) the body starts level with that title — the nav's 32 — and draws
            no title of its own. */}
        {/* 16 on the right with the titled nav (2026-12-01; 40 before): the nav's inset follows the window and the transcript
            table needs the width it leaves. */}
        <div className="cre-atlas-account-body" style={{ flex: '1 1 0', minWidth: 0, padding: phoneStack ? '20px 16px 80px' : navPageTitle ? '48px 16px 140px 24px' : '32px 40px 140px' }}>
          {navPageTitle ? null : (
            <>
              {/* The page's own title, which the shell draws over the centred column elsewhere — here it sits on the page's
                  left edge, as admin's titles do. */}
              {/* Named as its row in the nav names it (2026-11-19, Eric) — Transcripts reads "Certificates & Transcript". */}
              <h1 className="cre-compass-course-title" style={ACCOUNT_PAGE_TITLE}>
                {PROFILE_NAV_ROWS.find((r) => r.id === active)?.label ?? SECTION_TITLES[active]}
              </h1>
            </>
          )}
          {body}
        </div>
      </div>
    )
  }
  if (atlas && railHidden) {
    return (
      <div className="cre-atlas-account-body" style={{ marginTop: 24, minWidth: 0 }}>
        {body}
      </div>
    )
  }
  if (!atlas) {
    return (
      <AccountSectionLayout active={active} onSelect={onSelect}>
        {body}
      </AccountSectionLayout>
    )
  }
  return (
    <div
      // The Atlas account pages' frame — `.cre-atlas-account-body` scopes their cards' look (tokens.css, 2026-11-12).
      className="cre-atlas-account-body"
      style={{
        maxWidth: ATLAS_MY_COURSES_WIDTH,
        margin: '24px auto 0',
        display: 'grid',
        // 5 wider, for Home's gutter from Quick Links to the page (2026-11-12, Eric).
        gridTemplateColumns: `${E2E_QUICK_LINKS_COLUMN_W + 5}px minmax(0, 1fr)`,
        gap: 24,
        alignItems: 'start',
      }}
    >
      {/* As wide as Home's Quick Links, though its own rows are shorter (2026-11-12, Eric). */}
      {/* With `atlas-rail-account-group` (2026-11-19, Eric) the account pages draw the Quick Links rail, its Account group
          open on the page you are on, in place of their own card — so the rail is one nav everywhere. */}
      {railAccountGroup ? (
        <AtlasJourneyLinksCard withoutCoursePages style={{ ...WIP_QUICK_LINKS_LIFTED, minWidth: HOME_QUICK_LINKS_W }} />
      ) : (
        <AtlasAccountLinksCard active={active} onSelect={onSelect} onHome={onHome} style={{ ...WIP_QUICK_LINKS_LIFTED, minWidth: HOME_QUICK_LINKS_W }} />
      )}
      <div style={{ minWidth: 0 }}>{body}</div>
    </div>
  )
}

/* Eric/Atlas WIP's Quick Links on My Courses and Certificates — its Home
   card's (AtlasHomeEricV3): 230 wide, 24 in, outlined in Secondary 100
   darkened 5%. */
// 234, so the longest label's hover weight fits on one line (2026-10-14).
const WIP_QUICK_LINKS_W = QUICK_LINKS_W // 280 since 2026-11-18 (the longer labels), 234 before
const WIP_QUICK_LINKS: CSSProperties = { border: '1px solid color-mix(in srgb, var(--color-atlas-slate-100) 95%, black)', padding: 24 }
/* Its standard position on the End-to-End version (2026-11-03, Eric's
   request): level with the "Back to Home" crumb, as Home's sits at the top of
   its page — the page header's crumb row and title (16.5 + 6 + 34) and the
   24 the page keeps above its first row — and 8 in from the column's edge —
   so it sits exactly where Home's does, measured from the top nav and from
   the left (2026-11-03, Eric's request: "the same on all pages"). The page
   drops 16 to meet it (`E2E_PAGE_DROP`), so the crumb's top is its top, and
   the header steps right over the first card (`indent`). */
const E2E_PAGE_DROP = 16
const E2E_QUICK_LINKS_LIFT = 16.5 + 6 + 34 + 24
/* The Profile nav's column is this much narrower than the rail's, and the account pages' title indent with it, so the page
   sits 40 closer to the nav (2026-11-19, Eric: "reduce the padding between the left nav and the right side … by 40px"). */
const PROFILE_NAV_GAP_TRIM = 40
/* The account pages' title in admin's layout — the shell header's (AtlasSectionPageHeader's TITLE), with the 24 the page
   kept above its first row. */
const ACCOUNT_PAGE_TITLE: CSSProperties = {
  margin: '0 0 24px',
  fontFamily: 'var(--font-heading-serif)',
  fontWeight: 400,
  fontSize: 'var(--type-atlas-h5-size, 32px)',
  lineHeight: 'var(--type-atlas-h5-line, 34px)',
  letterSpacing: '-0.01em',
  color: 'var(--color-compass-page-heading)',
}
/* Its column: 8 in, the card's 234 and 8 more — with the page's own 24 gap
   after it, the cards sit Home's 32 from Quick Links (2026-11-03). */
const E2E_QUICK_LINKS_COLUMN_W = 8 + WIP_QUICK_LINKS_W + 8
/* Home's Quick Links as drawn — fit to "Applying for a License" and its 24 either side (measured 2026-11-12). The account
   pages' card takes it as a minimum so the two read as one card. */
const HOME_QUICK_LINKS_W = QUICK_LINKS_W // Home's column since 2026-11-18; the measured 231.625 before
// …and Home's 20 corners, not the card's own 12 (2026-11-03).
/* ⚠ 7.5 IN, NOT 8 (2026-11-04, Eric: the icons and text "shifting one or two
   pixels to the right" from Home). These pages centre an odd 1081 column, so
   8 in landed the card half a pixel right of Home's, which rounds to a visible
   jump. 7.5 puts it on Home's exact x. */
const WIP_QUICK_LINKS_LIFTED: CSSProperties = { ...WIP_QUICK_LINKS, marginTop: -E2E_QUICK_LINKS_LIFT, marginLeft: 7.5, width: WIP_QUICK_LINKS_W, flex: 'none', borderRadius: 'var(--atlas-card-radius, 20px)' }

/* Certificates in the shell. Eric/Atlas WIP drops the page's search, result
   count and filter rail, and status tabs (2026-10-13, Eric's request), and
   takes Quick Links as a right rail at My Courses' width — the shell drops
   its left rail there (`wipCertificates`). The other versions keep all. */
/* Certificates & Transcript keeps its title (the shell's `<h1>`) but can
   render the Transcripts course-history table as its body —
   `atlas-certificates-transcripts-body`, on by default on this branch
   (2026-11-19, Eric). The flag is read here rather than inside
   `CertificatesSection` so that component is untouched.

   The page keeps ITS OWN left rail — the Quick Links card Certificates draws
   (Home · My Courses · Certificates & Transcript · State Licensing
   Requirements), under the same conditions — and the table sits in the
   account pages' frame (`AccountSection`): the same max width, the same left
   column and gap, the same `.cre-atlas-account-body` scope. So the table is
   exactly as wide, and starts exactly where, it does on the Transcripts page
   the profile dropdown opens. */
/* The profile dropdown's Transcripts page: the same two panels as the Certificates row's body, chosen by the same flag
   (2026-11-25) — the page is reached two ways and must be the same page both ways. */
function TranscriptsSection() {
  const prdStatuses = useFeatureFlag('transcripts-certificate-statuses').enabled
  return prdStatuses ? <TranscriptsPanelV2 /> : <TranscriptsPanel />
}

function CertificatesOrTranscripts() {
  const [params] = useSearchParams()
  const { brand } = useAccount()
  const sectionVersion = resolveDashboardVersion(params.get('version'), brand)
  const transcriptsBody = useFeatureFlag('atlas-certificates-transcripts-body').enabled
  /* THE PRD'S PAGE OR THE 2026-11-19 ONE (2026-11-25) — `transcripts-certificate-statuses`, read here so neither panel
     knows about the other. The same choice is made under `?section=transcripts` below. */
  const prdStatuses = useFeatureFlag('transcripts-certificate-statuses').enabled
  // As `CertificatesSection` decides its rail — read unconditionally, ANDed after (the hook-count trap).
  const quickLinksRight = useFeatureFlag('atlas-wip-quick-links-side').variant === 'right'
  const quickLinksMode = useFeatureFlag('atlas-pages-quick-links').variant
  if (!transcriptsBody) return <CertificatesSection />
  const wip = sectionVersion === 'eric-atlas-v3' || isEricAtlasWhiteLike(sectionVersion)
  const baseline = isE2ELikeVersion(sectionVersion)
  const showQuickLinks = wip && !(baseline && quickLinksMode !== 'shown')
  const links = showQuickLinks ? (
    <AtlasJourneyLinksCard
      withoutCoursePages
      style={{ ...(baseline && !quickLinksRight ? WIP_QUICK_LINKS_LIFTED : WIP_QUICK_LINKS), minWidth: HOME_QUICK_LINKS_W }}
    />
  ) : null
  const column = `${E2E_QUICK_LINKS_COLUMN_W + 5}px`
  return (
    <div
      className="cre-atlas-account-body"
      style={{
        // Without the rail it runs the page's width, as My Courses does (2026-11-19, Eric).
        maxWidth: links ? ATLAS_MY_COURSES_WIDTH : undefined,
        margin: links ? '24px auto 0' : '24px 0 0',
        display: 'grid',
        gridTemplateColumns: !links ? 'minmax(0, 1fr)' : quickLinksRight ? `minmax(0, 1fr) ${column}` : `${column} minmax(0, 1fr)`,
        gap: 24,
        alignItems: 'start',
        paddingBottom: 64,
      }}
    >
      {links && !quickLinksRight ? links : null}
      <div style={{ minWidth: 0 }}>
        {prdStatuses ? <TranscriptsPanelV2 /> : <TranscriptsPanel />}
      </div>
      {links && quickLinksRight ? links : null}
    </div>
  )
}

function CertificatesSection() {
  const [params] = useSearchParams()
  const { brand } = useAccount()
  // Resolved, not raw (2026-10-14) — as MyCoursesSection above.
  const sectionVersion = resolveDashboardVersion(params.get('version'), brand)
  // WIP's page — and Eric/Atlas White's, a duplicate of it on a white page
  // (2026-10-14, Eric's request).
  const wip = (sectionVersion === 'eric-atlas-v3' || isEricAtlasWhiteLike(sectionVersion))
  const quickLinksRight = useFeatureFlag('atlas-wip-quick-links-side').variant === 'right'
  /* The baseline — see the long note in `MyCoursesSection`. Eric's WIP and
     White keep the page he asked for; these two flags are hers. */
  const baseline = isE2ELikeVersion(sectionVersion)
  const quickLinksMode = useFeatureFlag('atlas-pages-quick-links').variant
  const openDetail = useFeatureFlag('atlas-certificates-open-detail').enabled
  /* Which card — the shared one by default since 2026-11-02; see
     `atlas-certificates-card-style` for what the audit found. Read
     unconditionally, ANDed after (the hook-count trap). */
  const certCardStyle = useFeatureFlag('atlas-certificates-card-style').variant
  const sharedCert = baseline && certCardStyle !== 'atlas'
  const showQuickLinks = wip && !(baseline && quickLinksMode !== 'shown')
  return (
    <CertificatesPage
      embedded
      hideSearch
      hideListControls={wip}
      // The Home card's dimensions — 230 wide, 24 in, its Primary 200 outline
      // (2026-10-13, Eric's request). Off the baseline since 2026-11-02 —
      // `atlas-pages-quick-links`.
      aside={showQuickLinks ? <AtlasJourneyLinksCard withoutCoursePages style={baseline && !quickLinksRight ? WIP_QUICK_LINKS_LIFTED : WIP_QUICK_LINKS} /> : undefined}
      // 5.5 wider, so the gutter from Quick Links to the page is Home's and My Courses' (2026-11-12, Eric) — the card itself
      // stays where it is.
      asideWidth={baseline && !quickLinksRight ? E2E_QUICK_LINKS_COLUMN_W + 5.5 : WIP_QUICK_LINKS_W}
      asideRight={quickLinksRight}
      /* Centred at the October width while the rail is there; full width
         without it, so the cards shift left (2026-11-02). */
      contentWidth={showQuickLinks ? ATLAS_MY_COURSES_WIDTH : undefined}
      /* EVERY CARD OPENS ITS DETAIL (2026-11-02) — the page had no way to open
         a certificate at all: the card was clickable only when
         `status === 'action-required'`, which `hideListControls` makes
         unreachable, and the \u22ee called `console.info`. The baseline's, like
         the rail above. */
      atlasOpenAll={baseline && openDetail}
      // Figma 375:1311's cards (2026-10-13, Eric's request) — and the Life &
      // Health certificate as IN-PROGRESS: WIP's Home has that course under
      // way, so its certificate is not earned yet.
      /* The Atlas card only where the shared one has not taken over — Eric's
         versions, and the baseline with the control turned over. */
      atlasCards={wip && !sharedCert}
      /*
       * NO NOT-YET-EARNED CERTIFICATE ON THIS PAGE (2026-11-02, Jillienne:
       * "there should not be an IN PROGRESS certificate, only Completed").
       *
       * It was never a record state — `cert-xcel-lh-prelicense` is
       * `status: 'completed'` with a real issue date and a reporting date, and
       * the not-yet-earned look was a presentational overlay this page painted
       * over it. Dropping the overlay makes the card say what the record says.
       *
       * ⚠ THE CAPABILITY IS UNWIRED, NOT REMOVED. `CertificateCard`'s
       * `inProgress`, `AtlasCertificateCard`'s, and the detail panel's matching
       * state all stay — a certificate that genuinely is not issued yet must
       * not fall through to the issued treatment and claim a date it has not
       * got. Re-wiring is passing ids here again.
       *
       * Eric's versions keep the overlay he asked for on 2026-10-13: his Home
       * has that course under way, so its certificate is not earned there.
       */
      // …and on the baseline with the Atlas card (2026-11-03, Eric's
      // feat/quick-links, as his breakpoints row): Home has that course
      // under way, so its certificate is not earned yet.
      inProgressIds={wip && (!baseline || !sharedCert) ? ['cert-xcel-lh-prelicense'] : undefined}
      sharedCardSerif={sharedCert}
      // White's cards: the guide's Secondary 100 fill with a 1px Secondary 200
      // outline (2026-10-14, Eric's request) — the tan ramp, by role, so the
      // other brands read the same tan.
      // …and WIP's (Toned) status bars in the guide's Secondary 200 (same day);
      // White keeps Secondary 300.
      atlasBarColor={sectionVersion === 'eric-atlas-v3' ? 'var(--color-atlas-tan-200)' : undefined}
      atlasCardStyle={
        isEricAtlasWhiteLike(sectionVersion)
          ? { background: 'var(--color-atlas-tan-100)', border: '1px solid var(--color-atlas-tan-200)' }
          : undefined
      }
      // White's in-progress card keeps its Certificate pill, in Secondary 200
      // with a Secondary 300 stroke, its text and glyph Secondary 700
      // (2026-10-14, Eric's requests).
      atlasInProgressPill={
        isEricAtlasWhiteLike(sectionVersion)
          ? {
              background: 'var(--color-atlas-tan-200)',
              border: '1px solid var(--color-atlas-tan-300)',
              color: 'var(--color-atlas-tan-700)',
            }
          : undefined
      }
    />
  )
}

/* The Compass serif page title — Serif H4, as the Resources page's heading. */
const ATLAS_PAGE_TITLE: CSSProperties = {
  fontFamily: 'var(--font-heading-serif)',
  fontWeight: 400,
  fontSize: 'var(--type-atlas-h4-base-size, 38px)',
  lineHeight: 'var(--type-atlas-h4-base-line, 40px)',
  letterSpacing: '-0.01em',
  color: 'var(--color-compass-page-heading)',
}

function renderBody(
  active: PlatformSection,
  isMember: boolean,
  onSelect: (id: PlatformSection) => void,
  dashboardLayout: DashboardLayout,
  onOpenResource?: (resourceId: string) => void,
  onOpenLearningPathDetail?: (pathId: string) => void,
): ReactNode {
  // Dashboard renders the membership "Your Membership" overview as the
  // landing content (eyebrow suppressed — the shell owns the title). On the
  // main Dashboard Rebrand the overview shows the Home-style treatment — the
  // V1 ClpJumpBackInBand top band + the single Featured hero; the pure Demo
  // (`?demo=1`) keeps the prior band (see MembershipOverview `homeStyleOverview`).
  if (active === 'dashboard') {
    return (
      <SectionContent
        active="overview"
        isMember={isMember}
        embedded
        dashboardLayout={dashboardLayout}
        onOpenLearningPath={
          onOpenLearningPathDetail ?? (() => onSelect('learning-path'))
        }
      />
    )
  }
  // My Learning sections reuse their existing pages in place, embedded so
  // they drop their own title + gutter. Learning Path branches on count
  // (homepage for 2+ paths, single detail otherwise) via LearningPathSection.
  if (active === 'study-plan') return <StudyPlanSection />
  // Course — the Atlas/Compass rail's page (2026-09-22). BLANK BY DESIGN for
  // now: the shell draws the "Course" title and the body is left empty until
  // the page is designed. Explicit rather than falling through to whatever
  // renders below, so the blank is a decision and not an accident.
  if (active === 'course') return null
  // Readiness — the Figma "Exam Summary" port. Was a blank EmptyState for
  // exactly one commit; the note that said "replace this branch with the real
  // panel, nothing else about the section needs to move" turned out to be
  // true, which is the argument for registering a section before it has
  // content rather than after.
  if (active === 'readiness') return <ReadinessPanel />
  if (active === 'learning-path') return <LearningPathSection />
  // ── Account area ──────────────────────────────────────────────────────
  // Every account section (Profile · Notifications · Transcripts · Purchases ·
  // Gift Recipients) renders inside the shell,
  // wrapped in `AccountSectionLayout` so they all carry the same account
  // sub-nav beside their content. The shell's rail + section `<h1>` stay the
  // outer chrome, so each page renders bare below the title.
  //
  // Reached from the top-right account dropdown, not rail items — the account
  // area is deliberately absent from the rail (it isn't learning content), and
  // the classic `/account/*` routes redirect in here so there's one URL each.
  if (isAccountSection(active)) {
    const body =
      active === 'profile' ? (
        <ProfilePage />
      ) : active === 'gift-recipients' ? (
        <GiftRecipientsPanel />
      ) : active === 'purchases' ? (
        // The order ledger, or the original placeholder when
        // `account-purchases-ledger` is off — `PurchasesSection` owns that
        // choice, because this function is not a component and cannot read a
        // flag itself.
        <PurchasesSection />
      ) : active === 'transcripts' ? (
        /* The course history (2026-11-02), from Figma 2009:28153. It was an
           `AccountSectionPlaceholder` reading "Transcripts — not built yet",
           which is what the TODO below used to cover. The PRD's page or the
           2026-11-19 one — `TranscriptsSection` reads the flag (2026-11-25),
           because this function is not a component. */
        <TranscriptsSection />
      ) : active === 'notifications' ? (
        // The header bell's "View all" lands here. It was an
        // `AccountSectionPlaceholder` until the bell shipped, which made the
        // link promise a full list and deliver an empty stub — see
        // `NotificationsPanel` for why the feed and the preferences share one
        // address rather than one of them being renamed.
        <NotificationsPanel />
      ) : (
        // TODO(feature): nothing is a placeholder here any more — Transcripts
        // was the last one (2026-11-02). The branch stays because
        // `AccountSectionId` is a union a future section joins, and a new id
        // landing on a blank screen is worse than one landing on "not built
        // yet". It was four placeholders until 2026-09-30, when Licenses and
        // Payment Methods were archived, and two until today.
        <AccountSectionPlaceholder id={active} />
      )
    return <AccountSection active={active} onSelect={(id) => onSelect(id)} onHome={() => onSelect('dashboard')} body={body} />
  }
  // (Gift Recipients — purchase-for-others tracking — is an account section
  // above; `/account/gift-recipients` redirects here.)
  // Courses / Certificates / Course Catalog lead with the light section hero
  // (title + search). The hero owns the search, so the page hides its own.
  // Courses owns its own header (title + search + view toggle inline), like the
  // Learning Path homepage — the shell suppresses its title for this section.
  // Atlas: the journey-links card from Home V2 in place of the filter column
  // (2026-10-05, the designer's request).
  if (active === 'courses') return <MyCoursesSection />
  if (active === 'certificates') return <CertificatesOrTranscripts />
  // Recommended for You — the Netflix-style personalized recommendation shelves
  // (reused from the V1 Membership "Recommended for you" tab — For your license
  // / Required CE / Fresh in the catalog / Quick wins, each a horizontal-scroll
  // row of cover-image cards), under the navy brand hero.
  // The Recommended *page* always renders the full-size Course Catalog cards
  // (`catalogCards`); the classic dashboard + membership tabs that also reuse
  // this panel keep the original plain shelf cards.
  if (active === 'recommended')
    return <RecommendedForYouPanel catalogCards showFilters hideSeeAll arrowsPersistent />
  // Podcasts — blank placeholder section for now (the rebrand design is a
  // follow-up). The full My Podcasts page still lives at the standalone
  // `/my-learning/podcasts` route.
  if (active === 'podcasts') {
    return (
      <EmptyState
        title="Podcasts"
        description="Your CE podcast playlist and browse will live here."
        icon={<Podcast size={24} aria-hidden />}
      />
    )
  }
  if (active === 'catalog') return <CatalogPage embedded hideSearch />
  // Resources (the restored Free Content section) — an auto-fill grid of
  // outbound cards. Members and non-members see the IDENTICAL page; everything
  // on it is free, which is the section's whole premise. See ResourcesPanel.
  if (active === 'resources') return <ShellResourcesPanel />
  // Help & Support (Support group) — the 4-card grid + Customer Support form,
  // Live Chat widget, external FAQs, and Contact Us. Open to members AND
  // non-members (support isn't gated).
  if (active === 'support') return <HelpSupportPanel />
  // Explore Membership: members get the benefit jump-off heroes (the
  // "Membership Benefits" panel), embedded so its intro is dropped — the
  // section's gradient hero already frames it. Non-members see the SAME What's
  // New as members for now — the per-item upsell (locking non-free content on
  // click) is a later addition. (The standalone non-member spotlight + plan
  // comparison view is retired on the rebrand shell.)
  if (active === 'm-whats-new') {
    return <MembershipBenefitsPanel embedded onOpenResource={onOpenResource} />
  }
  // The ported "Membership" page (sandbox-only). On desktop it's rendered by
  // SectionPanel (full-bleed, outside SectionShell); this branch covers the
  // mobile shell, which calls renderBody directly.
  if (active === 'membership') return <MembershipStandalonePage isMember={isMember} onOpenResource={onOpenResource} />
  // Partner Offers for non-members: the marketing hero (in SectionShell) over the
  // real partner cards rendered locked ("Member Exclusive" pills) — Figma
  // 63:16150. Handled before the generic locked page below.
  if (!isMember && active === 'm-more') {
    return <PartnerOfferingsPanel locked />
  }
  // Resource Library: members AND non-members get the full browsable grid (the
  // non-member upsell lives in the hero — "Unlock the Full Resource Library",
  // Figma 62:10377 — not a locked page). The section hero already carries the
  // search, so the panel drops its own inline one.
  if (active === 'm-learning-library')
    return <LibraryPanel cardVariant="shelf" hideSearch onOpenResource={onOpenResource} />
  // Exam & Cert Prep + AI Career Tools: members AND non-members get the same
  // `SectionContent` body — the non-member upsell lives in the larger
  // `BenefitUpsellHero` band (rendered by SectionShell), matching the Resource
  // Library non-member pattern. (The old marketing-only `LockedBenefitPage` swap is
  // retired.)
  if (active in MEMBERSHIP_MAP) {
    return <SectionContent active={MEMBERSHIP_MAP[active]} isMember={isMember} embedded />
  }
  return null
}

/** The design cards with the two completed-but-ended courses after the last expired one (2026-12-14). */
function withAccessEndedCards(cards: readonly AtlasCourseCardData[]): readonly AtlasCourseCardData[] {
  const lastExpired = cards.reduce((at, c, i) => (c.badge === 'Expired' ? i : at), -1)
  const at = lastExpired < 0 ? cards.length : lastExpired + 1
  return [...cards.slice(0, at), ...ATLAS_MY_COURSES_ACCESS_ENDED, ...cards.slice(at)]
}
