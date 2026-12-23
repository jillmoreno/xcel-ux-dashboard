import { useEffect, useRef, useState, type ComponentType, type CSSProperties, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AngleRightRegular, BookOpen, Bell, Building, ChartSimple, CircleDollar, Envelope, Gear, IdCard, LocationDot, UserGroup, Users } from '@/icons'
import { AtlasHeader } from '@/components/layout/AtlasHeader'
import { useFeatureFlag } from '@/context/FeatureFlagContext'
import { useAccount } from '@/context/AccountContext'
import { useProfileAvatar } from '@/context/ProfileAvatarContext'
import { ADMIN_BASE, useAdminStore } from './adminStore'
import { BODY } from './adminStyles'

/**
 * ATLAS ADMIN — THE SHELL (2026-10-19). The reference's sidebar and header:
 * a 200 white sidebar (five sections and Settings under a rule), and a
 * translucent header carrying the page title and the signed-in admin. Every
 * admin page renders inside it.
 *
 * ⚠ UNDER THE PRODUCT'S GLOBAL NAVIGATION SINCE 2026-10-20 (Eric: "push the
 * left sidebar and the entire right side down enough to add the global
 * navigation above it … add an Admin button to the right of Home"). The
 * same `AtlasHeader` the learner pages draw sits across the top; Home goes
 * to the learner dashboard. Its Admin pill went the same day — the account
 * pill says "(Admin Mode)" and its menu switches modes. The sidebar's XCEL ADMIN lockup
 * went with it — the logo is in the global nav now.
 */

type NavItem = { to: string; label: string; icon: ComponentType<{ size?: number; 'aria-hidden'?: boolean }> }

const NAV: NavItem[] = [
  { to: `${ADMIN_BASE}/students`, label: 'Students', icon: Users },
  { to: `${ADMIN_BASE}/invites`, label: 'Invites', icon: Envelope },
  { to: `${ADMIN_BASE}/reports`, label: 'Reports', icon: ChartSimple },
  { to: `${ADMIN_BASE}/notifications`, label: 'Notifications', icon: Bell },
  { to: `${ADMIN_BASE}/resources`, label: 'Resources', icon: BookOpen },
]

/** The header title per section — the first path segment after the base. */
const TITLES: Record<string, string> = {
  students: 'Students',
  invites: 'Invites',
  reports: 'Reports',
  'my-team': 'My team',
  assignments: 'Assignment Rules',
  engagement: 'Engagement Analytics',
  'video-engagement': 'Video Engagement',
  'learning-center': 'Learning Center',
  licenses: 'Licenses & Seats',
  organization: 'Organization',
  teams: 'Teams & Organization',
  enterprise: 'Enterprise Insights',
  pricing: 'Pricing',
  'product-offering': 'Product offering',
  internal: 'Internal',
  notifications: 'Notifications & Reports',
  resources: 'Resources',
  settings: 'Settings · Company',
}

export function AtlasAdminLayout() {
  const { pathname } = useLocation()
  const section = pathname.slice(ADMIN_BASE.length + 1).split('/')[0] || 'students'
  const title = TITLES[section] ?? 'Atlas Admin'
  /* Left Nav, a Design control (`atlas-admin-left-nav`): Standard is the
     sidebar below, Lite is Home's Quick Links card (`QuickLinksNav`). */
  const quickLinksNav = useFeatureFlag('atlas-admin-left-nav').variant === 'lite'
  const { toast, logEvent } = useAdminStore()
  const navigate = useNavigate()
  const search = window.location.search
  // The learner Home keeps the demo flags; Admin is where the reviewer is.
  const learnerHome = `/dashboard-rebrand${search}`
  /* The learner header's two nav buttons on admin too (2026-11-19, Eric: "duplicate the header nav buttons from the
     learner side, replacing the home one here") — Home and My Courses in the Figma 754:1964 style, both at rest here since
     admin is neither page; My Courses opens the learner's My Courses. The same flag as the learner side's. */
  const myCoursesNav = useFeatureFlag('atlas-header-my-courses').enabled
  const learnerCourses = (() => {
    const next = new URLSearchParams(search)
    next.set('section', 'courses')
    return `/dashboard-rebrand?${next.toString()}`
  })()
  /* ONE PERSON IN BOTH MODES — 2026-10-20, Eric: "change the admin mode user
     name to the same name as the learner user name". The global nav reads
     the learner's account here exactly as `AtlasHeaderConnected` does (name,
     its email, the avatar), so switching modes changes the mode, not who is
     signed in. */
  const { user: account } = useAccount()
  const { avatarOverride } = useProfileAvatar()
  /* Initials, not the photo, as in the learner's header (2026-12-23, Afsana). Off: the photo. */
  const initialsOnly = useFeatureFlag('account-keycloak-change-password').enabled

  // Every page the admin opens is a product event (Portal analytics).
  useEffect(() => {
    logEvent('page_view', pathname)
  }, [pathname, logEvent])

  /* THE GLOBAL NAV PINS (2026-10-20, Eric). Its height is measured and
     published as `--admin-header-h`, so the sidebar and any sticky column
     on a page sit below it rather than under it. */
  const headerRef = useRef<HTMLDivElement>(null)
  const [headerH, setHeaderH] = useState(0)
  useEffect(() => {
    const el = headerRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setHeaderH(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const prev = document.title
    document.title = `${title} · Atlas Admin`
    return () => {
      document.title = prev
    }
  }, [title])

  return (
    <div style={{ minHeight: '100vh', background: 'var(--admin-page)', ['--admin-header-h' as string]: `${headerH}px` }}>
      <div ref={headerRef} style={{ position: 'sticky', top: 0, zIndex: 40 }}>
      <AtlasHeader
        current={null}
        user={{ name: `${account.firstName} ${account.lastName}`, email: 'jordan.navarro@gmail.com', photoUrl: initialsOnly ? undefined : (avatarOverride ?? account.avatarUrl) }}
        notificationCount={3}
        courses={[]}
        showCourses={false}
        links={{ home: learnerHome, logo: learnerHome, help: `${ADMIN_BASE}/resources${search}` }}
        onNavigate={(href) => navigate(href)}
        extraNav={myCoursesNav ? [{ label: 'My Courses', href: learnerCourses }] : undefined}
        outlinedNav={myCoursesNav}
        /* The admin menu's rows in the learner menu's style (2026-11-19, Eric) — 13/18 secondary text, the FA icon at 13
           in an 18 box in the home-icon colour, the blue Medium hover and the angle-right. `quickLinksMenu` is the switch
           the learner header (`AtlasHeaderConnected`) already sets; the admin header never did. */
        quickLinksMenu
        modeMenu={{
          mode: 'admin',
          adminLinks: USER_MENU.map(({ to, label, icon: Icon }) => ({ label, href: to + search, icon: <Icon size={18} aria-hidden /> })),
          onSwitch: () => navigate(learnerHome),
        }}
      />
      </div>
    <div style={APP}>
      {/* With the Quick Links card the sidebar is the page's own colour, no
          rule beside it (2026-10-20, Eric's request) — the card is the edge. */}
      <aside style={quickLinksNav ? { ...SIDEBAR, position: 'static', height: 'auto', alignSelf: 'stretch', width: 216, background: 'var(--admin-page)', borderRight: 'none' } : SIDEBAR}>
        {quickLinksNav ? (
          <QuickLinksNav />
        ) : (
          <>
            {/* A label over the rows in the learner account nav's title style (2026-11-19, Eric) — AtlasProfileNav's
                "My Account": Playfair Bold 22/24, 16 in on the rows' text line, 12 above the first row. */}
            <p style={SIDEBAR_LABEL}>Admin</p>
            <nav aria-label="Primary" style={{ display: 'flex', flex: 1, flexDirection: 'column', gap: 2, overflowY: 'auto' }}>
              {NAV.map((item) => (
                <SideLink key={item.to} item={item} />
              ))}
            </nav>
            <div style={{ marginTop: 12, flex: 'none', borderTop: '1px solid var(--admin-chrome-rule)', paddingTop: 12 }}>
              <SideLink item={{ to: `${ADMIN_BASE}/settings`, label: 'Settings', icon: Gear }} />
            </div>
          </>
        )}
      </aside>
      <div style={{ flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <main style={MAIN}>
          <Outlet />
        </main>
      </div>
      {toast ? (
        <div role="status" style={TOAST}>
          {toast}
        </div>
      ) : null}
    </div>
    </div>
  )
}

/** The admin's menu, from the reference's user pill: six pages (four of them
 *  have no sidebar link). It lives in the global nav's profile menu now —
 *  `modeMenu` above, with Switch to Learner Mode — and the pill and the
 *  title banner it sat in are gone (2026-10-20, Eric: "drop the banner and
 *  pill completely"). Each page carries its own heading. */
const USER_MENU: NavItem[] = [
  { to: `${ADMIN_BASE}/organization`, label: 'Organization', icon: LocationDot },
  { to: `${ADMIN_BASE}/teams`, label: 'Teams', icon: Building },
  { to: `${ADMIN_BASE}/my-team`, label: 'My Team', icon: UserGroup },
  { to: `${ADMIN_BASE}/licenses`, label: 'Licenses & Seats', icon: IdCard },
  { to: `${ADMIN_BASE}/pricing`, label: 'Pricing', icon: CircleDollar },
  { to: `${ADMIN_BASE}/settings`, label: 'Settings', icon: Gear },
]

/** The sidebar in Home's Quick Links style (`AtlasJourneyLinksCard`): an
 *  outlined card, 16px between rows, 13px rows with the icon in an 18px slot,
 *  hover one weight up in the page-button colour with the angle-right
 *  showing, the current page semi-bold in a capsule. The capsule is Atlas
 *  Primary 100, not Home's white — the sidebar is white, so white would not
 *  show. The Left Nav control's Lite — see `quickLinksNav`. */
function QuickLinksNav() {
  return (
    <nav aria-label="Primary" style={QL_CARD}>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {[...NAV, { to: `${ADMIN_BASE}/settings`, label: 'Settings', icon: Gear }].map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink to={to + window.location.search} className="cre-compass-v2-row" style={({ isActive }) => (isActive ? { ...QL_ROW, ...QL_ROW_ACTIVE } : QL_ROW)}>
              <span aria-hidden style={QL_ICON}>
                <Icon size={13} aria-hidden />
              </span>
              <span className="cre-quick-link-label" data-label={label} style={{ flex: '1 1 0', minWidth: 0, textAlign: 'left' }}>
                {label}
              </span>
              <span aria-hidden className="cre-quick-link-chevron" style={{ display: 'inline-flex', color: 'var(--color-compass-page-button)' }}>
                <AngleRightRegular size={13} aria-hidden />
              </span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function SideLink({ item }: { item: NavItem }) {
  const Icon = item.icon
  return (
    <NavLink to={item.to + window.location.search} className="cre-admin-side-row">
      <Icon size={16} aria-hidden />
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.label}</span>
    </NavLink>
  )
}

/** A section with nothing built yet — still a page in the shell. */
export function AtlasAdminComingSoon({ children }: { children?: ReactNode }) {
  return (
    <div style={{ padding: '48px 0', textAlign: 'center', color: 'var(--admin-muted)', fontSize: 14 }}>
      {children ?? 'This page is next in the rebuild.'}
    </div>
  )
}

/* ── Styles ─────────────────────────────────────────────────────────────── */

const APP: CSSProperties = {
  display: 'flex',
  background: 'var(--admin-page)',
  color: 'var(--admin-chrome-text)',
  fontFamily: BODY,
}
const SIDEBAR: CSSProperties = {
  position: 'sticky',
  top: 'var(--admin-header-h, 0px)',
  alignSelf: 'flex-start',
  height: 'calc(100vh - var(--admin-header-h, 0px))',
  boxSizing: 'border-box',
  width: 200, // 200 since 2026-11-03 (Eric): 264, then 240, then 40 less
  flex: 'none',
  display: 'flex',
  flexDirection: 'column',
  padding: '20px 16px 24px',
  background: 'var(--admin-surface)',
  borderRight: '1px solid var(--admin-chrome-rule)',
}
const SIDEBAR_LABEL: CSSProperties = {
  margin: '0 0 12px 16px',
  /* Playfair spelled out: the admin pages re-point --font-heading-serif to DM Serif Display, and this label is the
     learner nav's Playfair title. */
  fontFamily: "'Playfair', Georgia, serif",
  fontWeight: 700,
  fontSize: 22,
  lineHeight: '24px',
  color: 'var(--color-text-primary)',
}
/* Quick Links (Home's card, as the E2E Home draws it): radius 20, padding
   24, the slate hairline it computes to (--admin-quicklinks-rule — spelled
   out because the admin pages sit outside the Atlas palette's scope). */
const QL_CARD: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
  padding: 24,
  boxSizing: 'border-box',
  borderRadius: 20,
  border: '1px solid var(--admin-quicklinks-rule)',
  /* 8 right and 16 down (2026-10-20, Eric's request) — the negative right
     margin keeps the card's width, so it moves rather than shrinks. */
  margin: '4px -24px 0 8px',
  /* The card, not the rail, pins: 24px under the global nav (with the rail's
     20px padding at rest), as Notifications' preview column does. */
  position: 'sticky',
  top: 'calc(var(--admin-header-h, 0px) + 24px)',
}
const QL_ROW: CSSProperties = {
  width: '100%',
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  lineHeight: '18px',
  textDecoration: 'none',
}
const QL_ROW_ACTIVE: CSSProperties = {
  width: 'calc(100% + 16px)',
  margin: '-4px -8px',
  padding: '4px 8px',
  boxSizing: 'border-box',
  borderRadius: 8,
  background: 'var(--admin-atlas-primary-100)',
  fontWeight: 600,
}
const QL_ICON: CSSProperties = { width: 18, flex: 'none', display: 'inline-flex', justifyContent: 'center', color: 'var(--color-compass-page-button)' }
/* The Standard rows' look is `.cre-admin-side-row` (tokens.css) — the
   Atlas course rail's, so hover can be CSS. */
const MAIN: CSSProperties = { flex: '1 1 auto', padding: '32px 40px 140px' }
const TOAST: CSSProperties = {
  position: 'fixed',
  left: '50%',
  bottom: 32,
  transform: 'translateX(-50%)',
  zIndex: 60,
  padding: '10px 18px',
  borderRadius: 9999,
  background: 'var(--admin-ink)',
  color: 'var(--admin-surface)',
  fontSize: 14,
  fontWeight: 600,
  boxShadow: 'var(--admin-shadow-menu)',
}
