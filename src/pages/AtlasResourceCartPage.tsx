import { type CSSProperties } from 'react'
import { useSearchParams } from 'react-router-dom'
import { StandaloneBrowserChrome } from '@/components/layout/BrowserChromeBar'
import { XcelFooter } from '@/components/e2e/XcelFooter'
import { XcelSiteHeader } from '@/components/e2e/XcelSiteHeader'
import { resourceProductFor, RESOURCE_CART_PARAM } from '@/data/studyResourceProducts'
import { CART_PACKAGE_PARAM } from '@/data/xcelCourseFinder'
import { INVITE_LOA_PARAM, INVITE_STATE_PARAM } from '@/data/inviteMissingDetails'
import { useEndToEndPageChrome } from './endToEndDemo'
import './inviteFlow.css'

/**
 * A STUDY RESOURCE IN THE CART (2026-12-16, Eric: "On click of the add to cart button load the on demand lecture video
 * purchase into a new tab and show it added to the cart. Use this link for the cart layout but remove the enter partner
 * code full with gray banner from the top of the page" — xcelsolutions.com/checkout/cart).
 *
 * Opened in a new tab by Add to Cart in the Home product pop-ups (`AtlasFlashcardsProductModal`). The item is the
 * address: `?item=lecture-video` or `?item=flashcards`.
 *
 * ⚠ A SIBLING OF `XcelCartPage`, not a mode of it. That page is the invite flow's cart (Afsana's), and its Checkout is
 * a hand-off into the flow's own checkout; this one ends at its Checkout button. The layout and styles are copied BY
 * VALUE from it so neither moves when the other does.
 *
 * ⚠ The site header's partner-code bar is OFF here, as asked. Checkout goes on to the invite flow's checkout with the
 * item (2026-12-16); the promo code does nothing — prototype only, nothing is sent.
 *
 * Reached only while `atlas-resources-cart` is on: off, the pop-ups' Add to Cart is not a link (2026-12-30, Eric).
 */
export function AtlasResourceCartPage() {
  useEndToEndPageChrome('Shopping Cart | XCEL')
  const [params, setParams] = useSearchParams()
  const product = resourceProductFor(params.get(RESOURCE_CART_PARAM))

  const remove = () => {
    const next = new URLSearchParams(params)
    next.delete(RESOURCE_CART_PARAM)
    setParams(next, { replace: true })
  }

  return (
    <div style={PAGE} data-testid="atlas-resource-cart">
      <StandaloneBrowserChrome />
      <XcelSiteHeader partnerBar={false} />

      <main style={BODY}>
        <h1 style={TITLE}>Your cart</h1>
        {product ? (
          <div style={LAYOUT}>
            <section aria-label="Items" style={ITEMS}>
              <div style={ITEM}>
                <div style={ITEM_MAIN}>
                  <p style={ITEM_NAME}>{product.title}</p>
                  <button type="button" onClick={remove} style={REMOVE}>
                    Remove
                  </button>
                </div>
                <p style={ITEM_PRICE}>{product.price}</p>
              </div>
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
                    <span>{product.price}</span>
                  </p>
                  <p style={{ ...TOTAL_ROW, fontWeight: 800 }}>
                    <span>Order Total</span>
                    <span>{product.price}</span>
                  </p>
                </div>
                {/* ⚠ ON TO THE INVITE FLOW V3 CHECKOUT (2026-12-16, Eric: "Upon clicking the checkout button load the
                    content from the cart into the checkout page/process shown here" — the feat/invite-flow-v3
                    checkout, as the B2C guest arrives at it). The item goes as the cart's package, `pkg=<key>`, which
                    `cartPackage` reads as this product on the checkout and the pages after it. Florida, Life and
                    Health is the address the checkout was pointed at; the resource itself names no state. */}
                <button
                  type="button"
                  className="cre-e2e-cta"
                  style={CHECKOUT}
                  onClick={() => {
                    if (!product.cartKey) return
                    const next = new URLSearchParams({
                      demo: '1',
                      /* The guest's checkout — B2C, no partner, so the list price — not the partner's QR arm. */
                      ff: 'invite-v3-model:b2c',
                      version: 'jill-atlas-main',
                      [CART_PACKAGE_PARAM]: product.cartKey,
                      [INVITE_STATE_PARAM]: 'Florida',
                      [INVITE_LOA_PARAM]: 'Life and Health',
                    })
                    /* A full load, not `navigate`: `?ff=` is read when the app boots, so an in-app move would
                       keep whichever model the design controls were last on. */
                    window.location.assign(`/end-to-end-demo/checkout?${next.toString()}`)
                  }}
                >
                  Checkout
                </button>
              </div>
            </aside>
          </div>
        ) : (
          /* The real site's empty cart, reached by Remove. */
          <div style={EMPTY}>
            <p style={EMPTY_TEXT}>You have no items in your shopping cart.</p>
          </div>
        )}
      </main>

      <XcelFooter />
    </div>
  )
}

/* ── Styles — copied by value from XcelCartPage ─────────────────────────── */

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

const LAYOUT: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 48 }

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

const SUMMARY_BODY: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 20, padding: 20 }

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
