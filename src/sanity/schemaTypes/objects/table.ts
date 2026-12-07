import { ThListIcon } from '@sanity/icons/ThList'
import { defineArrayMember, defineField, defineType } from 'sanity'

export const table = defineType({
  name: 'table',
  title: 'Tabelle',
  type: 'object',
  icon: ThListIcon,
  fields: [
    defineField({ name: 'caption', title: 'Beschriftung', type: 'string' }),
    defineField({ name: 'hasHeaderRow', title: 'Erste Zeile ist Kopfzeile', type: 'boolean', initialValue: true }),
    defineField({
      name: 'rows',
      title: 'Zeilen',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'tableRow',
          fields: [
            defineField({ name: 'cells', title: 'Zellen', type: 'array', of: [defineArrayMember({ type: 'string' })] }),
          ],
          preview: {
            select: { cells: 'cells' },
            prepare: ({ cells }) => ({ title: (cells ?? []).join(' | ') }),
          },
        }),
      ],
    }),
  ],
  preview: {
    select: { caption: 'caption', rows: 'rows' },
    prepare: ({ caption, rows }) => ({ title: caption || 'Tabelle', subtitle: `${rows?.length ?? 0} Zeilen` }),
  },
})
