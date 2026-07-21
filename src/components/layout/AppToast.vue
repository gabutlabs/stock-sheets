<script setup lang="ts">
import { CheckCircle2, X } from '@lucide/vue'

defineProps<{
  message: string
}>()

defineEmits<{
  close: []
}>()
</script>

<template>
  <div
    role="status"
    class="fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-xl border border-emerald-200 bg-background px-4 py-3 text-sm shadow-lg dark:border-emerald-900"
  >
    <CheckCircle2
      class="size-5 shrink-0 text-emerald-600 dark:text-emerald-300"
      aria-hidden="true"
    />
    <span class="font-medium">{{ message }}</span>
    <button
      type="button"
      class="ml-2 grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted"
      aria-label="Tutup notifikasi"
      @click="$emit('close')"
    >
      <X class="size-4" aria-hidden="true" />
    </button>
  </div>
</template>
