import { defineArrayMember, defineType } from 'sanity'

/**
 * Haupt-Inhaltsfeld für Beiträge und Seiten (Portable Text).
 * Erlaubt sind nur: Überschriften H2–H4, Absätze, Zitate, Listen, geprüfte
 * Bilder, Infoboxen, FAQs, Affiliate-Blöcke und Tabellen.
 * Kein HTML, kein iFrame, kein Script.
 */
export const blockContent = defineType({
  name: 'blockContent',
  title: 'Inhalt',
  type: 'array',
  of: [
    defineArrayMember({
      type: 'block',
      styles: [
        { title: 'Absatz', value: 'normal' },
        { title: 'Überschrift 2', value: 'h2' },
        { title: 'Überschrift 3', value: 'h3' },
        { title: 'Überschrift 4', value: 'h4' },
        { title: 'Zitat', value: 'blockquote' },
      ],
      lists: [
        { title: 'Aufzählung', value: 'bullet' },
        { title: 'Nummeriert', value: 'number' },
      ],
      marks: {
        decorators: [
          { title: 'Fett', value: 'strong' },
          { title: 'Kursiv', value: 'em' },
        ],
        annotations: [
          { type: 'externalLink' },
          { type: 'internalLink' },
          { type: 'affiliateLinkMark' },
        ],
      },
    }),
    defineArrayMember({ type: 'figure' }),
    defineArrayMember({ type: 'infoBox' }),
    defineArrayMember({ type: 'faq' }),
    defineArrayMember({ type: 'affiliateBox' }),
    defineArrayMember({ type: 'table' }),
  ],
})
