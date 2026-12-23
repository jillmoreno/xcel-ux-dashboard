import { useSearchParams } from 'react-router-dom'
import { useFeatureFlag } from '@/context/FeatureFlagContext'
import type { InviteFlowId } from './inviteFlows'
import { INVITE_FLOW_VERSION_FLAG, resolveInviteFlowVersion } from './inviteFlowVersions'
import { ALL_US_STATES } from './licensedStatesFixtures'

/**
 * INVITE FLOW V3'S FLOWS, BY MODEL TYPE — 2026-10-30, Afsana: "each flow is
 * split by model type (e.g., b2b, b2c). once model type is selected, then flow
 * is available."
 *
 * Source: `xcel-b2b2c-email-flow.html` (Afsana's local prototype, the newer of
 * the two in her Checkout Flow folder). Its `FLOWS` list is the eight rows
 * below, with the same ids, labels, models and screen orders.
 *
 * ⚠ V3 ONLY. V1 and V2 keep `invite-flow-journey` and its six flows, untouched.
 * On V3 that control is not shown; these three are, instead:
 *
 *   invite-v3-model       B2B or B2C
 *   invite-v3-flow-b2b    the B2B flows — Direct Email, then QR Code (the file's
 *                         QR flows, one since 2026-11-17)
 *   invite-v3-flow-b2c    the four B2C flows
 *
 * ⚠ ONE FLOW CONTROL PER MODEL, AND THAT IS HOW THE PICKER FILTERS. The Design
 * bar is protected chrome and draws a flag's variants as given, so it cannot
 * narrow one list by another. What it CAN do is show only the controls that
 * name the surface on screen — so `InviteSurfaceSync` declares
 * `invite:v3-b2b` or `invite:v3-b2c` from the chosen model, and each flow flag
 * names one. Each model also remembers its own flow when you switch back.
 *
 * ⚠ `base` IS A STAND-IN UNTIL EACH FLOW'S SCREENS ARE BUILT. The V3 pages are
 * a fork of V2 and answer V2's predicates (`inviteFlows.ts`), so every V3 flow
 * borrows the nearest V2 flow for now: B2B's QR flows walk as `qr-social`,
 * B2C's as `b2c-guest`. `useInviteFlow` returns that base on V3, so the pages
 * need no change yet. `screens` is the file's order, kept as the build list.
 */

export type InviteModelId = 'b2b' | 'b2c'

export type InviteFlowV3Id =
  | 'direct-email'
  | 'qr'
  | 'xcel-signed-in'
  | 'xcel-signed-out'
  | 'xcel-log-in'

export type InviteFlowV3 = {
  id: InviteFlowV3Id
  model: InviteModelId
  label: string
  description: string
  base: InviteFlowId
  screens: string[]
}

export const INVITE_MODELS: { id: InviteModelId; label: string; description: string }[] = [
  { id: 'b2b', label: 'B2B2C', description: 'A partner’s QR code. Partner pricing; the learner proves their email by code.' },
  { id: 'b2c', label: 'B2C', description: 'Direct from the public site’s cart. No partner.' },
]

/* ⚠ THREE FLOWS AND A MODEL TYPE WERE TAKEN OUT ON 2026-11-05 — the two
   Automatic Sign-in Post OTP flows, the Go to Cart alternative and
   B2B → Invite → Checkout. `archivedInviteFlowsV3.ts` holds them verbatim
   and every re-wire step. The same day, three more B2C flows — Net New,
   OCD but no Atlas and Has Atlas: Open Log-In Widget — which the Not signed
   in to XCEL (OCD) flow walks exactly, through Email belongs to. */

const QR_START = ['qr', 'variation-4', 'variation-4-filled', 'pdp']
const CART_START = ['cart', 'pc-modal']
const VERIFY = ['verify-1', 'verify-2']
const CODE = ['code-1', 'code-2']
const CHECKOUT = ['checkout-1b', 'checkout-2', 'checkout-3']
const NEW_PASSWORD = ['create-password', 'create-password-filled']

export const INVITE_FLOWS_V3: InviteFlowV3[] = [
  {
    /* ⚠ NOT FROM THE FILE — 2026-11-03, Afsana: B2B's first flow and its
       default, pulled from V2's "B2B2C with email". The partner's invitation
       email names the learner and supplies the address, so there is no email
       check: invitation → product page → checkout with the address locked →
       create a password. It walks as V2's flow (`base`).
       ⚠ SINCE 2026-11-04 PURCHASE CHECKS THE ADDRESS: a code, or a log-in
       when it has Atlas — `directEmailFlowV3`. These are the code's screens,
       the default of Email belongs to. */
    id: 'direct-email',
    model: 'b2b',
    label: 'Direct Email',
    description: 'Partner invited them, address supplied. Locked at checkout.',
    base: 'b2b2c-email',
    screens: ['email', 'pdp', ...VERIFY, ...CODE, 'checkout-1', ...CHECKOUT, 'placing', ...NEW_PASSWORD],
  },
  {
    /* ⚠ ONE QR FLOW SINCE 2026-11-17 — Afsana: "could we not just have 2
       invite flows ultimately: Direct Email, QR Code, where QR code has the
       'email belongs to' design control added?" The file's three QR flows
       differed only by whose email it was — Net New and OCD-but-no-Atlas
       walked the same screens — so Email belongs to now picks the walk, as
       it does for Direct Email: `qrFlowV3`. These screens are the default,
       No Atlas account. `archivedInviteFlowsV3.ts` keeps the three rows. */
    id: 'qr',
    model: 'b2b',
    label: 'QR Code',
    description: 'Scanned a partner’s QR code. Email belongs to decides the rest: a code then Create password, or a log-in widget then ready to log in.',
    base: 'qr-social',
    screens: [...QR_START, ...VERIFY, ...CODE, 'checkout-1', ...CHECKOUT, 'placing', ...NEW_PASSWORD],
  },
  {
    /* SIGNED IN TO AN EXISTING XCEL (OCD) ACCOUNT — 2026-11-02, Afsana. Its
       screens depend on the cart and the email given, so this row is only the
       starting point: `signedInFlowV3` works out the walk. */
    id: 'xcel-signed-in',
    model: 'b2c',
    label: 'Signed into XCEL (OCD)',
    description: 'Signed in to an existing XCEL account. Presence of a partner code dictates next steps. If they have a partner code, cart items affect next steps. If no partner code and all items are part of the 526 SKU list, or if they agree to drop unsupported items, they are signed out. The subsequent flow is affected by whether they have an Atlas account or not.',
    base: 'xcel-signed-in',
    screens: ['cart', ...CHECKOUT, 'placing', 'ready'],
  },
  {
    /* NOT SIGNED IN TO AN XCEL (OCD) ACCOUNT — 2026-11-03, Afsana: the
       signed-in flow's twin, "main difference is that we would not be logging
       them out". The same carts, dialogs and controls; a guest throughout, so
       nothing is signed out and the checkout is never filled from an
       account. `ocdCartFlowV3` works out the walk. */
    id: 'xcel-signed-out',
    model: 'b2c',
    label: 'Not signed into XCEL (OCD)',
    description: 'Presence of a partner code dictates next steps. If they have a partner code, cart items affect next steps. The subsequent flow is affected by whether they have an Atlas account or not.',
    base: 'b2c-guest',
    screens: ['cart', ...CHECKOUT, 'placing', 'ready'],
  },
  {
    /* LOG IN — 2026-11-20, Afsana, from the eCommerce PRD's 5.7 and Swati's
       call of 2026-11-18. A learner who has bought comes back to the public
       site and presses Log In, and should not have to remember whether
       their account is in OCD or Atlas. Log In → Do you have a Partner
       Code? (Yes does nothing for now) → No → Do you have an XCEL account?
       (No is not mocked) → Yes → the OCD log-in page, repurposed: the email
       alone, looked up in Keycloak first. Found: Keycloak's log-in widget,
       then Atlas Home. Not found: assumed to be OCD's, so OCD's own log-in
       page, unchanged, the Username filled and locked (2026-11-23) — LOG IN
       does nothing for an OCD account and says "The Username or Password is
       incorrect" when OCD has none either. Which it is, the demo
       cannot look up: Account found in (`invite-v3-log-in-account`) says.
       It starts on the cart, as every B2C flow does — the live site's
       Partner Code page is opened from there too (`referer` is the cart). */
    id: 'xcel-log-in',
    model: 'b2c',
    label: 'Log In',
    description: 'A returning learner presses Log In on the public site. The OCD log-in page asks for the email alone, then sends them to Atlas’s log-in when Keycloak knows it and to OCD’s password when it does not.',
    base: 'b2c-guest',
    screens: ['cart', 'log-in-partner-code', 'log-in-account', 'log-in-email', 'log-in-keycloak', 'signing-in'],
  },
]

export const INVITE_V3_MODEL_FLAG = 'invite-v3-model'

/** One flow control per model — see the note at the top. */
export const INVITE_V3_FLOW_FLAGS: Record<InviteModelId, string> = {
  b2b: 'invite-v3-flow-b2b',
  b2c: 'invite-v3-flow-b2c',
}

/** V3 opens on B2B's first flow — Direct Email since 2026-11-03. B2C opens
 *  on Not signed into XCEL (OCD), a guest from the start, since 2026-11-05. */
export const DEFAULT_INVITE_MODEL: InviteModelId = 'b2b'

export const DEFAULT_INVITE_FLOW_V3: Record<InviteModelId, InviteFlowV3Id> = {
  b2b: 'direct-email',
  b2c: 'xcel-signed-out',
}

/** The Design bar surface V3 declares for a model — and, on B2C, a surface of
 *  its own for the signed-in flow, which carries the cart and email controls. */
export function inviteV3Surface(
  model: InviteModelId,
  flowId?: InviteFlowV3Id,
):
  | 'invite:v3-b2b'
  | 'invite:v3-b2b-direct-email'
  | 'invite:v3-b2c'
  | 'invite:v3-b2c-signed-in'
  | 'invite:v3-b2c-log-in' {
  /* Direct Email has a surface of its own (2026-11-04); Email belongs to
     names both since QR Code joined it (2026-11-17). */
  if (model === 'b2b') return flowId === 'direct-email' ? 'invite:v3-b2b-direct-email' : 'invite:v3-b2b'
  /* Both OCD flows carry Cart contents and Email belongs to; Log In carries
     Account found in. */
  if (flowId === 'xcel-log-in') return 'invite:v3-b2c-log-in'
  return isOcdCartFlow(flowId) ? 'invite:v3-b2c-signed-in' : 'invite:v3-b2c'
}

export function resolveInviteModel(value: string | null | undefined): InviteModelId {
  return INVITE_MODELS.some((m) => m.id === value) ? (value as InviteModelId) : DEFAULT_INVITE_MODEL
}

/** A flow of THIS model, or the model's default — a stored id from the other
 *  model's list never leaks across. */
export function resolveInviteFlowV3(model: InviteModelId, value: string | null | undefined): InviteFlowV3 {
  const id = model === 'b2b' && retiredQrEmail(value) ? 'qr' : value
  return (
    INVITE_FLOWS_V3.find((f) => f.model === model && f.id === id) ??
    INVITE_FLOWS_V3.find((f) => f.id === DEFAULT_INVITE_FLOW_V3[model])!
  )
}

export function useInviteModel(): InviteModelId {
  return resolveInviteModel(useFeatureFlag(INVITE_V3_MODEL_FLAG).variant)
}

/** Does this flow check the email over the checkout before it can be used?
 *  All the file's flows do, since the log-in flows were built (2026-10-30):
 *  their screens include `verify-1`, or `verify-login-1` for "QR: Has Atlas:
 *  Open Log-In Widget". Direct Email does not — the partner supplied the
 *  address. `VerifyEmailModalV3` is the check. */
export function verifiesEmailFirst(flow: InviteFlowV3): boolean {
  return (
    flow.screens.includes('verify-1') ||
    flow.screens.includes('verify-login-1') ||
    /* Direct Email checks the address it already has — a code or a log-in,
       no email step (2026-11-04). */
    flow.screens.includes('code-1') ||
    flow.screens.includes('login-1')
  )
}

/** Did the partner supply the address? Direct Email's invitation names it.
 *  With Atlas the check opens on Log in, the address locked in its field;
 *  without, on the email step filled with it, so no code is sent until the
 *  learner presses Continue (2026-11-13, Afsana — 2026-11-04 went straight
 *  to the code). */
export function suppliesEmailV3(flow: InviteFlowV3): boolean {
  return flow.screens.includes('email')
}

/** What the email check does after the address, read from the file's screens:
 *
 *    second      `code` — a 6-digit code sent to it (`code-1`); `login` —
 *                the learner already has Atlas and signs in with a password
 *                (`login-1`); or `none` — straight on, which the two automatic
 *                flows used until they were archived (2026-11-05).
 *    signsIn     a "Signing you in" hold before the checkout (`signing-in`).
 *    accountKnown  the learner is signed in to an account they already have,
 *                so the checkout arrives with their details filled in
 *                (`checkout-1b`).
 */
export function emailCheckV3(flow: InviteFlowV3): {
  second: 'code' | 'login' | 'none'
  signsIn: boolean
  accountKnown: boolean
} {
  const second = flow.screens.includes('login-1') ? 'login' : flow.screens.includes('code-1') ? 'code' : 'none'
  const signsIn = flow.screens.includes('signing-in')
  /* Filled when the walk skips the empty student form (`checkout-1`) — the
     Has Atlas flows, which sign in to an account that holds the details. The
     OCD learner whose email has Atlas too, since 2026-11-04 (Afsana: "after a
     user with an atlas account signs in by entering their password, their
     info. should be pre-populated"). */
  return { second, signsIn, accountKnown: !flow.screens.includes('checkout-1') }
}

/** Where a V3 flow starts: the partner's QR code for B2B, the public site's
 *  cart for B2C — the first screen of each in the file — and the invitation
 *  email for Direct Email. */
export function entryPathV3(flow: InviteFlowV3): string {
  if (flow.screens[0] === 'email') return '/end-to-end-demo/email'
  if (flow.screens[0] === 'cart') return '/end-to-end-demo/cart'
  return flow.model === 'b2b' ? '/end-to-end-demo/qr' : '/end-to-end-demo/cart'
}

/** The screens a V3 model's flows can be on. Anything else under
 *  `/end-to-end-demo` — the public site's homepage and packages, the
 *  invitation email, another model's first screen — is not part of any of
 *  its flows, and `InviteFlowEntrySync` sends the walk back to the model's
 *  first screen (2026-10-30, Afsana: "make sure that all the B2C flows start
 *  with this screen", the cart). */
export function v3ScreensFor(model: InviteModelId): readonly string[] {
  /* Reset your password, the page the reset email opens in a new tab, is
     reachable from every flow's Log in (2026-11-19, Afsana). */
  return model === 'b2b'
    ? [
        '/end-to-end-demo/email',
        '/end-to-end-demo/qr',
        '/end-to-end-demo',
        '/end-to-end-demo/checkout',
        '/end-to-end-demo/confirmation',
        '/end-to-end-demo/reset-password',
      ]
    : [
        '/end-to-end-demo/cart',
        '/end-to-end-demo/checkout',
        '/end-to-end-demo/confirmation',
        '/end-to-end-demo/reset-password',
        /* Log In's pages (2026-11-20). */
        ...Object.values(LOG_IN_PATHS),
      ]
}

/** The file's B2C cart holds Arizona Health Pre-licensing Premier. A V3 B2C
 *  walk that starts with nothing in the cart starts with that. */
export const V3_B2C_CART = { lstate: 'Arizona', loa: 'Health', pkg: 'premier' } as const


/** Which ending the flow reaches after the order (`InvitedConfirmationPageV3`):
 *  a password for the flows new to Atlas, "Start learning" for the ones that
 *  already have an account. Read from the file's screen order — its last
 *  screen is `create-password-filled`, `ready` or `ready-login`. */
export function inviteEndingV3(flow: InviteFlowV3): 'create-password' | 'ready' {
  return flow.screens.includes('create-password') ? 'create-password' : 'ready'
}

/** The V3 flow on screen: the chosen model, then that model's chosen flow.
 *  Both flow flags are read every render so the hook order never changes. */
export function useInviteFlowV3(): InviteFlowV3 {
  const model = useInviteModel()
  const b2b = useFeatureFlag(INVITE_V3_FLOW_FLAGS.b2b).variant
  const b2c = useFeatureFlag(INVITE_V3_FLOW_FLAGS.b2c).variant
  const cart = resolveV3Cart(useFeatureFlag(INVITE_V3_CART_FLAG).variant)
  const email = resolveV3EmailAccount(useFeatureFlag(INVITE_V3_EMAIL_ACCOUNT_FLAG).variant)
  const logIn = resolveV3LogInAccount(useFeatureFlag(INVITE_V3_LOG_IN_ACCOUNT_FLAG).variant)
  const [params] = useSearchParams()
  const flow = resolveInviteFlowV3(model, model === 'b2b' ? b2b : b2c)
  if (flow.id === 'direct-email') return directEmailFlowV3(flow, email)
  /* An old link naming one of the three QR flows says whose email it is. */
  if (flow.id === 'qr') return qrFlowV3(flow, retiredQrEmail(b2b) ?? email)
  if (flow.id === 'xcel-signed-out') return ocdCartFlowV3(flow, cart, email)
  if (flow.id === 'xcel-log-in') return logInFlowV3(flow, logIn)
  return flow.id === 'xcel-signed-in'
    ? signedInFlowV3(flow, cart, email, params.get(V3_SIGNED_OUT_PARAM) === '1')
    : flow
}

/** QR Code's walk, by whether the email given has Atlas
 *  (`invite-v3-email-account`) — 2026-11-17, the file's three QR flows as
 *  one: no Atlas account walks Net New's screens (a code, the full checkout,
 *  Create password), an Atlas account walks Has Atlas: Open Log-In Widget's
 *  (the log-in widget, Signing you in, ready to log in). */
export function qrFlowV3(flow: InviteFlowV3, email: V3EmailAccount): InviteFlowV3 {
  return {
    ...flow,
    screens:
      email === 'atlas'
        ? [...QR_START, 'verify-login-1', 'verify-login-2', 'login-1', 'login-2', 'signing-in', ...CHECKOUT, 'placing', 'ready-login']
        : [...QR_START, ...VERIFY, ...CODE, 'checkout-1', ...CHECKOUT, 'placing', ...NEW_PASSWORD],
  }
}

/** The three QR flow ids retired on 2026-11-17, and the Email belongs to
 *  each one meant — so a link or handoff preview still naming one opens QR
 *  Code walking the same screens. `?ff=` passes them through unchecked. */
const RETIRED_QR_FLOWS = new Map<string, V3EmailAccount>([
  ['qr-net-new', 'no-atlas'],
  ['qr-ocd', 'no-atlas'],
  ['qr-atlas-login', 'atlas'],
])

export function retiredQrEmail(value: string | null | undefined): V3EmailAccount | undefined {
  return value ? RETIRED_QR_FLOWS.get(value) : undefined
}

/** Where the Log In flow's account is, which the demo cannot look up
 *  (2026-11-20): Keycloak, so Atlas; OCD only; or neither — which looks
 *  exactly like OCD until the password is in. */
export type V3LogInAccount = 'atlas' | 'ocd' | 'none'

export const INVITE_V3_LOG_IN_ACCOUNT_FLAG = 'invite-v3-log-in-account'

export function resolveV3LogInAccount(value: string | null | undefined): V3LogInAccount {
  return value === 'ocd' || value === 'none' ? value : 'atlas'
}

/** The Log In flow's pages, in order. Keycloak's is its own page because it
 *  is its own system; OCD's password is a second step of OCD's page. */
export const LOG_IN_PATHS = {
  partnerCode: '/end-to-end-demo/log-in',
  account: '/end-to-end-demo/log-in/account',
  ocd: '/end-to-end-demo/log-in/sign-in',
  keycloak: '/end-to-end-demo/log-in/keycloak',
  /* OCD's own log-in page, as it is (2026-11-23). */
  ocdExisting: '/end-to-end-demo/log-in/ocd',
} as const

/** Log In's walk for where the account is. Every walk sees the email step;
 *  Atlas goes on to Keycloak's Log in, the others to OCD's own log-in page
 *  (2026-11-23), where LOG IN does nothing for OCD and fails for none. */
export function logInFlowV3(flow: InviteFlowV3, account: V3LogInAccount): InviteFlowV3 {
  const start = ['cart', 'log-in-partner-code', 'log-in-account', 'log-in-email']
  return {
    ...flow,
    screens:
      account === 'atlas'
        ? [...start, 'log-in-keycloak', 'signing-in']
        : account === 'ocd'
          ? [...start, 'log-in-ocd-existing']
          : [...start, 'log-in-ocd-existing', 'log-in-incorrect'],
  }
}

/** The two OCD flows — signed in or not — whose cart decides the checkout. */
export function isOcdCartFlow(id: InviteFlowV3Id | undefined): boolean {
  return id === 'xcel-signed-in' || id === 'xcel-signed-out'
}

/** Direct Email's walk after Purchase, by whether the supplied address has
 *  Atlas (`invite-v3-email-account`) — 2026-11-04, Afsana: "if the email is
 *  linked with an atlas account, they are prompted to sign in. if is not,
 *  they have to enter the one time code". The established modals: Log in to
 *  continue, then the checkout filled from the account and Start course; or
 *  Verify your email (the one-time code), the full checkout, then a password.
 *
 *  ⚠ V4 SKIPS THE CODE (2026-12-23, Afsana): the email, then Enter your name.
 *  `InvitedCheckoutPageV4` does that; these screens are V3's, which keeps it. */
export function directEmailFlowV3(flow: InviteFlowV3, email: V3EmailAccount): InviteFlowV3 {
  const start = ['email', 'pdp']
  return {
    ...flow,
    screens:
      email === 'atlas'
        ? /* Enter your email first, filled with the invitation's address,
             then Log in — as without Atlas (2026-11-18, Afsana). */
          [...start, 'verify-login-1', 'verify-login-2', 'login-1', 'login-2', ...CHECKOUT, 'placing', 'ready']
        : [...start, ...VERIFY, ...CODE, 'checkout-1', ...CHECKOUT, 'placing', ...NEW_PASSWORD],
  }
}

/* ── Signed into XCEL (OCD) — 2026-11-02 ─────────────────────────────────

   Afsana: a learner signed in to an existing XCEL account checks out from the
   cart, and what happens depends on what is in it —

     Checkout asks the Partner Code question first, whatever the cart holds
     (2026-11-02). Yes does nothing (2026-11-18 — it opened "Enter your
     Partner Code", which led to a partner site this prototype does not
     have). No:

     targeted   only the 526 targeted SKUs: they are signed out ("Signing
                you out", with a platform-update notice), then the new guest
                checkout — Verify your email, then a log-in if the email has
                Atlas or a code if it does not; checkout; Start course or
                Create password.
     mixed      some items are not targeted: a dialog says they will be
                dropped; proceeding drops them and goes on as `targeted`.
     none       nothing targeted: the existing checkout, signed in, student
                information filled from the account — and the walk ends
                there; Place your order goes nowhere.

   Two Design bar controls choose the case — `invite-v3-cart` and, for the
   targeted cases, `invite-v3-email-account` — shown only on this flow. */

export type V3CartContents = 'targeted' | 'mixed' | 'none'
export type V3EmailAccount = 'atlas' | 'no-atlas'

export const INVITE_V3_CART_FLAG = 'invite-v3-cart'
export const INVITE_V3_EMAIL_ACCOUNT_FLAG = 'invite-v3-email-account'

/** Set once Checkout has signed the learner out; Reset and a flow switch clear
 *  it with the rest of the walk (`INVITE_WALK_PARAMS`). */
export const V3_SIGNED_OUT_PARAM = 'signedout'

/** How long "Signing you out" holds before the checkout — 4 seconds
 *  (2026-11-03, Afsana), a second longer than the flow's other loading holds
 *  (`LOADING_HANDOFF_MS`), so the platform-update notice above it can be read. */
export const SIGNING_OUT_MS = 4000

export function resolveV3Cart(value: string | null | undefined): V3CartContents {
  return value === 'mixed' || value === 'none' ? value : 'targeted'
}

export function resolveV3EmailAccount(value: string | null | undefined): V3EmailAccount {
  return value === 'atlas' ? 'atlas' : 'no-atlas'
}

/** The signed-in flow's walk for this cart, email and sign-out state. Until
 *  the sign-out the learner is the V2 signed-in arm (`xcel-signed-in`: the
 *  site header knows them, checkout fills from the account); after it, a
 *  guest (`b2c-guest`). */
export function signedInFlowV3(
  flow: InviteFlowV3,
  cart: V3CartContents,
  email: V3EmailAccount,
  signedOut: boolean,
): InviteFlowV3 {
  if (cart === 'none') {
    /* The cart is the last screen — Checkout goes nowhere, to today's OCD
       checkout, not mocked here (2026-11-18, Afsana; until then the walk went
       on to the existing checkout). */
    return { ...flow, base: 'xcel-signed-in', screens: ['cart'] }
  }
  const check = email === 'atlas' ? ['verify-login-1', 'login-1', 'login-2'] : [...VERIFY, ...CODE]
  const ending = email === 'atlas' ? ['ready'] : NEW_PASSWORD
  /* Logged in to Atlas: the checkout arrives filled from the account (2026-11-04). */
  const student = email === 'atlas' ? [] : ['checkout-1']
  return {
    ...flow,
    base: signedOut ? 'b2c-guest' : 'xcel-signed-in',
    screens: [
      ...CART_START,
      ...(cart === 'mixed' ? ['drop-notice'] : []),
      'signing-out',
      ...check,
      ...student,
      ...CHECKOUT,
      'placing',
      ...ending,
    ],
  }
}

/** The NOT-signed-in OCD flow's walk (2026-11-03): the signed-in walk with
 *  no sign-out, a guest from start to finish (`b2c-guest`). With nothing
 *  targeted it ends on the existing checkout, as signed in — but blank, since
 *  no account is signed in to fill it. */
export function ocdCartFlowV3(flow: InviteFlowV3, cart: V3CartContents, email: V3EmailAccount): InviteFlowV3 {
  /* Nothing targeted: the cart is the last screen (2026-11-18), as signed in. */
  if (cart === 'none') return { ...flow, base: 'b2c-guest', screens: ['cart'] }
  const check = email === 'atlas' ? ['verify-login-1', 'login-1', 'login-2'] : [...VERIFY, ...CODE]
  const ending = email === 'atlas' ? ['ready'] : NEW_PASSWORD
  /* Logged in to Atlas: the checkout arrives filled from the account (2026-11-04). */
  const student = email === 'atlas' ? [] : ['checkout-1']
  return {
    ...flow,
    base: 'b2c-guest',
    screens: [
      ...CART_START,
      ...(cart === 'mixed' ? ['drop-notice'] : []),
      ...check,
      ...student,
      ...CHECKOUT,
      'placing',
      ...ending,
    ],
  }
}

/** Set once a NOT-signed-in mixed cart has dropped its non-targeted item —
 *  the signed-in flow's sign-out does that job there. Reset and a flow switch
 *  clear it with the rest of the walk (`INVITE_WALK_PARAMS`). */
export const V3_DROPPED_PARAM = 'dropped'

/** The one code V3's demo turns down — 2026-11-05, Afsana: a wrong code shows
 *  "Invalid code. Please try again." under the boxes. Every other six digits
 *  is accepted, as before, so the walk never needs a real inbox. */
export const V3_INVALID_DEMO_CODE = '000000'

/** The code V3's demo treats as expired — 2026-11-05, Afsana: "The code has
 *  expired. Request another code." A code confirmed after the 10-minute
 *  countdown has run out says the same; this is the shortcut for a review
 *  that will not wait ten minutes. */
export const V3_EXPIRED_DEMO_CODE = '999999'

/** The one password V3's demo turns down at Log in to continue — 2026-11-05,
 *  Afsana: "We couldn't log you in. Please try again." under the field. */
export const V3_WRONG_DEMO_PASSWORD = 'wrong'

/** The line a cart, checkout and receipt list — a course package's fields. */
export type V3CartLine = { name: string; price: string; listPrice: string; includes: string[] }

/** The demo's one product outside the 526 targeted SKUs.
 *  ⚠ ITS PRICES ARE INVENTED — not on the live site. */
export const V3_NON_TARGETED_ITEM: V3CartLine = {
  name: 'New York Life and Health Flashcards',
  price: '$49.00',
  listPrice: '$69.00',
  includes: ['New York Life and Health Flashcards'],
}

/** What an OCD flow's cart holds, beyond the address's package — signed in
 *  or not (`signedIn`). `line` replaces the package (the `none` cart holds
 *  only the non-targeted item); `extra` sits beside it (the mixed cart, until
 *  Checkout drops it — `dropped` names what goes). Null off those flows. */
export function useV3SignedInCart(): {
  cart: V3CartContents
  signedIn: boolean
  line: V3CartLine | null
  extra: V3CartLine | null
  dropped: string[]
} | null {
  const flow = useInviteFlowV3()
  const [params] = useSearchParams()
  const version = resolveInviteFlowVersion(useFeatureFlag(INVITE_FLOW_VERSION_FLAG).variant)
  const cart = resolveV3Cart(useFeatureFlag(INVITE_V3_CART_FLAG).variant)
  if (version !== 'v3') return null
  if (!isOcdCartFlow(flow.id)) return null
  const holdsExtra =
    cart === 'mixed' && params.get(V3_SIGNED_OUT_PARAM) !== '1' && params.get(V3_DROPPED_PARAM) !== '1'
  return {
    cart,
    signedIn: flow.id === 'xcel-signed-in',
    line: cart === 'none' ? V3_NON_TARGETED_ITEM : null,
    extra: holdsExtra ? V3_NON_TARGETED_ITEM : null,
    dropped: cart === 'mixed' ? [V3_NON_TARGETED_ITEM.name] : [],
  }
}

/** A typed state, matched to the list's own spelling — or null while it names
 *  no state. Case-insensitive, so "florida" counts. Step 2 and the Change
 *  dialog gate on it (`CourseChoiceFields`). */
export function matchState(typed: string): string | null {
  const t = typed.trim().toLowerCase()
  /* `ALL_US_STATES` is `INVITE_STATES`' own source — imported directly so
     this file never imports `inviteMissingDetails`, which imports
     `inviteFlows`, which imports this. */
  return ALL_US_STATES.find((s) => s.toLowerCase() === t) ?? null
}
