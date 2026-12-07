import { HelpCircleIcon } from '@sanity/icons/HelpCircle'
import { defineArrayMember, defineField, defineType } from 'sanity'

export const faq = defineType({
  name: 'faq',
  title: 'FAQ',
  type: 'object',
  icon: HelpCircleIcon,
  fields: [
    defineField({ name: 'title', title: 'Überschrift', type: 'string', initialValue: 'Häufige Fragen' }),
    defineField({
      name: 'items',
      title: 'Fragen',
      type: 'array',
      validation: (r) => r.min(1),
      of: [
        defineArrayMember({
          type: 'object',
          name: 'faqItem',
          fields: [
            defineField({ name: 'question', title: 'Frage', type: 'string', validation: (r) => r.required() }),
            defineField({
              name: 'answer',
              title: 'Antwort',
              type: 'array',
              validation: (r) => r.required(),
              of: [
                defineArrayMember({
                  type: 'block',
                  styles: [{ title: 'Normal', value: 'normal' }],
                  lists: [{ title: 'Aufzählung', value: 'bullet' }],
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
              ],
            }),
          ],
          preview: { select: { title: 'question' } },
        }),
      ],
    }),
  ],
  preview: {
    select: { title: 'title', items: 'items' },
    prepare: ({ title, items }) => ({ title: title || 'FAQ', subtitle: `FAQ · ${items?.length ?? 0} Fragen` }),
  },
})
