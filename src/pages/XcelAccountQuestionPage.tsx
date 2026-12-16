import { useState, type CSSProperties } from 'react'
import { StandaloneBrowserChrome } from '@/components/layout/BrowserChromeBar'
import { XcelFooter } from '@/components/e2e/XcelFooter'
import { XcelSiteHeader } from '@/components/e2e/XcelSiteHeader'
import { AtlasOcdLoginModal } from '@/components/courses/AtlasOcdLoginModal'
import { ChevronLeft } from '@/icons'
import { useEndToEndPageChrome } from './endToEndDemo'
import './inviteFlow.css'

/**
 * "DO YOU HAVE AN XCEL ACCOUNT?" — xcelsolutions.com/customer/account/question, with its login pop-up already open
 * (2026-12-16, Eric: "Make the login here button open a new tab and load the following page with the login model
 * active"). My Courses' Login Here opens it in a new tab.
 *
 * The page as the live site draws it: Back, the question, YES and NO, a rule, "How do I know?" and its answer, Need
 * help? Contact Us — in the shape of the invite flow's Partner Code question page (`PartnerCodeAskPage`), copied by
 * value. The pop-up is `AtlasOcdLoginModal`, the one the live site opens on YES: it is open when the page loads, YES
 * opens it again after it is closed.
 *
 * ⚠ Back, NO and Contact Us do nothing, and the pop-up logs into nothing — prototype only.
 */
export function XcelAccountQuestionPage() {
  useEndToEndPageChrome('Do you have an XCEL account? | XCEL')
  const [loginOpen, setLoginOpen] = useState(true)
  return (
    <div style={PAGE} data-testid="xcel-account-question">
      <StandaloneBrowserChrome />
      <XcelSiteHeader />
      <main style={MAIN}>
        <button type="button" style={BACK}>
          <ChevronLeft size={12} aria-hidden />
          Back
        </button>
        <section aria-labelledby="xcel-account-question" style={BODY}>
          <h1 id="xcel-account-question" style={QUESTION}>
            Do you have an XCEL account?
          </h1>
          <div style={BUTTONS}>
            <button type="button" className="cre-e2e-cta" style={ANSWER} onClick={() => setLoginOpen(true)}>
              YES
            </button>
            <button type="button" className="cre-e2e-cta" style={ANSWER}>
              NO
            </button>
          </div>
          <span aria-hidden style={RULE} />
          <h2 style={SUBHEAD}>How do I know?</h2>
          <p style={NOTE}>
            You have an XCEL account if you’ve created one, someone created one for you, or you’ve purchased from our
            site before.
          </p>
          <p style={HELP}>
            Need help? <span style={HELP_LINK}>Contact Us</span>
          </p>
        </section>
      </main>
      <XcelFooter />
      <AtlasOcdLoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </div>
  )
}

/* ── Styles — the Partner Code question page's, by value, with the live page's serif headings ─────────────────── */

const PAGE: CSSProperties = { minHeight: '100%', background: 'var(--color-fixed-light)' }

const MAIN: CSSProperties = {
  position: 'relative',
  display: 'flex',
  justifyContent: 'center',
  padding: '40px 48px 120px',
  background: 'var(--color-fixed-light)',
}

const BACK: CSSProperties = {
  position: 'absolute',
  top: 40,
  left: 48,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '6px 14px',
  borderRadius: 3,
  border: '1px solid var(--color-xcel-brick-600)',
  background: 'var(--color-fixed-light)',
  color: 'var(--color-xcel-brick-600)',
  fontFamily: 'var(--font-e2e-avenir)',
  fontSize: 13,
  cursor: 'pointer',
}

const BODY: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 20,
  width: '100%',
  maxWidth: 520,
  textAlign: 'center',
}

const QUESTION: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-e2e-serif)',
  fontWeight: 700,
  fontSize: 20,
  lineHeight: '28px',
  color: 'var(--color-text-primary)',
}

const BUTTONS: CSSProperties = { display: 'flex', gap: 12 }

const ANSWER: CSSProperties = {
  minWidth: 72,
  padding: '11px 22px',
  borderRadius: 3,
  border: 'none',
  background: 'var(--color-xcel-brick-600)',
  color: 'var(--color-fixed-light)',
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 800,
  fontSize: 15,
  letterSpacing: '0.02em',
  cursor: 'pointer',
}

const RULE: CSSProperties = {
  display: 'block',
  width: '72%',
  height: 1,
  margin: '6px 0',
  background: 'var(--color-e2e-form-outline)',
}

const SUBHEAD: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-e2e-serif)',
  fontWeight: 700,
  fontSize: 16,
  lineHeight: '22px',
  color: 'var(--color-text-primary)',
}

const NOTE: CSSProperties = {
  margin: 0,
  maxWidth: 440,
  fontFamily: 'var(--font-e2e-avenir)',
  fontSize: 13,
  lineHeight: '21px',
  color: 'var(--color-text-primary)',
}

const HELP: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-e2e-avenir)',
  fontSize: 13,
  lineHeight: '20px',
  color: 'var(--color-text-primary)',
}

const HELP_LINK: CSSProperties = {
  color: 'var(--color-xcel-brick-600)',
  fontWeight: 800,
}
