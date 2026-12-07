/**
 * Webhook-Endpunkt für Sanity (sanity.io/manage > API > Webhooks):
 *   URL:        https://suedostasien-guide.de/api/revalidate
 *   Trigger:    Create, Update, Delete
 *   Projection: {_type, "slug": slug.current}
 *   Secret:     = SANITY_REVALIDATE_SECRET
 */
import { revalidateTag } from 'next/cache'
import { type NextRequest, NextResponse } from 'next/server'
import { parseBody } from 'next-sanity/webhook'

export async function POST(req: NextRequest) {
  const secret = process.env.SANITY_REVALIDATE_SECRET
  if (!secret) return new NextResponse('SANITY_REVALIDATE_SECRET fehlt', { status: 500 })
  const { isValidSignature, body } = await parseBody<{ _type?: string; slug?: string }>(req, secret, true)
  if (!isValidSignature) return new NextResponse('Ungültige Signatur', { status: 401 })
  if (!body?._type) return new NextResponse('Kein _type', { status: 400 })
  revalidateTag(body._type, 'max')
  return NextResponse.json({ revalidated: body._type, now: Date.now() })
}
