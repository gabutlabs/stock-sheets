import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const apiMocks = vi.hoisted(() => ({
  appendStockMovement: vi.fn(),
  buildStockMovement: vi.fn(() => ({ id: 'movement-new' })),
  getStockMovements: vi.fn(),
}))

vi.mock('@/api/stock.api', () => apiMocks)
vi.mock('@/stores/auth', () => ({
  useAuthStore: () => ({
    user: { id: 'user-1' },
    authorizeSpreadsheetAccess: vi.fn().mockResolvedValue('token'),
  }),
}))
vi.mock('@/stores/spreadsheet', () => ({
  useSpreadsheetStore: () => ({ workspace: { id: 'spreadsheet-1' } }),
}))
vi.mock('@/stores/product', () => ({
  useProductStore: () => ({
    activeProducts: [{ id: 'product-1', name: 'Kopi' }],
  }),
}))

import { useStockStore } from '@/stores/stock'

const movement = (type: 'IN' | 'OUT', quantity: number) => ({
  id: `${type}-${quantity}`,
  productId: 'product-1',
  type,
  quantity,
  reference: '',
  status: 'COMPLETED' as const,
  idempotencyKey: `key-${type}-${quantity}`,
  createdBy: 'user-1',
  createdAt: '2026-07-19T01:00:00.000Z',
})

describe('stock store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('calculates current stock from completed movements', async () => {
    apiMocks.getStockMovements.mockResolvedValue([movement('IN', 10), movement('OUT', 3)])
    const store = useStockStore()

    await store.load()

    expect(store.stockByProduct.get('product-1')).toBe(7)
    expect(store.totalStock).toBe(7)
    expect(store.totalStockIn).toBe(10)
    expect(store.totalStockOut).toBe(3)
  })

  it('rejects stock out above the available quantity', async () => {
    apiMocks.getStockMovements.mockResolvedValue([movement('IN', 4)])
    const store = useStockStore()

    const succeeded = await store.create({
      productId: 'product-1',
      type: 'OUT',
      quantity: 5,
      reference: '',
    })

    expect(succeeded).toBe(false)
    expect(apiMocks.appendStockMovement).not.toHaveBeenCalled()
    expect(store.errorMessage).toContain('melebihi stok')
  })

  it('appends a valid stock movement and refreshes the ledger', async () => {
    apiMocks.getStockMovements.mockResolvedValueOnce([]).mockResolvedValueOnce([movement('IN', 6)])
    apiMocks.appendStockMovement.mockResolvedValue(undefined)
    const store = useStockStore()

    const succeeded = await store.create({
      productId: 'product-1',
      type: 'IN',
      quantity: 6,
      reference: 'PO-001',
    })

    expect(succeeded).toBe(true)
    expect(apiMocks.appendStockMovement).toHaveBeenCalledWith(
      'token',
      'spreadsheet-1',
      { id: 'movement-new' },
      expect.any(AbortSignal),
    )
    expect(store.movements).toHaveLength(1)
  })
})
