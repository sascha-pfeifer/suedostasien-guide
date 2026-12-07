import { defineField, defineType } from 'sanity'

export const seo = defineType({
  name: 'seo',
  title: 'SEO',
  type: 'object',
  options: { collapsible: true, collapsed: true },
  fields: [
    defineField({
      name: 'metaTitle',
      title: 'SEO-Titel',
      type: 'string',
      description: 'Aus Yoast übernehmen. Leer = Dokumenttitel.',
      validation: (r) => r.max(70).warning('Länger als 70 Zeichen wird in Google meist abgeschnitten.'),
    }),
    defineField({
      name: 'metaDescription',
      title: 'Meta-Description',
      type: 'text',
      rows: 3,
      validation: (r) => r.max(160).warning('Länger als 160 Zeichen wird meist abgeschnitten.'),
    }),
    defineField({ name: 'focusKeyword', title: 'Fokus-Keyword (aus Yoast, nur intern)', type: 'string' }),
    defineField({
      name: 'canonical',
      title: 'Canonical (optional)',
      type: 'string',
      description: 'Nur setzen, wenn er vom eigenen Pfad abweicht, z. B. /thailand-fur-einsteiger/. Relativer Pfad mit Slash am Ende.',
      validation: (r) =>
        r.custom((v) => (!v || /^\/([a-z0-9-]+\/)*$/.test(v) ? true : 'Relativer Pfad wie /slug/ erwartet')),
    }),
    defineField({
      name: 'noindex',
      title: 'Nicht indexieren (noindex)',
      type: 'boolean',
      initialValue: false,
      description: 'Seite bleibt erreichbar, erscheint aber nicht in Google und nicht in der Sitemap.',
    }),
    defineField({ name: 'ogImage', title: 'Social-Media-Bild', type: 'image' }),
  ],
})
