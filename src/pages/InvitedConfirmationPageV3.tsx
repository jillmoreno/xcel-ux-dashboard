/* INVITE FLOW V3 — the ending (/end-to-end-demo/confirmation).
 *
 * Afsana's design, from `xcel-b2b2c-email-flow.html` (screens
 * `create-password`, `create-password-filled`, `ready`, `ready-login`),
 * 2026-10-30. Every V3 flow ends here after "Placing your order"; V1 and V2
 * keep their own endings (`InvitedConfirmationPage`, `InvitedConfirmationPageV2`,
 * `XcelSplitConfirmationPage`), untouched.
 *
 * Until then this file was a verbatim fork of `InvitedConfirmationPageV2`
 * ("Check your email"). The file has no such ending — every V3 flow either
 * verified its email before checkout or signs in to an Atlas account it
 * already has — so the fork was replaced rather than kept unused.
 *
 * TWO ENDINGS, chosen per flow by `inviteEndingV3` (`inviteFlowsV3.ts`):
 *
 *   create-password  Net New and OCD — the learner is new to Atlas, so the
 *                    last step is a password, set here.
 *   ready            Has Atlas — the learner already has an account, so the
 *                    last step is to start the course.
 *
 * The left panel is the same on both: the thank-you, the confirmation number,
 * the product and the total — V2 guest checkout's light receipt since
 * 2026-11-03 (`ConfirmationReceiptV3`). Either button opens a loading card
 * over the page (2026-11-05). Since 2026-11-11 it reads "Setting up your
 * account" (it was "Taking you to your course") and lands on Atlas learner
 * Home after four seconds — a demo timing; a click outside closes it first.
 */
import { useEffect, useState, type CSSProperties } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { StandaloneBrowserChrome } from '@/components/layout/BrowserChromeBar'
import { PartnerHeader } from '@/components/e2e/PartnerHeader'
import { TopoBackground } from '@/components/e2e/TopoBackground'
import { FinishSetupCardV4, StartLearningCardV4 } from '@/components/e2e/LastStepCardV4'
import { LoadingDialogV4 } from '@/components/e2e/LoadingDialogV4'
import { useInviteV4 } from '@/data/inviteV4Modals'
import { TakingYouToCourseDialog } from '@/components/e2e/TakingYouToCourseDialog'
import { InvitePasswordChecklistV3 } from '@/components/e2e/InvitePasswordChecklistV3'
import { PasswordEyeV3 } from '@/components/e2e/PasswordEyeV3'
import { ConfirmationReceiptV3 } from '@/components/e2e/ConfirmationReceiptV3'
import { CART_PACKAGE_PARAM, cartPackage } from '@/data/xcelCourseFinder'
import { usePartnerAttribution } from '@/data/inviteFlows'
import {
  inviteEndingV3,
  useInviteFlowV3,
  useV3SignedInCart,
} from '@/data/inviteFlowsV3'
import { INVITE_LOA_PARAM, INVITE_STATE_PARAM } from '@/data/inviteMissingDetails'
import { meetsInvitePasswordRulesV3 } from '@/data/invitePasswordRulesV3'
import { readVerifiedIdentity } from '@/data/inviteVerification'
import {
  useEndToEndCourseTitle,
  E2E_JOURNEY_FULL,
  E2E_JOURNEY_PARAM,
  E2E_LEARNER_EMAIL,
  E2E_LEARNER_FIRST,
  END_TO_END_VERSION,
  useEndToEndDemoParams,
  useEndToEndPageChrome,
} from './endToEndDemo'
import './inviteFlow.css'

export function InvitedConfirmationPageV3() {
  useEndToEndDemoParams()
  useEndToEndPageChrome('Thank you for your order | XCEL')
  /* The accessibility pass's cards in place of V3's (2026-12-23). */
  const v4 = useInviteV4()
  const [params] = useSearchParams()
  const ending = inviteEndingV3(useInviteFlowV3())
  /* The address the code came back from, when the flow verified one; the demo
     learner otherwise. V3's check asks for the email only, so the name is the
     demo learner's either way. */
  const [verified] = useState(() => readVerifiedIdentity())
  const learnerEmail = verified?.email || E2E_LEARNER_EMAIL
  const [password, setPassword] = useState('')
  const [shown, setShown] = useState(false)
  /* Confirm password — 2026-11-03, Afsana. The mismatch speaks once the
     second field has something in it, never while it is still empty. */
  const [confirm, setConfirm] = useState('')
  const [confirmShown, setConfirmShown] = useState(false)
  const mismatch = confirm.length > 0 && confirm !== password
  const ready = meetsInvitePasswordRulesV3(password, learnerEmail) && confirm === password
  /* The loading card — 2026-11-05, Afsana. Start Course and Confirm both
     open it over the page. Since 2026-11-11 it lands on Atlas learner Home
     after `SETTING_UP_MS` — demo timing only; the product waits for the
     account. A click outside still closes it first. */
  const [signingIn, setSigningIn] = useState(false)
  const navigate = useNavigate()
  /* Opened from `/invite-v3` (2026-11-17): the walk is the flow alone, so
     Setting up your account is where it ends — it holds rather than going on
     into Atlas Home. */
  const standalone = params.get('standalone') === '1'
  useEffect(() => {
    if (!signingIn || standalone) return
    const t = window.setTimeout(() => {
      navigate(`/dashboard-rebrand?demo=1&version=${END_TO_END_VERSION}&${E2E_JOURNEY_PARAM}=${E2E_JOURNEY_FULL}`, {
        replace: true,
      })
    }, SETTING_UP_MS)
    return () => window.clearTimeout(t)
  }, [signingIn, standalone, navigate])

  /* What was bought, and for how much — V2's ending's reading of the same
     address, so the receipt agrees with the checkout. */
  const inCart = cartPackage(
    params.get(INVITE_STATE_PARAM) ?? '',
    params.get(INVITE_LOA_PARAM) ?? '',
    params.get(CART_PACKAGE_PARAM),
  )
  /* The signed-in learner's non-targeted item, where that is what they bought. */
  const signedInLine = useV3SignedInCart()?.line
  const pkg = inCart && signedInLine ? signedInLine : inCart
  const partnered = usePartnerAttribution()
  const advertised = useEndToEndCourseTitle()
  const total = partnered ? '$65.00' : (pkg?.price ?? '$199.00')
  const state = params.get(INVITE_STATE_PARAM) ?? ''
  const lineOfAuthority = params.get(INVITE_LOA_PARAM) ?? ''
  const purchased =
    pkg?.name ?? (state && lineOfAuthority ? `${state} ${lineOfAuthority} Pre-licensing` : advertised)

  return (
    <div style={PAGE}>
      <StandaloneBrowserChrome />
      {/* XCEL's logo alone, as the file draws it — no partner lockup. */}
      <PartnerHeader partner={false} />
      <main style={MAIN}>
        {/* V2 guest checkout's light receipt — 2026-11-03, Afsana. */}
        <ConfirmationReceiptV3
          first={E2E_LEARNER_FIRST}
          confirmation="XL00186764"
          product={purchased}
          total={total}
        />

        <section aria-labelledby="sign-in" style={STAGE}>
          <TopoBackground entrance />
          {v4 ? (
            ending === 'create-password' ? (
              <FinishSetupCardV4 email={learnerEmail} onDone={() => setSigningIn(true)} />
            ) : (
              <StartLearningCardV4 onStart={() => setSigningIn(true)} />
            )
          ) : (
          <div style={CARD}>
            <p style={CARD_EYEBROW}>Last step</p>
            {ending === 'create-password' ? (
              <>
                {/* 2026-11-11, Afsana: the step framed as finishing the account,
                    with the address in the line rather than a locked Email
                    field — option 3 of four tried on the Design bar. */}
                <h2 id="sign-in" style={CARD_TITLE}>
                  Finish setting up your account
                </h2>
                <div aria-hidden style={CARD_RULE} />
                <p style={CARD_BODY}>
                  Create a password to set up your account for <strong style={BODY_EMAIL}>{learnerEmail}</strong>.
                </p>
                <label style={FIELD_GROUP}>
                  <span style={FIELD_LABEL}>
                    Password <span aria-hidden>*</span>
                  </span>
                  <span style={INPUT_SHELL}>
                    <input
                      type={shown ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password..."
                      autoComplete="new-password"
                      style={PASSWORD_INPUT}
                    />
                    <button
                      type="button"
                      onClick={() => setShown((v) => !v)}
                      aria-label={shown ? 'Hide password' : 'Show password'}
                      aria-pressed={shown}
                      style={EYE}
                    >
                      <PasswordEyeV3 slashed={shown} />
                    </button>
                  </span>
                </label>
                <InvitePasswordChecklistV3 password={password} username={learnerEmail} />
                <div style={FIELD_GROUP}>
                  <label style={FIELD_GROUP}>
                    <span style={FIELD_LABEL}>
                      Confirm Password <span aria-hidden>*</span>
                    </span>
                    {/* No red outline on a mismatch — "Passwords do not match." under
                        it is enough (2026-11-18, Afsana). */}
                    <span style={INPUT_SHELL}>
                      <input
                        type={confirmShown ? 'text' : 'password'}
                        value={confirm}
                        onChange={(e) => setConfirm(e.target.value)}
                        placeholder="Re-enter password..."
                        autoComplete="new-password"
                        aria-invalid={mismatch}
                        aria-describedby={mismatch ? 'confirm-mismatch' : undefined}
                        style={PASSWORD_INPUT}
                      />
                      <button
                        type="button"
                        onClick={() => setConfirmShown((v) => !v)}
                        aria-label={confirmShown ? 'Hide confirm password' : 'Show confirm password'}
                        aria-pressed={confirmShown}
                        style={EYE}
                      >
                        <PasswordEyeV3 slashed={confirmShown} />
                      </button>
                    </span>
                  </label>
                  {mismatch ? (
                    <p id="confirm-mismatch" role="alert" style={MISMATCH}>
                      Passwords do not match.
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  disabled={!ready}
                  className={ready ? 'cre-xcel-btn' : undefined}
                  style={ready ? CTA_ON : CTA_OFF}
                  onClick={() => setSigningIn(true)}
                >
                  Confirm
                </button>
                {/* The demo fill — V2's corner, in the same place. */}
                <button
                  type="button"
                  aria-label="Fill in the demo learner’s password"
                  title="Demo shortcut: fill in the demo learner’s password"
                  style={DEMO_PASSWORD_FILL}
                  onClick={() => {
                    setPassword(TEST_PASSWORD)
                    setConfirm(TEST_PASSWORD)
                  }}
                />
              </>
            ) : (
              <>
                <h2 id="sign-in" style={CARD_TITLE}>
                  Start learning
                </h2>
                <div aria-hidden style={CARD_RULE} />
                <p style={CARD_BODY}>Begin your learning journey today.</p>
                <button type="button" className="cre-xcel-btn" style={CTA_ON} onClick={() => setSigningIn(true)}>
                  Start Course
                </button>
              </>
            )}
          </div>
          )}
        </section>
      </main>
      {/* "Setting up your account" — 2026-11-11, Afsana: it replaced "Taking
          you to your course" after both Confirm and Start Course. */}
      {signingIn ? (
        v4 ? (
          <LoadingDialogV4 message="Setting up your account" onClose={() => setSigningIn(false)} />
        ) : (
          <TakingYouToCourseDialog message="Setting up your account" onClose={() => setSigningIn(false)} />
        )
      ) : null}
    </div>
  )
}

/* How long "Setting up your account" holds before Atlas learner Home — the
   DEMO's timing (2026-11-11, Afsana). The product holds for as long as the
   account takes to set up. */
export const SETTING_UP_MS = 4000

/* V2's demo password, so the same shortcut fills the same value. */
const TEST_PASSWORD = 'Navarro#2026'

/* ── Styles — the file's ────────────────────────────────────────────────── */

const PAGE: CSSProperties = {
  minHeight: '100%',
  background: 'var(--color-fixed-light)',
}

const MAIN: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'stretch',
  minHeight: 520,
}

const STAGE: CSSProperties = {
  position: 'relative',
  flex: '1 1 420px',
  minWidth: 0,
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'center',
  padding: '48px 32px 64px',
  background: 'var(--color-neutral-75)',
  overflow: 'hidden',
}

/* 440, both endings (2026-11-03, Afsana) — widened for the password step's
   seven rules and meter, and Start learning matches it. */
const CARD: CSSProperties = {
  position: 'relative',
  width: 440,
  maxWidth: '100%',
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
  /* 28 until 2026-11-25 (Afsana), then 32 with the modals. */
  padding: 32,
  borderRadius: 6,
  background: 'var(--color-fixed-light)',
  boxShadow: '0 6px 20px var(--color-e2e-form-shadow)',
}

const CARD_EYEBROW: CSSProperties = {
  margin: '0 0 -8px',
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 800,
  fontSize: 11,
  letterSpacing: '0.1em',
  textTransform: 'uppercase',
  color: 'var(--color-xcel-brick-600)',
}

const CARD_TITLE: CSSProperties = {
  margin: 0,
  /* Avenir Heavy, as the modals' titles (2026-11-25, Afsana — the serif
     until then); 20 / 28 until the same day, then 24 / 28. */
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 800,
  fontSize: 24,
  lineHeight: '28px',
  color: 'var(--color-text-primary)',
}

const CARD_RULE: CSSProperties = {
  width: '22%',
  height: 2,
  borderRadius: 1,
  background: '#dcdcdc',
  marginTop: -4,
}

const CARD_BODY: CSSProperties = {
  margin: '-4px 0 0',
  fontFamily: 'var(--font-e2e-avenir)',
  fontSize: 14,
  lineHeight: '21px',
  /* The modals' paragraph colour (2026-11-25, Afsana — grey until then). */
  color: 'var(--color-xcel-text)',
}

/* The address in the subtext, bold and allowed to break — a long
   one would otherwise push the card wider than 440. */
const BODY_EMAIL: CSSProperties = { fontWeight: 800, color: 'var(--color-text-primary)', overflowWrap: 'anywhere' }

const FIELD_GROUP: CSSProperties ={ display: 'flex', flexDirection: 'column', gap: 6 }

/* The modals' field name (2026-11-25, Afsana): Avenir Heavy 14 / 19 in the
   text colour, title case with the asterisk — no longer 11px uppercase grey
   with letter spacing. */
const FIELD_LABEL: CSSProperties = {
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 800,
  fontSize: 14,
  lineHeight: '19px',
  color: 'var(--color-text-primary)',
}

const INPUT_SHELL: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  height: 40,
  padding: '0 12px',
  boxSizing: 'border-box',
  borderRadius: 4,
  border: '1px solid var(--color-e2e-form-outline)',
  background: 'var(--color-e2e-field)',
  fontFamily: 'var(--font-e2e-avenir)',
  fontSize: 14,
  color: 'var(--color-text-primary)',
}

const PASSWORD_INPUT: CSSProperties = {
  flex: '1 0 0',
  minWidth: 1,
  border: 'none',
  background: 'none',
  outline: 'none',
  fontFamily: 'var(--font-e2e-avenir)',
  fontSize: 14,
  color: 'var(--color-text-primary)',
}

/* Keycloak's eye, no pupil — `PasswordEyeV3`, the same as every V3 password
   field and Change Password in Account Details (2026-11-19, Afsana). */
const EYE: CSSProperties = {
  flex: 'none',
  color: 'var(--color-text-secondary)',
  display: 'inline-flex',
  padding: 0,
  border: 'none',
  background: 'none',
  cursor: 'pointer',
}

const MISMATCH: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-e2e-avenir)',
  fontSize: 13,
  lineHeight: '18px',
  color: 'var(--color-error-600)',
}

/* No `background` when on: `cre-xcel-btn` carries XCEL red and its lighter
   hover (2026-11-25, Afsana; `cre-e2e-cta`'s darkening hover before) and
   focus states, as on V2's ending. */
const CTA_ON: CSSProperties = {
  padding: '12px 20px',
  borderRadius: 4,
  border: 'none',
  color: 'var(--color-fixed-light)',
  fontFamily: 'var(--font-e2e-avenir)',
  /* Avenir Medium, as every CTA (2026-11-25, Afsana — 700, which drew
     Avenir Heavy, until then). 15 until the same day, then 16 / 24. */
  fontWeight: 500,
  fontSize: 16,
  lineHeight: '24px',
  cursor: 'pointer',
}

const CTA_OFF: CSSProperties = {
  ...CTA_ON,
  background: 'var(--color-e2e-form-locked)',
  color: 'var(--color-text-secondary)',
  cursor: 'not-allowed',
}

const DEMO_PASSWORD_FILL: CSSProperties = {
  position: 'absolute',
  right: 0,
  bottom: 0,
  width: 28,
  height: 28,
  padding: 0,
  border: 'none',
  background: 'transparent',
  cursor: 'default',
}
