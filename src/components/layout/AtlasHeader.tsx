import type { MouseEvent, ReactNode } from 'react'
import { AngleRightRegular, Bars, Bell, BookRegular, ChevronDown, CircleUser, ClipboardListLight, FileCertificateLight, FileText, HouseRegular, LogOut, Receipt, User } from '@/icons'
import { AtlasHeaderMenu, AtlasHeaderMenuDivider, AtlasHeaderMenuItem } from './AtlasHeaderMenu'
import { ATLAS_HDR_BADGE } from './atlasHeaderBadge'
import { useFeatureFlag } from '@/context/FeatureFlagContext'
import './atlasHeader.css'

/**
 * ATLAS HEADER (2026-10-13) — the two-row learner header designed outside
 * this repo: Figma "Atlas UX Design" 333:594 (header), 333:620 (profile
 * dropdown), 334:594 (My Courses dropdown); reference build
 * `atlas-header/index.html`.
 *
 *   EYEBROW   24px, tinted, right-aligned: English ▾ | Help
 *   MAIN ROW  72px incl. a 1px rule: logo · Home · My Courses ▾ ……… 🔔 · 👤 Name ▾
 *
 * NOT WIRED INTO THE APP. It is a standalone component shown at
 * `/atlas-header-preview`; `Header` / `AtlasTopNav` are untouched. Whether
 * and where it replaces them is the project owner's call.
 *
 * Open in the design, so left as placeholders here:
 *   - "English" is only a trigger — the language menu is not designed.
 *   - The bell is only a button — the notifications panel is not designed.
 *   - Every destination defaults to `#`.
 *   - Desktop only: designed at 1680px, no tablet or mobile treatment.
 */

export type AtlasHeaderUser = {
  name: string
  email: string
  /** Shown in the profile dropdown; initials stand in when absent. */
  photoUrl?: string
}

export type AtlasHeaderCourse = { id: string; title: string; href?: string; onSelect?: () => void }

/** Destinations. Each defaults to `#` — none is decided yet. */
export type AtlasHeaderLinks = Partial<
  Record<'home' | 'logo' | 'help' | 'allCourses' | 'profile' | 'notifications' | 'transcripts' | 'purchases' | 'logout', string>
>

/**
 * LEARNER / ADMIN MODE in the profile menu — 2026-10-20, Eric: the Atlas
 * Admin pill's switching and links, moved into this menu in its styling.
 * The menu says which mode is on under the email — Mode: Admin / Learner,
 * the other one switching; in `admin` its links are `adminLinks`, in `learner` they are the
 * learner's own (Profile … My Purchases). Absent, the menu
 * is exactly what it was.
 */
export type AtlasHeaderMode = {
  mode: 'learner' | 'admin'
  adminLinks: readonly { label: string; href: string; icon: ReactNode }[]
  onSwitch: () => void
}

/* The main nav buttons' icons — Figma 754:1964 (2026-11-19, Eric). */
const NAV_ICONS: Record<string, ReactNode> = {
  Home: <HouseRegular size={12} aria-hidden />,
  'My Courses': <BookRegular size={12} aria-hidden />,
}

export function AtlasHeader({
  current = 'home',
  user,
  notificationCount = 0,
  courses,
  links = {},
  onLogout,
  onNavigate,
  showCourses = true,
  onHelp,
  extraNav = [],
  outlinedNav = false,
  navOutline = true,
  modeMenu,
  quickLinksMenu = false,
  phoneLinks,
  notificationsMenu,
}: {
  /** Which nav pill is filled. */
  current?: 'home' | 'courses' | null
  user: AtlasHeaderUser
  notificationCount?: number
  /**
   * THE BELL AS A DROPDOWN (2026-12-03) — supplied, this renders IN PLACE OF
   * the plain bell button below, badge and all.
   *
   * A slot rather than a branch inside this file, because the feed needs
   * `NotificationsContext` and this component is presentational: everything
   * it draws arrives as a prop, which is what lets `/atlas-header-preview`
   * render it with no providers at all. `AtlasHeaderConnected` is the one
   * that reads the flag and passes `<AtlasNotificationsMenu />`.
   *
   * ⚠ ABSENT IS THE OLD BEHAVIOUR, UNCHANGED — the button that navigates to
   * the Notifications page (Eric, 2026-11-18). Nothing about this prop moves
   * the bell, its glyph or its badge.
   */
  notificationsMenu?: ReactNode
  courses: readonly AtlasHeaderCourse[]
  links?: AtlasHeaderLinks
  onLogout?: () => void
  /** In an app with a router: called with a link's href instead of a page
   *  load. Absent, links are plain anchors. */
  onNavigate?: (href: string) => void
  /** The My Courses dropdown. Off, the nav is Home alone. */
  showCourses?: boolean
  /** HELP OPENS A SHEET, NOT A PAGE — 2026-10-14, Jillienne's request ("have
   *  the help trigger the sheet view that i use in the hybrid version"). Set,
   *  the eyebrow's Help is a button calling this; absent, it stays the link to
   *  `links.help`, as the standalone preview still has it. The sheet itself is
   *  the shared `Header`'s (`HelpSheet`), the same one Hybrid's Help opens. */
  onHelp?: () => void
  /** More pills after Home — 2026-10-20, Atlas Admin's "Admin" (Eric's
   *  request). `current` fills one; give it and leave `current` above null so
   *  Home is not filled too. Absent, the nav is exactly what it was. */
  extraNav?: readonly { label: string; href: string; current?: boolean }[]
  /** The main nav buttons as Figma 754:1964 draws them (2026-11-19, Eric) — an icon before each label, and Default / Hover /
   *  Active states (`.cre-atlas-hdr-pill--nav`, atlasHeader.css). Absent, every pill is the transparent one. */
  outlinedNav?: boolean
  /** With `outlinedNav`, whether the pills keep their 1px border at rest (Figma 754:1964's). `false` draws them without it
   *  (2026-12-01, Jillienne: "remove the outline for these buttons in the header") — the icon, the label, the hover tint
   *  and the current fill stay. */
  navOutline?: boolean
  /** Learner / Admin mode — see `AtlasHeaderMode`. */
  modeMenu?: AtlasHeaderMode
  /** The profile menu's links in Quick Links' hover — no fill; the ink to
   *  the page-button blue, one weight up, and an angle-right at the far end
   *  (2026-11-03, Eric's request). Absent, the menu's own fill hover. */
  quickLinksMenu?: boolean
  /** The phone's three-bar menu — Quick Links' rows (2026-11-04). Absent,
   *  the menu opens empty; it is only drawn at the Mobile breakpoint. */
  phoneLinks?: { label: string; icon?: ReactNode; count?: number | null; onSelect: () => void }[]
}) {
  const newLogo = useFeatureFlag('atlas-new-xcel-logo').enabled
  /* Certificates & Transcript and My Purchases take the Profile pages' left-menu icons, and the first its name
     (2026-12-23, Afsana). */
  const accountFlag = useFeatureFlag('account-keycloak-change-password').enabled
  const trail = quickLinksMenu ? <AngleRightRegular size={13} aria-hidden /> : undefined
  const navPill = outlinedNav ? `cre-atlas-hdr-pill cre-atlas-hdr-pill--nav${navOutline ? '' : ' cre-atlas-hdr-pill--borderless'}` : 'cre-atlas-hdr-pill'
  /* With `outlinedNav` each button carries its 12 FA Regular icon before the label (Figma 754:1964) — house for Home, book
     for My Courses (Quick Links' icon for the same page); a label with no icon here gets none. */
  const navLabel = (label: string) =>
    outlinedNav ? (
      <>
        {NAV_ICONS[label] ? <span className="cre-atlas-hdr-pill-icon" aria-hidden>{NAV_ICONS[label]}</span> : null}
        <span className="cre-atlas-hdr-pill-label">{label}</span>
      </>
    ) : (
      label
    )
  const to = (k: keyof AtlasHeaderLinks) => links[k] ?? '#'
  // A link's href, routed through `onNavigate` when there is one.
  const go = (k: keyof AtlasHeaderLinks) => ({
    href: to(k),
    onClick: onNavigate
      ? (e: MouseEvent) => {
          e.preventDefault()
          onNavigate(to(k))
        }
      : undefined,
  })
  const pick = (k: keyof AtlasHeaderLinks) => (onNavigate ? () => onNavigate(to(k)) : undefined)
  return (
    <div className="cre-atlas-hdr">
      {/* EYEBROW */}
      <div style={EYEBROW}>
        {/* Trigger only: the language menu is not designed yet. */}
        <button type="button" className="cre-atlas-hdr-eyebrow-link" aria-label="Language: English" aria-haspopup="menu" aria-expanded={false}>
          English
          <ChevronDown size={10} aria-hidden />
        </button>
        <span aria-hidden style={{ color: 'var(--atlas-hdr-divider-char)' }}>
          |
        </span>
        {onHelp ? (
          <button type="button" className="cre-atlas-hdr-eyebrow-link" onClick={onHelp}>
            Help
          </button>
        ) : (
          <a {...go('help')} className="cre-atlas-hdr-eyebrow-link">
            Help
          </a>
        )}
      </div>

      {/* MAIN ROW */}
      <header style={MAIN}>
        {/* `links.logo` when given, else Home — the End-to-End Demo's goes back to
            Invited Product Detail (2026-10-15). */}
        <a {...go(links.logo ? 'logo' : 'home')} className="cre-atlas-hdr-logo" aria-label="XCEL Insurance Training by Colibri — home" style={{ display: 'flex', flex: 'none' }}>
          {/* The lockup the header has drawn since 2026-09-09. For five days (2026-11-19, Eric) a Design-bar control,
              `atlas-header-logo`, offered Figma 757:2138's new logo beside it; retired 2026-11-24 (Jillienne: "remove this
              flag") with Old the winner. Back as `atlas-new-xcel-logo` (2026-12-23, Afsana: "update the logo on the top left to
              the new logo as well"), at Eric's size: 110 wide, 1 lower than centred. */}
          {newLogo ? (
            <img src="/brand/xcel-logo-new.svg" alt="" width={110} height={49.65} style={{ display: 'block', position: 'relative', top: 1 }} />
          ) : (
            <img src="/brand/xcel-logo.webp" alt="" width={110} height={40} style={{ display: 'block' }} />
          )}
        </a>

        <nav aria-label="Primary" style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 32 }}>
          <a {...go('home')} className={navPill} aria-current={current === 'home' ? 'page' : undefined}>
            {navLabel('Home')}
          </a>
          {extraNav.map((item) => (
            <a
              key={item.label}
              href={item.href}
              onClick={
                onNavigate
                  ? (e: MouseEvent) => {
                      e.preventDefault()
                      onNavigate(item.href)
                    }
                  : undefined
              }
              className={navPill}
              aria-current={item.current ? 'page' : undefined}
            >
              {navLabel(item.label)}
            </a>
          ))}
          {showCourses ? (
          <AtlasHeaderMenu align="left" trigger="My Courses" selected={current === 'courses'} panelStyle={COURSES_PANEL}>
            {courses.map((c) => (
              <AtlasHeaderMenuItem key={c.id} href={c.href} onSelect={c.onSelect}>
                {c.title}
              </AtlasHeaderMenuItem>
            ))}
            {courses.length ? <AtlasHeaderMenuDivider /> : null}
            <AtlasHeaderMenuItem href={to('allCourses')} onSelect={pick('allCourses')}>View all courses</AtlasHeaderMenuItem>
          </AtlasHeaderMenu>
          ) : null}
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto' }}>
          {/* THE BELL IS A DROPDOWN WHEN ONE IS SUPPLIED (2026-12-03) — see
              `notificationsMenu`. It draws its own trigger, so the button
              below is the alternative, not a wrapper around it. */}
          {notificationsMenu ?? (
          <>
          {/* Opens the Notifications page (2026-11-18, Eric: "add link to the Notifications page") — `links.notifications`,
              the profile menu's own Notifications address; a button with no click before. Without one, it still does nothing. */}
          <button
            type="button"
            className="cre-atlas-hdr-pill cre-atlas-hdr-pill--icon"
            aria-label={notificationCount ? `Notifications, ${notificationCount} unread` : 'Notifications'}
            onClick={
              pick('notifications') ??
              (links.notifications ? () => window.location.assign(links.notifications as string) : undefined)
            }
            style={{ position: 'relative' }}
          >
            {/* Glyph width (the bell's viewBox is 448×512), not a 22px square — as the icon font draws it. */}
            <Bell size={22} aria-hidden style={{ width: (22 * 448) / 512 }} />
            {notificationCount ? (
              <span aria-hidden style={ATLAS_HDR_BADGE}>
                {notificationCount}
              </span>
            ) : null}
          </button>
          </>
          )}

          <AtlasHeaderMenu
            align="right"
            triggerLabel={`Account menu for ${user.name}`}
            trigger={
              <>
                {/* ⚠ A STOPGAP, AND THE WRONG DIRECTION ON PURPOSE —
                    2026-10-19, Jillienne: "do the regular stopgap for now",
                    after "the weight of these do not seem to match the
                    weight of the home button".

                    THE AUDIT: Home, the bell and this pill share one class,
                    one type weight (500/14), one colour and one 30px height,
                    and both glyphs fill their box at 22px tall — so neither
                    the type nor the sizing was ever the mismatch. It is the
                    icons' FA WEIGHT, and the two disagreed with each other:
                    `Bell` is REGULAR, `CircleUserLight` was LIGHT (the
                    registry marks it "light, genuine", so the header's
                    intent was Light and the bell simply never got a light
                    version).

                    ⚠ THE RIGHT FIX IS A LIGHT BELL, not a regular account
                    icon. This matches the two to each other while moving
                    BOTH further from the Home text they are supposed to sit
                    with. It is here because the repo holds exactly one bell
                    path — FA Pro 7.2.0 Regular — `@fortawesome` is not
                    installed and CLAUDE.md rules out installing it, and a
                    hand-drawn "light" bell beside a genuine light glyph
                    would be an approximation pretending to be the real one.

                    TO UNDO: drop the FA Pro Light bell at
                    `src/icons/bell-light.svg`, export it from the registry,
                    and swap BOTH — `BellLight` above and `CircleUserLight`
                    here. Two lines and this comment goes.
                    ⚠ `AccountMenu` KEEPS THE LIGHT ONE: it is a different
                    surface, not in this row, and nothing about it was
                    asked. */}
                <CircleUser size={22} aria-hidden />
                {/* THE NAME SEMI-BOLD, THE MODE REGULAR after it — 2026-10-20,
                    Eric: "add space after user name and add (Admin)", then "Mode"
                    after it — "(Admin Mode)" / "(Learner Mode)". Only
                    with a mode menu; without one the trigger is the name
                    alone, at the pill's own weight, as it was. */}
                {modeMenu ? (
                  <span>
                    <span style={{ fontWeight: 600 }}>{user.name}</span> <span style={{ fontWeight: 400, fontSize: 12 /* 2 under the name's 14 (2026-11-10, Eric) */ }}>({modeMenu.mode === 'admin' ? 'Admin Mode' : 'Learner Mode'})</span>
                  </span>
                ) : (
                  user.name
                )}
              </>
            }
            panelStyle={PROFILE_PANEL}
          >
            <div style={IDENTITY}>
              <AtlasHeaderAvatar user={user} />
              <span style={{ fontSize: 16, lineHeight: '28px', fontWeight: 700, color: 'var(--atlas-hdr-name)', whiteSpace: 'nowrap' }}>{user.name}</span>
              <span style={{ fontSize: 12, lineHeight: '16px', fontWeight: 400, color: 'var(--atlas-hdr-email)', whiteSpace: 'nowrap' }}>{user.email}</span>
              {modeMenu ? (
                /* MODE: ADMIN LEARNER — 2026-10-20, Eric's request. The two
                   modes as the header's own pills at 85%; the one you are in
                   reads selected, the other switches. It is the menu's only
                   switch — the "Switch to … Mode" row went the same day. */
                <span role="group" aria-label="Mode" style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 8, fontSize: 12, lineHeight: '16px', color: 'var(--atlas-hdr-email)', whiteSpace: 'nowrap' }}>
                  {/* `baseline` above puts this on the pills' text line. */}
                  <span style={{ marginRight: 2, fontWeight: 600 }}>Mode:</span>
                  {(['admin', 'learner'] as const).map((m) => {
                    const on = modeMenu.mode === m
                    return (
                      <button
                        key={m}
                        type="button"
                        aria-pressed={on}
                        className={`cre-atlas-hdr-pill cre-atlas-hdr-pill--sm${on ? ' is-selected' : ''}`}
                        onClick={on ? undefined : modeMenu.onSwitch}
                        style={{ cursor: on ? 'default' : 'pointer' }}
                      >
                        {m === 'admin' ? 'Admin' : 'Learner'}
                      </button>
                    )
                  })}
                </span>
              ) : null}
            </div>
            <AtlasHeaderMenuDivider />
            {/* 8px under the first rule and 12px over the second —
                2026-10-20, Eric's request — so the links do not sit on
                either rule. */}
            <div className={quickLinksMenu ? 'cre-atlas-hdr-quick' : undefined} style={{ padding: '8px 0 12px' }}>
              {modeMenu?.mode === 'admin' ? (
                modeMenu.adminLinks.map((l) => (
                  <AtlasHeaderMenuItem trailing={trail} key={l.href} href={l.href} onSelect={onNavigate ? () => onNavigate(l.href) : undefined} icon={l.icon}>
                    {l.label}
                  </AtlasHeaderMenuItem>
                ))
              ) : (
                <>
                  <AtlasHeaderMenuItem trailing={trail} href={to('profile')} onSelect={pick('profile')} icon={<User size={18} />}>
                    Profile
                  </AtlasHeaderMenuItem>
                  <AtlasHeaderMenuItem trailing={trail} href={to('notifications')} onSelect={pick('notifications')} icon={<Bell size={18} />}>
                    Notifications
                  </AtlasHeaderMenuItem>
                  <AtlasHeaderMenuItem trailing={trail} href={to('transcripts')} onSelect={pick('transcripts')} icon={accountFlag ? <FileCertificateLight size={18} /> : <FileText size={18} />}>
                    {/* "Certificates & Transcript" since 2026-11-19 (Eric), the Quick Links row's name for the same table. */}
                    {accountFlag ? 'Certificates & Transcript' : 'Certificates & Transcripts'}
                  </AtlasHeaderMenuItem>
                  <AtlasHeaderMenuItem trailing={trail} href={to('purchases')} onSelect={pick('purchases')} icon={accountFlag ? <ClipboardListLight size={18} /> : <Receipt size={18} />}>
                    My Purchases
                  </AtlasHeaderMenuItem>
                </>
              )}
            </div>
            <AtlasHeaderMenuDivider />
            <div className={quickLinksMenu ? 'cre-atlas-hdr-quick' : undefined}>
              <AtlasHeaderMenuItem trailing={trail} href={to('logout')} onSelect={onLogout} icon={<LogOut size={18} />}>
                Logout
              </AtlasHeaderMenuItem>
            </div>
          </AtlasHeaderMenu>
          {/* THE PHONE'S MENU (2026-11-04, Eric's request) — the three-bar
              button that stands in for the Primary nav at the Mobile
              breakpoint, hidden everywhere else (atlasHeader.css; shown by
              home-breakpoints/mobile.css). It opens Quick Links — the card
              the phone's Home no longer draws — in the profile menu's panel,
              rows and hover. */}
          <AtlasHeaderMenu
            align="right"
            triggerLabel="Menu"
            triggerClassName="cre-atlas-hdr-pill--icon cre-atlas-hdr-burger"
            trigger={<Bars size={20} aria-hidden style={{ width: (20 * 448) / 512 }} />}
            panelStyle={PHONE_MENU_PANEL}
          >
            <div className={quickLinksMenu ? 'cre-atlas-hdr-quick' : undefined} style={{ padding: '4px 0' }}>
              {(phoneLinks ?? []).map((l) => (
                <AtlasHeaderMenuItem trailing={trail} key={l.label} onSelect={l.onSelect} icon={l.icon}>
                  {/* One span, so the row's flex gap does not open between the
                      label and Quick Links' count — brackets in the label's
                      weight, the figure bold. */}
                  {/* `cre-quick-link-label` holds the hover weight's width, so the
                      menu — as wide as its rows — does not grow on hover. */}
                  <span className="cre-quick-link-label" data-label={l.count != null ? `${l.label} (${l.count})` : l.label}>
                    <span>
                    {l.label}
                    {l.count != null ? (
                      <>
                        {' ('}
                        <strong style={{ fontWeight: 700 }}>{l.count}</strong>)
                      </>
                    ) : null}
                    </span>
                  </span>
                </AtlasHeaderMenuItem>
              ))}
            </div>
          </AtlasHeaderMenu>
        </div>
      </header>
    </div>
  )
}

/** 80px circle: the learner's photo, else their initials. */
function AtlasHeaderAvatar({ user }: { user: AtlasHeaderUser }) {
  const box = { width: 80, height: 80, marginBottom: 8, borderRadius: '50%', flex: 'none' } as const
  if (user.photoUrl) return <img src={user.photoUrl} alt="" style={{ ...box, display: 'block', objectFit: 'cover' }} />
  const initials = user.name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
  return (
    <span
      aria-hidden
      style={{
        ...box,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        /* The Profile card's `Avatar`, at 80 (2026-12-23, Afsana: "match it"). */
        fontSize: 29,
        lineHeight: '32px',
        fontWeight: 700,
        letterSpacing: '0.02em',
        color: 'var(--color-primary-900)',
        background: 'var(--color-primary-200)',
      }}
    >
      {initials}
    </span>
  )
}

const EYEBROW = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'flex-end',
  gap: 12,
  boxSizing: 'border-box',
  height: 24,
  padding: '0 36px',
  fontSize: 12,
  lineHeight: '16px',
  background: 'var(--atlas-hdr-tint)',
} as const

const MAIN = {
  display: 'flex',
  alignItems: 'center',
  boxSizing: 'border-box',
  height: 72,
  padding: '0 24px',
  background: 'var(--atlas-hdr-surface)',
  borderBottom: '1px solid var(--atlas-hdr-rule)',
} as const

/* 20px across: a 16px disc inside a 2px white ring, over the bell's top
   right — its top 4px above the bell's, as in the reference. */

const COURSES_PANEL = {
  minWidth: 256,
  padding: 4,
  border: '1px solid var(--atlas-hdr-menu-rule)',
  borderRadius: 6,
} as const

const PROFILE_PANEL = {
  width: 256,
  padding: 8,
  border: '1px solid var(--atlas-hdr-rule)',
  borderRadius: 12,
} as const

/* The phone's menu: the profile panel's frame, as wide as its rows and no
   wider (2026-11-04, Eric's request) — it was the profile panel's 256. */
const PHONE_MENU_PANEL = {
  ...PROFILE_PANEL,
  width: 'max-content',
} as const

const IDENTITY = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 4,
  padding: '16px 16px 24px',
} as const
