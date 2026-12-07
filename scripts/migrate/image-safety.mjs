/**
 * Prüfung und Neukodierung einzelner Bilddateien (ohne Netzwerkzugriff,
 * damit sie sich isoliert testen lässt: scripts/migrate/test-image-safety.mjs).
 */
import sharp from 'sharp'
import * as C from './config.mjs'

export const MAGIC = [
  { fmt: 'jpeg', test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { fmt: 'png', test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { fmt: 'webp', test: (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP' },
  { fmt: 'gif', test: (b) => /^GIF8[79]a$/.test(b.subarray(0, 6).toString('latin1')) },
]
export const sniff = (b) => MAGIC.find((m) => m.test(b))?.fmt ?? null

/** Bytes nach dem Bildende und unbekannte PNG-Chunks finden (angehängte Fremddaten). */
export function structureCheck(buf, fmt) {
  const reasons = []
  const info = []
  if (fmt === 'png') {
    let p = 8
    let ended = false
    while (p + 8 <= buf.length) {
      const len = buf.readUInt32BE(p)
      const type = buf.subarray(p + 4, p + 8).toString('latin1')
      if (!C.MEDIA.pngChunks.has(type)) reasons.push(`unbekannter PNG-Chunk „${type.replace(/[^\x20-\x7e]/g, '?')}“`)
      if (type === 'caBX') info.push('C2PA-Herkunftsnachweis (caBX) – wird bei der Neukodierung entfernt')
      p += 12 + len
      if (type === 'IEND') { ended = true; break }
    }
    if (!ended) reasons.push('PNG ohne gültiges Ende (IEND)')
    else if (buf.length - p > C.MEDIA.maxTrailingBytes) reasons.push(`${buf.length - p} Bytes Fremddaten nach PNG-Ende`)
  } else if (fmt === 'jpeg') {
    const eoi = buf.lastIndexOf(Buffer.from([0xff, 0xd9]))
    if (eoi < 0) reasons.push('JPEG ohne Bildende (EOI)')
    else if (buf.length - (eoi + 2) > C.MEDIA.maxTrailingBytes) reasons.push(`${buf.length - eoi - 2} Bytes Fremddaten nach JPEG-Ende`)
  }
  return { reasons, info }
}

export async function processImageBuffer(buf, { name, contentType }) {
  const reasons = []
  if (C.MEDIA.forbiddenNameParts.test(name)) reasons.push(`verbotene Endung im Dateinamen (${name})`)
  if (!/^[A-Za-z0-9._-]+\.(jpe?g|png|webp|gif)$/i.test(name)) reasons.push('Dateiname/Endung nicht erlaubt')
  if (contentType && !/^image\/(jpeg|png|webp|gif)\b/i.test(contentType)) reasons.push(`Content-Type ${contentType}`)
  if (buf.length > C.MEDIA.maxBytes) reasons.push(`zu groß (${buf.length} Bytes)`)
  const fmt = sniff(buf)
  if (!fmt) reasons.push('Magic Bytes passen zu keinem erlaubten Bildformat')
  const ext = name.split('.').pop().toLowerCase().replace('jpg', 'jpeg')
  if (fmt && ext !== fmt) reasons.push(`Endung .${ext} passt nicht zum echten Typ ${fmt}`)
  const latin = buf.toString('latin1').toLowerCase()
  for (const p of C.MEDIA.forbiddenBytePatterns) if (latin.includes(p.toLowerCase())) reasons.push(`verdächtige Byte-Folge „${p}“ in der Datei`)
  const struct = fmt ? structureCheck(buf, fmt) : { reasons: [], info: [] }
  reasons.push(...struct.reasons)
  if (reasons.length) return { ok: false, reasons }

  let meta
  try {
    meta = await sharp(buf, { limitInputPixels: C.MEDIA.maxPixels, failOn: 'error' }).metadata()
  } catch (e) {
    return { ok: false, reasons: [`Dekodierung fehlgeschlagen: ${e.message}`] }
  }
  if (!C.MEDIA.allowedFormats.has(meta.format) || meta.format !== fmt) return { ok: false, reasons: [`sharp erkennt ${meta.format}, erwartet ${fmt}`] }
  if (!meta.width || !meta.height || meta.width > 12000 || meta.height > 12000) return { ok: false, reasons: [`unplausible Maße ${meta.width}×${meta.height}`] }

  const out = await sharp(buf, { limitInputPixels: C.MEDIA.maxPixels, failOn: 'error' })
    .rotate() // EXIF-Ausrichtung anwenden, danach werden Metadaten verworfen
    .resize({ width: C.MEDIA.maxEdge, height: C.MEDIA.maxEdge, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: C.MEDIA.webpQuality, effort: 5 })
    .toBuffer({ resolveWithObject: true })
  if (sniff(out.data) !== 'webp') return { ok: false, reasons: ['Ausgabe ist kein WebP'] }
  const outMeta = await sharp(out.data).metadata()
  if (outMeta.exif || outMeta.icc || outMeta.xmp || outMeta.iptc) return { ok: false, reasons: ['Ausgabe enthält noch Metadaten'] }
  return { ok: true, info: struct.info, data: out.data, inFormat: fmt, inWidth: meta.width, inHeight: meta.height, width: out.info.width, height: out.info.height }
}

export const cleanBase = (name) =>
  name.replace(/\.(jpe?g|png|webp|gif)$/i, '').replace(/\.(jpe?g|png)$/i, '') // doppelte Endung (….jpg.png)
    .replace(/-scaled$/i, '').replace(/-e\d{10,}$/i, '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '')

export function creditFor(name) {
  if (/pixab/i.test(name)) return { source: 'pixabay' }
  if (/pexels/i.test(name)) return { source: 'pexels' }
  if (/^\d{8}_\d{6}/.test(name)) return { source: 'eigen' } // Handyfoto (Dateiname = Aufnahmezeit)
  return undefined // unbekannt → im Studio ergänzen
}

