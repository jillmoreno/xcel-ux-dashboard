import { useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CircleExclamation, Plus } from '@/icons'
import { PageHeader } from '@/components/layout/PageHeader'
import { useSectionBreadcrumb } from '@/components/layout/navPlacement'
import { SearchInput } from '@/components/ui/SearchInput'
import { Select } from '@/components/ui/Select'
import { Checkbox } from '@/components/ui/Checkbox'
import { EmptyState } from '@/components/ui/EmptyState'
import { FilterAccordion } from '@/components/catalog/FilterAccordion'
import { PillTabs, type PillTabItem } from '@/components/ui/PillTabs'
import { CertificateCard } from '@/components/certificates/CertificateCard'
import { AtlasCertificateCard } from '@/components/certificates/AtlasCertificateCard'
import { AtlasCertificateCardFigma } from '@/components/certificates/AtlasCertificateCardFigma'
import { CertificateActionPanel } from '@/components/certificates/CertificateActionPanel'
import { useAccount } from '@/context/AccountContext'
import { useFeatureFlag } from '@/context/FeatureFlagContext'
import { certificatesFor, type CertificateStatus } from '@/data/certificateFixtures'
import {
  AFFIDAVIT_WITHHELD_CERTIFICATE_ID,
  affidavitWithholdsCertificate,
} from '@/components/compass/atlasAffidavitLadder'

type Tab = CertificateStatus

const SORT_OPTIONS = [
  { value: 'recent', label: 'Completion Date' },
  { value: 'alpha', label: 'Alphabetical' },
]

const TAB_LABELS: Record<Tab, string> = {
  'action-required': 'Action Required',
  completed: 'Certificates Issued',
  external: 'External Certificates',
}

export function CertificatesPage({
  embedded = false,
  hideSearch = false,
  hideListControls = false,
  aside,
  asideWidth = 260,
  contentWidth,
  asideRight = false,
  atlasCards = false,
  inProgressIds,
  atlasCardStyle,
  atlasBarColor,
  atlasInProgressPill,
  atlasOpenAll = false,
  sharedCardSerif = false,
}: {
  embedded?: boolean
  hideSearch?: boolean
  /** Hides the search, the result count and filter rail, and the status tabs
   *  above the cards — kept in the code, not removed (Eric/Atlas WIP,
   *  2026-10-13, as My Courses' own `hideListControls`). The page shows the
   *  Completed certificates, the default tab, one column wide. */
  hideListControls?: boolean
  /** A column LEFT of the cards, in place of the filter column (Eric/Atlas
   *  WIP's Quick Links, 2026-10-13 — on the right earlier that day). */
  aside?: ReactNode
  asideWidth?: number
  /** Caps the page at this width and centres it (as My Courses). */
  contentWidth?: number
  /** The aside after the cards, on the right (as My Courses' own). */
  asideRight?: boolean
  /** The Atlas certificate cards (Figma 375:1250, Eric/Atlas WIP 2026-10-13)
   *  in place of the shared `CertificateCard`. */
  atlasCards?: boolean
  /** Atlas cards to draw as not yet earned (`AtlasCertificateCard`'s
   *  `inProgress`). */
  inProgressIds?: readonly string[]
  /** Merged over each Atlas card (Eric/Atlas White's outline). */
  atlasCardStyle?: CSSProperties
  /** Each Atlas card's status-bar fill (Eric/Atlas WIP's). */
  atlasBarColor?: string
  /** The in-progress cards' Certificate pill (`AtlasCertificateCard`'s
   *  `inProgressPill`; Eric/Atlas White's). */
  atlasInProgressPill?: CSSProperties
  /**
   * EVERY ATLAS CARD OPENS ITS DETAIL — 2026-11-02, Jillienne.
   *
   * ⚠ IT FIXES A PAGE WITH NO DOOR. Both certificate cards gate `clickable` on
   * `status === 'action-required'`, and the Atlas page hides the status tabs
   * (`hideListControls`), so the Action Required tab is unreachable and nothing
   * on the page opened anything — while the ⋮ called `console.info`. Atlas
   * only: the shared `CertificateCard` keeps its rule, which is still right for
   * the tabbed page, where Action Required is one click away.
   */
  atlasOpenAll?: boolean
  /** The shared card's title in the heading serif — the Atlas pages, which draw
   *  it in place of `AtlasCertificateCard` since 2026-11-02. */
  sharedCardSerif?: boolean
} = {}) {
  const { brand } = useAccount()
  /*
   * THE CERTIFICATE AN OUTSTANDING AFFIDAVIT WITHHOLDS — 2026-12-01,
   * `feat/atlas-affidavit-stages`.
   *
   * Colorado's post-exam affidavit is signed BEFORE the results: the pass
   * status and the grade are saved, and the certificate is not released
   * until it is signed — Chi's note, which says so for Learner Home, My
   * Courses and this page alike. The Home draws its half by offering no
   * View Certificate button; without this, Quick Links' My Certificates
   * still handed over the very certificate the Home had just withheld.
   *
   * ⚠ IT CHANGES NOTHING WITH THE FLAG OFF. `atlas-affidavit-journey` is a
   * design control on `jill-atlas-main` alone, and only the one stage that
   * owes an affidavit withholds — so on main, and at the other five stages,
   * this page is the page it was.
   */
  const affidavitJourney = useFeatureFlag('atlas-affidavit-journey').enabled
  const affidavitStage = useFeatureFlag('atlas-affidavit-stage').variant
  const withheld = affidavitJourney && affidavitWithholdsCertificate(affidavitStage)
  const all = useMemo(
    () =>
      withheld
        ? certificatesFor(brand).filter((c) => c.id !== AFFIDAVIT_WITHHELD_CERTIFICATE_ID)
        : certificatesFor(brand),
    [brand, withheld],
  )
  const [params, setParams] = useSearchParams()
  const [detailId, setDetailId] = useState<string | null>(null)
  /* ON THE PHONE THE DETAILS OPEN IN THE CARD (2026-11-04, Eric's request):
     the ⋮ — or a tap on a card that opens — expands that card with the
     sheet's banner, facts and actions under its state and hours row, and a
     second tap closes it. One open at a time. The sheet stays for every
     other width. */
  const phoneFrame = useFeatureFlag('home-breakpoint').variant === 'mobile'
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const toggleExpanded = (id: string) => setExpandedId((cur) => (cur === id ? null : id))

  const search = params.get('q') ?? ''
  const sort = params.get('sort') ?? 'recent'
  /* THE SHELL DREW MY TITLE — `SectionPageHeader`, under the top nav
     (2026-10-02). See the matching note in `MyCoursesPage`; `embedded` is
     load-bearing for the same reason. */
  const breadcrumbHeader = useSectionBreadcrumb('certificates') && embedded
  /* ⚠ `hideSearch` IS OVERRIDDEN, NOT IGNORED. The shell passes it because the
     plain section HERO carried the search — and the breadcrumb header replaces
     that hero, so honouring the prop here would take the search off the page
     entirely. It comes back on its own row under the title. */
  const showSearch = (breadcrumbHeader || !hideSearch) && !hideListControls

  const counts = useMemo(() => {
    const c: Record<Tab, number> = { 'action-required': 0, completed: 0, external: 0 }
    for (const cert of all) c[cert.status] += 1
    return c
  }, [all])

  // Action Required tab only appears when something needs an action.
  const tabs: PillTabItem<Tab>[] = [
    ...(counts['action-required'] > 0
      ? [{ id: 'action-required' as Tab, label: TAB_LABELS['action-required'] }]
      : []),
    { id: 'completed', label: TAB_LABELS.completed },
    { id: 'external', label: TAB_LABELS.external },
  ]
  const requested = params.get('status') as Tab | null
  const tab: Tab = requested && tabs.some((t) => t.id === requested) ? requested : 'completed'

  // State filter (the only wired accordion; the rest are visual placeholders
  // matching the design's filter rail, like My Courses).
  const stateParam = params.get('state')
  const selectedStates = new Set(stateParam ? stateParam.split(',') : [])
  const allStates = useMemo(
    () => Array.from(new Set(all.map((c) => c.state))).sort(),
    [all],
  )

  const setParam = (key: string, value: string | null) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value == null || value === '') next.delete(key)
        else next.set(key, value)
        return next
      },
      { replace: true },
    )
  }

  const toggleState = (s: string) => {
    const next = new Set(selectedStates)
    if (next.has(s)) next.delete(s)
    else next.add(s)
    setParam('state', next.size === 0 ? null : Array.from(next).join(','))
  }

  const filtered = useMemo(() => {
    let list = all.filter((c) => c.status === tab)
    if (selectedStates.size > 0) list = list.filter((c) => selectedStates.has(c.state))
    if (search) list = list.filter((c) => c.title.toLowerCase().includes(search.toLowerCase()))
    list = [...list]
    if (sort === 'alpha') list.sort((a, b) => a.title.localeCompare(b.title))
    else list.sort((a, b) => b.completedDate.localeCompare(a.completedDate))
    return list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, tab, stateParam, search, sort])

  const detailRecord = all.find((c) => c.id === detailId) ?? null

  return (
    <div
      style={{
        padding: embedded ? '0 0 64px' : '24px 64px 64px',
        width: '100%',
        ...(contentWidth != null ? { maxWidth: contentWidth, margin: '0 auto', boxSizing: 'border-box' } : null),
      }}
    >
      <PageHeader
        title="Certificates"
        hideTitle={embedded}
        stack={breadcrumbHeader}
        right={
          // In the rebrand shell the section hero carries the search, so the
          // embedded page drops its own (mirrors the Resource Library panel) —
          // unless the breadcrumb header replaced that hero, in which case the
          // search has nowhere else to be. See `showSearch`.
          !showSearch ? undefined : (
            <SearchInput
              label="Search certificates"
              placeholder="Search certificates"
              value={search}
              onChange={(e) => setParam('q', e.target.value)}
              style={{ width: 360 }}
            />
          )
        }
      />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: aside
            ? asideRight
              ? `minmax(0, 1fr) ${asideWidth}px`
              : `${asideWidth}px minmax(0, 1fr)`
            : hideListControls
              ? 'minmax(0, 1fr)'
              : '200px minmax(0, 1fr)',
          alignItems: aside ? 'start' : undefined,
          gap: 24,
          marginTop: 24,
        }}
      >
        {aside && !asideRight ? aside : null}
        {hideListControls || aside ? null : (
        <aside aria-label="Certificate filters" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--color-text-secondary)' }}>
            {filtered.length} Result{filtered.length === 1 ? '' : 's'}
          </p>
          <div>
            <label style={sortLabelStyle}>Sort By</label>
            <Select
              label="Sort by"
              options={SORT_OPTIONS}
              value={sort}
              onChange={(e) => setParam('sort', e.target.value === 'recent' ? null : e.target.value)}
              style={{ width: '100%' }}
              valueWeight={400}
            />
          </div>
          <div>
            <FilterAccordion label="Profession" />
            <FilterAccordion label="State" activeCount={selectedStates.size}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {allStates.map((s) => (
                  <Checkbox
                    key={s}
                    label={s}
                    value={s}
                    checked={selectedStates.has(s)}
                    onChange={() => toggleState(s)}
                  />
                ))}
              </div>
            </FilterAccordion>
            <FilterAccordion label="Course Type" />
            <FilterAccordion label="Completion Date" />
            <FilterAccordion label="Credit Type" />
            <FilterAccordion label="Reported" />
          </div>
        </aside>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {hideListControls ? null : (
          <div style={tabRowStyle}>
            <PillTabs
              label="Filter certificates by status"
              items={tabs}
              active={tab}
              onChange={(v) => setParam('status', v === 'completed' ? null : v)}
            />
            {tab === 'external' && (
              <button type="button" onClick={() => console.info('cert:add-external')} style={addExternalStyle}>
                Add External Certificate
                <Plus size={16} aria-hidden />
              </button>
            )}
          </div>
          )}

          {tab === 'action-required' && (
            <div style={warningBannerStyle}>
              <CircleExclamation size={18} aria-hidden style={{ flexShrink: 0 }} />
              <span>
                The following certificates require an action. Please view the certificate details for more
                information.
              </span>
            </div>
          )}

          {tab === 'external' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <p style={noteStyle}>
                Add qualifying external certificates such as courses, seminars, and conferences taken outside
                Colibri.
              </p>
              <p style={noteStyle}>
                <strong style={{ color: 'var(--color-text-primary)' }}>Note:</strong> Colibri is not responsible
                for reporting external certificates.
              </p>
            </div>
          )}

          {filtered.length === 0 ? (
            /* ⚠ TWO DESCRIPTIONS, because the Atlas page has neither of the
               things the original one names. `hideListControls` takes the
               filter rail AND the status tabs, so "try clearing a filter, or
               check another tab" sent the learner after controls that are not
               on the page. */
            <EmptyState
              title="No certificates yet"
              description={
                hideListControls
                  ? 'Certificates appear here as you complete your courses.'
                  : 'Try clearing a filter, or check another tab.'
              }
            />
          ) : (
            /* One full-width row per certificate on the Atlas desktop (Figma 737:1477, 2026-11-18, Eric). */
            <div role="list" style={atlasCards && !phoneFrame ? ATLAS_ROWS : gridStyle}>
              {filtered.map((cert) => (
                // `display: grid` makes the card stretch to fill the
                // equal-height grid cell (its single child defaults to
                // stretch), so every card matches the tallest in its row.
                <div key={cert.id} role="listitem" style={{ display: 'grid' }}>
                  {atlasCards && !phoneFrame ? (
                    <AtlasCertificateCardFigma
                      data={cert}
                      onOpen={setDetailId}
                      onTranscript={() =>
                        setParams((prev) => {
                          const next = new URLSearchParams(prev)
                          next.set('section', 'transcripts')
                          return next
                        })
                      }
                      openAnyStatus={atlasOpenAll}
                      inProgress={inProgressIds?.includes(cert.id)}
                    />
                  ) : atlasCards ? (
                    <AtlasCertificateCard
                      data={cert}
                      onOpen={phoneFrame ? toggleExpanded : setDetailId}
                      onOptions={phoneFrame ? toggleExpanded : undefined}
                      expanded={
                        phoneFrame && expandedId === cert.id ? (
                          <CertificateActionPanel
                            inline
                            open
                            onClose={() => setExpandedId(null)}
                            data={cert}
                            inProgress={inProgressIds?.includes(cert.id) ?? false}
                          />
                        ) : undefined
                      }
                      openAnyStatus={atlasOpenAll}
                      inProgress={inProgressIds?.includes(cert.id)}
                      style={atlasCardStyle}
                      barColor={atlasBarColor}
                      inProgressPill={atlasInProgressPill}
                    />
                  ) : (
                    <CertificateCard
                      data={cert}
                      onOpen={setDetailId}
                      openAnyStatus={atlasOpenAll}
                      inProgress={inProgressIds?.includes(cert.id)}
                      titleSerif={sharedCardSerif}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
        {aside && asideRight ? aside : null}
      </div>

      {/* ⚠ `inProgress` IS PASSED FROM THE SAME LIST THE CARD READS. A
          not-yet-earned certificate is still `status: 'completed'` in the
          fixtures — Atlas draws it as in-progress from `inProgressIds`, a
          presentational decision the record does not carry — so the panel has
          to be told, or it would open the issued arm over a certificate the
          learner has not earned. */}
      <CertificateActionPanel
        open={detailId != null}
        onClose={() => setDetailId(null)}
        data={detailRecord}
        inProgress={detailId != null && (inProgressIds?.includes(detailId) ?? false)}
      />
    </div>
  )
}

const sortLabelStyle: CSSProperties = {
  display: 'block',
  fontSize: 13,
  fontWeight: 600,
  color: 'var(--color-text-secondary)',
  marginBottom: 6,
}

const tabRowStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 16,
  flexWrap: 'wrap',
}

const addExternalStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  background: 'transparent',
  border: 'none',
  cursor: 'pointer',
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  fontWeight: 600,
  color: 'var(--color-action)',
}

const warningBannerStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  padding: '12px 16px',
  borderRadius: 'var(--radius-md)',
  background: 'var(--color-warning-100)',
  color: 'var(--color-warning-800)',
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  fontWeight: 500,
}

const noteStyle: CSSProperties = {
  margin: 0,
  fontFamily: 'var(--font-body)',
  fontSize: 13,
  color: 'var(--color-text-secondary)',
}

const ATLAS_ROWS: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 16 }
const gridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
  gap: 20,
  // Equal-height rows: every row sizes to the tallest card (e.g. one whose
  // title wraps to two lines), so all certificate cards stay a consistent
  // height instead of one row being taller than the rest.
  gridAutoRows: '1fr',
}
