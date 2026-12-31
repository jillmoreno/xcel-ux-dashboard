/* INVITE FLOW V4 — checkout (/end-to-end-demo/checkout), 2026-12-23, Afsana.
 *
 * The LIVE secure checkout, from three screenshots of it (the page after the
 * modals, Save & Continue pressed on an empty form, and the student
 * information saved). It draws in Invite
 * Flow V3 while `invite-v4-modals` is on; `InvitedCheckoutPageV3` keeps
 * drawing with it off and is not touched by work in here.
 *
 * What differs from V3: starred labels and the live field order, an error under
 * each empty field, the saved details folded to a summary with Edit, Payment as Google Pay / Credit Card / PayPal with a whole
 * billing form in the card, and one line for the product.
 *
 * ⚠ THREE THINGS ARE NOT THE LIVE PAGE'S, on purpose:
 *   - Street address has its own red edge and its message is under it (live:
 *     no edge, message under the optional line);
 *   - no error ends in a full stop (live: only State/Province does);
 *   - Save & Continue moves focus to the first field to fix.
 *
 * ⚠ PAYMENT AFTER A PRESS IS A GUESS. No screenshot shows its errors, what
 * follows its Save & Continue, or Google Pay and PayPal picked, so those
 * follow the student form rather than the live page.
 *
 * ⚠ THE LOCKED PAYMENT SECTION IS THE LIVE PAGE'S 20%, with no note to say why
 * (Afsana: "match the live").
 *
 * The data and the rules are V3's, imported: which flow, who verifies, the
 * prices, the cart. See that file for the reasons.
 */
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { LockSolid } from '@/icons'
import {
  E2E_LEARNER_EMAIL,
  E2E_LEARNER_PHONE,
  E2E_ORIGINAL_PRICE,
  E2E_PARTNER_NAME,
  E2E_PARTNER_PRICE,
  useEndToEndCourseTitle,
  useEndToEndDemoParams,
} from './endToEndDemo'
import { INVITE_LOA_PARAM, INVITE_STATE_PARAM, inviteProductTitle, useInviteChoice } from '@/data/inviteMissingDetails'
import { CART_PACKAGE_PARAM, cartPackage } from '@/data/xcelCourseFinder'
import {
  emailCheckV3,
  suppliesEmailV3,
  useInviteFlowV3,
  useV3SignedInCart,
  verifiesEmailFirst,
} from '@/data/inviteFlowsV3'
import {
  EMAIL_VERIFIED_PARAM,
  readVerifiedIdentity,
  storeVerifiedIdentity,
  useEmailVerified,
  type VerifiedIdentity,
} from '@/data/inviteVerification'
import {
  PARTNER_CODE_PARAM,
  asksForPartnerCode,
  emailEnteredTwice,
  looksLikeEmail,
  signedIn,
  useInviteFlow,
  usePartnerAttribution,
  usePartnerCodeAnswered,
  usePartnerCodeAsk,
  verifiesEmailBeforeCheckout,
} from '@/data/inviteFlows'
import { InviteXcelLogo } from '@/components/e2e/InviteXcelLogo'
import { LoadingDialogV4 } from '@/components/e2e/LoadingDialogV4'
import { VerifyEmailModalV4 } from '@/components/e2e/VerifyEmailModalV4'
import { LOADING_HANDOFF_MS } from '@/components/e2e/XcelLoadingPage'
import { PartnerCodeAskModalV4 } from '@/components/e2e/XcelModalsV4'
import { StandaloneBrowserChrome } from '@/components/layout/BrowserChromeBar'
import './inviteFlow.css'
import './checkoutV4.css'

type Person = {
  first: string
  last: string
  street: string
  line2: string
  state: string
  city: string
  zip: string
  phone: string
}
type Card = { number: string; code: string; month: string; year: string }
type Method = 'google' | 'card' | 'paypal'
type Errors<T> = Partial<Record<keyof T, string>>

/* DEMO DATA — the demo learner at an invented address and a 555 number. */
const DEMO_PERSON: Person = {
  first: 'Jordan',
  last: 'Navarro',
  street: '1200 Bayshore Boulevard',
  line2: '',
  state: 'Florida',
  city: 'Tampa',
  zip: '33606',
  phone: E2E_LEARNER_PHONE,
}
const BLANK_PERSON: Person = { first: '', last: '', street: '', line2: '', state: '', city: '', zip: '', phone: '' }

const YEARS = Array.from({ length: 10 }, (_, i) => String(new Date().getFullYear() + i))
/* TEST DATA ONLY — Visa's published test card, not a real one. */
const TEST_CARD: Card = { number: '4242 4242 4242 4242', code: '123', month: '12', year: YEARS[4] }
const BLANK_CARD: Card = { number: '', code: '', month: '', year: '' }

const MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'))
const STATES = ['Florida', 'Georgia', 'Illinois', 'New York', 'Texas']
const CARD_MARKS = [
  ['amex', 'American Express'],
  ['visa', 'Visa'],
  ['mastercard', 'Mastercard'],
  ['discover', 'Discover'],
] as const

/* The live page's words, in the order the fields are drawn — which is also
   the order focus looks for the first one to fix. */
const PERSON_REQUIRED: [keyof Person, string][] = [
  ['first', 'First name required'],
  ['last', 'Last name required'],
  ['street', 'Address required'],
  ['state', 'State/Province required'],
  ['city', 'City required'],
  ['zip', 'Zip code required'],
  ['phone', 'Phone number required'],
]
const CARD_REQUIRED: [keyof Card, string][] = [
  ['number', 'Card number required'],
  ['code', 'Security code required'],
  ['month', 'Month required'],
  ['year', 'Year required'],
]

function missing<T extends Record<string, string>>(value: T, required: [keyof T, string][]): Errors<T> {
  const found: Errors<T> = {}
  for (const [key, message] of required) if (value[key].trim() === '') found[key] = message
  return found
}

/** Focus the first field to fix, in the order given. */
function focusFirst(ids: (string | false | undefined)[]) {
  const first = ids.find(Boolean)
  if (first) document.getElementById(first)?.focus()
}

export function InvitedCheckoutPageV4() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const flow = useInviteFlow()
  const v3Flow = useInviteFlowV3()

  /* ── who asks what, before the form ── */
  const partnerAsk = usePartnerCodeAsk()
  const partnerAnswered = usePartnerCodeAnswered()
  const askingForPartnerCode = partnerAsk === 'modal' && asksForPartnerCode(flow) && !partnerAnswered
  const partnered = usePartnerAttribution()

  const verifiesFirst = verifiesEmailBeforeCheckout(flow) || verifiesEmailFirst(v3Flow)
  const v3Check = emailCheckV3(v3Flow)
  const emailVerified = useEmailVerified()
  const verifyingEmail = verifiesFirst && !emailVerified
  const [verifiedIdentity, setVerifiedIdentity] = useState<VerifiedIdentity | null>(() =>
    verifiesFirst && emailVerified ? readVerifiedIdentity() : null,
  )

  /* A signed-in cart with nothing targeted ends its walk on this page. */
  const signedInCart = useV3SignedInCart()
  const signedInLine = signedInCart?.line
  const endsAtCheckout = signedInCart?.cart === 'none'

  /* ── the email: typed here only where nothing before this asked for it ── */
  const typesEmail = emailEnteredTwice(flow) && !verifiesFirst
  const [typedEmail, setTypedEmail] = useState('')
  const lockedEmail = verifiesFirst
    ? emailVerified
      ? (verifiedIdentity?.email ?? E2E_LEARNER_EMAIL)
      : ''
    : E2E_LEARNER_EMAIL
  const email = typesEmail ? typedEmail : lockedEmail
  const knownAccount = signedIn(flow)
  const supplied = suppliesEmailV3(v3Flow)
  /* ⚠ DIRECT EMAIL HAS NO CODE SINCE 2026-12-23 (Afsana): the email, then
     straight to the name. With an Atlas account it still logs in, and every
     other flow still sends a code. V3's checkout keeps the code. */
  const second = supplied && v3Check.second === 'code' ? 'name' : v3Check.second
  /* The name was given in the dialog, so the form shows it locked. */
  const namedFirst = verifiesFirst && emailVerified && (second === 'code' || second === 'name')
  const emailNote = verifiesFirst
    ? namedFirst
      ? 'This is the address you verified. Your account will be created with it.'
      : null
    : typesEmail || endsAtCheckout
      ? null
      : knownAccount
        ? 'This is the email on your XCEL account. Your learning dashboard account will be created with it.'
        : `This is the address ${E2E_PARTNER_NAME} sent your invitation to. Your account will be created with it.`

  /* ── 1. student information ── */
  const filledFromAccount = knownAccount || (v3Check.accountKnown && emailVerified)
  const [student, setStudent] = useState<Person>(() =>
    filledFromAccount
      ? DEMO_PERSON
      : namedFirst
        ? /* A checked link opened in a fresh tab has no name to read: the demo
             learner's, as the email falls back to theirs — the fields are
             locked, so blank would be a dead end. */
          {
            ...BLANK_PERSON,
            first: verifiedIdentity?.first ?? DEMO_PERSON.first,
            last: verifiedIdentity?.last ?? DEMO_PERSON.last,
          }
        : BLANK_PERSON,
  )
  const [studentSaved, setStudentSaved] = useState(filledFromAccount)
  const [studentTried, setStudentTried] = useState(false)
  const studentMissing = missing(student, PERSON_REQUIRED)
  const emailMissing =
    email.trim() === '' ? 'Email required' : looksLikeEmail(email) ? undefined : 'Enter a valid email address'
  const saveStudent = () => {
    setStudentTried(true)
    if (!emailMissing && Object.keys(studentMissing).length === 0) {
      setStudentSaved(true)
      setJustMoved('saved')
      return
    }
    const [first, last, ...rest] = PERSON_REQUIRED
    focusFirst([
      studentMissing[first[0]] && 'student-first',
      studentMissing[last[0]] && 'student-last',
      emailMissing && 'student-email',
      ...rest.map(([key]) => studentMissing[key] && `student-${key}`),
    ])
  }
  /* Saving folds the form and Edit opens it, so the button pressed is gone:
     focus goes on to Payment, or back to the first field that can change. */
  const [justMoved, setJustMoved] = useState<'saved' | 'editing' | null>(null)
  useEffect(() => {
    if (justMoved === 'saved') document.getElementById('checkout-payment')?.focus()
    if (justMoved === 'editing') focusFirst([namedFirst ? 'student-street' : 'student-first'])
  }, [justMoved, namedFirst])

  /* Changing a saved detail closes Payment again until it is saved. */
  const editStudent = (next: Person) => {
    setStudent(next)
    setStudentSaved(false)
  }

  /* ── 2. payment ── */
  const [sameBilling, setSameBilling] = useState(true)
  const [ownBilling, setOwnBilling] = useState<Person>(BLANK_PERSON)
  const billing = sameBilling ? student : ownBilling
  const [method, setMethod] = useState<Method>('card')
  const [card, setCard] = useState<Card>(BLANK_CARD)
  const [paymentTried, setPaymentTried] = useState(false)
  const [paymentSaved, setPaymentSaved] = useState(false)
  const cardMissing = missing(card, CARD_REQUIRED)
  const billingMissing = missing(billing, PERSON_REQUIRED)
  const savePayment = () => {
    setPaymentTried(true)
    if (Object.keys(cardMissing).length + Object.keys(billingMissing).length === 0) {
      setPaymentSaved(true)
      return
    }
    focusFirst([
      ...CARD_REQUIRED.map(([key]) => cardMissing[key] && `card-${key}`),
      ...PERSON_REQUIRED.map(([key]) => billingMissing[key] && `billing-${key}`),
    ])
  }
  const editCard = (next: Partial<Card>) => {
    setCard((prev) => ({ ...prev, ...next }))
    setPaymentSaved(false)
  }
  /* Google Pay and PayPal take the payment themselves, so picking one is
     enough. */
  const canOrder = studentSaved && (method !== 'card' || paymentSaved)

  /* ── the order ── */
  const [placing, setPlacing] = useState(false)
  useEndToEndDemoParams()
  const advertisedTitle = useEndToEndCourseTitle()
  const inviteChoice = useInviteChoice()
  const inCart = cartPackage(
    params.get(INVITE_STATE_PARAM) ?? '',
    params.get(INVITE_LOA_PARAM) ?? '',
    params.get(CART_PACKAGE_PARAM),
  )
  const pkg = inCart && signedInLine ? signedInLine : inCart
  const courseTitle = pkg?.name ?? (inviteChoice ? inviteProductTitle(inviteChoice) : advertisedTitle)
  const price = partnered ? E2E_PARTNER_PRICE : (pkg?.price ?? E2E_ORIGINAL_PRICE)
  const listPrice = pkg?.listPrice ?? E2E_ORIGINAL_PRICE

  useEffect(() => {
    if (!placing) return
    const timer = window.setTimeout(() => {
      navigate(`/end-to-end-demo/confirmation?${params.toString()}`, { replace: true })
    }, LOADING_HANDOFF_MS)
    return () => window.clearTimeout(timer)
  }, [placing, navigate, params])

  useEffect(() => {
    const before = document.title
    // A tick later: AccountContext names the tab on mount too.
    const t = window.setTimeout(() => {
      document.title = 'Checkout'
    }, 0)
    return () => {
      window.clearTimeout(t)
      document.title = before
    }
  }, [])

  const emailVerifiedWith = (identity: VerifiedIdentity) => {
    const first = identity.first.trim()
    const last = identity.last.trim()
    storeVerifiedIdentity(identity)
    setVerifiedIdentity({ first, last, email: identity.email.trim() })
    setStudent((prev) => (v3Check.accountKnown ? DEMO_PERSON : { ...prev, first, last }))
    setStudentSaved(v3Check.accountKnown)
    const next = new URLSearchParams(params)
    next.set(EMAIL_VERIFIED_PARAM, '1')
    setParams(next, { replace: true })
  }

  const answerPartnerCode = (value: 'yes' | 'no') => {
    const next = new URLSearchParams(params)
    next.set(PARTNER_CODE_PARAM, value)
    setParams(next, { replace: true })
  }

  return (
    <div style={PAGE}>
      {placing ? <LoadingDialogV4 message="Placing your order" /> : null}
      {askingForPartnerCode ? (
        <PartnerCodeAskModalV4
          onAnswer={answerPartnerCode}
          onClose={() => navigate(`/end-to-end-demo/cart?${params.toString()}`)}
        />
      ) : null}
      {verifyingEmail && !askingForPartnerCode ? (
        <VerifyEmailModalV4
          onVerified={emailVerifiedWith}
          second={second}
          signsIn={v3Check.signsIn}
          suppliedEmail={supplied ? E2E_LEARNER_EMAIL : undefined}
        />
      ) : null}
      <StandaloneBrowserChrome />

      <header style={HEADER}>
        {/* The logo on the left, 32 in, as on V4's other pages (2026-12-30,
            Afsana). The empty span is the logo's width, so Secure Checkout
            stays in the middle of the page. */}
        <InviteXcelLogo style={HEADER_LOGO} newHeight={48} />
        <p style={SECURE_CHECKOUT}>
          <LockSolid size={12} aria-hidden />
          Secure Checkout
        </p>
        <span aria-hidden style={{ width: HEADER_LOGO_WIDTH, flex: 'none' }} />
      </header>

      <main style={MAIN}>
        {/* 1. STUDENT INFORMATION */}
        <section aria-labelledby="checkout-student" style={COLUMN}>
          <h3 id="checkout-student" style={STEP_TITLE}>
            1. Student information
          </h3>
          {studentSaved ? (
            <div style={{ ...PANEL, padding: '20px 20px 30px', gap: 30 }}>
              <p style={TEXT_16}>
                {[
                  `${student.first} ${student.last}`,
                  email,
                  [student.street, student.line2].filter(Boolean).join(', '),
                  `${student.city}, ${student.state} ${student.zip}`,
                  'United States',
                  student.phone,
                ].map((line, i) => (
                  <span key={i} style={{ display: 'block', overflowWrap: 'anywhere' }}>
                    {line}
                  </span>
                ))}
              </p>
              <button
                type="button"
                aria-label="Edit student information"
                className="cre-cov4-edit"
                onClick={() => {
                  setStudentSaved(false)
                  setJustMoved('editing')
                }}
              >
                Edit
              </button>
            </div>
          ) : (
            <form
              noValidate
              style={{ ...PANEL, ...FORM, position: 'relative' }}
              onSubmit={(e) => {
                e.preventDefault()
                saveStudent()
              }}
            >
              <PersonFields
                idPrefix="student"
                value={student}
                onChange={editStudent}
                errors={studentTried ? studentMissing : {}}
                nameLocked={namedFirst}
              >
                <Labelled
                  id="student-email"
                  label="Email"
                  error={studentTried ? emailMissing : undefined}
                  note={emailNote}
                >
                  {(aria) => (
                    <input
                      {...aria}
                      type="email"
                      autoComplete="email"
                      value={email}
                      /* Locked once it has been checked; still reachable, so a
                         keyboard or screen reader can read it back. */
                      readOnly={!typesEmail}
                      onChange={(e) => {
                        setTypedEmail(e.target.value)
                        setStudentSaved(false)
                      }}
                      className={typesEmail || verifyingEmail ? 'cre-cov4-field' : 'cre-cov4-field is-locked'}
                    />
                  )}
                </Labelled>
                {/* Not on the live page (2026-12-23, Afsana). */}
                <h4 style={HOME_ADDRESS_TITLE}>Current Home Address</h4>
              </PersonFields>
              <Check
                checked={sameBilling}
                onChange={(on) => {
                  setSameBilling(on)
                  /* A different billing address has to be saved again. */
                  setPaymentSaved(false)
                }}
              >
                Use this as billing address
              </Check>
              <button type="submit" className="cre-e2e-dark" style={SAVE}>
                Save &amp; Continue
              </button>
              <DemoFill
                what="details"
                onFill={() => {
                  editStudent(DEMO_PERSON)
                  setTypedEmail(E2E_LEARNER_EMAIL)
                }}
              />
            </form>
          )}
        </section>

        {/* 2. PAYMENT — `inert` until the student information is saved. */}
        <section
          aria-labelledby="checkout-payment"
          inert={studentSaved ? undefined : true}
          style={{ ...COLUMN, ...(studentSaved ? null : LOCKED) }}
        >
          <div style={PAYMENT_HEAD}>
            <h3 id="checkout-payment" tabIndex={-1} style={{ ...STEP_TITLE, outline: 'none' }}>
              2. Payment
            </h3>
            <span style={SECURE_TAG}>
              Secure
              <LockSolid size={9} aria-hidden />
            </span>
          </div>
          <div role="radiogroup" aria-labelledby="checkout-payment" style={{ ...PANEL, overflow: 'hidden' }}>
            <MethodRow id="google" label="Google Pay" method={method} onPick={setMethod}>
              <img src="/brand/checkout/google-pay.png" alt="" width={80} height={42} style={{ display: 'block' }} />
            </MethodRow>
            <MethodRow id="card" label="Credit Card" method={method} onPick={setMethod}>
              <span style={{ display: 'flex', gap: 8 }}>
                {CARD_MARKS.map(([file, name]) => (
                  <img key={file} src={`/brand/checkout/card-${file}.png`} alt={name} width={36} height={36} style={{ display: 'block' }} />
                ))}
              </span>
            </MethodRow>
            {method === 'card' ? (
              <form
                noValidate
                style={{ ...FORM, position: 'relative', borderTop: LINE }}
                onSubmit={(e) => {
                  e.preventDefault()
                  savePayment()
                }}
              >
                <div style={TWO_UP}>
                  <CardField
                    id="card-number"
                    label="Card number"
                    value={card.number}
                    onFill={() => editCard({ number: TEST_CARD.number })}
                    error={paymentTried ? cardMissing.number : undefined}
                  />
                  <CardField
                    id="card-code"
                    label="Security code"
                    value={card.code}
                    onFill={() => editCard({ code: TEST_CARD.code })}
                    error={paymentTried ? cardMissing.code : undefined}
                  />
                </div>
                <fieldset style={FIELDSET}>
                  <legend style={{ ...LABEL, padding: 0, marginBottom: 6 }}>Expiration date *</legend>
                  <div style={TWO_UP}>
                    {(['month', 'year'] as const).map((key) => {
                      const name = key === 'month' ? 'Month' : 'Year'
                      return (
                        <Labelled key={key} id={`card-${key}`} label={name} hideLabel error={paymentTried ? cardMissing[key] : undefined}>
                          {(aria) => (
                            <Select
                              aria={aria}
                              value={card[key]}
                              onChange={(v) => editCard({ [key]: v })}
                              blank={name}
                              options={key === 'month' ? MONTHS : YEARS}
                            />
                          )}
                        </Labelled>
                      )
                    })}
                  </div>
                </fieldset>
                <span style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <Check>Securely store credit card for later use.</Check>
                  {/* The live page's ? — what it says is not known, so it is
                      a picture until it is. */}
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" style={HELP} aria-hidden>
                    <circle cx="12" cy="12" r="10.5" />
                    <path d="M9 9.5a3 3 0 1 1 4.2 2.7c-.8.4-1.2 1-1.2 1.8M12 17.2h.01" />
                  </svg>
                </span>
                <h4 style={SECTION_TITLE}>Payment billing address</h4>
                <PersonFields
                  idPrefix="billing"
                  value={billing}
                  onChange={(next) => {
                    /* Editing it makes it its own address. */
                    setOwnBilling(next)
                    setSameBilling(false)
                    setPaymentSaved(false)
                  }}
                  errors={paymentTried ? billingMissing : {}}
                />
                <button type="submit" className="cre-e2e-dark" style={SAVE}>
                  Save &amp; Continue
                </button>
                <DemoFill
                  what="card"
                  onFill={() => {
                    setCard(TEST_CARD)
                    setPaymentSaved(false)
                    if (!sameBilling) setOwnBilling(DEMO_PERSON)
                  }}
                />
              </form>
            ) : null}
            <MethodRow id="paypal" label="PayPal" method={method} onPick={setMethod}>
              <img src="/brand/checkout/paypal.jpg" alt="" width={68} height={44} style={{ display: 'block' }} />
            </MethodRow>
          </div>
        </section>

        {/* ORDER SUMMARY */}
        <section aria-labelledby="checkout-summary" style={COLUMN}>
          <h3 id="checkout-summary" style={STEP_TITLE}>
            Order summary
          </h3>
          <div style={{ ...PANEL, overflow: 'hidden', background: 'var(--color-e2e-summary)' }}>
            <p style={SUMMARY_PRODUCT}>
              <span>{courseTitle}</span>
              {/* A partner's discount is taken off the list price, so that one
                  is struck; the live page (no partner) shows the price. */}
              {partnered ? (
                <s style={{ position: 'relative', alignSelf: 'flex-start', textDecoration: 'none' }}>
                  {listPrice}
                  <img src="/brand/e2e-price-strike.svg" alt="" aria-hidden style={PRICE_STRIKE} />
                </s>
              ) : (
                <span>{price}</span>
              )}
            </p>
            <div style={SUMMARY_REST}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label htmlFor="checkout-promo" style={LABEL}>
                  Promo code
                </label>
                <div style={{ display: 'flex' }}>
                  <input id="checkout-promo" type="text" className="cre-cov4-field is-promo" />
                  <button type="button" className="cre-e2e-muted" style={APPLY}>
                    Apply
                  </button>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {partnered ? <TotalRow label="Partner Discount Price">{E2E_PARTNER_PRICE}</TotalRow> : null}
                <TotalRow label="Subtotal">{price}</TotalRow>
                <TotalRow label="Grand Total" strong>
                  {price}
                </TotalRow>
              </div>
              <button
                type="button"
                disabled={!canOrder}
                className="cre-cov4-order"
                onClick={() => {
                  if (!endsAtCheckout) setPlacing(true)
                }}
                title={endsAtCheckout ? 'The end of this flow — the existing checkout' : undefined}
              >
                Place your order
              </button>
              <p style={TERMS}>
                By completing your purchase, you agree to our{' '}
                <button type="button" className="cre-cov4-terms">
                  Terms of Service
                </button>
                .
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

/* ── The form's parts ───────────────────────────────────────────────────── */

type Aria = {
  id: string
  'aria-required': true | undefined
  'aria-invalid': true | undefined
  'aria-describedby': string | undefined
}

/** A field with its starred label, and under it the error or the note. */
function Labelled({
  id,
  label,
  hideLabel = false,
  error,
  note,
  children,
}: {
  id: string
  label: string
  hideLabel?: boolean
  error?: string
  note?: string | null
  children: (aria: Aria) => ReactNode
}) {
  const under = error ? `${id}-error` : note ? `${id}-note` : undefined
  return (
    <div style={FIELD_GROUP}>
      <label htmlFor={id} style={hideLabel ? HIDDEN : LABEL}>
        {hideLabel ? label : `${label} *`}
      </label>
      {children({
        id,
        'aria-required': true,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': under,
      })}
      {error ? (
        <p id={under} style={ERROR}>
          {error}
        </p>
      ) : note ? (
        <p id={under} style={NOTE}>
          {note}
        </p>
      ) : null}
    </div>
  )
}

/** Name, address and phone, in the live order. The student form slots its
 *  email in under the names. */
function PersonFields({
  idPrefix,
  value,
  onChange,
  errors,
  nameLocked = false,
  children,
}: {
  idPrefix: 'student' | 'billing'
  value: Person
  onChange: (next: Person) => void
  errors: Errors<Person>
  /** The name given with the code belongs to the account. */
  nameLocked?: boolean
  children?: ReactNode
}) {
  const text = (key: keyof Person, label: string, autoComplete: string, locked = false) => (
    <Labelled id={`${idPrefix}-${key}`} label={label} error={errors[key]}>
      {(aria) => (
        <input
          {...aria}
          type={key === 'phone' ? 'tel' : 'text'}
          autoComplete={autoComplete}
          value={value[key]}
          readOnly={locked}
          onChange={(e) => onChange({ ...value, [key]: e.target.value })}
          className={locked ? 'cre-cov4-field is-locked' : 'cre-cov4-field'}
        />
      )}
    </Labelled>
  )
  return (
    <>
      <div style={TWO_UP}>
        {text('first', 'First name', 'given-name', nameLocked)}
        {text('last', 'Last name', 'family-name', nameLocked)}
      </div>
      {children}
      {/* Two titled lines (2026-12-28, Afsana); live has one title over both. */}
      {text('street', 'Street Address Line 1', 'address-line1')}
      <div style={FIELD_GROUP}>
        <label htmlFor={`${idPrefix}-line2`} style={LABEL}>
          Street Address Line 2 <span style={{ fontWeight: 400 }}>(Optional)</span>
        </label>
        <input
          id={`${idPrefix}-line2`}
          type="text"
          placeholder="Apartment, Building, etc."
          autoComplete="address-line2"
          value={value.line2}
          onChange={(e) => onChange({ ...value, line2: e.target.value })}
          className="cre-cov4-field"
        />
      </div>
      <div style={TWO_UP}>
        <Labelled id={`${idPrefix}-country`} label="Country">
          {(aria) => <Select aria={aria} options={['United States']} />}
        </Labelled>
        <Labelled id={`${idPrefix}-state`} label="State/Province" error={errors.state}>
          {(aria) => (
            <Select
              aria={aria}
              value={value.state}
              onChange={(state) => onChange({ ...value, state })}
              blank="Select"
              options={STATES}
            />
          )}
        </Labelled>
      </div>
      <div style={TWO_UP}>
        {text('city', 'City', 'address-level2')}
        {text('zip', 'Zip/Postal Code', 'postal-code')}
      </div>
      {text('phone', 'Phone number', 'tel')}
    </>
  )
}

function Select({
  aria,
  value,
  onChange,
  blank,
  options,
}: {
  aria: Aria
  value?: string
  onChange?: (v: string) => void
  /** The unpicked option's words. */
  blank?: string
  options: string[]
}) {
  return (
    <span style={{ position: 'relative', display: 'block' }}>
      <select
        {...aria}
        value={value}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        className="cre-cov4-field is-select"
      >
        {blank ? <option value="">{blank}</option> : null}
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <img src="/brand/checkout/select-chevron.svg" alt="" width={12} height={8} style={SELECT_CHEVRON} />
    </span>
  )
}

/** A card field. It takes no typing, so no real card number can be entered: a
 *  click, or any key that would type, fills it with the test card's. */
function CardField({
  id,
  label,
  value,
  onFill,
  error,
}: {
  id: string
  label: string
  value: string
  onFill: () => void
  error?: string
}) {
  return (
    <Labelled id={id} label={label} error={error}>
      {(aria) => (
        <input
          {...aria}
          type="text"
          autoComplete="off"
          readOnly
          value={value}
          title="Demo: fills with a test card"
          onClick={onFill}
          onKeyDown={(e) => {
            if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) onFill()
          }}
          className="cre-cov4-field is-card"
        />
      )}
    </Labelled>
  )
}

function MethodRow({
  id,
  label,
  method,
  onPick,
  children,
}: {
  id: Method
  label: string
  method: Method
  onPick: (m: Method) => void
  children: ReactNode
}) {
  return (
    <label
      className="cre-cov4-method"
      style={{
        ...METHOD,
        borderTop: id === 'google' ? undefined : LINE,
        background: method === id ? 'var(--color-fixed-light)' : 'var(--color-e2e-summary)',
      }}
    >
      <input type="radio" name="checkout-method" checked={method === id} onChange={() => onPick(id)} style={BOX} />
      <span style={{ flex: '1 1 0' }}>{label}</span>
      {children}
    </label>
  )
}

function Check({
  checked,
  onChange,
  children,
}: {
  checked?: boolean
  onChange?: (on: boolean) => void
  children: ReactNode
}) {
  return (
    <label style={CHECK}>
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange ? (e) => onChange(e.target.checked) : undefined}
        style={BOX}
      />
      {children}
    </label>
  )
}

/** The flow's demo shortcut: an invisible, labelled corner. */
function DemoFill({ what, onFill }: { what: 'details' | 'card'; onFill: () => void }) {
  const label = what === 'card' ? 'Fill in a test card' : 'Fill in the demo learner’s details'
  return <button type="button" aria-label={label} title={`Demo shortcut: ${label.toLowerCase()}`} style={DEMO_FILL} onClick={onFill} />
}

function TotalRow({ label, strong = false, children }: { label: string; strong?: boolean; children: ReactNode }) {
  return (
    <p style={{ ...TEXT_16, display: 'flex', justifyContent: 'space-between', fontWeight: strong ? 800 : 400 }}>
      <span>{label}</span>
      <span>{children}</span>
    </p>
  )
}

/* ── Styles — the fields', the order button's and the link's are in
   `checkoutV4.css`, where their states are ─────────────────────────────── */

const LINE = '1px solid var(--color-e2e-card-outline)'

const PAGE: CSSProperties = { minHeight: '100vh', background: 'var(--color-fixed-light)' }

const HEADER: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 16,
  padding: '8px 32px',
  background: 'var(--color-fixed-light)',
  boxShadow: 'inset 0 0 0 1px var(--color-e2e-partner-outline)',
}
/* The new logo at 48 tall, as `InviteXcelLogo` works it out. */
const HEADER_LOGO_WIDTH = 106
const HEADER_LOGO: CSSProperties = { display: 'block', width: 115, height: 48, flex: 'none', objectFit: 'contain' }
const SECURE_CHECKOUT: CSSProperties = {
  flex: '1 0 0',
  minWidth: 1,
  margin: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 10,
  fontFamily: 'var(--font-e2e-avenir)',
  fontSize: 14,
  color: 'var(--color-neutral-950)',
  whiteSpace: 'nowrap',
}

/* Three 384 columns, the live page's 24 apart. */
const MAIN: CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'safe center',
  gap: 24,
  padding: '55px 24px 80px',
}
const COLUMN: CSSProperties = { width: 384, flex: 'none', display: 'flex', flexDirection: 'column' }
/* The live page's own strength, measured. `inert` is what closes it. */
const LOCKED: CSSProperties = { opacity: 0.2, userSelect: 'none' }

const STEP_TITLE: CSSProperties = {
  margin: 0,
  height: 45,
  display: 'flex',
  alignItems: 'center',
  fontFamily: 'var(--font-e2e-serif)',
  fontWeight: 700,
  fontSize: 18,
  lineHeight: '25px',
  color: 'var(--color-neutral-950)',
}
const PAYMENT_HEAD: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingRight: 20 }
const SECURE_TAG: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 5,
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 800,
  fontSize: 11,
  textTransform: 'uppercase',
  color: 'var(--color-text-secondary)',
}
const PANEL: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  boxSizing: 'border-box',
  borderRadius: 5,
  border: LINE,
  background: 'var(--color-fixed-light)',
}
const FORM: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 22, padding: '24px 20px 34px' }
const TWO_UP: CSSProperties = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, alignItems: 'start' }
const FIELDSET: CSSProperties = { margin: 0, padding: 0, border: 0, minWidth: 0 }

const FIELD_GROUP: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }
const LABEL: CSSProperties = {
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 800,
  fontSize: 14,
  lineHeight: '19px',
  color: 'var(--color-text-primary)',
}
const NOTE: CSSProperties = {
  margin: '4px 0 0',
  fontFamily: 'var(--font-e2e-avenir)',
  fontSize: 13,
  lineHeight: '18px',
  color: 'var(--color-text-secondary)',
}
const ERROR: CSSProperties = { ...NOTE, margin: 0, color: 'var(--color-inv4-error)' }
const HIDDEN: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
}
const SELECT_CHEVRON: CSSProperties = { position: 'absolute', right: 13, top: 15, display: 'block', pointerEvents: 'none' }

const TEXT_16: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-e2e-avenir)',
  fontSize: 16,
  lineHeight: '24px',
  color: 'var(--color-text-primary)',
}
const CHECK: CSSProperties = { ...TEXT_16, display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }
const BOX: CSSProperties = { width: 18, height: 18, margin: 0, flex: 'none', accentColor: 'var(--color-text-primary)' }
const HELP: CSSProperties = { flex: 'none', color: 'var(--color-text-secondary)' }
/* A field name's font and weight at 16, so it reads as the address's title,
   and close to its fields: 10 under it, not the form's 22 (2026-12-23,
   Afsana). */
const HOME_ADDRESS_TITLE: CSSProperties = { ...LABEL, fontSize: 16, lineHeight: '22px', margin: '0 0 -12px' }
const SECTION_TITLE: CSSProperties = { ...TEXT_16, fontWeight: 400 }
const METHOD: CSSProperties = {
  ...LABEL,
  display: 'flex',
  alignItems: 'center',
  gap: 14,
  minHeight: 63,
  boxSizing: 'border-box',
  padding: '8px 18px',
  cursor: 'pointer',
}
const SAVE: CSSProperties = {
  width: '100%',
  height: 47,
  marginTop: 6,
  border: 'none',
  borderRadius: 4,
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 700,
  fontSize: 18,
  cursor: 'pointer',
}
const DEMO_FILL: CSSProperties = {
  position: 'absolute',
  right: 0,
  bottom: 0,
  width: 44,
  height: 30,
  padding: 0,
  border: 'none',
  background: 'transparent',
  cursor: 'default',
}

const SUMMARY_PRODUCT: CSSProperties = {
  ...TEXT_16,
  display: 'flex',
  justifyContent: 'space-between',
  gap: 16,
  padding: '18px 20px',
  borderBottom: LINE,
  background: 'var(--color-fixed-light)',
}
const PRICE_STRIKE: CSSProperties = {
  position: 'absolute',
  left: -2,
  top: '50%',
  width: 62,
  height: 1.5,
  transform: 'translateY(-50%) rotate(-6.71deg)',
}
const SUMMARY_REST: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 28, padding: '22px 20px 22px' }
const APPLY: CSSProperties = {
  width: 96,
  height: 38,
  flex: 'none',
  border: 'none',
  borderRadius: '0 5px 5px 0',
  fontFamily: 'var(--font-e2e-avenir)',
  fontWeight: 500,
  fontSize: 14,
  cursor: 'pointer',
}
const TERMS: CSSProperties = { ...TEXT_16, fontSize: 14, lineHeight: '20px' }
