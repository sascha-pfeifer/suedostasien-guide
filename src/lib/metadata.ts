import type { Metadata } from 'next'
import { isNoindexPath } from '@/config/url-policy'
import { siteUrl } from './paths'
import type { SeoFields } from './types'

export function buildMetadata({
  path,
  title,
  description,
  seo,
  siteTitle,
}: {
  path: string
  title?: string
  description?: string
  seo?: SeoFields
  siteTitle?: string
}): Metadata {
  const noindex = seo?.noindex || isNoindexPath(path)
  const canonical = `${siteUrl}${seo?.canonical || path}`
  const fullTitle = seo?.metaTitle || (title ? `${title} – ${siteTitle || 'Südostasien für Einsteiger'}` : siteTitle)
  return {
    title: { absolute: fullTitle || 'Südostasien für Einsteiger' },
    description: seo?.metaDescription || description,
    alternates: { canonical },
    robots: noindex ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: { url: canonical, title: fullTitle, description: seo?.metaDescription || description, locale: 'de_DE' },
  }
}
