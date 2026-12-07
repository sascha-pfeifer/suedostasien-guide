/**
 * Sanity-Verbindungsdaten. Die Projekt-ID ist ein PLATZHALTER, bis sie in
 * .env.local bzw. in Vercel gesetzt ist (siehe .env.example).
 */
// Kleinbuchstaben/Bindestriche, damit der Sanity-Client nicht abstürzt; echte IDs haben keinen Bindestrich.
export const PROJECT_ID_PLACEHOLDER = 'platzhalter-projekt-id'

export const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || PROJECT_ID_PLACEHOLDER
export const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production'
export const apiVersion = process.env.NEXT_PUBLIC_SANITY_API_VERSION || '2025-12-01'

/** false, solange keine echte Projekt-ID gesetzt ist. Dann rendert die Site leere Platzhalter. */
export const isSanityConfigured = /^[a-z0-9]+$/.test(projectId) && projectId !== PROJECT_ID_PLACEHOLDER
