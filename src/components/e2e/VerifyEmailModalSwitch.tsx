import type { ComponentProps } from 'react'
import { VerifyEmailModalV3 } from '@/components/e2e/VerifyEmailModalV3'
import { VerifyEmailModalV4 } from '@/components/e2e/VerifyEmailModalV4'
import { useInviteV4 } from '@/data/inviteV4Modals'

/**
 * V3's email check, or its V4 copy — `invite-v4-modals` chooses (2026-12-17,
 * Afsana). The two take the same props, so the checkout passes them through
 * and never knows which drew. Neither file knows the other exists.
 */
export function VerifyEmailModalSwitch(props: ComponentProps<typeof VerifyEmailModalV3>) {
  return useInviteV4() ? <VerifyEmailModalV4 {...props} /> : <VerifyEmailModalV3 {...props} />
}
