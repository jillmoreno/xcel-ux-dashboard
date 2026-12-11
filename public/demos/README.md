# `public/demos/` — HTML served from the branch

Standalone HTML a designer wants the team, and eventually a stakeholder, to
look at. The React product app needs no folder — a branch of it is reviewable
at `<branch>--<site>.netlify.app/dashboard-rebrand?demo=1` — but a
hand-authored HTML page needs somewhere to be SERVED from, and this is it.

**Why not `public/prototypes/`?** That folder is 404'd on the public build
(`scripts/public-redirects.mjs`): it holds the finished FinServ explorations,
which are gated. This folder is deliberately NOT in that list, so a file here
is reachable from the public site — and therefore from the public site's
branch deploys, which is where a review link points.

## Two kinds of file live here

**Branch notes** (2026-12-01) — `<branch>.html`, written by the
`branch-notes` routine: what changed on the branch and why, where a reviewer
can click, every state drawn at once, what will trip a build, and what is
still open. Its masthead's one primary button opens the build, so the Design
board needs a single row per branch rather than one for the build and one for
the notes. `my-courses-card.html` is the page the style came from;
`transcripts-certificate-statuses.html` is the worked example the routine
points at.

**Explorations** — a hand-built argument about one surface, written directly.
`terms-modal.html` and `terms-address.html` are these.

## The flow

1. On your branch, add the file — say **"write branch notes"** and the routine
   writes it, or hand-author one.
2. Push. Netlify builds the branch; the file is at
   `https://<branch>--ux-design-xceldashboard.netlify.app/demos/<file>.html`.
3. On the full site, **Design → Add link**, paste that URL, title it, say who
   you are. The routine hands you the title and note to paste.

## What this folder is not

A dumping ground. **Every `.html` here is listed** (2026-12-11): the Hub's
Branch Notes page and the notebook icon on the demo controls bar both show this
folder, newest first, read from each page's `notes:*` meta tags — see the
`branch-notes` routine for the four tags. So a branch-notes page no longer
retires when its branch ships; it stays, dated, as the record of why. The
handoff on Development is still what a developer builds from. An exploration that
becomes a finished argument moves into `public/prototypes/`; one that becomes
a product surface moves into the React app. Nothing here gets a
`PROTOTYPE_FEATURES` row, and the smoke suites do not cover it.

(The section's id is still `demo`, which is why the folder and the endpoint
are named that way. It was called Refinement until 2026-11-21.)
