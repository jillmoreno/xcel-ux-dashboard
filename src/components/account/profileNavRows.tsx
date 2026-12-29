import type { ReactNode } from 'react'
import { Bell, BookLight, ClipboardListLight, FileCertificateLight, HouseLight, User } from '@/icons'
import type { AccountSectionId } from './accountSections'

/** The Profile pages' left-menu rows, for `AtlasProfileNav` and `AtlasProfileNavV2`. */
export const PROFILE_NAV_ROWS: readonly { id: AccountSectionId; label: string; icon: ReactNode }[] = [
  { id: 'profile', label: 'Profile', icon: <HouseLight size={16} aria-hidden /> },
  { id: 'notifications', label: 'Notifications', icon: <BookLight size={16} aria-hidden /> },
  { id: 'transcripts', label: 'Certificates & Transcript', icon: <FileCertificateLight size={16} aria-hidden /> },
  { id: 'purchases', label: 'My Purchases', icon: <ClipboardListLight size={16} aria-hidden /> },
]

/* The person and the bell, as the account menu draws them (2026-12-23, Afsana):
   the house read as Home and the book as My Courses. The flag that chose
   between the two sets, `account-keycloak-change-password`, was retired
   2026-12-29 with these the winner. */
const ACCOUNT_MENU_ICONS: Partial<Record<AccountSectionId, ReactNode>> = {
  profile: <User size={16} aria-hidden />,
  notifications: <Bell size={16} aria-hidden />,
}

/** The rows as drawn — both navs read them here. */
const DRAWN_ROWS = PROFILE_NAV_ROWS.map((r) => ({ ...r, icon: ACCOUNT_MENU_ICONS[r.id] ?? r.icon }))
export function useProfileNavRows() {
  return DRAWN_ROWS
}
