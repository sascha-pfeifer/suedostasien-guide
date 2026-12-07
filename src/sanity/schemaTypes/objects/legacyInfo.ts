import { defineField, defineType } from 'sanity'

/** Herkunft aus WordPress – nur zur Nachverfolgung der Migration. */
export const legacyInfo = defineType({
  name: 'legacyInfo',
  title: 'Herkunft (WordPress)',
  type: 'object',
  options: { collapsible: true, collapsed: true },
  readOnly: ({ currentUser }) => !currentUser?.roles.some((r) => r.name === 'administrator'),
  fields: [
    defineField({ name: 'wpId', title: 'WordPress-ID', type: 'number' }),
    defineField({ name: 'originalPath', title: 'Ursprünglicher Pfad', type: 'string' }),
    defineField({ name: 'migratedAt', title: 'Migriert am', type: 'datetime' }),
  ],
})
