import { UsersIcon } from '@sanity/icons/Users'
import { defineField, defineType } from 'sanity'
import { isPlaceholder } from '../../../lib/affiliate'

/**
 * Partnerprogramm / Anbieter (Klook, Kiwi.com, Aviasales, Yesim, SafetyWing,
 * Amazon …). Hier liegen Partner-IDs zentral – ändert sich eine ID, wird sie
 * an einer Stelle gepflegt.
 */
export const affiliatePartner = defineType({
  name: 'affiliatePartner',
  title: 'Affiliate-Partner',
  type: 'document',
  icon: UsersIcon,
  fields: [
    defineField({ name: 'name', title: 'Anbieter', type: 'string', validation: (r) => r.required() }),
    defineField({
      name: 'network',
      title: 'Netzwerk',
      type: 'string',
      options: {
        list: [
          { title: 'Travelpayouts', value: 'travelpayouts' },
          { title: 'Amazon PartnerNet', value: 'amazon' },
          { title: 'Direktes Referral-Programm', value: 'referral' },
          { title: 'Sonstiges', value: 'other' },
        ],
      },
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'partnerId',
      title: 'Partner-ID / Marker / Tracking-ID',
      type: 'string',
      description: 'z. B. Travelpayouts-Marker, Amazon-Tag (…-21), SafetyWing-referenceID. Fehlt sie noch: PLATZHALTER stehen lassen.',
      validation: (r) =>
        r.custom((v: string | undefined) => (isPlaceholder(v) ? 'Partner-ID fehlt noch (PLATZHALTER).' : true)).warning(),
    }),
    defineField({
      name: 'deeplinkTemplate',
      title: 'Deeplink-Vorlage (optional)',
      type: 'string',
      description:
        'Baut aus einer normalen Anbieter-URL einen Partnerlink. Platzhalter: {partnerId} und {url}. Die genaue Vorlage im Travelpayouts-Dashboard unter „Tools > Links“ nachsehen.',
    }),
    defineField({
      name: 'isAmazon',
      title: 'Amazon-Partnerprogramm',
      type: 'boolean',
      initialValue: false,
      description: 'Löst zusätzlich den Pflichthinweis „Als Amazon-Partner verdiene ich an qualifizierten Verkäufen.“ aus.',
    }),
    defineField({ name: 'dashboardUrl', title: 'Link zum Partner-Dashboard (intern)', type: 'url' }),
    defineField({ name: 'notes', title: 'Notizen (intern)', type: 'text', rows: 3 }),
  ],
  preview: {
    select: { title: 'name', network: 'network', pid: 'partnerId' },
    prepare: ({ title, network, pid }) => ({
      title,
      subtitle: `${network ?? ''}${isPlaceholder(pid) ? ' · ⚠ Partner-ID fehlt' : ''}`,
    }),
  },
})
