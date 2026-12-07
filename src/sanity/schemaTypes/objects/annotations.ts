import { LinkIcon } from '@sanity/icons/Link'
import { TagIcon } from '@sanity/icons/Tag'
import { DocumentIcon } from '@sanity/icons/Document'
import { defineField, defineType } from 'sanity'
import { isAffiliateUrl, isAllowlistedDomain } from '../../../lib/affiliate'

/** Normaler externer Link. Affiliate-URLs werden hier abgelehnt. */
export const externalLink = defineType({
  name: 'externalLink',
  title: 'Externer Link',
  type: 'object',
  icon: LinkIcon,
  fields: [
    defineField({
      name: 'href',
      title: 'URL',
      type: 'url',
      validation: (r) => [
        r.required().uri({ scheme: ['https', 'http', 'mailto'] }),
        r.custom((v: string | undefined) =>
          v && isAffiliateUrl(v)
            ? 'Das ist ein Affiliate-Link. Bitte unter „Affiliate“ anlegen und als Affiliate-Link einfügen.'
            : true,
        ),
        r
          .custom((v: string | undefined) =>
            !v || v.startsWith('mailto:') || isAllowlistedDomain(v)
              ? true
              : 'Domain steht nicht auf der Allowlist – bitte Ziel einmal manuell prüfen.',
          )
          .warning(),
      ],
    }),
    defineField({
      name: 'nofollow',
      title: 'nofollow setzen',
      type: 'boolean',
      initialValue: false,
    }),
  ],
})

/** Link auf einen eigenen Inhalt – bleibt bei Slug-Änderungen korrekt. */
export const internalLink = defineType({
  name: 'internalLink',
  title: 'Interner Link',
  type: 'object',
  icon: DocumentIcon,
  fields: [
    defineField({
      name: 'reference',
      title: 'Ziel',
      type: 'reference',
      to: [{ type: 'post' }, { type: 'page' }, { type: 'category' }, { type: 'legalPage' }],
      validation: (r) => r.required(),
    }),
    defineField({ name: 'anchor', title: 'Sprungmarke (optional, ohne #)', type: 'string' }),
  ],
})

/**
 * Affiliate-Link im Fließtext. Verweist auf ein zentral gepflegtes
 * affiliateLink-Dokument. rel="sponsored noopener noreferrer" und die
 * Kennzeichnung (*) setzt das Frontend automatisch.
 */
export const affiliateLinkMark = defineType({
  name: 'affiliateLinkMark',
  title: 'Affiliate-Link',
  type: 'object',
  icon: TagIcon,
  fields: [
    defineField({
      name: 'link',
      title: 'Affiliate-Link',
      type: 'reference',
      to: [{ type: 'affiliateLink' }],
      validation: (r) => r.required(),
    }),
  ],
})
