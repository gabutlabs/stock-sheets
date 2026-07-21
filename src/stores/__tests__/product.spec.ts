import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const apiMocks = vi.hoisted(() => ({
  appendProduct: vi.fn(),
  buildProduct: vi.fn(() => ({ id: 'new-product' })),
  getProducts: vi.fn(),
  replaceProduct: vi.fn(),
}))

vi.mock('@/api/product.api', () => apiMocks)
vi.mock('@/stores/auth', () => ({
  useAuthStore: () => ({
    user: { id: 'user-1' },
    authorizeSpreadsheetAccess: vi.fn().mockResolvedValue('token'),
  }),
}))
vi.mock('@/stores/spreadsheet', () => ({
  useSpreadsheetStore: () => ({ workspace: { id: 'spreadsheet-1' } }),
}))

import { useProductStore } from '@/stores/product'

const productRow = {
  id: 'product-1',
  sku: 'SKU-1',
  name: 'Kopi',
  description: '',
  unit: 'pack',
  minimumStock: 2,
  active: true,
  version: 1,
  createdBy: 'user-1',
  updatedBy: 'user-1',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  rowNumber: 2,
}

describe('product store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('prevents duplicate active SKUs before appending', async () => {
    apiMocks.getProducts.mockResolvedValue([productRow])
    const store = useProductStore()

    const succeeded = await store.create({
      sku: 'sku-1',
      name: 'Produk lain',
      description: '',
      unit: 'pcs',
      minimumStock: 0,
    })

    expect(succeeded).toBe(false)
    expect(apiMocks.appendProduct).not.toHaveBeenCalled()
    expect(store.errorMessage).toContain('SKU sudah digunakan')
  })

  it('soft deletes a product and increments its version', async () => {
    apiMocks.getProducts.mockResolvedValue([productRow])
    apiMocks.replaceProduct.mockResolvedValue(undefined)
    const store = useProductStore()

    const succeeded = await store.remove('product-1', 1)

    expect(succeeded).toBe(true)
    expect(apiMocks.replaceProduct).toHaveBeenCalledWith(
      'token',
      'spreadsheet-1',
      2,
      expect.objectContaining({ active: false, version: 2, updatedBy: 'user-1' }),
      expect.any(AbortSignal),
    )
  })
})
