import { PortableText, type PortableTextComponents } from 'next-sanity'
import Link from 'next/link'
import { AffiliateAnchor } from './AffiliateLink'
import { AffiliateBox } from './AffiliateBox'
import { Faq } from './Faq'
import { Figure } from './Figure'
import { InfoBox } from './InfoBox'
import { Table } from './Table'
import { AFFILIATE_MARKER, AFFILIATE_MARKER_TITLE, AFFILIATE_REL, EXTERNAL_REL, isAffiliateUrl } from '@/lib/affiliate'
import { pathFor, siteUrl } from '@/lib/paths'
import type { Body } from '@/lib/types'

const components: PortableTextComponents = {
  types: {
    figure: ({ value }) => <Figure value={value} />,
    infoBox: ({ value }) => <InfoBox value={value} />,
    faq: ({ value }) => <Faq value={value} />,
    affiliateBox: ({ value }) => <AffiliateBox value={value} />,
    table: ({ value }) => <Table value={value} />,
  },
  marks: {
    affiliateLinkMark: ({ value, children }) => <AffiliateAnchor link={value?.link}>{children}</AffiliateAnchor>,
    internalLink: ({ value, children }) => {
      const href = `${pathFor(value?.target)}${value?.anchor ? `#${value.anchor}` : ''}`
      return <Link href={href}>{children}</Link>
    },
    externalLink: ({ value, children }) => {
      const href: string | undefined = value?.href
      if (!href) return <>{children}</>
      if (href.startsWith('mailto:')) return <a href={href}>{children}</a>
      // Eigene Domain (z. B. /blog/ aus dem WordPress-Import): normal intern verlinken
      if (href.startsWith(`${siteUrl}/`)) return <Link href={href.slice(siteUrl.length)}>{children}</Link>
      // Sicherheitsnetz: Affiliate-URL als normaler Link → trotzdem sponsored + Kennzeichnung
      if (isAffiliateUrl(href)) {
        return (
          <a href={href} rel={AFFILIATE_REL} target="_blank">
            {children}
            <sup title={AFFILIATE_MARKER_TITLE}>{AFFILIATE_MARKER}</sup>
          </a>
        )
      }
      return (
        <a href={href} rel={value?.nofollow ? `${EXTERNAL_REL} nofollow` : EXTERNAL_REL} target="_blank">
          {children}
        </a>
      )
    },
  },
}

export function PortableTextBody({ value }: { value: Body | undefined }) {
  if (!value?.length) return null
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return <PortableText value={value as any} components={components} />
}
