import { useFeatureFlag } from '@/context/FeatureFlagContext'
import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarDay,
  CircleUser,
  Crown,
  Grid,
  Heart,
  HourglassClock,
  IdCard,
  UserSlash,
  X,
} from '@/icons'
import { Avatar } from '@/components/ui/Avatar'
import { supportsMembership, useAccount } from '@/context/AccountContext'
import { useMotivation } from '@/context/MotivationContext'
import { MotivationalStatementPanel } from '@/components/membership/MotivationalStatementPanel'
import type { AccountProfile } from '@/data/accountProfileFixtures'
import { countryNameOf } from '@/data/usStateCodes'
import { ProfileCard, ProfileField } from './ProfileCard'
/* Still used by Membership Plan and Interests below — Account Details and
   Personal Information graduated to real panels on 2026-09-30. */
import { ProfileEditStubPanel } from './ProfileEditStubPanel'
import { AccountDetailsEditPanel } from './AccountDetailsEditPanel'
import { PersonalInformationEditPanel } from './PersonalInformationEditPanel'

/* ─── Account Details ──────────────────────────────────────────────────── */

export function AccountDetailsCard({
  data,
  isMember,
}: {
  data: AccountProfile['account']
  isMember: boolean
}) {
  const { user, brand } = useAccount()
  /* No Username (2026-12-23, Afsana: "remove username"). Off: as before. */
  const accountFlag = useFeatureFlag('account-keycloak-change-password').enabled
  const [editOpen, setEditOpen] = useState(false)
  /* Lifted so a saved email shows on the card immediately — the same
     local-and-non-persistent pattern `InterestsCard` uses below. Re-seeded when
     the fixture changes (a brand switch), or the card would keep showing the
     previous brand's address. */
  const [email, setEmail] = useState(data.email)
  const [emailSeed, setEmailSeed] = useState(data.email)
  if (emailSeed !== data.email) {
    setEmailSeed(data.email)
    setEmail(data.email)
  }
  return (
    <>
      <ProfileCard title="Account Details" icon={CircleUser} onEdit={() => setEditOpen(true)}>
        {/* Identity cluster — avatar + status pill + name. */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Avatar
            initials={user.initials}
            /* Initials, not the photo (2026-12-23, Afsana). Off: the photo. */
            imageUrl={accountFlag ? undefined : user.avatarUrl}
            size={60}
            alt={`${user.firstName} ${user.lastName}`}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
            {/* Gated on the BRAND, not on `isMember` — the third instance of
                the same defect on this page (after the Membership Plan card and
                the rail's Membership link before it). `isMember` answers "is
                this learner a member", which XCEL's own tier makes true; the
                question that had to be asked first is whether the brand sells a
                membership at all. A "Member" pill on a brand with none is a
                claim about a product that does not exist.

                Deliberately gated rather than deleted: it is correct on a brand
                that has a membership, and the predicate brings it back there. */}
            {supportsMembership(brand) && <MembershipStatusPill isMember={isMember} />}
            <span style={nameStyle}>
              {user.firstName} {user.lastName}
            </span>
          </div>
        </div>

        <div aria-hidden style={dividerStyle} />

        <div style={fieldGroupStyle}>
          {accountFlag ? null : <ProfileField label="Username" value={data.username} valueWeight="semibold" />}
          <ProfileField label="Email" value={email} />
          <ProfileField label="Password" value={data.passwordMask} valueWeight="semibold" />
        </div>
      </ProfileCard>
      {/* Kept MOUNTED across open/close (the panel owns a Toast that has to
          outlive the sheet). */}
      <AccountDetailsEditPanel
        open={editOpen}
        onClose={() => setEditOpen(false)}
        currentEmail={email}
        onEmailSaved={setEmail}
      />
    </>
  )
}

/** Small gold "Member" / neutral "Non-Member" status pill (Figma "Status - Small").
 *  Remapped to the app's warning ramp (member) / neutral ramp (non-member). */
function MembershipStatusPill({ isMember }: { isMember: boolean }) {
  if (isMember) {
    return (
      <span style={{ ...pillStyle, background: 'var(--color-warning-100)', color: 'var(--color-warning-700)' }}>
        <Crown size={14} aria-hidden />
        Member
      </span>
    )
  }
  return (
    <span style={{ ...pillStyle, background: 'var(--color-neutral-75)', color: 'var(--color-text-secondary)' }}>
      <UserSlash size={14} aria-hidden />
      Non-Member
    </span>
  )
}

/* ─── Personal Information ─────────────────────────────────────────────── */

export function PersonalInformationCard({ data }: { data: AccountProfile['personal'] }) {
  /* One address, Current Home Address, as the edit panel asks for (2026-12-23,
     Afsana). Off: Billing and Shipping, as before. */
  const homeAddressOnly = useFeatureFlag('account-keycloak-change-password').enabled
  const [editOpen, setEditOpen] = useState(false)
  /* The whole record lifts, not field by field — the panel saves them together
     and the card reads them together, so one piece of state keeps the two from
     disagreeing mid-save. Non-persistent; gone on reload, like `InterestsCard`. */
  const [personal, setPersonal] = useState(data)
  const [personalSeed, setPersonalSeed] = useState(data)
  if (personalSeed !== data) {
    setPersonalSeed(data)
    setPersonal(data)
  }
  return (
    <>
      <ProfileCard title="Personal Information" icon={IdCard} onEdit={() => setEditOpen(true)}>
        <div style={fieldGroupStyle}>
          <ProfileField label="Name" value={personal.name} />
          <ProfileField label="Date of Birth" value={personal.dateOfBirth} />
          <ProfileField label="Phone Number" value={personal.phone} />
          <ProfileField
            label={homeAddressOnly ? 'Current Home Address' : 'Billing Address'}
            value={
              <>
                <div>{personal.billing.line1}</div>
                <div>{personal.billing.cityState}</div>
                <div>{personal.billing.postal}</div>
                {/* The country last, as on an envelope (2026-12-28, Afsana). */}
                {homeAddressOnly ? <div>{countryNameOf(personal.billing.cityState)}</div> : null}
              </>
            }
          />
          {homeAddressOnly ? null : (
          <ProfileField
            label="Shipping Address"
            value={
              <>
                <div>{personal.shipping.line1}</div>
                <div>{personal.shipping.cityState}</div>
                <div>{personal.shipping.postal}</div>
              </>
            }
          />
          )}
        </div>
      </ProfileCard>
      <PersonalInformationEditPanel
        open={editOpen}
        onClose={() => setEditOpen(false)}
        data={personal}
        onSaved={setPersonal}
      />
    </>
  )
}

/* ─── Motivational Statement (live — wired to MotivationContext) ─────────── */

export function MotivationalStatementCard() {
  const { statement, setStatement } = useMotivation()
  const [panelOpen, setPanelOpen] = useState(false)
  const hasStatement = statement.trim().length > 0
  return (
    <>
      <ProfileCard
        title="Motivational Statement"
        icon={Heart}
        onEdit={() => setPanelOpen(true)}
        editLabel="Edit motivational statement"
      >
        {hasStatement ? (
          <p style={statementStyle}>&ldquo;{statement}&rdquo;</p>
        ) : (
          <p style={promptStyle}>
            Take a minute to enter a statement that will motivate you in achieving your goal.
          </p>
        )}
      </ProfileCard>
      {/* Kept mounted (toggling `open`) so the success toast survives the close. */}
      <MotivationalStatementPanel
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        value={statement}
        onSave={setStatement}
      />
    </>
  )
}

/* ─── Membership Plan (member + non-member) ────────────────────────────── */

export function MembershipPlanCard({ data }: { data: AccountProfile['membershipPlan'] }) {
  const [editOpen, setEditOpen] = useState(false)
  return (
    <>
      <ProfileCard title="Membership Plan" icon={Crown} onEdit={data ? () => setEditOpen(true) : undefined}>
        {data ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <p style={planTitleStyle}>{data.planTitle}</p>
            <div style={planRowStyle}>
              <CalendarDay size={16} aria-hidden />
              <span style={planMetaStyle}>Automatically Renews on {data.renewsOn}</span>
            </div>
            <div style={planRowStyle}>
              <HourglassClock size={16} aria-hidden />
              <span style={planMetaStyle}>{data.daysRemaining} Days of Membership Remaining</span>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
            <p style={planMetaStyle}>You don&rsquo;t have an active membership plan.</p>
            <Link to="/membership" className="cre-link-action" style={upsellLinkStyle}>
              Explore Membership →
            </Link>
          </div>
        )}
      </ProfileCard>
      <ProfileEditStubPanel open={editOpen} onClose={() => setEditOpen(false)} title="Edit Membership Plan" />
    </>
  )
}

/* ─── Interests (removable tag pills) ──────────────────────────────────── */

export function InterestsCard({ data }: { data: string[] }) {
  // Removal is local + non-persistent (prototype behavior).
  const [interests, setInterests] = useState<string[]>(data)
  const [editOpen, setEditOpen] = useState(false)
  const remove = (tag: string) => setInterests((prev) => prev.filter((t) => t !== tag))
  return (
    <>
      <ProfileCard title="Interests" icon={Grid} onEdit={() => setEditOpen(true)}>
        {interests.length > 0 ? (
          <div style={tagWrapStyle}>
            {interests.map((tag) => (
              <span key={tag} style={tagStyle}>
                {tag}
                <button
                  type="button"
                  onClick={() => remove(tag)}
                  aria-label={`Remove ${tag}`}
                  style={tagCloseStyle}
                >
                  <X size={12} aria-hidden />
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p style={promptStyle}>No interests selected yet.</p>
        )}
      </ProfileCard>
      <ProfileEditStubPanel open={editOpen} onClose={() => setEditOpen(false)} title="Edit Interests" />
    </>
  )
}

/* ─── styles (tokens only) ─────────────────────────────────────────────── */

const nameStyle: CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontSize: 24,
  fontWeight: 600,
  lineHeight: '32px',
  color: 'var(--color-text-primary)',
}

const dividerStyle: CSSProperties = {
  height: 1,
  width: '100%',
  background: 'var(--color-border-subtle)',
}

const fieldGroupStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
}

const pillStyle: CSSProperties = {
  alignSelf: 'flex-start',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '4px 8px',
  borderRadius: 'var(--radius-lg)',
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  fontWeight: 600,
  lineHeight: '20px',
}

const statementStyle: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 16,
  fontStyle: 'italic',
  lineHeight: '24px',
  color: 'var(--color-text-primary)',
}

const promptStyle: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  lineHeight: '22px',
  color: 'var(--color-text-secondary)',
}

const planTitleStyle: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 16,
  fontWeight: 600,
  lineHeight: '24px',
  color: 'var(--color-text-primary)',
}

const planRowStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  color: 'var(--color-accent-text)',
}

const planMetaStyle: CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  lineHeight: '22px',
  color: 'var(--color-text-primary)',
}

const upsellLinkStyle: CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  fontWeight: 600,
  color: 'var(--color-action)',
  textDecoration: 'none',
}

const tagWrapStyle: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 16,
}

const tagStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 10,
  padding: '3px 15px',
  borderRadius: 'var(--radius-pill)',
  background: 'var(--color-primary-600)',
  color: 'var(--color-text-inverse)',
  fontFamily: 'var(--font-body)',
  fontSize: 16,
  lineHeight: '28px',
}

const tagCloseStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 0,
  background: 'transparent',
  border: 'none',
  color: 'color-mix(in srgb, var(--color-text-inverse) 75%, transparent)',
  cursor: 'pointer',
}
