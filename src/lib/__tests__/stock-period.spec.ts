import { describe, expect, it } from 'vitest'

import { filterStockMovementsByRange, getStockPeriodRange } from '@/lib/stock-period'
import type { StockMovement } from '@/types/stock'

const movement = (id: string, createdAt: string): StockMovement => ({
  id,
  productId: 'product-1',
  type: 'IN',
  quantity: 1,
  reference: '',
  status: 'COMPLETED',
  idempotencyKey: `key-${id}`,
  createdBy: 'user-1',
  createdAt,
})

describe('stock period filter', () => {
  const now = new Date('2026-07-19T12:00:00')

  it('uses Monday as the beginning of the current week', () => {
    const range = getStockPeriodRange('week', '', '', now)

    expect(range?.start.getDay()).toBe(1)
    expect(range?.start.getDate()).toBe(13)
  })

  it('includes the complete custom start and end dates', () => {
    const range = getStockPeriodRange('custom', '2026-07-10', '2026-07-12', now)
    const result = filterStockMovementsByRange(
      [
        movement('before', '2026-07-09T23:59:59'),
        movement('start', '2026-07-10T00:00:00'),
        movement('end', '2026-07-12T23:59:59'),
        movement('after', '2026-07-13T00:00:00'),
      ],
      range,
    )

    expect(result.map((item) => item.id)).toEqual(['start', 'end'])
  })

  it('rejects an inverted custom range', () => {
    expect(getStockPeriodRange('custom', '2026-07-12', '2026-07-10', now)).toBeNull()
  })
})
