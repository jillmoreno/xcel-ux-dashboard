---
name: write-component-notes
description: Write a component's first living page — one standalone HTML file in public/components/<id>.html that says how one component works on main now, with its history drawn automatically from every branch notes page that changed it. Run it once per component, when it first deserves a page; after that, Ship updates the page and branch notes tag it. Tags the existing branch notes pages that touched the component, so its History fills in. Trigger on "write component notes", "write component notes for <component>", "component page for <component>", "make a component page", "start a living page for <component>", "/write-component-notes".
version: 0.1.0
author: UX Design — Colibri
last_updated: 2026-12-15
status: active (pilot)
---

# Routine: Write component notes

**ONE COMPONENT, ONE LIVING PAGE (2026-12-15).** Jillienne: *"I want notes made
for each branch, yes. But perhaps the notes shown in the prototype can also
include a centralized document based on one component, even if multiple
branches have touched it."* A component page is that document:
`public/components/<id>.html`, how the component works on `main` now. The
review rail's **Notes** sheet opens on it (By component), and the Hub's Branch
Notes page lists it.

**This routine is for the page's FIRST version only.** Three phrases, three
jobs, and they never overlap:

| Said | Does | Edits the component page? |
|---|---|---|
| **"Write component notes for …"** (this) | writes the page for a component that has none, and tags the branch notes that already touched it | creates it |
| **"Write branch notes"** | writes one branch's notes; tags `notes:components` if the branch changed a component that has a page | never |
| **"Ship …"** | folds the shipped branch's notes into "How it works now" | yes, the only routine that updates one |

⚠ **If the page already exists, stop.** Say it exists, link it, and say Ship
updates it. A branch that rewrites a shared page collides with every other
branch that rewrites it, which is the collision the sibling-file rule exists
to prevent. A factual error on a page that is already on `main` is fixed by
Jillienne, the same way as any other change to `main`.

---

## When a component deserves a page

- **Reviewers name it.** "The pacing card", "the bell", "the certificates
  card", not `AtlasPaceDatesColumn.tsx`. One page per thing a person points
  at, not one per file.
- **More than one branch has changed it, or soon will.** That is the case the
  page exists for. A component one branch built and nobody touched since is
  fully described by that branch's notes.
- **Not a whole screen.** "Atlas Home" is many components. If it is more than
  one thing a reviewer would point at, write a page for each of those things.

If the request does not meet these, say why in one line and ask whether to go
ahead anyway. Don't refuse: it is their call.

---

## The file

**`public/components/<id>.html`.** The id is kebab-case, named after what
reviewers call the component (`pacing-card`, `bell-dropdown`,
`certificates-card`). The id IS the file name, and it is what branch notes
write in `notes:components`, so pick it once and never rename it.

**Copy `public/components/pacing-card.html`.** It is the reference: the
same page tokens and fonts as every branch notes page, the masthead, the
jump nav, and the two scripts at the foot. **Carry the two scripts across
unchanged.** The History script takes the id from the file name, so it works
for any component as it is.

### The three tags in the `<head>`

```html
<meta name="component:title"   content="The pacing card">
<meta name="component:summary" content="The column left of the steps on Atlas Home — will you make your dates?">
<meta name="component:date"    content="2026-12-15">
```

| Tag | Value |
|---|---|
| `component:title` | the page's `h1`, as plain text |
| `component:summary` | one line, what the component answers or does — it is the line under the title in the Notes sheet |
| `component:date` | `YYYY-MM-DD`, today; Ship re-stamps it on every fold |

### The spine — this order

| | Section | What goes in it |
|---|---|---|
| — | **Masthead** | eyebrow (`XCEL · <surface> · component`), the title with the **Living page** tag, a lede that ends "This page is how it works on `main` today", **Open the build** (main's demo link, deep-linked to where the component is if it can be) and **Copy link to this page**. The meta line: `Component <id>` · `Built from <files>` · `Controls <demo/design bar controls that move it>` · `Current as of <date>, through <the last branch that changed it>` |
| — | **This branch proposes** | the hidden `#proposes` block, unchanged. The script shows it on a branch build whose notes name this component. Never fill it by hand. |
| 01 | **How it works now** | every part of it, in the order a learner reads it, one short panel each: what it shows and why it is that way. The present tense, as on `main` |
| 02 | **The rule** | only if the component has logic (a status, a priority, a threshold). The checks in order, first match wins. No logic, no section: renumber |
| 03 | **By stage** (or **States**) | a table: the stage or state · what the component does · **Set by** (the branch that made it so). Then one note: what it does not cover, and any other place still drawing an older version |
| 04 | **History** | the `#history-list` and the fallback line, unchanged. **Never write a row by hand.** The list is every branch notes page that tags this id |
| 05 | **Still open** | each question, where it bites, today's answer, a name against it. **Only when something is open:** with nothing open, leave the section and its nav link out, and don't list settled questions (2026-12-15, Jillienne, removing the Notifications page's "Nothing is open" table) |

Then the foot line, verbatim but for the id: *"Component page · <id>. Only
Ship rewrites "How it works now" …"*.

**No specimens of demo states.** A component page is prose and tables.
The drawings of every state, with the demo learner's figures in them, live in
the branch notes, dated, where going stale is honest. A living page that
draws those would be wrong the first time a branch ships without redrawing
them. Link to the branch notes in History instead.

**Template rows are the exception (2026-12-15, Jillienne, on the
Notifications page: "expand upon the UI for the different Types of
Notifications and the sample text template. We need to be more clear").**
Where a component is a pattern filled in many ways (a notification, a status
chip, an empty state), draw each type once as a **template**: its tone and
shape, the copy with the variable parts marked `{like this}`, one real
example under it, and what its action does. A template is the spec, not a
screenshot, so it stays right until the pattern changes, and Ship updates it
when it does. `public/components/notifications.html` section 05 is the
reference.

**Draw the component as it looks, in its real colours (2026-12-15,
Jillienne: "everything around the notifications should be in one notes
document, show how the dropdown would look etc, make the colors the correct
colors that are in the prototype").** A component page is the one document
for its component, so it opens with the component drawn: the closed and
open forms (the bell and its dropdown, the full page, any sheet it opens)
and its states (unread, all read, empty). Rules for those drawings:

- **Measure, never guess.** Open the build, read the computed styles
  (colours, sizes, radii, shadows) and the token values under the Atlas
  palette, and pin them in one `.xc` block whose comment gives the date they
  were read. Use the glyphs from `src/icons/` as inline SVG.
- **Pinned, not themed.** The drawings keep the product's colours in the
  page's dark theme too, because that is how the product looks.
- **The default demo learner on the default day only.** One set of figures,
  the one the handed-out link opens on. Other stages and personas still
  belong in branch notes.
- Ship redraws them when it folds a branch that changes how the component
  looks.

**Plain words.** The page is read by product people first. Name a file in the
meta line and in a "not covered" note; nowhere else.

---

## How to run it

**Step 0: read before asking.** Never ask what the code answers.

1. **Check `public/components/`.** If `<id>.html` exists, stop (see above).
2. **Find the component in the code.** Its file, any `…V2` siblings, the flags
   that choose between them (`FeatureFlagContext.tsx`), and the demo or design
   bar controls that move it. Describe **what is on `main`**: the flags' main
   defaults, not the branch's.
3. **Find its history.** Search `public/demos/*.html` for the component: by
   file name in the "Built from" meta line, by the name reviewers use, by the
   flags. Read each match and sort it into **changed it** (a section of the
   page is about it) or **only mentions it**.
4. **Read the dev handoffs** in `src/data/handoffs/` that cover it. The
   designer's own words there, and in the branch notes, are theirs: carry them
   across, trimmed, rather than rephrasing them.

Draft the whole page from that. Then ask, **one at a time**:

| | Ask | Goes in |
|---|---|---|
| **1** | *"I'll call it '<title>' and it covers <files>. Is that the thing you mean?"* | the id, the title, the meta line |
| **2** | *"Here's how I read it working on main today. Anything wrong or missing?"* Show 01 and 02 as plain sentences. | 01, 02 |
| **3** | *"These branches changed it: <list>. These only mention it: <list>. Tag the first group?"* | the `notes:components` tags |
| **4** | *"What's still open about it, and who decides?"* | 05 |

**Then, without asking:**

- Write `public/components/<id>.html`.
- **Tag each confirmed branch notes page.** Add
  `<meta name="notes:components" content="<id>">` directly under its
  `notes:branch` tag; if it already has one, append `, <id>`. Change nothing
  else on that page, and **do not re-stamp its date**: adding the tag is
  filing, not editing.
- Open the page in the preview, in both themes and at a phone width. Check that
  History lists exactly the tagged pages and that "This branch proposes" stays
  hidden.
- Run `npx tsc -b --noEmit` and `npx vitest run src/test/ComponentNotes.test.tsx
  src/test/BranchNotes.test.tsx`. `ComponentNotes.test.tsx` fails if the
  folder and the list disagree, or if a tag names a page that does not exist.

Say what was written, which branches are in History, and **which sections are
thin**. Then ask ONE yes:

> *"Commit and push?"*

**After the push**, hand back the link and stop:

> It's at `https://<branch>--ux-design-xceldashboard.netlify.app/components/<id>.html`,
> and in the Notes sheet on that build, under By component. It reaches `main`
> when the branch ships.

---

## Things never to do

- **Never update a component page that already exists.** That is Ship's job,
  and only Ship's.
- **Never write History by hand**, and never fill "This branch proposes".
  Both are drawn from the tags. A hand-kept list goes stale the first time
  a branch forgets to update it.
- **Never describe the branch you are on as if it were on `main`.** If this
  branch also changes the component, the page describes `main`, and the
  branch's own notes tag the id and show up as the proposal.
- **Never tag a page that only mentions the component.** History is the
  branches that changed it. A passing mention in History makes every entry
  less trustworthy.
- **Never invent a rule, a reason, a state or an owner.** An empty section is
  a true statement.
- **Never draw demo-state specimens beyond the default view.** Template rows
  and the measured drawings of the component are fine. See *No specimens of
  demo states* and *Draw the component as it looks*.
- **Never colour a drawing by eye.** Every value comes from the running build.
