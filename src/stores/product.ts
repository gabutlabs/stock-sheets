import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import { appendProduct, buildProduct, getProducts, replaceProduct } from '@/api/product.api'
import { GoogleApiError } from '@/api/google.api'
import { useAuthStore } from '@/stores/auth'
import { useSpreadsheetStore } from '@/stores/spreadsheet'
import type { Product, ProductInput } from '@/types/product'
import type { AsyncStatus } from '@/types/spreadsheet'

const validateInput = (input: ProductInput) => {
  if (!input.sku.trim() || !input.name.trim() || !input.unit.trim()) {
    return 'SKU, nama produk, dan satuan wajib diisi.'
  }
  if (!Number.isFinite(input.minimumStock) || input.minimumStock < 0) {
    return 'Stok minimum harus berupa angka nol atau lebih.'
  }
  if (input.sku.trim().length > 64 || input.name.trim().length > 120) {
    return 'SKU atau nama produk terlalu panjang.'
  }
  if (input.unit.trim().length > 24 || input.description.trim().length > 500) {
    return 'Satuan atau deskripsi produk terlalu panjang.'
  }
  return null
}

export const useProductStore = defineStore('product', () => {
  const products = ref<Product[]>([])
  const loadStatus = ref<AsyncStatus>('idle')
  const mutationStatus = ref<AsyncStatus>('idle')
  const errorMessage = ref<string | null>(null)
  const activeProducts = computed(() => products.value.filter((product) => product.active))

  let activeLoadController: AbortController | null = null
  let activeLoadId = 0
  let activeMutationId = 0
  let activeMutationController: AbortController | null = null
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
    const requestId = ++activeLoadId
    activeLoadController?.abort()
    activeLoadController = new AbortController()
    loadStatus.value = 'loading'
    errorMessage.value = null

    pendingLoad = (async () => {
      try {
        const { accessToken, spreadsheetId } = await context()
        const rows = await getProducts(accessToken, spreadsheetId, activeLoadController?.signal)
        if (requestId !== activeLoadId) return false
        products.value = rows.map(({ rowNumber: _, ...product }) => product)
        loadStatus.value = 'success'
        return true
      } catch (error) {
        if (requestId !== activeLoadId) return false
        if (error instanceof DOMException && error.name === 'AbortError') return false
        if (error instanceof GoogleApiError && error.code === 'access_denied') {
          products.value = []
          useAuthStore().expireSession()
          loadStatus.value = 'idle'
          return false
        }
        loadStatus.value = 'error'
        errorMessage.value =
          error instanceof GoogleApiError
            ? error.message
            : 'Produk gagal dimuat. Silakan coba lagi.'
        return false
      } finally {
        if (requestId === activeLoadId) activeLoadController = null
        pendingLoad = null
      }
    })()

    return pendingLoad
  }

  const runMutation = (operation: (signal: AbortSignal) => Promise<void>): Promise<boolean> => {
    if (pendingMutation) return pendingMutation
    const requestId = ++activeMutationId
    activeMutationController?.abort()
    activeMutationController = new AbortController()
    mutationStatus.value = 'loading'
    errorMessage.value = null
    pendingMutation = (async () => {
      try {
        await operation(activeMutationController!.signal)
        if (requestId !== activeMutationId) return false
        mutationStatus.value = 'success'
        await load()
        return true
      } catch (error) {
        if (requestId !== activeMutationId) return false
        if (error instanceof DOMException && error.name === 'AbortError') return false
        if (error instanceof GoogleApiError && error.code === 'access_denied') {
          products.value = []
          useAuthStore().expireSession()
          mutationStatus.value = 'idle'
          return false
        }
        mutationStatus.value = 'error'
        errorMessage.value =
          error instanceof GoogleApiError
            ? error.message
            : 'Perubahan produk gagal disimpan. Silakan coba lagi.'
        return false
      } finally {
        if (requestId === activeMutationId) activeMutationController = null
        pendingMutation = null
      }
    })()
    return pendingMutation
  }

  const create = (input: ProductInput) => {
    const validationError = validateInput(input)
    if (validationError) {
      errorMessage.value = validationError
      mutationStatus.value = 'error'
      return Promise.resolve(false)
    }

    return runMutation(async (signal) => {
      const { accessToken, spreadsheetId, userId } = await context()
      const latest = await getProducts(accessToken, spreadsheetId, signal)
      const normalizedSku = input.sku.trim().toLocaleLowerCase()
      if (
        latest.some(
          (product) => product.active && product.sku.toLocaleLowerCase() === normalizedSku,
        )
      ) {
        throw new GoogleApiError('conflict', 'SKU sudah digunakan oleh produk aktif lain.')
      }
      await appendProduct(accessToken, spreadsheetId, buildProduct(input, userId), signal)
    })
  }

  const update = (productId: string, expectedVersion: number, input: ProductInput) => {
    const validationError = validateInput(input)
    if (validationError) {
      errorMessage.value = validationError
      mutationStatus.value = 'error'
      return Promise.resolve(false)
    }

    return runMutation(async (signal) => {
      const { accessToken, spreadsheetId, userId } = await context()
      const latest = await getProducts(accessToken, spreadsheetId, signal)
      const current = latest.find((product) => product.id === productId)
      if (!current || !current.active)
        throw new GoogleApiError('not_found', 'Produk tidak ditemukan.')
      if (current.version !== expectedVersion) {
        throw new GoogleApiError(
          'conflict',
          'Produk sudah diubah pengguna lain. Muat ulang lalu coba lagi.',
        )
      }
      const normalizedSku = input.sku.trim().toLocaleLowerCase()
      if (
        latest.some(
          (product) =>
            product.id !== productId &&
            product.active &&
            product.sku.toLocaleLowerCase() === normalizedSku,
        )
      ) {
        throw new GoogleApiError('conflict', 'SKU sudah digunakan oleh produk aktif lain.')
      }

      const updated: Product = {
        ...current,
        ...input,
        sku: input.sku.trim(),
        name: input.name.trim(),
        description: input.description.trim(),
        unit: input.unit.trim(),
        version: current.version + 1,
        updatedBy: userId,
        updatedAt: new Date().toISOString(),
      }
      await replaceProduct(accessToken, spreadsheetId, current.rowNumber, updated, signal)
    })
  }

  const remove = (productId: string, expectedVersion: number) =>
    runMutation(async (signal) => {
      const { accessToken, spreadsheetId, userId } = await context()
      const latest = await getProducts(accessToken, spreadsheetId, signal)
      const current = latest.find((product) => product.id === productId)
      if (!current || !current.active)
        throw new GoogleApiError('not_found', 'Produk tidak ditemukan.')
      if (current.version !== expectedVersion) {
        throw new GoogleApiError(
          'conflict',
          'Produk sudah diubah pengguna lain. Muat ulang lalu coba lagi.',
        )
      }
      await replaceProduct(
        accessToken,
        spreadsheetId,
        current.rowNumber,
        {
          ...current,
          active: false,
          version: current.version + 1,
          updatedBy: userId,
          updatedAt: new Date().toISOString(),
        },
        signal,
      )
    })

  const clearError = () => {
    errorMessage.value = null
    if (mutationStatus.value === 'error') mutationStatus.value = 'idle'
  }

  const reset = () => {
    activeLoadId += 1
    activeLoadController?.abort()
    activeLoadController = null
    activeMutationId += 1
    activeMutationController?.abort()
    activeMutationController = null
    pendingLoad = null
    pendingMutation = null
    products.value = []
    loadStatus.value = 'idle'
    mutationStatus.value = 'idle'
    errorMessage.value = null
  }

  return {
    activeProducts,
    clearError,
    create,
    errorMessage,
    load,
    loadStatus,
    mutationStatus,
    products,
    remove,
    reset,
    update,
  }
})
