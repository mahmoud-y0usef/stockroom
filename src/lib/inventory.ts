export interface Item {
  sku: string
  name: string
  qty: number
  reorderLevel: number
  unitCost: number
  supplier: string
}

export type Status = 'out' | 'low' | 'ok'

export function statusOf(i: Item): Status {
  if (i.qty <= 0) return 'out'
  if (i.qty <= i.reorderLevel) return 'low'
  return 'ok'
}

export function totalValue(items: Item[]): number {
  return round2(items.reduce((s, i) => s + i.qty * i.unitCost, 0))
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

export function adjust(items: Item[], sku: string, delta: number): Item[] {
  return items.map((i) => (i.sku === sku ? { ...i, qty: Math.max(0, i.qty + delta) } : i))
}

/** Items to reorder, grouped by supplier, with a suggested quantity (to reach 2x the reorder level). */
export function restockPlan(items: Item[]) {
  const groups = new Map<string, { sku: string; name: string; order: number; cost: number }[]>()
  for (const i of items) {
    if (statusOf(i) === 'ok') continue
    const order = Math.max(1, i.reorderLevel * 2 - i.qty)
    const list = groups.get(i.supplier || 'No supplier') ?? []
    list.push({ sku: i.sku, name: i.name, order, cost: round2(order * i.unitCost) })
    groups.set(i.supplier || 'No supplier', list)
  }
  return [...groups.entries()]
    .map(([supplier, lines]) => ({ supplier, lines, total: round2(lines.reduce((s, l) => s + l.cost, 0)) }))
    .sort((a, b) => a.supplier.localeCompare(b.supplier))
}

/** Minimal CSV parser: quoted fields, escaped quotes, CRLF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  for (let k = 0; k < text.length; k++) {
    const c = text[k]
    if (quoted) {
      if (c === '"' && text[k + 1] === '"') { field += '"'; k++ }
      else if (c === '"') quoted = false
      else field += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(field); field = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[k + 1] === '\n') k++
      row.push(field); field = ''
      if (row.some((f) => f.trim() !== '')) rows.push(row)
      row = []
    } else field += c
  }
  row.push(field)
  if (row.some((f) => f.trim() !== '')) rows.push(row)
  return rows
}

export interface ImportResult {
  items: Item[]
  errors: string[]
}

const HEADERS = ['sku', 'name', 'qty', 'reorder_level', 'unit_cost', 'supplier']

/** Import CSV with header sku,name,qty,reorder_level,unit_cost,supplier. Existing SKUs are updated. */
export function importCsv(text: string, existing: Item[] = []): ImportResult {
  const rows = parseCsv(text)
  const errors: string[] = []
  if (rows.length === 0) return { items: existing, errors: ['The file is empty.'] }
  const head = rows[0].map((h) => h.trim().toLowerCase())
  const missing = HEADERS.slice(0, 5).filter((h) => !head.includes(h))
  if (missing.length) return { items: existing, errors: [`Missing column: ${missing.join(', ')}`] }
  const col = (r: string[], name: string) => (r[head.indexOf(name)] ?? '').trim()
  const map = new Map(existing.map((i) => [i.sku, i]))
  rows.slice(1).forEach((r, idx) => {
    const line = idx + 2
    const sku = col(r, 'sku')
    const qty = Number(col(r, 'qty'))
    const level = Number(col(r, 'reorder_level'))
    const cost = Number(col(r, 'unit_cost'))
    if (!sku) return void errors.push(`Line ${line}: SKU is empty`)
    if (!col(r, 'name')) return void errors.push(`Line ${line}: name is empty`)
    if (![qty, level, cost].every(Number.isFinite) || qty < 0 || level < 0 || cost < 0 || !Number.isInteger(qty) || !Number.isInteger(level))
      return void errors.push(`Line ${line}: qty, reorder_level and unit_cost must be non-negative numbers`)
    map.set(sku, { sku, name: col(r, 'name'), qty, reorderLevel: level, unitCost: cost, supplier: col(r, 'supplier') })
  })
  return { items: [...map.values()], errors }
}

const esc = (v: string | number) => {
  const s = String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function toCsv(items: Item[]): string {
  const lines = items.map((i) => [i.sku, i.name, i.qty, i.reorderLevel, i.unitCost, i.supplier].map(esc).join(','))
  return [HEADERS.join(','), ...lines].join('\n') + '\n'
}
