import { LinkIcon } from '@sanity/icons/Link'
import { defineField, defineType } from 'sanity'
import { isAffiliateUrl } from '../../../lib/affiliate'

/**
 * Ein zentral gepflegter Affiliate-Link. Beiträge verweisen nur per Referenz
 * hierauf (Fließtext-Markierung oder Affiliate-Block). rel="sponsored
 * noopener noreferrer" und die Kennzeichnung setzt das Frontend automatisch.
 */
export const affiliateLink = defineType({
  name: 'affiliateLink',
  title: 'Affiliate-Link',
  type: 'document',
  icon: LinkIcon,
  fields: [
    defineField({
      name: 'label',
      title: 'Bezeichnung / Standard-Linktext',
      type: 'string',
      description: 'Wird im Affiliate-Block als Button-Text verwendet.',
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'partner',
      title: 'Partner',
      type: 'reference',
      to: [{ type: 'affiliatePartner' }],
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'url',
      title: 'Ziel-URL',
      type: 'url',
      validation: (r) => [
        r.required().uri({ scheme: ['https'] }),
        r
          .custom((v: string | undefined) =>
            !v || isAffiliateUrl(v) ? true : 'Domain ist nicht als Affiliate-Domain bekannt – bitte prüfen (src/lib/affiliate.ts).',
          )
          .warning(),
      ],
    }),
    defineField({
      name: 'useDeeplinkTemplate',
      title: 'Über Deeplink-Vorlage des Partners ausgeben',
      type: 'boolean',
      initialValue: false,
      description: 'Für Anbieter-URLs ohne Partner-ID (z. B. klook.com/…): die Vorlage des Partners hängt die Partner-ID an.',
    }),
    defineField({
      name: 'status',
      title: 'Status',
      type: 'string',
      options: {
        list: [
          { title: 'Aktiv', value: 'active' },
          { title: 'Partner-ID fehlt', value: 'missingPartnerId' },
          { title: 'Prüfen', value: 'review' },
          { title: 'Deaktiviert (wird als reiner Text ausgegeben)', value: 'disabled' },
        ],
        layout: 'radio',
      },
      initialValue: 'active',
      validation: (r) =>
        r.custom((v) => (v === 'missingPartnerId' ? 'Partner-ID fehlt noch – Link neu erzeugen.' : true)).warning(),
    }),
    defineField({ name: 'legacyUrl', title: 'Ursprüngliche URL (WordPress)', type: 'url', readOnly: true }),
    defineField({ name: 'usedOn', title: 'Ursprünglich verwendet auf', type: 'array', of: [{ type: 'string' }], readOnly: true }),
    defineField({ name: 'notes', title: 'Notizen (intern)', type: 'text', rows: 2 }),
  ],
  preview: {
    select: { title: 'label', partner: 'partner.name', status: 'status' },
    prepare: ({ title, partner, status }) => ({
      title,
      subtitle: `${partner ?? '–'}${status && status !== 'active' ? ` · ⚠ ${status}` : ''}`,
    }),
  },
})
