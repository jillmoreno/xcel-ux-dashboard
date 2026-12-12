import { describe, expect, it } from 'vitest'
import { FEATURE_FLAGS } from '@/context/FeatureFlagContext'
import { ARCHIVED_ITEMS } from '@/data/archivedItems'
import { flagScopeForPath } from '@/components/account/FeatureFlagPanel'

/**
 * THE 2026-12-11 CLEANUP — twenty-six pre-Atlas flags retired at the value
 * each already had (Jillienne: "Yes, retire all 26", then "Retire all five"
 * for the ones that change something visible).
 *
 * ⚠ RESTORING ONE MEANS TAKING IT OUT OF THIS LIST. That is the point: a key
 * cannot drift back into the catalog without someone reading the Archive row
 * that says what else has to come back with it.
 */
const RETIRED = [
  'courses-hide-filters', 'courses-table-view',
  'learning-paths-table-view', 'learning-paths-status-taxonomy',
  'dashboard-recommended-blurb', 'dashboard-recommended-carousel', 'home-recommended-card-ab',
  'learning-library-hero', 'learning-library-card-style',
  'dashboard-setup-variant', 'setup-goal-layout',
  'onboarding-education-type', 'onboarding-license-count', 'onboarding-state-count',
  'setup-goal-renew', 'setup-goal-certification', 'setup-goal-ce', 'setup-goal-explore',
  'dashboard-free-content-bands', 'dashboard-career-tools', 'clp-jump-back-in',
  'resource-attachments', 'resource-suggested-topics',
  'resource-suggestion-reason', 'resource-suggestion-filters',
  'gift-recipients-reminder',
]

describe('the flags retired on 2026-12-11', () => {
  it('is all twenty-six', () => {
    expect(new Set(RETIRED).size).toBe(26)
  })

  it.each(RETIRED)('%s is out of the catalog', (key) => {
    expect(FEATURE_FLAGS.find((f) => f.key === key)).toBeUndefined()
  })

  it.each(RETIRED)('%s is named in an Archive row', (key) => {
    /* The archive convention's half of the bargain: the flag row says what it
       was frozen at and which variants went. */
    expect(ARCHIVED_ITEMS.some((r) => (r.flag ?? '').includes('`' + key + '`'))).toBe(true)
  })

  it('leaves no retired key in a flag-panel scope', () => {
    for (const path of ['/dashboard-rebrand', '/onboarding-flow', '/resource-updates']) {
      const scope = flagScopeForPath(path) ?? []
      expect(scope.filter((k) => RETIRED.includes(k)), path).toEqual([])
    }
  })
})
