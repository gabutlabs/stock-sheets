import { afterEach, describe, expect, it, vi } from 'vitest'

import { buildProduct, getProducts } from '@/api/product.api'

describe('product api', () => {
  afterEach(() => vi.restoreAllMocks())

  it('maps valid spreadsheet rows and ignores empty rows', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          values: [
            [
              'product-1',
              'SKU-1',
              'Kopi',
              'Arabika',
              'pack',
              4,
              true,
              2,
              'user-1',
              'user-2',
              '2026-01-01T00:00:00.000Z',
              '2026-01-02T00:00:00.000Z',
            ],
            [],
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    )

    const products = await getProducts('token', 'spreadsheet-1')

    expect(products).toHaveLength(1)
    expect(products[0]).toMatchObject({
      id: 'product-1',
      minimumStock: 4,
      rowNumber: 2,
      version: 2,
    })
    expect(fetch).toHaveBeenCalledOnce()
  })

  it('builds a trimmed product with stable audit fields', () => {
    vi.spyOn(globalThis.crypto, 'randomUUID').mockReturnValue(
      '00000000-0000-4000-8000-000000000001',
    )

    const product = buildProduct(
      { sku: ' SKU-1 ', name: ' Kopi ', description: ' Arabika ', unit: ' pack ', minimumStock: 3 },
      'user-1',
    )

    expect(product).toMatchObject({
      id: '00000000-0000-4000-8000-000000000001',
      sku: 'SKU-1',
      name: 'Kopi',
      active: true,
      version: 1,
      createdBy: 'user-1',
      updatedBy: 'user-1',
    })
  })
})
