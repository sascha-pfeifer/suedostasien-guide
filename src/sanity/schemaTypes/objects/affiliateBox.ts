import { TagIcon } from '@sanity/icons/Tag'
import { defineArrayMember, defineField, defineType } from 'sanity'

/**
 * Affiliate-Block: eine oder mehrere zentral gepflegte Affiliate-Links als
 * Button(s). rel="sponsored noopener noreferrer" und die Kennzeichnung (*)
 * setzt das Frontend automatisch – hier ist nichts einzustellen.
 */
export const affiliateBox = defineType({
  name: 'affiliateBox',
  title: 'Affiliate-Block',
  type: 'object',
  icon: TagIcon,
  fields: [
    defineField({ name: 'title', title: 'Überschrift (optional)', type: 'string' }),
    defineField({ name: 'text', title: 'Kurztext (optional)', type: 'text', rows: 2 }),
    defineField({
      name: 'links',
      title: 'Affiliate-Links',
      type: 'array',
      of: [defineArrayMember({ type: 'reference', to: [{ type: 'affiliateLink' }] })],
      validation: (r) => r.required().min(1),
    }),
    defineField({
      name: 'layout',
      title: 'Darstellung',
      type: 'string',
      options: {
        list: [
          { title: 'Buttons', value: 'buttons' },
          { title: 'Liste', value: 'list' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'buttons',
    }),
  ],
  preview: {
    select: { title: 'title', l0: 'links.0.label', count: 'links' },
    prepare: ({ title, l0, count }) => ({
      title: title || l0 || 'Affiliate-Block',
      subtitle: `Affiliate-Block · ${count?.length ?? 0} Link(s)`,
    }),
  },
})
