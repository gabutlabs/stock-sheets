<script setup lang="ts">
import { computed, ref } from 'vue'
import { PackageOpen, Pencil, RefreshCw, Search, Trash2, X } from '@lucide/vue'

import type { Product } from '@/types/product'

const props = defineProps<{
  products: Product[]
  loading?: boolean
  disabled?: boolean
}>()

defineEmits<{
  edit: [product: Product]
  refresh: []
  remove: [product: Product]
}>()

const searchQuery = ref('')
const normalizedQuery = computed(() =>
  searchQuery.value.trim().toLocaleLowerCase('id-ID').split(/\s+/).join(' '),
)
const filteredProducts = computed(() => {
  if (!normalizedQuery.value) return props.products
  return props.products.filter((product) =>
    [product.sku, product.name, product.description]
      .join(' ')
      .toLocaleLowerCase('id-ID')
      .includes(normalizedQuery.value),
  )
})
</script>

<template>
  <section class="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
    <div class="flex items-center justify-between gap-4 border-b border-border px-5 py-4">
      <div>
        <h2 class="font-semibold tracking-tight">Daftar produk</h2>
        <p class="mt-1 text-xs text-muted-foreground">
          <template v-if="normalizedQuery">
            {{ filteredProducts.length }} dari {{ products.length }} produk
          </template>
          <template v-else>{{ products.length }} produk aktif</template>
        </p>
      </div>
      <button
        type="button"
        class="inline-flex size-9 items-center justify-center rounded-lg border border-border transition hover:bg-muted disabled:opacity-50"
        :disabled="loading || disabled"
        aria-label="Muat ulang produk"
        @click="$emit('refresh')"
      >
        <RefreshCw :class="['size-4', { 'animate-spin': loading }]" aria-hidden="true" />
      </button>
    </div>

    <div v-if="products.length > 0" class="border-b border-border px-5 py-3">
      <label class="relative block">
        <span class="sr-only">Cari produk</span>
        <Search
          class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          v-model="searchQuery"
          type="search"
          autocomplete="off"
          class="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-10 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
          placeholder="Cari SKU, nama, atau deskripsi…"
        />
        <button
          v-if="searchQuery"
          type="button"
          class="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground"
          aria-label="Hapus pencarian"
          @click="searchQuery = ''"
        >
          <X class="size-4" aria-hidden="true" />
        </button>
      </label>
    </div>

    <div v-if="loading && products.length === 0" class="grid min-h-52 place-items-center p-8">
      <div class="text-center text-sm text-muted-foreground">
        <RefreshCw class="mx-auto mb-3 size-5 animate-spin" aria-hidden="true" />
        Memuat produk…
      </div>
    </div>

    <div v-else-if="products.length === 0" class="grid min-h-52 place-items-center p-8 text-center">
      <div>
        <PackageOpen class="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
        <p class="mt-3 text-sm font-medium">Belum ada produk</p>
        <a
          href="#product-form"
          class="mt-4 inline-flex h-9 items-center rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition hover:opacity-90"
        >
          Tambah Produk
        </a>
      </div>
    </div>

    <div
      v-else-if="filteredProducts.length === 0"
      class="grid min-h-52 place-items-center p-8 text-center"
    >
      <div>
        <Search class="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
        <p class="mt-3 text-sm font-medium">Produk tidak ditemukan</p>
        <p class="mt-1 text-xs text-muted-foreground">Coba gunakan SKU atau nama yang berbeda.</p>
        <button
          type="button"
          class="mt-4 h-9 rounded-lg border border-border px-4 text-xs font-semibold transition hover:bg-muted"
          @click="searchQuery = ''"
        >
          Hapus pencarian
        </button>
      </div>
    </div>

    <div v-else class="overflow-x-auto">
      <table class="w-full min-w-2xl text-left text-sm">
        <thead class="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            <th class="px-5 py-3 font-medium">SKU</th>
            <th class="px-5 py-3 font-medium">Produk</th>
            <th class="px-5 py-3 font-medium">Satuan</th>
            <th class="px-5 py-3 text-right font-medium">Stok min.</th>
            <th class="px-5 py-3 text-right font-medium">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-border">
          <tr v-for="product in filteredProducts" :key="product.id" class="hover:bg-muted/30">
            <td class="px-5 py-4 font-mono text-xs font-semibold">{{ product.sku }}</td>
            <td class="px-5 py-4">
              <p class="font-medium">{{ product.name }}</p>
              <p
                v-if="product.description"
                class="mt-1 max-w-xs truncate text-xs text-muted-foreground"
              >
                {{ product.description }}
              </p>
            </td>
            <td class="px-5 py-4 text-muted-foreground">{{ product.unit }}</td>
            <td class="px-5 py-4 text-right tabular-nums">{{ product.minimumStock }}</td>
            <td class="px-5 py-4">
              <div class="flex justify-end gap-1">
                <button
                  type="button"
                  class="grid size-8 place-items-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-50"
                  :disabled="disabled"
                  :aria-label="`Edit ${product.name}`"
                  @click="$emit('edit', product)"
                >
                  <Pencil class="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  class="grid size-8 place-items-center rounded-md text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                  :disabled="disabled"
                  :aria-label="`Hapus ${product.name}`"
                  @click="$emit('remove', product)"
                >
                  <Trash2 class="size-4" aria-hidden="true" />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
