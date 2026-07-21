import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import { appendStockMovement, buildStockMovement, getStockMovements } from '@/api/stock.api'
import { GoogleApiError } from '@/api/google.api'
import { useAuthStore } from '@/stores/auth'
import { useProductStore } from '@/stores/product'
import { useSpreadsheetStore } from '@/stores/spreadsheet'
import type { AsyncStatus } from '@/types/spreadsheet'
import type { StockMovement, StockMovementInput } from '@/types/stock'

const calculateStock = (movements: StockMovement[], productId: string) =>
  movements.reduce((total, movement) => {
    if (movement.productId !== productId || movement.status !== 'COMPLETED') return total
    return total + (movement.type === 'IN' ? movement.quantity : -movement.quantity)
  }, 0)

export const useStockStore = defineStore('stock', () => {
  const movements = ref<StockMovement[]>([])
  const loadStatus = ref<AsyncStatus>('idle')
  const mutationStatus = ref<AsyncStatus>('idle')
  const errorMessage = ref<string | null>(null)

  const stockByProduct = computed(() => {
    const result = new Map<string, number>()
    for (const movement of movements.value) {
      if (movement.status !== 'COMPLETED') continue
      const current = result.get(movement.productId) ?? 0
      result.set(
        movement.productId,
        current + (movement.type === 'IN' ? movement.quantity : -movement.quantity),
      )
    }
    return result
  })
  const totalStock = computed(() =>
    [...stockByProduct.value.values()].reduce((total, quantity) => total + quantity, 0),
  )
  const totalStockIn = computed(() =>
    movements.value.reduce(
      (total, movement) =>
        movement.status === 'COMPLETED' && movement.type === 'IN'
          ? total + movement.quantity
          : total,
      0,
    ),
  )
  const totalStockOut = computed(() =>
    movements.value.reduce(
      (total, movement) =>
        movement.status === 'COMPLETED' && movement.type === 'OUT'
          ? total + movement.quantity
          : total,
      0,
    ),
  )

  let loadController: AbortController | null = null
  let mutationController: AbortController | null = null
  let loadRequestId = 0
  let mutationRequestId = 0
  let pendingLoad: Promise<boolean> | null = null
  let pendingMutation: Promise<boolean> | null = null

  const context = async () => {
    const authStore = useAuthStore()
    const spreadsheetStore = useSpreadsheetStore()
    if (!authStore.user || !spreadsheetStore.workspace) {
      throw new GoogleApiError('access_denied', 'Hubungkan spreadsheet terlebih dahulu.')
    }
    return {
      accessToken: await authStore.authorizeSpreadsheetAccess(),
      spreadsheetId: spreadsheetStore.workspace.id,
      userId: authStore.user.id,
    }
  }

  const load = (): Promise<boolean> => {
    if (pendingLoad) return pendingLoad
    const requestId = ++loadRequestId
    loadController?.abort()
    loadController = new AbortController()
    loadStatus.value = 'loading'
    errorMessage.value = null

    pendingLoad = (async () => {
      try {
        const { accessToken, spreadsheetId } = await context()
        const rows = await getStockMovements(accessToken, spreadsheetId, loadController?.signal)
        if (requestId !== loadRequestId) return false
        movements.value = rows
        loadStatus.value = 'success'
        return true
      } catch (error) {
        if (requestId !== loadRequestId) return false
        if (error instanceof DOMException && error.name === 'AbortError') return false
        if (error instanceof GoogleApiError && error.code === 'access_denied') {
          movements.value = []
          useAuthStore().expireSession()
          loadStatus.value = 'idle'
          return false
        }
        loadStatus.value = 'error'
        errorMessage.value =
          error instanceof GoogleApiError
            ? error.message
            : 'Riwayat stok gagal dimuat. Silakan coba lagi.'
        return false
      } finally {
        if (requestId === loadRequestId) loadController = null
        pendingLoad = null
      }
    })()

    return pendingLoad
  }

  const create = (input: StockMovementInput): Promise<boolean> => {
    if (pendingMutation) return pendingMutation
    if (!input.productId || !Number.isInteger(input.quantity) || input.quantity <= 0) {
      errorMessage.value = 'Pilih produk dan masukkan jumlah stok lebih dari nol.'
      mutationStatus.value = 'error'
      return Promise.resolve(false)
    }
    if (input.reference.trim().length > 120) {
      errorMessage.value = 'Catatan maksimal 120 karakter.'
      mutationStatus.value = 'error'
      return Promise.resolve(false)
    }
    const product = useProductStore().activeProducts.find((item) => item.id === input.productId)
    if (!product) {
      errorMessage.value = 'Produk tidak ditemukan atau sudah tidak aktif.'
      mutationStatus.value = 'error'
      return Promise.resolve(false)
    }

    const requestId = ++mutationRequestId
    mutationController?.abort()
    mutationController = new AbortController()
    mutationStatus.value = 'loading'
    errorMessage.value = null

    pendingMutation = (async () => {
      try {
        const { accessToken, spreadsheetId, userId } = await context()
        const latest = await getStockMovements(
          accessToken,
          spreadsheetId,
          mutationController?.signal,
        )
        if (input.type === 'OUT' && input.quantity > calculateStock(latest, input.productId)) {
          throw new GoogleApiError('conflict', 'Jumlah stok keluar melebihi stok yang tersedia.')
        }
        await appendStockMovement(
          accessToken,
          spreadsheetId,
          buildStockMovement(input, userId),
          mutationController?.signal,
        )
        if (requestId !== mutationRequestId) return false
        mutationStatus.value = 'success'
        await load()
        return true
      } catch (error) {
        if (requestId !== mutationRequestId) return false
        if (error instanceof DOMException && error.name === 'AbortError') return false
        if (error instanceof GoogleApiError && error.code === 'access_denied') {
          movements.value = []
          useAuthStore().expireSession()
          mutationStatus.value = 'idle'
          return false
        }
        mutationStatus.value = 'error'
        errorMessage.value =
          error instanceof GoogleApiError
            ? error.message
            : 'Transaksi stok gagal disimpan. Silakan coba lagi.'
        return false
      } finally {
        if (requestId === mutationRequestId) mutationController = null
        pendingMutation = null
      }
    })()

    return pendingMutation
  }

  const clearError = () => {
    errorMessage.value = null
    if (mutationStatus.value === 'error') mutationStatus.value = 'idle'
  }

  const reset = () => {
    loadRequestId += 1
    mutationRequestId += 1
    loadController?.abort()
    mutationController?.abort()
    loadController = null
    mutationController = null
    pendingLoad = null
    pendingMutation = null
    movements.value = []
    loadStatus.value = 'idle'
    mutationStatus.value = 'idle'
    errorMessage.value = null
  }

  return {
    clearError,
    create,
    errorMessage,
    load,
    loadStatus,
    movements,
    mutationStatus,
    reset,
    stockByProduct,
    totalStock,
    totalStockIn,
    totalStockOut,
  }
})
