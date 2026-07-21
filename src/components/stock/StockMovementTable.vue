<script setup lang="ts">
import { RefreshCw } from '@lucide/vue'

import type { Product } from '@/types/product'
import type { StockMovement, StockMovementType } from '@/types/stock'

const props = defineProps<{
  movements: StockMovement[]
  products: Product[]
  type: StockMovementType
  loading?: boolean
  periodLabel?: string
}>()

const emit = defineEmits<{
  refresh: []
}>()

const productById = (productId: string) =>
  props.products.find((product) => product.id === productId)

const formatDate = (value: string) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}
</script>

<template>
  <section class="min-w-0 overflow-hidden rounded-xl border border-border bg-card shadow-sm">
    <div class="flex items-center justify-between gap-4 border-b border-border px-5 py-4">
      <div>
        <h2 class="font-semibold tracking-tight">
          Riwayat {{ type === 'IN' ? 'stok masuk' : 'stok keluar' }}
        </h2>
        <p class="mt-1 text-xs text-muted-foreground">{{ movements.length }} transaksi tercatat</p>
      </div>
      <button
        type="button"
        class="grid size-9 place-items-center rounded-lg border border-border transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
        :disabled="loading"
        aria-label="Muat ulang riwayat stok"
        @click="emit('refresh')"
      >
        <RefreshCw class="size-4" :class="{ 'animate-spin': loading }" aria-hidden="true" />
      </button>
    </div>

    <div v-if="$slots.filter" class="border-b border-border px-5 py-3">
      <slot name="filter" />
    </div>

    <div
      v-if="loading && movements.length === 0"
      class="grid gap-3 p-5"
      aria-label="Memuat riwayat"
    >
      <div v-for="index in 4" :key="index" class="h-12 animate-pulse rounded-lg bg-muted" />
    </div>

    <div v-else-if="movements.length === 0" class="px-6 py-14 text-center">
      <p class="font-medium">Tidak ada transaksi</p>
      <p class="mt-1 text-sm text-muted-foreground">
        Belum ada transaksi pada {{ periodLabel ?? 'periode ini' }}.
      </p>
    </div>

    <div v-else class="overflow-x-auto">
      <table class="w-full min-w-2xl text-left text-sm">
        <thead class="bg-muted/60 text-xs text-muted-foreground">
          <tr>
            <th class="px-5 py-3 font-medium">Waktu</th>
            <th class="px-5 py-3 font-medium">Produk</th>
            <th class="px-5 py-3 font-medium">Jenis</th>
            <th class="px-5 py-3 text-right font-medium">Jumlah</th>
            <th class="px-5 py-3 font-medium">Catatan</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-border">
          <tr v-for="movement in movements" :key="movement.id" class="hover:bg-muted/35">
            <td class="whitespace-nowrap px-5 py-3 text-xs text-muted-foreground">
              {{ formatDate(movement.createdAt) }}
            </td>
            <td class="px-5 py-3">
              <p class="font-medium">
                {{ productById(movement.productId)?.name ?? 'Produk tidak aktif' }}
              </p>
              <p class="mt-0.5 text-xs text-muted-foreground">
                {{ productById(movement.productId)?.sku ?? movement.productId }}
              </p>
            </td>
            <td class="px-5 py-3">
              <span
                class="inline-flex rounded-full px-2 py-1 text-xs font-semibold"
                :class="
                  movement.type === 'IN'
                    ? 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300'
                    : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                "
              >
                {{ movement.type === 'IN' ? 'Masuk' : 'Keluar' }}
              </span>
            </td>
            <td
              class="whitespace-nowrap px-5 py-3 text-right font-semibold"
              :class="
                movement.type === 'IN'
                  ? 'text-sky-700 dark:text-sky-300'
                  : 'text-amber-700 dark:text-amber-300'
              "
            >
              {{ movement.type === 'IN' ? '+' : '−' }}{{ movement.quantity }}
              {{ productById(movement.productId)?.unit ?? '' }}
            </td>
            <td
              class="max-w-64 truncate px-5 py-3 text-muted-foreground"
              :title="movement.reference"
            >
              {{ movement.reference || '—' }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
