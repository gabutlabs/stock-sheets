<script setup lang="ts">
import { CalendarDays } from '@lucide/vue'

import type { StockPeriod } from '@/lib/stock-period'

const period = defineModel<StockPeriod>('period', { required: true })
const customStart = defineModel<string>('customStart', { required: true })
const customEnd = defineModel<string>('customEnd', { required: true })

defineProps<{
  invalidRange?: boolean
  embedded?: boolean
}>()

const options: Array<{ value: StockPeriod; label: string }> = [
  { value: 'day', label: 'Hari ini' },
  { value: 'week', label: 'Minggu ini' },
  { value: 'month', label: 'Bulan ini' },
  { value: 'custom', label: 'Rentang' },
]
</script>

<template>
  <section
    :class="embedded ? '' : 'mb-5 rounded-xl border border-border bg-card p-3 shadow-sm'"
    aria-label="Filter periode"
  >
    <div class="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
      <div class="flex items-center gap-2 text-sm font-medium">
        <CalendarDays class="size-4 text-muted-foreground" aria-hidden="true" />
        Periode transaksi
      </div>
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div class="flex gap-1 overflow-x-auto rounded-lg bg-muted p-1">
          <button
            v-for="option in options"
            :key="option.value"
            type="button"
            class="h-8 shrink-0 rounded-md px-3 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            :class="
              period === option.value
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            "
            @click="period = option.value"
          >
            {{ option.label }}
          </button>
        </div>

        <div v-if="period === 'custom'" class="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label class="grid gap-1 text-xs font-medium text-muted-foreground">
            Mulai
            <input
              v-model="customStart"
              type="date"
              :max="customEnd"
              class="h-9 rounded-lg border border-input bg-background px-3 text-xs text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
            />
          </label>
          <span class="hidden pt-4 text-muted-foreground sm:inline">–</span>
          <label class="grid gap-1 text-xs font-medium text-muted-foreground">
            Sampai
            <input
              v-model="customEnd"
              type="date"
              :min="customStart"
              class="h-9 rounded-lg border border-input bg-background px-3 text-xs text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
            />
          </label>
        </div>
      </div>
    </div>
    <p v-if="invalidRange" role="alert" class="mt-2 text-xs text-destructive">
      Tanggal mulai harus sama dengan atau sebelum tanggal selesai.
    </p>
  </section>
</template>
