import type { Item } from './lib/inventory'

export const sample: Item[] = [
  { sku: 'GR-001', name: 'Basmati rice 1kg', qty: 64, reorderLevel: 20, unitCost: 2.4, supplier: 'Nile Foods' },
  { sku: 'GR-002', name: 'Sugar 1kg', qty: 18, reorderLevel: 25, unitCost: 1.3, supplier: 'Nile Foods' },
  { sku: 'GR-003', name: 'Black tea 250g', qty: 0, reorderLevel: 12, unitCost: 3.9, supplier: 'Nile Foods' },
  { sku: 'DR-010', name: 'Mineral water 1.5L', qty: 120, reorderLevel: 48, unitCost: 0.3, supplier: 'Delta Drinks' },
  { sku: 'DR-011', name: 'Orange juice 1L', qty: 9, reorderLevel: 15, unitCost: 1.8, supplier: 'Delta Drinks' },
  { sku: 'CL-020', name: 'Dish soap 750ml', qty: 33, reorderLevel: 10, unitCost: 1.6, supplier: 'CleanCo' },
  { sku: 'CL-021', name: 'Laundry powder 3kg', qty: 5, reorderLevel: 8, unitCost: 6.5, supplier: 'CleanCo' },
  { sku: 'SN-030', name: 'Salted peanuts 200g', qty: 41, reorderLevel: 12, unitCost: 0.9, supplier: 'Delta Drinks' },
]
