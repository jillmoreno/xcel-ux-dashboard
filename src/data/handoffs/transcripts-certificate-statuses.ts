import type { PrototypeFeature } from '../prototypeFeatures'

/**
 * CERTIFICATES & TRANSCRIPTS — THE PRD STATUSES, 2026-11-25, Jillienne: the
 * page caught up to the Certificates and Transcripts PRD (Chi Wang, Atlas
 * Platform Space — https://colibrigroup.atlassian.net/wiki/spaces/ATLAS/pages/6424854531/;
 * §3a the table, §3b the certificate and its statuses) on a copy of the
 * 2026-11-19 page, `TranscriptsPanelV2`, behind `transcripts-certificate-statuses`.
 *
 * Six changes: three controls out of scope removed; the program text since
 * 2026-12-03, with the course reached from the sheet; a link to its
 * course; one empty state; five certificate statuses; the invented expiry rule
 * replaced with the states' own; Chi's sub-heading at the top in place of the
 * "not official" disclaimer.
 *
 * ⚠ FOUR OPEN QUESTIONS carried here on purpose, with their owners: what voids
 * a certificate and what the cell should say; "Learner Home" against the
 * `/courses/:id` route this prototype has; the address step's route; and every
 * invented figure in the demo rows. Empty beats invented.
 */
const feature: PrototypeFeature = {
  id: 'transcripts-certificate-statuses',
  title: 'Certificates & Transcript — the PRD statuses',
  kind: 'guided',
  status: 'ready',
  category: 'dev-handoff',
  devStatus: 'not-ready',
  surface: 'atlas',
  owner: 'Jill',
  lastUpdated: '2026-11-30T17:30:00Z',
  accent: 'blue',
  icon: 'grid',
  brands: ['xcel'],
  links: [
    {
      url: 'https://feat-transcripts-certificate-statuses--ux-design-xceldashboard.netlify.app/dashboard-rebrand?demo=1&section=transcripts&version=jill-atlas-main',
      label: 'Design — the branch build this handoff describes',
    },
  ],
  blurb:
    'The Certificates & Transcript page to the PRD: the pre-licensing history with a certificate status on every row, one empty state, expiry from each state’s own rule, and Chi’s sub-heading in place of the disclaimer.',
  tileBlurb:
    'Certificates & Transcript to the PRD: four certificate statuses from the states’ own expiry rules, Chi’s sub-heading, no search or filters.',
  pages: [
    {
      label: 'Certificates & Transcript — from the nav row',
      note: 'The page a developer builds from: the sub-heading, the count, the seven pre-licensing rows with every certificate status on screen at once. The program is text; the course is reached from the sheet, and the library’s two pre-licensing courses stand in behind it.',
      to: '/dashboard-rebrand?demo=1&section=certificates',
    },
    {
      label: 'Transcripts — from the profile dropdown',
      note: 'The same component under the account area’s address. The page is reached two ways and must be the same page both ways; this is the second way.',
      to: '/dashboard-rebrand?demo=1&section=transcripts',
    },
    {
      label: 'The pre-licensing transcript, printed',
      note: 'What Download Transcript opens (2026-12-01): the whole history with the PRD’s columns and each certificate’s status, in the print shell — a new tab that hands off to the browser’s Print and Save as PDF. The document behind the page’s name.',
      to: '/print/transcript/prelicensing',
    },
    {
      label: 'The page before the PRD — the control turned off',
      note: 'The 2026-11-19 page: the disclaimer, the search, the year filters, Download Transcript, the continuing-education rows, and a certificate cell with the invented five-month expiry. Kept so the two can be read side by side.',
      to: '/dashboard-rebrand?demo=1&section=certificates&ff=transcripts-certificate-statuses:off',
    },
  ],
  featureFlags: [
    { id: 'transcripts-certificate-statuses', label: 'Certificates & Transcript — the PRD statuses', note: 'On (2026-11-25): the page documented here. Off: the 2026-11-19 page, untouched, at both addresses.' },
    { id: 'atlas-certificates-transcripts-body', label: 'Certificates page shows the transcripts', note: 'On since 2026-11-19: the Certificates & Transcript row renders the transcript table as its body. Off restores the certificate cards, and this handoff’s page is then only under the profile dropdown’s Transcripts.' },
    { id: 'transcripts-empty-state', label: 'Certificates & Transcript — empty', note: 'A design-bar control (2026-12-01), off by default: on, the page draws its empty state in place of the count and the table, as a learner with no completions sees it. The page shows the empty state on its own when the list is empty; the toggle is for reviewing it without emptying the demo rows.' },
    { id: 'atlas-header-nav-borderless', label: 'Top nav: pills without an outline', note: 'On (2026-12-01): Home and My Courses in the header draw without their 1px outline; icon, label, hover tint and the current page’s fill stay. Off: the outlined pills of 2026-11-19. A header change made while this page was in review, kept on its own control.' },
    { id: 'atlas-phone-menu-desktop-items', label: 'Phone menu: the desktop’s items', note: 'On (2026-12-01): the phone’s three-bar menu lists what the desktop lists — Home, My Courses, Profile, Notifications, Certificates & Transcript, My Purchases, Logout. Off: the earlier menu with My Certificates and the three information pages. A header change made while this page was in review, kept on its own control.' },
    { id: 'atlas-account-nav-page-title', label: 'Profile pages: nav titled by the page', note: 'On (2026-11-30): under the profile dropdown’s address the left nav is headed by the page’s own name — "Certificates & Transcript" — with no rule beside it and no title in the body. Off: "My Account" over the rows, a rule, and the title in the body. Every page the dropdown reaches shares this nav. Its title starts where the section header puts My Courses’ title — the nav’s left inset follows the window so the two line up — and the section pages’ path crumb, "Home / Certificates & Transcript", sits over it (2026-12-01).' },
  ],
  devHandoff: {
    flagsNote:
      'Six controls. The first picks this page or the one before it; the second is the earlier decision that made the Certificates row a transcript table at all; one is on the design bar — whether the page draws its empty state, to preview it; and three are shared Atlas decisions the page sits inside (the header’s pills, the phone menu, the titled account nav). Three design-bar controls were retired on 2026-12-02 with their choices made: the row opens a plain sheet (the sheet with the certificate rendering is on the Archive), Status and Certificate are two columns (the one-column cells are on the Archive), and Download Transcript always shows.',
    intro:
      'One page, reached two ways, with six changes against the PRD. The search, the year filters and Download Transcript are gone — the PRD lists search and export under "Later or elsewhere" — and the count stays, because with the filters gone it is the only thing that says how much history there is. Before the first completion the page says what will appear here and links to My Courses. The Status column carries one of four words — Valid, Expired, Action Required, None Issued — derived from the state’s own rule and the fixture’s day, never stored; the program is text, and the course is reached from the sheet. The expiry comes from the nineteen regulated states’ terms in the PRD, not a flat five months. And Chi’s sub-heading sits under the title where the "not official" disclaimer stood.',
    components: [],
    uiComponents: [
      {
        id: 'transcripts-prd-page',
        order: 1,
        name: 'The page — sub-heading, count, table, empty state',
        tabLabel: 'The page',
        location:
          'src/components/account/TranscriptsPanelV2.tsx, a copy of TranscriptsPanel.tsx (the 2026-11-19 page, never edited). The flag transcripts-certificate-statuses chooses between them at both call sites in src/components/layout/PlatformShell.tsx: CertificatesOrTranscripts (?section=certificates) and TranscriptsSection (?section=transcripts). The rows are prelicensingTranscriptsFor in src/data/transcriptFixtures.ts.',
        summary:
          'Chi’s sub-heading under the shell’s "Certificates & Transcript" title, then "Showing N Results", then the table: Program · License Line · State · Hours · Completed · Final Score · Certificate, sortable on every column but the last, newest completion first. Each column sizes to its widest content with 24px after it; Program holds 240 and wraps; the Certificate cell holds at least 200 and wraps inside 300, so its sentences and the program names share the width rather than one crushing the other. The rows are the learner’s pre-licensing history — the PRD is pre-licensing only; continuing education, prep review and livestream exam review are out of its scope and stay on the page before this one.',
        variants: [
          { name: 'Default', when: 'The learner has at least one completion.', detail: 'The sub-heading, the count and the table. No search box, no filter pills, no Download Transcript, no disclaimer.', why: 'Three controls the PRD puts later or elsewhere were taking the top of a page whose job on 12 January is the table and the certificate.' },
          { name: 'Phone', when: 'The design bar’s Breakpoint at Mobile, or a live window no wider than 640.', detail: 'The table becomes a card list, one card per completion, in the table’s own order: the program with the chevron beside it (text, not a link, since 2026-12-03), then "Life & Health · Ohio · 40 hrs", then "Completed 12/4/2025 · 88%", then the status and its date on one line — "Valid · Until 6/2/2026 · 22 days" — then View Certificate on the next line, at the card’s bottom right, and nothing there where there is no certificate. The card is the target and opens the same sheet, which takes the phone’s width. The sub-heading, the count and Download Transcript stay above the list. Under the profile dropdown’s address the account nav’s crumb and title go across the top and its list goes — the three-bar menu carries the same pages — so the body has the width.', why: 'A learner at an exam site is on a phone, and the 925-wide table put the Certificate column — the one thing she came for — last in a sideways scroll. The card reads in the table’s order, so the two layouts say the same thing in the same sequence, and the one action sits where a thumb ends: bottom right.' },
          { name: 'Empty', when: 'No completions yet — or the design bar’s "Certificates & Transcript — empty" toggle is on.', detail: 'My Courses’ no-courses card by value (2026-11-19): the Secondary 100 card at the page’s corners, 850 wide, the certificate glyph in a Primary 100 circle, the serif headline "Looks like you haven’t completed any courses yet, / your certificates and transcript will appear here." and Go to My Courses as Home’s primary button. The sub-heading stays above it; the count and the table do not draw. Copy is a draft. One emptiness only: the "no results" case went with the search and the filters.', why: 'A page with nothing on it needs to say what will be there and where to go to earn it; a second empty state for a search that no longer exists would be a message with no cause.' },
        ],
        ctas: [
          { name: 'The program name', does: 'Opens Home with that course active — what a My Courses card does: Home on ?atlasCourse= with the course’s title, cover, date and progress, and the demo bar’s Progress and Expires set to the nearest presets on the way (decided 2026-12-01: "clicking on this will activate the course in the Atlas home"; the course’s own page before that). Every row links: the demo rows point at the library’s two pre-licensing courses, so an Ohio or Georgia row activates a Florida course — a build links each row to its own. A row with no course would draw as text, never as a dead link.' },
          { name: 'A column heading', does: 'Sorts the table on that column; pressing it again reverses the sort. Certificate is not sortable.' },
          { name: 'Go to My Courses (empty state only)', does: 'Opens the shell’s own My Courses page (?section=courses), the rest of the query kept. Not the product route /my-learning/courses: the shell blocks that from inside the rebrand with a toast, which is the dead end View Certificate hit on the My Courses card.' },
        ],
        statesMatrix: [
          { question: 'What happens when there is no data yet?', answer: 'The empty state, with the My Courses button. The demo rows never produce it; the state is reached only with an empty list, which is how a new learner arrives.' },
          { question: 'While it loads? If it fails?', answer: 'Not designed. The prototype reads a fixture synchronously; a build reading an API needs a loading row and an error row, neither drawn here.' },
          { question: 'When the text is too long?', answer: 'Program wraps inside its 260; the Certificate cell wraps inside its 300. Every other column is one line and takes its width from its content.' },
          { question: 'Where did the search, the filters and Download Transcript go?', answer: 'Off this page, kept on the page before it and in the print route. The PRD lists search and export under "Later or elsewhere". The export sheet, the print page and the four data helpers they read stay in the code untouched — see the Archive.' },
        ],
        edgeCases: [
          'A row whose course is not in the library would draw the program as plain text; nothing on the row would suggest a link that is not there. Every demo row has one since 2026-12-01.',
          'The hours shown are the state-approved hours for the licence line where the record carries them, else the course’s own hours.',
          'The count reads "Showing 1 Result" at one, as the earlier page did.',
        ],
        designSpec: {
          tokens: [
            { role: 'Sub-heading', token: '--font-body · 16px over 28 · --color-text-primary' },
            { role: 'Count', token: '--font-body · 14px over 22 · --color-text-secondary' },
            { role: 'Program link', token: '--color-primary-500, 600 weight, no underline' },
            { role: 'Table card, header and cells', token: 'the account tables’ own (atlasAccountTableStyles) — the 1px rule all round, the column titles on the header’s bottom line' },
            { role: 'Empty state', token: 'Card --color-secondary-100 at --atlas-card-radius (20); glyph --color-primary-500 on --color-primary-100; headline --font-heading-serif 24/30 in --color-compass-page-heading; the button cre-compass-btn-primary (Home’s Begin Course)' },
          ],
          responsive: [
            'The table is as wide as its columns and never wider than the page at desktop widths; Program holds 240 and the Certificate cell at least 200. Nothing below the desktop has been laid out for this page.',
          ],
          sources: [
            'The final prototype is the source of truth: /dashboard-rebrand?demo=1&section=certificates.',
            'The Certificates and Transcripts PRD (Chi Wang), §3a — https://colibrigroup.atlassian.net/wiki/spaces/ATLAS/pages/6424854531/.',
            'src/components/account/TranscriptsPanelV2.tsx and src/data/transcriptFixtures.ts.',
          ],
        },
      },
      {
        id: 'transcripts-certificate-cell',
        order: 2,
        name: 'The Certificate Status and Certificate columns — six statuses',
        tabLabel: 'Status, Certificate',
        location:
          'StatusCell, CertificateLinkCell and ViewCertificateLink in src/components/account/TranscriptsPanelV2.tsx (CertificateCell draws the two one-column modes). The status is certificateStatus(row, today) in src/data/transcriptFixtures.ts, reading the state’s rule from src/data/stateCertificateRules.ts and the day from FIXTURE_TODAY.',
        summary:
          'Two columns, four statuses, derived and never stored: Valid, Expired, Action Required, None Issued (2026-12-03, Chi’s changes table). Voided went on 2026-12-02 and Not required on 2026-12-03, both on the Archive; an unregulated state is None Issued, and Action Required covers any step she still owes rather than the home address alone. Status carries the word with its glyph in the row’s ink, over the date as small text where there is one; Certificate carries the "View Certificate" link where a document exists — Valid and Expired, and nothing else. The sheet carries every action. The valid-until day is the Status cell’s small text rather than the PRD’s separate column; that is a deliberate divergence from §3a field 8, logged in the questions. The expiry is the state’s own term from the PRD’s table — nineteen regulated states, each with its term counted from completion; any other state is unregulated.',
        variants: [
          { name: 'Valid', when: 'A regulated state, on or before the valid-until day — or a state whose certificate never expires.', detail: 'Status: "Valid" with the circled check, in green (the success ink), over "Until 6/2/2026" — or "No Expiration" for Minnesota, New Jersey and New York. ("Ready" held the word on 2026-12-02 alone; "Valid" is Chi’s changes-table word, before and after.) Inside the last 30 days the date carries a relative cue after it: "Until 6/2/2026 · 22 days", "1 day", "Expires today"; nothing otherwise. Certificate: the "View Certificate" link. The sheet’s Status fact says the same.', action: 'Open the certificate’s print view in a new tab.', why: 'The date is the one thing a learner checks before an exam appointment; it is the status, so it leads, and the link sits under the thing it opens.' },
          { name: 'Expired', when: 'The day after the valid-until day.', detail: 'Status: "Expired" with the calendar-exclamation glyph, over "4/18/2026". Certificate: the "View Certificate" link, since it is hers to keep. The retake is said in the sheet, in its box.', action: 'Open the print view; retake from the sheet.', why: 'Expiry is the one recurring learner problem the research found, and under the link-first cell it was the least visible status in the column — grey small text under a blue link. An expired certificate is still hers to keep, so the link stays; what she can do next belongs with the sheet’s one action.' },
          { name: 'None Issued (an unregulated state)', when: 'A state outside the PRD’s nineteen — one of the thirty-three unregulated ones. Texas is the demo row.', detail: 'Status: "None Issued" with the document-and-x glyph, in the row’s ink. Certificate: empty — there is no document. The sheet says "[State] doesn’t issue a certificate for this program, so there is nothing to download. Your completion is the record, and it is on this page for good.", and offers the course link alone. ⚠ This reverses 2026-12-01: the row read "Ready · No Expiration" in green with a link to a certificate of completion until 2026-12-03 (Archive row transcripts-not-required-status). It is PRD §3b’s own reading restored — "her state doesn’t require one — this row is her record".', why: 'Chi’s changes table removed "Valid, state has no rule" everywhere and put the unregulated state on None Issued. A state that does not regulate the licence issues no certificate, so offering one and calling it valid said something the product could not back.' },
          { name: 'Action Required', when: 'A step still stands between her and the certificate: an unsigned affidavit in any state, or no home address on file in Arkansas, Colorado, Connecticut, Florida or Georgia. Georgia is the demo row.', detail: 'Status: "Action Required" with the triangle, in amber (the warning box’s ink), and no sub line (2026-12-03 — it read "Add home address" under the word until then, which named one step when the status covers several). Certificate: empty — there is nothing to view until the step is done. The sheet’s amber box takes it: "[State] needs one more step from you before we can release your certificate." with Complete Missing Step inside.', action: 'Open the sheet; Complete Missing Step there.', why: 'Chi’s changes table widened this from the home address alone — "including almost-done courses". Which step it is belongs to the sheet; the row says only that one is owed, so the column scans as four words and not as a list of errands.' },
          { name: 'None Issued', when: 'The row says no certificate was issued.', detail: 'Status: a dash — the row has no certificate status beyond the record. Certificate: "None Issued" with the document-and-x glyph, as text, no link — a draft; what leads here is undefined. See the questions. The sheet’s facts add a Certificate row reading the same.', why: 'A completion with no certificate behind it must read differently from one whose certificate is owed, so the two cannot be confused in a scan.' },
        ],
        ctas: [
          { name: 'View Certificate (Valid, Expired) — the Certificate column', does: 'Opens the certificate’s print view in a new tab — /print/certificate/{rowId} — and raises the green toast; stops its click so the row’s sheet does not open with it. The sheet’s own controls are on the Row sheet component.' },
        ],
        statesMatrix: [
          { question: 'Which day decides Expired?', answer: 'The day after the valid-until day, by calendar date — the PRD’s Pacific Time is the boundary, and a date with no clock cannot land on the wrong side of it. On the valid-until day itself the certificate is still Valid.' },
          { question: 'Where does the expiry term come from?', answer: 'The PRD §3a table, verbatim, in stateCertificateRules.ts: Arkansas 2 years, California 3, Colorado 1, Connecticut 1, Florida 4, Georgia 1, Illinois 1, Indiana 6 months, Kentucky 1 year, Michigan 1, Minnesota none, Mississippi 1, Nevada 2, New Jersey none, New York none, Ohio 180 days, Oregon 1 year, West Virginia 6 months, Wisconsin 1 year. Counted from completion; the PRD allows completion or issue, which are one date for us.' },
          { question: 'When does the countdown show?', answer: 'Only inside the last 30 days of a Valid certificate with an expiry — "· 22 days" after the date, "1 day", "Expires today" on the day. Thirty-one days out, the date alone. Never on a no-expiry state, an unregulated state, or an expired row. Whole calendar days, by the same fixture day as the status. The 30 is invented; the handoff lists it with the figures.' },
          { question: 'Ohio: 180 days or six months?', answer: '180 days, counted exactly — they differ by up to four days and a regulator counting days will not round. Pinned in a test, with the no-expiry states and the day-after flip.' },
          { question: 'How does the page know the clock?', answer: 'It does not. certificateStatus reads FIXTURE_TODAY, the day every dated surface in the prototype reads; the Demo bar’s day control moves them all together. new Date() would desynchronise this page from the course cards beside it.' },
          { question: 'Who has a home address on file?', answer: 'In the demo, the row says: a per-row switch, read only in the five states. In a build it is a learner-level fact from the profile, not a transcript field — see the questions.' },
        ],
        edgeCases: [
          'A no-expiry state is Valid for ever; an unregulated state is None Issued for ever, whatever the dates.',
          'A month-term that lands on a day the later month lacks clamps to that month’s last day: 31 August plus six months is 28 February.',
          'The Ohio pair is PRD §3a field 3 in miniature — one course, two licence lines (Life, Health), two rows, two completion dates, and two different statuses on the demo day.',
        ],
        designSpec: {
          tokens: [
            { role: 'The Status word (Expired)', token: 'the cell’s own ink, regular weight, 13, the calendar-exclamation glyph at 14 before it' },
            { role: 'Valid, with its circled check (a regulated state in term, a no-expiry state)', token: '--color-success-600 — 6.5:1 on white, where the success ramp’s 500 sits at the 4.5 line; the date under it stays in the cell’s ink' },
            { role: 'Action Required, with its triangle', token: '--color-warning-700 — the sheet’s amber box’s ink, which passes contrast on white where the warning tone’s 500 does not; the small text under it stays in the cell’s ink' },
            { role: 'The small text under it (Until 6/2/2026 · 22 days, No Expiration, the date, Add home address)', token: 'the cell’s own ink, 11/16' },
            { role: 'View Certificate — the Certificate column', token: '--color-primary-500, 600 weight, 13, the certificate glyph at 14 (cre-transcript-link: darker and underlined on hover)' },
            { role: 'None Issued — the Certificate column', token: 'the cell’s own ink, regular weight, the document-and-x glyph at 14' },
            { role: 'The dash for a status-less row', token: '--color-text-secondary' },
          ],
          responsive: ['Status sizes to its longest line, Certificate to the link; the table ends on the link with the first cell’s 20. On the phone the status and its date share one line, and the link is the card’s last line, at its bottom right.'],
          sources: [
            'The final prototype is the source of truth: /dashboard-rebrand?demo=1&section=certificates — every status on screen at once.',
            'The Certificates and Transcripts PRD (Chi Wang), §3b.',
            'src/components/account/TranscriptsPanelV2.tsx (CertificateCell), src/data/transcriptFixtures.ts (certificateStatus) and src/data/stateCertificateRules.ts.',
          ],
        },
      },
      {
        id: 'transcripts-row-sheet',
        order: 3,
        name: 'The row’s sheet — the My Purchases pattern',
        tabLabel: 'Row sheet',
        location:
          'CertificateSheetBody in src/components/account/TranscriptsPanelV2.tsx, opened by the row; the row’s hover, accent and focus ring are the ledger’s .cre-gift-table-row in src/styles/tokens.css; the sheet is src/components/ui/Sheet.tsx at 480. The certificate rendering the design bar once offered above the facts is retired (2026-12-02) — Archive row transcripts-sheet-certificate-rendering.',
        summary:
          'The whole row is the target, as an order is on My Purchases: pointer, a light wash and a 3px blue accent on hover, a focus ring and Enter or Space from the keyboard, and a trailing chevron column with no header. The Certificate cell carries a "View Certificate" link where a document exists — Valid and Expired — and is empty otherwise; the Status cell carries the word with its glyph and the date under it ("Until 10/4/2028", "Expired 12/20/2025", "No Expiration"), including "Action Required" (the triangle, no sub line) and "None Issued" (a document with an x). The sheet: Close top left, the program as the title, "Life & Health · Georgia · Completed 3/2/2026" under it, a rule, then the record’s six facts as label-and-value rows, the status in a sentence that names the state’s own rule ("Florida certificates are valid 4 years from completion, so this one is good until 10/4/2028"), and a footer with the status’s action and the course link. ⚠ The program is not a link (2026-12-03) — it was, in the same blue as View Certificate and stopping its own click, from 2026-11-30; the sheet’s "Open the course" carries that behaviour now (Archive row transcripts-program-row-link).',
        variants: [
          { name: 'Valid', when: 'The row’s certificate is Valid.', detail: 'Download Certificate as the one button; "Open the course ›" as a text link under the status where the course is in the library.', action: 'Download; open the course.' },
          { name: 'Expired', when: 'The row’s certificate is Expired.', detail: 'A neutral box under the facts — the calendar mark, "Certificate expired 4/18/2026", the state’s term and "Retake the course to sit the exam", and Retake the Course as a secondary button outlined in the box’s tone where the course is in the library — then Download Certificate in the footer as the sheet’s one primary, since she can still keep it.', action: 'Download; retake.', why: 'The one thing standing between her and a valid certificate is the retake, and the course sheet already says a thing like that in a box with the action inside it; the two sheets should say it the same way.' },
          { name: 'None Issued (an unregulated state)', when: 'A state outside the PRD’s nineteen; the row reads None Issued.', detail: 'No footer and no certificate (2026-12-03): the sentence says the state does not issue one for this program and that the completion is the record, with the course link under it. It offered Download Certificate for a certificate of completion until then.', action: 'Open the course.' },
          { name: 'Action Required', when: 'A step still stands between her and the certificate — an unsigned affidavit, or no address on file in one of the five home-address states.', detail: 'An amber box under the facts — the triangle, "Action Required", "Georgia needs one more step from you before we can release your certificate.", and Complete Missing Step outlined in the tone inside it. No footer: the box carries the action. The title read "Home address required" and the button "Add Home Address" until 2026-12-03.', action: 'Complete the missing step.', why: 'An action standing between her and the certificate reads as a notice with its remedy, the course sheet’s pattern for a deadline and its extension; a footer button alone would not say why.' },
          { name: 'None Issued', when: 'The row is marked as having no certificate issued.', detail: '"No certificate was issued for this completion." and no footer — a draft; what leads here is not defined. The row reads "None Issued" with a document-and-x glyph, as Action Required is drawn.' },
        ],
        ctas: [
          { name: 'The row', does: 'Opens the sheet for that completion. Enter and Space do the same from the keyboard; Escape and the backdrop close it.' },
          { name: 'View Certificate (Valid, Expired)', does: 'Opens the certificate’s print view in a new tab — /print/certificate/{rowId}, the transcript print route’s pattern: the certificate rendered from the record in a chromeless page that hands off to the browser’s Print and Save as PDF. A stand-in for the PDF until there is one. Stops its click, so the row’s sheet does not open with it, and raises a green success toast — “Certificate opened in a new tab” over “Your certificate opens as a PDF in a new tab. Save or print it from there.” (2026-12-01). The shell’s link guard lets /print/ paths through for it.' },
          { name: 'Close', does: 'Closes the sheet and returns focus to the row.' },
          { name: 'Download Certificate (Valid, Expired)', does: 'Opens the certificate’s print view in a new tab — the same /print/certificate/{rowId} as View Certificate, window.open with noopener — and raises the same green toast (2026-12-01, Jillienne: "have Download Certificate do the same"). The print page’s Save as PDF is the download until there is a certificate document.' },
          { name: 'Complete Missing Step (in the Action Required box)', does: 'Opens whichever modals she needs (2026-12-03, Chi’s changes table) — the Add Address modal built with the Terms and Conditions work on feat/tc-modal-phases for the address step, and the affidavit flow for the other. Drawn, not wired: it logs the step `missingCertificateStep` returns. It was "Add Home Address" and opened the address modal alone until 2026-12-03.' },
          { name: 'Retake the Course (in the Expired box)', does: 'Opens Home with the course active, as the program name does; the box has no button on a row with no course. Secondary — outlined in the box’s tone — so the footer’s Download Certificate stays the sheet’s one primary (2026-12-01).' },
          { name: 'Open the course ›', does: 'A text link under the status that opens Home with the course active — the only way to the course since the program stopped being a link (2026-12-03); absent on a row with no course, and on an Expired row the box’s Retake the Course stands in for it. A link, not a button: the footer holds one primary button or nothing.' },
        ],
        statesMatrix: [
          { question: 'Is the program a link on a row that opens a sheet?', answer: 'No, since 2026-12-03 (Chi’s changes table: "Not a link on the row"). It was one from 2026-11-30 — in View Certificate’s blue, stopping its own click so the sheet stayed shut — after a few hours as text that morning on exactly the thought the change has now settled: a link inside a clickable row is two targets in one place. The sheet’s "Open the course" carries it. Archive row transcripts-program-row-link.' },
          { question: 'Does every status open a sheet?', answer: 'Yes, as every order does. None Issued opens a sheet with the facts and the sentence and no primary action, so a learner can still read why.' },
          { question: 'Is the certificate shown in the sheet?', answer: 'No. A rendering of it sat above the facts as the design bar’s third choice from 2026-11-30 — a paper card drawn from the record, on Valid and Expired only — and was retired on 2026-12-02 (Archive row transcripts-sheet-certificate-rendering). Chi’s changes table asks for the same thing on 2026-12-03 ("Certificate picture · Slide-out panel · Remove"), so this needed no further change. The sheet carries the facts and the sentence; the picture lives on the print view, which is what View and Download open.' },
        ],
        edgeCases: [
          'A screen reader hears the chevron column as "Open details"; the row keeps its table role (no role="button"), so table navigation still works.',
          'The sheet is portalled to the document body, so it carries the account pages’ action-colour class itself, as the receipt sheet does.',
        ],
        designSpec: {
          tokens: [
            { role: 'Row hover wash', token: '--color-neutral-75' },
            { role: 'Row accent', token: '--color-primary-300, 3px inset at the row’s left' },
            { role: 'Row focus ring', token: '--color-primary-500, 2px, inset' },
            { role: 'Chevron', token: '--color-neutral-600 (ChevronRight, 14)' },
            { role: 'Every other word in the row', token: '--color-text-primary — the account tables’ shared cell ink since 2026-11-30; the admin slate before. My Purchases and Notifications took it too.' },
            { role: 'The program, where it links', token: '--color-primary-500, 600 — the same as View Certificate' },
            { role: 'A link on hover', token: '--color-primary-700 — one step darker, the weight and size unchanged' },
            { role: 'Action Required and None Issued — their glyphs', token: 'TriangleExclamation and a hand-drawn document-with-an-x at 14, in the row’s ink' },
            { role: 'Sheet title', token: '--font-heading · 22px over 28 · 600' },
            { role: 'Sheet subtitle, fact labels', token: '--font-body · --color-text-secondary' },
            { role: 'Fact values', token: '--font-body · 14px · 600 · --color-text-primary' },
            { role: 'Footer', token: '--color-neutral-light; the buttons 52 tall at 16px' },
          ],
          responsive: ['The sheet is 480 wide from the right edge; inside the phone frame it takes the frame’s width as every sheet does.'],
          sources: [
            'The final prototype is the source of truth: /dashboard-rebrand?demo=1&section=transcripts — open any row.',
            'src/components/account/TranscriptsPanelV2.tsx (CertificateSheetBody); the pattern it mirrors is src/components/account/purchases/PurchasesLedgerPanel.tsx.',
          ],
        },
      },
    ],
    decisions: {
      items: [
        {
          question: 'Does a row open a sheet, as an order does on My Purchases?',
          decision:
            'Yes — explored on 2026-11-30, the default on this branch, and since 2026-12-01 the only row: the inline row kept on the design bar for comparison was retired (Jillienne: "remove this option") and is on the Archive as transcripts-row-inline-actions. The whole row is the target with the ledger’s hover, accent, focus ring and chevron; the Certificate cell shows the status only and the sheet carries every action (Jillienne: "Sheet carries every action, row = status only"); the course link sits in the sheet as well (Jillienne: "Move into the sheet"), and since later that day the program is a link on the row too, in the link’s blue ("The program should be a link like the view certificate").',
          status: 'Decided',
        },
        {
          question: 'Which button does the sheet’s footer carry per status?',
          decision:
            'One primary button, or none (2026-11-30, Jillienne: "should only show a primary button. Download Certificate if that option is available"): Download Certificate on Valid and Expired; no footer otherwise. An action that stands between her and the certificate — the address, the retake — is said in a box under the facts with the action inside it, the course sheet’s deadline-box pattern (Jillienne, the same day: "a similar message like the Purchase Extension of the course sheet"). The course is a text link under the status, never a second button.',
          status: 'Decided',
        },
        {
          question: 'Is the word "Valid" or "Ready"?',
          decision:
            '"Valid" (2026-12-03, Chi’s changes table: "Keep Valid, Expired, Action Required, None Issued"), reversing the day-old rename. The row reads "Valid" over the date; the sheet’s fact and the print read "Valid · Until 6/2/2026 · 22 days" or "Valid · No Expiration" — the second word dropped with the rename, since "Valid · Valid until" said it twice. The word went Valid (2026-12-01) → Ready (2026-12-02, Jillienne, with the PRD’s status table: "Change Valid to Ready") → Valid, and Jillienne confirmed the changes table wins on 2026-12-03.',
          status: 'Decided',
        },
        {
          question: 'Does an unregulated state read "Not required"?',
          decision:
            'No — it reads None Issued (2026-12-03, Chi’s changes table: "Remove Voided and “Valid, state has no rule” everywhere", with the status key putting None Issued on "Unregulated state"). No status word, no link, no certificate of completion: the sheet says the state does not issue one and that the completion is the record. ⚠ This reverses 2026-12-01, when it read Valid — the same green word and check as a no-expiry state (Jillienne, with Texas selected: "Not required should not be a status - change to Valid") — and it re-opens the audit’s fifth finding from the other side: Texas no longer reads as New York because it no longer claims a certificate, rather than because it shares New York’s word. It read "Not required" with the circled i before that. The `not-required` status value is on the Archive as transcripts-not-required-status.',
          status: 'Decided',
        },
        {
          question: 'What does Action Required cover — the home address alone?',
          decision:
            'Any step she still owes (2026-12-03, Chi’s changes table: "Use it when she has a step left before her certificate (e.g. signing a missing affidavit or adding her home address), including almost-done courses"). `missingCertificateStep` returns ‘affidavit’ or ‘home-address’, the affidavit first; the row shows the word with no sub line, and the sheet’s box says "[State] needs one more step from you before we can release your certificate." with Complete Missing Step, which opens whichever modals she needs. It was the five home-address states alone, with "Add home address" under the word and an Add Home Address button, until this change.',
          status: 'Decided',
        },
        {
          question: 'Does "including almost-done courses" put an unfinished course on this page?',
          decision:
            'No — a course still in progress stays on My Courses, where its progress already shows (2026-12-03, Jillienne: "not recommended by UX, this can be found in the My Courses page, not here"). Action Required on this page therefore always means a completed course with a step outstanding, and "almost-done" in the changes table describes owing that step rather than the course’s progress — which is what this branch built. The alternative was the page gaining a row before completion — a course at 99% awaiting its affidavit, the state the Home card now draws (feat/atlas-affidavit-stages, 2026-12-02) — and that would change what a transcript is: `TranscriptRecord.completedDate` is required, and the hours, score and completion date a row carries have no value until the course is finished. Two pages would then both answer "what do I still owe?", and the one with the progress bar on it is the better answer.',
          status: 'Decided',
        },
        {
          question: 'Where does Retake the Course go?',
          decision:
            'To Magento, deep linked to the same course to buy again (2026-12-03, Chi’s changes table) — an external anchor in a new tab, not `/courses/:id`. ⚠ The base URL is a placeholder: `MAGENTO_STORE_URL` in `src/data/transcriptFixtures.ts` reads https://REPLACE-ME.magento.example.com and the path shape under it is a guess at Magento’s default catalog route. There is no Magento base URL anywhere in this repo and none came with the change. The deep link’s key is real — the row’s own `courseId` — so filling in the two constants is the whole job. 2026-12-03, Jillienne: development links the correct Magento address per course, so the placeholder stands in the prototype and the real address is a build-time job rather than a design question.',
          status: 'Decided',
        },
        {
          question: 'What do View Certificate and Download Certificate open?',
          decision:
            'The existing print route, `/print/certificate/{rowId}`, in a new tab (2026-12-03, Jillienne). The changes table asks for "the state’s PDF"; there are no per-state certificate PDFs in this repo, and the print page — the certificate rendered from the record, handing off to the browser’s Save as PDF — is the nearest real document without inventing one. Decided over adding placeholder PDFs under `public/`, which would have put invented state forms in front of a reviewer. Unchanged in behaviour from 2026-12-01; what changed is WHICH statuses offer it — Valid and Expired only, since an unregulated state no longer has a certificate of completion.',
          status: 'Decided',
        },
        {
          question: 'Does the certificate the new tab opens say it is not a real one?',
          decision:
            'Yes, across the paper: "This is for demo purposes", diagonal, in the primary ramp at 16% (2026-12-03, Jillienne). The page it opens is a rendering built from the record, not a state’s form, and it carries a learner’s name, a seal and a valid-until date — everything a screenshot needs to be taken for the document itself. The mark is on `CertificatePrintPage` and not inside `CertificatePreview`, so the component stays a clean rendering for anything that shows it later, and it is set to print rather than drop out of a saved PDF. It comes off with the first real certificate document.',
          status: 'Decided',
        },
        {
          question: 'Is Ohio one row or two?',
          decision:
            'One (2026-12-03, Chi’s changes table: "ONE row: one program, one combined certificate · License line: Life & Health · Don’t split into Life and Health rows"), reversing the PRD §3a field 3 reading that a course covering two licence lines is two rows. `t-xcel-pl-oh-lh` carries the Life row’s facts — completed 12/4/2025, 88%, the 22-day countdown — with the two lines’ hours added (40) and the combined line. ⚠ The hours and the score are a judgement on invented data: 20 + 20 is what one combined certificate is worth, and 88 is the surviving row’s; neither was given. The Ohio Health row was the page’s only Expired state, so Indiana took it — its `certificateIssued: false` came off, and six months from 6/20/2025 expires it without a switch. Archive row transcripts-ohio-split-rows.',
          status: 'Decided',
        },
        {
          question: 'What goes on the transcript PDF?',
          decision:
            'The XCEL logo at the very top and a generation line at the very bottom (2026-12-03, Chi’s changes table). The logo is the brand’s own lockup through `<Logo />`, which reads the active brand from `AccountContext`, passed as `PrintDocumentShell`’s new optional `brandMark` — opt-in, so the certificate print and the Study Calendar, which share that shell, do not quietly gain one. The line reads "This transcript was generated on 12/3/2026 at 2:15 pm PT". ⚠ Real wall-clock time, deliberately: `FIXTURE_TODAY` governs what the rows SAY, so the Demo bar’s day control cannot move a status out from under them, but when the sheet was printed is a fact about the printing, and a frozen stamp would be a lie on a document a learner keeps. PT is read through `Intl` with America/Los_Angeles, so the zone named in the line is the zone used.',
          status: 'Decided',
        },
        {
          question: 'Does the sheet show the certificate itself?',
          decision:
            'No — the plain sheet (2026-12-02, Jillienne: "decision is open a sheet, do NOT show certificate. Retire this flag"). The rendering above the facts, built 2026-11-30 as the design bar’s third choice, is on the Archive as transcripts-sheet-certificate-rendering. `CertificatePreview.tsx` itself stays wired — it is what `/print/certificate/{rowId}` draws; only the sheet stopped showing it. Chi’s changes table repeated the instruction on 2026-12-03 and found it already done.',
          status: 'Decided',
        },
        {
          question: 'A copy of the page, or a conditional inside it?',
          decision:
            'A copy, TranscriptsPanelV2, with the flag choosing at both call sites. The 2026-11-19 layout is someone else’s work in progress, and a conditional inside that file is how two designers collide. The original is untouched and is what the flag’s off position draws.',
          status: 'Decided',
        },
        {
          question: 'Do the search, the year filters and Download Transcript stay?',
          decision:
            'No. The PRD lists search and export under "Later or elsewhere" for 12 January, and the year filters went with them. The count stays above the table. The print route, the export sheet and the data helpers they read stay in the code, unlinked from this page — unwiring is not deleting. Archive row transcripts-search-filters-export.',
          status: 'Decided',
        },
        {
          question: 'Does Valid until get its own column, as PRD §3a field 8 draws it?',
          decision:
            'No — it stays inside the Certificate cell, after the icon, as the page drew it on 2026-11-19. A deliberate divergence from the PRD, logged here so nobody reads it as an oversight: one cell says the status and its date in one place, and the table keeps its seven columns.',
          status: 'Decided',
        },
        {
          question: 'Where does the expiry come from?',
          decision:
            'From the states’ own rules — the nineteen regulated states and their terms in the PRD §3a table, in src/data/stateCertificateRules.ts. The flat five months and the three hard-coded no-expiry ids on the earlier page were invented and are gone from this one.',
          status: 'Decided',
        },
        {
          question: 'Does the "not official" disclaimer stay, reworded?',
          decision:
            'Removed, not reworded. It told a learner this page was no substitute for a signed certificate, on a page that now hands her the signed certificate; keeping it would contradict the thing beside it. Chi’s sub-heading stands in its place. The copy is kept verbatim in Archive row transcripts-not-official-disclaimer.',
          status: 'Decided',
        },
        {
          question: 'What does the empty state look like?',
          decision:
            'My Courses’ own no-courses card (2026-11-19), by value: the same card, glyph circle, serif headline and primary button, so a learner with nothing yet meets the same shape on both pages. Decided 2026-12-01 against the shared EmptyState card (white, bordered, a pill icon) the page had drawn. The glyph is the certificate’s, the button goes to My Courses rather than off-site, and the headline is a draft in the same cadence. A design-bar toggle previews it.',
          status: 'Decided',
        },
        {
          question: 'Where does the empty state’s My Courses link go?',
          decision:
            'The shell’s own My Courses page (?section=courses), not the product route /my-learning/courses the PRD names. The shell blocks /my-learning/* from inside the rebrand with a toast — the same dead end the My Courses card’s View Certificate hit — and a link to a toast is no link.',
          status: 'Decided',
        },
        {
          question: 'Three targets on one row — the row, the program link, View Certificate: a mis-click risk?',
          decision:
            'SETTLED 2026-12-03 — two targets now. The audit’s tenth finding was that the row opens the sheet, the program name opens the course and View Certificate opens the print view, and inline actions work best at one or two. UX’s position on 2026-12-01 (Jillienne: "UX does not feel like the link to the course is needed in this table - we can add in the sheet view if needed") was to drop the program link and let the sheet carry it; it was left for Product, and Chi’s changes table took that option. The row and View Certificate are what is left, on the desktop row and the phone card alike.',
          status: 'Needs weigh-in',
          owner: 'Chi',
        },
        {
          question: 'What does the page do on a phone?',
          decision:
            'A card list (2026-12-01). The audit’s ninth finding, and the biggest gap: nothing below desktop was laid out, and the table scrolled sideways with the Certificate column last. Decided for one card per completion, opening the same sheet, over keeping the table and moving the Certificate column forward. The card led with the status for a morning; by the afternoon it reads in the table’s order (Jillienne: "Program at the top, License Line, State, Hours, Next line should be Completed mm.dd.yyyy and score, next line is status, and link should be bottom right of card"). It switches the way Home’s phone layout does, under 640 or on the design bar’s Mobile breakpoint, with no flag of its own.',
          status: 'Decided',
        },
        {
          question: 'Does a short window get a countdown?',
          decision:
            'Yes (2026-12-01). The audit’s eighth finding: Ohio’s 180 days and Indiana’s six months are windows a learner can miss, and an absolute date alone does not say how close it is. Decided for the absolute date kept and a relative cue added after it only inside the last 30 days — "Valid until 6/2/2026 · 22 days" — nothing otherwise, so a certificate with years to run says only its date. The Ohio demo row moved from 1/15/2026 to 12/4/2025 so the cue is on screen on the fixture day; it was an invented date already, and it survived the 2026-12-03 merge of the two Ohio rows, so the cue is still the one on screen. The 30-day window is an invented figure, listed with the rest for Product.',
          status: 'Decided',
        },
        {
          question: 'Does the Expired sheet have two primary buttons?',
          decision:
            'Not any more (2026-12-01). The audit’s seventh finding: the Expired box drew Retake the Course as a primary and the footer drew Download Certificate as a primary, against the 2026-11-30 one-primary rule. Decided to keep Download Certificate as the one primary and draw Retake the Course as a secondary — outlined in the box’s neutral tone, as Add Home Address already is in the amber box — over the audit’s suggestion of demoting Download to a text link. The box’s action is a step, the footer’s is the document.',
          status: 'Decided',
        },
        {
          question: 'Are the status and the link one column or two?',
          decision:
            'Two (2026-12-01, Jillienne, on the status-first cell: "I want to separate the status and the link"). A Certificate Status column (titled "Status" for a morning; "Certificate Status" the same afternoon, since the status is the certificate’s) — the word with its glyph over the date: "Valid" over "Until 6/2/2026 · 22 days", "Expired" over its date, "Action Required" and "None Issued" on their own — and a Certificate column with the "View Certificate" link where a document exists and nothing otherwise. ⚠ 2026-12-03 moved "None Issued" out of the Certificate column and into the Status column, where the changes table lists it among the four statuses; the status cell drew a dash there until then. The phone card draws the two as two lines; the sheet’s facts carry a Certificate Status row (the separate Certificate fact went with the column); the print adds a Certificate column reading "Issued" or "None Issued". Decided over the one-column status-first cell of the same morning; the two one-column cells stood beside it on the design bar until 2026-12-02, when the control was retired with the columns decided (Jillienne: "decision is status and certificate, retire this flag") — Archive row transcripts-one-column-certificate-cell.',
          status: 'Decided',
        },
        {
          question: 'What leads the Certificate cell — the status or the link?',
          decision:
            'The status (2026-12-01). The audit’s third finding: "View Certificate", a verb, sat beside "Action Required", "Voided" and "None Issued", and the valid rows had no status word at all — a scan down the column landed on different kinds of thing. Decided for the status word and its glyph first on every row, with View Certificate as the small link under it where a document exists, over patching the gaps under the 2026-11-30 link-first cell. The words are the page’s own — Action Required, Voided, None Issued — not the audit’s "Address needed" and "Not issued"; the one addition was "Add home address" under Action Required, dropped on 2026-12-03 when Action Required widened past the address. This reverses the 2026-11-30 call that the link sits over the date, and it answers the audit’s fourth (Expired invisible), fifth (Texas reads as New York) and sixth (Action Required hides the action) findings at once. On the design bar, on by default; the earlier cell stayed as Off until 2026-12-02, when the one-column cells were retired with the two columns.',
          status: 'Decided',
        },
        {
          question: 'Is there a transcript to download?',
          decision:
            'Yes, quietly (2026-12-01). The audit’s second finding: with Download Transcript gone to the PRD’s "later", the "Transcripts" half of the page’s name had no document behind it, while every product that uses the word treats it as a file. Decided for a text link beside the count — "Download Transcript", in the View Certificate style — opening a print view of the pre-licensing history with the PRD’s columns and each certificate’s status, over renaming the page "Certificates & Course History" (which would have undone the name decision above and left Chi’s PRD). Not the 2026-11-19 button with its export sheet and filters; those stay later. Always shown since 2026-12-02 (Jillienne: "decision is to show link always"); the design-bar toggle that hid it is retired.',
          status: 'Decided',
        },
        {
          question: 'What is the page called, and what is its id?',
          decision:
            'One label and one id in the build: "Certificates & Transcript" — the PRD’s "Certificates & Transcripts" with the second word singular (2026-12-01, Jillienne, on the nav row and the title: "Certificates & Transcript"), since the page holds one transcript and the certificates on it, and the link under the count says "Download Transcript". The same words on every Atlas surface (the header’s phone menu, the profile nav’s title, the crumb, the Quick Links row, the heading) — on one route, reachable from the nav row and the profile menu alike. Decided 2026-12-01 against the three names in the repo: the classic account list’s "Transcripts" at /account/transcripts (src/components/account/accountSections.ts, AccountNav.tsx) and the shared section-title map’s "Certificates" (SECTION_TITLES in src/components/layout/PlatformShell.tsx) are the shipped versions’ strings, renamed at Ship in the flag review rather than on this branch. In the prototype the two ids stay — ?section=certificates under the section header, ?section=transcripts under the account nav — because they carry two frames, not two pages; a build has one.',
          status: 'Decided',
        },
        {
          question: 'Under the profile dropdown, what heads the left nav?',
          decision:
            'The page’s own name — "Certificates & Transcript", "Notifications", "Profile", "My Purchases" — as the page’s one title, with no rule between the nav and the body and no fill of the nav’s own; the body draws no title. Decided 2026-11-30 against the "My Account" heading with a rule: everything the dropdown reaches is one page with a list at its left, and the list’s heading should say where you are. On a copy of the nav, behind atlas-account-nav-page-title; the 2026-11-19 nav is untouched.',
          status: 'Decided',
        },
        {
          question: 'Does an unregulated state’s row carry a certificate?',
          decision:
            'Yes (2026-11-30, Jillienne, with the Texas row selected: "this should still be a clickable certificate link for the user to view it, Subtext = No Expiration"). The completion earned a certificate of completion whether or not the state licenses against it, and it never lapses — so the row reads View Certificate over "No Expiration", the sheet offers Download Certificate, and the print view opens it. A deliberate divergence from PRD §3b, which leaves the cell blank and calls the row her record; the sentence in the sheet still says the state does not ask for one.',
          status: 'Decided',
        },
        {
          question: 'What leads to "None Issued", and what should the row and sheet say?',
          decision:
            'Answered by the PRD (2026-12-01, Jillienne): by state and license line, some courses issue no certificate because the state does not require one. The row reads "None Issued" with a document-and-x glyph; the sheet says "No certificate was issued for this completion." and offers nothing. The glyph is hand-drawn until a file-xmark is vendored into the icon registry. Note the overlap with the unregulated-state row, which reads Valid with a certificate of completion: which states and lines fall on which side is the data’s to say, not the page’s.',
          status: 'Decided',
        },
        {
          question: 'Is Voided a status?',
          decision:
            'No — removed (2026-12-02, Jillienne, with the PRD’s updated status table: Ready, Expired, Not required; "Remove Voided"), and confirmed by Chi’s changes table on 2026-12-03. The PRD never defined it; the cell, sheet and print treatments are on the Archive (transcripts-voided-status), and the Florida P&C demo row reads Valid until 2/10/2030. Its proctor case (§3c) removes a row from the page entirely, which is not a status.',
          status: 'Decided',
        },
        {
          question: 'The program opens "Learner Home" — which route is that?',
          decision:
            'Home with the course active (2026-12-01, Jillienne: "clicking on this will activate the course in the Atlas home") — the same open a My Courses card makes: Home on ?atlasCourse= with that course, the demo bar’s Progress and Expires set to the nearest presets on the way. The course’s own page (/courses/:id) was the link for a week; it is not the PRD’s Learner Home.',
          status: 'Decided',
        },
        {
          question: 'Where does "Add your home address" go?',
          decision:
            'The Add Address modal (2026-12-01, Jillienne: "This should trigger the Add Address Modal") — the one built with the Terms and Conditions work on feat/tc-modal-phases, where the home address is collected inside phase 4 or on its own Before you begin. Until that modal is on this branch the control is drawn and not wired. Earlier (2026-11-25) the thought was the affidavit flow after the exam, which Afsana owns and which this prototype opens as a modal on Home (?affidavit=1).',
          status: 'Decided',
        },
        {
          question: 'Are the demo rows’ figures real?',
          decision:
            'No — every date, hour count and score on the seven pre-licensing rows is invented, and listed here for Product to confirm before any of it reaches a customer. Georgia Life & Health (Action Required): enrolled 1/12/2026, completed 3/2/2026, 40 hours, 86%. Florida Property & Casualty (Valid): 11/3/2025, 2/10/2026, 40 hours, 81% (voided until 2026-12-02). Texas Property & Casualty (None Issued, unregulated): 12/2/2025, 1/24/2026, 20 hours, 90%. Ohio Life & Health (Valid, the countdown): 9/2/2025, 12/4/2025, 40 hours, 88% — the completion moved from 1/15/2026 on 2026-12-01 so its 180 days end inside the countdown’s window on the fixture day, and on 2026-12-03 the Life and Health rows merged into this one: the 40 hours and the 88% are a judgement, 20 + 20 and the surviving row’s score, neither of them given. The countdown’s 30-day window is invented too. New York Life, Accident & Health (Valid, no expiry): 9/29/2025, 11/12/2025, 40 hours, 95%. Florida Life & Health (Valid): 8/19/2024, 10/4/2024, 40 hours, 92%. Indiana Life & Health (Expired 12/20/2025, since 2026-12-03 — None Issued before that): 5/5/2025, 6/20/2025, 40 hours, 79%. The hour counts in particular are guesses at each state’s pre-licensing requirement. And every row still points at one of the library’s two pre-licensing courses (Life & Health, Property & Casualty) in place of its own — which is also the id the Magento retake link deep-links on.',
          status: 'Needs weigh-in',
          owner: 'Product',
        },
        {
          question: 'Does the sheet’s "Open the course" link show when course access has ended?',
          decision:
            'No — once course access has ended the link goes (2026-12-01, Jillienne: "this link should only be available if the user still has course access … If course access has ended, the link should go"). Today the sheet offers it on every row that has a course, because the transcript record carries no access date; a build reads the access date from the enrolment and hides the link past it.',
          status: 'Decided',
        },
        {
          question: 'Where does "home address on file" live?',
          decision:
            'Open. It is a learner-level fact — the profile has an address or it does not — carried per row in the demo so every status could be shown at once. A build reads it from the learner, not the transcript record.',
          status: 'Needs weigh-in',
          owner: 'Engineering',
        },
        {
          question: 'Is the empty state’s copy final?',
          decision:
            'A draft, handed back: "Your certificates and transcript appear here" / "Finish a program and we’ll add it to this page, with the certificate you need for your state exam." / "Go to My Courses".',
          status: 'Needs weigh-in',
          owner: 'Chi',
        },
      ],
      openItems: [
        'Vendor a file-xmark glyph for None Issued (2026-12-01).',
        'Wire Add Home Address to the Add Address modal once the Terms and Conditions branch’s modal is on this branch (2026-12-01).',
        'Confirm or replace every invented date, hour count and score on the seven demo rows (2026-11-25).',
        'Read "home address on file" from the learner, not the row, in a build (2026-11-25).',
        'Confirm the empty state’s copy (2026-11-25).',
        'Hide the sheet’s "Open the course" link once course access has ended — the record needs the enrolment’s access date for that (2026-12-01).',
        'Decide whether the sheet renders the certificate above the facts, or stays facts only (2026-11-30).',
        'At Ship, rename the classic account list’s "Transcripts" row and the shared section-title map’s "Certificates" to "Certificates & Transcript", so the shipped versions say what Atlas says (2026-12-01). The singular is the name (Jillienne, 2026-12-01).',
        'Decide with Chi whether the program stays a link in the table — UX’s view is that it does not need to be, and the sheet can carry it (2026-12-01).',
        'When the certificate is available, is it a PDF that opens in a new tab? (Chi, 2026-12-01.) Today View Certificate and Download Certificate open the print view in a new tab, and Save as PDF is the download; the certificates data carries the same TODO.',
      ],
    },
    designerNotes: [],
  },
}

export default feature
