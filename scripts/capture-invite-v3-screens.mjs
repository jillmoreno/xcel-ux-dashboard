#!/usr/bin/env node
/**
 * CAPTURE INVITE FLOW V3 SCREENS — 2026-11-18.
 *
 * Walks the four Invite Flow V3 flows (Direct Email, QR Code, Not signed into
 * XCEL, Signed into XCEL) in a headless Chromium and screenshots every
 * screen, modal and distinct state at 1440×900.
 *
 * ⚠ GROUPED BY COMPONENT, NOT BY WALK — 2026-11-19, Afsana: "an isolation of
 * each component and their different states would be better instead of
 * screenshots of the entire flow end to end". The walks still run end to end
 * (that is the only way to reach most states), but each shot is filed under
 * its component and state, once, with the flows that reach it:
 *
 *   - a modal is cropped to the modal (`[role=dialog]`);
 *   - a card drawn on a page — the state picker, Finish setting up your
 *     account — is cropped to its card (`CARD_TITLES`);
 *   - everything else is a page, and stays the whole viewport.
 *
 *   public/invite-v3-screens/<modals|cards|pages>/<component>/NN-<state>.png
 *   public/invite-v3-screens/manifest.json
 *
 * Usage:  node scripts/capture-invite-v3-screens.mjs [baseUrl]
 *         (baseUrl defaults to http://localhost:5210 — a production build
 *         served with SPA fallback, e.g. `npx vite preview`.)
 *
 * A full run by default: a component's states come from several flows, so a
 * flow is not re-captured on its own. ⚠ THE ONE EXCEPTION is a flow whose
 * components no other flow reaches — Log In's OCD log-in card (2026-11-23,
 * Afsana: "we would just need the OCD log in card and its varied states").
 * `--only=xcel-log-in` walks that flow alone and MERGES: it replaces only
 * the components it captured, stamps them with their own `capturedAt`, and
 * leaves every other picture and the run's date as they were.
 *
 *         node scripts/capture-invite-v3-screens.mjs --only=xcel-log-in [baseUrl]
 *
 * ⚠ AND ONE COMPONENT, WHEREVER IT IS — `--title=<component title>` (or
 * several, "|"-separated) keeps only those components' shots and merges them the same way (2026-11-23,
 * Afsana: the state and line of authority screens still had the old "i").
 * Pair it with `--only=<flow ids, comma-separated>` to walk just the flows
 * that reach it; the component's flows and seen-in lists come out the same,
 * since no other walk reaches it.
 *
 *         node scripts/capture-invite-v3-screens.mjs --only=direct-email,qr \
 *           --title="Select your state and line of authority" [baseUrl]
 *
 * ⚠ V4 SINCE 2026-12-28 (Afsana) — the four checkout flows are walked with
 * `invite-v4-modals` on. The Log In flow is walked with it off, since its
 * pictures are kept as they were. So the checkout set is re-taken with all
 * four flows named, which dates the run anew, drops its retired components
 * and leaves Log In's pictures and their date alone:
 *
 *         node scripts/capture-invite-v3-screens.mjs \
 *           --only=direct-email,qr,xcel-signed-out,xcel-signed-in [baseUrl]
 *
 * Playwright is not a repo dependency. This resolves `playwright-core` from
 * the npx cache (the same copy `npx playwright` installs), or from
 * PLAYWRIGHT_CORE if set to a module path.
 *
 * The flows run in REAL TIME — the holds (Email verified, Signing you in,
 * Placing your order, Signing you out, Setting up your account) are timers in
 * the app — so four walks run at a time, each in a browser context of its own.
 */
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)

function loadPlaywright() {
  const candidates = []
  if (process.env.PLAYWRIGHT_CORE) candidates.push(process.env.PLAYWRIGHT_CORE)
  candidates.push(path.join(process.env.HOME ?? '', '.npm/_npx/705bc6b22212b352/node_modules/playwright-core'))
  /* Any other npx cache entry that holds playwright-core. */
  const npx = path.join(process.env.HOME ?? '', '.npm/_npx')
  if (fs.existsSync(npx)) {
    for (const d of fs.readdirSync(npx)) candidates.push(path.join(npx, d, 'node_modules/playwright-core'))
  }
  candidates.push('playwright-core', 'playwright')
  for (const c of candidates) {
    try {
      return require(c)
    } catch {
      /* next */
    }
  }
  console.error(
    'capture-invite-v3-screens: could not find playwright-core.\n' +
      'Install it once with `npx playwright@1.62 install chromium` (which caches playwright-core under ~/.npm/_npx),\n' +
      'or set PLAYWRIGHT_CORE=/path/to/node_modules/playwright-core.',
  )
  process.exit(1)
}

const { chromium } = loadPlaywright()

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, 'public/invite-v3-screens')
const ARGS = process.argv.slice(2)
const ONLY = ARGS.find((a) => a.startsWith('--only='))?.slice('--only='.length).split(',') ?? null
/* One title, or several separated by "|". */
const TITLES = ARGS.find((a) => a.startsWith('--title='))?.slice('--title='.length).split('|') ?? null
/* Either one means a partial run, merged into the last full run's manifest. */
const PARTIAL = Boolean(ONLY || TITLES)
const BASE = (ARGS.find((a) => !a.startsWith('--')) ?? 'http://localhost:5210').replace(/\/$/, '')
/* 1440 wide, not 1280 (2026-11-18, Afsana: the product pages "appear to not
   capture the full original width"). Eric's product page footer runs to
   1417px, so at 1280 the full-page shots had a white strip down the right. */
const VIEWPORT = { width: 1440, height: 900 }

/* ---------- start URLs (mirrors InviteV3StartPage's startHref) ---------- */

const ENTRY = { 'direct-email': '/end-to-end-demo/email', qr: '/end-to-end-demo/qr', b2c: '/end-to-end-demo/cart' }

function startUrl(flowId, { account = null, cart = null, product = null, logIn = null } = {}) {
  const b2c = flowId.startsWith('xcel-')
  const model = b2c ? 'b2c' : 'b2b'
  const ff = [
    'invite-flow-version:v3',
    `invite-v4-modals:${logIn ? 'off' : 'on'}`,
    `invite-v3-model:${model}`,
    `invite-v3-flow-${model}:${flowId}`,
    ...(account ? [`invite-v3-email-account:${account}`] : []),
    ...(cart ? [`invite-v3-cart:${cart}`] : []),
    ...(product ? [`pdp-products:${product}`] : []),
    ...(logIn ? [`invite-v3-log-in-account:${logIn}`] : []),
  ]
  const params = new URLSearchParams({ demo: '1', chrome: 'off', standalone: '1', ff: ff.join(',') })
  if (b2c) {
    params.set('lstate', 'Arizona')
    params.set('loa', 'Health')
    params.set('pkg', 'premier')
  }
  return `${BASE}${b2c ? ENTRY.b2c : ENTRY[flowId]}?${params.toString()}`
}

/* ---------- a walk: one page, numbered shots, duplicate guard ---------- */

const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)

/* WHO A COMPONENT IS FOR, where it is not everyone — a tag on its card in the
   Screens tab (2026-11-23, Afsana: "tag the image appropriately so reviewers
   know that the reset your password modal applies when a user has keycloak
   account"). By title, so a merge tags the earlier run's components too. */
const KEYCLOAK_ONLY = 'Keycloak (Atlas) account only'
/* The Log In flow's Keycloak Log in — titled so it reads as the alternative
   to the checkout's Log in to continue (2026-11-23, Afsana). */
const KEYCLOAK_LOG_IN = 'Log in — alternative to Log in to continue'
const TAGS = {
  [KEYCLOAK_LOG_IN]: KEYCLOAK_ONLY,
  'Reset your password — enter email': KEYCLOAK_ONLY,
  'Reset your password — Log In': KEYCLOAK_ONLY,
  'Check your email': KEYCLOAK_ONLY,
  'Reset your password (page)': KEYCLOAK_ONLY,
}
const tagged = (c) => (TAGS[c.title] ? { ...c, tag: TAGS[c.title] } : c)

/* PAGES LEFT OFF THE SCREENS TAB (2026-11-23, Afsana) — the walks still
   pass through them, but their pictures are not kept, and a merge drops
   any an earlier run left behind. By title. */
const EXCLUDED = new Set([
  'You’re Invited to Get Licensed',
  'You’ve been invited',
  'Secure Checkout',
  'Your cart',
  'QR code',
])
const kept = (c) => !EXCLUDED.has(c.title)

/* FINISH SETTING UP, THE WHOLE SCREEN — 2026-12-01, Afsana: "add the finish
   setting up your account one, just like we have the start learning screen".
   The card stays cropped under Components; this is the same three states as
   a page, beside Start learning, so the two last steps read alike. */
const FINISH_PAGE = 'Finish setting up your account (page)'

/* PAGES THAT LOOK THE SAME FOR B2B2C AND B2C — kept once, not once per model
   (2026-11-23, Afsana: their two sets were the same pictures, and two
   identical sets labelled for two models would confuse the developers into
   looking for a difference). */
const SAME_FOR_BOTH_MODELS = new Set(['Reset your password (page)', 'Start learning', FINISH_PAGE])

/* Cards drawn on a page rather than in a dialog, cropped to the card. */
const CARD_TITLES = ['Select your state and line of authority', 'Finish setting up your account']

/* Which flow and variant a browser context is walking, and its shots in walk
   order — kept per context, since walks run side by side. */
const RECORDS = new WeakMap()

class Walk {
  constructor(page) {
    this.page = page
    this.record = RECORDS.get(page.context())
    this.hashes = new Set()
  }

  /** One state: cropped to its modal or card, or the page's viewport (or the
   *  full page). Skipped when identical to an earlier shot in this walk. */
  async shot(title, state, { fullPage = false, settle = 350, card = null } = {}) {
    await this.page.waitForTimeout(settle)
    /* Demo-only aids (Check your email's "open the reset link" line) are
       for walking the prototype, not part of the design developers read
       here (2026-11-19, Afsana). */
    await this.page.addStyleTag({ content: '[data-demo-only]{display:none !important}' })
    const shotOpts = { animations: 'disabled', caret: 'hide' }
    let kind = 'page'
    let buf = null
    const dialog = this.page.locator('[role=dialog]:visible').last()
    /* A card named by selector — OCD's log-in card has no shadow or rounded
       corners for the heading search below to find (2026-11-23). */
    const named = card ? this.page.locator(card).first() : null
    if (named && (await named.count())) {
      kind = 'card'
      /* An open list can hang below its card; take that in too. */
      const list = this.page.locator('[role=listbox]:visible').first()
      const [a, b] = [await named.boundingBox(), (await list.count()) ? await list.boundingBox() : null]
      const below = b ? b.y + b.height + 12 - (a.y + a.height) : 0
      buf =
        below > 0
          ? await this.page.screenshot({ ...shotOpts, clip: { ...a, height: a.height + below } })
          : await named.screenshot(shotOpts)
    } else if (!fullPage && (await dialog.count())) {
      kind = 'modal'
      buf = await dialog.screenshot(shotOpts)
    } else if (!fullPage && CARD_TITLES.includes(title)) {
      const card = await this.page.evaluateHandle((t) => {
        const h = [...document.querySelectorAll('h1,h2,h3')].find((e) => e.textContent.trim() === t)
        let el = h
        while (el && el !== document.body) {
          const cs = getComputedStyle(el)
          if (cs.boxShadow !== 'none' || parseFloat(cs.borderTopLeftRadius) >= 6) return el
          el = el.parentElement
        }
        return h
      }, title)
      const el = card.asElement()
      if (el) {
        kind = 'card'
        buf = await el.screenshot(shotOpts)
      }
    }
    if (!buf) buf = await this.page.screenshot({ ...shotOpts, fullPage })
    const hash = createHash('sha1').update(buf).digest('hex')
    if (this.hashes.has(hash)) {
      console.log(`   = skip duplicate: ${title} · ${state}`)
      return
    }
    this.hashes.add(hash)
    const { shots, flow, variant, model } = this.record
    shots.push({ buf, hash, title, state, kind, flow, variant, model })
    console.log(`   [${flow} · ${variant}] ${kind.padEnd(5)} ${title} · ${state}${fullPage ? ' (full page)' : ''}`)
  }

  btn(name, { exact = true, scope = null } = {}) {
    return (scope ?? this.page).getByRole('button', { name, exact }).first()
  }
  dialog(name) {
    return this.page.getByRole('dialog', { name })
  }
  /* `name` may be a RegExp — YES / NO are "Yes" / "No" drawn in capitals on
     the XCEL modal (2026-11-24), and "YES" / "NO" on the live-style pages. */
  async click(name, opts = {}) {
    const b = this.btn(name, opts)
    await b.scrollIntoViewIfNeeded()
    await b.click()
    await this.page.waitForTimeout(opts.wait ?? 500)
  }
  async waitDialog(name, timeout = 8000) {
    await this.dialog(name).waitFor({ state: 'visible', timeout })
  }
  async waitDialogGone(name, timeout = 10000) {
    await this.dialog(name).waitFor({ state: 'hidden', timeout })
  }
  async scrollTop() {
    await this.page.evaluate(() => window.scrollTo(0, 0))
    await this.page.waitForTimeout(200)
  }
  /** Scroll so `locator` is roughly in the middle of the viewport. */
  async center(locator) {
    await locator.first().evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await this.page.waitForTimeout(300)
  }
}

async function go(page, url) {
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.waitForTimeout(600)
}

/* ---------- shared stretches of the walks ---------- */

/** Caps Lock on while typing in a password field, and off again. */
const capsOn = (field) =>
  field.evaluate((e) => e.dispatchEvent(new KeyboardEvent('keydown', { key: 'O', bubbles: true, modifierCapsLock: true })))
const capsOff = (field) =>
  field.evaluate((e) => e.dispatchEvent(new KeyboardEvent('keyup', { key: 'CapsLock', bubbles: true })))

/** "Enter your email to continue" (already open): filled and locked for a
 *  Direct Email learner, typed by everyone else. `states`: the errors too. */
async function emailStep(w, { email, states = false, quiet = false } = {}) {
  const TITLE = 'Enter your email to continue'
  await w.waitDialog(TITLE)
  const ask = w.dialog(TITLE)
  const field = ask.getByLabel('Email', { exact: true })
  const shot = (state, opts) => (quiet ? null : w.shot(TITLE, state, opts))
  if ((await field.inputValue()) !== '') await shot('Filled in and locked — the invited address')
  else {
    if (states) {
      await shot('Empty')
      await w.click('Continue', { scope: ask })
      await shot('Nothing entered, Continue pressed')
      await field.fill('jordan@')
      await w.click('Continue', { scope: ask })
      await shot('Invalid email address')
    }
    await field.fill(email)
    await shot('Valid email address')
  }
  await w.click('Continue', { scope: ask, wait: 0 })
  await shot('Checking…', { settle: 100 })
}

/** The email, then the code. `wrongCode`: every state of the code step
 *  (2026-11-23, Afsana: "ensure the verify your email screenshots cover all
 *  the states"). */
async function codeCheck(w, { emailStates = false, wrongCode = true } = {}) {
  const p = w.page
  const TITLE = 'Verify your email'
  await emailStep(w, { email: 'sam@example.com', states: emailStates })
  await w.waitDialog(TITLE)
  const verify = w.dialog(TITLE)
  await w.shot(TITLE, 'Empty, countdown running')
  if (wrongCode) {
    await w.click('Confirm', { scope: verify })
    await w.shot(TITLE, 'Digits missing, Confirm pressed')
    const enter = async (code, state) => {
      /* Box by box: the last code is still in them. */
      for (let i = 0; i < 6; i++) await verify.getByLabel(`Digit ${i + 1} of 6`).fill(code[i])
      await w.click('Confirm', { scope: verify, wait: 1700 })
      if (state) await w.shot(TITLE, state)
    }
    /* An expired code is a used attempt too, so it sits second. Not a fifth:
       what follows it is not designed (2026-11-23, Afsana). */
    await enter('000000', 'Wrong code — 4 attempts left')
    await enter('999999', 'Expired code — 3 attempts left')
    await enter('000000', null)
    await enter('000000', 'Wrong code — 1 attempt left')
    /* A fresh start, then the ten minutes skipped: the countdown reads a
       deadline, so a clock moved on lands on Send new code. */
    await p.reload({ waitUntil: 'networkidle' })
    await emailStep(w, { email: 'sam@example.com', quiet: true })
    await w.waitDialog(TITLE)
    await p.clock.install()
    await p.clock.fastForward('10:01')
    await verify.getByRole('button', { name: 'Send new code' }).waitFor()
    await w.shot(TITLE, 'Ten minutes up — Send new code')
    await w.click('Send new code', { scope: verify })
    await w.shot(TITLE, 'New code sent — banner, countdown restarted')
  }
  await verify.getByLabel('Digit 1 of 6').click()
  await p.keyboard.type('111111')
  await w.shot(TITLE, 'Code entered')
  await w.click('Confirm', { scope: verify, wait: 0 })
  await w.shot(TITLE, 'Verifying…', { settle: 100 })
  await w.waitDialog('Email verified')
  await w.shot('Email verified', 'Hold — continuing', { settle: 100 })
}

/** The name step a new learner gets after the code — or, on Direct Email,
 *  straight after the email. */
async function nameStep(w) {
  const TITLE = 'Enter your name to continue'
  await w.waitDialog(TITLE)
  const d = w.dialog(TITLE)
  await w.shot(TITLE, 'Empty')
  await w.click('Continue', { scope: d })
  await w.shot(TITLE, 'Nothing entered, Continue pressed')
  await d.getByLabel('Legal first name').fill('Jordan')
  await d.getByLabel('Legal last name').fill('Navarro')
  await w.shot(TITLE, 'Filled')
  await w.click('Continue', { scope: d })
  await w.waitDialogGone(TITLE)
}

/** The email, then the log-in a learner with Atlas gets. `states`: the email
 *  step's errors and the log-in's, lockout included; `forgot`: the password
 *  reset; `waitResend`: its 30 seconds, in real time — once a run is enough. */
async function loginCheck(w, { states = true, forgot = true, waitResend = false } = {}) {
  const p = w.page
  const TITLE = 'Log in to continue'
  const email = 'jordan@example.com'
  const d = w.dialog(TITLE)
  const pw = d.getByLabel('Password', { exact: true })
  await emailStep(w, { email, states })
  await w.waitDialog(TITLE)
  await w.shot(TITLE, 'Empty')
  if (states) {
    await w.click('Log in', { scope: d })
    await w.shot(TITLE, 'No password, Log in pressed')
    await pw.fill('Navarro')
    await capsOn(pw)
    await w.shot(TITLE, 'Caps Lock is on')
    await capsOff(pw)
    await pw.fill('wrong')
    const names = { 1: 'Wrong password — 4 attempts left', 4: 'Wrong password — last attempt', 5: 'Account temporarily locked' }
    for (let i = 1; i <= 5; i++) {
      await w.click('Log in', { scope: d })
      if (names[i]) await w.shot(TITLE, names[i])
    }
    /* Locked for fifteen minutes, so start again. */
    await p.reload({ waitUntil: 'networkidle' })
    await emailStep(w, { email, quiet: true })
    await w.waitDialog(TITLE)
  }
  if (forgot) {
    /* Its heading is the reset page's too, so it is filed under its own name. */
    const ASK = 'Reset your password — enter email'
    await w.click('Forgot password?', { scope: d })
    await w.waitDialog('Reset your password')
    const ask = w.dialog('Reset your password')
    await w.shot(ASK, 'Email filled in and locked')
    await w.click('Send reset link', { scope: ask, wait: 0 })
    await w.shot(ASK, 'Sending…', { settle: 100 })
    await w.waitDialog('Check your email')
    const sent = w.dialog('Check your email')
    await w.shot('Check your email', 'Link sent, Resend link counting down')
    if (waitResend) {
      await p.waitForFunction(
        () => ![...document.querySelectorAll('[role=dialog] button')].find((b) => b.textContent.trim() === 'Resend link')?.disabled,
        null,
        { timeout: 40000 },
      )
      await w.shot('Check your email', 'Resend link available')
      await w.click('Resend link', { scope: sent })
      await sent.getByText('A new link has been sent.').first().waitFor()
      await w.shot('Check your email', 'New link sent')
    }
    /* The email's link opens Reset your password on a PAGE of its own, in a
       new tab (2026-11-19, Afsana) — this tab stays on Check your email. */
    const [tab] = await Promise.all([
      p.context().waitForEvent('page'),
      sent.getByText(/We sent a password reset link/).click(),
    ])
    await tab.waitForLoadState('networkidle')
    await resetPage(tab)
    await tab.close()
    await w.click('Back to log in', { scope: sent })
    await w.waitDialog(TITLE)
  }
  await pw.fill('Navarro#2027')
  await w.shot(TITLE, 'Password entered')
  await w.click('Log in', { scope: d, wait: 0 })
  await w.shot(TITLE, 'Logging in…', { settle: 100 })
  await w.waitDialogGone(TITLE)
}

/** Reset your password, on its own page — captured whole. */
async function resetPage(tab) {
  const w = new Walk(tab)
  const TITLE = 'Reset your password (page)'
  const pw = tab.locator('#reset-password')
  const confirm = tab.locator('#reset-confirm')
  const press = () => w.click('Reset password')
  await pw.waitFor()
  await w.shot(TITLE, 'Empty')
  await press()
  await w.shot(TITLE, 'Nothing entered, Reset password pressed')
  /* Again from the start, so its errors are not in the next one. */
  await tab.reload({ waitUntil: 'networkidle' })
  await pw.fill('Navarro')
  await capsOn(pw)
  await w.shot(TITLE, 'Caps Lock is on')
  await capsOff(pw)
  await confirm.fill('Navarro#20')
  await press()
  await w.shot(TITLE, 'Requirements not met')
  await pw.fill('Navarro#2027')
  await press()
  await w.shot(TITLE, 'Passwords do not match')
  await confirm.fill('Navarro#2027')
  await w.shot(TITLE, 'Filled')
  await w.click('Reset password', { wait: 0 })
  await w.shot(TITLE, 'Resetting…', { settle: 100 })
  await tab.getByText('Your password has been successfully reset!').waitFor()
  await w.shot(TITLE, 'Password reset')
}

/** The checkout, start to Place your order. Its own pictures are not kept
 *  (EXCLUDED), so it is only walked. */
async function checkout(w) {
  const p = w.page
  const details = p.getByRole('button', { name: 'Fill in the demo learner’s details' })
  await p.getByRole('heading', { name: 'Order summary' }).waitFor()
  await p.waitForTimeout(500)
  if (await details.count()) {
    await details.click()
    await w.click('Save & Continue')
  }
  await w.click('Fill in a test card')
  await p.getByRole('button', { name: 'Save & Continue' }).last().click()
  await w.click('Place your order', { wait: 0 })
  await w.waitDialog('Placing your order')
  await w.shot('Placing your order', 'Hold', { settle: 100 })
  await p.waitForURL(/\/confirmation/, { timeout: 15000 })
}

/** The ending: Create password (new learner) or Start learning (has Atlas). */
async function ending(w, { atlas }) {
  const p = w.page
  await p.locator('#sign-in').waitFor()
  await p.waitForTimeout(2500)
  await w.scrollTop()
  if (!atlas) {
    const TITLE = 'Finish setting up your account'
    const pw = p.locator('#last-step-password')
    const confirm = p.locator('#last-step-confirm')
    /* The card, cropped; `page` takes the whole screen too (FINISH_PAGE). */
    const shot = async (state, { page = false } = {}) => {
      await w.shot(TITLE, state, { card: 'section[aria-labelledby=sign-in] .cre-inv4' })
      if (page) await w.shot(FINISH_PAGE, state, { fullPage: true })
    }
    const press = () => w.click('Confirm')
    await shot('Empty', { page: true })
    await press()
    await shot('Nothing entered, Confirm pressed')
    await pw.fill('Navarro')
    await capsOn(pw)
    await shot('Caps Lock is on')
    await capsOff(pw)
    await press()
    await shot('Requirements not met')
    await pw.fill('Navarro#2026')
    await press()
    await shot('Password not re-entered')
    await confirm.fill('Navarro#20')
    await press()
    await shot('Passwords do not match', { page: true })
    await confirm.fill('Navarro#2026')
    await shot('Filled', { page: true })
    await w.click('Confirm', { wait: 300 })
  } else {
    await w.shot('Start learning', 'Ready to start the course', { fullPage: true })
    await w.click('Start Course', { wait: 300 })
  }
  await w.waitDialog('Setting up your account')
  await w.shot('Setting up your account', 'Hold', { settle: 100 })
}

/* ---------- the flows ---------- */

const PRODUCTS = [
  ['standard', 'Standard'],
  ['multi-2', 'Multi-product'],
  ['single', 'Premier'],
  ['california', 'California'],
  /* Multi-product (Old) is left out, as on /invite-v3's Products choice
     (2026-11-18, Afsana). */
]

/* The full page only in the Products variant — the walks show the fold. */
async function productPage(w, label, state, { full = false } = {}) {
  await w.scrollTop()
  await w.shot(label, state)
  if (full) await w.shot(label, `${state} — full page`, { fullPage: true })
}

/* Eric's product page's own heading, read off the page. */
async function pdpTitle(p) {
  return (await p.getByRole('heading', { level: 1 }).first().textContent().catch(() => null))?.trim() || 'Product page'
}

async function directEmail(page, account) {
  const atlas = account === 'atlas'
  const w = new Walk(page)
  await go(page, startUrl('direct-email', { account, product: 'standard' }))
  await w.shot('You’re Invited to Get Licensed', 'Invitation email open')
  await w.click('View invitation', { wait: 900 })
  await productPage(w, await pdpTitle(page), 'Products: Standard')
  await w.click(/^Purchase standard/i, { exact: false, wait: 900 })
  if (atlas) {
    await loginCheck(w, { waitResend: true })
  } else {
    /* No code: the invitation already went to that address (2026-12-23). */
    await emailStep(w)
    await nameStep(w)
  }
  await checkout(w)
  await ending(w, { atlas })
  return w
}

async function directEmailProducts(page) {
  const w = new Walk(page)
  for (const [value, label] of PRODUCTS) {
    await go(page, startUrl('direct-email', { account: 'no-atlas', product: value }))
    await w.click('View invitation', { wait: 900 })
    await productPage(w, `${await pdpTitle(page)}`, `Products: ${label}`, { full: true })
  }
  /* The state/line-of-authority change, from the default page. */
  const change = page.getByRole('button', { name: /Change state/i })
  if (await change.count()) {
    await change.first().click()
    await page.waitForTimeout(600)
    const d = page.getByRole('dialog').first()
    if (await d.count()) {
      const name = (await d.getAttribute('aria-label')) || (await d.locator('h1,h2,h3').first().textContent()) || 'Change state'
      /* Since 2026-11-18 it is the QR step's card, opened on the current
         course (`CourseChoiceDialog`). */
      await w.shot(name.trim(), 'Opened on the current course')
      await loaTooltip(w, name.trim(), d)
      const field = d.getByRole('combobox').first()
      if (await field.count()) {
        await field.fill('Tex')
        await page.waitForTimeout(300)
        await w.shot(name.trim(), 'State list filtered while typing')
        await d.getByRole('button', { name: 'Continue' }).click()
        await w.shot(name.trim(), 'No state chosen, Continue pressed')
        await field.fill('')
        await field.fill('Tex')
        await page.waitForTimeout(300)
        await d.getByRole('option', { name: 'Texas', exact: true }).first().click({ timeout: 5000 })
        await d.getByRole('radio', { name: 'Life', exact: true }).first().click({ timeout: 5000 })
        await page.waitForTimeout(300)
        await w.shot(name.trim(), 'Changed')
        await d.getByRole('button', { name: 'Continue' }).click()
        await page.waitForTimeout(600)
        await w.shot(`${await pdpTitle(page)}`, 'After Continue — Texas Life')
      }
    }
  }
  return w
}

/** The line of authority's tooltip, open — hovered, then let go (2026-11-23,
 *  Afsana: its hover state was not captured). */
async function loaTooltip(w, title, scope, card = null) {
  await scope.getByRole('button', { name: 'What is a line of authority?' }).first().hover()
  await w.shot(title, 'Line of authority tooltip on hover', { card })
  await w.page.mouse.move(0, 0)
  await w.page.waitForTimeout(200)
}

async function qr(page, account) {
  const atlas = account === 'atlas'
  const w = new Walk(page)
  const title = 'Select your state and line of authority'
  const card = 'form.cre-inv4'
  const scan = async () => {
    await go(page, startUrl('qr', { account, product: 'standard' }))
    await page.getByRole('button', { name: /Scan the code|QR code for/ }).first().click()
    await page.getByRole('heading', { name: title }).waitFor()
    await page.waitForTimeout(900)
  }
  await scan()
  await w.shot(title, 'Empty', { card })
  await w.click('Continue')
  await w.shot(title, 'Nothing chosen, Continue pressed', { card })
  /* Again from the start, so the errors are not in the rest. */
  await scan()
  await loaTooltip(w, title, page, card)
  const state = page.getByRole('combobox', { name: /State/ })
  await state.click()
  await page.waitForTimeout(300)
  await w.shot(title, 'State dropdown open', { card })
  await state.fill('Flor')
  await page.waitForTimeout(300)
  await w.shot(title, 'State filtered while typing', { card })
  await page.getByRole('listbox').getByRole('option', { name: 'Florida' }).click()
  await page.waitForTimeout(300)
  await w.shot(title, 'State chosen, line of authority not yet', { card })
  await page.getByRole('radio', { name: 'Life and Health' }).click()
  await w.shot(title, 'Filled', { card })
  await w.click('Continue', { wait: 1000 })
  await productPage(w, await pdpTitle(page), 'Products: Standard')
  await w.click(/^Purchase standard/i, { exact: false, wait: 900 })
  if (atlas) {
    await loginCheck(w)
  } else {
    await codeCheck(w, { emailStates: true })
    await nameStep(w)
  }
  await checkout(w)
  await ending(w, { atlas })
  return w
}

/** A B2C walk from the cart. */
async function b2c(page, flowId, cart, account, slug) {
  const atlas = account === 'atlas'
  const signedIn = flowId === 'xcel-signed-in'
  const w = new Walk(page)
  await go(page, startUrl(flowId, { account, cart }))
  await w.shot('Your cart', `${{ targeted: 'Targeted course', mixed: 'Targeted course and an unsupported item', none: 'Nothing targeted' }[cart]}${signedIn ? ', signed in' : ', signed out'}`)
  /* Nothing targeted: Checkout goes nowhere — today's OCD checkout, not
     mocked (2026-11-18). The cart is the whole walk. */
  if (cart === 'none') return w
  await w.click('Checkout', { wait: 600 })
  await w.shot('Do you have a Partner Code?', 'Question over the cart')
  if (cart === 'targeted' && !atlas) {
    /* YES does nothing on V3, so its picture is the question's — no shot
       (2026-11-24; it only ever survived as a byte-different duplicate). The
       click stays, as the walk's check that nothing moves. */
    await w.click(/^yes$/i, { wait: 500 })
  }
  await w.click(/^no$/i, { wait: 600 })
  if (cart === 'mixed') {
    const notice = page.getByRole('dialog', { name: /not supported/ })
    await notice.waitFor()
    const name = ((await notice.getAttribute('aria-label')) || (await notice.locator('h1,h2,h3').first().textContent()) || '1 item in your cart is not supported').trim()
    await w.shot(name, 'Notice over the cart')
    await w.click('Proceed to checkout', { wait: 400 })
  }
  if (signedIn) {
    await w.waitDialog('Signing you out')
    await w.shot('Signing you out', 'Hold', { settle: 100 })
    await w.waitDialogGone('Signing you out')
  }
  await page.waitForURL(/\/checkout/, { timeout: 10000 })
  await page.waitForTimeout(800)
  if (atlas) {
    await loginCheck(w, { forgot: cart === 'targeted', states: cart === 'targeted' })
  } else {
    await codeCheck(w, { emailStates: cart === 'targeted', wrongCode: cart === 'targeted' })
    await nameStep(w)
  }
  await checkout(w)
  await ending(w, { atlas })
  return w
}

/** Keycloak's Log in — the Log In flow's alternative to the checkout's Log in
 *  to continue: ← Back, the welcome line, the address locked (2026-11-23,
 *  Afsana: its password states were not captured) — then its Reset your
 *  password, then back to Log in and Signing you in. Filed apart from the
 *  checkout modal's, and tagged Keycloak only (`TAGS`). */
async function keycloakReset(w) {
  const page = w.page
  await page.waitForURL(/\/log-in\/keycloak/, { timeout: 10000 })
  const KC = 'section[aria-labelledby="verify-email-title"]'
  const LOGIN = KEYCLOAK_LOG_IN
  const pw = page.getByLabel(/^Password/)
  await w.shot(LOGIN, 'Empty password, Log in disabled', { card: KC })
  await pw.fill('wrong')
  await w.click('Log in', { wait: 400 })
  await w.shot(LOGIN, 'Wrong password', { card: KC })
  await pw.fill('Navarro#2027')
  await w.shot(LOGIN, 'Password entered, Log in enabled', { card: KC })
  await w.click('Forgot password?', { wait: 500 })
  const RESET = 'Reset your password — Log In'
  const field = page.getByLabel(/^Email/)
  await w.shot(RESET, 'Empty, Send reset link disabled, ← Back', { card: KC })
  await field.fill('jordan@example')
  await w.shot(RESET, 'Invalid email address', { card: KC })
  await field.fill('jordan@example.com')
  await w.shot(RESET, 'Filled, Send reset link enabled', { card: KC })
  /* Back to Log in, and in — stand-alone, it holds on Signing you in. */
  await w.click('Back', { wait: 400 })
  await page.getByLabel(/^Password/).fill('Navarro#2027')
  await w.click('Log in', { wait: 300 })
  await w.shot(LOGIN, 'Signing you in', { card: 'section[aria-label="Signing you in"]', settle: 150 })
  return w
}

/** Log In (2026-11-20): the header's Log In, No to the Partner Code, Yes to
 *  the XCEL account, then the email card. Atlas goes on to Keycloak's, where
 *  only its Reset your password is captured (`keycloakReset`); an OCD account
 *  or none to OCD's own log-in page, kept as it is (2026-11-23), captured
 *  whole — the page is the point. */
async function logIn(page, account) {
  const w = new Walk(page)
  await go(page, startUrl('xcel-log-in', { logIn: account }))
  await w.click('Log In', { wait: 600 })
  await w.click(/^no$/i, { wait: 600 })
  await w.click(/^yes$/i, { wait: 600 })
  await page.waitForURL(/\/log-in\/sign-in/, { timeout: 10000 })
  const CARD = 'section[aria-label="Log in"]'
  const TITLE = 'OCD log in'
  const email = page.getByLabel('Email', { exact: true })
  await w.shot(TITLE, 'Email, empty — Continue disabled', { card: CARD })
  await page.getByRole('button', { name: 'About this field' }).hover()
  await w.shot(TITLE, 'Email, info tooltip on hover', { card: CARD })
  await page.mouse.move(0, 0)
  await email.fill('jordan@example.com')
  await w.shot(TITLE, 'Email, filled — Continue enabled', { card: CARD })
  await w.click('Continue', { wait: 500 })
  /* Keycloak knows the address: its own page. */
  if (account === 'atlas') return keycloakReset(w)
  await page.waitForURL(/\/log-in\/ocd\b/, { timeout: 10000 })
  const OCD = 'OCD log-in page (existing design)'
  await w.shot(OCD, 'Username filled and locked')
  await w.click('Log In', { wait: 400 })
  await w.shot(OCD, 'LOG IN with no password — All fields are required')
  await page.getByLabel('Password:', { exact: true }).fill('Secret#2027')
  await w.shot(OCD, 'Password entered')
  /* An OCD account: LOG IN does nothing, so there is nothing to show. No
     account: the error over the Username. */
  if (account === 'none') {
    await w.click('Log In', { wait: 400 })
    await w.shot(OCD, 'No account — The Username or Password is incorrect')
  }
  return w
}

/* ---------- the plan ---------- */

const PLAN = [
  {
    id: 'direct-email',
    label: 'Direct Email',
    model: 'b2b',
    variants: [
      { label: 'No Atlas account', slug: 'no-atlas', run: (p) => directEmail(p, 'no-atlas') },
      { label: 'Has Atlas account', slug: 'atlas', run: (p) => directEmail(p, 'atlas') },
      { label: 'Products', slug: 'products', run: (p) => directEmailProducts(p) },
    ],
  },
  {
    id: 'qr',
    label: 'QR Code',
    model: 'b2b',
    variants: [
      { label: 'No Atlas account', slug: 'no-atlas', run: (p) => qr(p, 'no-atlas') },
      { label: 'Has Atlas account', slug: 'atlas', run: (p) => qr(p, 'atlas') },
    ],
  },
  ...['xcel-signed-out', 'xcel-signed-in'].map((id) => ({
    id,
    label: id === 'xcel-signed-out' ? 'Not signed into XCEL (OCD)' : 'Signed into XCEL (OCD)',
    model: 'b2c',
    variants: [
      ['targeted', 'no-atlas', 'Targeted only · No Atlas account', 'targeted-no-atlas'],
      ['targeted', 'atlas', 'Targeted only · Has Atlas account', 'targeted-atlas'],
      ['mixed', 'no-atlas', 'Mixed · No Atlas account', 'mixed-no-atlas'],
      ['mixed', 'atlas', 'Mixed · Has Atlas account', 'mixed-atlas'],
      ['none', 'no-atlas', 'None targeted', 'none'],
    ].map(([cart, account, label, slug]) => ({ label, slug, run: (p) => b2c(p, id, cart, account, slug) })),
  })),
  {
    id: 'xcel-log-in',
    label: 'Log In',
    model: 'b2c',
    variants: [
      { label: 'Atlas account', slug: 'atlas', run: (p) => logIn(p, 'atlas') },
      { label: 'OCD account', slug: 'ocd', run: (p) => logIn(p, 'ocd') },
      { label: 'No account', slug: 'none', run: (p) => logIn(p, 'none') },
    ],
  },
]

/* ---------- run ---------- */

/** File every shot under its component and state, once — the first walk
 *  that reaches a state gives its picture, and every walk that reaches it
 *  is listed.
 *
 *  ⚠ A PAGE IS KEPT ONCE PER MODEL, not once per flow: the checkout and the
 *  ending carry each flow's name and price, so no two flows' pictures are
 *  byte-identical, and keying on the picture filed the checkout 27 times.
 *  B2B2C and B2C genuinely differ (partner price, the cart), so where a page
 *  state appears in both, each is named for its model. */
function group(shots) {
  const components = new Map()
  for (const s of shots) {
    const key = `${s.kind}:${s.title}`
    if (!components.has(key)) components.set(key, { kind: s.kind, title: s.title, flows: [], states: [] })
    const c = components.get(key)
    if (!c.flows.includes(s.flow)) c.flows.push(s.flow)
    const where = `${s.flow} · ${s.variant}`
    const model = s.kind === 'page' && !SAME_FOR_BOTH_MODELS.has(s.title) ? s.model : ''
    const same = c.states.find((st) => st.state === s.state && st.model === model)
    if (same) {
      if (!same.seenIn.includes(where)) same.seenIn.push(where)
      continue
    }
    c.states.push({ state: s.state, model, buf: s.buf, seenIn: [where] })
  }
  for (const c of components.values()) {
    /* The first walk's email is already filled in, so it reaches Checking…
       before any walk has shown the empty field. It reads last. */
    const checking = c.states.findIndex((st) => st.state === 'Checking…')
    if (checking >= 0) c.states.push(...c.states.splice(checking, 1))
    /* Decide every name first, then rename — renaming as it goes left the
       second model's states unnamed. */
    const both = c.states.map((st) => Boolean(st.model) && c.states.some((o) => o !== st && o.state === st.state))
    c.states.forEach((st, n) => {
      if (both[n]) st.state = `${st.state} — ${st.model}`
    })
  }
  return [...components.values()]
}

async function main() {
  try {
    const r = await fetch(`${BASE}/invite-v3`)
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
  } catch (e) {
    console.error(`capture-invite-v3-screens: ${BASE} is not answering (${e.message}). Serve a build there first.`)
    process.exit(1)
  }
  const browser = await chromium.launch()
  const failures = []
  const plan = ONLY ? PLAN.filter((f) => ONLY.includes(f.id)) : PLAN
  if (!plan.length) {
    console.error(`capture-invite-v3-screens: no flow "${ONLY.join(',')}".`)
    process.exit(1)
  }
  const runs = plan.flatMap((flow) =>
    flow.variants.map((v) => ({
      id: `${flow.id}/${v.slug}`,
      run: v.run,
      record: { flow: flow.label, variant: v.label, model: flow.model === 'b2c' ? 'B2C' : 'B2B2C', shots: [] },
    })),
  )
  const queue = [...runs]
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const { id, run, record } = next
      const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1 })
      RECORDS.set(context, record)
      /* The pictures are of the flow, not of which flow it is — the stand-alone
         walk's light blue banner (`InviteFlowBanner`) is hidden on every page
         (2026-11-18, Afsana: "the pictures do not need to include the banner"). */
      await context.addInitScript(() => {
        const hide = () => {
          if (document.getElementById('capture-hide-banner')) return
          const style = document.createElement('style')
          style.id = 'capture-hide-banner'
          style.textContent = '[data-invite-flow-banner] { display: none !important; }'
          document.head.appendChild(style)
        }
        if (document.head) hide()
        else document.addEventListener('DOMContentLoaded', hide)
      })
      const page = await context.newPage()
      page.setDefaultTimeout(20000)
      try {
        await run(page)
      } catch (e) {
        const why = e.message.split('\n').slice(0, 3).join(' | ')
        console.error(`   ! ${id} stopped: ${why}`)
        failures.push(`${id}: ${why}`)
      }
      await context.close()
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()])
  await browser.close()
  /* A walk that stopped is missing states, and writing would drop their
     pictures — so nothing is written. */
  if (failures.length) {
    console.error(`\n${failures.length} walk(s) stopped early, nothing written:\n  ${failures.join('\n  ')}`)
    process.exit(1)
  }
  /* In plan order, whichever walk finished first. */
  const allShots = runs.flatMap((r) => r.record.shots)

  const folder = { modal: 'modals', card: 'cards', page: 'pages' }
  const manifestPath = path.join(OUT, 'manifest.json')
  /* Every checkout flow and nothing else: the whole Invite & Purchase set. */
  const checkoutSet = Boolean(ONLY) && !TITLES && PLAN.every((f) => (f.id === 'xcel-log-in') !== ONLY.includes(f.id))
  const today = new Date().toISOString().slice(0, 10)
  /* A fresh folder each full run: old files would otherwise linger. `--only`
     keeps the folder and clears just the components it re-captures. */
  const previous = PARTIAL && fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : null
  if (!PARTIAL && fs.existsSync(OUT)) fs.rmSync(OUT, { recursive: true })
  const shots = (TITLES ? allShots.filter((s) => TITLES.includes(s.title)) : allShots).filter(kept)
  if (TITLES && !shots.length) {
    console.error(`capture-invite-v3-screens: no shots of "${TITLES.join('", "')}" — nothing written.`)
    process.exit(1)
  }
  const captured = group(shots).map((c) => {
    const id = slugify(c.title)
    const dir = path.join(OUT, folder[c.kind], id)
    if (PARTIAL && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true })
    fs.mkdirSync(dir, { recursive: true })
    const states = c.states.map((st, n) => {
      const file = `${folder[c.kind]}/${id}/${String(n + 1).padStart(2, '0')}-${slugify(st.state)}.png`
      fs.writeFileSync(path.join(OUT, file), st.buf)
      return { file, state: st.state, seenIn: st.seenIn }
    })
    return tagged({ id: `${c.kind}-${id}`, title: c.title, kind: c.kind, flows: c.flows, states, ...(PARTIAL && !checkoutSet ? { capturedAt: today } : {}) })
  })
  /* Merged: the earlier run's components, with these replacing any of the
     same id IN ITS PLACE, so the Screens tab's order does not move, and new
     ones after — the run's own date unchanged, since the rest are its. */
  /* The checkout set taken whole also drops what no walk reaches any more. */
  const logInLabel = PLAN.find((f) => f.id === 'xcel-log-in').label
  const retired = (c) =>
    checkoutSet && !captured.some((n) => n.id === c.id) && !c.flows.every((f) => f === logInLabel)
  const gone = (c) => !kept(c) || retired(c)
  if (previous) {
    for (const c of previous.components.filter(gone)) {
      const dir = path.join(OUT, folder[c.kind], c.id.replace(/^(modal|card|page)-/, ''))
      if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true })
    }
  }
  const components = previous
    ? [
        ...previous.components
          .filter((c) => !gone(c))
          .map((c) => captured.find((n) => n.id === c.id) ?? tagged(checkoutSet ? { ...c, capturedAt: c.capturedAt ?? previous.capturedAt } : c)),
        ...captured.filter((n) => !previous.components.some((c) => c.id === n.id)),
      ]
    : captured
  const capturedAt = checkoutSet ? today : (previous?.capturedAt ?? today)
  fs.writeFileSync(manifestPath, JSON.stringify({ capturedAt, components }, null, 2) + '\n')
  const count = components.reduce((n, c) => n + c.states.length, 0)
  console.log(`\n${components.length} components, ${count} states → ${path.relative(ROOT, manifestPath)}`)
}

await main()
