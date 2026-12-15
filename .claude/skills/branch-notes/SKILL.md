---
name: branch-notes
description: Write the branch's notes page — one standalone HTML file in public/demos/, in the demos house style, that says what changed on this branch and why, where a reviewer can click, every state drawn at once, what will trip a build, and what is still open. Served on the branch build, so it is one link to paste on the Hub's Design page, and the page's own primary button opens the build. The simple companion to dev-handoff-notes — a product person can read it end to end, and a developer can scan it in a minute. Trigger on "write branch notes", "write the notes page", "branch notes for <feature>", "notes page for this branch", "document this branch", "write up what changed on this branch", "/branch-notes".
version: 0.2.0
author: UX Design — Colibri
last_updated: 2026-12-11
status: active
---

# Routine: Branch notes

**A BRANCH NOTES PAGE IS ONE FILE, ONE SCROLL, AND ONE LINK (2026-12-01).**
`public/demos/<branch>.html`, written from the branch, served on the branch
build, pasted once on the Hub's Design page. A reviewer opens the link, reads
what changed and why, presses **Open the build** when they want to poke it, and
**Copy link** when they want to send someone else here.

**What it is for:** the page a product person can read end to end without
knowing the repo, and a developer can scan in a minute before opening the
handoff. It is not a second handoff — see *Where this sits next to
dev-handoff-notes* at the foot of this file.

| It does | It never does |
|---|---|
| One standalone HTML file, no build step, no framework | Import anything from `src/` — it is served from `public/`, as a file |
| Draws every state on one canvas, at its real size | Link out to screenshots, or to a gallery a reader has to assemble themselves |
| Says what each change prevents | List changes as a changelog of verdicts |
| Names what is still open, with a person against it | Leave a blank owner, or quietly omit the open ones |
| Carries the build as its one primary button, and a copy-link button beside it | Make the reader hunt for the thing the page describes, or for the page's own address |
| Walks the WHOLE page — every part and the rule behind it — not only what moved this week | Read as a changelog a newcomer cannot orient from |
| Goes stale honestly — it is dated, and it says the build is the truth | Claim to be live |

---

## The file

**`public/demos/<branch-without-the-prefix>.html`.** Take the branch name, drop
a leading `feat/` or `work/<name>/`, and use the rest verbatim:

```
feat/transcripts-certificate-statuses  ->  public/demos/transcripts-certificate-statuses.html
work/anjani/2026-12-01                 ->  public/demos/anjani-2026-12-01.html
```

**One file per branch, not per component.** A branch is the unit a reviewer is
sent to look at, so it is the unit the page describes. If a branch has grown
two things that are judged separately, that is the signal to cut a second
branch — not to write a second page.

Reachable, once pushed, at:

```
https://<branch-with-dashes>--ux-design-xceldashboard.netlify.app/demos/<file>.html
```

`public/demos/` is deliberately NOT in `scripts/public-redirects.mjs`'s 404
list, which is what makes a file here reachable from the public build and
therefore from a stakeholder's link. Keep it that way.

---

## The spine — six sections, this order

Fixed order, numbered eyebrows, because the reader asks them in this order.
**Two of the six drop out when they are genuinely empty; the other four always
render.**

| # | Eyebrow | Section | Answers | Drops? |
|---|---|---|---|---|
| 01 | The *<thing>* | **What changed** | the whole surface drawn at real size as it is now, then Was and Now side by side for what moved | Yes — a new surface has no Was |
| 02 | The reasoning | **Why** | each change, and the failure it prevents | No |
| 03 | Interaction | **Where you can click** | every control, what it does, and which ones are dead | No |
| 04 | State coverage | **Every state** | all of them on one canvas | No |
| 05 | Before you build | **Handle with care** | what is right in the prototype and wrong in a build | Yes — rare, and say so rather than padding |
| 06 | Still open | **Still open** | the questions, each with a name | No |

**A section with nothing in it is cut, not padded.** A thin branch produces a
short page, and that is the honest signal — the same rule the handoff's
Markdown export follows.

⚠ **SECTION 02 IS THE ONE THAT CARRIES THE PAGE.** Every entry is a heading
stating the change, a sentence of detail, and a `Prevents:` line naming the
failure it stops. *"Flat list"* is worthless; *"flat, because month headings
fight a column sort"* survives. If a change has no failure under it, you have
written a changelog entry, not a reason — find what breaks without it, or cut
the entry.

⚠ **SECTION 06 IS NOT A WEAKNESS.** Every question carries an owner's name and
is written as the question that was asked, never the answer somebody guessed.
Empty beats invented, and a question with a name against it is a decision
someone can make — which is more than a silence gives them.

### Section 03 marks the dead controls

Every control gets a row, the inert ones included, flagged
`drawn, not wired`. That is the single most useful line a notes page carries
and the one a reviewer cannot get from the build — they will click it, it will
do nothing, and they will file it as a bug.

---

## The house style

**The reference page is `public/demos/my-courses-card.html`** and the worked
example is `public/demos/transcripts-certificate-statuses.html`. Copy the token
block and the type out of either; do not invent a palette per page. Every notes
page should look like the last one.

| Thing | Value |
|---|---|
| Ground | warm paper `--paper:#f6f4ef`, panels `--panel-2:#efece4` |
| Accent | the product's San Juan, `--accent:#2d5872`, one accent only |
| Display | DM Serif Display — `h1`, `h2`, `h3` |
| Body | Open Sans |
| Machine facts | IBM Plex Mono — the meta line, canvas labels, tags, `code` |
| Was / Now | `--was` amber, `--now` green; `--open` rust for a draft state |
| Dark | all three states — bare `:root`, `prefers-color-scheme` guarded with `:not([data-theme="light"])`, and `[data-theme="dark"]` |

**The specimens do not use the page's tokens.** They go inside a `.xc` scope
carrying the XCEL brand's real values, pinned, copied out of
`src/styles/tokens.css` under `[data-brand='xcel']` — so a cell drawn on this
page is the cell in the build, not an impression of it. Draw at real size (a
300px cell is 300px) and label the canvas with the function or component that
produces it.

**Two buttons in the masthead, and only two: Open the build, the primary, and
Copy link to these notes, the quiet one beside it.** The copy button writes the
page's own URL to the clipboard — on the branch build that is the Netlify link
a reviewer pastes to send a colleague here — reads "Link copied" for two
seconds, and falls back to the device's share sheet, then to a prompt. It
replaced the flag's off-arm button (2026-12-01, Jillienne: "we do not need this
cta, but a share link cta would be a great replacement"); the off-arm, and
every other design-bar position, is listed in section 03's reviewer table
instead. Nothing else competes.

**The meta line carries provenance**, in mono, under the actions: branch, flag
and its default, the file it was built from, the date, the owner. A reader
three weeks later needs to know how old the drawing is before they trust it.

### The four tags in the `<head>` — what lists the page

**Every notes page carries these, directly under the viewport tag (2026-12-11):**

```html
<meta name="notes:title" content="Atlas Home: pacing">
<meta name="notes:branch" content="feat/atlas-home-pacing">
<meta name="notes:author" content="Jill">
<meta name="notes:date" content="2026-12-11">
```

| Tag | Value |
|---|---|
| `notes:title` | the page's `h1`, as plain text — no "— branch notes" suffix |
| `notes:branch` | the full branch name, prefix included |
| `notes:author` | the designer's first name, as the Hub's roster spells it |
| `notes:date` | `YYYY-MM-DD` — the same date as the masthead's **Updated** |

They are what the Hub's **Branch Notes** page and the notebook icon on the
demo controls bar read (`src/data/branchNotes.ts`, built from this folder by
`vite.config.ts`). Nothing else registers the page: the file being in
`public/demos/` IS the row. `notes:branch` is what pins the page first, under
"This branch", in the sheet on its own branch build. **Re-stamp `notes:date`
whenever you re-stamp the masthead** — `BranchNotes.test.tsx` fails a page
with no author or date.

**A fifth tag, when the branch changes a component that has a page
(2026-12-14, the pilot):**

```html
<meta name="notes:components" content="pacing-card">
```

Comma-separated ids, each the file name of a page in `public/components/`
(`pacing-card` → `public/components/pacing-card.html`). It puts this page in
that component's History, and on this branch's build the component page
shows "This branch proposes" pointing back here. Name only components that
HAVE a page — `ComponentNotes.test.tsx` fails a tag with no page behind it.
If the branch changes a component that has no page and that more than one
branch has touched, say so in one line when you hand back, and offer
**"write component notes for <component>"** (`write-component-notes`). Don't
write the page from here.
Do not edit the component page on the branch: Ship updates it. And a later
branch that changes the same component writes its own notes page; it does
not rewrite this one.

### The cost, stated plainly

**A SPECIMEN IS A DRAWING, AND A DRAWING GOES STALE.** The dev handoff's whole
principle is that the preview renders the real component, so it cannot drift.
This page gives that up to be one file a stakeholder can open. The trade is
paid for in two places and nowhere else:

- the masthead's **Open the build** is the live thing, one press away (and
  **Copy link** hands the reader this page's address, not a drawing of it); and
- the footer says the date and says the build is the source of truth.

Do not try to close the gap by being clever. **Re-draw the page when the thing
changes** — it is one file, and re-drawing it is cheaper than a reader
believing it.

---

## How to run this with a designer

The aim is their words, and no field names. Same contract as every other
routine here: read first, ask one question at a time, one yes for the run.

**Step 0 — read before asking.** Diff the branch against `main` and read what
it touched. Draft the whole page from that: the changes, the states (every flag
arm and every conditional is a state), every control and what it does, the
tokens, the routes. If a handoff already exists in `src/data/handoffs/`, read
it first — most of sections 02, 03, 04 and 06 is already written there in the
designer's own words, and **their words are theirs**: carry them across
verbatim rather than re-phrasing.

Pick the file name, the eyebrows, the section order and the specimen sizes
yourself. Never ask the designer something the code answers, and never ask them
to look at code.

Then, one at a time:

| | Ask | Goes in |
|---|---|---|
| **1** | *"Here's what I think changed on this branch. Did I miss anything, or is one of these not really a change?"* | 02 |
| **2** | *"For each one — what goes wrong if we don't do it?"* Take their sentence, not a tidied one. If they don't know, cut the entry rather than inventing a failure. | 02, the `Prevents:` line |
| **3** | *"Here's every state I found. Did I miss one? And for any that isn't obvious, why does it exist?"* | 04 |
| **4** | *"Here's every button. Is that what each does — and which ones are drawn but don't work yet?"* | 03 |
| **5** | *"What's still open, and who decides it?"* A name on every one. "Nobody yet" is a question for them, not a blank. | 06 |
| **6** | *"Anything a developer would get wrong if they built straight from this?"* | 05 |

**Then, without asking:** write the file, open it, check it in both themes and
at a phone width, and run `npx tsc -b --noEmit` and `npx vitest run` — the page
is static, but the branch has to be green before anything is pushed. Say what
was written and **which sections are thin**. Then ask ONE yes:

> *"Commit and push?"*

**After the push**, hand back the URL and the two lines to paste, and stop:

> It's at `https://<branch>--ux-design-xceldashboard.netlify.app/demos/<file>.html`.
>
> On the Hub's Design page -> Add link:
> **Title:** <the page's h1>
> **Note:** <the lede, trimmed to a sentence>

**The designer pastes it.** Never POST to the board for them — the same rule
`share-my-work` works under, and for the same reason.

**The Design row is for the branch while it is unshipped.** On the branch
build the page already lists on Branch Notes and in the demo bar's sheet;
once the branch ships it lists on `main`'s too, with nothing to paste.

**Running it again on the same branch** reads the existing page, diffs the
branch since it was written, and changes only what moved. Re-stamp the date.
The page stays a whole-page overview after the re-run — a reader who arrives
next month gets every part and the logic under it, with the diff folded in,
never a page that only makes sense to someone who saw the last one (2026-12-01,
Jillienne: "a general overview of just everything on the page and the logic
involved").

---

## Things never to do

- **Never invent a failure, a reason, a decision or an owner.** An empty
  section is a true statement; an invented one is a decision nobody made.
- **Never name a person or a date as the reason for something.** *"Because Jill
  decided on a Tuesday"* ends the conversation instead of explaining it. The
  reason is what the state is for and what goes wrong without it. Provenance
  belongs in the meta line and in code comments.
- **Never write a raw hex into the page's own chrome.** Inside `.xc`, pinned
  brand values are the point; everywhere else, use the page tokens.
- **Never post to the Design board**, and never hand back more than one link.
- **Never let the page claim to be live.** It is dated, and the build is the
  truth.
- **Never add a seventh section.** If something has no home in the six, it is
  either a change (02), a control (03), a state (04), a hazard (05) or a
  question (06). A bucket for leftovers is how the dev handoff grew to seven
  sections per component and then lost four of them again.

---

## Where this sits next to `dev-handoff-notes`

Today they are two things with two jobs, and both are worth having:

| | `branch-notes` | `dev-handoff-notes` |
|---|---|---|
| Output | one HTML file in `public/demos/` | one `.ts` file in `src/data/handoffs/` |
| Lands on | the Design board, as a link the designer pastes | the Development page, as a row |
| Reader | a stakeholder, a product person, a developer orienting | a developer building |
| Previews | hand-drawn specimens, pinned to real token values | the real component, live, registered |
| Unit | the branch | the feature |
| Size | one scroll | a page per component |

**What would have to be true before this replaces the handoff**, written down
now so the decision is made rather than drifted into:

1. **The specimens stop being drawings.** As long as the notes page draws its
   states by hand, the handoff is the only surface that cannot be wrong about
   what the component renders. Either the page renders the real component, or
   the handoff stays.
2. **The Markdown export has somewhere to go.** The handoff's Actions menu is
   how a developer gets the text into a ticket. A notes page is select-all and
   paste today, which works, but it is not the same promise.
3. **Status and placement move.** `devStatus` decides which Hub section a
   feature lands in and what the chip says. A `public/demos/` file carries no
   status at all — the Design board row is a link, not a state machine.
4. **Somebody says so, and it gets a date.** A quiet overlap is how two sources
   of truth are born, and two rows pointing at two descriptions of the same
   work destroy the answer.

Until all four are settled, **write both where a feature deserves both**, and
the notes page alone where the branch is an exploration rather than a feature
heading for a developer.
