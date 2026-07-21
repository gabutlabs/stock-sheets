import { encodeSheetRange, googleApiRequest } from '@/api/google.api'
import { GOOGLE_API_URLS, SHEET_NAMES, STOCK_MOVEMENT_HEADERS } from '@/constants/google'
import type {
  StockMovement,
  StockMovementInput,
  StockMovementStatus,
  StockMovementType,
} from '@/types/stock'

interface ValueRangeResponse {
  values?: unknown[][]
}

const stockUrl = (spreadsheetId: string, suffix: string) =>
  `${GOOGLE_API_URLS.spreadsheets}/${encodeURIComponent(spreadsheetId)}/values/${suffix}`

const readString = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

const parseMovementRow = (row: unknown[]): StockMovement | null => {
  const id = readString(row[0])
  const productId = readString(row[1])
  const type = readString(row[2]) as StockMovementType
  const quantity = Number(row[3])
  const status = readString(row[5]) as StockMovementStatus

  if (
    !id ||
    !productId ||
    !['IN', 'OUT'].includes(type) ||
    !Number.isFinite(quantity) ||
    quantity <= 0 ||
    !['COMPLETED', 'CANCELLED'].includes(status)
  ) {
    return null
  }

  return {
    id,
    productId,
    type,
    quantity,
    reference: readString(row[4]),
    status,
    idempotencyKey: readString(row[6]),
    createdBy: readString(row[7]),
    createdAt: readString(row[8]),
  }
}

const toValues = (movement: StockMovement) => [
  movement.id,
  movement.productId,
  movement.type,
  movement.quantity,
  movement.reference,
  movement.status,
  movement.idempotencyKey,
  movement.createdBy,
  movement.createdAt,
]

export const getStockMovements = async (
  accessToken: string,
  spreadsheetId: string,
  signal?: AbortSignal,
): Promise<StockMovement[]> => {
  const lastColumn = String.fromCharCode(64 + STOCK_MOVEMENT_HEADERS.length)
  const range = encodeSheetRange(SHEET_NAMES.stockMovements, `A2:${lastColumn}`)
  const payload = await googleApiRequest<ValueRangeResponse>(
    stockUrl(spreadsheetId, range),
    accessToken,
    { signal },
  )

  return (payload.values ?? [])
    .map(parseMovementRow)
    .filter((movement): movement is StockMovement => movement !== null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export const appendStockMovement = async (
  accessToken: string,
  spreadsheetId: string,
  movement: StockMovement,
  signal?: AbortSignal,
) => {
  const range = encodeSheetRange(SHEET_NAMES.stockMovements, 'A:I')
  const params = new URLSearchParams({ valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS' })
  await googleApiRequest(
    `${stockUrl(spreadsheetId, `${range}:append`)}?${params.toString()}`,
    accessToken,
    { method: 'POST', body: JSON.stringify({ values: [toValues(movement)] }), signal },
  )
}

export const buildStockMovement = (input: StockMovementInput, userId: string): StockMovement => ({
  id: crypto.randomUUID(),
  productId: input.productId,
  type: input.type,
  quantity: input.quantity,
  reference: input.reference.trim(),
  status: 'COMPLETED',
  idempotencyKey: crypto.randomUUID(),
  createdBy: userId,
  createdAt: new Date().toISOString(),
})
