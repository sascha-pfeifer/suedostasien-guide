import { CogIcon } from '@sanity/icons/Cog'
import { defineArrayMember, defineField, defineType } from 'sanity'
import { DEFAULT_AFFILIATE_DISCLOSURE, DEFAULT_AMAZON_DISCLOSURE } from '../../../lib/disclosure-texts'

export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Einstellungen',
  type: 'document',
  icon: CogIcon,
  groups: [
    { name: 'general', title: 'Allgemein', default: true },
    { name: 'nav', title: 'Navigation' },
    { name: 'affiliate', title: 'Affiliate-Hinweise' },
  ],
  fields: [
    defineField({ name: 'siteTitle', title: 'Name der Website', type: 'string', group: 'general', initialValue: 'Südostasien für Einsteiger' }),
    defineField({ name: 'siteDescription', title: 'Standard-Beschreibung', type: 'text', rows: 3, group: 'general' }),
    defineField({
      name: 'homePage',
      title: 'Startseite',
      type: 'reference',
      to: [{ type: 'page' }],
      group: 'general',
      description: 'Diese Seite wird unter / ausgeliefert (WordPress-ID 9).',
    }),
    defineField({ name: 'defaultOgImage', title: 'Standard-Social-Media-Bild', type: 'image', group: 'general' }),
    defineField({
      name: 'mainNav',
      title: 'Hauptnavigation',
      type: 'array',
      group: 'nav',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'navItem',
          fields: [
            defineField({ name: 'label', title: 'Text', type: 'string', validation: (r) => r.required() }),
            defineField({
              name: 'target',
              title: 'Ziel',
              type: 'reference',
              to: [{ type: 'page' }, { type: 'post' }, { type: 'category' }],
            }),
            defineField({ name: 'path', title: 'oder fester Pfad (z. B. /blog/)', type: 'string' }),
          ],
        }),
      ],
    }),
    defineField({
      name: 'affiliateDisclosure',
      title: 'Hinweis in Beiträgen mit Affiliate-Links',
      type: 'text',
      rows: 3,
      group: 'affiliate',
      initialValue: DEFAULT_AFFILIATE_DISCLOSURE,
      description: 'Erscheint automatisch oben in jedem Beitrag / jeder Seite mit mindestens einem Affiliate-Link.',
    }),
    defineField({
      name: 'amazonDisclosure',
      title: 'Amazon-Pflichthinweis',
      type: 'string',
      group: 'affiliate',
      initialValue: DEFAULT_AMAZON_DISCLOSURE,
      description: 'Erscheint automatisch in Beiträgen mit Amazon-Links, im Footer und in Impressum/Datenschutz.',
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'legalAffiliateSection',
      title: 'Affiliate-Abschnitt für Impressum/Datenschutz',
      type: 'blockContent',
      group: 'affiliate',
      description: 'Wird in Impressum und Datenschutzerklärung angehängt (falls dort aktiviert).',
    }),
  ],
  preview: { prepare: () => ({ title: 'Einstellungen' }) },
})
