/* INVITE FLOW V4 — the invitation email (/end-to-end-demo/email), 2026-12-23,
 * Afsana: "update the email copy to reflect the agency invitation (Version A ·
 * agency only · no admin note)". The letter is that one, from the XCEL On and
 * Off Platform Notifications page, Learner tab, row 1 — the one sent when
 * there is no office to name. It draws in Invite Flow V3 while
 * `invite-v4-modals` is on; `InviteEmailPageV3` keeps drawing with it off.
 *
 * The inbox around it is V3's: the same mailbox, sender and second message,
 * and View invitation still opens the flow's next page.
 *
 * ⚠ THE WHOLE LETTER, NOT ONLY ITS WORDS. Its headline, backup link and
 * contact footer have nowhere to go in V3's letter, so the layout came too.
 *
 * ⚠ THE BACKUP LINK'S ADDRESS IS A PLACEHOLDER — the design says
 * "[Fallback URL]", and no real one has been given. It is text, not a link.
 */
import type { CSSProperties } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CircleUser } from '@/icons'
import { E2E_LEARNER_NAME, E2E_PARTNER_NAME, useEndToEndDemoParams, useEndToEndPageChrome } from './endToEndDemo'
import { StandaloneBrowserChrome } from '@/components/layout/BrowserChromeBar'
import { MailClient } from '@/components/e2e/MailClient'
import { InviteXcelLogo } from '@/components/e2e/InviteXcelLogo'
import './inviteFlow.css'

const SUBJECT_LINE = `${E2E_PARTNER_NAME} has invited you to begin your licensing journey`
const FALLBACK_URL = 'https://www.xcelsolutions.com/your-invitation'
const SOCIAL = [
  { name: 'LinkedIn', href: 'https://www.linkedin.com/company/xcelsolutions', icon: '/brand/email-linkedin.png' },
  { name: 'Facebook', href: 'https://www.facebook.com/xcelsolut', icon: '/brand/email-facebook.png' },
]

export function InviteEmailPageV4() {
  useEndToEndDemoParams()
  useEndToEndPageChrome('Inbox')
  const navigate = useNavigate()
  const [params] = useSearchParams()
  /* The address is carried, so every flag pin survives the step. */
  const openInvitation = () => navigate(`/end-to-end-demo?${params.toString()}`)
  return (
    <div style={PAGE_SHELL}>
      <StandaloneBrowserChrome />
      <MailClient
        readerLabel={SUBJECT_LINE}
        messages={[
          {
            from: 'XCEL Solutions',
            when: 'Today',
            subject: SUBJECT_LINE,
            preview: `Hi there, ${E2E_PARTNER_NAME} has invited you to begin your licensing journey with XCEL…`,
            open: true,
          },
          {
            from: 'Alex Jean in Teams',
            when: 'Yesterday',
            subject: '[EXTERNAL] Alex Jean sent a message',
            preview:
              'You don’t often get an email from no-reply@teams.mail.microsoft. Learn why this is important…',
          },
        ]}
      >
        <p style={READER_EYEBROW}>Inbox</p>
        <h1 style={SUBJECT}>{SUBJECT_LINE}</h1>
        <div style={FROM_ROW}>
          <CircleUser size={40} aria-hidden style={{ color: 'var(--color-neutral-300)', flex: 'none' }} />
          <div style={{ minWidth: 0, flex: '1 1 0' }}>
            <p style={FROM_ADDRESS}>CodyMcClintock@tampa.com</p>
            <p style={FROM_TO}>
              <span style={{ fontWeight: 600 }}>To:</span> {E2E_LEARNER_NAME}
            </p>
          </div>
          <p style={SENT_AT}>Today, 10:30 AM EDT</p>
        </div>
        <article style={EMAIL}>
          <header style={EMAIL_HEAD}>
            <InviteXcelLogo style={{ display: 'block' }} newHeight={68} />
          </header>
          <div style={EMAIL_BAND}>
            <h2 style={EMAIL_HEADLINE}>You’re invited to begin your licensing journey!</h2>
            <span aria-hidden style={EMAIL_BAND_RULE} />
          </div>
          <div style={EMAIL_BODY}>
            <p style={EMAIL_COPY}>Hi there,</p>
            <p style={EMAIL_COPY}>
              {E2E_PARTNER_NAME} has invited you to begin your licensing journey with XCEL. Open your invitation to choose
              your course and get started.
            </p>
            <button type="button" onClick={openInvitation} className="cre-e2e-cta" style={EMAIL_CTA}>
              View invitation
            </button>
            <p style={EMAIL_FALLBACK}>
              Button not working? Copy and paste this link into your browser: <u>{FALLBACK_URL}</u>
            </p>
          </div>
          <footer style={EMAIL_FOOT}>
            <p style={EMAIL_SOCIAL}>
              {SOCIAL.map(({ name, href, icon }) => (
                <a key={name} href={href} target="_blank" rel="noreferrer">
                  <img src={icon} alt={name} width={25} height={25} style={{ display: 'block' }} />
                </a>
              ))}
            </p>
            <p style={EMAIL_FOOT_LINES}>
              XCEL Solutions | 218 Liberty St., Warren, PA 16365
              <br />
              <u>Customer Support</u> | (866) 559-9235
              <br />
              support@xcelsolutions.com
            </p>
          </footer>
        </article>
      </MailClient>
    </div>
  )
}

/* ── The inbox around the letter — V3's ── */

const READER_EYEBROW: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontWeight: 700,
  fontSize: 11,
  letterSpacing: '0.14em',
  textTransform: 'uppercase',
  color: 'var(--color-email-accent)',
}
/* Serif, as the design draws it — the subject is the letter's own title. */
const SUBJECT: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-heading-serif)',
  fontSize: 27,
  lineHeight: '34px',
  fontWeight: 700,
}
const FROM_ROW: CSSProperties = { display: 'flex', alignItems: 'center', gap: 14 }
const FROM_ADDRESS: CSSProperties = { margin: 0, fontSize: 15, fontWeight: 600 }
const FROM_TO: CSSProperties = { margin: 0, fontSize: 13, color: 'var(--color-text-secondary)' }
const SENT_AT: CSSProperties = { margin: 0, flex: 'none', fontSize: 13, color: 'var(--color-text-secondary)' }

/* ── The letter ── */

const EMAIL: CSSProperties = {
  border: '1px solid var(--color-mail-rule)',
  borderRadius: 6,
  overflow: 'hidden',
  background: 'var(--color-fixed-light)',
  maxWidth: 600,
  width: '100%',
  alignSelf: 'center',
  fontFamily: 'var(--font-e2e-avenir)',
}
const EMAIL_HEAD: CSSProperties = { display: 'flex', justifyContent: 'center', padding: '22px 40px' }
const EMAIL_BAND: CSSProperties = { padding: '32px 40px', background: 'var(--color-xcel-brick)' }
const EMAIL_HEADLINE: CSSProperties = {
  margin: '0 0 12px',
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 900,
  fontSize: 26,
  lineHeight: '34px',
  color: 'var(--color-fixed-light)',
}
const EMAIL_BAND_RULE: CSSProperties = {
  display: 'block',
  width: 48,
  height: 2,
  background: 'var(--color-inv4-gold)',
}
const EMAIL_BODY: CSSProperties = { padding: '32px 40px' }
const EMAIL_COPY: CSSProperties = {
  margin: '0 0 16px',
  fontSize: 16,
  lineHeight: '26px',
  color: 'var(--color-text-primary)',
}
const EMAIL_CTA: CSSProperties = {
  display: 'block',
  margin: '8px 0 24px',
  padding: '14px 26px',
  border: 'none',
  borderRadius: 3,
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 800,
  fontSize: 15,
  lineHeight: '20px',
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  cursor: 'pointer',
}
const EMAIL_FALLBACK: CSSProperties = {
  margin: 0,
  fontSize: 14,
  lineHeight: '22px',
  overflowWrap: 'anywhere',
  color: 'var(--color-text-secondary)',
}
const EMAIL_FOOT: CSSProperties = {
  padding: '20px 40px',
  background: 'var(--color-inv4-body)',
  textAlign: 'center',
  color: 'var(--color-fixed-light)',
}
const EMAIL_SOCIAL: CSSProperties = { margin: '0 0 12px', display: 'flex', justifyContent: 'center', gap: 10 }
const EMAIL_FOOT_LINES: CSSProperties = { margin: 0, fontSize: 12, lineHeight: '20px' }

const PAGE_SHELL: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  minHeight: 0,
}
