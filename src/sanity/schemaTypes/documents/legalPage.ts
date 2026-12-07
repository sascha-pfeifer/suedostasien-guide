import { CheckmarkCircleIcon } from '@sanity/icons/CheckmarkCircle'
import { defineField, defineType } from 'sanity'

const placeholderCheck = (v: unknown) =>
  typeof v === 'string' && /PLATZHALTER/i.test(v) ? 'Enthält noch einen PLATZHALTER.' : true

/**
 * Rechtsseiten (Impressum, Datenschutz, Cookie-Richtlinie).
 * Feste Dokument-IDs und Slugs, siehe src/sanity/structure.ts.
 * Die Pflichtangaben im Impressum sind als Felder strukturiert, damit nichts
 * vergessen wird. Der Affiliate- und Amazon-Abschnitt wird automatisch aus den
 * Einstellungen ergänzt (Schalter unten).
 */
export const legalPage = defineType({
  name: 'legalPage',
  title: 'Rechtsseite',
  type: 'document',
  icon: CheckmarkCircleIcon,
  fields: [
    defineField({
      name: 'legalType',
      title: 'Art',
      type: 'string',
      readOnly: true,
      options: {
        list: [
          { title: 'Impressum', value: 'impressum' },
          { title: 'Datenschutzerklärung', value: 'datenschutz' },
          { title: 'Cookie-Richtlinie', value: 'cookies' },
        ],
      },
      validation: (r) => r.required(),
    }),
    defineField({ name: 'title', title: 'Titel', type: 'string', validation: (r) => r.required() }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      readOnly: true,
      description: 'Fest: impressum, privacy-policy, cookie-richtlinie-eu (1:1 aus WordPress).',
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'impressum',
      title: 'Pflichtangaben Impressum (§ 5 DDG, § 18 Abs. 2 MStV)',
      type: 'object',
      hidden: ({ document }) => document?.legalType !== 'impressum',
      fields: [
        defineField({ name: 'name', title: 'Vor- und Nachname / Firma', type: 'string', validation: (r) => r.required().custom(placeholderCheck) }),
        defineField({ name: 'street', title: 'Straße und Hausnummer', type: 'string', validation: (r) => r.required().custom(placeholderCheck) }),
        defineField({ name: 'zipCity', title: 'PLZ und Ort', type: 'string', validation: (r) => r.required().custom(placeholderCheck) }),
        defineField({ name: 'country', title: 'Land', type: 'string', initialValue: 'Deutschland' }),
        defineField({ name: 'email', title: 'E-Mail', type: 'string', validation: (r) => r.required().email().custom((v) => (typeof v === 'string' && /example\.com$/i.test(v) ? 'Enthält noch die PLATZHALTER-Adresse.' : true)) }),
        defineField({ name: 'phone', title: 'Telefon (oder anderer schneller Kontaktweg)', type: 'string', validation: (r) => r.custom(placeholderCheck) }),
        defineField({ name: 'vatId', title: 'USt-IdNr. (falls vorhanden)', type: 'string' }),
        defineField({
          name: 'responsibleMStV',
          title: 'Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV',
          type: 'text',
          rows: 3,
          description: 'Name und Anschrift. Leer = wie oben.',
        }),
      ],
    }),
    defineField({
      name: 'body',
      title: 'Text',
      type: 'blockContent',
      description: 'Für die Datenschutzerklärung den vollständigen Text hier einfügen (z. B. aus einem Generator, danach prüfen).',
    }),
    defineField({
      name: 'includeAffiliateSection',
      title: 'Abschnitt „Affiliate-Links & Amazon-Partnerprogramm“ automatisch anhängen',
      type: 'boolean',
      initialValue: true,
      hidden: ({ document }) => document?.legalType === 'cookies',
    }),
    defineField({ name: 'lastReviewed', title: 'Zuletzt rechtlich geprüft am', type: 'date' }),
    defineField({ name: 'seo', title: 'SEO', type: 'seo' }),
    defineField({ name: 'legacy', title: 'Herkunft (WordPress)', type: 'legacyInfo' }),
  ],
  preview: {
    select: { title: 'title', slug: 'slug.current' },
    prepare: ({ title, slug }) => ({ title, subtitle: slug ? `/${slug}/` : '' }),
  },
})
