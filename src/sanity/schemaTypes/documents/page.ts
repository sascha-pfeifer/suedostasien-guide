import { DocumentIcon } from '@sanity/icons/Document'
import { defineField, defineType } from 'sanity'
import { flatSlugValidation, isUniqueFlatSlug } from '../slugRules'

export const page = defineType({
  name: 'page',
  title: 'Seite',
  type: 'document',
  icon: DocumentIcon,
  groups: [
    { name: 'content', title: 'Inhalt', default: true },
    { name: 'seo', title: 'SEO' },
  ],
  fields: [
    defineField({ name: 'title', title: 'Titel (H1)', type: 'string', group: 'content', validation: (r) => r.required() }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      group: 'content',
      description:
        'URL: /{slug}/ – bei migrierten Seiten NICHT ändern. Die Startseite wird unter „Einstellungen“ gewählt, ihr Slug ist egal.',
      options: { source: 'title', maxLength: 96, isUnique: isUniqueFlatSlug },
      validation: flatSlugValidation,
    }),
    defineField({
      name: 'pageType',
      title: 'Seitentyp',
      type: 'string',
      group: 'content',
      options: {
        list: [
          { title: 'Standardseite', value: 'standard' },
          { title: 'Länder-/Themen-Hub', value: 'hub' },
          { title: 'Kontakt', value: 'contact' },
        ],
      },
      initialValue: 'standard',
    }),
    defineField({ name: 'intro', title: 'Einleitung', type: 'text', rows: 3, group: 'content' }),
    defineField({ name: 'mainImage', title: 'Titelbild', type: 'figure', group: 'content' }),
    defineField({ name: 'body', title: 'Inhalt', type: 'blockContent', group: 'content' }),
    defineField({ name: 'seo', title: 'SEO', type: 'seo', group: 'seo' }),
    defineField({ name: 'legacy', title: 'Herkunft (WordPress)', type: 'legacyInfo', group: 'seo' }),
  ],
  preview: {
    select: { title: 'title', slug: 'slug.current', media: 'mainImage' },
    prepare: ({ title, slug, media }) => ({ title, subtitle: slug ? `/${slug}/` : 'ohne Slug', media }),
  },
})
