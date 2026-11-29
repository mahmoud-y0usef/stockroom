<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { adjust, importCsv, restockPlan, statusOf, toCsv, totalValue, type Item } from './lib/inventory'
import { sample } from './sample'

const KEY = 'stockroom.items'
const saved = localStorage.getItem(KEY)
const items = ref<Item[]>(saved ? JSON.parse(saved) : sample)
const query = ref('')
const filter = ref<'all' | 'low' | 'out'>('all')
const errors = ref<string[]>([])
const notice = ref('')

watch(items, (v) => localStorage.setItem(KEY, JSON.stringify(v)), { deep: true })

const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
const low = computed(() => items.value.filter((i) => statusOf(i) === 'low').length)
const out = computed(() => items.value.filter((i) => statusOf(i) === 'out').length)
const value = computed(() => totalValue(items.value))
const plan = computed(() => restockPlan(items.value))
const planTotal = computed(() => plan.value.reduce((s, p) => s + p.total, 0))

const shown = computed(() =>
  items.value.filter((i) => {
    const q = query.value.trim().toLowerCase()
    const hit = !q || i.name.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q) || i.supplier.toLowerCase().includes(q)
    const s = statusOf(i)
    return hit && (filter.value === 'all' || s === filter.value)
  }),
)

function change(sku: string, d: number) {
  items.value = adjust(items.value, sku, d)
}

async function onFile(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  const r = importCsv(await file.text(), items.value)
  errors.value = r.errors
  if (r.items !== items.value) items.value = r.items
  notice.value = r.errors.length ? `Imported with ${r.errors.length} problem(s).` : 'Import done.'
  ;(e.target as HTMLInputElement).value = ''
}

function exportCsv() {
  const url = URL.createObjectURL(new Blob([toCsv(items.value)], { type: 'text/csv' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'stock.csv'
  a.click()
  URL.revokeObjectURL(url)
}

function reset() {
  items.value = sample.map((i) => ({ ...i }))
  errors.value = []
  notice.value = 'Sample data restored.'
}
</script>

<template>
  <header class="top">
    <div>
      <h1>Stockroom</h1>
      <p class="sub">Stock levels, low-stock alerts and a restock list for a small shop</p>
    </div>
    <div class="actions">
      <label class="btn">Import CSV<input type="file" accept=".csv,text/csv" @change="onFile" hidden /></label>
      <button class="btn" @click="exportCsv">Export CSV</button>
      <button class="btn ghost" @click="reset">Load sample</button>
    </div>
  </header>

  <section class="cards">
    <div class="card"><span>Products</span><b>{{ items.length }}</b></div>
    <div class="card warn"><span>Low stock</span><b>{{ low }}</b></div>
    <div class="card bad"><span>Out of stock</span><b>{{ out }}</b></div>
    <div class="card"><span>Stock value</span><b>{{ money(value) }}</b></div>
  </section>

  <p v-if="notice" class="notice">{{ notice }}</p>
  <ul v-if="errors.length" class="errors">
    <li v-for="e in errors" :key="e">{{ e }}</li>
  </ul>

  <main class="grid">
    <section class="panel">
      <div class="bar">
        <input v-model="query" placeholder="Search name, SKU or supplier" aria-label="Search" />
        <div class="tabs">
          <button :class="{ on: filter === 'all' }" @click="filter = 'all'">All</button>
          <button :class="{ on: filter === 'low' }" @click="filter = 'low'">Low</button>
          <button :class="{ on: filter === 'out' }" @click="filter = 'out'">Out</button>
        </div>
      </div>
      <div class="scroll">
        <table>
          <thead>
            <tr><th>SKU</th><th>Product</th><th>Supplier</th><th class="n">Qty</th><th class="n">Reorder at</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            <tr v-for="i in shown" :key="i.sku">
              <td class="mono">{{ i.sku }}</td>
              <td>{{ i.name }}</td>
              <td>{{ i.supplier }}</td>
              <td class="n"><b>{{ i.qty }}</b></td>
              <td class="n">{{ i.reorderLevel }}</td>
              <td><span class="pill" :class="statusOf(i)">{{ { ok: 'In stock', low: 'Low', out: 'Out' }[statusOf(i)] }}</span></td>
              <td class="step">
                <button :aria-label="'Remove one ' + i.name" @click="change(i.sku, -1)">-1</button>
                <button :aria-label="'Add ten ' + i.name" @click="change(i.sku, 10)">+10</button>
              </td>
            </tr>
            <tr v-if="!shown.length"><td colspan="7" class="empty">Nothing matches.</td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <aside class="panel">
      <h2>Restock list</h2>
      <p v-if="!plan.length" class="empty">Everything is above its reorder level.</p>
      <div v-for="p in plan" :key="p.supplier" class="po">
        <h3>{{ p.supplier }} <span>{{ money(p.total) }}</span></h3>
        <ul>
          <li v-for="l in p.lines" :key="l.sku"><span>{{ l.name }}</span><b>x {{ l.order }}</b></li>
        </ul>
      </div>
      <p v-if="plan.length" class="total">Estimated order total <b>{{ money(planTotal) }}</b></p>
      <p class="hint">Suggested quantity brings each item up to twice its reorder level.</p>
    </aside>
  </main>
</template>
