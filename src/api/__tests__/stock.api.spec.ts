import { afterEach, describe, expect, it, vi } from 'vitest'

import { buildStockMovement, getStockMovements } from '@/api/stock.api'

describe('stock api', () => {
  afterEach(() => vi.restoreAllMocks())

  it('maps valid movement rows and ignores invalid rows', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          values: [
            [
              'movement-1',
              'product-1',
              'IN',
              8,
              'PO-001',
              'COMPLETED',
              'key-1',
              'user-1',
              '2026-07-19T01:00:00.000Z',
            ],
            ['invalid', '', 'IN', 0],
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    )

    const movements = await getStockMovements('token', 'spreadsheet-1')

    expect(movements).toHaveLength(1)
    expect(movements[0]).toMatchObject({
      id: 'movement-1',
      productId: 'product-1',
      quantity: 8,
      type: 'IN',
    })
  })

  it('builds an append-only completed movement', () => {
    vi.spyOn(globalThis.crypto, 'randomUUID')
      .mockReturnValueOnce('00000000-0000-4000-8000-000000000001')
      .mockReturnValueOnce('00000000-0000-4000-8000-000000000002')

    const movement = buildStockMovement(
      { productId: 'product-1', type: 'OUT', quantity: 2, reference: ' Dipakai ' },
      'user-1',
    )

    expect(movement).toMatchObject({
      id: '00000000-0000-4000-8000-000000000001',
      idempotencyKey: '00000000-0000-4000-8000-000000000002',
      reference: 'Dipakai',
      status: 'COMPLETED',
      type: 'OUT',
    })
  })
})
