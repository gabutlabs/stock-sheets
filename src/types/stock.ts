export type StockMovementType = 'IN' | 'OUT'
export type StockMovementStatus = 'COMPLETED' | 'CANCELLED'

export interface StockMovement {
  id: string
  productId: string
  type: StockMovementType
  quantity: number
  reference: string
  status: StockMovementStatus
  idempotencyKey: string
  createdBy: string
  createdAt: string
}

export interface StockMovementInput {
  productId: string
  type: StockMovementType
  quantity: number
  reference: string
}
