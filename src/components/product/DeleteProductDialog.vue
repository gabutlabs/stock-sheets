<script setup lang="ts">
import { LoaderCircle, TriangleAlert } from '@lucide/vue'

import type { Product } from '@/types/product'

defineProps<{
  product: Product
  loading?: boolean
}>()

defineEmits<{
  cancel: []
  confirm: []
}>()
</script>

<template>
  <div
    class="fixed inset-0 z-50 grid place-items-center bg-zinc-950/50 p-5 backdrop-blur-sm"
    role="presentation"
    @click.self="$emit('cancel')"
  >
    <section
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-product-title"
      class="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl"
    >
      <span class="grid size-10 place-items-center rounded-full bg-destructive/10 text-destructive">
        <TriangleAlert class="size-5" aria-hidden="true" />
      </span>
      <h2 id="delete-product-title" class="mt-4 text-lg font-semibold">Hapus produk?</h2>
      <p class="mt-2 text-sm leading-6 text-muted-foreground">
        <strong class="text-foreground">{{ product.name }}</strong> akan dinonaktifkan dari daftar.
        Identitas dan riwayatnya tetap disimpan untuk kebutuhan audit.
      </p>
      <div class="mt-6 flex justify-end gap-2">
        <button
          type="button"
          class="h-10 rounded-lg border border-border px-4 text-sm font-medium hover:bg-muted"
          :disabled="loading"
          @click="$emit('cancel')"
        >
          Batal
        </button>
        <button
          type="button"
          class="inline-flex h-10 items-center gap-2 rounded-lg bg-destructive px-4 text-sm font-semibold text-white disabled:opacity-60"
          :disabled="loading"
          :aria-busy="loading"
          @click="$emit('confirm')"
        >
          <LoaderCircle v-if="loading" class="size-4 animate-spin" aria-hidden="true" />
          {{ loading ? 'Menghapus…' : 'Hapus produk' }}
        </button>
      </div>
    </section>
  </div>
</template>
