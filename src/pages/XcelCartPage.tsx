import { useEffect, useState, type CSSProperties } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { StandaloneBrowserChrome } from '@/components/layout/BrowserChromeBar'
import { XcelFooter } from '@/components/e2e/XcelFooter'
import { XcelSiteHeader } from '@/components/e2e/XcelSiteHeader'
import { CART_PACKAGE_PARAM, cartPackage } from '@/data/xcelCourseFinder'
import { INVITE_LOA_PARAM, INVITE_STATE_PARAM } from '@/data/inviteMissingDetails'
import {
  PARTNER_CODE_PARAM,
  asksForPartnerCode,
  clearPartnerCodeAnswer,
  usePartnerCodeAnswered,
  usePartnerCodeAsk,
  useInviteFlow,
} from '@/data/inviteFlows'
import { PartnerCodeAskModal, type PartnerCodeAnswer } from '@/components/e2e/PartnerCodeAsk'
import { SigningOutDialog } from '@/components/e2e/SigningOutDialog'
import { UnsupportedItemDialog } from '@/components/e2e/SignedInCartDialogs'
import { PartnerCodeAskModalV4, SigningOutDialogV4, UnsupportedItemDialogV4 } from '@/components/e2e/XcelModalsV4'
import { useInviteV4 } from '@/data/inviteV4Modals'
import { SIGNING_OUT_MS, V3_DROPPED_PARAM, V3_SIGNED_OUT_PARAM, useV3SignedInCart } from '@/data/inviteFlowsV3'
import { useFeatureFlag } from '@/context/FeatureFlagContext'
import { INVITE_FLOW_VERSION_FLAG, resolveInviteFlowVersion } from '@/data/inviteFlowVersions'
import { useEndToEndDemoParams, useEndToEndPageChrome } from './endToEndDemo'
import './inviteFlow.css'

/**
 * YOUR CART — `/checkout/cart` on the real site (2026-10-22, "next page =
 * cart"), and the step between the public site and the checkout.
 *
 * ⚠ IT IS WHERE THE GUEST JOURNEY LEAVES THE MARKETING SITE. Everything before
 * it — the finder, the course page, this page — is xcelsolutions.com; Checkout
 * hands over to the flow's own pages, which the invited journeys share. That
 * seam is why Checkout is the only control here that leaves for a different
 * kind of page.
 *
 * ⚠ THE INVITED FLOWS DO NOT COME THROUGH HERE. An invitation links straight
 * to a product and its checkout — there is no browsing and no basket — which
 * is the shape difference between being sent to a course and finding one.
 *
 * ⚠ NO PARTNER PRICE ON THIS PAGE, and that is not an omission: a guest with
 * no partner pays the list price, which is the same call `partnerAttributed`
 * makes on the product page and in the order summary. A cart reached by a
 * partner-attributed flow would need that discount — see the note on Checkout.
 */
export function XcelCartPage() {
  useEndToEndDemoParams()
  useEndToEndPageChrome('Shopping Cart | XCEL')
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const state = params.get(INVITE_STATE_PARAM) ?? ''
  const lineOfAuthority = params.get(INVITE_LOA_PARAM) ?? ''
  const inCart = cartPackage(state, lineOfAuthority, params.get(CART_PACKAGE_PARAM))
  /* ⚠ V3'S SIGNED-IN OCD LEARNER — 2026-11-02, Afsana. Their cart can hold a
     product outside the 526 targeted SKUs: as the whole cart (`none`), or
     beside a targeted one (`mixed`) until Checkout drops it. Off that flow
     this is null and the cart is the address's package, as before. */
  const signedInCart = useV3SignedInCart()
  const pkg = inCart && signedInCart?.line ? signedInCart.line : inCart
  const signedOut = params.get(V3_SIGNED_OUT_PARAM) === '1'
  const extra = pkg ? (signedInCart?.extra ?? null) : null
  const total = pkg && extra ? sumPrices(pkg.price, extra.price) : pkg?.price
  /* Checkout asks the signed-in learner the Partner Code question first,
     whatever the cart holds; what follows depends on the answer and the cart
     (`onSignedInAnswer`). Once signed out they are a guest like any other. */
  /* ⚠ B2B → INVITE → CHECKOUT (2026-11-04, Afsana): the mixed cart comes
     first, then the partner's invitation — so Checkout here hands over to the
     invitation email, and the notice waits for the secure checkout. */
  const signedInAsk = signedInCart != null && !signedOut
  /* Nothing targeted: the walk ends at Checkout (2026-11-18). */
  const endsAtCart = signedInCart?.cart === 'none'
  /* WHERE CHECKOUT GOES. On the `page` arm the partner-code question is a step
     of its own between here and the checkout; on the `modal` arm the checkout
     draws it over itself, so this goes straight there. Flows that already have
     a partner skip the question entirely — see `asksForPartnerCode`. */
  const flow = useInviteFlow()
  const ask = usePartnerCodeAsk()
  const answered = usePartnerCodeAnswered()
  /* ⚠ INVITE FLOW V3 ASKS HERE, OVER THE CART — 2026-10-30, Afsana's file
     (`cart` → `pc-modal`). Checkout opens the question on this page and the
     answer goes on to the checkout, whichever arm the Page/Modal control is
     on. V1/V2 are unchanged. */
  const v3 = resolveInviteFlowVersion(useFeatureFlag(INVITE_FLOW_VERSION_FLAG).variant) === 'v3'
  const v4 = useInviteV4()
  const asksHere = v3 && asksForPartnerCode(flow) && !answered
  const [asking, setAsking] = useState(false)
  const checkoutPath =
    !v3 && asksForPartnerCode(flow) && ask === 'page' && !answered
      ? '/end-to-end-demo/partner-code'
      : '/end-to-end-demo/checkout'
  const [signingOut, setSigningOut] = useState(false)
  const [dropping, setDropping] = useState(false)
  /* Signed out after a No: on to the checkout as a guest, where Verify your
     email opens. A mixed cart's extra item goes with the sign-out. */
  useEffect(() => {
    if (!signingOut) return
    const timer = window.setTimeout(() => {
      const next = new URLSearchParams(params)
      next.set(V3_SIGNED_OUT_PARAM, '1')
      next.set(PARTNER_CODE_PARAM, 'no')
      navigate({ pathname: '/end-to-end-demo/checkout', search: next.toString() })
    }, SIGNING_OUT_MS)
    return () => window.clearTimeout(timer)
  }, [signingOut, params, navigate])

  /* On to the checkout after a No. Signed in, by way of "Signing you out";
     NOT signed in (2026-11-03, Afsana: "we would not be logging them out"),
     straight there — a mixed cart's extra item dropped on the way. */
  const leaveForCheckout = (dropsExtra: boolean) => {
    if (signedInCart?.signedIn) {
      setSigningOut(true)
      return
    }
    const next = new URLSearchParams(params)
    next.set(PARTNER_CODE_PARAM, 'no')
    if (dropsExtra) next.set(V3_DROPPED_PARAM, '1')
    navigate({ pathname: '/end-to-end-demo/checkout', search: next.toString() })
  }

  /* ⚠ THE OCD LEARNER'S ANSWER — 2026-11-02, Afsana; the same whether signed
     in or not (2026-11-03). Yes collects the code, whatever the cart. No
     sends a targeted cart on (signing it out if signed in); tells a mixed
     cart what will be dropped first; and takes a cart with nothing targeted
     to the existing checkout (returns false, so the answer goes on as
     anyone's). */
  const onSignedInAnswer = (answer: 'yes' | 'no'): boolean => {
    if (!signedInAsk) return false
    /* ⚠ YES DOES NOTHING — 2026-11-18, Afsana: remove the "Enter your
       Partner Code" dialog "such that when a user clicks 'Yes' … nothing
       happens". The question stays open. `PartnerCodeEntryDialog` is kept in
       `SignedInCartDialogs.tsx`, unwired; restoring it is putting
       `setAsking(false); setEntering(true)` back here, with the `entering`
       state and its render below. */
    if (answer === 'yes') return true
    if (signedInCart.cart === 'none') return false
    setAsking(false)
    if (signedInCart.cart === 'mixed') setDropping(true)
    else leaveForCheckout(false)
    return true
  }

  const onAnswer = (answer: PartnerCodeAnswer) => {
    if (onSignedInAnswer(answer)) return
    const next = new URLSearchParams(params)
    next.set(PARTNER_CODE_PARAM, answer)
    navigate({ pathname: '/end-to-end-demo/checkout', search: next.toString() })
  }

  const remove = () => {
    /* Emptying the cart ends the purchase the answer belonged to. */
    const next = clearPartnerCodeAnswer(params)
    next.delete(CART_PACKAGE_PARAM)
    setParams(next, { replace: true })
  }

  /* The accessibility pass's three modals in place of V3's (2026-12-23). */
  const Unsupported = v4 ? UnsupportedItemDialogV4 : UnsupportedItemDialog

  return (
    <div style={PAGE}>
      {signingOut ? v4 ? <SigningOutDialogV4 /> : <SigningOutDialog /> : null}
      {dropping && signedInCart ? (
        <Unsupported
          items={signedInCart.dropped}
          onCancel={() => setDropping(false)}
          onProceed={() => {
            setDropping(false)
            leaveForCheckout(true)
          }}
        />
      ) : null}
      {asking ? (
        v4 ? (
          <PartnerCodeAskModalV4 onClose={() => setAsking(false)} onAnswer={onAnswer} />
        ) : (
          <PartnerCodeAskModal v3 onClose={() => setAsking(false)} onAnswer={onAnswer} />
        )
      ) : null}
      <StandaloneBrowserChrome />
      <XcelSiteHeader />

      <main style={BODY}>
        <h1 style={TITLE}>Your cart</h1>
        {pkg ? (
          <div style={LAYOUT}>
            <section aria-label="Items" style={ITEMS}>
              <div style={ITEM}>
                <div style={ITEM_MAIN}>
                  <p style={ITEM_NAME}>{pkg.name}</p>
                  {/* The bundle's contents, as the real cart lists them. Drawn
                      only when there is more than one: a single chip restating
                      the line directly above it is a label, not information. */}
                  {pkg.includes.length > 1 ? (
                    <ul style={CHIPS}>
                      {pkg.includes.map((line) => (
                        <li key={line} style={CHIP}>
                          {line}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <button type="button" onClick={remove} style={REMOVE}>
                    Remove
                  </button>
                </div>
                <p style={ITEM_PRICE}>{pkg.price}</p>
              </div>
              {/* V3, signed in with a mixed cart: the item outside the
                  targeted SKUs, until Checkout drops it. */}
              {extra ? (
                <div style={ITEM}>
                  <div style={ITEM_MAIN}>
                    <p style={ITEM_NAME}>{extra.name}</p>
                  </div>
                  <p style={ITEM_PRICE}>{extra.price}</p>
                </div>
              ) : null}
            </section>

            <aside aria-labelledby="order-summary" style={SUMMARY}>
              <h2 id="order-summary" style={SUMMARY_TITLE}>
                Order Summary
              </h2>
              <div style={SUMMARY_BODY}>
                <label style={PROMO_GROUP}>
                  <span style={PROMO_LABEL}>Promo code</span>
                  <span style={PROMO_ROW}>
                    <input type="text" style={PROMO_INPUT} />
                    <button type="button" style={PROMO_APPLY} title="Not wired in this prototype">
                      Apply
                    </button>
                  </span>
                </label>
                <div style={TOTALS}>
                  <p style={TOTAL_ROW}>
                    <span>Subtotal</span>
                    <span>{total}</span>
                  </p>
                  <p style={{ ...TOTAL_ROW, fontWeight: 800 }}>
                    <span>Order Total</span>
                    <span>{total}</span>
                  </p>
                </div>
                {/* ⚠ THE HAND-OFF. This is the one control on the public site
                    that opens one of the flow's own pages, and it carries the
                    whole query string so the state, the line of authority and
                    the flow all survive the crossing. */}
                {/* ⚠ NOTHING TARGETED: CHECKOUT GOES NOWHERE — 2026-11-18,
                    Afsana. Signed in or not, Has Atlas or not, the learner
                    goes on to today's OCD checkout, which this prototype does
                    not mock — so the walk ends at this button, before the
                    Partner Code question. */}
                <button
                  type="button"
                  className="cre-e2e-cta"
                  style={CHECKOUT}
                  title={endsAtCart ? 'The end of this flow — the current OCD checkout, not mocked here' : undefined}
                  onClick={() => {
                    if (endsAtCart) return
                    if (signedInAsk || asksHere) setAsking(true)
                    else navigate({ pathname: checkoutPath, search: params.toString() })
                  }}
                >
                  Checkout
                </button>
              </div>
            </aside>
          </div>
        ) : (
          /* ⚠ A REAL STATE, reachable by pressing Remove. Without a way back to
             the catalogue it is a dead end — the one screen in the walk with no
             forward move. */
          <div style={EMPTY}>
            <p style={EMPTY_TEXT}>Your cart is empty.</p>
            <button
              type="button"
              className="cre-e2e-cta"
              style={CHECKOUT}
              onClick={() =>
                navigate({ pathname: '/end-to-end-demo/find', search: params.toString() })
              }
            >
              Find a course
            </button>
          </div>
        )}
      </main>

      <XcelFooter />
    </div>
  )
}

/** "$299.00" + "$49.00" → "$348.00". */
function sumPrices(...prices: string[]): string {
  const cents = prices.reduce((sum, p) => sum + Math.round(Number(p.replace(/[^0-9.]/g, '')) * 100), 0)
  return `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

/* ── Styles ─────────────────────────────────────────────────────────────── */

const PAGE: CSSProperties = { minHeight: '100%', background: 'var(--color-fixed-light)' }

const BODY: CSSProperties = {
  padding: '36px 48px 72px',
  display: 'flex',
  flexDirection: 'column',
  gap: 24,
  background: 'var(--color-fixed-light)',
}

const TITLE: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-e2e-serif)',
  fontWeight: 700,
  fontSize: 30,
  lineHeight: '38px',
  color: 'var(--color-text-primary)',
}

const LAYOUT: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-start',
  gap: 48,
}

const ITEMS: CSSProperties = { flex: '1 1 520px', minWidth: 0 }

const ITEM: CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  gap: 24,
  padding: '18px 0 20px',
  borderTop: '1px solid var(--color-e2e-card-outline)',
  borderBottom: '1px solid var(--color-e2e-card-outline)',
}

const ITEM_MAIN: CSSProperties = {
  flex: '1 1 auto',
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  alignItems: 'flex-start',
}

const ITEM_NAME: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 800,
  fontSize: 15,
  lineHeight: '22px',
  color: 'var(--color-text-primary)',
}

const CHIPS: CSSProperties = {
  listStyle: 'none',
  margin: 0,
  padding: 0,
  width: '100%',
  maxWidth: 440,
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
}

const CHIP: CSSProperties = {
  padding: '11px 14px',
  background: 'var(--color-e2e-form-locked)',
  fontFamily: 'var(--font-e2e-avenir)',
  fontSize: 14,
  lineHeight: '20px',
  color: 'var(--color-text-primary)',
}

const REMOVE: CSSProperties = {
  padding: 0,
  border: 'none',
  background: 'none',
  fontFamily: 'var(--font-e2e-avenir)',
  fontSize: 14,
  color: 'var(--color-e2e-link)',
  textDecoration: 'underline',
  cursor: 'pointer',
}

const ITEM_PRICE: CSSProperties = {
  flex: 'none',
  margin: 0,
  fontFamily: 'var(--font-e2e-avenir)',
  fontSize: 15,
  lineHeight: '22px',
  color: 'var(--color-text-primary)',
}

const SUMMARY: CSSProperties = {
  flex: '0 1 340px',
  boxSizing: 'border-box',
  border: '1px solid var(--color-e2e-card-outline)',
  background: 'var(--color-fixed-light)',
}

const SUMMARY_TITLE: CSSProperties = {
  margin: 0,
  padding: '18px 20px',
  background: 'var(--color-secondary-200)',
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 800,
  fontSize: 17,
  lineHeight: '24px',
  color: 'var(--color-text-primary)',
}

const SUMMARY_BODY: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 20,
  padding: 20,
}

const PROMO_GROUP: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 8 }

const PROMO_LABEL: CSSProperties = {
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 800,
  fontSize: 13,
  color: 'var(--color-text-primary)',
}

const PROMO_ROW: CSSProperties = { display: 'flex' }

const PROMO_INPUT: CSSProperties = {
  boxSizing: 'border-box',
  flex: '1 1 auto',
  minWidth: 0,
  height: 38,
  padding: '0 10px',
  border: '1px solid var(--color-e2e-card-outline)',
  borderRight: 'none',
  background: 'var(--color-fixed-light)',
  fontFamily: 'var(--font-e2e-avenir)',
  fontSize: 14,
}

const PROMO_APPLY: CSSProperties = {
  flex: 'none',
  width: 86,
  height: 38,
  border: 'none',
  background: 'var(--color-e2e-course-band)',
  color: 'var(--color-fixed-light)',
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 700,
  fontSize: 14,
  cursor: 'pointer',
}

const TOTALS: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  paddingTop: 18,
  borderTop: '1px solid var(--color-e2e-card-outline)',
}

const TOTAL_ROW: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  gap: 16,
  margin: 0,
  fontFamily: 'var(--font-e2e-avenir)',
  fontSize: 15,
  lineHeight: '22px',
  color: 'var(--color-text-primary)',
}

/* The cart's dark CTA, which is the real page's — not XCEL brick. It is the
   last step on the marketing site and reads as a hand-off rather than as
   another offer. */
const CHECKOUT: CSSProperties = {
  padding: '15px 24px',
  border: 'none',
  background: 'var(--color-e2e-course-band)',
  color: 'var(--color-fixed-light)',
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 800,
  fontSize: 16,
  cursor: 'pointer',
}

const EMPTY: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: 18,
  padding: '24px 0 60px',
  borderTop: '1px solid var(--color-e2e-card-outline)',
}

const EMPTY_TEXT: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-e2e-avenir)',
  fontSize: 15,
  color: 'var(--color-text-secondary)',
}
