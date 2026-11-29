import { describe, expect, it } from 'vitest'
import { adjust, importCsv, parseCsv, restockPlan, statusOf, toCsv, totalValue, type Item } from './inventory'

const base: Item[] = [
  { sku: 'A1', name: 'Rice 1kg', qty: 40, reorderLevel: 10, unitCost: 2.5, supplier: 'Nile Foods' },
  { sku: 'B2', name: 'Tea box', qty: 8, reorderLevel: 10, unitCost: 4, supplier: 'Nile Foods' },
  { sku: 'C3', name: 'Soap', qty: 0, reorderLevel: 5, unitCost: 1.2, supplier: 'CleanCo' },
]

describe('status and value', () => {
  it('classifies stock', () => {
    expect(base.map(statusOf)).toEqual(['ok', 'low', 'out'])
    expect(statusOf({ ...base[0], qty: 10 })).toBe('low')
  })
  it('totals inventory value', () => {
    expect(totalValue(base)).toBe(132)
  })
  it('adjust never goes below zero', () => {
    expect(adjust(base, 'C3', -3).find((i) => i.sku === 'C3')!.qty).toBe(0)
    expect(adjust(base, 'A1', 5).find((i) => i.sku === 'A1')!.qty).toBe(45)
  })
})

describe('restock plan', () => {
  it('groups by supplier and orders up to 2x reorder level', () => {
    const plan = restockPlan(base)
    expect(plan.map((p) => p.supplier)).toEqual(['CleanCo', 'Nile Foods'])
    expect(plan[0].lines[0]).toMatchObject({ sku: 'C3', order: 10, cost: 12 })
    expect(plan[1].lines[0]).toMatchObject({ sku: 'B2', order: 12, cost: 48 })
    expect(plan[1].total).toBe(48)
  })
  it('is empty when everything is fine', () => {
    expect(restockPlan([base[0]])).toEqual([])
  })
})

describe('csv', () => {
  it('parses quotes, escaped quotes and CRLF', () => {
    expect(parseCsv('a,"b,c","d ""x"""\r\n1,2,3\r\n')).toEqual([['a', 'b,c', 'd "x"'], ['1', '2', '3']])
  })
  it('imports valid rows and updates existing SKUs', () => {
    const csv = 'sku,name,qty,reorder_level,unit_cost,supplier\nA1,Rice 1kg,5,10,2.5,Nile Foods\nD4,"Oil, 1L",12,4,3.1,Delta\n'
    const r = importCsv(csv, base)
    expect(r.errors).toEqual([])
    expect(r.items.find((i) => i.sku === 'A1')!.qty).toBe(5)
    expect(r.items.find((i) => i.sku === 'D4')!.name).toBe('Oil, 1L')
    expect(r.items).toHaveLength(4)
  })
  it('reports bad lines and keeps good ones', () => {
    const csv = 'sku,name,qty,reorder_level,unit_cost\nX,Thing,abc,1,1\n,NoSku,1,1,1\nY,Ok,3,1,1\n'
    const r = importCsv(csv)
    expect(r.errors).toHaveLength(2)
    expect(r.errors[0]).toContain('Line 2')
    expect(r.items.map((i) => i.sku)).toEqual(['Y'])
  })
  it('rejects a file missing columns', () => {
    expect(importCsv('sku,name\nA,B').errors[0]).toContain('Missing column')
  })
  it('round-trips through export', () => {
    const tricky = [{ ...base[0], name: 'Rice, "premium"' }]
    expect(importCsv(toCsv(tricky)).items).toEqual(tricky)
  })
})
