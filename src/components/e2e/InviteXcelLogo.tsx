import type { CSSProperties } from 'react'
import { useInviteV4 } from '@/data/inviteV4Modals'

/**
 * THE LOGO ON INVITE FLOW V3's PAGES — 2026-12-23, Afsana: "the new logo
 * should be shown". With `invite-v4-modals` on it is the new XCEL lockup, to
 * match the V4 modals drawn over the pages; off, V3's own, unchanged. The
 * shared header and footer draw it too, and V1 and V2 keep the old one
 * (`useInviteV4`).
 *
 * `style` is V3's box for the old mark. The new one is taller for its width,
 * so it takes a size of its own (`newHeight`: 48 in a header, 56 in a
 * modal, from the Revised eCommerce and Identity Designs page). The width is
 * worked out rather than `auto`, which a flex column would stretch.
 */
export function InviteXcelLogo({ style, newHeight }: { style: CSSProperties; newHeight: number }) {
  const isNew = useInviteV4()
  return (
    <img
      src={isNew ? '/brand/xcel-logo-new.svg' : '/brand/xcel-logo.webp'}
      alt="XCEL Insurance Training by Colibri"
      style={isNew ? { ...style, width: Math.round((newHeight * 144) / 65), height: newHeight } : style}
    />
  )
}
