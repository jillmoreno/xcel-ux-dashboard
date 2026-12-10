/**
 * Prototypes — the one link.
 *
 * ── What this page is ───────────────────────────────────────────────────────
 * The product as it stands on `main`, and nothing else. One link, authored in
 * this file, opening `/dashboard-rebrand?demo=1&journey=full` — the door the
 * end-to-end row used before the simple Hub, and the address `ship` makes true
 * every time it fast-forwards main.
 *
 * ── Why it is a file and not a board ────────────────────────────────────────
 * Jillienne, 2026-12-10: "add back the prototype page on the hub with this one
 * single link that only Jill can push to." The three link boards (Design,
 * Research, PRDs) take a row from anyone who opens them — a name typed into a
 * field, no identity behind it — so a board CANNOT hold "only Jillienne writes
 * here"; the roster is a dropdown, not a login. The lock that already exists is
 * git: `main` refuses a direct push from anyone but her (`.github/CODEOWNERS`
 * plus branch protection, and `.claude/hooks/protect-main.mjs` saying the same
 * in Claude), and this page's own file is one the framework hook refuses to let
 * anyone else edit. So the link is code. Changing it is a push to main, which
 * is the guarantee she asked for, enforced by the two guards the repo already
 * has rather than by a third one invented here.
 *
 * ── Why it is one link and not five ─────────────────────────────────────────
 * The Prototypes section this restores (`prototypes-section` in
 * `archivedItems.ts`, archived 2026-11-21) carried five rows — end to end,
 * invite, Atlas, Compass, admin — each with an owner, a scope tag, a Staged
 * tag read from Netlify and git, and a Main · Stage switch above them. None of
 * that comes back. The machinery was the reason the section was stripped; the
 * page is back because the one row at the top of it was worth keeping.
 */

import { ArrowUpRightFromSquare } from '@/icons'

/** The product on `main`. `journey=full` opens the end-to-end door rather than
 *  dropping a reviewer on a dashboard with no path through it — the same query
 *  the quiet Demo build link at the foot of the rail carries, deliberately, so
 *  the two cannot drift to different builds. */
export const PROTOTYPE_HREF = '/dashboard-rebrand?demo=1&journey=full'

const cardStyle: React.CSSProperties = {
  display: 'grid',
  gap: 14,
  padding: '22px 24px',
  borderRadius: 14,
  border: '1px solid var(--ux-border)',
  background: 'var(--ux-card)',
}

const eyebrowStyle: React.CSSProperties = {
  margin: 0,
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: '.09em',
  textTransform: 'uppercase',
  color: 'var(--ux-text-3)',
}

const titleStyle: React.CSSProperties = {
  margin: 0,
  fontSize: 20,
  fontWeight: 650,
  color: 'var(--ux-text)',
}

const bodyStyle: React.CSSProperties = {
  margin: 0,
  fontSize: 14,
  lineHeight: 1.55,
  color: 'var(--ux-text-2)',
  maxWidth: '62ch',
}

const ctaStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  justifySelf: 'start',
  padding: '10px 18px',
  borderRadius: 10,
  border: '1px solid transparent',
  background: 'var(--ux-accent)',
  color: 'var(--ux-on-accent)',
  fontSize: 14,
  fontWeight: 600,
  textDecoration: 'none',
}

const noteStyle: React.CSSProperties = {
  margin: 0,
  paddingTop: 14,
  borderTop: '1px solid var(--ux-border-subtle)',
  fontSize: 13,
  lineHeight: 1.6,
  color: 'var(--ux-text-3)',
  maxWidth: '62ch',
}

export function PrototypePanel() {
  return (
    <section aria-labelledby="prototype-link" style={cardStyle}>
      <p style={eyebrowStyle}>Final prototype — source of truth</p>
      <h2 id="prototype-link" style={titleStyle}>
        The XCEL LMS, as it stands on main
      </h2>
      <p style={bodyStyle}>
        Everything that has been shipped, and nothing that has not. A branch
        build on the Design board is someone&rsquo;s work in progress; this is
        the one address to hand to anyone outside the team.
      </p>
      <a style={ctaStyle} href={PROTOTYPE_HREF} target="_blank" rel="noopener noreferrer">
        Open the prototype
        <ArrowUpRightFromSquare size={14} aria-hidden style={{ flex: 'none' }} />
      </a>
      <p style={noteStyle}>
        There is no Add link here. This link moves when Jillienne ships a branch
        to <code>main</code> — <code>main</code> refuses a direct push from
        anyone else, which is what keeps this page one link rather than a board.
      </p>
    </section>
  )
}
