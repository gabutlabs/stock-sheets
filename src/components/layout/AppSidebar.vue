<script setup lang="ts">
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  LayoutDashboard,
  LogOut,
  Package,
  PackageCheck,
  ShieldCheck,
} from '@lucide/vue'

import ThemeToggle from '@/components/layout/ThemeToggle.vue'

defineProps<{
  email?: string
}>()

const emit = defineEmits<{
  logout: []
}>()

const navigationGroups = [
  {
    label: '',
    items: [{ label: 'Ringkasan', name: 'dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Master',
    items: [{ label: 'Produk', name: 'products', icon: Package }],
  },
  {
    label: 'Stok',
    items: [
      { label: 'Masuk', name: 'stock-in', icon: ArrowDownToLine },
      { label: 'Keluar', name: 'stock-out', icon: ArrowUpFromLine },
    ],
  },
]

const mobileNavigation = navigationGroups.flatMap((group) => group.items)
</script>

<template>
  <aside
    class="sticky top-0 hidden h-screen flex-col border-r border-sidebar-border bg-sidebar px-4 py-5 text-sidebar-foreground md:flex"
  >
    <RouterLink :to="{ name: 'dashboard' }" class="flex items-center gap-3 px-2">
      <span
        class="grid size-10 shrink-0 place-items-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground"
      >
        <PackageCheck class="size-5" aria-hidden="true" />
      </span>
      <div class="min-w-0">
        <p class="font-semibold tracking-tight">Stock Sheets</p>
        <p class="truncate text-xs text-muted-foreground">Buku stok berbasis Google Sheets</p>
      </div>
    </RouterLink>

    <nav class="mt-8 grid gap-5" aria-label="Navigasi utama">
      <div v-for="group in navigationGroups" :key="group.label || 'main'">
        <p
          v-if="group.label"
          class="mb-1 px-3 text-[0.65rem] font-semibold uppercase tracking-widest text-muted-foreground"
        >
          {{ group.label }}
        </p>
        <div class="grid gap-1">
          <RouterLink
            v-for="item in group.items"
            :key="item.name"
            :to="{ name: item.name }"
            class="flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
            active-class="bg-sidebar-accent text-sidebar-accent-foreground"
          >
            <component :is="item.icon" class="size-4 shrink-0" aria-hidden="true" />
            {{ item.label }}
          </RouterLink>
        </div>
      </div>
    </nav>

    <div class="mt-auto border-t border-sidebar-border pt-4">
      <ThemeToggle />
      <RouterLink
        :to="{ name: 'privacy' }"
        class="flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
      >
        <ShieldCheck class="size-4" aria-hidden="true" />
        Kebijakan Privasi
      </RouterLink>
      <p class="truncate px-3 text-xs text-muted-foreground" :title="email">{{ email }}</p>
      <button
        type="button"
        class="mt-2 flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium transition hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        @click="emit('logout')"
      >
        <LogOut class="size-4" aria-hidden="true" />
        Keluar
      </button>
    </div>
  </aside>

  <header class="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur md:hidden">
    <div class="flex items-center justify-between gap-3 px-4 py-3">
      <RouterLink :to="{ name: 'dashboard' }" class="flex min-w-0 items-center gap-3">
        <span
          class="grid size-9 shrink-0 place-items-center rounded-lg bg-foreground text-background"
        >
          <PackageCheck class="size-4" aria-hidden="true" />
        </span>
        <div class="min-w-0">
          <p class="text-sm font-semibold tracking-tight">Stock Sheets</p>
          <p class="truncate text-xs text-muted-foreground">{{ email }}</p>
        </div>
      </RouterLink>
      <div class="flex shrink-0 gap-2">
        <RouterLink
          :to="{ name: 'privacy' }"
          class="grid size-9 shrink-0 place-items-center rounded-lg border border-border transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Kebijakan Privasi"
        >
          <ShieldCheck class="size-4" aria-hidden="true" />
        </RouterLink>
        <ThemeToggle compact />
        <button
          type="button"
          class="grid size-9 shrink-0 place-items-center rounded-lg border border-border transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Keluar"
          @click="emit('logout')"
        >
          <LogOut class="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>

    <nav class="flex gap-1 overflow-x-auto px-3 pb-3" aria-label="Navigasi utama">
      <RouterLink
        v-for="item in mobileNavigation"
        :key="item.name"
        :to="{ name: item.name }"
        class="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg px-3 text-xs font-medium text-muted-foreground transition hover:bg-muted"
        active-class="bg-foreground text-background"
      >
        <component :is="item.icon" class="size-3.5" aria-hidden="true" />
        {{ item.label }}
      </RouterLink>
    </nav>
  </header>
</template>
