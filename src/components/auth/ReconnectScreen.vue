<script setup lang="ts">
import { LoaderCircle, LogOut, RefreshCw, ShieldAlert } from '@lucide/vue'

defineProps<{
  errorMessage?: string | null
  loading?: boolean
}>()

defineEmits<{
  logout: []
  reconnect: []
}>()
</script>

<template>
  <main class="grid min-h-screen place-items-center bg-zinc-950 p-5 text-white">
    <section class="w-full max-w-md text-center" aria-labelledby="reconnect-title">
      <span
        class="mx-auto grid size-12 place-items-center rounded-xl bg-amber-400/10 text-amber-300 ring-1 ring-amber-300/20"
      >
        <ShieldAlert class="size-6" aria-hidden="true" />
      </span>
      <p class="mt-6 text-xs font-semibold uppercase tracking-widest text-emerald-400">
        Stock Sheets
      </p>
      <h1 id="reconnect-title" class="mt-3 text-2xl font-semibold tracking-tight">
        Sesi Google berakhir
      </h1>
      <p class="mt-3 text-sm leading-6 text-zinc-400">
        Hubungkan kembali akun Google untuk membuka data inventori. Tidak ada data spreadsheet yang
        ditampilkan selama sesi terkunci.
      </p>

      <div
        v-if="errorMessage"
        role="alert"
        class="mt-5 rounded-lg border border-red-400/20 bg-red-400/10 px-4 py-3 text-left text-sm text-red-200"
      >
        {{ errorMessage }}
      </div>

      <button
        type="button"
        class="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-white px-5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-60"
        :disabled="loading"
        :aria-busy="loading"
        @click="$emit('reconnect')"
      >
        <LoaderCircle v-if="loading" class="size-4 animate-spin" aria-hidden="true" />
        <RefreshCw v-else class="size-4" aria-hidden="true" />
        {{ loading ? 'Menghubungkan kembali…' : 'Hubungkan kembali' }}
      </button>
      <button
        type="button"
        class="mt-3 inline-flex h-10 items-center justify-center gap-2 px-4 text-sm font-medium text-zinc-400 transition hover:text-white disabled:opacity-50"
        :disabled="loading"
        @click="$emit('logout')"
      >
        <LogOut class="size-4" aria-hidden="true" />
        Keluar dari akun
      </button>
    </section>
  </main>
</template>
