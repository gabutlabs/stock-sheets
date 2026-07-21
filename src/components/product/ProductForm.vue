<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import { LoaderCircle, PackagePlus, Save } from '@lucide/vue'

import type { Product, ProductInput } from '@/types/product'

const props = defineProps<{
  product?: Product | null
  loading?: boolean
}>()

const emit = defineEmits<{
  cancel: []
  submit: [input: ProductInput]
}>()

const form = reactive<ProductInput>({
  sku: '',
  name: '',
  description: '',
  unit: 'pcs',
  minimumStock: 0,
})

const isEditing = computed(() => Boolean(props.product))

watch(
  () => props.product,
  (product) => {
    form.sku = product?.sku ?? ''
    form.name = product?.name ?? ''
    form.description = product?.description ?? ''
    form.unit = product?.unit ?? 'pcs'
    form.minimumStock = product?.minimumStock ?? 0
  },
  { immediate: true },
)

const handleSubmit = () => emit('submit', { ...form })
</script>

<template>
  <form
    id="product-form"
    class="min-w-0 rounded-xl border border-border bg-card p-5 shadow-sm"
    @submit.prevent="handleSubmit"
  >
    <div class="flex items-start justify-between gap-4">
      <div>
        <h2 class="font-semibold tracking-tight">
          {{ isEditing ? 'Edit produk' : 'Tambah produk' }}
        </h2>
        <p class="mt-1 text-xs text-muted-foreground">Data disimpan langsung ke Google Sheets.</p>
      </div>
      <span
        class="grid size-9 place-items-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
      >
        <PackagePlus class="size-4" aria-hidden="true" />
      </span>
    </div>

    <div class="mt-5 grid gap-4 sm:grid-cols-2">
      <label class="grid min-w-0 gap-1.5 text-sm font-medium">
        SKU
        <input
          v-model="form.sku"
          required
          maxlength="64"
          autocomplete="off"
          class="h-10 min-w-0 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
          placeholder="SKU-001"
        />
      </label>
      <label class="grid min-w-0 gap-1.5 text-sm font-medium">
        Nama produk
        <input
          v-model="form.name"
          required
          maxlength="120"
          autocomplete="off"
          class="h-10 min-w-0 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
          placeholder="Nama produk"
        />
      </label>
      <label class="grid min-w-0 gap-1.5 text-sm font-medium">
        Satuan
        <input
          v-model="form.unit"
          required
          maxlength="24"
          autocomplete="off"
          class="h-10 min-w-0 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
          placeholder="pcs"
        />
      </label>
      <label class="grid min-w-0 gap-1.5 text-sm font-medium">
        Stok minimum
        <input
          v-model.number="form.minimumStock"
          required
          min="0"
          step="1"
          type="number"
          class="h-10 min-w-0 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
        />
      </label>
      <label class="grid min-w-0 gap-1.5 text-sm font-medium sm:col-span-2">
        Deskripsi <span class="font-normal text-muted-foreground">(opsional)</span>
        <textarea
          v-model="form.description"
          maxlength="500"
          rows="3"
          class="min-w-0 w-full resize-none rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
          placeholder="Keterangan singkat produk"
        />
      </label>
    </div>

    <div class="mt-5 flex justify-end gap-2">
      <button
        v-if="isEditing"
        type="button"
        class="h-10 rounded-lg border border-border px-4 text-sm font-medium transition hover:bg-muted"
        :disabled="loading"
        @click="emit('cancel')"
      >
        Batal
      </button>
      <button
        type="submit"
        class="inline-flex h-10 items-center gap-2 rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        :disabled="loading"
        :aria-busy="loading"
      >
        <LoaderCircle v-if="loading" class="size-4 animate-spin" aria-hidden="true" />
        <Save v-else class="size-4" aria-hidden="true" />
        {{ loading ? 'Menyimpan…' : isEditing ? 'Simpan perubahan' : 'Tambah produk' }}
      </button>
    </div>
  </form>
</template>
