import type { PrototypeFeature } from '../prototypeFeatures'

/**
 * INVITE FLOW V3 — THE CHECKOUT MODALS, 2026-11-05. Written with Afsana through
 * `/dev-handoff-notes`, on `feat/invite-flow-v3`.
 *
 * Eight dialogs that sit over the V3 checkout (and, for the OCD flows, over the
 * cart): the email check and its second steps, the two loading holds, and the
 * two questions the OCD cart asks. The page they lead to is its own row,
 * `xcel-invite-v3-last-step`.
 *
 * ⚠ REWRITTEN FOR V4 ON 2026-12-23 (Afsana): what `invite-v4-modals` draws —
 * Open Sans, buttons that stay on, and no code on Direct Email. Every route
 * below pins that flag. Signing you in… left the flow with V4 ("Logging in…"
 * on the button replaced it), so its component went too. The Reset your
 * password PAGE is the one piece V4 has not reached.
 *
 * ⚠ SCOPE IS NINE FLOWS. The two Automatic Sign-in Post OTP flows, the Go to
 * Cart alternative and the B2B → Invite → Checkout model were archived the
 * same day (`archivedInviteFlowsV3.ts`), and the OCD cart's "None targeted"
 * case and partner code entry (Yes) are out of scope by the designer's call.
 * If any comes back, this file does not describe it.
 */
const feature: PrototypeFeature = {
  id: 'xcel-invite-v3-checkout-modals',
  title: 'Invite — Checkout modals',
  kind: 'guided',
  status: 'ready',
  category: 'dev-handoff',
  devStatus: 'not-ready',
  surface: 'invite',
  owner: 'Afsana',
  lastUpdated: '2026-12-29T20:39:12Z',
  accent: 'gold',
  icon: 'flag',
  brands: ['xcel'],
  thumbnail: '/prototype-thumbs/xcel-invite-v3-checkout-modals.png',
  blurb:
    'The eight modals between a learner’s cart and their placed order — the email check, the one-time code, the name, the log-in, the partner code question, the unsupported-item notice, and the two loading holds.',
  tileBlurb:
    'The invite flow’s eight checkout modals: email, one-time code, name, log-in, partner code, not supported, signing out and placing order.',
  pages: [
    {
      label: 'Enter your email, then the one-time code — B2B, QR Code, no Atlas account',
      note: 'Type any email and Continue. On the code step, 000000 shows the wrong-code error and 999999 the expired-code error; any other six digits verifies, then asks for the name.',
      to: '/end-to-end-demo/checkout?demo=1&ff=invite-flow-version:v3,invite-v4-modals:on,invite-v3-model:b2b,invite-v3-flow-b2b:qr,invite-v3-email-account:no-atlas',
    },
    {
      label: 'Log in to continue — B2B, QR Code, Atlas account',
      note: 'Type any email and Continue. The password "wrong" shows the log-in alert, and five of them lock the account; any other password signs in. Forgot password? opens Reset your password; Send reset link opens Check your email.',
      to: '/end-to-end-demo/checkout?demo=1&ff=invite-flow-version:v3,invite-v4-modals:on,invite-v3-model:b2b,invite-v3-flow-b2b:qr,invite-v3-email-account:atlas',
    },
    {
      label: 'Reset your password — the page the reset email opens',
      note: 'Opened in a new tab from Check your email in the product. The hidden bottom-right corner of the card fills a valid new password; Reset password shows Password reset.',
      to: '/end-to-end-demo/reset-password?demo=1&ff=invite-flow-version:v3,invite-v4-modals:on,invite-v3-model:b2b,invite-v3-flow-b2b:qr,invite-v3-email-account:atlas&email=jordan.navarro@gmail.com',
    },
    {
      label: 'Direct Email, no Atlas — the email step, pre-filled, then the name',
      note: 'The partner’s invitation supplied the address: Enter your email to continue opens filled with it, read-only, and Continue goes straight to Enter your name to continue. No code.',
      to: '/end-to-end-demo/checkout?demo=1&ff=invite-flow-version:v3,invite-v4-modals:on,invite-v3-model:b2b,invite-v3-flow-b2b:direct-email,invite-v3-email-account:no-atlas',
    },
    {
      label: 'Signed into XCEL (OCD), mixed cart — partner code, not supported, signing you out',
      note: 'Click Checkout on the cart: Partner code? → No → 1 item in your cart is not supported → Proceed → Signing you out… → the new Atlas checkout.',
      to: '/end-to-end-demo/cart?demo=1&ff=invite-flow-version:v3,invite-v4-modals:on,invite-v3-model:b2c,invite-v3-flow-b2c:xcel-signed-in,invite-v3-cart:mixed&lstate=Arizona&loa=Health&pkg=premier',
    },
    {
      label: 'Not signed into XCEL (OCD), all supported — partner code, then the new checkout',
      note: 'Click Checkout on the cart: Partner code? → No → Enter your email to continue. Nobody is signed out on this flow.',
      to: '/end-to-end-demo/cart?demo=1&ff=invite-flow-version:v3,invite-v4-modals:on,invite-v3-model:b2c,invite-v3-flow-b2c:xcel-signed-out,invite-v3-cart:targeted&lstate=Arizona&loa=Health&pkg=premier',
    },
  ],
  featureFlags: [
    { id: 'invite-v4-modals', label: 'Invite modals, checkout and email V4', note: 'On for everything described here, and pinned on in every Live Preview route. With it off, the prototype does not match this handoff.' },
    { id: 'invite-v3-model', label: 'Model type', note: 'B2B2C or B2C.' },
    { id: 'invite-v3-flow-b2b', label: 'Invite flow', note: 'The two B2B flows — Direct Email and QR Code.' },
    { id: 'invite-v3-flow-b2c', label: 'Guest checkout', note: 'The five B2C flows, the two OCD flows among them.' },
    { id: 'invite-v3-cart', label: 'Cart contents', note: 'OCD flows only. Targeted only or Mixed is in scope; None targeted is not.' },
    { id: 'invite-v3-email-account', label: 'Email belongs to', note: 'Direct Email and the OCD flows: whether the email has an Atlas account — Log in to continue. Without one: the name on Direct Email, the one-time code on the OCD flows.' },
  ],
  devHandoff: {
    flagsNote:
      'These are Design bar controls for reaching each modal in the prototype, not product settings. Each Live Preview route already pins the flow it opens.',
    intro:
      'Every invite flow checks who the learner is before the checkout can be used, and the OCD flows first settle what is in the cart. Which modal appears is decided by three things: whether the email came from the partner (Direct Email) or from the learner, whether that email has an Atlas account (a log-in) or not (a one-time code and then their name; on Direct Email, their name only), and — for a learner coming from an existing XCEL (OCD) cart — whether they have a partner code, whether every item is a supported SKU, and whether they were signed in. After No to the partner code: an all-supported cart goes straight on (signed out first, if they were signed in); a mixed cart is told what will be removed and goes on only if they proceed. The checkout’s modals are 460px wide and the cart’s three are 560px; all are centred, with the page behind held still.',
    components: [],
    uiComponents: [
      {
        id: 'v3-enter-email',
        thumbnail: '/prototype-thumbs/components/xcel-invite-v3-checkout-modals-v3-enter-email.png',
        order: 1,
        name: 'Enter your email to continue',
        tabLabel: 'Enter your email',
        badge: 'UPDATED',
        badgeDate: '2026-12-23',
        location: 'Over the checkout, on every flow. src/components/e2e/VerifyEmailModalV4.tsx — the email step.',
        summary:
          'The XCEL logo, "Enter your email to continue", "Provide your email address. We will use it to find your existing account or create one.", one Email field, Continue, and a ✕ in the top right. The email decides what comes next. With an Atlas account: Log in to continue, on every flow. Without one: the one-time code on QR Code and B2C, or straight to Enter your name to continue on Direct Email.',
        variants: [
          { name: 'Empty', when: 'On open, when the learner has to type the address. Continue is on.' },
          { name: 'Valid email', when: 'The field holds something shaped like an email address. A green check badge shows at the right of the field.', detail: 'The badge means the format is valid and nothing more — not that the address exists or has an account. It does not show on an address the partner supplied.' },
          { name: 'Pre-filled (Direct Email)', when: 'Direct Email, with an Atlas account or without. The field opens holding the address the partner supplied, read-only.', why: 'The learner sees which address the invitation is tied to before anything happens.' },
          { name: 'Nothing entered', when: 'Continue is pressed with the field empty. Red edge on the field, "Enter your email address." under it, and focus returns to the field.', why: 'Continue says what is missing, rather than sitting grey without a reason.' },
          { name: 'Not a valid email', when: 'Continue is pressed with something that is not an email address. Red edge on the field, "Please enter a valid email address." under it, and focus returns to the field. It clears once the address is valid.' },
          { name: 'Checking', when: 'Continue is pressed with a valid address. The button reads "Checking…" with a spinner and the field is read-only until the answer comes back.', why: 'The account lookup takes a moment, and a second press should not start another.' },
        ],
        ctas: [
          { name: 'Continue', does: 'Always on. With nothing typed or a malformed address it shows the error. Otherwise it looks up the address: an Atlas account → Log in to continue; none → Verify your email on QR Code and B2C, or Enter your name to continue on Direct Email.' },
          { name: '✕', does: 'Drawn, not wired — it does nothing today, and neither does Escape. Where it should go is in Questions.' },
        ],
        statesMatrix: [
          { question: 'When does an error show?', answer: 'Only when Continue is pressed, never while the learner is typing.' },
          { question: 'Can a Direct Email learner change the address?', answer: 'No. The field is read-only. It can still be reached with Tab and read by a screen reader.' },
          { question: 'Does a screen reader hear the green check?', answer: 'Yes, as "Valid email format".' },
          { question: 'What if the account lookup fails?', answer: 'Not decided — see Questions.' },
        ],
        edgeCases: [
          'A signed-in XCEL (OCD) learner who has just been signed out also lands here with an empty field. Whether that should change is an open question in Questions.',
          'Demo only: Checking… holds for 1.2 seconds. In the product it lasts as long as the lookup does.',
          'Demo only: an invisible corner bottom right fills the demo learner’s email.',
        ],
        designSpec: {
          tokens: [
            { role: 'Card', token: '--color-fixed-light' },
            { role: 'Backdrop', token: '--color-xcel-overlay' },
            { role: 'Shadow', token: '--color-xcel-modal-shadow' },
            { role: 'Heading and body text', token: '--color-inv4-body' },
            { role: 'Field name and field text', token: '--color-inv4-text' },
            { role: 'Field border — rest, hover', token: '--color-inv4-edge, --color-inv4-edge-hover' },
            { role: 'Placeholder', token: '--color-inv4-placeholder' },
            { role: 'Focus edge and ring', token: '--color-inv4-focus' },
            { role: 'Error edge and text', token: '--color-inv4-error' },
            { role: 'Valid-email badge', token: '--color-inv4-valid' },
            { role: 'Read-only field — fill, border, text', token: '--color-inv4-readonly-fill, --color-inv4-readonly-edge, --color-inv4-muted' },
            { role: 'Primary button — fill, hover', token: '--color-inv4-red, --color-inv4-red-hover' },
            { role: '✕ — rest, hover', token: '--color-inv4-close, --color-inv4-text' },
            { role: 'Font', token: '--font-body' },
          ],
          states: [
            'Field focus: a 2px blue edge, then a 2px white gap and a 3px blue ring outside it. Buttons take the same gap and ring on keyboard focus.',
            'Field error: a 2px red edge; the blue ring still shows while it has focus.',
            'Continue: XCEL red, darker red on hover. It keeps the red while it reads "Checking…".',
            'Focus stays inside the modal while it is open.',
          ],
          responsive: [
            'Modal 460px wide, never wider than the viewport less 48px; padding 32px; 20px between blocks; 5px corners. Logo 56px tall, centred. No rule under the heading.',
            'Type is Open Sans: heading 24px / 28px bold; body 14px / 21px; field name 14px semibold; field text 15px; error 13px / 18px.',
            'Field 48px tall, 8px corners. Button full width, 52px tall, 8px corners, 16px / 24px semibold. Valid-email badge 18px, 14px from the field’s right edge. ✕ a 24px icon with a 2px line in a 40px target, 8px corners, 8px from the top and right.',
          ],
          sources: [
            'The final prototype is the source of truth — the QR Code, no Atlas account Live Preview route.',
            'Implemented in src/components/e2e/VerifyEmailModalV4.tsx and src/pages/inviteFlowV4.css.',
          ],
        },
      },
      {
        id: 'v3-one-time-code',
        thumbnail: '/prototype-thumbs/components/xcel-invite-v3-checkout-modals-v3-one-time-code.png',
        order: 2,
        name: 'Verify your email (one-time code)',
        tabLabel: 'One-time code',
        badge: 'UPDATED',
        badgeDate: '2026-12-23',
        location: 'Over the checkout, after Enter your email when the email has no Atlas account — QR Code and B2C only. Direct Email never shows it. src/components/e2e/VerifyEmailModalV4.tsx — CodeStep.',
        summary:
          'The XCEL logo, "Verify your email", and "To verify your email address, enter the 6-digit code we sent to [email, bold]. Be sure to check your spam or junk folders. This code will expire in 10 minutes." Six digit boxes, Confirm, the "Send new code" countdown, and Use a different email. A correct code turns the modal into Email verified for two seconds, then Enter your name to continue.',
        variants: [
          { name: 'Empty', when: 'On open. The first box has focus; Confirm is on.' },
          { name: 'Complete', when: 'All six digits are in.' },
          { name: 'New code counting down', when: 'For 10 minutes after a code is sent: "Didn’t receive the code? Send new code in 10:00", counting down.', why: 'The code is valid for those 10 minutes, so a second code before then would only race the first.' },
          { name: 'New code available', when: 'The countdown has reached 0:00. "Send new code" becomes a blue underlined link.' },
          { name: 'New code sent', when: 'Send new code was clicked. A light green banner above the lead says "A new code has been sent."; the boxes and any error clear, the attempts go back to five and the countdown restarts.', why: 'The modal otherwise looks the same as before the click; the banner confirms the request went through.' },
          { name: 'Not all 6 digits', when: 'Confirm is pressed with a box empty. "Enter all 6 digits." in red under the boxes, a red line along the bottom of each box, and focus on the first empty one.', why: 'Confirm says what is missing, rather than sitting grey without a reason.' },
          { name: 'Incorrect code', when: 'Confirm with a wrong code. "Incorrect code. 4 attempts left." under the boxes, counting down on each try, with the same red line. Changing any digit clears it.', why: 'The learner needs to know the code was read and refused, and how many tries remain.' },
          { name: 'Expired code', when: 'Confirm after the 10 minutes have run out. "The code has expired. Request another code. 4 attempts left." under the boxes, and the line below Confirm becomes "Code expired? Send new code", the link on at once.', why: 'Retyping will not fix an expired code, so the way to get a new one is offered straight away.' },
          { name: 'Verifying', when: 'Confirm with all six digits, while the code is checked. The button reads "Verifying…" with a spinner and the boxes are read-only.' },
          { name: 'Email verified', when: 'The code was right. The modal becomes a confirmation — the XCEL logo, a green check in a pale green ring, "Email verified", "Thanks! Continuing…" — with no buttons and no ✕, and after two seconds moves on to Enter your name to continue by itself.', why: 'The learner sees the code worked before the modal asks for something new.' },
        ],
        ctas: [
          { name: 'Digit boxes', does: 'One digit each. Typing moves to the next box, Backspace on an empty box goes back, the arrow keys move between boxes, and a pasted code fills all six. Anything that is not a digit is dropped.' },
          { name: 'Confirm', does: 'Always on. With a box empty it says "Enter all 6 digits."; otherwise it checks the code: right → Email verified, then Enter your name to continue; wrong → Incorrect code; after 10 minutes → Expired code.' },
          { name: 'Send new code', does: 'A link once the countdown ends, or as soon as a code is refused as expired. Sends a new code, shows the green banner, clears the boxes and any error, and restarts the attempts and the 10 minutes.' },
          { name: 'Use a different email', does: 'Back to Enter your email to continue, with the address still in the field.' },
          { name: '✕', does: 'Drawn, not wired — it does nothing today. See Questions.' },
        ],
        statesMatrix: [
          { question: 'How many tries does a learner get?', answer: 'Five for each code. A wrong code and an expired code each use one; pressing Confirm with a box empty does not. A new code starts the count again.' },
          { question: 'What happens after the fifth wrong code?', answer: 'Not decided — see Questions. The prototype stops counting at "1 attempt left".' },
          { question: 'What if a pasted code has spaces or letters?', answer: 'Only the digits are kept, spread across the boxes from the one pasted into.' },
          { question: 'What if the email is very long?', answer: 'It wraps inside the sentence; the modal stays 460px wide.' },
          { question: 'What if the code email fails to send?', answer: 'Not decided — see Questions.' },
        ],
        edgeCases: [
          'Demo only: 000000 is the wrong code and 999999 an expired one, so both errors can be shown without a real inbox. Every other six digits is accepted.',
          'Demo only: Verifying… holds for 1.2 seconds. In the product it lasts as long as the check does.',
        ],
        designSpec: {
          tokens: [
            { role: 'Digit box border', token: '--color-inv4-edge' },
            { role: 'Digit', token: '--color-inv4-text' },
            { role: 'Focus edge and ring', token: '--color-inv4-focus' },
            { role: 'Error text and line', token: '--color-inv4-error' },
            { role: 'New code sent banner — fill, border, text and icon', token: '--color-inv4-sent-fill, --color-inv4-sent-edge, --color-inv4-sent-text' },
            { role: 'Countdown', token: '--color-inv4-muted' },
            { role: 'Links — rest, hover', token: '--color-inv4-link, --color-inv4-link-hover' },
            { role: 'Email verified — ring and check', token: '--color-success-600' },
            { role: 'Email verified — ring fill', token: '--color-e2e-verified-fill' },
            { role: 'Primary button — fill, hover', token: '--color-inv4-red, --color-inv4-red-hover' },
            { role: 'Font', token: '--font-body' },
          ],
          states: [
            'Digit box focus: the same 2px blue edge, white gap and 3px blue ring as a field.',
            'Error: a 2px red line inside the bottom of each box, and the 13px / 18px red line under the row.',
            'Links are blue and always underlined, so they do not rely on color alone.',
          ],
          responsive: [
            'The same 460px modal as Enter your email. Boxes 54 × 66, 12px apart, 8px corners, 28px digits, centred; 8px to the error line.',
            'Under Confirm: the countdown line and Use a different email, 14px / 24px, left-aligned.',
            'New code sent banner: between the heading and the lead, full width; padding 10px 12px, 6px corners, 16px check icon, text 14px / 20px.',
            'Email verified: centred; the logo, 20px to a 56px ring with a 24px check, 20px to "Email verified" (18px / 27px bold) and 6px to "Thanks! Continuing…".',
          ],
          sources: [
            'The final prototype is the source of truth — the QR Code, no Atlas account Live Preview route.',
            'Implemented in src/components/e2e/VerifyEmailModalV4.tsx (CodeStep).',
          ],
        },
      },
      {
        id: 'v3-enter-name',
        thumbnail: '/prototype-thumbs/components/xcel-invite-v3-checkout-modals-v3-enter-name.png',
        order: 3,
        name: 'Enter your name to continue',
        tabLabel: 'Enter your name',
        badge: 'UPDATED',
        badgeDate: '2026-12-23',
        location: 'Over the checkout, only for a learner with no Atlas account: after Email verified on QR Code and B2C, and straight after Enter your email on Direct Email. src/components/e2e/VerifyEmailModalV4.tsx — NameStep.',
        summary:
          'The XCEL logo, "Enter your name to continue", "Your email is verified. Next, add your legal name to continue to checkout.", a blue note — "Enter your name exactly as it appears on your government-issued ID. This is used for your official course records." — then Legal first name, Legal last name and Continue. The checkout then opens with the email, first name and last name filled and locked.',
        variants: [
          { name: 'Empty', when: 'On open. Legal first name has focus; Continue is on.' },
          { name: 'Complete', when: 'Both names are filled.' },
          { name: 'Name missing', when: 'Continue is pressed with a name empty. Each empty field gets a red edge and its own line — "Enter your legal first name.", "Enter your legal last name." — and focus goes to the first. Typing in a field clears its error.', why: 'Each field says what it needs, so the learner can fix both without guessing.' },
        ],
        ctas: [
          { name: 'Legal first name and Legal last name', does: 'Required. No placeholders.' },
          { name: 'Continue', does: 'Always on. With a name empty it shows the errors. Otherwise it creates the account with the email and the name, and opens the checkout with all three filled and locked.' },
          { name: '✕', does: 'Drawn, not wired — it does nothing today. See Questions.' },
        ],
        statesMatrix: [
          { question: 'Who sees it?', answer: 'Only a new learner — the email has no Atlas account. A learner who logs in never sees it; their name is on the account.' },
          { question: 'Is the wording different on Direct Email, where no code was entered?', answer: 'No. It says "Your email is verified. Next, add your legal name to continue to checkout." on every flow.' },
          { question: 'Can the learner go back to the email?', answer: 'No. There is no Back on this step.' },
          { question: 'Is the name asked again at checkout?', answer: 'No. First name and Last name arrive filled with what was entered here and locked, like the email. The account is created with this name, so it is not changed at checkout.' },
        ],
        edgeCases: [
          'Demo only: an invisible corner bottom right fills Jordan Navarro.',
        ],
        designSpec: {
          tokens: [
            { role: 'Card', token: '--color-fixed-light' },
            { role: 'Backdrop', token: '--color-xcel-overlay' },
            { role: 'Heading and body text', token: '--color-inv4-body' },
            { role: 'Note — fill, border, text', token: '--color-inv4-info-fill, --color-inv4-info-edge, --color-inv4-text' },
            { role: 'Note — icon', token: '--color-inv4-focus' },
            { role: 'Field border', token: '--color-inv4-edge' },
            { role: 'Focus edge and ring', token: '--color-inv4-focus' },
            { role: 'Error edge and text', token: '--color-inv4-error' },
            { role: 'Primary button — fill, hover', token: '--color-inv4-red, --color-inv4-red-hover' },
            { role: 'Font', token: '--font-body' },
          ],
          states: ['Fields and Continue behave as on Enter your email to continue.'],
          responsive: [
            'The same 460px modal as Enter your email to continue; the two fields stack, 16px apart.',
            'Note: full width, padding 12px 14px, 6px corners, 18px icon, 10px gap, text 14px / 20px.',
          ],
          sources: [
            'The final prototype is the source of truth — the Direct Email, no Atlas Live Preview route is the shortest way to it.',
            'Implemented in src/components/e2e/VerifyEmailModalV4.tsx (NameStep).',
          ],
        },
      },
      {
        id: 'v3-log-in',
        thumbnail: '/prototype-thumbs/components/xcel-invite-v3-checkout-modals-v3-log-in.png',
        order: 4,
        name: 'Log in to continue',
        tabLabel: 'Log in',
        badge: 'UPDATED',
        badgeDate: '2026-12-23',
        location: 'Over the checkout, after Enter your email when the email has an Atlas account — every flow, Direct Email included. src/components/e2e/VerifyEmailModalV4.tsx — LoginStep, ResetRequestStep and ResetSentStep.',
        summary:
          'The XCEL logo, "Log in to continue", "Welcome back! Enter your password.", the address in a read-only Email field, a Password field with its eye, Forgot password?, Log in, and "Need help? Contact us". The right password opens the checkout already filled from the account. Forgot password? turns the modal into Reset your password; Send reset link turns that into Check your email; the email’s link opens the Reset your password page in a new tab.',
        variants: [
          { name: 'Empty password', when: 'On open. The password field has focus; Log in is on.' },
          { name: 'Password entered', when: 'Anything in the field.' },
          { name: 'No password entered', when: 'Log in is pressed with the field empty. Red edge on the field, "Enter your password." under it, and focus returns to it.' },
          { name: 'Caps Lock is on', when: 'Caps Lock is on while the learner types in the password field. A warning icon and "Caps Lock is on" show under the field, and go when it is turned off or the field loses focus.', why: 'The characters are hidden, so the learner cannot see that they are all capitals.' },
          { name: 'Wrong password', when: 'Log in with a password that does not match. A red alert over the fields: "4 of 5 attempts remaining." and "Check your credentials and try again.", counting down on each try. The password is selected, ready to retype.', why: 'The learner knows the account will lock before it does, and has time to reset the password instead.' },
          { name: 'Last attempt', when: 'The fourth wrong password. The alert reads "Last attempt before lockout."' },
          { name: 'Account locked', when: 'The fifth wrong password. The alert reads "Account temporarily locked" and "For your security, your account has been temporarily locked due to too many unsuccessful login attempts. Please try again in 15 minutes." Log in is off; Forgot password? still works.' },
          { name: 'Logging in', when: 'The right password was sent. The button reads "Logging in…" with a spinner and the password is read-only. The checkout opens straight after it.', why: 'It covers the wait on the button the learner just pressed, without a second screen.' },
          { name: 'Reset your password', when: 'Forgot password? was clicked. "Enter your email and we’ll send you a link to reset your password.", the Email field already holding the address, read-only, Send reset link, and Back to log in.', why: 'The learner gave the address on the step before, so it is shown rather than asked again.' },
          { name: 'Check your email', when: 'The reset link was sent. "We sent a password reset link to [address, bold]. Follow the instructions in the email to reset your password. Be sure to check your spam or junk folders." Resend link and Back to log in.' },
          { name: 'Resend link waiting', when: 'Straight after a link is sent, and after every resend. Resend link is off for 30 seconds, and a line under it counts down: "You can resend the link in 0:30".', why: 'A link has just gone out; a second request before it can arrive only multiplies the emails.' },
          { name: 'New link sent', when: 'Resend link was clicked and the link went out. A light green banner above the lead says "A new link has been sent.", and the 30 seconds start again.' },
        ],
        ctas: [
          { name: 'Password eye', does: 'Shows or hides the password. Always shown; open while hidden, slashed once shown.' },
          { name: 'Forgot password?', does: 'Turns the modal into Reset your password.' },
          { name: 'Log in', does: 'On unless the account is locked. With nothing typed it says "Enter your password."; otherwise it signs in and opens the checkout, or shows the wrong-password alert.' },
          { name: 'Contact us', does: 'In "Need help? Contact us", under Log in. Opens XCEL’s contact page in a new tab.' },
          { name: 'Send reset link (Reset your password)', does: 'Reads "Sending…", then sends the link and turns the modal into Check your email.' },
          { name: 'Resend link (Check your email)', does: 'Off for 30 seconds after each send, the first included. Then reads "Sending…", sends another link and shows the green banner.' },
          { name: 'Back to log in (Reset your password, Check your email)', does: 'Returns to Log in to continue, with focus on Forgot password?.' },
          { name: '✕', does: 'Drawn on all three, not wired — it does nothing today. See Questions.' },
        ],
        statesMatrix: [
          { question: 'What does the checkout look like after logging in?', answer: 'Student information is already filled from the account and saved, so the learner goes straight to payment.' },
          { question: 'How long does the lock last?', answer: '15 minutes. It then lifts by itself, with five attempts again.' },
          { question: 'Can the learner change the address?', answer: 'No, on any of the three. The email step settled it.' },
          { question: 'Does this tab know the password was reset?', answer: 'No. The reset happens in another tab. Back to log in shows the plain Log in to continue.' },
          { question: 'What if the learner no longer has the email?', answer: '"Need help? Contact us" on Log in to continue opens XCEL’s contact page in a new tab.' },
        ],
        edgeCases: [
          'Demo only: the password "wrong" fails; any other password signs in. Reloading the page clears a lock.',
          'Demo only: a click anywhere on Check your email except its buttons — or the "Demo: open the reset link in a new tab" line — stands in for following the link in the email. In the product the email’s link opens the page.',
        ],
        designSpec: {
          tokens: [
            { role: 'Read-only Email field — fill, border, text', token: '--color-inv4-readonly-fill, --color-inv4-readonly-edge, --color-inv4-muted' },
            { role: 'Password field border', token: '--color-inv4-edge' },
            { role: 'Focus edge and ring', token: '--color-inv4-focus' },
            { role: 'Alert — fill, border', token: '--color-inv4-alert-fill, --color-inv4-alert-edge' },
            { role: 'Alert icon, error edge and text', token: '--color-inv4-error' },
            { role: 'Alert text', token: '--color-inv4-text' },
            { role: 'Caps Lock warning', token: '--color-inv4-warning' },
            { role: 'Forgot password? — rest, hover', token: '--color-inv4-link, --color-inv4-link-hover' },
            { role: 'Contact us', token: '--color-inv4-red' },
            { role: 'New link sent banner — fill, border, text and icon', token: '--color-inv4-sent-fill, --color-inv4-sent-edge, --color-inv4-sent-text' },
            { role: 'Primary button — fill, hover', token: '--color-inv4-red, --color-inv4-red-hover' },
            { role: 'Back to log in — outline and text, hover', token: '--color-inv4-red, --color-inv4-red-hover' },
            { role: 'Disabled button — fill, text', token: '--color-inv4-disabled-fill, --color-inv4-disabled-text' },
            { role: 'Font', token: '--font-body' },
          ],
          states: [
            'Log in is grey only while the account is locked; Resend link only while it waits.',
            'Back to log in: the primary’s size and shape, no fill, a 1px red outline and red text.',
            'Forgot password? is blue and underlined. Contact us is red and bold, underlined on hover.',
          ],
          responsive: [
            'The same 460px modal, fields and buttons as Enter your email. Email and Password 16px apart; Forgot password? 8px under the field; the eye is a 36px target.',
            'Alert: over the fields, full width; padding 14px 16px, 8px corners, 20px icon; title 15px / 21px semibold, text 14px / 21px.',
            '"Need help? Contact us" centred under Log in, 16px / 24px. The Resend link countdown 14px / 21px, left-aligned under the button.',
          ],
          sources: [
            'The final prototype is the source of truth — the QR Code, Atlas account Live Preview route.',
            'Implemented in src/components/e2e/VerifyEmailModalV4.tsx (LoginStep, ResetRequestStep, ResetSentStep) and src/components/e2e/inviteV4Parts.tsx.',
          ],
        },
      },
      {
        id: 'v3-reset-password-page',
        order: 5,
        name: 'Reset your password (page)',
        tabLabel: 'Reset password page',
        badge: 'UPDATED',
        badgeDate: '2026-12-23',
        location: 'A page of its own, opened in a new tab by the link in the reset email — not a step of the checkout’s modal. /end-to-end-demo/reset-password. src/pages/ResetPasswordPageV3.tsx (the page) and src/components/e2e/ResetPasswordCardV4.tsx (the card).',
        summary:
          'One card centred on a light blue-grey page, with no header strip. The XCEL logo, "Reset your password", "Create a new password for [email, bold].", New password, the strength meter and "Password must:" with the seven rules, Confirm new password, and Reset password. Once the password is reset, the card shows Password reset.',
        variants: [
          { name: 'Empty', when: 'On arrival from the email’s link. No rule is met; Reset password is on.', why: 'The same meter and rules as the password the learner creates at the end of the flow, so a new password is held to the same bar.' },
          { name: 'Typing', when: 'Each rule ticks as it is met, and the meter fills — Weak, Fair, Good, Strong.' },
          { name: 'Caps Lock is on', when: 'Caps Lock is on while the learner types in New password. A warning icon and "Caps Lock is on" show under it, and go when it is turned off or the field loses focus.', why: 'The characters are hidden, so the learner cannot see that they are all capitals.' },
          { name: 'Both fields empty', when: 'Reset password is pressed with nothing typed. Both fields get a red edge: "Password is required." and "Please confirm your new password." Focus goes to New password. Each clears once something is typed in its field.', why: 'The button says what is missing, rather than sitting grey without a reason.' },
          { name: 'Requirements not met', when: 'Reset password is pressed with a password that misses a rule. Red edge and focus goes to New password, with no message: the unticked rules say what is missing. It clears once every rule is met.' },
          { name: 'Passwords don’t match', when: 'Reset password is pressed with a good password and a different one in Confirm new password. Red edge, "Passwords do not match." and focus goes to it. It clears once they match.', why: 'It waits for the button, so the learner is not told off while still typing.' },
          { name: 'Ready', when: 'All seven rules are met and both fields match.' },
          { name: 'Resetting…', when: 'Reset password was pressed with everything right. The button says "Resetting…" with a spinner and cannot be pressed again; both fields are read-only and the eyes are off.' },
          { name: 'Password reset', when: 'The password was reset. The card holds the XCEL logo, Email verified’s green check and "Your password has been successfully reset!".', why: 'The reset happens in its own tab, so it cannot hand the learner back into the checkout. They return to the checkout tab, where Back to log in leads to Log in, and sign in with the new password.' },
        ],
        ctas: [
          { name: 'New password and Confirm new password eyes', does: 'Show or hide each field. Always shown. Open while hidden, slashed once shown.' },
          { name: 'Reset password', does: 'Always on. If something is missing or wrong it marks the field and moves focus there, New password first. Otherwise it saves the new password and turns the card into Password reset.' },
        ],
        statesMatrix: [
          { question: 'Where does the learner reset their password?', answer: 'Only here, on this page in a new tab, from the link in the email. Never inside the checkout.' },
          { question: 'What happens after Reset password?', answer: 'The card says "Your password has been successfully reset!" with the green check. The page has no button onward; the learner goes back to the checkout tab and logs in.' },
          { question: 'Does the checkout tab know the password was reset?', answer: 'No. It stays on Check your email; Back to log in shows the plain Log in to continue, with no banner.' },
          { question: 'What if saving the new password fails?', answer: 'Not decided — see Questions.' },
        ],
        edgeCases: [
          'Screen readers hear "Resetting" while it saves, and focus moves to the success line when it is done.',
          'Demo only: Resetting… holds for about two seconds. The product holds for as long as saving takes.',
          'Demo only: a hidden corner at the card’s bottom-right fills a valid new password into both fields.',
          'Demo only: the address in "Create a new password for…" comes from the page’s ?email=, which Check your email sets to the address the link was sent to.',
        ],
        designSpec: {
          tokens: [
            { role: 'Page ground', token: '--color-inv4-page' },
            { role: 'Card — fill, edge, shadow', token: '--color-fixed-light, --color-inv4-card-edge, --color-inv4-card-shadow' },
            { role: 'Heading and line under it', token: '--color-inv4-body' },
            { role: 'Email in that line (bold), field names and text', token: '--color-inv4-text' },
            { role: 'Field — fill, border', token: '--color-fixed-light, --color-inv4-edge' },
            { role: 'Field while resetting — fill, border, text', token: '--color-inv4-readonly-fill, --color-inv4-readonly-edge, --color-inv4-muted' },
            { role: 'Focus edge and ring', token: '--color-inv4-focus' },
            { role: 'Error edge and text', token: '--color-inv4-error' },
            { role: 'Caps Lock warning', token: '--color-inv4-warning' },
            { role: 'Rule — met, pending', token: '--color-inv4-sent-text, --color-inv4-muted' },
            { role: 'Meter — empty, weak, fair', token: '--color-inv4-track, --color-inv4-error, --color-inv4-warning' },
            { role: 'Reset password — fill, hover', token: '--color-inv4-red, --color-inv4-red-hover' },
            { role: 'Password reset check — ring, fill', token: '--color-success-600, --color-e2e-verified-fill' },
            { role: 'Font', token: '--font-body' },
          ],
          states: [
            'Field focus: a 2px blue edge, then a 2px white gap and a 3px blue ring outside it. Error: a 2px red edge.',
            'Reset password: never grey. Darker red on hover, the blue ring on keyboard focus.',
          ],
          responsive: [
            'Card 520px wide, 40px padding, 14px corners, 1px edge, centred both ways with at least 48px × 24px around it. At 480px and narrower the padding is 24px.',
            'Logo 56px tall, centred. 20px between blocks. Heading 24px / 28px bold; the line under it 14px / 21px.',
            'Fields 48px tall, 8px corners, text 15px; the eye is a 36px target. Error line 13px / 18px. Button full width, 52px tall, 16px / 24px semibold.',
            'Password reset: centred; a 56px ring with a 24px check, 20px to the line (16px / 24px, regular).',
          ],
          sources: [
            'The final prototype is the source of truth — open it from Check your email.',
            'Implemented in src/pages/ResetPasswordPageV3.tsx and src/components/e2e/ResetPasswordCardV4.tsx.',
          ],
        },
      },
      {
        id: 'v3-partner-code',
        thumbnail: '/prototype-thumbs/components/xcel-invite-v3-checkout-modals-v3-partner-code.png',
        order: 6,
        name: 'Partner code? (Yes / No)',
        tabLabel: 'Partner code',
        location: 'B2C guest, after Checkout is clicked: over the cart on the two OCD flows, over the checkout on the other B2C flows. src/components/e2e/XcelModalsV4.tsx.',
        summary:
          'XCEL’s own modal, not Atlas’s (2026-11-24): "Do you have a Partner Code?*" in the ruled header with the ✕, then YES and NO, a short rule, the footnote — "*Partner Code, previously known as a Discount Code, allows access to your company’s dedicated Partner Site for exclusive pricing, products and to log in." — and "Need help? Contact Us". Asked whether or not the learner is signed into XCEL (OCD).',
        variants: [
          { name: 'Asked', when: 'After Checkout on a B2C flow, before anything else.', why: 'A partner code changes what the learner is buying and where — the partner’s own site — so it is settled before the cart or the email.' },
        ],
        ctas: [
          { name: 'YES', does: 'Opens partner code entry. Out of scope for this handoff.' },
          { name: 'NO', does: 'Continues. On the OCD flows: a mixed cart → 1 item in your cart is not supported; an all-supported cart → Signing you out… if signed in, otherwise straight to the new Atlas checkout. On the other B2C flows → Enter your email to continue.' },
          { name: '✕', does: 'Closes without an answer and returns to the cart. Escape does the same.' },
          { name: 'Contact Us', does: 'Opens XCEL’s contact page in a new tab.' },
        ],
        statesMatrix: [],
        edgeCases: ['The question is a page headline on the live site (Amasis 24px serif); as a modal it takes the XCEL modal’s title, 18px bold.'],
        designSpec: {
          tokens: [
            { role: 'Overlay', token: '--color-xcel-overlay' },
            { role: 'Card — fill, shadow', token: '--color-fixed-light, --color-xcel-modal-shadow' },
            { role: 'Header rule', token: '--color-e2e-card-outline' },
            { role: 'Text', token: '--color-inv4-body' },
            { role: '✕ — rest, hover', token: '--color-inv4-close, --color-inv4-text' },
            { role: 'Focus ring', token: '--color-inv4-focus' },
            { role: 'YES / NO — fill, hover', token: '--color-inv4-red, --color-inv4-red-hover' },
            { role: 'Rule under YES / NO', token: '--color-e2e-form-outline' },
            { role: 'Contact Us — rest, hover', token: '--color-inv4-red, --color-xcel-brick-600' },
            { role: 'Font', token: '--font-body' },
          ],
          responsive: [
            'XCEL’s own modal, measured from the live “Select your state” modal (2026-11-24): 560px wide, 5px corners, shadow 0 0 12px 2px at 35%. Header 18px 30px 15px with a 1px rule under it; title Open Sans 18px / 27px bold. The ✕ is a 24px icon with a 2px line in a 40px target, 8px corners, 12px from the top so it lines up with the title, and 8px from the right. Content 20px 30px 30px, 18px / 27px.',
            'Body centred. YES and NO side by side, 30px apart, uppercase, at least 96px wide. Footnote and help line 14px / 21px.',
            'Button: the checkout modals’ — 52px tall, 8px corners, Open Sans 16px / 24px semibold, white on XCEL red, darker red on hover; a 2px white gap and a 3px blue ring on keyboard focus.',
          ],
          sources: [
            'The final prototype is the source of truth — the two XCEL (OCD) Live Preview routes.',
            'Implemented in src/components/e2e/XcelModalsV4.tsx (PartnerCodeAskModalV4).',
          ],
        },
      },
      {
        id: 'v3-not-supported',
        thumbnail: '/prototype-thumbs/components/xcel-invite-v3-checkout-modals-v3-not-supported.png',
        order: 7,
        name: '1 item in your cart is not supported',
        tabLabel: 'Not supported',
        location: 'Over the cart on the two OCD flows, after No to the partner code, when the cart mixes supported and unsupported SKUs. src/components/e2e/XcelModalsV4.tsx — UnsupportedItemDialogV4.',
        summary:
          'XCEL’s own modal (2026-11-24): the heading in the ruled header with the ✕, then "To support an ongoing platform update, the following will be removed from your cart if you proceed:", the unsupported items listed by name in bold, and Proceed, centred.',
        variants: [
          { name: 'One item', when: 'One unsupported item. Heading: "1 item in your cart is not supported".' },
          { name: 'Several items', when: 'More than one. Heading: "2 items in your cart are not supported", and so on; each item listed.', detail: 'The prototype’s carts only ever hold one unsupported item, so this state has no picture — it is the One item modal with the heading pluralised and a line per item.' },
        ],
        ctas: [
          { name: 'Proceed', does: 'Removes the unsupported items from the cart and continues with the supported ones only: Signing you out… if signed into XCEL (OCD), otherwise straight to the new Atlas checkout.' },
          { name: '✕', does: 'Closes and leaves the cart as it was. Escape and a click outside the card do the same.' },
        ],
        statesMatrix: [
          { question: 'What happens to the removed items?', answer: 'They are gone from the cart, the checkout and the receipt — the learner pays for the supported items only.' },
        ],
        edgeCases: [],
        designSpec: {
          tokens: [
            { role: 'Overlay', token: '--color-xcel-overlay' },
            { role: 'Card — fill, shadow', token: '--color-fixed-light, --color-xcel-modal-shadow' },
            { role: 'Header rule', token: '--color-e2e-card-outline' },
            { role: 'Text', token: '--color-inv4-body' },
            { role: '✕ — rest, hover', token: '--color-inv4-close, --color-inv4-text' },
            { role: 'Focus ring', token: '--color-inv4-focus' },
            { role: 'Proceed — fill, hover', token: '--color-inv4-red, --color-inv4-red-hover' },
            { role: 'Font', token: '--font-body' },
          ],
          responsive: [
            'XCEL’s own modal, measured from the live “Select your state” modal (2026-11-24): 560px wide, 5px corners, shadow 0 0 12px 2px at 35%. Header 18px 30px 15px with a 1px rule under it; title Open Sans 18px / 27px bold. The ✕ is a 24px icon with a 2px line in a 40px target, 8px corners, 12px from the top so it lines up with the title, and 8px from the right. Content 20px 30px 30px, 18px / 27px.',
            'The sentence, 12px to the bulleted list (bold), 30px to Proceed — centred, sized to its words, 30px either side.',
            'Button: the checkout modals’ — 52px tall, 8px corners, Open Sans 16px / 24px semibold, white on XCEL red, darker red on hover; a 2px white gap and a 3px blue ring on keyboard focus.',
          ],
          sources: [
            'The final prototype is the source of truth — the Signed into XCEL (OCD), mixed cart Live Preview route.',
            'Implemented in src/components/e2e/XcelModalsV4.tsx.',
          ],
        },
      },
      {
        id: 'v3-signing-out',
        thumbnail: '/prototype-thumbs/components/xcel-invite-v3-checkout-modals-v3-signing-out.png',
        order: 8,
        name: 'Signing you out…',
        tabLabel: 'Signing you out',
        location: 'Over the cart, Signed into XCEL (OCD) only, after No to the partner code (and after Proceed on a mixed cart). src/components/e2e/XcelModalsV4.tsx — SigningOutDialogV4.',
        summary:
          'XCEL’s own modal (2026-11-24): "Signing you out" in the ruled header, no ✕; then "To support an ongoing platform update, we need to sign you out." and the spinner. Then the new Atlas checkout, as a guest. (The XCEL logo, the grey notice box and the line under the spinner went with the Atlas-style card.)',
        variants: [
          { name: 'Holding', when: 'A signed-in XCEL (OCD) learner continues to the new checkout.', why: 'The learner did not ask to be signed out, so the modal has to stay up long enough to read why before the checkout replaces it.' },
        ],
        ctas: [],
        statesMatrix: [
          { question: 'How long does it show?', answer: 'Long enough to read the notice; the exact length is the team’s call — see Questions. The prototype holds it four seconds, a second longer than Placing your order….' },
        ],
        edgeCases: [],
        designSpec: {
          tokens: [
            { role: 'Overlay', token: '--color-xcel-overlay' },
            { role: 'Card — fill, shadow', token: '--color-fixed-light, --color-xcel-modal-shadow' },
            { role: 'Header rule', token: '--color-e2e-card-outline' },
            { role: 'Text', token: '--color-inv4-body' },
            { role: 'Font', token: '--font-body' },
            { role: 'Spinner', token: '--color-xcel-brick-600' },
          ],
          responsive: [
            'XCEL’s own modal, measured from the live “Select your state” modal (2026-11-24): 560px wide, 5px corners, shadow 0 0 12px 2px at 35%. Header 18px 30px 15px with a 1px rule under it; title Open Sans 18px / 27px bold. Content 20px 30px 30px, 18px / 27px.',
            'No ✕ — it holds and cannot be dismissed. The sentence left-aligned, 24px to the 48px spinner, centred. The spinner keeps "Signing you out" for screen readers only; the header already says it.',
          ],
          sources: [
            'The final prototype is the source of truth — the Signed into XCEL (OCD), mixed cart Live Preview route.',
            'Implemented in src/components/e2e/XcelModalsV4.tsx.',
          ],
        },
      },
      {
        id: 'v3-placing-order',
        thumbnail: '/prototype-thumbs/components/xcel-invite-v3-checkout-modals-v3-placing-order.png',
        order: 9,
        name: 'Placing your order…',
        tabLabel: 'Placing your order',
        location: 'Over the checkout, after Place your order. src/components/e2e/LoadingDialogV4.tsx, opened by src/pages/InvitedCheckoutPageV4.tsx.',
        summary: 'The XCEL logo over the spinner and "Placing your order…". About three seconds, then the Thank you & Last step page — its own handoff row.',
        variants: [
          { name: 'Holding', when: 'Place your order was clicked.', why: 'The scrim covers the form, so the order cannot be placed twice while it is processing.' },
        ],
        ctas: [],
        statesMatrix: [{ question: 'What if placing the order fails?', answer: 'Not decided — see Questions.' }],
        edgeCases: [],
        designSpec: {
          tokens: [{ role: 'Spinner', token: '--color-xcel-brick-600' }],
          responsive: ['460px modal, 8px corners, padding 32px 32px 44px. Logo 56px tall, 28px to the 48px spinner.'],
          sources: [
            'The final prototype is the source of truth — any Live Preview route, walked to Place your order.',
            'Implemented in src/components/e2e/LoadingDialogV4.tsx.',
          ],
        },
      },
    ],
    decisions: {
      items: [
        {
          question: 'When is the partner code asked?',
          decision: 'After Checkout, on every B2C flow whose cart holds a targeted SKU (with none, Checkout does nothing), whether or not the learner is signed into XCEL (OCD) — before the cart is changed or the email asked, because a partner code changes where the purchase happens.',
          status: 'Decided',
        },
        {
          question: 'What does Proceed do to a mixed cart?',
          decision: 'Removes the unsupported items and continues with the supported ones only. The ✕ leaves the cart untouched.',
          status: 'Decided',
        },
        {
          question: 'Is there a Signing you in screen after Log in?',
          decision: 'No. The Log in button reads "Logging in…" with a spinner, then the checkout opens already filled. The wait is shown on the button the learner pressed, so there is no second screen.',
          status: 'Decided',
        },
        {
          question: 'Does a Direct Email learner enter a one-time code?',
          decision: 'No (Afsana, 2026-12-23). With no Atlas account, Continue on Enter your email goes straight to Enter your name to continue. With an Atlas account, it goes to Log in to continue. QR Code and B2C learners without an account still enter a code.',
          status: 'Decided',
        },
        {
          question: 'Who sees Use a different email?',
          decision: 'Everyone who is asked for a code — QR Code, social link and B2C guest — because they typed the address themselves. Direct Email has no code step, so it never appears there.',
          status: 'Decided',
        },
        {
          question: 'How are a wrong code, an expired code and a wrong password shown?',
          decision: 'A code error is a red 13px line under the boxes with the attempts left — "Incorrect code. 4 attempts left.", "The code has expired. Request another code. 3 attempts left." — and a red line along the bottom of each box. A wrong password is an alert over the fields, because it counts down to a lock: "4 of 5 attempts remaining.", then "Last attempt before lockout.", then "Account temporarily locked" for 15 minutes.',
          status: 'Decided',
        },
        {
          question: 'Are Continue, Confirm and Log in ever grey?',
          decision: 'Not for a missing or wrong answer. They stay on and, when pressed, say what to fix and move focus there; a grey button gives no reason. Log in is grey only while the account is locked, and Resend link only while it waits.',
          status: 'Decided',
        },
        {
          question: 'What does the green check on the email mean?',
          decision: 'That the format is valid, and nothing more. It does not say the address exists or has an account (Afsana, 2026-12-23).',
          status: 'Decided',
        },
        {
          question: 'What does Forgot password? do?',
          decision: 'Turns the modal into Reset your password, with the address from the email step already in the field and read-only, and Send reset link over Back to log in. Sending turns it into Check your email: the address in bold, Resend link over Back to log in.',
          status: 'Decided',
        },
        {
          question: 'After a signed-in XCEL (OCD) learner is signed out, how should Enter your email to continue behave?',
          decision:
            'Open. This is only the Signed into XCEL (OCD) flow, at the moment the learner is signed out and continues into the new Atlas checkout — reached either by (1) No to the partner code, then 1 item in your cart is not supported, then Proceed; or (2) No to the partner code after Checkout with every item a supported SKU. Signing you out… follows in both, then the new checkout. What comes after the email is settled: the one-time code if it has no Atlas account, Log in if it does. What is open is the email step: should it appear at all, or go straight to the code or Log in with their XCEL email? If it appears, should the email be pre-filled? If pre-filled, should it be locked? This matters most for learners with XCEL history — active entitlements, passed or failed courses — so that history and the new Atlas account stay on one identity for migration. The prototype asks for the email with nothing filled in. Not covered: Not signed into XCEL (OCD) and the other B2C flows, where nobody is signed out and the learner types their own email.',
          status: 'Needs weigh-in',
          owner: 'Jill and Engineering',
        },
        {
          question: 'How long should the "A new code has been sent." banner stay up?',
          decision: 'Open. The prototype keeps it until the learner leaves the code step. It could instead fade after a few seconds, or clear when the learner starts typing the new code.',
          status: 'Needs weigh-in',
          owner: 'Design and Engineering',
        },
        {
          question: 'How long does Signing you out… show?',
          decision: 'Open. Long enough to read why they are being signed out — that is the only requirement. The prototype uses four seconds.',
          status: 'Needs weigh-in',
          owner: 'Engineering',
        },
        {
          question: 'How long is Resend link disabled on Check your email?',
          decision: '30 seconds after each send, the first included (Afsana, 2026-11-13).',
          status: 'Decided',
        },
        {
          question: 'Should Check your email say how long until the learner can request another link?',
          decision: 'Yes. A countdown under Resend link — "You can resend the link in 0:30" — as the one-time code step shows its wait; without one a learner cannot tell whether the button is waiting or broken (Afsana, 2026-11-13).',
          status: 'Decided',
        },
        {
          question: 'Should Check your email say how long the reset link is valid (for example, 1 hour)?',
          decision: 'Open. The code step states its expiry ("The code expires in 10 minutes"), and it tells a learner who finds the email later why the link stopped working. The expiry itself is the system’s; the copy follows it.',
          status: 'Needs weigh-in',
          owner: 'Design and Engineering',
        },
        {
          question: 'How does the checkout show a field the learner cannot change?',
          decision: 'Grey, with no lock icon: the field is read-only and filled with --color-e2e-form-locked-v3. This covers the email after the check, and First name and Last name after a new learner gives them.',
          status: 'Decided',
        },
        {
          question: 'Why is the email asked first, and the name after it?',
          decision: 'The email decides the path: the system looks it up to tell an existing learner (Log in to continue) from a new one. Only a new learner is then asked for their name, in its own modal, because a new account is created in Keycloak first and then in the downstream systems — Magento and Atlas — and it needs the name to do that. An existing learner’s name is already on the account. (Swati, 2026-11-13.) On QR Code and B2C the code comes between the two; on Direct Email nothing does.',
          status: 'Decided',
        },
        {
          question: 'Why does the name step ask for the legal name?',
          decision: 'It is used for the learner’s official course records, so it has to match their government-issued ID. The blue note over the fields says so.',
          status: 'Decided',
        },
        {
          question: 'Does Enter your email to continue promise a code before the email is known?',
          decision: 'No. Every flow — QR code, Direct Email and B2C — says "Provide your email address. We will use it to find your existing account or create one." (Afsana, 2026-11-13). The account is only found after Continue, so the line has to hold for every outcome: a log-in, a code, or straight to the name.',
          status: 'Decided',
        },
        {
          question: 'Where does Reset password take the learner?',
          decision: 'Nowhere. The reset is a page of its own, opened in a new tab by the email’s link, so it cannot hand the learner back into the checkout. Reset password turns the card into "Your password has been successfully reset!" with Email verified’s green check, and no logo in the card (the header has it); the learner returns to the checkout tab and logs in. The checkout tab cannot know a reset happened, so Log in shows no banner (Afsana, 2026-11-19).',
          status: 'Decided',
        },
        {
          question: 'Where does the ✕ take the learner?',
          decision: 'Open. It is drawn on Enter your email, Verify your email, Enter your name, Log in, Reset your password and Check your email, and does nothing for now (Afsana, 2026-12-23). The checkout behind cannot be used until the email is checked, so closing needs somewhere to go.',
          status: 'Needs weigh-in',
          owner: 'Design and Engineering',
        },
        {
          question: 'What happens after the fifth wrong code?',
          decision: 'Open. Not designed. The prototype stops counting at "1 attempt left" and lets the learner keep trying.',
          status: 'Needs weigh-in',
          owner: 'Design and Engineering',
        },
        {
          question: 'What if the account lookup or the log-in fails to answer?',
          decision: 'Open. Not designed. Checking…, Verifying… and Logging in… always succeed in the prototype.',
          status: 'Needs weigh-in',
          owner: 'Design and Engineering',
        },
        {
          question: 'What if saving the new password fails on the Reset your password page?',
          decision: 'Open. Not designed. Resetting… always succeeds in the prototype.',
          status: 'Needs weigh-in',
          owner: 'Design and Engineering',
        },
        {
          question: 'What if the code email fails to send?',
          decision: 'Open. Not designed.',
          status: 'Needs weigh-in',
          owner: 'Design and Engineering',
        },
        {
          question: 'What if placing the order fails — a declined card, a timeout?',
          decision: 'Open. Not designed.',
          status: 'Needs weigh-in',
          owner: 'Design and Engineering',
        },
      ],
      openItems: [
        'Decide how Enter your email behaves after a signed-in XCEL (OCD) learner is signed out — shown, pre-filled, locked.',
        'Decide where the ✕ takes the learner.',
        'Design what follows a fifth wrong code.',
        'Design a lookup, code check or log-in that fails to answer.',
        'Design the new password failing to save.',
        'Set how long the "A new code has been sent." banner stays up.',
        'Set how long Signing you out… shows.',
        'Decide whether Check your email states how long the reset link is valid.',
        'Design the code email failing to send.',
        'Design the order failing to place.',
      ],
    },
    designerNotes: [],
  },
}

export default feature
