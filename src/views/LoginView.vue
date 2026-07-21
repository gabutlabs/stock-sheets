<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Boxes, Check, Database, ShieldCheck } from '@lucide/vue'

import GoogleLoginButton from '@/components/auth/GoogleLoginButton.vue'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()

const isLoading = computed(() => authStore.status === 'authenticating')

const resolveReturnPath = () => {
  const returnTo = route.query.redirect
  return typeof returnTo === 'string' && returnTo.startsWith('/') && !returnTo.startsWith('//')
    ? returnTo
    : '/dashboard'
}

const handleLogin = async () => {
  const succeeded = await authStore.login()
  if (succeeded) await router.replace(resolveReturnPath())
}
</script>

<template>
  <main class="min-h-screen bg-zinc-950 text-white">
    <div class="mx-auto grid min-h-screen max-w-7xl lg:grid-cols-2">
      <section
        class="relative hidden overflow-hidden border-r border-white/10 px-12 py-10 lg:flex lg:flex-col lg:justify-between"
      >
        <div
          class="login-grid-pattern pointer-events-none absolute inset-0 opacity-30"
          aria-hidden="true"
        />
        <div
          class="pointer-events-none absolute -left-32 top-1/3 size-96 rounded-full bg-emerald-400/10 blur-3xl"
          aria-hidden="true"
        />

        <div class="relative flex items-center gap-3">
          <span class="grid size-10 place-items-center rounded-xl bg-emerald-400 text-zinc-950">
            <Boxes class="size-5" aria-hidden="true" />
          </span>
          <div>
            <p class="font-semibold tracking-tight">Stock Sheets</p>
            <p class="text-xs text-zinc-500">Buku stok berbasis Google Sheets</p>
          </div>
        </div>

        <div class="relative max-w-xl">
          <p class="mb-5 text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Sederhana untuk UMKM
          </p>
          <h1 class="text-balance text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">
            Buku stok sederhana berbasis Google Sheets.
          </h1>
          <p class="mt-5 max-w-lg text-sm leading-7 text-zinc-400">
            Catat produk, barang masuk, dan barang keluar tanpa database baru. Data tetap berada di
            spreadsheet Google milik Anda.
          </p>

          <ul class="mt-10 grid gap-4 text-sm text-zinc-300">
            <li class="flex items-center gap-3">
              <span
                class="grid size-6 place-items-center rounded-full bg-emerald-400/10 text-emerald-400"
              >
                <Check class="size-3.5" aria-hidden="true" />
              </span>
              Tanpa database tambahan.
            </li>
            <li class="flex items-center gap-3">
              <span
                class="grid size-6 place-items-center rounded-full bg-emerald-400/10 text-emerald-400"
              >
                <Check class="size-3.5" aria-hidden="true" />
              </span>
              Data Anda, spreadsheet Anda.
            </li>
            <li class="flex items-center gap-3">
              <span
                class="grid size-6 place-items-center rounded-full bg-emerald-400/10 text-emerald-400"
              >
                <Check class="size-3.5" aria-hidden="true" />
              </span>
              Sumber terbuka dan mudah dikembangkan.
            </li>
          </ul>
        </div>

        <p class="relative text-xs text-zinc-600">Data tetap berada di ruang kerja Google Anda.</p>
      </section>

      <section
        class="flex min-h-screen items-center justify-center bg-background px-5 py-10 text-foreground sm:px-8"
      >
        <div class="w-full max-w-md">
          <div class="mb-10 flex items-center gap-3 lg:hidden">
            <span class="grid size-10 place-items-center rounded-xl bg-foreground text-background">
              <Boxes class="size-5" aria-hidden="true" />
            </span>
            <div>
              <p class="font-semibold tracking-tight">Stock Sheets</p>
              <p class="text-xs text-muted-foreground">Buku stok berbasis Google Sheets</p>
            </div>
          </div>

          <div class="mb-8">
            <div class="mb-5 flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <ShieldCheck class="size-4" aria-hidden="true" />
              Login aman dengan Google OAuth
            </div>
            <h2 class="text-3xl font-semibold tracking-tight">Selamat datang</h2>
            <p class="mt-3 text-sm leading-6 text-muted-foreground">
              Masuk untuk mulai mengelola buku stok langsung dari spreadsheet Anda.
            </p>
          </div>

          <div
            v-if="authStore.errorMessage"
            role="alert"
            class="mb-4 rounded-lg border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm leading-6 text-destructive"
          >
            {{ authStore.errorMessage }}
          </div>

          <GoogleLoginButton :loading="isLoading" @click="handleLogin" />

          <div class="my-7 flex items-center gap-3" aria-hidden="true">
            <span class="h-px flex-1 bg-border" />
            <span class="text-xs uppercase tracking-widest text-muted-foreground"
              >Akses terbatas</span
            >
            <span class="h-px flex-1 bg-border" />
          </div>

          <div class="rounded-xl border border-border bg-muted/35 p-4">
            <div class="flex gap-3">
              <Database class="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <p class="text-xs leading-5 text-muted-foreground">
                Pada tahap ini aplikasi hanya meminta identitas dasar. Izin spreadsheet akan diminta
                saat Anda mulai menghubungkan data.
              </p>
            </div>
          </div>

          <p class="mt-8 text-center text-xs leading-5 text-muted-foreground">
            Dengan melanjutkan, Anda menyetujui penggunaan akun untuk autentikasi aplikasi.
            <RouterLink
              :to="{ name: 'privacy' }"
              class="font-medium text-foreground underline underline-offset-4"
            >
              Baca Kebijakan Privasi.
            </RouterLink>
          </p>
        </div>
      </section>
    </div>
  </main>
</template>
