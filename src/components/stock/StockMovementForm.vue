<script setup lang="ts">
import { computed, reactive } from 'vue'
import { ArrowDownToLine, ArrowUpFromLine, LoaderCircle } from '@lucide/vue'

import type { Product } from '@/types/product'
import type { StockMovementInput, StockMovementType } from '@/types/stock'

const props = defineProps<{
  products: Product[]
  type: StockMovementType
  loading?: boolean
  stockByProduct: Map<string, number>
}>()

const emit = defineEmits<{
  submit: [input: StockMovementInput]
}>()

const form = reactive({
  productId: '',
  quantity: 1,
  reference: '',
})

const isIncoming = computed(() => props.type === 'IN')
const selectedProduct = computed(() =>
  props.products.find((product) => product.id === form.productId),
)
const availableStock = computed(() => props.stockByProduct.get(form.productId) ?? 0)
const stockAfterTransaction = computed(() =>
  isIncoming.value
    ? availableStock.value + (Number(form.quantity) || 0)
    : availableStock.value - (Number(form.quantity) || 0),
)

const addQuantity = (quantity: number) => {
  form.quantity = Math.max(0, Number(form.quantity) || 0) + quantity
}

const handleSubmit = () => {
  emit('submit', {
    productId: form.productId,
    quantity: form.quantity,
    reference: form.reference,
    type: props.type,
  })
}
</script>

<template>
  <form
    class="min-w-0 rounded-xl border border-border bg-card p-5 shadow-sm"
    @submit.prevent="handleSubmit"
  >
    <div class="flex items-start justify-between gap-4">
      <div>
        <h2 class="font-semibold tracking-tight">
          Input {{ isIncoming ? 'stok masuk' : 'stok keluar' }}
        </h2>
        <p class="mt-1 text-xs leading-5 text-muted-foreground">
          Pilih produk lalu masukkan jumlah barang.
        </p>
      </div>
      <span
        class="grid size-9 shrink-0 place-items-center rounded-lg"
        :class="
          isIncoming
            ? 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300'
            : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
        "
      >
        <ArrowDownToLine v-if="isIncoming" class="size-4" aria-hidden="true" />
        <ArrowUpFromLine v-else class="size-4" aria-hidden="true" />
      </span>
    </div>

    <div class="mt-5 grid gap-4">
      <label class="grid min-w-0 gap-1.5 text-sm font-medium">
        Produk
        <select
          v-model="form.productId"
          required
          class="h-10 min-w-0 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
        >
          <option value="" disabled>Pilih produk</option>
          <option v-for="product in products" :key="product.id" :value="product.id">
            {{ product.sku }} — {{ product.name }}
          </option>
        </select>
      </label>

      <div v-if="selectedProduct" class="grid gap-2 rounded-lg bg-muted px-3 py-3 text-xs">
        <div class="flex items-center justify-between gap-3">
          <span class="text-muted-foreground">Stok saat ini</span>
          <strong>{{ availableStock }} {{ selectedProduct.unit }}</strong>
        </div>
        <div class="flex items-center justify-between gap-3 border-t border-border pt-2">
          <span class="text-muted-foreground">Setelah transaksi</span>
          <strong :class="stockAfterTransaction < 0 ? 'text-destructive' : 'text-foreground'">
            {{ stockAfterTransaction }} {{ selectedProduct.unit }}
          </strong>
        </div>
      </div>

      <label class="grid min-w-0 gap-1.5 text-sm font-medium">
        Jumlah
        <div class="relative min-w-0">
          <input
            v-model.number="form.quantity"
            required
            min="1"
            step="1"
            type="number"
            class="h-10 min-w-0 w-full rounded-lg border border-input bg-background px-3 pr-16 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
          />
          <span
            v-if="selectedProduct"
            class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground"
          >
            {{ selectedProduct.unit }}
          </span>
        </div>
        <div class="flex gap-2" aria-label="Tambah jumlah cepat">
          <button
            v-for="quantity in [1, 5, 10]"
            :key="quantity"
            type="button"
            class="h-8 flex-1 rounded-lg border border-border text-xs font-medium transition hover:bg-muted"
            @click="addQuantity(quantity)"
          >
            +{{ quantity }}
          </button>
        </div>
      </label>

      <label class="grid min-w-0 gap-1.5 text-sm font-medium">
        Catatan <span class="font-normal text-muted-foreground">(opsional)</span>
        <input
          v-model="form.reference"
          maxlength="120"
          autocomplete="off"
          class="h-10 min-w-0 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
          placeholder="Contoh: restock supplier, stok awal, barang rusak"
        />
      </label>
    </div>

    <div
      v-if="products.length === 0"
      class="mt-5 rounded-lg border border-dashed border-border bg-muted/40 px-4 py-4 text-center"
    >
      <p class="text-sm font-medium">Belum ada produk.</p>
      <RouterLink
        :to="{ name: 'products' }"
        class="mt-3 inline-flex h-9 items-center rounded-lg bg-foreground px-4 text-xs font-semibold text-background"
      >
        Tambah Produk
      </RouterLink>
    </div>

    <button
      type="submit"
      class="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      :disabled="loading || products.length === 0"
      :aria-busy="loading"
    >
      <LoaderCircle v-if="loading" class="size-4 animate-spin" aria-hidden="true" />
      <ArrowDownToLine v-else-if="isIncoming" class="size-4" aria-hidden="true" />
      <ArrowUpFromLine v-else class="size-4" aria-hidden="true" />
      {{ loading ? 'Menyimpan…' : isIncoming ? 'Tambah stok' : 'Kurangi stok' }}
    </button>
  </form>
</template>
