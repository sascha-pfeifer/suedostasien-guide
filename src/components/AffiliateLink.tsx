import type { ReactNode } from 'react'
import { AFFILIATE_MARKER, AFFILIATE_MARKER_TITLE, AFFILIATE_REL, buildAffiliateHref } from '@/lib/affiliate'
import type { ResolvedAffiliateLink } from '@/lib/types'

/**
 * EINZIGE Stelle, an der Affiliate-Links gerendert werden.
 * Setzt immer rel="sponsored noopener noreferrer", target="_blank" und die
 * sichtbare Kennzeichnung (*).
 */
export function AffiliateAnchor({
  link,
  children,
  className,
}: {
  link: ResolvedAffiliateLink | null | undefined
  children: ReactNode
  className?: string
}) {
  const href = link && link.status !== 'disabled' ? buildAffiliateHref(link) : null
  if (!href) return <>{children}</>
  return (
    <a
      href={href}
      rel={AFFILIATE_REL}
      target="_blank"
      className={className}
      data-affiliate={link?.partner?.name ?? 'true'}
    >
      {children}
      <sup className="ml-0.5 no-underline" title={AFFILIATE_MARKER_TITLE} aria-label={AFFILIATE_MARKER_TITLE}>
        {AFFILIATE_MARKER}
      </sup>
    </a>
  )
}
