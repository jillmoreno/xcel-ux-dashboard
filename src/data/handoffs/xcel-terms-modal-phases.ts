import type { PrototypeFeature } from '../prototypeFeatures'

/**
 * THE TERMS & CONDITIONS MODAL — THE PHASES, 2026-11-30. Built from
 * Jillienne's "XCEL T&C Modal — Phases" doc so a developer has an example of
 * every phase it describes: `TermsModalPhased`, a sibling of the affidavit
 * modal, opened over Home by the Design bar's T&C phase control. One Live
 * Preview link per phase.
 *
 * ⚠ THE DOC IS THE SPEC; this page is the walkthrough of its example. The
 * doc's open questions are carried here as Needs weigh-in, with the choice
 * the prototype made in the meantime stated, never settled.
 */
const feature: PrototypeFeature = {
  id: 'xcel-terms-modal-phases',
  title: 'Terms & Conditions modal — the phases',
  kind: 'guided',
  status: 'ready',
  category: 'dev-handoff',
  devStatus: 'not-ready',
  surface: 'atlas',
  owner: 'Jill',
  lastUpdated: '2026-11-30T21:40:00Z',
  accent: 'blue',
  icon: 'flag',
  brands: ['xcel'],
  blurb:
    'The hard gate between opening a course and the course itself, as a sequence: the learner earns each control by completing the one before it, and the modal shows which step it is on — nine phases, the leave confirmation, and the home-address variants for the states that print it.',
  tileBlurb:
    'The T&C gate as a sequence, not a form: review, receipt, attest, identify, ready, submitting, confirmed or failed, and the leave confirmation — plus the home address for the states that print it.',
  pages: [
    { label: '0 Opening — the shell while the course resolves', note: 'Held so it can be seen; in the product it lasts as long as the entitlement and T&C version lookup. Click the shell to resolve it to phase 1.', to: '/dashboard-rebrand?demo=1&ff=tc-modal-phase:0' },
    { label: '1 Review required — only the document is live', note: 'The attestation, the names and Confirm are visible but inert, so the learner sees the whole commitment without being able to skip to the end. Nothing is red. Walk it: open the document, tick, check the names, tick, Confirm.', to: '/dashboard-rebrand?demo=1&ff=tc-modal-phase:1' },
    { label: '2 Document opened — the receipt unlocks the tick', note: '"Document opened · 30 Nov 2026, 3:56 PM" — what was recorded, with the time, for the life of the modal. The attestation is live; focus lands on it.', to: '/dashboard-rebrand?demo=1&ff=tc-modal-phase:2' },
    { label: '3 Attest — the tick reveals the identity block', note: 'First / Middle / Last pre-filled from the profile, the accuracy tick under them. Unticking the attestation collapses the block and keeps what was typed.', to: '/dashboard-rebrand?demo=1&ff=tc-modal-phase:3' },
    { label: '4 Identify — in the names; Confirm with gaps', note: 'Clear a name and leave the field: its one inline error appears on blur. Press Confirm with a gap: focus moves to the first unmet control. A control never focused never shows an error.', to: '/dashboard-rebrand?demo=1&ff=tc-modal-phase:4' },
    { label: '5 Ready — Confirm turns primary', note: 'Every requirement met. The helper line is replaced by a neutral statement of what will be recorded. Edit any name: the accuracy tick unticks itself and the modal is back at 4.', to: '/dashboard-rebrand?demo=1&ff=tc-modal-phase:5' },
    { label: '6 Submitting — every input locked, the close gone', note: 'Held so it can be seen. Confirm shows progress; the X, Escape and the backdrop do nothing. Walked to from 5, it lasts ~1.2s.', to: '/dashboard-rebrand?demo=1&ff=tc-modal-phase:6' },
    { label: '7a Confirmed — held, then into the course', note: 'Held so it can be seen. Walked to, the success state lasts ~800ms and the modal dismisses into the course.', to: '/dashboard-rebrand?demo=1&ff=tc-modal-phase:7a' },
    { label: '7b Failed — the one banner at the top', note: 'Every input unlocked and kept; nothing has to be re-ticked; Confirm returns as Try again. To reach it by walking, set T&C confirm result to Failed and Confirm from 5.', to: '/dashboard-rebrand?demo=1&ff=tc-modal-phase:7b,tc-modal-confirm:failed' },
    { label: 'Abandoned — the X asks before leaving', note: 'At any phase before 6 the X (or Escape) opens the confirm-to-leave, which says where leaving goes: back to the course list. Keep going returns to the phase it was on.', to: '/dashboard-rebrand?demo=1&ff=tc-modal-phase:abandoned' },
    { label: 'With the terms — the address inside phase 4 (CO, CT, MN, OH, FL)', note: 'The address block under the names, pre-filled from the profile and covered by the accuracy tick; editing any address field unticks it again.', to: '/dashboard-rebrand?demo=1&ff=tc-modal-phase:4,tc-modal-address:with-terms' },
    { label: 'Before you begin — the address alone (AR, GA)', note: 'No document to open, so phases 1–3 do not exist: the modal opens at 4 with the address block, State pre-selected from the course. Confirm saves it to the profile; Not now closes without blocking the course.', to: '/dashboard-rebrand?demo=1&ff=tc-modal-phase:4,tc-modal-address:before-you-begin' },
  ],
  featureFlags: [
    { id: 'tc-modal-phase', label: 'T&C phase', note: 'Opens the modal over Home on the phase it names; from there the sequence can be walked forward. Off: Home as it lands. Not a product setting — the phase is derived from what the learner has done.' },
    { id: 'tc-modal-address', label: 'T&C address', note: 'Off; With the terms (the address block inside phase 4); Before you begin (the address alone, no document). Shown while the modal is open.' },
    { id: 'tc-modal-confirm', label: 'T&C confirm result', note: 'What Confirm leads to, since there is no server: Confirmed (7a) or Failed (7b).' },
  ],
  devHandoff: {
    flagsNote:
      'Three Design bar controls for reaching each phase in the prototype, none a product setting. In the product the phase is never stored: it is derived from what the learner has done (opened, attested, identified, confirmed), which is also how the prototype computes it.',
    intro:
      'The modal is a hard gate between "Opening your course" and the course itself: the learner cannot proceed until they have opened the terms, sworn they read them, confirmed their legal name and submitted. That makes it a sequence, not a form. Each control is earned by completing the one before it, the modal shows which step it is on, and nothing is red until the learner has touched a field. Where a state prints the learner’s home address on the certificate, the address is collected at this same moment — inside phase 4 where there is a document to accept, or on its own "Before you begin" modal where there is not.',
    components: [],
    uiComponents: [
      {
        id: 'tc-modal-sequence',
        order: 1,
        name: 'The modal — nine phases',
        tabLabel: 'The sequence',
        location:
          'src/components/e2e/TermsModalPhased.tsx with termsModalPhased.css and termsModalPhasedUtil.ts, a sibling of AffidavitModalV2 (untouched). Opened over Home in src/components/compass/AtlasHomeJillMain.tsx when tc-modal-phase is not Off. The terms it shows are the generic XCEL Terms and Conditions (FORMS.GEN_PRE_EN in src/data/affidavitForms.ts); a state’s own can be passed as `form`.',
        summary:
          '560 wide, the house style of the affidavit modal: the serif title on white, 30px all round, the document in a neutral row, a San Juan primary. The body, top to bottom: the intro sentence; the document row; the receipt; the attestation; the identity block (revealed by the tick); the accuracy tick; the helper line; Confirm. The phase is derived from what the learner has done, never stored, and each phase has one live control — everything above it settled, everything below it inert.',
        variants: [
          { name: '0 Opening', when: 'The modal is mounting: entitlement and the T&C version are resolving.', detail: 'The title "Opening your course", three skeleton bars, and "Checking your course’s terms…" with a progress mark. aria-busy on the dialog.', why: 'The shade is already up; the learner should see that something is coming rather than a blank or a half-built form.' },
          { name: '1 Review required', when: 'Resolved; the document has not been opened.', detail: 'The document row is the one live control and takes focus. The attestation, the names and Confirm are visible but disabled. No error text exists. Helper: "Open the document above to continue".', why: 'The learner sees the whole commitment up front without being able to skip to the end; the helper reads as an instruction, not a failure.' },
          { name: '2 Document opened', when: 'The document has been rendered over the modal (a click on the row).', detail: 'A green receipt under the row — "Document opened · 30 Nov 2026, 3:56 PM" — that persists for the life of the modal. The attestation becomes live and takes focus; the unlock is announced. Helper: "Confirm you’ve read the terms".', why: 'The receipt is the evidence trail the attestation rests on, so it states what was recorded, not just that something happened.' },
          { name: '3 Attest', when: 'The attestation is ticked and the learner has not yet been into the identity block.', detail: 'The identity block is revealed: First / Middle / Last pre-filled from the profile, a lead line, the accuracy tick under them. Unticking the attestation collapses the block, disables Confirm, and keeps whatever was typed. Helper: "Check your name is correct, then confirm".', why: 'The swear language stays full-length; it is the legal act. The names appear only once it is made.' },
          { name: '4 Identify', when: 'The learner has focused or edited a field in the identity block, or ticked the accuracy box with a gap still open.', detail: 'A field validates on blur after its first interaction; on Confirm everything validates, focus moves to the first unmet control and its inline error shows. Confirm is pressable but secondary. The accuracy tick unticks itself whenever a name or address field is edited after it was ticked.', why: 'The accuracy tick vouches for what is on screen; without that a learner could attest to a value and then change it.' },
          { name: '5 Ready', when: 'Attested, every required field filled, accuracy ticked.', detail: 'Confirm turns primary. The helper is replaced, not emptied: "Ready to submit — we’ll record that Jordan Lee Navarro accepted the XCEL Generic Terms and Conditions on 30 Nov 2026".', action: 'Press Confirm.', why: 'The only progress signal before submit is the helper line, so at the end it says what the submission will record.' },
          { name: '6 Submitting', when: 'Confirm pressed; the server has not answered.', detail: 'Every input disabled, Confirm shows "Confirming…" with a progress mark, the X is removed, Escape and the backdrop do nothing. ~1.2s in the prototype.', why: 'A double-submit here creates two attestation records, and a dismiss would orphan one.' },
          { name: '7a Confirmed', when: 'The server accepted.', detail: 'A check in a ring, "Terms confirmed", "Opening your course…". Held ~800ms, then the modal dismisses into the course.', why: 'Long enough to be seen; re-entering the same course must not show the modal again.' },
          { name: '7b Failed', when: 'The server refused.', detail: 'The one banner at the top of the modal — "We couldn’t save your confirmation. Nothing you entered is lost…" — every input unlocked and kept, both ticks still ticked, Confirm as "Try again" with focus on it. The X works again, through the leave confirmation.', why: 'Nothing the learner did is lost or has to be re-ticked; the failure is the server’s, not theirs.' },
          { name: 'Abandoned', when: 'The X or Escape at any phase before 6 (and at 7b).', detail: 'A confirm-to-leave over the modal: "Leave without confirming?" — the course stays locked, leaving goes back to the course list. Keep going (secondary, focused) returns to the phase it was on with nothing lost; Leave closes the modal.', why: 'The modal blocks course access, so the dismiss says where it goes.' },
        ],
        ctas: [
          { name: 'The document row', does: 'Opens the terms over the modal, with "Back to the terms" at its foot, and records the open with its time. Disabled while submitting.' },
          { name: 'I have read … and swear …', does: 'The attestation. Live from phase 2; ticking reveals the identity block, unticking collapses it and keeps what was typed.' },
          { name: 'First / Middle / Last', does: 'The legal name as it will appear on the certificate, pre-filled from the profile and editable. First and Last required; an edit after the accuracy tick unticks it again.' },
          { name: 'I confirm that the information above is accurate', does: 'The accuracy tick. Required; with every field filled it makes the modal Ready.' },
          { name: 'Confirm', does: 'Disabled at 1–3. At 4, validates everything and focuses the first unmet control. At 5, submits (phase 6). At 7b, reads "Try again" and submits again.' },
          { name: 'Close (X) / Escape', does: 'At 0–5 and 7b, opens the confirm-to-leave. At 6 and 7a, removed and ignored.' },
          { name: 'Keep going / Leave', does: 'On the confirm-to-leave: back to the phase it was on, or close the modal (in the product, back to the course list).' },
          { name: 'Back to the terms', does: 'On the opened document: returns to the modal at phase 2.' },
        ],
        statesMatrix: [
          { question: 'What happens while it loads?', answer: 'Phase 0 — the shell with "Checking your course’s terms…". The prototype holds it (click to resolve); the product moves on when entitlement and the T&C version resolve.' },
          { question: 'If the submission fails?', answer: 'Phase 7b: banner at the top, everything kept, Try again. The leave confirmation still applies.' },
          { question: 'If the learner double-clicks Confirm?', answer: 'Phase 6 disables Confirm and every input on the first click; a second click reaches nothing.' },
          { question: 'When a name is empty but never touched?', answer: 'No error until the field is blurred or Confirm is pressed. Then its one inline error, and focus on the first such field.' },
          { question: 'When the text is too long?', answer: 'The body scrolls inside the modal (max-height is the window less the review bars); the title wraps. The three name fields are one column under 600px.' },
        ],
        edgeCases: [
          'The receipt’s time is the moment the document rendered, local time, written as "30 Nov 2026, 3:56 PM"; the phase-5 helper records the day only.',
          'Ticking the accuracy box with a required name empty leaves the modal at 4, Confirm secondary; pressing Confirm then shows the gap.',
          'The accuracy tick’s own error ("Tick to confirm your details") shows only after Confirm with every field filled and the box unticked — the field errors come first, in reading order.',
          'Focus is trapped in the modal (Tab wraps); it lands on the document at 1, the attestation at 2, Try again at 7b and Keep going on the leave confirmation. At 3 it stays on the attestation: a focus on the names would count as being in them.',
          'The scrim starts below the review and design bars and sits at z-index 55, so the bar controls still answer while the modal is open (the affidavit modal’s rule).',
        ],
        designSpec: {
          tokens: [
            { role: 'Title', token: '--font-heading-serif 20/28, --color-aff-house-ink' },
            { role: 'Body and labels', token: '--font-body 14px; labels 13px 600 on --color-aff-house-ink; helper 13px on --color-aff-hint' },
            { role: 'Document row', token: '--color-aff-house-row on --color-aff-line, the title in --color-aff-house-link 600, --radius-md' },
            { role: 'Receipt', token: '--color-aff-status / --color-aff-status-ink' },
            { role: 'Ticks', token: '18px, accent --color-aff-house-link; inert at 45% opacity' },
            { role: 'Fields', token: '40px, --color-aff-input-rule, --radius-md; error border --color-error-500, error text 12px --color-error-600' },
            { role: 'Primary', token: '--color-aff-cta, hover --color-aff-cta-hover, disabled --color-aff-disabled; secondary outlined in --color-aff-input-rule' },
            { role: 'Banner (7b)', token: '--color-error-100 on --color-error-300, ink --color-error-700' },
            { role: 'Success mark (7a)', token: '64px ring in --color-success-500, check in --color-success-600' },
            { role: 'Frame', token: '560 wide, --radius-xl, 30px padding, the affidavit modal’s shadow; scrim --color-aff-scrim' },
          ],
          responsive: ['Under 600px the name row and the City / State / ZIP row become one column; the modal is the width of the frame less 16px either side.'],
          sources: [
            'The doc: XCEL T&C Modal — Phases (Jillienne, 2026-11-30) — https://claude.ai/artifact/QCNcigD3v4qTXUSncdxfPg',
            'The final prototype is the source of truth: /dashboard-rebrand?demo=1&ff=tc-modal-phase:1 and the phase links above.',
            'src/components/e2e/TermsModalPhased.tsx, termsModalPhased.css, termsModalPhasedUtil.ts; the house style it follows in affidavitModalV2.css.',
          ],
        },
      },
      {
        id: 'tc-modal-address',
        order: 2,
        name: 'The home address — the same moment, for the states that print it',
        tabLabel: 'Home address',
        location:
          'The same component, addressMode "with-terms" or "before-you-begin" (the Design bar’s T&C address). The states are the doc’s: Colorado, Connecticut, Minnesota, Ohio and Florida with a document; Arkansas and Georgia without. The third case in the doc — the gate on My Certificates when the profile is still empty — is not drawn here.',
        summary:
          'Eight states print the learner’s home address on the certificate. The profile is the source of truth and nothing is asked twice: the address is collected at this gate, pre-filled where the profile has it. One block — Address line 1 (required), Address line 2 (optional), City · State (select, pre-selected from the course) · ZIP (numeric, 5 or ZIP+4) — with browser autocomplete on each field.',
        variants: [
          { name: 'With the terms', when: 'The state has a pre-course document and also prints the address: Colorado, Connecticut, Minnesota, Ohio, Florida.', detail: 'The address block is part of phase 4, under the names, pre-filled from the profile and editable; the accuracy tick covers it, and an edit to any field unticks it again. Helper at 4: "Check your name and address are correct, then confirm".', why: 'One moment, one tick: the learner vouches for the name and the address together, and is not asked for the address again at the certificate.' },
          { name: 'Before you begin', when: 'The state prints the address but has no document (Arkansas, Georgia), the certificate template carries needsAddress, and the profile’s address is incomplete.', detail: 'Title "Before you begin"; no banner; one sentence — "Your state and license type require a home address on your certificate… saved to your profile, so you won’t be asked again." The address block alone, State pre-selected from the course, no attestation and no accuracy tick. Phases 1–3 do not exist: it opens at 4, is Ready when the block is complete, then Submitting and Confirmed ("Address saved"). Not now closes it. Helper at 4: "Add your home address, then confirm".', action: 'Confirm saves to the profile; Not now closes.', why: 'The course is not blocked, because the certificate gate still catches an empty address at the end.' },
        ],
        ctas: [
          { name: 'Address line 1 / 2, City, State, ZIP', does: 'The home address as it will appear on the certificate. Line 2 optional; ZIP accepts 5 digits or ZIP+4; State is a select over the fifty states and DC.' },
          { name: 'Not now (Before you begin only)', does: 'Closes the modal without saving; the course opens. No confirm-to-leave, since nothing is blocked.' },
          { name: 'Confirm', does: 'With the terms: as the sequence. Before you begin: validates the block, focuses the first gap, or submits and shows "Address saved".' },
        ],
        statesMatrix: [
          { question: 'What if the profile already has a complete address?', answer: 'Before you begin does not open at all. With the terms shows it pre-filled under the names for the learner to vouch for.' },
          { question: 'What if the learner presses Not now?', answer: 'The course opens; the certificate gate on My Certificates asks again at the end (not drawn here). Whether the next course launch re-asks is open — see the decisions.' },
          { question: 'When Minnesota’s post-exam form already has Business and Mailing address blocks?', answer: 'The doc puts the home address as a third, headed block ahead of them, to be confirmed with compliance. Not drawn here.' },
        ],
        edgeCases: [
          'Before you begin pre-fills the names from the profile for the record but does not show them; only the address is on screen.',
          'An edit to any address field after the accuracy tick unticks it again, as a name edit does.',
        ],
        designSpec: {
          tokens: [{ role: 'Address row', token: 'City · State · ZIP on a 2fr 1.4fr 1fr grid, 12px gutter; one column under 600px' }],
          responsive: [],
          sources: ['The doc’s "Home address — the same moment, for states that print it" section, and Chi’s Certificate template fields ("Jill – addresses to collect").'],
        },
      },
    ],
    decisions: {
      items: [
        { question: 'Is the phase stored, or derived?', decision: 'Derived from what the learner has done — opened, attested, been into the names, ticked accuracy, submitted — and never stored. The Design bar’s control only seeds those facts; from any phase the modal can be walked forward, which is what makes the prototype an example rather than ten pictures.', status: 'Decided' },
        { question: 'Is Confirm pressable at phase 4?', decision: 'Yes, as a secondary button: pressing it validates everything, focuses the first unmet control and shows its inline error — the doc’s "On Confirm with gaps" rule, which has nowhere to apply if Confirm is disabled until Ready. At 1–3 it is disabled; at 5 it is primary. The doc’s diagram draws it inert at 4; this is the reconciliation, to be weighed.', status: 'Needs weigh-in', owner: 'Jill' },
        { question: 'What counts as "opened"?', decision: 'In the prototype, the document rendering over the modal (a click on the row), so the receipt records a real open with its time. A link that opens a new tab and hits a popup blocker would pass a learner through on no evidence — the doc’s first open question; the build should record a confirmed load, not a click.', status: 'Needs weigh-in', owner: 'Business' },
        { question: 'Does leaving at phase 2–5 persist anything?', decision: 'Open. The prototype starts clean at phase 1 on re-entry (the control re-opens it on whatever phase it names).', status: 'Needs weigh-in', owner: 'Business' },
        { question: 'Is the X allowed at all, given this blocks course access?', decision: 'Drawn as allowed at every phase before 6 (and at 7b), with a confirm-to-leave that says it returns the learner to the course list, per the doc. Whether it should exist is open.', status: 'Needs weigh-in', owner: 'Business' },
        { question: 'Can the learner correct a prefilled name that is wrong in the account?', decision: 'Drawn as editable, with the accuracy tick unticking itself on any edit. Whether an edit here writes back to the account or needs a support path is open.', status: 'Needs weigh-in', owner: 'Business' },
        { question: 'Does a new T&C version re-trigger the modal for learners already in the course?', decision: 'Open. The prototype has no notion of a version.', status: 'Needs weigh-in', owner: 'Business' },
        { question: 'Mobile: does the document open in-modal, in a new tab, or download?', decision: 'In-modal in the prototype, so phase 2 can depend on coming back. Open for the build.', status: 'Needs weigh-in', owner: 'Jill' },
        { question: 'Which helper line does phase 3 carry?', decision: 'The doc lists "Confirm you’ve read the terms" for 2–3 and "Check your name…" for 4. Once the tick is made and the names are on screen, the next action is the names, so the prototype says "Check your name is correct, then confirm" from 3. To be weighed.', status: 'Needs weigh-in', owner: 'Jill' },
        { question: 'Address: after Not now, do we re-ask on the next course launch, or wait for the certificate gate?', decision: 'Open. Re-asking every launch would nag; never re-asking means most learners meet it at the end, which the gate handles.', status: 'Needs weigh-in', owner: 'Business' },
        { question: 'Address: Minnesota’s post-exam form already has Business and Mailing blocks — is a third, home-address block wanted?', decision: 'Open; confirm with compliance. Not drawn here.', status: 'Needs weigh-in', owner: 'Business' },
        { question: 'One modal for the terms and the address, or two?', decision: 'One component, three modes, because the doc puts the address at the same moment and under the same accuracy tick. The "Before your certificate is issued" gate on My Certificates is a different surface and is not drawn.', status: 'Decided' },
      ],
    },
    designerNotes: [],
  },
}

export default feature
