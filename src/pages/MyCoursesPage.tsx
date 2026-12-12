import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowLeft } from '@/icons'
import { CourseCard } from '@/components/courses/CourseCard'
import { CourseDetailsPanel } from '@/components/courses/CourseDetailsPanel'
import { MyCoursesTable } from '@/components/courses/MyCoursesTable'
import { FilterAccordion } from '@/components/catalog/FilterAccordion'
import { PageHeader } from '@/components/layout/PageHeader'
import { useSectionBreadcrumb } from '@/components/layout/navPlacement'
import { Checkbox } from '@/components/ui/Checkbox'
import { EmptyState } from '@/components/ui/EmptyState'
import { PillTabs, type PillTabItem } from '@/components/ui/PillTabs'
import { Radio } from '@/components/ui/Radio'
import { SearchInput } from '@/components/ui/SearchInput'
import { Select } from '@/components/ui/Select'
import { ViewToggle, type ViewMode } from '@/components/ui/ViewToggle'
import { useAccount } from '@/context/AccountContext'
import {
  myCoursesFor,
  isRecentlyAdded,
  type MyCourseRecord,
  type MyCourseStatus,
} from '@/data/myCoursesFixtures'
import { useMediaQuery } from '@/utils/useMediaQuery'

/**
 * The status strip's ids — statuses only. `archived` is NOT one of them: it is
 * axis E, a location, and it now has a control whose shape matches that axis
 * (the `View Archived` link) rather than a sixth pill in a status strip.
 */
type StatusFilter = 'current' | 'recently-added' | MyCourseStatus

/**
 * Which collection is on screen. A MODE, not a filter — the two never mix,
 * because an archived card is byte-identical to an active one (decision 33), so
 * a list holding both would show two indistinguishable cards meaning different
 * things. That is also why an "include archived" checkbox was rejected.
 *
 * The status tabs stay live inside either collection: the link chooses the
 * collection, the tabs filter within it.
 */
type Collection = 'active' | 'archived'

const SORT_OPTIONS = [
  { value: 'recent', label: 'Recently Accessed' },
  { value: 'alpha', label: 'Alphabetical' },
  { value: 'enrolled', label: 'Enrollment Date' },
]

const PROFESSION_OPTIONS = [
  { value: 'real-estate-ce', label: 'Real Estate Continuing Education' },
  { value: 'real-estate-license', label: 'Real Estate License Education' },
  { value: 'real-estate-post', label: 'Real Estate Post-Licensing' },
]

/** The search / filter-bar row's height when an `aside` is shown — the filter
 *  bar's own 36 (2026-10-06; it was the search box's 40), so the two columns'
 *  rows stay level (see the aside branch). */
const ASIDE_ROW_H = 36

const STATE_OPTIONS = ['Alabama', 'Florida', 'Georgia', 'North Carolina', 'South Carolina', 'Tennessee', 'Virginia']

export function MyCoursesPage({
  embedded = false,
  hideSearch = false,
  aside,
  titleStyle,
  cards,
  hideListControls = false,
  contentWidth,
  asideWidth = 280,
  asideRight = false,
  cardTitleSerif = false,
  onActivateCourse,
}: {
  embedded?: boolean
  hideSearch?: boolean
  /** Replaces the left filter column — result count, Sort By and the filter
   *  accordions all go — with this (the Atlas journey-links card, 2026-10-05). */
  aside?: ReactNode
  /** Merged over the "My Courses" title (Atlas: the serif heading). */
  titleStyle?: CSSProperties
  /** Replaces the course list — grid, table and empty state — with these
   *  (the Atlas course cards, 2026-10-06). The filter bar stays. */
  cards?: ReactNode
  /** Hides the search, the status filter bar and the View Archived link —
   *  kept in the code, not removed (Atlas, 2026-10-06: "remove … but save them
   *  for later"). To bring them back, stop passing this. */
  hideListControls?: boolean
  /** Caps the page at this width and centres it (Atlas, 2026-10-06). */
  contentWidth?: number
  /** The aside column's width (Atlas passes the Home side column's 260). */
  asideWidth?: number
  /** The aside as a RIGHT rail, after the cards (Eric/Atlas WIP, 2026-10-13 —
   *  as its Home's right rail). Off: the left column, as before. */
  asideRight?: boolean
  /** The card titles in the serif heading face — the Atlas baseline, 2026-11-02
   *  (Jillienne). See `CourseCard`'s `titleSerif`. */
  cardTitleSerif?: boolean
  /**
   * WHAT THE CARD OPENS, when the host owns the destination — the Atlas
   * baseline, 2026-11-02.
   *
   * ⚠ IT CHANGES THE CARD'S SHAPE, not just its handler: `CourseCard` renders
   * its title as a `<Link to="/courses/:id">` when nothing is passed, and as a
   * plain span inside a card-level button when something is. Atlas passes one
   * because `/courses/:id` leaves the Atlas shell — the learner would lose the
   * header, the Quick Links and the way back. Absent, the shared link stands,
   * which is right for `/my-learning/courses`.
   */
  onActivateCourse?: (course: MyCourseRecord) => void
} = {}) {
  const [params, setParams] = useSearchParams()
  const { brand } = useAccount()
  const courses = useMemo(() => myCoursesFor(brand), [brand])
  // The card kebab opens Course Details. One panel for the whole grid, holding
  // the course it was opened from — the shape `MembershipOverview` uses for the
  // Jump Back In tile. Every kebab on this page was a dead control before this:
  // rendered, labelled for screen readers, and wired to nothing.
  const [detailsCourse, setDetailsCourse] = useState<MyCourseRecord | null>(null)
  // Rebrand-only demo flag: hide the left filter rail so the list runs
  // full-width. Only applies to the embedded (Dashboard Rebrand) Courses
  // section — the standalone /my-learning/courses page is untouched.
  /* RETIRED 2026-12-11 — `courses-hide-filters` frozen at OFF; Archive row `courses-page-flags`. */
  const hideFiltersFlag = false as boolean
  /* ⚠ `hideListControls` TAKES THE FILTER COLUMN TOO (2026-11-02). It always
     did in effect — every host that passed it also passed an `aside`, which
     REPLACES this column, so the rail was never drawn beside hidden controls.
     The Atlas baseline then dropped its aside (`atlas-pages-quick-links`) and
     the rail reappeared: a result count, a Sort By and six filter accordions
     on a page whose search, status tabs and View Archived are all deliberately
     hidden. Hiding "the list controls" and leaving the filters is not a
     position anyone held; it was an accident of the old call sites. */
  const hideFilters = (embedded && hideFiltersFlag) || hideListControls
  /* THE SHELL DREW MY TITLE — `SectionPageHeader`, under the top nav
     (2026-10-02). So this header drops its `<h1>` and the search + view toggle
     restack underneath it rather than sitting opposite a title that is no
     longer here.

     ⚠ `embedded` IS LOAD-BEARING. The standalone `/my-learning/courses` route
     is outside the shell, so nothing draws a title for it — reading the hook
     alone would leave that page headless. Read unconditionally (rules of
     hooks) and ANDed after. */
  const breadcrumbHeader = useSectionBreadcrumb('courses') && embedded
  const status = (params.get('status') ?? 'current') as StatusFilter
  const collection: Collection = params.get('collection') === 'archived' ? 'archived' : 'active'
  const inArchive = collection === 'archived'
  const requestedView = (params.get('view') ?? 'card') as ViewMode
  // The Card / Table view toggle only shows when the `courses-table-view` flag
  // is on; off (default) → card only, no toggle.
  /* RETIRED 2026-12-11 — `courses-table-view` frozen at OFF; Archive row `courses-page-flags`. */
  const tableViewEnabled = false as boolean
  // Force card view on narrow viewports — the 10-column table isn't usable
  // below ~700px. URL param is preserved so the table returns on resize.
  const forceCardView = useMediaQuery('(max-width: 700px)')
  const view: ViewMode = forceCardView || !tableViewEnabled ? 'card' : requestedView
  const sort = params.get('sort') ?? 'recent'
  const search = params.get('q') ?? ''
  const profession = params.get('profession') ?? 'real-estate-ce'
  const states = useMemo(() => new Set((params.get('state') ?? '').split(',').filter(Boolean)), [params])

  // The Recently Added tab is a view filter, not a record state. We hide the
  // tab entirely when nothing qualifies — recompute "now" on every render so
  // tests can advance system time and re-render.
  const hasRecentlyAdded = useMemo(
    () => courses.some((c) => isRecentlyAdded(c)),
    [courses],
  )

  // Drives the link's count, and whether it renders at all. Counted across the
  // whole brand rather than the filtered list: it answers "is there anything
  // over there", which must not change as the learner filters over here.
  const archivedCount = useMemo(() => courses.filter((c) => c.archived).length, [courses])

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

  // Deep-linked ?status=recently-added with zero qualifying records falls back
  // to Current and clears the param.
  useEffect(() => {
    if (status === 'recently-added' && !hasRecentlyAdded) {
      setParam('status', null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, hasRecentlyAdded])

  // `?status=archived` was a real, shareable URL for as long as Archived was a
  // pill. It now names a status that does not exist, which would silently drop
  // the learner into an unfiltered active list — so translate it to the
  // collection it meant rather than letting the link rot.
  useEffect(() => {
    if (params.get('status') !== 'archived') return
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('status')
        next.set('collection', 'archived')
        return next
      },
      { replace: true },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params])

  const toggleState = (s: string) => {
    const next = new Set(states)
    if (next.has(s)) next.delete(s)
    else next.add(s)
    setParam('state', next.size === 0 ? null : Array.from(next).join(','))
  }

  const filtered = useMemo(() => {
    // TWO AXES, TWO STEPS. The collection scopes first (axis E — a location),
    // then the status tabs filter within whatever that left. Keeping them
    // separate is what lets a learner find the failed course among their
    // archived ones; collapsing them back into one control is what made "View
    // All" read as a lie.
    let list = courses.filter((c) => Boolean(c.archived) === (collection === 'archived'))
    if (status === 'recently-added') {
      // All recently-added records regardless of myStatus.
      list = list.filter((c) => isRecentlyAdded(c))
    } else if (status !== 'current') {
      list = list.filter((c) => c.myStatus === status)
    }
    if (search) list = list.filter((c) => c.title.toLowerCase().includes(search.toLowerCase()))
    if (states.size > 0) list = list.filter((c) => states.has(stateLabel(c.state)))
    list = [...list]
    if (sort === 'alpha') list.sort((a, b) => a.title.localeCompare(b.title))
    else if (sort === 'enrolled') list.sort((a, b) => b.enrolledAt.localeCompare(a.enrolledAt))
    else if (sort === 'recent') {
      // On the Recently Added tab, "recent" sorts by enrolledAt desc so the
      // newest additions sit at the top of the list.
      list.sort((a, b) => b.enrolledAt.localeCompare(a.enrolledAt))
    }
    return list
  }, [courses, collection, status, sort, search, states])

  const statusTabs: PillTabItem<StatusFilter>[] = [
    { id: 'current', label: 'View All' },
    ...(hasRecentlyAdded ? [{ id: 'recently-added' as const, label: 'Recently Added' }] : []),
    { id: 'in-progress', label: 'In Progress' },
    { id: 'not-started', label: 'Not Started' },
    { id: 'completed', label: 'Completed' },
  ]

  return (
    <div
      style={{
        padding: embedded ? '0 0 64px' : '24px 64px 64px',
        width: '100%',
        ...(contentWidth != null ? { maxWidth: contentWidth, margin: '0 auto' } : null),
      }}
    >
      <PageHeader
        title="My Courses"
        hideTitle={breadcrumbHeader}
        stack={breadcrumbHeader}
        titleStyle={titleStyle}
        right={
          // Search + view toggle share the header's right side (toggle sits to
          // the right of the search). In the rebrand shell the section hero
          // carries the search, so the embedded page drops its own — the toggle
          // still shows, top-right under the hero search.
          (!hideSearch && !aside) || (!forceCardView && tableViewEnabled) ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {!hideSearch && !aside && (
                <SearchInput
                  label="Search courses"
                  placeholder="Search Courses"
                  value={search}
                  onChange={(e) => setParam('q', e.target.value)}
                  style={{ width: 360 }}
                />
              )}
              {!forceCardView && tableViewEnabled && (
                <ViewToggle
                  value={requestedView}
                  onChange={(v) => setParam('view', v === 'card' ? null : v)}
                />
              )}
            </div>
          ) : undefined
        }
      />

      <div
        style={{
          display: 'grid',
          // Narrower filter rail + tighter gap so the card grid keeps room in
          // the rebrand shell's constrained content column (was 240px / 32px,
          // which pushed cards off the right edge in the embedded/demo view).
          gridTemplateColumns: aside
            ? asideRight
              ? `minmax(0, 1fr) ${asideWidth}px`
              : `${asideWidth}px minmax(0, 1fr)`
            : hideFilters
              ? '1fr'
              : '200px minmax(0, 1fr)',
          alignItems: aside ? 'start' : undefined,
          gap: 24,
          marginTop: 24,
        }}
      >
          {aside ? (
            /* WITH AN ASIDE (Atlas, 2026-10-06): search heads the left column
               at the aside's width, on the filter bar's row, and the aside
               starts level with the first row of cards. Both rows are held at
               ASIDE_ROW_H (the pills' 36; the search box is sized to it) and both
               columns use the same 24 gap, which is what keeps them level. */
            // `order` carries a right rail past the cards without moving it in
            // the markup.
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24, minWidth: 0, order: asideRight ? 1 : undefined }}>
              {!hideSearch && !hideListControls && (
                <div style={{ minHeight: ASIDE_ROW_H, display: 'flex', alignItems: 'center' }}>
                  <SearchInput
                    label="Search courses"
                    placeholder="Search Courses"
                    value={search}
                    onChange={(e) => setParam('q', e.target.value)}
                    // 12, the radius of the card under it and the course cards;
                    // the filter bar's height (2026-10-06).
                    style={{ width: '100%', height: ASIDE_ROW_H, borderRadius: 'var(--radius-lg)' }}
                  />
                </div>
              )}
              {aside}
            </div>
          ) : (!hideFilters && (
          <aside aria-label="My Courses filters" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--color-text-secondary)' }}>
              {inArchive
                ? `${filtered.length} archived course${filtered.length === 1 ? '' : 's'}`
                : `${filtered.length} Result${filtered.length === 1 ? '' : 's'}`}
            </p>
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: 13,
                  fontWeight: 600,
                  color: 'var(--color-text-secondary)',
                  marginBottom: 6,
                }}
              >
                Sort By
              </label>
              <Select
                label="Sort by"
                options={SORT_OPTIONS}
                value={sort}
                onChange={(e) => setParam('sort', e.target.value)}
                style={{ width: '100%' }}
                valueWeight={400}
              />
            </div>
            <div>
              <FilterAccordion label="Profession" activeCount={profession ? 1 : 0}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {PROFESSION_OPTIONS.map((opt) => (
                    <Radio
                      key={opt.value}
                      name="profession"
                      value={opt.value}
                      checked={profession === opt.value}
                      onChange={() => setParam('profession', opt.value)}
                      label={opt.label}
                    />
                  ))}
                </div>
              </FilterAccordion>
              <FilterAccordion label="State" activeCount={states.size}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {STATE_OPTIONS.map((s) => (
                    <Checkbox key={s} label={s} value={s} checked={states.has(s)} onChange={() => toggleState(s)} />
                  ))}
                </div>
              </FilterAccordion>
              <FilterAccordion label="Course Type" />
              <FilterAccordion label="Credit Type" />
              <FilterAccordion label="Credit Hours" />
              <FilterAccordion label="Enrollment Date" />
            </div>
          </aside>
          ))}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {/* Status tabs left, the collection link right. Two axes, two
                control shapes — pills filter by status, a link switches
                collection. The page header has no room for it (a 360px search
                plus the view toggle), so it lives here, pushed right the way
                Gift Recipients pins its Download link. */}
            {hideListControls ? null : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', minHeight: aside ? ASIDE_ROW_H : undefined }}>
              <PillTabs
                label="Filter by status"
                items={statusTabs}
                active={status}
                onChange={(v) => setParam('status', v === 'current' ? null : v)}
                size="compact"
                extraPaddingX={aside ? 4 : 0}
              />
              {/* Hidden at zero — a link into an empty room is worse than no
                  link, and its absence is also why the archived collection
                  needs no empty state of its own. */}
              {(inArchive || archivedCount > 0) && (
                <button
                  type="button"
                  className="cre-collection-link"
                  onClick={() => setParam('collection', inArchive ? null : 'archived')}
                  style={{
                    marginLeft: 'auto',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    border: 'none',
                    background: 'none',
                    padding: 0,
                    cursor: 'pointer',
                    fontFamily: 'var(--font-body)',
                    fontSize: 14,
                    fontWeight: 600,
                    // Colour lives on `.cre-collection-link` in tokens.css, not
                    // here — an inline value beats the stylesheet, so a
                    // `[data-theme]` block could never correct it. It was
                    // `cta-500` inline and failed AA (a11y C6).
                  }}
                >
                  {inArchive ? (
                    <>
                      <ArrowLeft size={14} aria-hidden />
                      Back to My Courses
                    </>
                  ) : (
                    `View Archived (${archivedCount})`
                  )}
                </button>
              )}
            </div>
            )}
            {cards ? (
              cards
            ) : filtered.length === 0 ? (
              <EmptyState
                title="No courses match your filters"
                description="Try clearing some filters, or browse the catalog to enroll in something new."
                actionLabel="Browse Catalog"
                actionTo="/catalog"
              />
            ) : view === 'table' ? (
              <MyCoursesTable rows={filtered} />
            ) : (
              <div
                style={{
                  display: 'grid',
                  // Responsive `1fr` cells (≥3 per row even in the rebrand
                  // shell's narrower content column); `fluid` lets the card
                  // shrink to fill the cell instead of forcing 265px.
                  gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 220px), 1fr))',
                  gap: 16,
                }}
              >
                {filtered.map((course) => (
                  <CourseCard
                    key={course.id}
                    data={course}
                    compact
                    fluid
                    titleSerif={cardTitleSerif}
                    onActivate={onActivateCourse ? () => onActivateCourse(course) : undefined}
                    onKebab={() => setDetailsCourse(course)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
        {/* Body intentionally empty — slice 2 builds the route, slice 3 the
            destination. An empty panel still beats a button that does nothing. */}
        <CourseDetailsPanel
          open={detailsCourse !== null}
          onClose={() => setDetailsCourse(null)}
          course={detailsCourse}
        />
    </div>
  )
}

function stateLabel(code: string): string {
  const map: Record<string, string> = {
    AL: 'Alabama',
    FL: 'Florida',
    GA: 'Georgia',
    NC: 'North Carolina',
    SC: 'South Carolina',
    TN: 'Tennessee',
    VA: 'Virginia',
  }
  return map[code] ?? code
}
