import { useMemo, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CalendarExclamation, ChevronDown, ChevronRight, CircleCheckRegular, CircleXRegular, DownloadRegular, FileCertificateRegular, TriangleExclamation, X } from '@/icons'
import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Sheet'
import { Toast } from '@/components/ui/Toast'
import { useAccount } from '@/context/AccountContext'
import { useFeatureFlag, useFeatureFlags } from '@/context/FeatureFlagContext'
import { profileFor } from '@/data/accountProfileFixtures'
import { ATLAS_HOME_COURSE_PARAM, atlasCoursesFor, atlasHomeStateFor } from '@/data/atlasCourseCards'
import { EXPIRY_FLAG_KEY } from '@/data/courseFixtures'
import { stateCertificateRule, type CertificateTerm } from '@/data/stateCertificateRules'
import { CertificatePreview } from './CertificatePreview'
import { TranscriptsEmptyStateV2 } from './TranscriptsEmptyStateV2'
import { useAtlasAccountPages } from './useAtlasAccountPages'
import { usePhoneLayout } from '@/components/layout/usePhoneLayout'
import { ATLAS_FIRST_CELL, ATLAS_NAME_CELL, ATLAS_TABLE_CARD, ATLAS_TD, ATLAS_TH, ATLAS_THEAD } from './atlasAccountTableStyles'
import {
  certificateExpiryCue,
  certificateStatus,
  certificateValidUntilFor,
  formatTranscriptDate,
  prelicensingTranscriptsFor,
  showingLabel,
  type TranscriptRecord,
} from '@/data/transcriptFixtures'

/**
 * CERTIFICATES & TRANSCRIPTS, TO THE PRD — 2026-11-25, Jillienne. A COPY of
 * `TranscriptsPanel` as Eric left it on 2026-11-19, taken to the Certificates
 * and Transcripts PRD (Chi Wang, Atlas Platform Space, §3a the table, §3b the
 * certificate and its statuses). The original is never edited; the flag
 * `transcripts-certificate-statuses` chooses between the two at both call
 * sites in `PlatformShell` — `?section=certificates` (the nav row) and
 * `?section=transcripts` (the profile dropdown) — so nobody collides with his
 * layout.
 *
 * Six changes, each against the PRD:
 *
 *   1. NO SEARCH, NO FILTERS, NO DOWNLOAD TRANSCRIPT — all three are "Later or
 *      elsewhere" in the PRD for 12 January. The count stays: with the filters
 *      gone it is the only thing that says how much history there is. The print
 *      route and its sheet stand; this page just stops linking to them
 *      (Archive row `transcripts-search-filters-export`).
 *   2. THE PROGRAM OPENS THE COURSE (§3a field 1) — a link to `/courses/{id}`,
 *      the nearest route this prototype has to "Learner Home"; a row with no
 *      course is text. The mismatch is an open question on the handoff.
 *   3. ONE EMPTY STATE, before the first completion, linking to My Courses —
 *      the "no results" case left with the search and the filters.
 *   4. FIVE CERTIFICATE STATUSES in the Certificate cell (§3b's three plus
 *      Address required and Voided), derived by `certificateStatus`. Valid
 *      until stays INSIDE the cell as Eric drew it on 2026-11-19 — a deliberate
 *      divergence from §3a field 8's separate column, flagged on the handoff.
 *   5. REAL EXPIRY from the states' rules (`stateCertificateRules.ts`) in place
 *      of the invented five months and the three no-expiry ids.
 *   6. CHI'S SUB-HEADING at the top; the "not official" disclaimer gone, not
 *      reworded — it told a learner this page was no substitute for a signed
 *      certificate, on a page that now hands her the certificate (Archive row
 *      `transcripts-not-official-disclaimer`, with the copy).
 *
 * The rows are the PRD's pre-licensing history (`prelicensingTranscriptsFor`),
 * a sibling of the CE list the original and the print route still read.
 *
 * THE ROW OPENS A SHEET (2026-11-30, Jillienne: "explore the concept of using a
 * sheet view for this table. Look at the my purchases table, and mirror this
 * table to follow the same hover ui/ux") — the design bar's
 * `transcripts-row-sheet`. On Sheet, the My Purchases ledger's pattern
 * (`PurchasesLedgerPanel`): the whole row is the target, with its hover wash,
 * left accent, focus ring and trailing chevron; the row shows the status only;
 * the sheet carries the record's facts, the status's explanation and its one
 * action, and the course link — moved off the program name (her call: "Move
 * into the sheet"), so nothing in the row competes with the row's click.
 * Inline draws the row as it was, for comparison.
 */
export function TranscriptsPanelV2() {
  const { brand } = useAccount()
  const [params] = useSearchParams()
  const rows0 = useMemo(() => prelicensingTranscriptsFor(brand), [brand])
  const [sort, setSort] = useState<SortState>({ key: 'completedDate', dir: 'desc' })
  /* In the learning pages' layout (2026-11-03, Eric's request): the table framed by the cards' 1px rule all round, its
     column titles sitting on the header's bottom line, and that line 1px rather than 2. */
  const atlasFrame = useAtlasAccountPages()
  const cell = atlasFrame ? ATLAS_TD : BODY_CELL
  // The design bar's row control (2026-11-30) — see the file note.
  const rowMode = useFeatureFlag('transcripts-row-sheet').variant
  /* THE EMPTY STATE ON A TOGGLE (2026-12-01, Jillienne) — the design bar shows the page as a new learner sees it, without
     emptying the demo rows. */
  const forceEmpty = useFeatureFlag('transcripts-empty-state').enabled
  // The sheet with a rendering of the certificate above the facts (2026-11-30, the third choice) — to compare.
  const showCertificate = rowMode === 'certificate'
  const [openId, setOpenId] = useState<string | null>(null)
  /* THE CERTIFICATE OPENED IN A NEW TAB (2026-12-01, Jillienne, on the shell's red "You're in the Dashboard Rebrand"
     toast catching the link: "Change this to a Certificate will open in a new tab as a pdf. also change the toaster to
     green success"): the link opens, and a green toast says where it went. */
  const [opened, setOpened] = useState<'certificate' | 'transcript' | null>(null)
  /* DOWNLOAD TRANSCRIPT, QUIETLY (2026-12-01, Jillienne, on the audit's second finding: "option 1, build it") — a text link
     beside the count, opening the pre-licensing transcript's print view in a new tab, so the "Transcripts" half of the
     page's name has a document behind it again. Not the 2026-11-19 button with its export sheet (Archive row
     transcripts-search-filters-export); on the design bar, on by default. */
  const downloadLink = useFeatureFlag('transcripts-download-link').enabled
  /* STATUS AND CERTIFICATE AS TWO COLUMNS (2026-12-01, Jillienne: "separate the status and the link") — `StatusCell` and
     `CertificateLinkCell`; the two one-column cells stay on the design bar as the other choices — see `CertificateCell`. */
  const cellMode = useFeatureFlag('transcripts-cell-columns').variant
  const twoColumns = cellMode !== 'status-first' && cellMode !== 'link-first'
  const statusFirst = cellMode === 'status-first'
  /* THE PHONE GETS A CARD LIST (2026-12-01, Jillienne, on the audit's ninth finding — "The table renders at 924 px inside a
     247 px frame, so the Certificate column is the last thing a learner scrolls to, and a learner at an exam site is on a
     phone … A card list with status first on narrow widths is the fix": "yes option 1"). The same switch as Home's — the
     design bar's Breakpoint at Mobile, or a live window no wider than 640 — and no flag of its own. */
  const phone = usePhoneLayout()
  const openRow = useMemo(() => rows0.find((r) => r.id === openId) ?? null, [rows0, openId])

  const rows = useMemo(() => {
    if (!sort.key) return rows0
    const dir = sort.dir === 'asc' ? 1 : -1
    const key = sort.key
    return [...rows0].sort((a, b) => {
      if (key === 'hours') return (hoursOf(a) - hoursOf(b)) * dir
      if (key === 'score') return (scoreOf(a) - scoreOf(b)) * dir
      if (key === 'licenseLine') return lineOf(a).localeCompare(lineOf(b)) * dir
      return String(a[key]).localeCompare(String(b[key])) * dir
    })
  }, [rows0, sort])

  const toggleSort = (key: SortKey) =>
    setSort((prev) => (prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }))
  const ariaSort = (key: SortKey): 'ascending' | 'descending' | 'none' =>
    sort.key !== key ? 'none' : sort.dir === 'asc' ? 'ascending' : 'descending'

  /* MY COURSES, INSIDE THE SHELL. The PRD's empty state links to My Courses; the product route is `/my-learning/courses`,
     and `AppLayout` blocks `/my-learning/*` from inside the rebrand with a toast — the dead end the My Courses card's
     View Certificate hit on 2026-11-23. So the link is the shell's own page, the rest of the query kept. */
  const myCoursesTo = useMemo(() => {
    const next = new URLSearchParams(params)
    next.set('section', 'courses')
    next.delete('coursePage')
    return `?${next.toString()}`
  }, [params])
  /* THE PROGRAM ACTIVATES THE COURSE ON HOME (2026-12-01, Jillienne: "clicking on this will activate the course in the
     Atlas home") — what a My Courses card does: Home opens on `?atlasCourse=` with that course, and the demo bar's Progress
     and Expires are set to the card's nearest presets on the way (`atlasHomeStateFor`), as the card's own open does in
     PlatformShell. That answers the PRD's "Learner Home": it is Home with the course active. */
  const { setVariant } = useFeatureFlags()
  const homeTo = (courseId: string) => {
    const next = new URLSearchParams(params)
    next.delete('section')
    next.delete('coursePage')
    next.set(ATLAS_HOME_COURSE_PARAM, courseId)
    return `?${next.toString()}`
  }
  const presetHomeFor = (courseId: string) => {
    const card = atlasCoursesFor(brand).find((c) => c.id === courseId)
    if (!card) return
    const { progress, expiry } = atlasHomeStateFor(card)
    setVariant('atlas-v3-progress', progress)
    setVariant(EXPIRY_FLAG_KEY, expiry)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* THE SUB-HEADING (Chi, 2026-11-25, verbatim) under the shell's H1. The disclaimer that led the 2026-11-19 page is
          gone, not reworded — see the file note. */}
      <p style={SUBHEADING} data-testid="transcripts-subheading">
        See how you did in every program you’ve completed, and download the certificates you need for your state exam or
        license.
      </p>

      {forceEmpty || rows.length === 0 ? (
        /* ONE EMPTINESS (PRD §3a): before the first completion, the page says what will appear here and links to My
           Courses. "No results" went with the search and the filters. My Courses' no-courses card by value (2026-12-01,
           Jillienne: "follow similar UI"); the copy is a DRAFT, handed back on the handoff. */
        <TranscriptsEmptyStateV2 to={myCoursesTo} />
      ) : (
        /* THE COUNT AND THE TABLE AS ONE BLOCK, as wide as the table (2026-11-19). */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, width: 'fit-content', maxWidth: '100%' }}>
          {/* THE COUNT, AND THE QUIET DOWNLOAD BESIDE IT (2026-12-01) — the link at the row's right edge, in the View
              Certificate style with the download glyph; it opens the print view in a new tab past the shell's link guard,
              which lets /print/ through. */}
          <div style={COUNT_ROW}>
            <span style={countStyle}>{showingLabel(rows.length)}</span>
            {downloadLink ? (
              <a
                href="/print/transcript/prelicensing"
                target="_blank"
                rel="noreferrer"
                className="cre-transcript-link"
                style={VIEW_LINK}
                onClick={() => setOpened('transcript')}
                data-testid="transcript-download-link"
              >
                <DownloadRegular size={14} aria-hidden />
                Download Transcript
              </a>
            ) : null}
          </div>
          {/* AS WIDE AS ITS COLUMNS (2026-11-19, Eric) — the card hugs the table, the table hugs its columns; never wider than
              the page. */}
          {/* …and where the page is narrower than the columns' floors (a 1190 window beside the account nav), the card scrolls
              sideways rather than running past its edge (2026-11-30). */}
          {phone ? (
            <PhoneCards
              rows={rows}
              twoColumns={twoColumns}
              statusFirst={statusFirst}
              courseTo={homeTo}
              onCourse={presetHomeFor}
              onOpen={setOpenId}
              onView={() => setOpened('certificate')}
            />
          ) : (
          <div style={{ ...(atlasFrame ? ATLAS_TABLE_CARD : tableWrapStyle), width: 'fit-content', maxWidth: '100%', overflowX: 'auto' }}>
            <table className={atlasFrame ? 'cre-atlas-table' : undefined} style={{ width: 'auto', borderCollapse: 'collapse', fontFamily: 'var(--font-body)' }}>
              <caption className="cre-visually-hidden">Completed programs and their certificates</caption>
              <thead style={atlasFrame ? ATLAS_THEAD : undefined}>
                <tr>
                  {COLUMNS.map((col, i) => {
                    const active = sort.key === col.key
                    return (
                      <th
                        key={col.key}
                        scope="col"
                        aria-sort={ariaSort(col.key)}
                        style={
                          atlasFrame
                            ? { ...ATLAS_TH, verticalAlign: 'bottom', ...(i === 0 && ATLAS_FIRST_CELL), ...col.cellStyle, ...fit(i) }
                            : { ...HEADER_CELL, ...(i === 0 && { paddingLeft: 24 }), ...col.cellStyle, ...fit(i) }
                        }
                      >
                        <button type="button" onClick={() => toggleSort(col.key)} style={headerButtonStyle}>
                          {col.label}
                          <ChevronDown
                            size={12}
                            aria-hidden
                            style={{
                              flexShrink: 0,
                              opacity: active ? 1 : 0.35,
                              transform: active && sort.dir === 'desc' ? 'rotate(180deg)' : 'none',
                              transition: 'transform 120ms ease',
                            }}
                          />
                        </button>
                      </th>
                    )
                  })}
                  {/* STATUS, THEN CERTIFICATE (2026-12-01, Jillienne): the status with its date in one column, the link in the
                      next. One-column modes keep 2026-11-19's single Certificate column. Neither is sortable. */}
                  {twoColumns ? (
                    <>
                      <th scope="col" style={atlasFrame ? { ...ATLAS_TH, verticalAlign: 'bottom', ...STATUS_COLUMN } : { ...HEADER_CELL, ...STATUS_COLUMN }}>
                        {/* "Certificate Status" (2026-12-01, Jillienne, on the "Status" header) — the status is the certificate's, not the row's. */}
                        Certificate Status
                      </th>
                      <th scope="col" style={atlasFrame ? { ...ATLAS_TH, verticalAlign: 'bottom', ...LINK_COLUMN } : { ...HEADER_CELL, ...LINK_COLUMN }}>
                        Certificate
                      </th>
                    </>
                  ) : (
                    <th scope="col" style={atlasFrame ? { ...ATLAS_TH, verticalAlign: 'bottom', ...fit(COLUMNS.length) } : { ...HEADER_CELL, ...fit(COLUMNS.length) }}>
                      Certificate
                    </th>
                  )}
                  {/* The chevron column has no label — it is an affordance, and a header over it would imply something
                      sortable (the ledger's own note). */}
                  <th scope="col" style={{ ...(atlasFrame ? ATLAS_TH : HEADER_CELL), paddingLeft: 0, paddingRight: LAST_CELL_PAD }}>
                    <span className="cre-sr-only">Open details</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const open = () => setOpenId(row.id)
                  return (
                  /* THE ROW IS THE TARGET — the ledger's `.cre-gift-table-row` (its wash, accent and focus ring), focusable,
                     Enter and Space open it. No `role="button"`: that would override the <tr>'s row role and break table
                     navigation for a screen reader (the ledger's reasoning). The inline row — the actions in the cell, no
                     sheet — was the design bar's third choice until 2026-12-01 (Jillienne: "remove this option"); Archive
                     row `transcripts-row-inline-actions`. */
                  <tr
                    key={row.id}
                    data-certificate-status={certificateStatus(row)}
                    className="cre-gift-table-row"
                    tabIndex={0}
                    aria-haspopup="dialog"
                    onClick={open}
                    onKeyDown={(e: KeyboardEvent<HTMLTableRowElement>) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        open()
                      }
                    }}
                  >
                    {/* THE PROGRAM OPENS THE COURSE (PRD §3a field 1). `/courses/:id` is the nearest route to "Learner Home"
                        this prototype has — see the handoff. A row with no course in the library is text, not a dead link.
                        On the Sheet row too, since 2026-11-30 (Jillienne: "The program should be a link like the view
                        certificate"), in the link's blue; it stops its click so the sheet does not open with it. */}
                    <th scope="row" style={atlasFrame ? { ...ATLAS_TD, ...ATLAS_FIRST_CELL, ...ATLAS_NAME_CELL, ...fit(0) } : { ...BODY_CELL, ...TITLE_CELL, ...fit(0) }}>
                      {row.courseId ? (
                        <Link
                          to={homeTo(row.courseId)}
                          className="cre-transcript-link"
                          style={PROGRAM_LINK}
                          onClick={(e) => {
                            e.stopPropagation()
                            presetHomeFor(row.courseId!)
                          }}
                          data-testid="transcript-program-link"
                        >
                          {row.title}
                        </Link>
                      ) : (
                        row.title
                      )}
                    </th>
                    <td style={{ ...cell, ...fit(1) }}>{lineOf(row)}</td>
                    <td style={{ ...cell, ...fit(2) }}>{row.state}</td>
                    {/* Centred under the word "Hours" (2026-11-19, Eric) — see HOURS_UNDER_LABEL. Zero is printed. */}
                    <td style={{ ...cell, ...NUMERIC_CELL, ...fit(3) }}>
                      <span style={HOURS_UNDER_LABEL}>{hoursOf(row)}</span>
                    </td>
                    <td style={{ ...cell, ...fit(4) }}>{formatTranscriptDate(row.completedDate)}</td>
                    <td style={{ ...cell, ...NUMERIC_CELL, ...fit(5) }}>
                      <span style={SCORE_UNDER_LABEL}>{scoreOf(row)}%</span>
                    </td>
                    {twoColumns ? (
                      <>
                        <td style={{ ...cell, ...STATUS_COLUMN }} data-testid="transcript-status-cell">
                          <StatusCell row={row} />
                        </td>
                        <td style={{ ...cell, ...LINK_COLUMN }} data-testid="transcript-certificate-cell">
                          <CertificateLinkCell row={row} onView={() => setOpened('certificate')} />
                        </td>
                      </>
                    ) : (
                      <td style={{ ...cell, ...fit(COLUMNS.length) }}>
                        <CertificateCell row={row} statusFirst={statusFirst} onView={() => setOpened('certificate')} />
                      </td>
                    )}
                    <td style={{ ...cell, paddingLeft: 0, paddingRight: LAST_CELL_PAD, textAlign: 'right' }}>
                      <ChevronRight size={14} aria-hidden style={{ color: 'var(--color-neutral-600)' }} />
                    </td>
                  </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          )}
        </div>
      )}

      {/* The row's sheet (2026-11-30) — mounted whenever a row is chosen; `Sheet` owns Escape and the backdrop. */}
      <Toast
        open={opened != null}
        onClose={() => setOpened(null)}
        tone="success"
        title={opened === 'transcript' ? 'Transcript opened in a new tab' : 'Certificate opened in a new tab'}
      >
        {opened === 'transcript'
          ? 'Your transcript opens as a PDF in a new tab. Save or print it from there.'
          : 'Your certificate opens as a PDF in a new tab. Save or print it from there.'}
      </Toast>
      <Sheet open={openRow != null} onClose={() => setOpenId(null)} title={openRow?.title ?? 'Certificate'}>
          {openRow && (
            <CertificateSheetBody
              row={openRow}
              onClose={() => setOpenId(null)}
              showCertificate={showCertificate}
              courseTo={openRow.courseId ? homeTo(openRow.courseId) : null}
              onCourse={openRow.courseId ? () => presetHomeFor(openRow.courseId!) : undefined}
              onView={() => setOpened('certificate')}
              twoColumns={twoColumns}
            />
          )}
        </Sheet>
    </div>
  )
}

/**
 * THE PHONE'S CARD LIST (2026-12-01) — one card per completion, in the table's own order (Jillienne, the same afternoon:
 * "Program at the top, License Line, State, Hours, Next line should be Completed mm.dd.yyyy and score, next line is
 * status, and link should be bottom right of card"): the program as the link with the chevron beside it, then "Life ·
 * Ohio · 20 hrs", then "Completed 12/4/2025 · 88%", then the status with its date on one line, then
 * View Certificate (or None Issued) on the next, at the card's bottom right. For a morning the status led the card. The card is the
 * target, as the row is on the desktop: tap, Enter or Space open the same sheet, which takes the phone's width as every
 * sheet does. The program link and View Certificate stop their taps, as on the row. The sub-heading, the count and
 * Download Transcript stay above the list; the empty state is the same card.
 */
function PhoneCards({
  rows,
  twoColumns,
  statusFirst,
  courseTo,
  onCourse,
  onOpen,
  onView,
}: {
  rows: readonly TranscriptRecord[]
  twoColumns: boolean
  statusFirst: boolean
  courseTo: (courseId: string) => string
  onCourse: (courseId: string) => void
  onOpen: (id: string) => void
  onView: () => void
}) {
  return (
    <ul style={PHONE_LIST} data-testid="transcripts-phone-list">
      {rows.map((row) => (
        <li
          key={row.id}
          data-certificate-status={certificateStatus(row)}
          className="cre-gift-table-row"
          style={PHONE_CARD}
          tabIndex={0}
          aria-haspopup="dialog"
          onClick={() => onOpen(row.id)}
          onKeyDown={(e: KeyboardEvent<HTMLLIElement>) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onOpen(row.id)
            }
          }}
        >
          <div style={PHONE_CARD_TOP}>
            {row.courseId ? (
              <Link
                to={courseTo(row.courseId)}
                className="cre-transcript-link"
                style={{ ...PROGRAM_LINK, ...PHONE_PROGRAM }}
                onClick={(e) => {
                  e.stopPropagation()
                  onCourse(row.courseId!)
                }}
                data-testid="transcript-program-link"
              >
                {row.title}
              </Link>
            ) : (
              <span style={PHONE_PROGRAM}>{row.title}</span>
            )}
            <ChevronRight size={14} aria-hidden style={{ color: 'var(--color-neutral-600)', flexShrink: 0, marginTop: 3 }} />
          </div>
          <span style={PHONE_META}>
            {lineOf(row)} · {row.state} · {hoursOf(row)} hrs
          </span>
          <span style={PHONE_META}>
            Completed {formatTranscriptDate(row.completedDate)} · {scoreOf(row)}%
          </span>
          <div style={PHONE_CARD_FOOT}>
            {twoColumns ? (
              /* The two columns as the card's last two lines: the status and its date on one line, then the link (or
                 None Issued) on the next, at the card's bottom right. */
              <>
                <StatusCell row={row} inline />
                <span style={PHONE_CARD_LINK}>
                  <CertificateLinkCell row={row} onView={onView} />
                </span>
              </>
            ) : (
              <CertificateCell row={row} statusFirst={statusFirst} onView={onView} />
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}

/**
 * THE ROW'S SHEET (2026-11-30) — the My Purchases receipt sheet's shape (`ReceiptSheetBody`): Close top left, the program
 * as the title, one subtitle line of facts, a rule, the body, and a footer with the status's one primary action. The body
 * is the record's facts as a list, then the status in a sentence — the state's own rule in words, since that is what
 * decides the date. The course link lives here, not on the program name (Jillienne, 2026-11-30: "Move into the sheet").
 *
 * ONE PRIMARY BUTTON, OR NONE (2026-11-30, Jillienne: "should only show a primary button. Download Certificate if that
 * option is available"): Download Certificate on Ready and Expired, and no footer otherwise. The course link is a text
 * link under the status, not a second button.
 *
 * AN ACTION STANDING BETWEEN HER AND THE CERTIFICATE GETS A BOX (2026-11-30, Jillienne: "if there is an action required
 * for the user to receive the certificate, the sheet will have a similar message like the Purchase Extension of the
 * course sheet") — `CertificateActionBox`, the course sheet's deadline box by value: the tone's ground and edge, the
 * icon and heading in the tone's ink, one line, the action inside the box. Address required (amber: add the address);
 * Expired (neutral: retake the course). Add Home Address is drawn, not wired — the ledger's Download Receipt is the same.
 *
 * DOWNLOAD CERTIFICATE OPENS THE PRINT VIEW (2026-12-01, Jillienne: "have Download Certificate do the same" as View
 * Certificate) — `/print/certificate/:id` in a new tab, `noopener`, and the panel's green toast; the print page's Save as
 * PDF is the download until there is a certificate document.
 */
function CertificateSheetBody({
  row,
  onClose,
  showCertificate = false,
  courseTo,
  onCourse,
  onView,
  twoColumns = false,
}: {
  row: TranscriptRecord
  onClose: () => void
  showCertificate?: boolean
  /** Home with this course active — the panel builds it; `null` when the row has no course. */
  courseTo: string | null
  /** Sets the demo bar's presets for that course on the way, as the card's open does. */
  onCourse?: () => void
  /** Download Certificate was followed — the panel shows its toast. */
  onView?: () => void
  /** The facts split as the table does (2026-12-01): a Status row, and a Certificate row only where there is no document. */
  twoColumns?: boolean
}) {
  const { brand, membership } = useAccount()
  const learner = useMemo(() => profileFor(brand, membership === 'member').personal.name, [brand, membership])
  const status = certificateStatus(row)
  const until = certificateValidUntilFor(row)
  const rule = stateCertificateRule(row.state)
  const term = rule?.term ? termWords(rule.term) : null
  const primary =
    status === 'ready' || status === 'expired' || status === 'not-required' ? (
      <Button
        variant="primary"
        size="md"
        onClick={() => {
          window.open(`/print/certificate/${row.id}`, '_blank', 'noopener,noreferrer')
          onView?.()
        }}
        style={SHEET_BUTTON}
        data-testid="certificate-download"
      >
        Download Certificate
      </Button>
    ) : null
  const facts: [string, string][] = [
    ['License line', lineOf(row)],
    ['State', row.state],
    ['Hours', String(hoursOf(row))],
    ['Completed', formatTranscriptDate(row.completedDate)],
    ['Final score', `${scoreOf(row)}%`],
    [twoColumns ? 'Certificate Status' : 'Certificate', status === 'voided' && row.voidedOn ? `Voided ${formatTranscriptDate(row.voidedOn)}` : withCue(statusLabel(status, until), row)],
    ...(twoColumns && status === 'none-issued' ? ([['Certificate', 'None Issued']] as [string, string][]) : []),
  ]
  const explanation =
    status === 'ready'
      ? until
        ? `Your certificate is ready. ${row.state} certificates are valid ${term} from completion, so this one is good until ${formatTranscriptDate(until)}.`
        : `Your certificate is ready. ${row.state} certificates don’t expire.`
      : status === 'expired'
        ? `This certificate expired on ${until ? formatTranscriptDate(until) : 'its valid-until date'} — ${row.state} certificates are valid ${term} from completion. Retake the course to sit the exam. You can still download it for your records.`
        : status === 'not-required'
          ? `Your certificate of completion is ready and doesn’t expire. ${row.state} doesn’t ask for one to license you, so keep it for your records.`
          : status === 'address-required'
            ? `${row.state} releases the certificate against a home address, and there isn’t one on file yet. Add your address to release it.`
            : status === 'none-issued'
              ? /* DRAFT (2026-12-01) — what leads to no certificate is undefined; see the handoff. */
                'No certificate was issued for this completion.'
              : /* DRAFT — the PRD does not define what voids a certificate; see the handoff. */
              row.voidedOn
                ? `This certificate was voided on ${formatTranscriptDate(row.voidedOn)}.`
                : 'This certificate has been voided.'
  return (
    <div className="cre-account-actions" style={{ display: 'contents' }}>
      <header style={SHEET_HEADER}>
        <button type="button" aria-label={`Close details for ${row.title}`} onClick={onClose} className="cre-sheet-close" style={SHEET_CLOSE}>
          <X size={14} aria-hidden />
          Close
        </button>
        <h2 style={SHEET_TITLE}>{row.title}</h2>
        <p style={SHEET_SUBTITLE}>
          {lineOf(row)} · {row.state} · Completed {formatTranscriptDate(row.completedDate)}
        </p>
      </header>
      <div aria-hidden style={{ height: 1, background: 'var(--color-border-subtle)' }} />
      <div style={SHEET_BODY}>
        {/* THE CERTIFICATE, RENDERED (2026-11-30, the design bar's third choice) — where there is one: Ready and Expired. A
            preview drawn from the record, not a document: there is no certificate PDF in this repo. */}
        {showCertificate && (status === 'ready' || status === 'expired' || status === 'not-required') ? (
          <CertificatePreview row={row} learner={learner} expired={status === 'expired'} until={until} />
        ) : null}
        <dl style={FACTS} data-testid="certificate-sheet-facts">
          {facts.map(([term, value]) => (
            <div key={term} style={FACT_ROW}>
              <dt style={FACT_TERM}>{term}</dt>
              <dd style={FACT_VALUE}>{value}</dd>
            </div>
          ))}
        </dl>
        {status === 'address-required' || status === 'expired' ? (
          <CertificateActionBox row={row} status={status} until={until} term={term} courseTo={courseTo} onCourse={onCourse} />
        ) : (
          <p style={EXPLANATION} data-testid="certificate-sheet-status">
            {explanation}
          </p>
        )}
        {/* The course, as a text link (the program's link, moved in here — 2026-11-30) — not a second button. On an Expired
            row the box's Retake the Course is the link. */}
        {courseTo && status !== 'expired' ? (
          <Link to={courseTo} onClick={onCourse} className="cre-transcript-link" style={COURSE_LINK} data-testid="certificate-sheet-course">
            Open the course
            <ChevronRight size={12} aria-hidden />
          </Link>
        ) : null}
      </div>
      {primary ? <footer style={SHEET_FOOTER}>{primary}</footer> : null}
    </div>
  )
}

/**
 * THE ACTION BOX (2026-11-30) — the course sheet's deadline box (AtlasCourseCardFigmaV2's SheetExtensionBox), by value.
 * Address required: amber, the triangle, "Home address required", the state's line, Add Home Address outlined in the
 * tone (drawn, not wired — the address step has no route of its own). Expired: neutral, the calendar mark, the date,
 * the retake line, and Retake the Course outlined in the tone where the course is in the library.
 *
 * ⚠ BOTH BOX BUTTONS ARE SECONDARY (2026-12-01, Jillienne, on the audit's seventh finding — the Expired sheet drew two
 * primaries, the box's Retake the Course and the footer's Download Certificate, against her 2026-11-30 one-primary
 * rule: "Change the retake the course button to a secondary style"). Download Certificate in the footer is the sheet's
 * one primary; the box's action is outlined in its tone, as Add Home Address already was.
 */
function CertificateActionBox({
  row,
  status,
  until,
  term,
  courseTo,
  onCourse,
}: {
  row: TranscriptRecord
  status: 'address-required' | 'expired'
  until: string | null
  term: string | null
  courseTo: string | null
  onCourse?: () => void
}) {
  const expired = status === 'expired'
  const tone = expired ? BOX_ENDED : BOX_SOON
  const Icon = expired ? CalendarExclamation : TriangleExclamation
  return (
    <div style={{ ...BOX, ...tone.box }} data-testid="certificate-action-box" data-tier={expired ? 'expired' : 'soon'}>
      <p style={{ ...BOX_HEAD, color: tone.ink }}>
        <Icon size={15} aria-hidden style={{ flex: 'none' }} />
        {expired ? `Certificate expired ${until ? formatTranscriptDate(until) : ''}`.trim() : 'Home address required'}
      </p>
      <p style={BOX_LINE}>
        {expired
          ? `${row.state} certificates are valid ${term} from completion. Retake the course to sit the exam; you can still download this one for your records.`
          : `${row.state} releases your certificate once a home address is on file.`}
      </p>
      {expired ? (
        courseTo ? (
          <Link to={courseTo} onClick={onCourse} style={{ ...BOX_BUTTON, borderColor: tone.ink, color: tone.ink }} data-testid="certificate-action">
            Retake the Course
          </Link>
        ) : null
      ) : (
        <button
          type="button"
          onClick={() => console.info('transcripts:add-home-address', row.id)}
          style={{ ...BOX_BUTTON, borderColor: tone.ink, color: tone.ink }}
          data-testid="certificate-action"
        >
          Add Home Address
        </button>
      )}
    </div>
  )
}
/* The course sheet's box, by value (AtlasCourseCardFigmaV2): 14 / 16 inside, 9 corners, a 1 edge; the heading 14 Bold with
   its icon; the line 13 over 20; the tones Home's — Warning 700 on Warning 100 with its 300 edge, Neutral 800 on 100 / 200. */
const BOX: CSSProperties = { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6, padding: '14px 16px', borderRadius: 9, borderStyle: 'solid', borderWidth: 1 }
const BOX_HEAD: CSSProperties = { margin: 0, display: 'inline-flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: '20px', fontWeight: 700 }
const BOX_LINE: CSSProperties = { margin: '0 0 6px', fontFamily: 'var(--font-body)', fontSize: 13, lineHeight: '20px', color: 'var(--color-text-primary)' }
/* The Action Required word and glyph in the table and the one-column cell, the amber box's ink (2026-12-01). */
const ACTION_INK = 'var(--color-warning-700)'
/* The Valid word and glyph, the success ramp's 600 — 6.5:1 on white (2026-12-01). */
const VALID_INK = 'var(--color-success-600)'
const BOX_SOON = { ink: ACTION_INK, box: { background: 'var(--color-warning-100)', borderColor: 'var(--color-warning-300)' } }
const BOX_ENDED = { ink: 'var(--color-neutral-800)', box: { background: 'var(--color-neutral-100)', borderColor: 'var(--color-neutral-200)' } }
/* The box's button: the card's own at its natural width (35 tall, 9 corners, 13.5 Bold), outlined in the tone — or primary
   once there is nothing else to do. */
const BOX_BUTTON: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: 35,
  padding: '0 16px',
  borderRadius: 9,
  borderStyle: 'solid',
  borderWidth: 1,
  background: 'transparent',
  fontFamily: 'var(--font-body)',
  fontSize: 13.5,
  fontWeight: 700,
  textDecoration: 'none',
  cursor: 'pointer',
}

/** "4 years", "6 months", "180 days". */
function termWords(term: CertificateTerm): string {
  const unit = term.unit === 'years' ? 'year' : term.unit === 'months' ? 'month' : 'day'
  return `${term.n} ${unit}${term.n === 1 ? '' : 's'}`
}
/** The label with the countdown's cue after it, inside the window; the label alone otherwise. */
function withCue(label: string, row: TranscriptRecord): string {
  const cue = certificateExpiryCue(row)
  return cue ? `${label} · ${cue}` : label
}
/** The status as the row and the sheet's fact list say it. */
function statusLabel(status: ReturnType<typeof certificateStatus>, until: string | null): string {
  switch (status) {
    case 'ready':
      return until ? `Valid until ${formatTranscriptDate(until)}` : 'No Expiration'
    case 'expired':
      return `Expired ${until ? formatTranscriptDate(until) : ''}`.trim()
    case 'not-required':
      return 'No Expiration' // the certificate of completion, which the state does not ask for and which never lapses (2026-11-30)
    case 'address-required':
      return 'Action Required' // the cell's word (2026-11-30, Jillienne); the box in the sheet says which action
    case 'voided':
      return 'Voided'
    case 'none-issued':
      return 'None Issued'
  }
}

/**
 * A DOCUMENT WITH AN X IN IT (2026-12-01) — the None Issued glyph, drawn here at the registry's 14 in the row's ink: the
 * file outline with its folded corner and an x across the page. ⚠ HAND-DRAWN, not a Font Awesome glyph: the registry has
 * no file-xmark; when one is vendored (FA 7 Pro Light, `file-xmark`), swap this for it.
 */
function FileXmarkGlyph() {
  return (
    <svg viewBox="0 0 16 16" width={14} height={14} aria-hidden focusable="false" style={{ display: 'inline-block', flex: 'none', overflow: 'visible' }}>
      <path d="M4 1.5h5l3.5 3.5v9a1 1 0 0 1-1 1h-7.5a1 1 0 0 1-1-1v-11.5a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M9 1.5v3.5h3.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M6.2 8.2l3.6 3.6M9.8 8.2l-3.6 3.6" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  )
}

/** The View Certificate link — the certificate's print view in a new tab, stopping its click so the row's sheet stays shut. */
function ViewCertificateLink({ row, style, onView }: { row: TranscriptRecord; style: CSSProperties; onView?: () => void }) {
  return (
    <a
      href={`/print/certificate/${row.id}`}
      target="_blank"
      rel="noreferrer"
      className="cre-transcript-link"
      style={style}
      onClick={(e) => {
        e.stopPropagation()
        onView?.()
      }}
      data-testid="transcript-view-certificate"
    >
      {style === VIEW_LINK ? <FileCertificateRegular size={14} aria-hidden /> : null}
      View Certificate
    </a>
  )
}

/**
 * THE STATUS COLUMN (2026-12-01, Jillienne: "Certificate column should be titled 'Status', this will include the status,
 * dates etc. Status = Action Required, Voided, Valid"): the word with its glyph, in the row's ink, over the date or the
 * action as small text — "Valid" over "Until 6/2/2026 · 22 days left" or "No Expiration"; "Expired" over its date; "Not
 * required" over "No Expiration"; "Action Required" over "Add home address"; "Voided" over the day it was voided. A row
 * with no certificate issued has no status of its own beyond the record — a dash, and the Certificate column says why.
 */
function StatusCell({ row, inline }: { row: TranscriptRecord; inline?: boolean }) {
  const status = certificateStatus(row)
  const until = certificateValidUntilFor(row)
  const lead = (Glyph: typeof CircleCheckRegular, text: string, ink?: string) => (
    <span style={ink ? { ...STATUS_LINE, color: ink } : STATUS_LINE}>
      <Glyph size={14} aria-hidden />
      {text}
    </span>
  )
  /* The word over its small text in the table; on the phone card the two share one line — "Valid · Until 6/2/2026 ·
     22 days" (2026-12-01, Jillienne: "have the Valid and date line all in one line") — in the row's ink and size. */
  const stack = (line: ReactNode, sub: string | null) =>
    inline ? (
      <span style={{ ...STATUS_LINE, whiteSpace: 'normal' }}>
        {line}
        {sub ? <span style={INLINE_SUB}>· {sub}</span> : null}
      </span>
    ) : (
      <span style={CELL_STACK}>
        {line}
        {sub ? <span style={SUBTEXT}>{sub}</span> : null}
      </span>
    )
  switch (status) {
    case 'ready':
      /* GREEN (2026-12-01, Jillienne: "make valid a green success color"): Success 600, which passes contrast on white
         where the ramp's 500 sits at the line. The word and the glyph; the date stays in the row's ink. */
      return stack(lead(CircleCheckRegular, 'Valid', VALID_INK), until ? withCue(`Until ${formatTranscriptDate(until)}`, row) : 'No Expiration')
    case 'expired':
      return stack(lead(CalendarExclamation, 'Expired'), until ? formatTranscriptDate(until) : null)
    case 'not-required':
      /* THE UNREGULATED STATE READS VALID (2026-12-01, Jillienne, with Texas selected: "Not required should not be a
         status - change to Valid"): the same green word and check as a no-expiry state, over "No Expiration" — the
         certificate of completion is hers and never lapses, whether or not the state licenses against it. The status
         stays its own value underneath, since the sheet's sentence still says the state does not ask for one. */
      return stack(lead(CircleCheckRegular, 'Valid', VALID_INK), 'No Expiration')
    case 'address-required':
      /* AMBER (2026-12-01, Jillienne: "make this an amber Color - accessible. there should be one already used for the
         Warning messages"): the sheet's amber box's own ink, Warning 700 — the warning tone's 500 is the toast's icon on a
         tinted bar and too light for a word on white. The word and the glyph; the small text stays in the row's ink. */
      return stack(lead(TriangleExclamation, 'Action Required', ACTION_INK), 'Add home address')
    case 'voided':
      return stack(lead(CircleXRegular, 'Voided'), row.voidedOn ? formatTranscriptDate(row.voidedOn) : null)
    case 'none-issued':
      return <span aria-label="No status" style={{ color: 'var(--color-text-secondary)' }}>—</span>
  }
}

/**
 * THE CERTIFICATE COLUMN (2026-12-01, Jillienne: "the column will contain a 'View Certificate' link. If there is a none
 * issued, that will be in that column as text only"): the link where a document exists — Ready, Expired (hers to keep),
 * and the unregulated state's certificate of completion; "None Issued" as text with its glyph where none was; nothing
 * where the certificate is owed or voided.
 */
function CertificateLinkCell({ row, onView }: { row: TranscriptRecord; onView?: () => void }) {
  const status = certificateStatus(row)
  if (status === 'ready' || status === 'expired' || status === 'not-required') return <ViewCertificateLink row={row} style={VIEW_LINK} onView={onView} />
  if (status === 'none-issued') {
    return (
      <span style={STATUS_LINE}>
        <FileXmarkGlyph />
        None Issued
      </span>
    )
  }
  return null
}

/**
 * THE CERTIFICATE CELL, BY STATUS (PRD §3b) — the status only (2026-11-30, Jillienne: "Sheet carries every action, row =
 * status only"): the word and its date, the icon as a glyph where there is a document, no control in the cell beyond the
 * View Certificate link — the sheet carries the actions and the sentence, and nothing competes with the row's click.
 * Valid until sits inside the cell under the link, not in §3a's separate column.
 *
 * The 2026-11-25 cell — the download icon as a button, "Valid until" beside it, "Add your home address" as a text action,
 * " · Retake the course to sit the exam" after Expired — was the design bar's Inline choice until 2026-12-01 (Jillienne:
 * "remove this option"); Archive row `transcripts-row-inline-actions` says where it is.
 */
function CertificateCell({
  row,
  statusFirst = false,
  onView,
}: {
  row: TranscriptRecord
  /** The status leads and the link sits under it (2026-12-01); off, the 2026-11-30 cell with the link over the date. */
  statusFirst?: boolean
  /** The View Certificate link was followed — the panel shows its toast. */
  onView?: () => void
}) {
  const status = certificateStatus(row)
  const until = certificateValidUntilFor(row)
  const viewLink = (style: CSSProperties) => <ViewCertificateLink row={row} style={style} onView={onView} />
  /* STATUS FIRST (2026-12-01, Jillienne, on the audit's third finding — "the Certificate column mixes an action with five
     states … Lead every cell with the status word and put View Certificate under it as the link"; her call: "option 1,
     build it behind a feature flag and set it as the default"). Every cell opens with a word and a glyph in the row's
     ink; the link, where a document exists, is the small line under it. Her words kept: Action Required, Voided, None
     Issued (not the audit's "Address needed" / "Not issued"), with the date or the action as the subtext. This answers
     the audit's fourth and sixth findings at once: Expired gets a glyph and the lead line; Action Required says what
     the action is. (The fifth — Not required reading differently from a no-expiry state — was reversed the same day.) */
  if (statusFirst) {
    const lead = (Glyph: typeof CircleCheckRegular, text: string) => (
      <span style={STATUS_LINE}>
        <Glyph size={14} aria-hidden />
        {text}
      </span>
    )
    switch (status) {
      case 'ready':
        return (
          <span style={CELL_STACK}>
            {/* THE COUNTDOWN (2026-12-01, the audit's eighth finding): the absolute date, and "· 22 days left" beside it only
                inside the last EXPIRY_CUE_DAYS — Ohio's 180 days and Indiana's six months are the windows that need it. */}
            {lead(CircleCheckRegular, withCue(until ? `Valid until ${formatTranscriptDate(until)}` : 'No Expiration', row))}
            {viewLink(LINK_UNDER)}
          </span>
        )
      case 'expired':
        return (
          <span style={CELL_STACK}>
            {lead(CalendarExclamation, `Expired ${until ? formatTranscriptDate(until) : ''}`.trim())}
            {viewLink(LINK_UNDER)}
          </span>
        )
      case 'not-required':
        /* The unregulated state reads as a no-expiry state does (2026-12-01, Jillienne: "Not required should not be a
           status - change to Valid"); for a morning it led with "Not required" so Texas read differently from New York. */
        return (
          <span style={CELL_STACK}>
            {lead(CircleCheckRegular, 'No Expiration')}
            {viewLink(LINK_UNDER)}
          </span>
        )
      case 'address-required':
        /* The action named under the word (the audit's sixth finding): the sheet asks for the address. */
        return (
          <span style={CELL_STACK}>
            <span style={{ ...STATUS_LINE, color: ACTION_INK }}>
              <TriangleExclamation size={14} aria-hidden />
              Action Required
            </span>
            <span style={SUBTEXT}>Add home address</span>
          </span>
        )
      case 'voided':
        return (
          <span style={CELL_STACK}>
            {lead(CircleXRegular, 'Voided')}
            {row.voidedOn ? <span style={SUBTEXT}>{formatTranscriptDate(row.voidedOn)}</span> : null}
          </span>
        )
      case 'none-issued':
        return (
          <span style={STATUS_LINE}>
            <FileXmarkGlyph />
            None Issued
          </span>
        )
    }
  }
    /* VIEW CERTIFICATE, where there is one (2026-11-30, Jillienne: "This should be a View Certificate link style.
       clicking it will open up the pdf view of the certificate. The Valid until line will be a subtext underneath the
       link. smaller text."). The link opens the certificate's print view in a new tab — `/print/certificate/:id`, the
       transcript's own pattern, standing in for the PDF until there is one — and stops the click so the row's sheet does
       not open with it. The date, or "Expired …", as small text under it. */
    /* …and an UNREGULATED STATE's row links too (2026-11-30, Jillienne, with Texas selected: "this should still be a
       clickable certificate link for the user to view it, Subtext = No Expiration"): the state does not ask for the
       certificate, but the completion earned one and it never lapses. A divergence from PRD §3b's blank, on the handoff. */
    if (status === 'ready' || status === 'expired' || status === 'not-required') {
      return (
        <span style={CELL_STACK}>
          {viewLink(VIEW_LINK)}
          <span style={SUBTEXT}>{statusLabel(status, until)}</span>
        </span>
      )
    }
    /* THE REST ARE WORDS, NOT LINKS — in the cell's own weight, as the score beside them (2026-11-30, Jillienne: the
       same font style, since "Not required" is not clickable); only the link above is SemiBold. */
    /* …each with its glyph before it (2026-11-30, Jillienne: "add an appropriate icon in front of these statuses") — the
       triangle for an action owed, the circled x for a voided one — in the row's ink, the link's 14. */
    /* VOIDED, with the day it was voided under it (2026-11-30, Jillienne: "add the Date Voided below the status"). */
    if (status === 'voided') {
      return (
        <span style={CELL_STACK}>
          <span style={STATUS_LINE}>
            <CircleXRegular size={14} aria-hidden />
            Voided
          </span>
          {row.voidedOn ? <span style={SUBTEXT}>{formatTranscriptDate(row.voidedOn)}</span> : null}
        </span>
      )
    }
    if (status === 'address-required') {
      return (
        <span style={STATUS_LINE}>
          <TriangleExclamation size={14} aria-hidden />
          {statusLabel(status, until)}
        </span>
      )
    }
    /* NONE ISSUED (2026-12-01, Jillienne: "the status in the certificate color that is None Issued (same styling as Action
       Required), add a document icon with an x in it") — the word in the row's ink with a document-and-x glyph before it. */
    if (status === 'none-issued') {
      return (
        <span style={STATUS_LINE}>
          <FileXmarkGlyph />
          {statusLabel(status, until)}
        </span>
      )
    }
    return <span>{statusLabel(status, until)}</span>
}

/** The licence line (PRD §3a field 3), falling back to the profession the CE rows carry. */
function lineOf(row: TranscriptRecord): string {
  return row.licenseLine ?? row.profession
}
/** The state-approved hours for the line, else the course's own. */
function hoursOf(row: TranscriptRecord): number {
  return row.approvedHours ?? row.hours
}
/* SCORE: the row's own when it carries one (the PRD rows do — invented, listed on the handoff); else the 2026-11-19
   page's fixed-per-id hash, so a CE row would read the same here as there. */
function scoreOf(row: TranscriptRecord): number {
  if (row.score != null) return row.score
  let h = 2166136261
  for (const ch of row.id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return 80 + ((h >>> 0) % 21)
}

type SortKey = keyof Pick<TranscriptRecord, 'title' | 'state' | 'completedDate'> | 'licenseLine' | 'hours' | 'score'
type SortState = { key: SortKey | null; dir: 'asc' | 'desc' }

/* The 2026-11-19 columns: Program · License Line · State · Hours · Completed · Final Score, then Certificate. */
const COLUMNS: { key: SortKey; label: string; cellStyle?: CSSProperties }[] = [
  { key: 'title', label: 'Program' },
  { key: 'licenseLine', label: 'License Line' },
  { key: 'state', label: 'State' },
  { key: 'hours', label: 'Hours', cellStyle: { textAlign: 'right' } },
  { key: 'completedDate', label: 'Completed' },
  { key: 'score', label: 'Final Score', cellStyle: { textAlign: 'right' } },
]

/* 16 BETWEEN COLUMNS on this page (the 2026-11-19 page keeps its 40; 24, then 20, here until 2026-12-01): beside the
   account nav, whose inset now follows the window, the body is about 950 wide at 1352, and the seven columns with their
   gaps and the Certificate cell's sentences have to fit it. Every column still sizes to its widest content and keeps the gap after it. Program wraps at
   COURSE_NAME_W. The last column ends the table with the first cell's 20.
   ⚠ THE CERTIFICATE CELL WRAPS (2026-11-25): its statuses carry a sentence ("Not required · Texas doesn’t require one —
   this row is your record"), and set nowrap like the other narrow columns it took the page's width from Program, which
   folded to one word a line. Capped at CERT_CELL_W and allowed to wrap, it gives way instead. */
const COLUMN_GAP = 16
const COURSE_NAME_W = 200 // 240 until 2026-12-01, then 220; 200 once Status and Certificate became two columns
const CERT_CELL_W = 300
const LAST_CELL_PAD = 20
/* …and never under CERT_CELL_MIN, and Program never under its 260: both are floors, because the auto table layout shares
   width by the columns' longest content, and the Certificate cell's sentences out-measure every program name — left to
   itself the browser gave Program 130 and a word a line. With both floors the two hold their room, and the Certificate
   cell grows into the rest up to CERT_CELL_W. */
const CERT_CELL_MIN = 190
function fit(i: number): CSSProperties {
  if (i === 0) return { width: COURSE_NAME_W, minWidth: COURSE_NAME_W, paddingRight: COLUMN_GAP }
  const last = i === COLUMNS.length
  if (last) return { minWidth: CERT_CELL_MIN, maxWidth: CERT_CELL_W, paddingLeft: 0, paddingRight: LAST_CELL_PAD }
  return { width: '1px', whiteSpace: 'nowrap', paddingLeft: 0, paddingRight: COLUMN_GAP }
}
/* The Status column (2026-12-01): the word on one line, its small text free to wrap under it — "Until 6/2/2026 ·" over
   "22 days left" where the page is narrow — between a floor the word needs and a cap that keeps the line together. */
const STATUS_COLUMN: CSSProperties = { minWidth: 140, maxWidth: 180, paddingLeft: 0, paddingRight: COLUMN_GAP }
/* The Certificate column with the link alone (2026-12-01): as wide as the link, ending the table with the first cell's 20. */
const LINK_COLUMN: CSSProperties = { width: '1px', whiteSpace: 'nowrap', paddingLeft: 0, paddingRight: LAST_CELL_PAD }
/** The Hours value under the middle of its label, and Final Score's under its own (2026-11-19). */
const HOURS_UNDER_LABEL: CSSProperties = { display: 'inline-block', width: 33, marginRight: 12 + 6, textAlign: 'center' }
const SCORE_UNDER_LABEL: CSSProperties = { ...HOURS_UNDER_LABEL, width: 59.5 }

/* Chi's sub-heading: the body face at 16/28 — the disclaimer's measure, so the top of the page keeps its weight. */
const SUBHEADING: CSSProperties = {
  margin: 0,
  maxWidth: 963,
  fontFamily: 'var(--font-body)',
  fontSize: 16,
  lineHeight: '28px',
  color: 'var(--color-text-primary)',
}
/* The phone's cards (2026-12-01): the table card's white and edge, one card per completion, 12 apart; the status at the top
   with the chevron at its right, the program under it, the record's line in the secondary ink. */
const PHONE_LIST: CSSProperties = { listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 12, width: '100%' }
const PHONE_CARD: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
  padding: '14px 16px',
  background: 'var(--color-surface-card)',
  border: '1px solid var(--color-border-subtle)',
  borderRadius: 'var(--radius-md)',
  cursor: 'pointer',
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  lineHeight: '18px',
  color: 'var(--color-text-primary)',
}
const PHONE_CARD_TOP: CSSProperties = { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }
const PHONE_CARD_FOOT: CSSProperties = { display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 6, marginTop: 4 }
const PHONE_CARD_LINK: CSSProperties = { display: 'flex', justifyContent: 'flex-end', minHeight: 0 }
const INLINE_SUB: CSSProperties = { color: 'var(--color-text-primary)', fontWeight: 400 }
const PHONE_PROGRAM: CSSProperties = { fontSize: 15, lineHeight: '20px' }
const PHONE_META: CSSProperties = { fontSize: 12, lineHeight: '16px', color: 'var(--color-text-secondary)' }
/* The count at the left, the download at the right, on one baseline. */
const COUNT_ROW: CSSProperties = { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 24 }
const countStyle: CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  lineHeight: '22px',
  color: 'var(--color-text-secondary)',
}
/* The program as a link: the name's own SemiBold, in the page-button blue so it reads as something to press, no underline
   — the row keeps the 2026-11-19 row's shape. */
const PROGRAM_LINK: CSSProperties = { color: 'var(--color-primary-500)', textDecoration: 'none', fontWeight: 600 }
/* The Sheet row's certificate cell: the link over its date, 2 apart. The link in Home's text links' type — Exam
   Information, Applying for a License: 13/18 SemiBold in the page-button blue — with the certificate glyph before it; the
   date at 11/16 in the secondary ink. */
const CELL_STACK: CSSProperties = { display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2 }
const VIEW_LINK: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  lineHeight: '18px',
  fontWeight: 600,
  color: 'var(--color-primary-500)',
  textDecoration: 'none',
  whiteSpace: 'nowrap',
}
/* A status word with its glyph before it. */
const STATUS_LINE: CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }
/* The link under the status (2026-12-01): the View Certificate link at the subtext's size, no glyph — the status line
   carries the cell's one glyph. */
const LINK_UNDER: CSSProperties = { ...VIEW_LINK, fontSize: 12, lineHeight: '16px' }
const SUBTEXT: CSSProperties = { fontFamily: 'var(--font-body)', fontSize: 11, lineHeight: '16px', color: 'var(--color-text-primary)' } // black, as the row (2026-11-30)

/* THE SHEET'S DRESS — the receipt sheet's (PurchasesLedgerPanel), by value, so the two read as one component. */
const SHEET_HEADER: CSSProperties = { padding: '20px 24px 14px', display: 'flex', flexDirection: 'column', gap: 10 }
const SHEET_CLOSE: CSSProperties = {
  alignSelf: 'flex-start',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  background: 'transparent',
  border: 'none',
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  fontWeight: 600,
  lineHeight: '20px',
  cursor: 'pointer',
  padding: 0,
}
const SHEET_TITLE: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-heading)',
  fontWeight: 600,
  fontSize: 22,
  lineHeight: '28px',
  color: 'var(--color-text-primary)',
}
const SHEET_SUBTITLE: CSSProperties = { margin: 0, fontFamily: 'var(--font-body)', fontSize: 13, lineHeight: '18px', color: 'var(--color-text-secondary)' }
const SHEET_BODY: CSSProperties = { flex: 1, overflowY: 'auto', padding: '20px 24px 24px', display: 'flex', flexDirection: 'column', gap: 24 }
const SHEET_FOOTER: CSSProperties = { padding: '20px 24px', background: 'var(--color-neutral-light)' }
/* The course link under the status: the Atlas text link, 600, with the small chevron. */
const COURSE_LINK: CSSProperties = {
  alignSelf: 'flex-start',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  lineHeight: '20px',
  fontWeight: 600,
  color: 'var(--color-primary-500)',
  textDecoration: 'none',
}
const SHEET_BUTTON: CSSProperties = { width: '100%', height: 52, fontSize: 16 }
/* The facts: one row each, the label at the left in the secondary ink, the value at the right — the shape the Course
   Details sheet's facts had before its ruled row. */
const FACTS: CSSProperties = { flex: 'none', margin: 0, display: 'flex', flexDirection: 'column' }
const FACT_ROW: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  gap: 16,
  padding: '10px 0',
  borderBottom: '1px solid var(--color-border-subtle)',
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  lineHeight: '20px',
}
const FACT_TERM: CSSProperties = { color: 'var(--color-text-secondary)' }
const FACT_VALUE: CSSProperties = { margin: 0, fontWeight: 600, color: 'var(--color-text-primary)', textAlign: 'right' }
const EXPLANATION: CSSProperties = { margin: 0, fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: '22px', color: 'var(--color-text-primary)' }

const tableWrapStyle: CSSProperties = {
  borderTopLeftRadius: 16,
  borderTopRightRadius: 16,
  overflow: 'hidden',
  background: 'var(--color-surface-card)',
}
/* HEADER_CELL / BODY_CELL / headerButtonStyle are `GiftRecipientsTable`'s by value, as the original's are. */
const HEADER_CELL: CSSProperties = {
  verticalAlign: 'top',
  paddingTop: 16,
  paddingRight: 16,
  paddingBottom: 12,
  paddingLeft: 16,
  background: 'var(--color-surface-card)',
  borderBottom: '2px solid var(--color-neutral-500)',
  color: 'var(--color-neutral-dark)',
  fontFamily: 'var(--font-body)',
  fontSize: 12,
  fontWeight: 600,
  lineHeight: '16px',
  textAlign: 'left',
}
const BODY_CELL: CSSProperties = {
  paddingTop: 12,
  paddingRight: 16,
  paddingBottom: 12,
  paddingLeft: 16,
  borderBottom: '1px solid var(--color-neutral-light)',
  color: 'var(--color-neutral-dark)',
  fontFamily: 'var(--font-body)',
  fontSize: 12,
  fontWeight: 400,
  lineHeight: '18px',
  verticalAlign: 'middle',
  textAlign: 'left',
}
const TITLE_CELL: CSSProperties = { paddingLeft: 24, fontWeight: 600, color: 'var(--color-text-primary)' }
const NUMERIC_CELL: CSSProperties = { textAlign: 'right', fontVariantNumeric: 'tabular-nums' }
const headerButtonStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  background: 'transparent',
  border: 'none',
  padding: 0,
  font: 'inherit',
  color: 'inherit',
  textTransform: 'inherit',
  letterSpacing: 'inherit',
  cursor: 'pointer',
}
