import { encodeSheetRange, googleApiRequest, GoogleApiError } from '@/api/google.api'
import { GOOGLE_API_URLS, PRODUCT_HEADERS, SHEET_NAMES } from '@/constants/google'
import type { Product, ProductInput, ProductRow } from '@/types/product'

interface ValueRangeResponse {
  values?: unknown[][]
}

const productsUrl = (spreadsheetId: string, suffix: string) =>
  `${GOOGLE_API_URLS.spreadsheets}/${encodeURIComponent(spreadsheetId)}/values/${suffix}`

const readString = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

const parseProductRow = (row: unknown[], index: number): ProductRow | null => {
  const id = readString(row[0])
  const sku = readString(row[1])
  const name = readString(row[2])
  if (!id || !sku || !name) return null

  const minimumStock = Number(row[5])
  const version = Number(row[7])
  return {
    id,
    sku,
    name,
    description: readString(row[3]),
    unit: readString(row[4]) || 'pcs',
    minimumStock: Number.isFinite(minimumStock) && minimumStock >= 0 ? minimumStock : 0,
    active: String(row[6]).toLowerCase() !== 'false',
    version: Number.isInteger(version) && version > 0 ? version : 1,
    createdBy: readString(row[8]),
    updatedBy: readString(row[9]),
    createdAt: readString(row[10]),
    updatedAt: readString(row[11]),
    rowNumber: index + 2,
  }
}

const toValues = (product: Product) => [
  product.id,
  product.sku,
  product.name,
  product.description,
  product.unit,
  product.minimumStock,
  product.active,
  product.version,
  product.createdBy,
  product.updatedBy,
  product.createdAt,
  product.updatedAt,
]

export const getProducts = async (
  accessToken: string,
  spreadsheetId: string,
  signal?: AbortSignal,
): Promise<ProductRow[]> => {
  const range = encodeSheetRange(
    SHEET_NAMES.products,
    `A2:${String.fromCharCode(64 + PRODUCT_HEADERS.length)}`,
  )
  const payload = await googleApiRequest<ValueRangeResponse>(
    productsUrl(spreadsheetId, range),
    accessToken,
    { signal },
  )

  return (payload.values ?? [])
    .map((row, index) => parseProductRow(row, index))
    .filter((product): product is ProductRow => product !== null)
}

export const appendProduct = async (
  accessToken: string,
  spreadsheetId: string,
  product: Product,
  signal?: AbortSignal,
) => {
  const range = encodeSheetRange(SHEET_NAMES.products, 'A:L')
  const params = new URLSearchParams({ valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS' })
  await googleApiRequest(
    `${productsUrl(spreadsheetId, `${range}:append`)}?${params.toString()}`,
    accessToken,
    { method: 'POST', body: JSON.stringify({ values: [toValues(product)] }), signal },
  )
}

export const replaceProduct = async (
  accessToken: string,
  spreadsheetId: string,
  rowNumber: number,
  product: Product,
  signal?: AbortSignal,
) => {
  if (!Number.isInteger(rowNumber) || rowNumber < 2) {
    throw new GoogleApiError('invalid_response', 'Posisi data produk tidak valid.')
  }
  const range = encodeSheetRange(SHEET_NAMES.products, `A${rowNumber}:L${rowNumber}`)
  const params = new URLSearchParams({ valueInputOption: 'RAW' })
  await googleApiRequest(`${productsUrl(spreadsheetId, range)}?${params.toString()}`, accessToken, {
    method: 'PUT',
    body: JSON.stringify({ values: [toValues(product)] }),
    signal,
  })
}

export const buildProduct = (input: ProductInput, userId: string): Product => {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    sku: input.sku.trim(),
    name: input.name.trim(),
    description: input.description.trim(),
    unit: input.unit.trim(),
    minimumStock: input.minimumStock,
    active: true,
    version: 1,
    createdBy: userId,
    updatedBy: userId,
    createdAt: now,
    updatedAt: now,
  }
}
