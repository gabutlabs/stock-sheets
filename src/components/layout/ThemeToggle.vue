<script setup lang="ts">
import { computed } from 'vue'
import { Moon, Sun } from '@lucide/vue'

import { useTheme } from '@/lib/theme'

defineProps<{
  compact?: boolean
}>()

const { resolvedTheme, toggleTheme } = useTheme()
const isDark = computed(() => resolvedTheme.value === 'dark')
const label = computed(() => (isDark.value ? 'Gunakan tema terang' : 'Gunakan tema gelap'))
</script>

<template>
  <button
    type="button"
    :class="
      compact
        ? 'grid size-9 shrink-0 place-items-center rounded-lg border border-border transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
        : 'flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium transition hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring'
    "
    :aria-label="label"
    :title="label"
    @click="toggleTheme"
  >
    <Sun v-if="isDark" class="size-4" aria-hidden="true" />
    <Moon v-else class="size-4" aria-hidden="true" />
    <span v-if="!compact">{{ isDark ? 'Tema terang' : 'Tema gelap' }}</span>
  </button>
</template>
