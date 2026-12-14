# `public/components/` — one living page per component (2026-12-14, the pilot)

Jillienne: *"I want notes made for each branch, yes. But perhaps the notes
shown in the prototype can also include a centralized document based on one
component, even if multiple branches have touched it."*

**Branch notes** (`public/demos/`) record one branch on one date and are never
rewritten. **A component page** (this folder) says how one component works
now, on `main`. They are linked by one tag: a branch notes page names the
components it changed in `<meta name="notes:components" content="pacing-card">`.

- **History is derived.** The page's History list is every branch notes page
  that names it. It is read at runtime from `/notes-index.json`, which
  `vite.config.ts` emits. Nobody maintains it by hand.
- **Only Ship edits these pages.** On a branch, the branch's notes are the
  proposed change, and a component page on that branch's build shows
  "This branch proposes" pointing at them. At Ship, the notes are merged into
  "How it works now" on `main`. Two designers never edit one shared document
  on two branches.
- **Listed** in the Branch notes sheet on the demo bar and on the Hub's Branch
  Notes page, under **By component**.

Each page carries three tags: `component:title`, `component:summary` (one
line) and `component:date` (the last time Ship updated it). Its id is the
file name. `pacing-card.html` is the pilot and the page to copy from.
`ComponentNotes.test.tsx` checks that the list matches this folder and that
every tag in a notes page has a page here.
