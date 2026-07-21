<script setup lang="ts">
import { ArrowRight, LoaderCircle } from '@lucide/vue'

defineProps<{
  disabled?: boolean
  loading?: boolean
}>()

defineEmits<{
  click: []
}>()
</script>

<template>
  <button
    type="button"
    class="group flex h-12 w-full items-center justify-between rounded-lg border border-border bg-background px-4 text-sm font-semibold text-foreground shadow-sm transition hover:border-foreground/30 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
    :disabled="disabled || loading"
    :aria-busy="loading"
    @click="$emit('click')"
  >
    <span class="flex items-center gap-3">
      <span
        class="grid size-6 place-items-center rounded-full bg-white font-sans text-base font-bold shadow-sm ring-1 ring-black/10"
        aria-hidden="true"
      >
        <span class="text-blue-500">G</span>
      </span>
      <span>{{ loading ? 'Menghubungkan ke Google…' : 'Lanjutkan dengan Google' }}</span>
    </span>

    <LoaderCircle v-if="loading" class="size-4 animate-spin" aria-hidden="true" />
    <ArrowRight
      v-else
      class="size-4 transition-transform group-hover:translate-x-0.5"
      aria-hidden="true"
    />
  </button>
</template>
