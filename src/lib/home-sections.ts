/**
 * Gliedert den Portable Text der Startseite für die Magazin-Darstellung.
 * Maßgeblich ist nur die Struktur (Überschrift, Bild, Links, Liste), nicht der
 * Wortlaut – Redakteure können Texte in Sanity frei ändern. Was in kein Muster
 * passt, wird unverändert als Fließtext ausgegeben; nichts wird verworfen.
 */
import type { Body } from './types'

type Node = {
  _type: string
  _key: string
  style?: string
  listItem?: string
  asset?: unknown
  markDefs?: { _key: string; _type: string }[]
  children?: { text?: string; marks?: string[] }[]
}

export interface HomeSection {
  key: string
  heading?: Body[number]
  figure?: { asset?: unknown; alt?: string; caption?: string }
  text: Body
  links: Body
  list: Body
  /** Alle Blöcke in Originalreihenfolge (für die Fließtext-Ausgabe). */
  raw: Body
}

export type HomeKind = 'title' | 'feature' | 'card' | 'list' | 'story' | 'prose'
export interface HomeGroup {
  kind: HomeKind
  sections: HomeSection[]
}

const isHeading = (n: Node) => n._type === 'block' && /^h[2-4]$/.test(n.style ?? '') && !n.listItem
const plain = (n: Node) => (n.children ?? []).map((c) => c.text ?? '').join('')

/** Absatz, der nur aus einem Link besteht (ggf. mit vorangestelltem Pfeil). */
function isLinkParagraph(n: Node) {
  if (n._type !== 'block' || n.listItem || (n.style ?? 'normal') !== 'normal') return false
  const linkKeys = new Set((n.markDefs ?? []).map((m) => m._key))
  const spans = n.children ?? []
  const linked = (c: { marks?: string[] }) => c.marks?.some((m) => linkKeys.has(m))
  return spans.some(linked) && spans.every((c) => linked(c) || /^[\s→›»]*$/.test(c.text ?? ''))
}

function toSections(body: Node[]): HomeSection[] {
  const sections: HomeSection[] = []
  let current: HomeSection | undefined
  const open = (key: string) => {
    current = { key, text: [], links: [], list: [], raw: [] }
    sections.push(current)
    return current
  }

  body.forEach((node, i) => {
    // Ein Bild direkt vor einer Überschrift gehört zum folgenden Abschnitt
    if (node._type === 'figure' && body[i + 1] && isHeading(body[i + 1])) return
    if (isHeading(node)) {
      const section = open(node._key)
      section.heading = node
      const previous = body[i - 1]
      if (previous?._type === 'figure') {
        section.figure = previous
        section.raw.push(previous)
      }
      section.raw.push(node)
      return
    }
    const section = current ?? open(node._key)
    section.raw.push(node)
    if (node.listItem) section.list.push(node)
    else if (isLinkParagraph(node)) section.links.push(node)
    else section.text.push(node)
  })
  return sections
}

function kindOf(s: HomeSection): HomeKind {
  // Info-Boxen, Tabellen, FAQ, weitere Bilder …: unverändert als Fließtext
  const special = [...s.text, ...s.list].some((n) => n._type !== 'block')
  if (special || !s.heading) return 'prose'
  if (s.list.length) return 'list'
  if (s.figure) return 'feature'
  if (!s.text.length && !s.links.length) return 'title'
  if (s.text.length > 1) return 'story'
  return 'card'
}

export function splitHomeBody(body: Body | undefined, headline: string): { lead: Body; groups: HomeGroup[] } {
  const sections = toSections((body ?? []) as Node[])
  let lead: Body = []

  // Wiederholt der erste Abschnitt nur die Hauptüberschrift, wandert sein Text in den Hero
  const first = sections[0]
  if (
    first?.heading &&
    plain(first.heading as Node).trim() === headline.trim() &&
    !first.links.length &&
    !first.list.length &&
    first.text.every((n) => n._type === 'block')
  ) {
    lead = first.text
    sections.shift()
  }

  const groups: HomeGroup[] = []
  for (const section of sections) {
    const kind = kindOf(section)
    const last = groups[groups.length - 1]
    if (last && last.kind === kind && (kind === 'card' || kind === 'feature')) last.sections.push(section)
    else groups.push({ kind, sections: [section] })
  }
  return { lead, groups }
}
