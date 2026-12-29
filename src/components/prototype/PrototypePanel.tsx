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
 * ⚠ THE CONTROLS ARE NOT AUTHORING. Copy link, Open the build and the kebab
 * all ACT ON the one link; none of them changes it. That distinction is the
 * whole page — `PrototypePage.test.tsx` asserts there is no field, no form and
 * no control whose name is about adding or editing, which is the thing that
 * would quietly turn this back into a board.
 *
 * ── Why this page looks unlike the rest of the Hub ──────────────────────────
 * Jillienne, 2026-12-10, with a screenshot of Netlify's Projects grid: "make
 * them large square cards, grab a thumbnail image from the atlas home page …
 * Make the Prototype page slightly different then the rest of the pages on the
 * hub." Every other page is a list of rows — a board, a table, a handoff list —
 * because every other page is something you scan. This one holds a single
 * destination, and a row is the wrong shape for it: a row is an entry in a
 * list, and there is no list. So: a card the size of the thing it stands for,
 * with a picture of the product on it.
 *
 * ⚠ NO TINT BEHIND THE GRID, NO BADGE, NO BLURB — 2026-12-10, Jillienne on
 * the first cut: "i dont need the green background or the On Main link. or any
 * of the description Text in the white card space." What the card stands for
 * is a picture of itself; the sentence under it was saying in words what the
 * picture already showed.
 *
 * ⚠ THE FOOTER CARRIES THE PALETTE — same day, next pass: "make a footer to
 * that card for the title and links below, have the appearance color apply to
 * that section." So the shot sits on the card and everything else sits on
 * `--ux-accent`, with `--ux-on-accent` over it. Those two are AUTHORED AS A
 * PAIR for every palette and appearance in `UxDashboardPage.tsx` — Moss light
 * is a darkened teal on white, Moss dark is a light sage on ink — which is the
 * only reason a solid accent band is safe here. Never hard-code either side,
 * and never put a colour on this band that is not derived from `--ux-on-accent`:
 * a white border vanishes on a citron ground, and this band changes colour
 * eight ways.
 *
 * ⚠ THE THUMBNAIL IS A PICTURE, SO IT GOES STALE — `public/prototype-thumbs/
 * atlas-home.png`, captured from the running build on 2026-12-29 (first on 2026-12-10). Nothing
 * refreshes it, and nothing on the card says how old it is (the capture date
 * went with the blurb). The SHIPPED date beside it is live — it is the commit
 * the build was cut from — so the two can disagree, and when they do it is the
 * picture that is wrong. Re-capture it when Home changes shape; this comment
 * is the only place that will remind you.
 *
 * ── Why it is one card and not five ─────────────────────────────────────────
 * The Prototypes section this restores (`prototypes-section` in
 * `archivedItems.ts`, archived 2026-11-21) carried five rows — end to end,
 * invite, Atlas, Compass, admin — each with an owner, a scope tag, a Staged
 * tag read from Netlify and git, and a Main · Stage switch above them. None of
 * that comes back. The machinery was the reason the section was stripped; the
 * page is back because the one row at the top of it was worth keeping. The
 * grid is `auto-fill`, not `auto-fit`, so a second card would sit BESIDE this
 * one rather than this one stretching to fill the row.
 */

import { useEffect, useRef, useState } from 'react'
import { ArrowUpRightFromSquare, Check, MoreVertical } from '@/icons'
import {
  PROTOTYPE_HREF,
  PROTOTYPE_THUMB,
  absolutePrototypeHref,
  shippedLabel,
} from './prototypeLink'
import './prototypePanel.css'

const gridStyle: React.CSSProperties = {
  display: 'grid',
  /* The track is the card's square SIDE: 440 wide, and 440-ish tall once the
     4:3 shot, the title and the control row are stacked. Capped as well as
     floored so the one card cannot stretch across a wide Hub and stop being a
     card. */
  gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 440px))',
  gap: 22,
}

/** ⚠ THE BORDER IS IN `prototypePanel.css`, NOT HERE, AND THAT IS DELIBERATE.
 *  An inline `border` shorthand beats a stylesheet's `border-color`, so a hover
 *  rule that re-colours the edge silently does nothing — which is exactly what
 *  happened between 2026-12-10's two passes: the rule was there, the edge never
 *  changed, and the hover was a lift and a shadow only. Anything the hover or
 *  focus state needs to change lives in the stylesheet with it. */
const cardStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateRows: 'auto auto',
  borderRadius: 14,
  background: 'var(--ux-card)',
  overflow: 'hidden',
}

/** The shot is its own link; the footer holds the title, which is another.
 *  A `<button>` inside an `<a>` is invalid HTML, which is the whole reason the
 *  card is an `<article>` in parts rather than one big anchor. */
const mainLinkStyle: React.CSSProperties = {
  display: 'block',
  textDecoration: 'none',
  color: 'inherit',
}

const shotWrapStyle: React.CSSProperties = {
  aspectRatio: '4 / 3',
  borderBottom: '1px solid var(--ux-border-subtle)',
  background: 'var(--ux-bg)',
  overflow: 'hidden',
}

const shotStyle: React.CSSProperties = {
  display: 'block',
  width: '100%',
  height: '100%',
  /* `cover` with the origin at the top: the shot is wider than the frame, and
     the half worth seeing is the header and the course card, not the middle. */
  objectFit: 'cover',
  objectPosition: 'top center',
}

/** The band under the shot: title, date and controls, on the palette accent.
 *  `--ux-on-accent` is the only ink allowed here — see the note at the head of
 *  this file. */
const footStyle: React.CSSProperties = {
  display: 'grid',
  gap: 3,
  padding: '14px 16px 14px',
  background: 'var(--ux-accent)',
  color: 'var(--ux-on-accent)',
}

const cardTitleStyle: React.CSSProperties = {
  margin: 0,
  fontSize: 18,
  fontWeight: 650,
  letterSpacing: '.01em',
  /* ⚠ EXPLICIT, AND IT HAS TO BE. `tokens.css` colours every `h1`–`h4` with
     the BRAND's `--color-text-primary` — a dark ink — which beats the colour
     the footer sets on itself and leaves the title near-invisible on a dark
     accent. The inline value is what wins. */
  color: 'var(--ux-on-accent)',
}

const titleLinkStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  color: 'inherit',
  textDecoration: 'none',
}

/** 0.82 rather than a second token: the date is quieter than the title, and
 *  the accent band has no `--ux-text-3` equivalent that is guaranteed to be
 *  legible on it. Opacity keeps it derived from the ink that already passes. */
const stampStyle: React.CSSProperties = {
  margin: 0,
  fontSize: 12.5,
  opacity: 0.82,
}

const controlsStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  marginTop: 11,
}

const btnStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 7,
  padding: '7px 13px',
  borderRadius: 9,
  /* Every colour on this band is mixed FROM the ink, so it follows the accent
     wherever the accent goes. A literal white edge would disappear on a light
     palette and a literal dark one on a dark palette. */
  border: '1px solid color-mix(in srgb, var(--ux-on-accent) 38%, transparent)',
  background: 'transparent',
  color: 'var(--ux-on-accent)',
  font: 'inherit',
  fontSize: 13,
  fontWeight: 600,
  textDecoration: 'none',
  cursor: 'pointer',
  whiteSpace: 'nowrap',
}

const kebabStyle: React.CSSProperties = {
  ...btnStyle,
  padding: '7px 9px',
}

const menuStyle: React.CSSProperties = {
  position: 'absolute',
  right: 0,
  bottom: 'calc(100% + 6px)',
  zIndex: 2,
  minWidth: 184,
  display: 'grid',
  padding: 5,
  borderRadius: 10,
  border: '1px solid var(--ux-border)',
  background: 'var(--ux-card)',
  boxShadow: '0 10px 28px rgb(0 0 0 / 0.14)',
}

const menuItemStyle: React.CSSProperties = {
  display: 'block',
  width: '100%',
  padding: '8px 10px',
  borderRadius: 7,
  border: 0,
  background: 'transparent',
  color: 'var(--ux-text)',
  font: 'inherit',
  fontSize: 13,
  textAlign: 'left',
  textDecoration: 'none',
  cursor: 'pointer',
}

export function PrototypePanel() {
  const [copied, setCopied] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuWrapRef = useRef<HTMLDivElement>(null)

  /* "Link copied" for two seconds, then back — the same two the branch-notes
     pages use, long enough to read and short enough that a stale label never
     outlives the act. Cleared on unmount so a navigation mid-timeout does not
     set state on a gone component. */
  useEffect(() => {
    if (!copied) return
    const t = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(t)
  }, [copied])

  /* Click-away and Escape, because a menu that only closes by re-pressing its
     own button is a menu people leave open. `mousedown`, not `click`: a drag
     that starts inside and ends outside should not count as leaving. */
  useEffect(() => {
    if (!menuOpen) return
    const onDown = (e: MouseEvent) => {
      if (!menuWrapRef.current?.contains(e.target as Node)) setMenuOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  const copy = async () => {
    const url = absolutePrototypeHref()
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      /* A clipboard write needs a secure context and a user gesture, and it is
         refused rather than thrown in enough places to be worth a way out:
         show the address so it can be copied by hand rather than failing
         silently and looking broken. */
      window.prompt('Copy the prototype link', url)
    }
    setMenuOpen(false)
  }

  return (
    <div style={gridStyle}>
      <article className="cre-prototype-card" style={cardStyle}>
        <a
          className="cre-prototype-main"
          style={mainLinkStyle}
          href={PROTOTYPE_HREF}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open the prototype — the Atlas demo as it stands on main"
        >
          <div style={shotWrapStyle}>
            <img
              src={PROTOTYPE_THUMB}
              alt=""
              style={shotStyle}
              width={762}
              height={440}
              loading="lazy"
              decoding="async"
            />
          </div>
        </a>

        {/* THE FOOTER CARRIES THE PALETTE — 2026-12-10, Jillienne: "make a
            footer to that card for the title and links below, have the
            appearance color apply to that section." */}
        <footer style={footStyle}>
          <h3 style={cardTitleStyle}>
            <a
              className="cre-prototype-title"
              style={titleLinkStyle}
              href={PROTOTYPE_HREF}
              target="_blank"
              rel="noopener noreferrer"
            >
              The ATLAS DEMO
              <ArrowUpRightFromSquare
                size={13}
                aria-hidden
                style={{ flex: 'none', opacity: 0.7 }}
              />
            </a>
          </h3>
          <p style={stampStyle}>Shipped {shippedLabel()}</p>
          <div style={controlsStyle}>
            <a
              className="cre-prototype-btn"
              style={btnStyle}
              href={PROTOTYPE_HREF}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open the build
              <ArrowUpRightFromSquare size={12} aria-hidden style={{ flex: 'none' }} />
            </a>
            {/* `aria-live` on the button itself, so the label change is
                announced rather than only seen. */}
            <button
              type="button"
              className="cre-prototype-btn"
              style={btnStyle}
              onClick={copy}
              aria-live="polite"
            >
              {copied ? (
                <>
                  <Check size={12} aria-hidden style={{ flex: 'none' }} />
                  Link copied
                </>
              ) : (
                'Copy link'
              )}
            </button>
            <div ref={menuWrapRef} style={{ position: 'relative', marginLeft: 'auto' }}>
              <button
                type="button"
                className="cre-prototype-btn"
                style={kebabStyle}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label="More for the Atlas demo"
                onClick={() => setMenuOpen((o) => !o)}
              >
                <MoreVertical size={14} aria-hidden style={{ flex: 'none' }} />
              </button>
              {menuOpen && (
                /* ⚠ THIN ON PURPOSE, AND SAID SO. Two items is what this page
                   honestly has: the card already opens in a new tab and copies
                   its own address, so the menu holds the variants of those two
                   acts rather than invented ones. */
                <div role="menu" aria-label="The Atlas demo" style={menuStyle}>
                  <a
                    role="menuitem"
                    className="cre-prototype-menuitem"
                    style={menuItemStyle}
                    href={PROTOTYPE_HREF}
                    onClick={() => setMenuOpen(false)}
                  >
                    Open in this tab
                  </a>
                  <button
                    role="menuitem"
                    type="button"
                    className="cre-prototype-menuitem"
                    style={menuItemStyle}
                    onClick={copy}
                  >
                    Copy link
                  </button>
                </div>
              )}
            </div>
          </div>
        </footer>
      </article>
    </div>
  )
}
