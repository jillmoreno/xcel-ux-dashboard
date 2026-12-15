# XCEL UX Dashboard

**One app with two front doors.** `/` is the **Hub** — eight pages where the
team's work is seen. `/dashboard-rebrand` is the XCEL LMS product itself, which
is what most design work actually changes. They share one Vite build, one
token file, one icon registry and one `AccountContext`, which is why they are
one repo rather than two.

**This is the simple Hub (2026-11-21).** The advanced Hub — fourteen sections,
stage and main, owners, scopes, a derived branch list, a release inbox, a To
Do Board, QA Notes — is whole on the **`hub-advanced`** branch (tag
`hub-advanced-2026-11-21`, commit `7b83b7a5`), with its CLAUDE.md, docs,
guides and routines. The Archive page lists what was removed and how to bring
it back. `docs/simple-hub.md` is the step-by-step record of the strip.

## The Hub, in one table

| Page | What it is | Who adds to it |
|---|---|---|
| **Prototypes** | one link: the product on `main`, at `?demo=1&journey=full` — the address to hand out | nobody, on the page — it is `PrototypePanel.tsx`, so it moves when Jillienne ships |
| **Design** | links to the work — branch builds, Figma files, documents, decks | anyone, on the page: Add link, paste, title, note, your name |
| **Research** | the studies and findings behind the designs, grouped by project | anyone, the same way |
| **PRDs** | the requirements documents the designs answer | anyone, the same way |
| **Branch Notes** | every notes page on the build — the files in `public/demos/`, newest first | nobody, on the page — Claude writes the file via "write branch notes"; the list is read from the folder |
| **Development** | the dev handoffs — one file per feature in `src/data/handoffs/` | Claude, via "write dev handoff notes", on the designer's branch |
| **Done** | handoffs for finished work | whoever marks one done |
| **Archive** | links archived off the three boards, and things removed from the project with the re-wire | the row's ⋯ → Archive; `ARCHIVED_ITEMS` in code |

Two quiet links at the foot of the rail: **Guide** (`/contributing/`, the one
guide) and **Demo build** (`/dashboard-rebrand?demo=1&journey=full`, the
product on `main`). Neither is a section. The Design board's section id is
still `demo` — it was Refinement until 2026-11-21; the id, store and endpoint
did not change.

The three boards are one component (`LinkBoardPanel` in `LinksPanel.tsx`),
one server module (`netlify/lib/linkBoard.ts`), three Blobs stores
(`demos`, `research`, `prds`). A row is title · link · note · who · Updated;
the roster is `DESIGNERS` in `linkStore.ts` (Jill · Anjani · Eric · Afsana).

## The three sentences

| Said | Routine | Who | Does |
|---|---|---|---|
| **"Share my work"** | `share-my-work` (aliases `share-branch`, `promote-to-refinement`) | anyone | cuts a branch if you are on main (named `work/<you>/<date>`), checks, commits with a subject it writes, pushes, hands back ONE line: the branch link to paste on Design. Zero questions. |
| **"Write dev handoff notes for …"** | `dev-handoff-notes` | anyone | reads the branch, asks six short questions, writes `src/data/handoffs/<id>.ts` — the Development row — and puts the Design link on its Links row |
| **"Ship …"** | `ship` (aliases `release`, `ship-to-main`) | Jillienne only | the branch you are on, a name, or a Design link; rebase; the FLAG REVIEW; build + tests; fast-forward merge into main; push; check the deploy |

Two more routines stay: `archive-a-feature` (unwire, keep the file, write the
Archive row) and `freeze-for-testing` (the moderated user-test site; nothing
to do with the Hub).

**The flag review, inside Ship.** Every default the branch would change on
`main` (`FeatureFlagContext.tsx` and `dashboardVersions.ts`), grouped by the
component each flag gates, with every component carrying MORE THAN ONE flag
called out first. Yes or no per flag. Then, per decided flag: retire it? —
call sites take the winning path, the flag leaves `FEATURE_FLAGS` and
`REBRAND_FLAGS`, the losing file stays with an Archive row.

**Main is locked.** On GitHub, `main` requires Jillienne's review and refuses
a direct push from anyone else (`.github/CODEOWNERS`, branch protection). In
Claude, `.claude/hooks/protect-main.mjs` refuses the same for anyone but her,
in plain words. `MainProtection.test.ts` pins both. There is no stage.

## The one rule for product work: switches

A React surface of the product goes in `src/` **behind a feature flag whose
default is ON on your branch**. On main the flag is off until Ship decides
it. **Changing something that already exists?** Copy it to a sibling
(`StudyPaceTile.tsx` stays, `StudyPaceTileV2.tsx` is yours) and let the flag
choose at the call site; the original is never touched, so two designers
cannot collide. Mark a flag `surface: 'design'` to put it on the design
controls bar; the demo controls bar is Jillienne's.

A hand-authored HTML page goes in `public/demos/`, reachable on the branch
build. `public/prototypes/` holds the finished explorations the smoke suites
test — the documents are kept and served; their Hub rows are gone.

## What you do not need to touch

The Hub's own machinery. Asking Claude to edit one of these is refused with a
message naming the file (`.claude/hooks/protect-framework.mjs`, wired in
`.claude/settings.json`); Jillienne is exempt (`git config user.email`).
`FrameworkProtection.test.ts` reads THIS TABLE back out of this file, so the
two cannot drift.

| File | What it is |
|---|---|
| `src/pages/UxDashboardPage.tsx` | the Hub page — sections, nav, the rail, the Archive page |
| `src/data/prototypeFeatures.ts` | the project rows — EXCEPT dev handoffs, which are the designers' own, one file each in `src/data/handoffs/` (unprotected) |
| `src/data/archivedItems.ts` | the Archive table |
| `src/data/gatewayMode.ts`, `src/data/deployContext.ts` | the per-build switches (the user-test build; branch deploy vs production) |
| `netlify.toml`, `scripts/public-redirects.mjs` | the edge rules |
| `netlify/functions/`, `netlify/lib/` | the three boards' endpoints, row-archive, compare-notes |
| `src/components/prototype/DemoControlsBar.tsx`, `src/components/prototype/DemoBar.tsx`, `src/components/prototype/demoBarUtil.ts` | the demo controls bar — which controls every reviewer sees |
| `src/components/prototype/DesignControlsBar.tsx` | the design controls bar — mark your flag `surface: 'design'` instead of editing it |
| `src/components/layout/AdminToolsMenu.tsx` | the robot — the UI/UX Demo Tools menu |
| `.claude/hooks/`, `.claude/settings.json`, `.github/` | the two guards and the CODEOWNERS file behind main's lock |
| `.claude/skills/` | the routines — `share-my-work`, `ship`, `dev-handoff-notes`, `branch-notes`, `write-component-notes`, `archive-a-feature`, `freeze-for-testing`, and the alias names. Run them; don't edit them. |
| `public/contributing/` | the guide (regenerate the PDF if you edit it) |

## Stack

| Dimension | Value |
|---|---|
| Framework | Vite + React 19 + TypeScript |
| Routing | react-router-dom v7 |
| Icons | Font Awesome 7 Pro Light — self-hosted SVGs in `src/icons/` via `vite-plugin-svgr` |
| Tokens | `src/styles/tokens.css` (`@theme inline`) |
| Server code | Netlify functions over Netlify Blobs — the three boards, row-archive, compare-notes |
| Tests | Vitest + @testing-library/react |

## Conventions

- Reference tokens via CSS variables — never raw hex / px / font-family.
- Use the icon registry at `@/icons`. Don't install `lucide-react` or
  `@fortawesome/*`.
- Segmented status filters use the shared [`PillTabs`](src/components/ui/PillTabs.tsx),
  and **no per-pill counts** — show the total beside the strip.
- The dark `PrototypeBar` is theme-stable: it must look identical in light and
  dark, which is why `tokens.css` re-pins `neutral-800` / `neutral-50` inside
  `[data-theme='dark'] .cre-prototype-bar`.
- **The archive convention.** Don't delete outright. Unwire it, keep the file,
  add an `ARCHIVED_ITEMS` row whose `restoreNote` names the files and call
  sites. Say `/archive-a-feature`. `ArchiveConvention.test.ts` enforces that
  every `restoreNote` and `location` name a place you can go. (The 2026-11-21
  strip is the one exception: the files are on `hub-advanced`, and the rows
  say so.)

## Verifying a change

```bash
npx tsc -b --noEmit     # the real guardrail — `Brand` is a one-member union
npx vitest run          # ~3,000 tests
npm run smoke           # the jsdom suites over public/prototypes/
npm run build           # what Netlify runs — Ship's gate
```

**`npm test` does NOT run the smoke suites.** `npm run lint` is not a gate
(hundreds of problems on main); lint the files you changed. Guide edited?
`weasyprint public/contributing/index.html public/contributing/contributing.pdf`.

## Where the detail lives

| File | What is in it |
|---|---|
| [`docs/product-app.md`](docs/product-app.md) | **Most design work needs this one.** The dashboard versions, Readiness, the Study Journey, notifications, the flag catalog — the product's own history, unchanged by the Hub strip |
| [`docs/gateway.md`](docs/gateway.md) | The Hub: the pages, the boards, the one site, branch deploys |
| [`docs/simple-hub.md`](docs/simple-hub.md) | The 2026-11-21 strip, step by step, with what changed in each |
| [`docs/prototypes.md`](docs/prototypes.md) | The standalone HTML explorations and what each argues |
| [`docs/admin-tool.md`](docs/admin-tool.md) | The PartnerHub fork answering the admin flows |
| [`docs/testing.md`](docs/testing.md) | What each suite pins, and the two fragile-test rules |

## Siblings

Two siblings carry the same gateway code — `../jill-dashboard-ux-designs`
(the Common LMS) and `../partnerhub-ux-dashboard`. Both still run the
advanced shape; the sync procedure is the `port-ux-dashboard` skill. Sync
from `hub-advanced` if the target wants the advanced Hub, from `main` for
this one.

## History — what was stripped on 2026-11-21, and why

Jillienne: "completely kill all the over-complicated features for this hub …
the whole hub needs to be stripped down to the most simplistic version. I
need a designer to be able to share links, I need them to be able to share
from within the repo or without. I need to know if these links are Design,
Research or PRD type links." And for the designer: "a designer that is not
great at using Claude" should be able to say one sentence.

What went, each with an Archive row and whole on `hub-advanced`:

- **Prototypes** and its Main · Stage switch, scopes, owners, the retired-link
  screen — *the page itself came back on 2026-12-10, see below; the five rows
  and the stage machinery did not*; **Design (derived)** — the branch list read from Netlify and git;
  **Release** — the stage inbox and `.hub/decided/`; **Resources**;
  **Explorations** (the documents stay); **QA Notes** with its product-side
  capture and `public/qa/`; **To Do Board**; **Hub Resources**.
- **Stage** itself: the `stage` branch is untouched on GitHub and nothing
  pushes to it. `share-to-stage`, `decide-defaults` (its flag questions live
  on inside Ship), `retire-from-refinement`, `share-component`,
  `port-prototype` and three old aliases.
- **Refinement** became **Design**: same board, same rows, trimmed to
  Research's shape (no product tag, no feature grouping, no Replaces, compact
  row). Hide became Archive, and archived rows list on the Archive page.
- **Cody** came off the roster. The Designer Workflow and About guides.
- The Simple/Advanced toggle proposed the same morning — rejected the same
  day: "I want to not have the toggle back to advanced mode at all."

What the strip found: Research was silently writing a supersession its hidden
Replaces control could not clear (fixed, step 2). Everything before this
date — the one-row rule, the vocabulary, stage, the derived Design, the
2026-10-15 one-site decision, the 2026-09-08 migration — is in
`hub-advanced`'s CLAUDE.md, where the reasons are kept with their dates.

## 2026-12-10 — Prototypes, back as one link

Jillienne: "add back the prototype page on the hub with this one single link
that only Jill can push to." First in the rail, above Design, and
`?section=prototypes` resolves again. It is **one authored link** —
`src/components/prototype/PrototypePanel.tsx`, the product on `main` at
`?demo=1&journey=full` — and no board.

**Why code and not a fourth board.** The three boards take a row from anyone
who opens them; the "who" is a name picked from a dropdown, with no login
behind it, so a board cannot hold *only Jillienne writes here*. The lock that
already exists is git — `main` refuses a direct push from anyone else — so
the link is a file, and moving it is a push. Nothing new guards it.

**What did not come back:** the five scope rows, `PROTOTYPE_SCOPES`, the
owners, the Staged tags, the Main · Stage switch, the retired-link screen and
the `/api/branches` server half. The `prototypes-section` Archive row carries
all of it and now says at the top which parts are already wired.

**It does not look like the rest of the Hub**, on purpose (Jillienne, with
Netlify's Projects grid: "large square cards … slightly different then the rest
of the pages"). Every other page is a list of rows; this one is a 440px square
card: a screenshot of Atlas Home above a **footer on `--ux-accent`** holding
the title (**The ATLAS DEMO**), the date the build was cut, and a control row —
**Open the build**, **Copy link**, and a kebab holding *Open in this tab* and
*Copy link*. No tint behind the grid, no badge, no blurb: she took all three
off the first cut. ⚠ **Every colour on that band is `--ux-on-accent` or a
mix of it** — the band is eight grounds (four palettes × light/dark) and that
token is the one value authored to be legible on each. A literal white works
on exactly half. The title needs its colour set INLINE, because `tokens.css`
paints every `h1`–`h4` with the brand's dark ink. The controls ACT ON the link and never change it,
which is what keeps the page from becoming a fourth board;
`PrototypePage.test.tsx` checks what each control is *for*, not whether one
exists.

⚠ **The shot is a picture and goes stale** —
`public/prototype-thumbs/atlas-home.png`, captured 2026-12-10. Nothing
refreshes it and nothing on the card says how old it is. The **Shipped** date
beside it IS live (`__SHIPPED_AT__`, a Vite `define` reading `HEAD`'s commit
date), so the two can disagree — and when they do, the picture is what is
wrong. Re-capture it when Home changes shape.

**The card has no blurb and the page has no lede.** Jillienne took both off
the same day ("remove this"): the card is a picture of the build with its name
under it, and a line of prose above it described what was already on screen.
`prototypes` is the one section whose `blurb` is `''` — the header's `<p>` is
guarded on a truthy blurb, so it draws nothing.

**The rail reads "Atlas / XCEL Experience"** since 2026-12-10, replacing
"Atlas LMS & Compass Learning". The old line named the two SURFACES the Hub
held; this names the thing being designed. The 2026-10-15 distinction still
holds and is why both words are there: the product is XCEL, the dashboard
being built is Atlas.

## 2026-12-10 — the one link is Atlas only

Jillienne, on the card's link: *"literally rip out the compass course
experience side. This link needs to be ALL Atlas only. So when a user clicks
on Course Overview, or Begin Course, nothing happens. When user clicks on the
'here' link in the study pace section, nothing happens."*

**Nothing was deleted.** The Atlas↔Compass seam was three flags, all OFF on
`main`. It is **two** since 2026-12-11 — the third door no longer exists:

| Flag | The door it opens |
|---|---|
| `e2e-course-overview-opens-compass` | Course Overview → Anjani's Compass dashboard |
| `e2e-begin-opens-compass-session` | Begin Course → the Compass LESSON |
| ~~`e2e-pace-here-opens-compass`~~ | Study pace's "here" → Compass's study planner — **retired 2026-12-11**, see below |

The third one was added that day: it had been wired straight through since
2026-10-16, so turning the other two off left a way into Compass. **It was
retired on 2026-12-11** (Jillienne: "retire it too"): making Home: pacing
permanent archived the old Study pace card, the "here" link went with it, and
the flag was left with no reader. Its Archive row says how the door comes
back. The rule it stood for still holds — a new door into Compass gets a flag
in the same breath, and that includes any link the pacing layout grows.

⚠ **Three other Homes still draw the old card, and its "here" opens Compass
with no flag:** `AtlasHomeJillMain` (journey off), `AtlasHomeEricE2E` and
`AtlasHomeAffidavitJourneySurvey`. The retired flag never covered them and the
handed-out link draws none of them — but they are doors, and they are open.

⚠ **Off means INERT, not absent.** The two remaining controls are still drawn and still
look like controls; they do nothing. `AtlasCompassSeam.test.tsx` reads the
role, not just the address, and walks the seam with `?ff=…:on` so it still
has to work.

**The landing page moved on 2026-12-10**, in a second pass that day:
`DEFAULT_SECTION` is `prototypes` ("default the user on the Prototypes page
instead of design page"). It did NOT move on the first pass — the rail's first
row and the landing page were held apart for a fortnight, on the reasoning
that the Hub is where the team works. They are one again, and the reason is
the simpler one: the shipped build is what most people open the Hub for, and a
designer who wants their board is one click from it. ⚠ `?section=` is dropped
from the URL for whichever section `DEFAULT_SECTION` names, so `/` and
`/?section=prototypes` are now the same page; a saved `/?section=demo` link
still opens Design. The quiet **Demo build** link at the foot of the rail
stays, pointing at the same address — `PrototypePage.test.tsx` pins the two
together so they cannot drift to different builds.

## 2026-12-11 — Branch Notes, in the rail and on the demo bar

Jillienne: "every branch notes that were ever created for a branch would be
available easily from the top Nav element for the ux hub" — and, of the demo,
"click an icon in the header, and a sheet comes out with links out to all the
branch notes." Two doors, **one list**:

- **The Hub's Branch Notes page** — under PRDs, `?section=branch-notes`,
  `BranchNotesPanel.tsx`. Read-only rows, each opening a page in a new tab.
- **The notebook icon on the demo controls bar** — `BranchNotesSheet.tsx`,
  first of the bar's tools, left of Reset. It opens the shared `Sheet` with
  the same rows and a link to the Hub page.

**The list is the folder.** `vite.config.ts` reads `public/demos/*.html` at
build time and bakes it in as `__BRANCH_NOTES__` (`src/data/branchNotes.ts`),
beside `__SHIPPED_AT__`. Each page describes itself in four meta tags —
`notes:title`, `notes:branch`, `notes:author`, `notes:date` — which the
`branch-notes` routine now writes; a page without them still lists, from its
`<title>` and git. Nothing is authored twice and nothing is posted anywhere:
on `main` the list is every notes page that has shipped, on a branch build it
is those plus the branch's own, pinned first in the sheet under "This branch".

**Why not a board.** Same answer as Prototypes: a board takes a row from
anyone, and a list read from files is locked by the thing that already locks
`main`. ⚠ It also means **unshipped branches' notes are not on `main`'s
list** — those still reach the team as a link on Design, as before.

⚠ **The icon is on the demo bar, not in the product's header.** The first
cut put it beside the bell in the Atlas header; Jillienne, the same day: "oh
no, i want it in the demo bar header." No flag — the bar is the switch.
`BranchNotes.test.tsx` pins both halves (on the bar, absent from the header),
so nobody builds a notebook into the LMS. Separately, the
explorations in that folder (`terms-modal.html`, `terms-address.html`) list
beside the branch notes — the folder is the unit, not the routine.

## 2026-12-14 — the review rail, from Compass

Jillienne: *"We just completely revamped the Demo controls for the Compass
Project, I want these same controls to be updated in the Xcel project."*
Ported from `../compass-ux-hub` (commits `3218bd1`…`28fbaf1`), with three
decisions made that day: the rail alone **on the Atlas demo link only**,
**Impersonate later**, and the stepper drives **Student Progress**.

**On the demo link** (`/dashboard-rebrand?…&journey=full`, the address the
Prototypes card hands out) the review chrome is the 40px rail and nothing
else: no amber demo bar, no cyan design strip.

⚠ **Every version, since the second pass the same day.** Jillienne: *"the
Demo and Design controls should not show at the top on default, they should
be in the slide out panel now."* The first pass kept both bars on every other
version, and the design controls opened on load from their persisted store.
Now Scene and the design panel are on every version, both **closed on load
and not persisted** (a reload closes them; a stored `cgp.designControlsOpen`
no longer opens anything), one at a time. There is no Demo pill anywhere
(Archive row `demo-pill`), and Shift+D only closes. What stays the demo
link's own: the "Atlas Prototype" name and the stage stepper; other versions
read "Design Hub".

| Where | What | Opens |
|---|---|---|
| left | **Atlas Prototype** (`ATLAS_RAIL_NAME`), on the demo link | nothing |
| left, demo link | the learner stage with Previous / Next (`StageStepper`) | steps Progress in place: the ten Atlas rungs, or the affidavit stages with the Affidavit journey on |
| right | view size (`DeviceFrameToggle`), one icon | a menu of the sizes; Mobile is still the 402 breakpoint |
| right | sun / moon (`StageGroundToggle`) | the stage and the rail light or dark, per browser |
| right, demo link | Scene, the sliders (`SceneControl`) | the demo bar's own controls, stacked in a panel |
| right | the splat | the design controls: a panel on the demo link (this page first, other Atlas pages folded), the strip elsewhere |
| right | Branch Notes, Reset, Share | up from the demo bar, on every version with the Demo pill. Share lost "Go to Design Hub" |
| far right, **hidden until hovered** | the flag | the Feature Flag sheet; not drawn in the stakeholder view |
| far right, **hidden until hovered** | the robot (`HubExitRobot`) | nothing on one click; **a double-click goes back to the Hub** |

⚠ **The Scene panel IS the demo bar**, not a copy: `DemoControlsBar` with
`panel` draws its controls stacked (`DemoBar`'s `stacked`). Compass rebuilt
its handful as radio lists; Xcel's bar has twenty controls and a copy would
drift. Likewise the rail's **Reset presses the bar's own** (`reset`,
published beside the share links), because Xcel's Reset also puts back the
tier, professions, memberships, skin and the invite walk. So the bar stays
mounted, closed, on the demo link.

⚠ **There is no house icon on `/dashboard-rebrand`**, on any version: the
way back is the robot's double-click. `AdminToolsMenu` is unwired (Archive
row `admin-tools-menu`); so is the rail's quote (`prototype-bar-quote`).
The bars are charcoal (`--color-fixed-dark`), not navy, with sentence-case
labels and 30px controls, everywhere.

**Not ported:** Impersonate (needs Atlas walks of its own; its CSS came over
and is unused) and the Rubi nudges (Xcel has no Rubi). The Atlas pages the
design panel groups by are `ATLAS_PANEL_SURFACES` in
`src/data/atlasDemoControlPages.ts`.

## 2026-12-14 — component pages, beside the branch notes (pilot)

Jillienne: *"I want notes made for each branch, yes. But perhaps the notes
shown in the prototype can also include a centralized document based on one
component, even if multiple branches have touched it."* Piloted on the
pacing card.

**Two kinds of page.** A branch notes page (`public/demos/`) records one
branch on one date and is never rewritten. A **component page**
(`public/components/<id>.html`) says how one component works on `main` now.
They are linked by one tag on the branch notes page:
`<meta name="notes:components" content="pacing-card">`. A component's
**History** is every notes page that names it. It is derived (the folder read
at build time, `__COMPONENT_PAGES__`, plus `/notes-index.json` for the static
page to fetch) and never kept by hand.

⚠ **Only Ship edits a component page.** A branch's notes are its proposed
change. On that branch's build the component page shows "This branch
proposes", pointing at them. At Ship the notes are merged into "How it works
now" on `main` (a step in the `ship` routine). Otherwise two designers would
be editing one document on two branches, which is the collision the
sibling-file rule exists to prevent.

The demo's notes sheet and the Hub's Branch Notes page both get a **By
branch · By component** switch (`PillTabs`). It only appears when the build
has a component page. Since 2026-12-15 the sheet and its rail icon are
called **Notes**, and the sheet opens on By component (Jillienne: "Change to
Notes, and default to By Component"). The Hub page keeps its name and opens
on By branch. `ComponentNotes.test.tsx`
checks that the list matches the folder and that every `notes:components` id
has a page.

**The pilot:** `pacing-card`. Its history is `feat/atlas-home-pacing` and
`feat/atlas-affidavit-stages`. `feat/atlas-pacing-finished-trim` edited the
home-pacing notes page in place, which is the habit this replaces: the
component page now carries that change, and its masthead says so.
**"Write component notes for …"** (`write-component-notes`, 2026-12-15) is
the routine for a component's FIRST page: it writes
`public/components/<id>.html` from the code and the branch notes, and tags
the notes that changed the component. It stops if the page already exists,
because after that only Ship updates it. Branch notes tag; Ship folds; this
routine starts a page.

**Open:** whether component pages should eventually replace dev handoffs for
design and product readers, and which components get a page (the ones a
reviewer names out loud, not every file).
