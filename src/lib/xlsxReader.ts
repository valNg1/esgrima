// ESG-0038 — Lecteur XLSX minimal, sans dépendance (aucun coût, aucun paquet tiers).
// Un fichier .xlsx est une archive ZIP de fichiers XML : on lit le répertoire central,
// on décompresse les entrées utiles (DecompressionStream « deflate-raw », natif navigateur)
// et on extrait les valeurs des cellules. Les formules ne sont pas évaluées (valeur en cache).

export type Cell = string | number | null
export interface Sheet { name: string; rows: Cell[][] }

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const stream = new ReadableStream<BufferSource>({ start(c) { c.enqueue(data as BufferSource); c.close() } }).pipeThrough(new DecompressionStream('deflate-raw'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

async function unzip(buf: ArrayBuffer): Promise<Map<string, string>> {
  const view = new DataView(buf)
  const bytes = new Uint8Array(buf)
  let eocd = -1
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65_557); i--) if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break }
  if (eocd < 0) throw new Error('Fichier illisible : ce n’est pas un classeur Excel (.xlsx).')
  const count = view.getUint16(eocd + 10, true)
  let p = view.getUint32(eocd + 16, true)
  const dec = new TextDecoder()
  const files = new Map<string, string>()
  for (let n = 0; n < count; n++) {
    if (view.getUint32(p, true) !== 0x02014b50) throw new Error('Archive Excel corrompue.')
    const method = view.getUint16(p + 10, true)
    const size = view.getUint32(p + 20, true)
    const nameLen = view.getUint16(p + 28, true), extraLen = view.getUint16(p + 30, true), commentLen = view.getUint16(p + 32, true)
    const local = view.getUint32(p + 42, true)
    const name = dec.decode(bytes.subarray(p + 46, p + 46 + nameLen))
    p += 46 + nameLen + extraLen + commentLen
    if (!name.endsWith('.xml') && !name.endsWith('.rels')) continue
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true)
    const raw = bytes.subarray(start, start + size)
    files.set(name, dec.decode(method === 0 ? raw : await inflate(raw)))
  }
  return files
}

const xml = (s: string) => new DOMParser().parseFromString(s, 'application/xml')
const byTag = (d: Document | Element, tag: string) => Array.from(d.getElementsByTagName(tag))
const text = (e: Element) => byTag(e, 't').map((t) => t.textContent ?? '').join('')

/** Index de colonne (0) depuis une référence « C12 ». */
function colIndex(ref: string): number {
  let n = 0
  for (const ch of ref.replace(/\d+$/, '')) n = n * 26 + (ch.charCodeAt(0) - 64)
  return n - 1
}

/** Numéro de série Excel (système 1900) → date ISO AAAA-MM-JJ. */
export function excelSerialToIso(serial: number): string {
  const ms = Math.round((serial - 25569) * 86_400_000)
  return new Date(ms).toISOString().slice(0, 10)
}

export async function readXlsx(buf: ArrayBuffer): Promise<Sheet[]> {
  const files = await unzip(buf)
  const wb = files.get('xl/workbook.xml')
  if (!wb) throw new Error('Fichier illisible : classeur Excel introuvable dans l’archive.')
  const rels = xml(files.get('xl/_rels/workbook.xml.rels') ?? '<Relationships/>')
  const target = new Map(byTag(rels, 'Relationship').map((r) => [r.getAttribute('Id'), (r.getAttribute('Target') ?? '').replace(/^\/?(xl\/)?/, 'xl/')]))
  const shared = files.has('xl/sharedStrings.xml') ? byTag(xml(files.get('xl/sharedStrings.xml')!), 'si').map(text) : []
  return byTag(xml(wb), 'sheet').map((s) => {
    const rid = s.getAttribute('r:id') ?? s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')
    const doc = xml(files.get(target.get(rid) ?? '') ?? '<worksheet/>')
    const rows: Cell[][] = []
    for (const r of byTag(doc, 'row')) {
      const idx = Number(r.getAttribute('r')) - 1
      const row: Cell[] = []
      for (const c of byTag(r, 'c')) {
        const t = c.getAttribute('t')
        const v = byTag(c, 'v')[0]?.textContent ?? null
        let val: Cell = null
        if (t === 's') val = v === null ? null : shared[Number(v)] ?? null
        else if (t === 'inlineStr') val = text(c)
        else if (t === 'str' || t === 'e') val = v
        else if (t === 'b') val = v
        else if (v !== null && v !== '') val = Number(v)
        row[colIndex(c.getAttribute('r') ?? 'A1')] = val
      }
      rows[idx] = Array.from(row, (x) => x ?? null)
    }
    return { name: s.getAttribute('name') ?? '', rows: Array.from(rows, (x) => x ?? []) }
  })
}
