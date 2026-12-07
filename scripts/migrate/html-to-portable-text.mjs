/**
 * Wandelt gerendertes WordPress-/Gutenberg-HTML in Portable Text für das
 * Schema `blockContent` um. Reine Funktion ohne Node-Abhängigkeiten: Sie
 * arbeitet mit jedem Standard-DOM (linkedom in Node, DOMParser im Browser).
 *
 * Sicherheitsprinzip: Allowlist. Übernommen werden nur Text, Überschriften,
 * Absätze, Listen, Zitate, Bilder (über ctx.resolveImage), Tabellen,
 * Buttons/Links (über ctx.resolveLink) und hinterlegte Gruppen als Infobox.
 * Alles andere wird verworfen; Skript-, Einbettungs- und Formular-Elemente
 * werden zusätzlich im Bericht vermerkt. Es wird nie HTML, kein style- und
 * kein on*-Attribut in die Ausgabe übernommen.
 *
 * ctx = {
 *   parse(html) → Document
 *   keyPrefix: string
 *   resolveLink(href, text) → { kind: 'internal', ref, anchor? } | { kind: 'affiliate', ref }
 *                            | { kind: 'external', href } | { kind: 'drop', reason }
 *   resolveImage(imgEl, captionText) → figure-Objekt | null
 *   report(level, message)
 * }
 */

const DROP_SILENT = new Set(['STYLE', 'NOSCRIPT', 'TEMPLATE', 'LINK', 'META', 'HEAD', 'TITLE'])
const DROP_REPORT = new Set([
  'SCRIPT', 'IFRAME', 'OBJECT', 'EMBED', 'FORM', 'INPUT', 'BUTTON', 'SELECT', 'TEXTAREA', 'LABEL',
  'SVG', 'CANVAS', 'VIDEO', 'AUDIO', 'SOURCE', 'FRAME', 'FRAMESET', 'APPLET', 'BASE',
])
const HEADING = { H1: 'h2', H2: 'h2', H3: 'h3', H4: 'h4', H5: 'h4', H6: 'h4' }
const INLINE = new Set(['A', 'STRONG', 'B', 'EM', 'I', 'SPAN', 'CODE', 'MARK', 'U', 'SMALL', 'SUB', 'SUP', 'ABBR', 'S', 'BR', 'KBD', 'Q', 'CITE', 'TIME'])

const cls = (el) => ` ${el.getAttribute?.('class') ?? ''} `
const hasCls = (el, c) => cls(el).includes(` ${c} `)
const isEl = (n) => n && n.nodeType === 1
const isText = (n) => n && n.nodeType === 3

export function htmlToPortableText(html, ctx) {
  let n = 0
  const key = () => `${ctx.keyPrefix}${(n++).toString(36)}`
  const doc = ctx.parse(`<!doctype html><html><body>${html}</body></html>`)
  const out = []

  // ---------- Inline ----------------------------------------------------------
  function collectInline(node, marks, acc) {
    if (isText(node)) {
      const t = node.textContent.replace(/[\s ]+/g, (m) => (m.includes(' ') && m.length === 1 ? ' ' : ' '))
      if (t) acc.spans.push({ text: t, marks: [...marks] })
      return
    }
    if (!isEl(node)) return
    const tag = node.tagName.toUpperCase()
    if (DROP_SILENT.has(tag)) return
    if (DROP_REPORT.has(tag)) return ctx.report('security', `<${tag.toLowerCase()}> im Fließtext verworfen`)
    if (tag === 'BR') return acc.spans.push({ text: '\n', marks: [...marks] })
    if (tag === 'IMG') return ctx.report('warn', 'Bild mitten im Text – als eigener Bildblock übernommen') || acc.images.push(node)
    for (const a of node.attributes ?? []) {
      if (/^on/i.test(a.name)) ctx.report('security', `Event-Handler ${a.name} an <${tag.toLowerCase()}> verworfen`)
    }
    let next = marks
    if (tag === 'STRONG' || tag === 'B') next = [...marks, 'strong']
    else if (tag === 'EM' || tag === 'I') next = [...marks, 'em']
    else if (tag === 'A') {
      const href = (node.getAttribute('href') ?? '').trim()
      const res = ctx.resolveLink(href, node.textContent.trim())
      if (res.kind === 'internal') {
        const k = key()
        acc.markDefs.push({ _key: k, _type: 'internalLink', reference: { _type: 'reference', _ref: res.ref }, ...(res.anchor ? { anchor: res.anchor } : {}) })
        next = [...marks, k]
      } else if (res.kind === 'affiliate') {
        const k = key()
        acc.markDefs.push({ _key: k, _type: 'affiliateLinkMark', link: { _type: 'reference', _ref: res.ref } })
        next = [...marks, k]
      } else if (res.kind === 'external') {
        const k = key()
        acc.markDefs.push({ _key: k, _type: 'externalLink', href: res.href, nofollow: false })
        next = [...marks, k]
      } else {
        ctx.report('warn', `Link entfernt (Text bleibt): ${href || '(leer)'} – ${res.reason}`)
      }
    } else if (!INLINE.has(tag) && !['P', 'DIV', 'LI', 'FIGCAPTION', 'TD', 'TH', 'BLOCKQUOTE', 'SUMMARY'].includes(tag)) {
      // Blockelement innerhalb von Inline-Kontext: Zeilenumbruch davor
      if (acc.spans.length) acc.spans.push({ text: '\n', marks: [...marks] })
    }
    for (const c of node.childNodes) collectInline(c, next, acc)
  }

  function makeBlock(acc, style = 'normal', extra = {}) {
    // Spans zusammenführen, Ränder trimmen
    const merged = []
    for (const s of acc.spans) {
      const last = merged[merged.length - 1]
      if (last && last.marks.join('|') === s.marks.join('|')) last.text += s.text
      else merged.push({ ...s })
    }
    for (const s of merged) s.text = s.text.replace(/ *\n */g, '\n').replace(/ {2,}/g, ' ')
    while (merged.length && !merged[0].text.replace(/^[\s\n]+/, '')) merged.shift()
    while (merged.length && !merged[merged.length - 1].text.replace(/[\s\n]+$/, '')) merged.pop()
    if (!merged.length) return null
    merged[0].text = merged[0].text.replace(/^[\s\n]+/, '')
    merged[merged.length - 1].text = merged[merged.length - 1].text.replace(/[\s\n]+$/, '')
    const used = new Set(merged.flatMap((s) => s.marks))
    return {
      _type: 'block', _key: key(), style,
      markDefs: acc.markDefs.filter((m) => used.has(m._key)),
      children: merged.map((s) => ({ _type: 'span', _key: key(), text: s.text, marks: s.marks })),
      ...extra,
    }
  }

  const newAcc = () => ({ spans: [], markDefs: [], images: [] })
  const textOf = (el) => (el.textContent ?? '').replace(/\s+/g, ' ').trim()

  function pushInlineBlock(target, el, style, extra) {
    const acc = newAcc()
    for (const c of el.childNodes) collectInline(c, [], acc)
    const b = makeBlock(acc, style, extra)
    if (b) target.push(b)
    for (const img of acc.images) pushImage(target, img, '')
  }

  function pushImage(target, img, caption) {
    const fig = ctx.resolveImage(img, caption)
    if (fig) target.push({ _key: key(), ...fig })
  }

  // ---------- Listen ------------------------------------------------------------
  function pushList(target, listEl, level, forceBullet = false) {
    const listItem = !forceBullet && listEl.tagName.toUpperCase() === 'OL' ? 'number' : 'bullet'
    for (const li of listEl.childNodes) {
      if (!isEl(li) || li.tagName.toUpperCase() !== 'LI') continue
      const acc = newAcc()
      const nested = []
      for (const c of li.childNodes) {
        if (isEl(c) && ['UL', 'OL'].includes(c.tagName.toUpperCase())) nested.push(c)
        else collectInline(c, [], acc)
      }
      const b = makeBlock(acc, 'normal', { listItem, level })
      if (b) target.push(b)
      for (const img of acc.images) pushImage(target, img, '')
      for (const nl of nested) pushList(target, nl, level + 1, forceBullet)
    }
  }

  // ---------- Tabellen ------------------------------------------------------------
  function pushTable(target, tableEl, caption) {
    const rows = []
    let hasHeaderRow = false
    const trs = [...tableEl.getElementsByTagName('tr')]
    trs.forEach((tr, i) => {
      const cells = [...tr.childNodes].filter((c) => isEl(c) && ['TD', 'TH'].includes(c.tagName.toUpperCase()))
      if (i === 0 && cells.length && cells.every((c) => c.tagName.toUpperCase() === 'TH')) hasHeaderRow = true
      if (tr.parentNode && tr.parentNode.tagName?.toUpperCase() === 'THEAD') hasHeaderRow = true
      // Links in Tabellenzellen gehen verloren (Zellen sind Text) – melden
      if (tr.getElementsByTagName('a').length) ctx.report('warn', 'Link in Tabellenzelle – nur der Text wird übernommen')
      rows.push({ _type: 'tableRow', _key: key(), cells: cells.map(textOf) })
    })
    if (rows.length) target.push({ _type: 'table', _key: key(), ...(caption ? { caption } : {}), hasHeaderRow, rows })
  }

  // ---------- Buttons -------------------------------------------------------------
  function pushButtons(target, el) {
    const anchors = [...el.getElementsByTagName('a')]
    let affRefs = []
    const flushAff = () => {
      if (affRefs.length) target.push({ _type: 'affiliateBox', _key: key(), layout: 'buttons', links: affRefs })
      affRefs = []
    }
    for (const a of anchors) {
      const href = (a.getAttribute('href') ?? '').trim()
      const res = ctx.resolveLink(href, textOf(a))
      if (res.kind === 'affiliate') {
        if (!affRefs.some((r) => r._ref === res.ref)) affRefs.push({ _type: 'reference', _key: key(), _ref: res.ref })
        continue
      }
      flushAff()
      if (res.kind === 'drop') { ctx.report('warn', `Button entfernt: ${href || '(leer)'} – ${res.reason}`); continue }
      const k = key()
      const def = res.kind === 'internal'
        ? { _key: k, _type: 'internalLink', reference: { _type: 'reference', _ref: res.ref }, ...(res.anchor ? { anchor: res.anchor } : {}) }
        : { _key: k, _type: 'externalLink', href: res.href, nofollow: false }
      const text = textOf(a)
      if (!text) continue
      target.push({
        _type: 'block', _key: key(), style: 'normal', markDefs: [def],
        children: [{ _type: 'span', _key: key(), text: `→ ${text}`, marks: ['strong', k] }],
      })
    }
    flushAff()
  }

  // ---------- Infobox (hinterlegte Gruppe) -----------------------------------------
  function tryInfoBox(target, el) {
    const kids = [...el.childNodes].filter((c) => isEl(c) || (isText(c) && c.textContent.trim()))
    const ok = kids.every((c) => isEl(c) && (/^(H[1-6]|P|UL|OL)$/.test(c.tagName.toUpperCase()) || hasCls(c, 'wp-block-spacer')))
    if (!ok || !kids.length) return false
    const body = []
    let title
    kids.forEach((c, i) => {
      const tag = c.tagName.toUpperCase()
      if (hasCls(c, 'wp-block-spacer')) return
      if (/^H[1-6]$/.test(tag)) {
        if (i === 0 && !title) title = textOf(c)
        else {
          const acc = newAcc()
          for (const cc of c.childNodes) collectInline(cc, ['strong'], acc)
          const b = makeBlock(acc); if (b) body.push(b)
        }
      } else if (tag === 'P') pushInlineBlock(body, c, 'normal')
      else pushList(body, c, 1, true)
    })
    const tone = /achtung|warnung|vorsicht|wichtig/i.test(title ?? '') ? 'warning' : /tipp/i.test(title ?? '') ? 'tip' : 'info'
    if (!body.length) return false
    target.push({ _type: 'infoBox', _key: key(), tone, ...(title ? { title } : {}), body })
    return true
  }

  // ---------- Blockebene --------------------------------------------------------------
  function walk(container, target) {
    let pending = newAcc()
    const flush = () => {
      const b = makeBlock(pending)
      if (b) target.push(b)
      for (const img of pending.images) pushImage(target, img, '')
      pending = newAcc()
    }
    for (const node of container.childNodes) {
      if (isText(node)) { collectInline(node, [], pending); continue }
      if (!isEl(node)) continue
      const tag = node.tagName.toUpperCase()
      if (DROP_SILENT.has(tag)) continue
      if (DROP_REPORT.has(tag)) { ctx.report('security', `<${tag.toLowerCase()}> verworfen`); continue }
      if (INLINE.has(tag) && !(tag === 'A' && node.getElementsByTagName('img').length)) { collectInline(node, [], pending); continue }
      flush()

      if (HEADING[tag]) {
        if (tag === 'H1') ctx.report('info', `H1 im Inhalt → H2 („${textOf(node).slice(0, 50)}“)`)
        pushInlineBlock(target, node, HEADING[tag])
      } else if (tag === 'P') {
        pushInlineBlock(target, node, 'normal')
      } else if (tag === 'UL' || tag === 'OL') {
        pushList(target, node, 1)
      } else if (tag === 'BLOCKQUOTE' || hasCls(node, 'wp-block-pullquote') || hasCls(node, 'wp-block-quote')) {
        const bq = tag === 'BLOCKQUOTE' ? node : node.getElementsByTagName('blockquote')[0] ?? node
        pushInlineBlock(target, bq, 'blockquote')
      } else if (tag === 'FIGURE' || tag === 'IMG' || (tag === 'A' && node.getElementsByTagName('img').length)) {
        const table = tag === 'FIGURE' ? node.getElementsByTagName('table')[0] : null
        const capEl = tag === 'FIGURE' ? node.getElementsByTagName('figcaption')[0] : null
        const caption = capEl ? textOf(capEl) : ''
        if (table) pushTable(target, table, caption)
        else {
          const imgs = tag === 'IMG' ? [node] : [...node.getElementsByTagName('img')]
          if (!imgs.length) walk(node, target)
          for (const img of imgs) pushImage(target, img, caption)
        }
      } else if (tag === 'TABLE') {
        pushTable(target, node, '')
      } else if (hasCls(node, 'wp-block-spacer') || tag === 'HR') {
        // Abstandshalter / Trennlinie: verworfen
      } else if (hasCls(node, 'wp-block-buttons') || hasCls(node, 'wp-block-button')) {
        pushButtons(target, node)
      } else if (hasCls(node, 'wp-block-group') && hasCls(node, 'has-background') && tryInfoBox(target, node)) {
        // als Infobox übernommen
      } else if (tag === 'DETAILS') {
        walk(node, target)
      } else if (tag === 'SUMMARY') {
        pushInlineBlock(target, node, 'h3')
      } else {
        // Container (columns, column, group, div, section …): Inhalt flach übernehmen
        walk(node, target)
      }
    }
    flush()
  }

  walk(doc.body, out)
  return out
}

/** Reiner Text aus HTML (für Excerpt/Beschreibungen). */
export function htmlToText(html, parse) {
  const doc = parse(`<!doctype html><html><body>${html ?? ''}</body></html>`)
  for (const t of ['script', 'style', 'iframe']) for (const e of [...doc.getElementsByTagName(t)]) e.remove()
  return (doc.body.textContent ?? '').replace(/\s+/g, ' ').replace(/\s*\[(…|&hellip;|\.\.\.)\]\s*$/, ' …').trim()
}
