import type { PrototypeFeature } from '../prototypeFeatures'

/**
 * CERTIFICATES & TRANSCRIPTS — THE PRD STATUSES, 2026-11-25, Jillienne: the
 * page caught up to the Certificates and Transcripts PRD (Chi Wang, Atlas
 * Platform Space — https://colibrigroup.atlassian.net/wiki/spaces/ATLAS/pages/6424854531/;
 * §3a the table, §3b the certificate and its statuses) on a copy of the
 * 2026-11-19 page, `TranscriptsPanelV2`, behind `transcripts-certificate-statuses`.
 *
 * Six changes: three controls out of scope removed; the program a link to its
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
    'The Certificates & Transcript page to the PRD: the pre-licensing history with a certificate status on every row, the program linking to its course, one empty state, expiry from each state’s own rule, and Chi’s sub-heading in place of the disclaimer.',
  tileBlurb:
    'Certificates & Transcript to the PRD: five certificate statuses from the states’ own expiry rules, the program as a link, Chi’s sub-heading, no search or filters.',
  pages: [
    {
      label: 'Certificates & Transcript — from the nav row',
      note: 'The page a developer builds from: the sub-heading, the count, the eight pre-licensing rows with every certificate status on screen at once. Every program is a link to its course; the library’s two pre-licensing courses stand in for the seven rows.',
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
    { id: 'transcripts-row-sheet', label: 'Certificates & Transcript — rows', note: 'A design-bar control (2026-11-30). Sheet, the default: a row opens a right-hand sheet as a My Purchases order does — the row is the target, the Certificate cell shows the status only, and the sheet carries the record’s facts, the status in a sentence, its action and the course link. With the certificate: the same sheet with a rendering of the certificate above the facts, as the receipt sheet renders the receipt. A third choice, Inline — the 2026-11-25 row with the actions in the cell and no sheet — was retired on 2026-12-01; Archive row transcripts-row-inline-actions.' },
    { id: 'transcripts-cell-columns', label: 'Certificates & Transcript — cell', note: 'A design-bar control (2026-12-01). Two columns, the default: a Status column — the word with its glyph over the date or the action — and a Certificate column with the View Certificate link, "None Issued" as text, or nothing. Status first: one Certificate column leading with the status, the link under it (the audit’s answer, earlier the same day). Link first: the 2026-11-30 cell, the link over the date. Kept so the three can be compared.' },
    { id: 'transcripts-download-link', label: 'Certificates & Transcript — Download Transcript', note: 'A design-bar control (2026-12-01), on by default: a quiet "Download Transcript" link beside the count, in the View Certificate style, opening the pre-licensing transcript’s print view in a new tab with the green toast. Off: the count alone, as the page stood from 2026-11-25. Not the 2026-11-19 button with its export sheet and filters.' },
    { id: 'transcripts-empty-state', label: 'Certificates & Transcript — empty', note: 'A design-bar control (2026-12-01), off by default: on, the page draws its empty state in place of the count and the table, as a learner with no completions sees it. The page shows the empty state on its own when the list is empty; the toggle is for reviewing it without emptying the demo rows.' },
    { id: 'atlas-header-nav-borderless', label: 'Top nav: pills without an outline', note: 'On (2026-12-01): Home and My Courses in the header draw without their 1px outline; icon, label, hover tint and the current page’s fill stay. Off: the outlined pills of 2026-11-19. A header change made while this page was in review, kept on its own control.' },
    { id: 'atlas-phone-menu-desktop-items', label: 'Phone menu: the desktop’s items', note: 'On (2026-12-01): the phone’s three-bar menu lists what the desktop lists — Home, My Courses, Profile, Notifications, Certificates & Transcript, My Purchases, Logout. Off: the earlier menu with My Certificates and the three information pages. A header change made while this page was in review, kept on its own control.' },
    { id: 'atlas-account-nav-page-title', label: 'Profile pages: nav titled by the page', note: 'On (2026-11-30): under the profile dropdown’s address the left nav is headed by the page’s own name — "Certificates & Transcript" — with no rule beside it and no title in the body. Off: "My Account" over the rows, a rule, and the title in the body. Every page the dropdown reaches shares this nav. Its title starts where the section header puts My Courses’ title — the nav’s left inset follows the window so the two line up — and the section pages’ path crumb, "Home / Certificates & Transcript", sits over it (2026-12-01).' },
  ],
  devHandoff: {
    flagsNote:
      'Nine controls. The first picks this page or the one before it; the second is the earlier decision that made the Certificates row a transcript table at all; four are on the design bar — whether the row’s sheet renders the certificate above the facts, the cell’s columns, the quiet Download Transcript link, and a preview of the empty state; the account pages’ nav, titled by the page; the last two are the header’s — its nav pills without their outline, and the phone menu listing the desktop’s items. None is a product setting.',
    intro:
      'One page, reached two ways, with six changes against the PRD. The search, the year filters and Download Transcript are gone — the PRD lists search and export under "Later or elsewhere" — and the count stays, because with the filters gone it is the only thing that says how much history there is. The program name opens the course. Before the first completion the page says what will appear here and links to My Courses. The Status column carries one of five words — Valid, Expired, Action Required, Voided, None Issued — derived from the state’s own rule and the fixture’s day, never stored. The expiry comes from the nineteen regulated states’ terms in the PRD, not a flat five months. And Chi’s sub-heading sits under the title where the "not official" disclaimer stood.',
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
          { name: 'Phone', when: 'The design bar’s Breakpoint at Mobile, or a live window no wider than 640.', detail: 'The table becomes a card list, one card per completion, in the table’s own order: the program as the link with the chevron beside it, then "Life · Ohio · 20 hrs", then "Completed 12/4/2025 · 88%", then the status and its date on one line — "Valid · Until 6/2/2026 · 22 days" — then View Certificate (or None Issued) on the next line, at the card’s bottom right. The card is the target and opens the same sheet, which takes the phone’s width. The sub-heading, the count and Download Transcript stay above the list. Under the profile dropdown’s address the account nav’s crumb and title go across the top and its list goes — the three-bar menu carries the same pages — so the body has the width.', why: 'A learner at an exam site is on a phone, and the 925-wide table put the Certificate column — the one thing she came for — last in a sideways scroll. The card reads in the table’s order, so the two layouts say the same thing in the same sequence, and the one action sits where a thumb ends: bottom right.' },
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
          'Two columns, six states, derived and never stored: Ready, Expired, Not required, Address required, Voided, None Issued — five words, since the unregulated state reads Valid. Status carries the word with its glyph in the row’s ink over the date or the action as small text; Certificate carries the "View Certificate" link where a document exists (Ready, Expired, and the unregulated state’s certificate of completion), "None Issued" as text where none was, and nothing where the certificate is owed or voided. The sheet carries every action. The valid-until day is the Status cell’s small text rather than the PRD’s separate column; that is a deliberate divergence from §3a field 8, logged in the questions. The expiry is the state’s own term from the PRD’s table — nineteen regulated states, each with its term counted from completion; any other state is unregulated.',
        variants: [
          { name: 'Ready', when: 'A regulated state, on or before the valid-until day — or a state whose certificate never expires.', detail: 'Status: "Valid" with the circled check, in green (the success ink), over "Until 6/2/2026" — or "No Expiration" for Minnesota, New Jersey and New York. Inside the last 30 days the date carries a relative cue after it: "Until 6/2/2026 · 22 days", "1 day", "Expires today"; nothing otherwise. Certificate: the "View Certificate" link. The sheet’s Status fact says the same.', action: 'Open the certificate’s print view in a new tab.', why: 'The date is the one thing a learner checks before an exam appointment; it is the status, so it leads, and the link sits under the thing it opens.' },
          { name: 'Expired', when: 'The day after the valid-until day.', detail: 'Status: "Expired" with the calendar-exclamation glyph, over "4/18/2026". Certificate: the "View Certificate" link, since it is hers to keep. The retake is said in the sheet, in its box.', action: 'Open the print view; retake from the sheet.', why: 'Expiry is the one recurring learner problem the research found, and under the link-first cell it was the least visible status in the column — grey small text under a blue link. An expired certificate is still hers to keep, so the link stays; what she can do next belongs with the sheet’s one action.' },
          { name: 'Unregulated state', when: 'A state outside the PRD’s nineteen — one of the thirty-three unregulated ones.', detail: 'Status: "Valid" with the circled check, in green, over "No Expiration" — the same as a no-expiry state. Certificate: the "View Certificate" link — her certificate of completion, which the state does not ask for and which never lapses. The status is its own value in the code, so the sheet’s sentence can still say the state does not ask for one. (PRD §3b leaves the cell blank here: "her state doesn’t require one — this row is her record". The page diverges, by decision — see the questions.)', why: 'The completion earned a certificate whether or not the state licenses against it, and it is as valid as New York’s; "Not required" read as a status of its own, which it is not. What the state asks for is the sheet’s to say.' },
          { name: 'Address required', when: 'Arkansas, Colorado, Connecticut, Florida or Georgia, with no home address on file.', detail: 'Status: "Action Required" with the triangle, in amber (the warning box’s ink), over "Add home address" in the row’s ink. Certificate: empty — there is nothing to view until the address is in. The address itself is asked for in the sheet’s amber box.', action: 'Open the sheet; add the address there.', why: 'Five states release the certificate only against a home address, collected in the affidavit flow after the exam; a symbol is paired with a label that says what it means, so the cell names the action and the sheet takes it.' },
          { name: 'Voided', when: 'The row is marked voided.', detail: 'Status: "Voided" with the circled x, over the day it was voided — a draft. Certificate: empty. The PRD does not define what voids a certificate; see the questions.', why: 'A voided certificate must not be downloadable or read as valid; the treatment is built so the cell has somewhere to go when the trigger is defined.' },
          { name: 'None Issued', when: 'The row says no certificate was issued.', detail: 'Status: a dash — the row has no certificate status beyond the record. Certificate: "None Issued" with the document-and-x glyph, as text, no link — a draft; what leads here is undefined. See the questions. The sheet’s facts add a Certificate row reading the same.', why: 'A completion with no certificate behind it must read differently from one whose certificate is owed or voided, so the three cannot be confused in a scan.' },
        ],
        ctas: [
          { name: 'View Certificate (Ready, Expired, an unregulated state) — the Certificate column', does: 'Opens the certificate’s print view in a new tab — /print/certificate/{rowId} — and raises the green toast; stops its click so the row’s sheet does not open with it. The sheet’s own controls are on the Row sheet component.' },
        ],
        statesMatrix: [
          { question: 'Which day decides Expired?', answer: 'The day after the valid-until day, by calendar date — the PRD’s Pacific Time is the boundary, and a date with no clock cannot land on the wrong side of it. On the valid-until day itself the certificate is still Ready.' },
          { question: 'Where does the expiry term come from?', answer: 'The PRD §3a table, verbatim, in stateCertificateRules.ts: Arkansas 2 years, California 3, Colorado 1, Connecticut 1, Florida 4, Georgia 1, Illinois 1, Indiana 6 months, Kentucky 1 year, Michigan 1, Minnesota none, Mississippi 1, Nevada 2, New Jersey none, New York none, Ohio 180 days, Oregon 1 year, West Virginia 6 months, Wisconsin 1 year. Counted from completion; the PRD allows completion or issue, which are one date for us.' },
          { question: 'When does the countdown show?', answer: 'Only inside the last 30 days of a Ready certificate with an expiry — "· 22 days" after the date, "1 day", "Expires today" on the day. Thirty-one days out, the date alone. Never on a no-expiry state, an unregulated state, or an expired row. Whole calendar days, by the same fixture day as the status. The 30 is invented; the handoff lists it with the figures.' },
          { question: 'Ohio: 180 days or six months?', answer: '180 days, counted exactly — they differ by up to four days and a regulator counting days will not round. Pinned in a test, with the no-expiry states and the day-after flip.' },
          { question: 'How does the page know the clock?', answer: 'It does not. certificateStatus reads FIXTURE_TODAY, the day every dated surface in the prototype reads; the Demo bar’s day control moves them all together. new Date() would desynchronise this page from the course cards beside it.' },
          { question: 'Who has a home address on file?', answer: 'In the demo, the row says: a per-row switch, read only in the five states. In a build it is a learner-level fact from the profile, not a transcript field — see the questions.' },
        ],
        edgeCases: [
          'A no-expiry state is Ready for ever; an unregulated state reads Valid for ever, whatever the dates.',
          'Voided wins over every other state, including the unregulated one.',
          'A month-term that lands on a day the later month lacks clamps to that month’s last day: 31 August plus six months is 28 February.',
          'The Ohio pair is PRD §3a field 3 in miniature — one course, two licence lines (Life, Health), two rows, two completion dates, and two different statuses on the demo day.',
        ],
        designSpec: {
          tokens: [
            { role: 'The Status word (Expired, Voided)', token: 'the cell’s own ink, regular weight, 13, one glyph at 14 before it: calendar-exclamation, circle-xmark' },
            { role: 'Valid, with its circled check (a regulated state in term, a no-expiry state, an unregulated state)', token: '--color-success-600 — 6.5:1 on white, where the success ramp’s 500 sits at the 4.5 line; the date under it stays in the cell’s ink' },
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
          'CertificateSheetBody in src/components/account/TranscriptsPanelV2.tsx, opened by the row; the row’s hover, accent and focus ring are the ledger’s .cre-gift-table-row in src/styles/tokens.css; the sheet is src/components/ui/Sheet.tsx at 480. The design bar’s transcripts-row-sheet chooses whether the certificate renders in it.',
        summary:
          'The whole row is the target, as an order is on My Purchases: pointer, a light wash and a 3px blue accent on hover, a focus ring and Enter or Space from the keyboard, and a trailing chevron column with no header. The Certificate cell carries a "View Certificate" link where a document exists — Ready, Expired, and an unregulated state’s certificate of completion — with the date as small text under it ("Valid until 10/4/2028", "Expired 4/18/2026", "No Expiration"); the other statuses read as words with a glyph before them: "Action Required" (the address, the triangle), "Voided" (the circled x) with the day it was voided as small text under it, and "None Issued" (a document with an x) where no certificate was issued. The sheet: Close top left, the program as the title, "Life & Health · Georgia · Completed 3/2/2026" under it, a rule, then the record’s six facts as label-and-value rows, the status in a sentence that names the state’s own rule ("Florida certificates are valid 4 years from completion, so this one is good until 10/4/2028"), and a footer with the status’s action and the course link. The program is a link in the same blue as View Certificate, and stops its click like that link does; the sheet carries the course link as well.',
        variants: [
          { name: 'Ready', when: 'The row’s certificate is Ready.', detail: 'Download Certificate as the one button; "Open the course ›" as a text link under the status where the course is in the library.', action: 'Download; open the course.' },
          { name: 'Expired', when: 'The row’s certificate is Expired.', detail: 'A neutral box under the facts — the calendar mark, "Certificate expired 4/18/2026", the state’s term and "Retake the course to sit the exam", and Retake the Course as a secondary button outlined in the box’s tone where the course is in the library — then Download Certificate in the footer as the sheet’s one primary, since she can still keep it.', action: 'Download; retake.', why: 'The one thing standing between her and a valid certificate is the retake, and the course sheet already says a thing like that in a box with the action inside it; the two sheets should say it the same way.' },
          { name: 'Unregulated state', when: 'A state outside the PRD’s nineteen; the row reads Valid.', detail: 'Download Certificate — her certificate of completion, which never lapses; the sentence says the state does not ask for one to license her, so keep it for her records. The course link where there is one.' },
          { name: 'Address required', when: 'One of the five home-address states with no address on file.', detail: 'An amber box under the facts — the triangle, "Home address required", "Georgia releases your certificate once a home address is on file.", and Add Home Address outlined in the tone inside it. No footer: the box carries the action.', action: 'Add the address.', why: 'An action standing between her and the certificate reads as a notice with its remedy, the course sheet’s pattern for a deadline and its extension; a footer button alone would not say why.' },
          { name: 'Voided', when: 'The row is marked voided.', detail: '"This certificate was voided on 3/15/2026." and no footer — a draft; the PRD does not define Voided. The fact list reads "Voided 3/15/2026".' },
          { name: 'None Issued', when: 'The row is marked as having no certificate issued.', detail: '"No certificate was issued for this completion." and no footer — a draft; what leads here is not defined. The row reads "None Issued" with a document-and-x glyph, as Action Required is drawn.' },
        ],
        ctas: [
          { name: 'The row', does: 'Opens the sheet for that completion. Enter and Space do the same from the keyboard; Escape and the backdrop close it.' },
          { name: 'View Certificate (Ready, Expired)', does: 'Opens the certificate’s print view in a new tab — /print/certificate/{rowId}, the transcript print route’s pattern: the certificate rendered from the record in a chromeless page that hands off to the browser’s Print and Save as PDF. A stand-in for the PDF until there is one. Stops its click, so the row’s sheet does not open with it, and raises a green success toast — “Certificate opened in a new tab” over “Your certificate opens as a PDF in a new tab. Save or print it from there.” (2026-12-01). The shell’s link guard lets /print/ paths through for it.' },
          { name: 'Close', does: 'Closes the sheet and returns focus to the row.' },
          { name: 'Download Certificate (Ready, Expired, an unregulated state)', does: 'Opens the certificate’s print view in a new tab — the same /print/certificate/{rowId} as View Certificate, window.open with noopener — and raises the same green toast (2026-12-01, Jillienne: "have Download Certificate do the same"). The print page’s Save as PDF is the download until there is a certificate document.' },
          { name: 'Add Home Address (in the Address required box)', does: 'Opens the Add Address modal (2026-12-01, Jillienne: "This should trigger the Add Address Modal") — the modal built with the Terms and Conditions work on feat/tc-modal-phases. Drawn, not wired on this branch until that modal is on it.' },
          { name: 'Retake the Course (in the Expired box)', does: 'Opens Home with the course active, as the program name does; the box has no button on a row with no course. Secondary — outlined in the box’s tone — so the footer’s Download Certificate stays the sheet’s one primary (2026-12-01).' },
          { name: 'Open the course ›', does: 'A text link under the status that opens Home with the course active, as the program name does; absent on a row with no course, and on an Expired row the box’s Retake the Course stands in for it. A link, not a button: the footer holds one primary button or nothing.' },
        ],
        statesMatrix: [
          { question: 'Is the program a link on a row that opens a sheet?', answer: 'Yes, since 2026-11-30 — in the same blue and weight as View Certificate, where the course is in the library, stopping its click so the sheet does not open with it. For a few hours it was text, on the thought that a link inside a clickable row is two targets in one place; the decision went the other way, and the sheet carries the course link as well.' },
          { question: 'Does every status open a sheet?', answer: 'Yes, as every order does. Voided opens a sheet with the facts and the sentence and no primary action, so a learner can still read why.' },
          { question: 'Is the certificate shown in the sheet?', answer: 'Two choices on the design bar, to decide: the plain sheet (facts and the sentence) and the sheet with a rendering of the certificate above them — a paper card drawn from the record: the eyebrow, the learner’s name, the program, the line, hours and state, the completion date and score, the issuer’s seal, and an Expired band across the top once it has lapsed. Only on Ready and Expired, the two that have a document. A preview, not the state’s form: it says what a certificate carries, not how XCEL’s looks.' },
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
            { role: 'Action Required, Voided, None Issued — their glyphs', token: 'TriangleExclamation, CircleXRegular and a hand-drawn document-with-an-x at 14, in the row’s ink' },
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
            'One primary button, or none (2026-11-30, Jillienne: "should only show a primary button. Download Certificate if that option is available"): Download Certificate on Ready and Expired; no footer otherwise. An action that stands between her and the certificate — the address, the retake — is said in a box under the facts with the action inside it, the course sheet’s deadline-box pattern (Jillienne, the same day: "a similar message like the Purchase Extension of the course sheet"). The course is a text link under the status, never a second button.',
          status: 'Decided',
        },
        {
          question: 'Does an unregulated state read "Not required"?',
          decision:
            'No — it reads Valid, the same green word and check over "No Expiration" as a no-expiry state, in the row, the sheet’s facts and the print (2026-12-01, Jillienne, with Texas selected: "Not required should not be a status - change to Valid"). The certificate of completion is hers and never lapses; whether the state licenses against it is the sheet’s sentence to say, not a status. It had read "Not required" with the circled i since the morning’s audit, where it was the fifth finding — Texas reading as New York — and that finding is reversed by this decision. The status keeps its own value in the code so the sentence can differ.',
          status: 'Decided',
        },
        {
          question: 'Does the sheet show the certificate itself?',
          decision:
            'Open — both are built, on the design bar’s row control: the plain sheet (the default) and the sheet with a rendering of the certificate above the facts, drawn from the record as the receipt sheet draws the receipt. The rendering is a preview of what a certificate carries, not the state’s form, which no one has drawn. With Chi since 2026-12-01.',
          status: 'Needs weigh-in',
          owner: 'Chi',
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
            'Watched, not changed (2026-12-01). The audit’s tenth finding: the row opens the sheet, the program name opens the course and View Certificate opens the print view, and inline actions work best at one or two. The 2026-11-30 decision kept the program link on the row, so the three stay; on the phone the card carries the same three. UX’s position (2026-12-01, Jillienne: "UX does not feel like the link to the course is needed in this table - we can add in the sheet view if needed"): drop the program link from the table and let the sheet carry it. For Product to decide; the table keeps the link until then.',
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
            'Yes (2026-12-01). The audit’s eighth finding: Ohio’s 180 days and Indiana’s six months are windows a learner can miss, and an absolute date alone does not say how close it is. Decided for the absolute date kept and a relative cue added after it only inside the last 30 days — "Valid until 6/2/2026 · 22 days" — nothing otherwise, so a certificate with years to run says only its date. The Ohio Life demo row moved from 1/15/2026 to 12/4/2025 so the cue is on screen on the fixture day; it was an invented date already. The 30-day window is an invented figure, listed with the rest for Product.',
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
            'Two (2026-12-01, Jillienne, on the status-first cell: "I want to separate the status and the link"). A Certificate Status column (titled "Status" for a morning; "Certificate Status" the same afternoon, since the status is the certificate’s) — the word with its glyph over the date or the action: "Valid" over "Until 6/2/2026 · 22 days", "Expired" over its date, "Not required", "Action Required" over "Add home address", "Voided" over its date — and a Certificate column with the "View Certificate" link, "None Issued" as text where none was, and nothing where the certificate is owed or voided. A row with no certificate issued shows a dash for its status, since the Certificate column says why. The phone card draws the two as two lines; the sheet’s facts split into a Certificate Status row and, where none was issued, a Certificate row; the print adds a Certificate column reading "Issued" or "None Issued". Decided over the one-column status-first cell of the same morning, which stays on the design bar beside the 2026-11-30 link-first cell for comparison.',
          status: 'Decided',
        },
        {
          question: 'What leads the Certificate cell — the status or the link?',
          decision:
            'The status (2026-12-01). The audit’s third finding: "View Certificate", a verb, sat beside "Action Required", "Voided" and "None Issued", and Ready had no status word at all — a scan down the column landed on different kinds of thing. Decided for the status word and its glyph first on every row, with View Certificate as the small link under it where a document exists, over patching the gaps under the 2026-11-30 link-first cell. The words are the page’s own — Action Required, Voided, None Issued — not the audit’s "Address needed" and "Not issued"; the one addition is "Add home address" under Action Required. This reverses the 2026-11-30 call that the link sits over the date, and it answers the audit’s fourth (Expired invisible), fifth (Texas reads as New York) and sixth (Action Required hides the action) findings at once. On the design bar, on by default; the earlier cell stays as Off.',
          status: 'Decided',
        },
        {
          question: 'Is there a transcript to download?',
          decision:
            'Yes, quietly (2026-12-01). The audit’s second finding: with Download Transcript gone to the PRD’s "later", the "Transcripts" half of the page’s name had no document behind it, while every product that uses the word treats it as a file. Decided for a text link beside the count — "Download Transcript", in the View Certificate style — opening a print view of the pre-licensing history with the PRD’s columns and each certificate’s status, over renaming the page "Certificates & Course History" (which would have undone the name decision above and left Chi’s PRD). Not the 2026-11-19 button with its export sheet and filters; those stay later. On the design bar, on by default, so the page can be seen without it.',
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
          question: 'What voids a certificate, and what should the cell say?',
          decision:
            'Open. The PRD does not define Voided; its proctor case (§3c) removes the row from the page entirely, so Voided is not that. The cell treatment is built and reads "Voided" as a draft; the trigger and the wording are not invented. Empty beats invented. With Chi since 2026-12-01.',
          status: 'Needs weigh-in',
          owner: 'Chi',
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
            'No — every date, hour count and score on the eight pre-licensing rows is invented, and listed here for Product to confirm before any of it reaches a customer. Georgia Life & Health: enrolled 1/12/2026, completed 3/2/2026, 40 hours, 86%. Florida Property & Casualty (voided): 11/3/2025, 2/10/2026, 40 hours, 81%, voided 3/15/2026. Texas Property & Casualty: 12/2/2025, 1/24/2026, 20 hours, 90%. Ohio Life: 10/20/2025, 12/4/2025, 20 hours, 88% (moved from 1/15/2026 on 2026-12-01 so its 180 days end inside the countdown’s window on the fixture day). The countdown’s 30-day window is invented too. New York Life, Accident & Health: 9/29/2025, 11/12/2025, 40 hours, 95%. Ohio Health: 9/2/2025, 10/20/2025, 20 hours, 84%. Florida Life & Health: 8/19/2024, 10/4/2024, 40 hours, 92%. Indiana Life & Health (none issued): 5/5/2025, 6/20/2025, 40 hours, 79%. The hour counts in particular are guesses at each state’s pre-licensing requirement. And every row links to one of the library’s two pre-licensing courses (Life & Health, Property & Casualty) in place of its own.',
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
        'Define what voids a certificate and what the Voided cell says (2026-11-25).',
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
