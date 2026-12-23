import { useFeatureFlag } from '@/context/FeatureFlagContext'
import { INVITE_FLOW_VERSION_FLAG, resolveInviteFlowVersion } from './inviteFlowVersions'

/** The flag that swaps V3's modals for the accessibility pass's (2026-12-17). */
export const INVITE_V4_MODALS_FLAG = 'invite-v4-modals'

/**
 * Are the V4 modals and the new logo on? (2026-12-23) Only in Invite Flow V3:
 * the site header, the footer, the partner header and the cart are shared
 * with V1 and V2, which keep their own look whatever this flag says.
 */
export function useInviteV4(): boolean {
  const on = useFeatureFlag(INVITE_V4_MODALS_FLAG).enabled
  const version = resolveInviteFlowVersion(useFeatureFlag(INVITE_FLOW_VERSION_FLAG).variant)
  return on && version === 'v3'
}
