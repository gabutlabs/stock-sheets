<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  Activity,
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  ExternalLink,
  Link2,
  LoaderCircle,
  Package,
  Sheet,
} from '@lucide/vue'
import { useRoute, useRouter } from 'vue-router'

import AppSidebar from '@/components/layout/AppSidebar.vue'
import AppToast from '@/components/layout/AppToast.vue'
import DeleteProductDialog from '@/components/product/DeleteProductDialog.vue'
import ReconnectScreen from '@/components/auth/ReconnectScreen.vue'
import ProductForm from '@/components/product/ProductForm.vue'
import ProductTable from '@/components/product/ProductTable.vue'
import StockMovementForm from '@/components/stock/StockMovementForm.vue'
import StockMovementTable from '@/components/stock/StockMovementTable.vue'
import StockPeriodFilter from '@/components/stock/StockPeriodFilter.vue'
import {
  filterStockMovementsByRange,
  getStockPeriodRange,
  toLocalDateInput,
  type StockPeriod,
} from '@/lib/stock-period'
import { useAuthStore } from '@/stores/auth'
import { useProductStore } from '@/stores/product'
import { useSpreadsheetStore } from '@/stores/spreadsheet'
import { useStockStore } from '@/stores/stock'
import type { Product, ProductInput } from '@/types/product'
import type { StockMovementInput, StockMovementType } from '@/types/stock'

const authStore = useAuthStore()
const productStore = useProductStore()
const spreadsheetStore = useSpreadsheetStore()
const stockStore = useStockStore()
const router = useRouter()
const route = useRoute()
const editingProduct = ref<Product | null>(null)
const deletingProduct = ref<Product | null>(null)
const formRevision = ref(0)
const stockFormRevision = ref(0)
const period = ref<StockPeriod>('month')
const today = toLocalDateInput(new Date())
const customStart = ref(today)
const customEnd = ref(today)
const toastMessage = ref('')
let toastTimer: ReturnType<typeof setTimeout> | null = null

const isConnecting = computed(() => spreadsheetStore.status === 'loading')
const isMutating = computed(() => productStore.mutationStatus === 'loading')
const isStockMutating = computed(() => stockStore.mutationStatus === 'loading')
const isReconnecting = computed(() => authStore.status === 'authenticating')
const isLocked = computed(() => !authStore.isAuthenticated)
const activePage = computed(() => String(route.name ?? 'dashboard'))
const activeMovementType = computed<StockMovementType>(() =>
  activePage.value === 'stock-out' ? 'OUT' : 'IN',
)
const periodRange = computed(() =>
  getStockPeriodRange(period.value, customStart.value, customEnd.value),
)
const periodMovements = computed(() =>
  filterStockMovementsByRange(stockStore.movements, periodRange.value),
)
const activeMovements = computed(() =>
  periodMovements.value.filter((movement) => movement.type === activeMovementType.value),
)
const lowStockProducts = computed(() =>
  productStore.activeProducts.filter(
    (product) => (stockStore.stockByProduct.get(product.id) ?? 0) <= product.minimumStock,
  ),
)
const todayMovements = computed(() =>
  filterStockMovementsByRange(
    stockStore.movements,
    getStockPeriodRange('day', customStart.value, customEnd.value),
  ),
)
const periodLabel = computed(() => {
  if (period.value === 'day') return 'hari ini'
  if (period.value === 'week') return 'minggu ini'
  if (period.value === 'month') return 'bulan ini'
  return customStart.value === customEnd.value
    ? `tanggal ${customStart.value}`
    : `${customStart.value} sampai ${customEnd.value}`
})

const showToast = (message: string) => {
  toastMessage.value = message
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastMessage.value = ''
    toastTimer = null
  }, 3500)
}
const pageDetails = computed(() => {
  if (activePage.value === 'products') {
    return {
      eyebrow: 'Data utama',
      title: 'Kelola produk',
      description: spreadsheetStore.workspace?.name ?? '',
    }
  }
  if (activePage.value === 'stock-in') {
    return {
      eyebrow: 'Pergerakan stok',
      title: 'Stok masuk',
      description: 'Catat barang yang masuk ke inventori.',
      icon: ArrowDownToLine,
    }
  }
  if (activePage.value === 'stock-out') {
    return {
      eyebrow: 'Pergerakan stok',
      title: 'Stok keluar',
      description: 'Catat barang yang keluar dari inventori.',
      icon: ArrowUpFromLine,
    }
  }
  return {
    eyebrow: 'Ringkasan inventori',
    title: 'Ringkasan',
    description: spreadsheetStore.workspace?.name ?? '',
  }
})

const handleConnect = async () => {
  const ready = await spreadsheetStore.setup()
  if (ready) await Promise.all([productStore.load(), stockStore.load()])
}

const handleReconnect = async () => {
  const result = await authStore.reconnect()
  if (!result) return
  if (result === 'account-changed') spreadsheetStore.reset()
  const ready = spreadsheetStore.isReady || (await spreadsheetStore.setup())
  if (ready) await Promise.all([productStore.load(), stockStore.load()])
}

const handleSubmit = async (input: ProductInput) => {
  const wasEditing = Boolean(editingProduct.value)
  const succeeded = editingProduct.value
    ? await productStore.update(editingProduct.value.id, editingProduct.value.version, input)
    : await productStore.create(input)
  if (succeeded) {
    editingProduct.value = null
    formRevision.value += 1
    showToast(wasEditing ? 'Produk berhasil diperbarui' : 'Produk berhasil ditambahkan')
  }
}

const handleDelete = async () => {
  if (!deletingProduct.value) return
  const succeeded = await productStore.remove(
    deletingProduct.value.id,
    deletingProduct.value.version,
  )
  if (succeeded) {
    deletingProduct.value = null
    showToast('Produk berhasil dihapus')
  }
}

const handleStockSubmit = async (input: StockMovementInput) => {
  const succeeded = await stockStore.create(input)
  if (succeeded) {
    stockFormRevision.value += 1
    showToast('Stok berhasil diperbarui')
  }
}

const handleLogout = async () => {
  productStore.reset()
  stockStore.reset()
  spreadsheetStore.reset()
  await authStore.logout()
  await router.replace('/login')
}

watch(
  () => authStore.status,
  (status) => {
    if (status !== 'expired') return
    editingProduct.value = null
    deletingProduct.value = null
    productStore.reset()
    stockStore.reset()
  },
  { immediate: true },
)

onMounted(() => {
  if (authStore.isAuthenticated && spreadsheetStore.isReady) {
    void Promise.all([productStore.load(), stockStore.load()])
  }
})

onBeforeUnmount(() => {
  if (toastTimer) clearTimeout(toastTimer)
})
</script>

<template>
  <ReconnectScreen
    v-if="isLocked"
    :error-message="authStore.errorMessage"
    :loading="isReconnecting"
    @logout="handleLogout"
    @reconnect="handleReconnect"
  />

  <main v-else class="min-h-screen bg-muted/35 md:grid md:grid-cols-[16rem_minmax(0,1fr)]">
    <AppSidebar :email="authStore.user?.email" @logout="handleLogout" />

    <div class="min-w-0">
      <div class="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <section v-if="!spreadsheetStore.isReady" class="mx-auto max-w-xl py-10">
          <div class="rounded-2xl border border-border bg-card p-7 text-center shadow-sm">
            <span
              class="mx-auto grid size-12 place-items-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
            >
              <Sheet class="size-6" aria-hidden="true" />
            </span>
            <h1 class="mt-5 text-2xl font-semibold tracking-tight">Hubungkan Google Spreadsheet</h1>
            <p class="mt-3 text-sm leading-6 text-muted-foreground">
              Berikan akses agar aplikasi dapat menyiapkan dan mengelola spreadsheet inventori di
              Google Drive Anda.
            </p>

            <div
              v-if="spreadsheetStore.errorMessage"
              role="alert"
              class="mt-5 rounded-lg border border-destructive/25 bg-destructive/5 px-4 py-3 text-left text-sm text-destructive"
            >
              {{ spreadsheetStore.errorMessage }}
            </div>

            <button
              type="button"
              class="mt-6 inline-flex h-11 items-center gap-2 rounded-lg bg-foreground px-5 text-sm font-semibold text-background transition hover:opacity-90 disabled:opacity-60"
              :disabled="isConnecting"
              :aria-busy="isConnecting"
              @click="handleConnect"
            >
              <LoaderCircle v-if="isConnecting" class="size-4 animate-spin" aria-hidden="true" />
              <Link2 v-else class="size-4" aria-hidden="true" />
              {{ isConnecting ? 'Menyiapkan spreadsheet…' : 'Hubungkan spreadsheet' }}
            </button>
            <p class="mt-4 text-xs leading-5 text-muted-foreground">
              Aplikasi hanya dapat mengakses file yang dibuat atau dipilih melalui aplikasi ini.
            </p>
          </div>
        </section>

        <template v-else>
          <div class="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p
                class="text-xs font-semibold uppercase tracking-widest text-emerald-700 dark:text-emerald-300"
              >
                {{ pageDetails.eyebrow }}
              </p>
              <h1 class="mt-2 text-2xl font-semibold tracking-tight">{{ pageDetails.title }}</h1>
              <p class="mt-1 text-sm text-muted-foreground">{{ pageDetails.description }}</p>
            </div>
            <a
              v-if="spreadsheetStore.workspace?.webViewLink"
              :href="spreadsheetStore.workspace.webViewLink"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex h-9 items-center gap-2 self-start rounded-lg border border-border bg-background px-3 text-sm font-medium transition hover:bg-muted sm:self-auto"
            >
              Buka spreadsheet
              <ExternalLink class="size-4" aria-hidden="true" />
            </a>
          </div>

          <div
            v-if="productStore.errorMessage"
            role="alert"
            class="mb-5 flex items-start justify-between gap-4 rounded-lg border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          >
            <span>{{ productStore.errorMessage }}</span>
            <button type="button" class="font-semibold underline" @click="productStore.clearError">
              Tutup
            </button>
          </div>

          <div
            v-if="stockStore.errorMessage"
            role="alert"
            class="mb-5 flex items-start justify-between gap-4 rounded-lg border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          >
            <span>{{ stockStore.errorMessage }}</span>
            <button type="button" class="font-semibold underline" @click="stockStore.clearError">
              Tutup
            </button>
          </div>

          <div v-if="activePage === 'dashboard'" class="grid gap-5 sm:grid-cols-3">
            <RouterLink
              :to="{ name: 'products' }"
              class="group rounded-xl border border-border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <span
                class="grid size-10 place-items-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
              >
                <Package class="size-5" aria-hidden="true" />
              </span>
              <p class="mt-5 text-3xl font-semibold tracking-tight">
                {{ productStore.activeProducts.length }}
              </p>
              <div class="mt-1 flex items-center justify-between gap-3">
                <p class="text-sm text-muted-foreground">Produk aktif</p>
                <span
                  class="text-xs font-semibold text-emerald-700 group-hover:underline dark:text-emerald-300"
                  >Kelola</span
                >
              </div>
            </RouterLink>

            <section class="rounded-xl border border-border bg-card p-5 shadow-sm">
              <span
                class="grid size-10 place-items-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
              >
                <AlertTriangle class="size-5" aria-hidden="true" />
              </span>
              <p class="mt-5 text-3xl font-semibold tracking-tight">
                {{ lowStockProducts.length }}
              </p>
              <p class="mt-1 text-sm text-muted-foreground">Barang hampir habis</p>
            </section>

            <section class="rounded-xl border border-border bg-card p-5 shadow-sm">
              <span
                class="grid size-10 place-items-center rounded-lg bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300"
              >
                <Activity class="size-5" aria-hidden="true" />
              </span>
              <p class="mt-5 text-3xl font-semibold tracking-tight">{{ todayMovements.length }}</p>
              <p class="mt-1 text-sm text-muted-foreground">Mutasi hari ini</p>
              <p class="mt-2 text-xs text-violet-700 dark:text-violet-300">
                {{ todayMovements.filter((item) => item.type === 'IN').length }} masuk ·
                {{ todayMovements.filter((item) => item.type === 'OUT').length }} keluar
              </p>
            </section>
          </div>

          <div
            v-else-if="activePage === 'products'"
            class="grid items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]"
          >
            <ProductForm
              :key="formRevision"
              :product="editingProduct"
              :loading="isMutating"
              @cancel="editingProduct = null"
              @submit="handleSubmit"
            />
            <ProductTable
              :products="productStore.activeProducts"
              :loading="productStore.loadStatus === 'loading'"
              :disabled="isMutating"
              @edit="editingProduct = $event"
              @refresh="productStore.load"
              @remove="deletingProduct = $event"
            />
          </div>

          <div v-else class="grid items-start gap-6">
            <StockMovementForm
              :key="`${activePage}-${stockFormRevision}`"
              :products="productStore.activeProducts"
              :type="activeMovementType"
              :loading="isStockMutating"
              :stock-by-product="stockStore.stockByProduct"
              @submit="handleStockSubmit"
            />
            <StockMovementTable
              :movements="activeMovements"
              :products="productStore.products"
              :type="activeMovementType"
              :loading="stockStore.loadStatus === 'loading'"
              :period-label="periodLabel"
              @refresh="stockStore.load"
            >
              <template #filter>
                <StockPeriodFilter
                  v-model:period="period"
                  v-model:custom-start="customStart"
                  v-model:custom-end="customEnd"
                  embedded
                  :invalid-range="period === 'custom' && !periodRange"
                />
              </template>
            </StockMovementTable>
          </div>
        </template>
      </div>
    </div>

    <DeleteProductDialog
      v-if="deletingProduct"
      :product="deletingProduct"
      :loading="isMutating"
      @cancel="deletingProduct = null"
      @confirm="handleDelete"
    />
    <AppToast v-if="toastMessage" :message="toastMessage" @close="toastMessage = ''" />
  </main>
</template>
