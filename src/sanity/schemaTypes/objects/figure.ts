import { ImageIcon } from '@sanity/icons/Image'
import { defineField, defineType } from 'sanity'

/**
 * Geprüftes Bild. SVG und alle Nicht-Bild-Formate sind ausgeschlossen
 * (siehe Medien-Checkliste in whitelist-relaunch.md). Alt-Text ist Pflicht.
 */
export const figure = defineType({
  name: 'figure',
  title: 'Bild',
  type: 'image',
  icon: ImageIcon,
  options: {
    hotspot: true,
    accept: 'image/jpeg,image/png,image/webp,image/gif',
  },
  fields: [
    defineField({
      name: 'alt',
      title: 'Alternativtext',
      type: 'string',
      description: 'Beschreibt das Bild für Screenreader und Google. Pflichtfeld.',
      validation: (r) => r.required().min(5).error('Bitte einen aussagekräftigen Alt-Text eingeben.'),
    }),
    defineField({ name: 'caption', title: 'Bildunterschrift', type: 'string' }),
    defineField({
      name: 'credit',
      title: 'Bildquelle',
      type: 'object',
      options: { columns: 2 },
      fields: [
        defineField({
          name: 'source',
          title: 'Quelle',
          type: 'string',
          options: {
            list: [
              { title: 'Eigenes Foto', value: 'eigen' },
              { title: 'Pixabay', value: 'pixabay' },
              { title: 'Pexels', value: 'pexels' },
              { title: 'Unsplash', value: 'unsplash' },
              { title: 'Sonstige (Lizenz prüfen!)', value: 'sonstige' },
            ],
          },
          initialValue: 'eigen',
        }),
        defineField({ name: 'author', title: 'Fotograf/in', type: 'string' }),
        defineField({ name: 'url', title: 'Link zur Quelle', type: 'url' }),
      ],
    }),
    defineField({
      name: 'reviewed',
      title: 'Datei geprüft (Typ, Herkunft, Lizenz)',
      type: 'boolean',
      initialValue: false,
      description: 'Bei migrierten Bildern erst nach Prüfung gemäß Medien-Checkliste setzen.',
      validation: (r) => r.custom((v) => (v ? true : 'Bild ist noch nicht als geprüft markiert.')).warning(),
    }),
  ],
})
