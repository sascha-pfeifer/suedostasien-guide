import { DocumentTextIcon } from '@sanity/icons/DocumentText'
import { defineArrayMember, defineField, defineType } from 'sanity'
import { flatSlugValidation, isUniqueFlatSlug } from '../slugRules'

export const post = defineType({
  name: 'post',
  title: 'Beitrag',
  type: 'document',
  icon: DocumentTextIcon,
  groups: [
    { name: 'content', title: 'Inhalt', default: true },
    { name: 'meta', title: 'Einordnung' },
    { name: 'seo', title: 'SEO' },
  ],
  fields: [
    defineField({ name: 'title', title: 'Titel (H1)', type: 'string', group: 'content', validation: (r) => r.required() }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      group: 'content',
      description: 'URL: /{slug}/ – bei migrierten Beiträgen NICHT ändern (1:1-URL-Erhalt).',
      options: { source: 'title', maxLength: 96, isUnique: isUniqueFlatSlug },
      validation: flatSlugValidation,
    }),
    defineField({ name: 'excerpt', title: 'Kurzbeschreibung (Teaser)', type: 'text', rows: 3, group: 'content' }),
    defineField({ name: 'mainImage', title: 'Beitragsbild', type: 'figure', group: 'content' }),
    defineField({ name: 'body', title: 'Inhalt', type: 'blockContent', group: 'content' }),
    defineField({
      name: 'publishedAt',
      title: 'Veröffentlicht am',
      type: 'datetime',
      group: 'meta',
      validation: (r) => r.required(),
    }),
    defineField({ name: 'updatedAt', title: 'Zuletzt inhaltlich aktualisiert', type: 'datetime', group: 'meta' }),
    defineField({
      name: 'categories',
      title: 'Kategorien',
      type: 'array',
      group: 'meta',
      of: [defineArrayMember({ type: 'reference', to: [{ type: 'category' }] })],
    }),
    defineField({ name: 'seo', title: 'SEO', type: 'seo', group: 'seo' }),
    defineField({ name: 'legacy', title: 'Herkunft (WordPress)', type: 'legacyInfo', group: 'seo' }),
  ],
  orderings: [{ title: 'Neueste zuerst', name: 'publishedDesc', by: [{ field: 'publishedAt', direction: 'desc' }] }],
  preview: {
    select: { title: 'title', slug: 'slug.current', media: 'mainImage' },
    prepare: ({ title, slug, media }) => ({ title, subtitle: slug ? `/${slug}/` : 'ohne Slug', media }),
  },
})
