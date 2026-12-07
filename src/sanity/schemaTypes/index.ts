import type { SchemaTypeDefinition } from 'sanity'
import { affiliateLink } from './documents/affiliateLink'
import { affiliatePartner } from './documents/affiliatePartner'
import { category } from './documents/category'
import { legalPage } from './documents/legalPage'
import { page } from './documents/page'
import { post } from './documents/post'
import { siteSettings } from './documents/siteSettings'
import { affiliateBox } from './objects/affiliateBox'
import { affiliateLinkMark, externalLink, internalLink } from './objects/annotations'
import { blockContent } from './objects/blockContent'
import { faq } from './objects/faq'
import { figure } from './objects/figure'
import { infoBox } from './objects/infoBox'
import { legacyInfo } from './objects/legacyInfo'
import { seo } from './objects/seo'
import { table } from './objects/table'

export const schemaTypes: SchemaTypeDefinition[] = [
  // Dokumente
  post,
  page,
  category,
  legalPage,
  affiliatePartner,
  affiliateLink,
  siteSettings,
  // Objekte & Blöcke
  blockContent,
  figure,
  infoBox,
  faq,
  affiliateBox,
  table,
  externalLink,
  internalLink,
  affiliateLinkMark,
  seo,
  legacyInfo,
]

/** Dokumenttypen, die nur einmal existieren (feste IDs). */
export const SINGLETON_TYPES = new Set(['siteSettings'])
