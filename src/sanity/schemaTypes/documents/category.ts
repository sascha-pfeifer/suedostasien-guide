import { FolderIcon } from '@sanity/icons/Folder'
import { defineField, defineType } from 'sanity'

export const category = defineType({
  name: 'category',
  title: 'Kategorie',
  type: 'document',
  icon: FolderIcon,
  fields: [
    defineField({ name: 'title', title: 'Name', type: 'string', validation: (r) => r.required() }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      description: 'URL: /category/{slug}/ – bestehende Slugs nicht ändern.',
      options: { source: 'title', maxLength: 64 },
      validation: (r) =>
        r.required().custom((v) => (!v?.current || /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v.current) ? true : 'Ungültiger Slug')),
    }),
    defineField({ name: 'description', title: 'Beschreibung (Intro auf der Kategorieseite)', type: 'text', rows: 4 }),
    defineField({ name: 'seo', title: 'SEO', type: 'seo' }),
  ],
  preview: {
    select: { title: 'title', slug: 'slug.current' },
    prepare: ({ title, slug }) => ({ title, subtitle: slug ? `/category/${slug}/` : '' }),
  },
})
