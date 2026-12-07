'use client'

/**
 * Sanity Studio – eingebettet unter /studio (src/app/studio/[[...tool]]/page.tsx).
 */
import { visionTool } from '@sanity/vision'
import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { apiVersion, dataset, projectId } from './src/sanity/env'
import { SINGLETON_TYPES, schemaTypes } from './src/sanity/schemaTypes'
import { structure } from './src/sanity/structure'

const FIXED_TYPES = new Set([...SINGLETON_TYPES, 'legalPage'])

export default defineConfig({
  name: 'suedostasien-guide',
  title: 'Südostasien-Guide',
  basePath: '/studio',
  projectId,
  dataset,
  schema: {
    types: schemaTypes,
    // Singletons und Rechtsseiten nicht über „Neues Dokument“ anlegbar
    templates: (templates) => templates.filter(({ schemaType }) => !FIXED_TYPES.has(schemaType)),
  },
  document: {
    actions: (input, context) =>
      FIXED_TYPES.has(context.schemaType)
        ? input.filter(({ action }) => action && !['unpublish', 'delete', 'duplicate'].includes(action))
        : input,
  },
  plugins: [structureTool({ structure }), visionTool({ defaultApiVersion: apiVersion })],
})
