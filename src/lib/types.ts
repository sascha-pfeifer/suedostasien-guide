/** Schlanke Typen für Query-Ergebnisse. Für volle Typsicherheit: npm run sanity:typegen. */
import type { PortableTextBlock } from 'next-sanity'

export interface ResolvedAffiliateLink {
  _id: string
  label?: string
  url?: string
  status?: 'active' | 'missingPartnerId' | 'review' | 'disabled'
  useDeeplinkTemplate?: boolean
  partner?: { name?: string; partnerId?: string; deeplinkTemplate?: string; isAmazon?: boolean } | null
}

export interface SeoFields {
  metaTitle?: string
  metaDescription?: string
  canonical?: string
  noindex?: boolean
  ogImage?: unknown
}

export type Body = (PortableTextBlock | { _type: string; _key: string; [k: string]: unknown })[]

export interface ImpressumData {
  name?: string
  street?: string
  zipCity?: string
  country?: string
  email?: string
  phone?: string
  vatId?: string
  responsibleMStV?: string
}

export interface ContentDoc {
  _id: string
  _type: 'post' | 'page' | 'legalPage'
  title: string
  excerpt?: string
  intro?: string
  publishedAt?: string
  updatedAt?: string
  mainImage?: { asset?: unknown; alt?: string; caption?: string }
  seo?: SeoFields
  legalType?: 'impressum' | 'datenschutz' | 'cookies'
  impressum?: ImpressumData
  includeAffiliateSection?: boolean
  lastReviewed?: string
  categories?: { title: string; slug: string }[]
  body?: Body
}

export interface PostListItem {
  _id: string
  title: string
  excerpt?: string
  publishedAt?: string
  mainImage?: ContentDoc['mainImage']
  slug: string
}

export interface Settings {
  siteTitle?: string
  siteDescription?: string
  affiliateDisclosure?: string
  amazonDisclosure?: string
  legalAffiliateSection?: Body
  homePageId?: string
  mainNav?: { label: string; path?: string; target?: { _type: string; slug: string } | null }[]
}
