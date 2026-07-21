export const GOOGLE_API_URLS = {
  driveFiles: 'https://www.googleapis.com/drive/v3/files',
  spreadsheets: 'https://sheets.googleapis.com/v4/spreadsheets',
} as const

export const GOOGLE_API_ORIGINS = new Set([
  'https://www.googleapis.com',
  'https://sheets.googleapis.com',
])

export const APP_SPREADSHEET = {
  title: 'Inventori Stock Sheets',
  markerKey: 'stockSheetsWorkspace',
  markerValue: 'v1',
  schemaVersion: '1',
} as const

export const SHEET_NAMES = {
  products: 'Products',
  stockMovements: 'StockMovements',
  stockSnapshots: 'StockSnapshots',
  appMetadata: 'AppMetadata',
} as const

export const PRODUCT_HEADERS = [
  'id',
  'sku',
  'name',
  'description',
  'unit',
  'minimumStock',
  'active',
  'version',
  'createdBy',
  'updatedBy',
  'createdAt',
  'updatedAt',
] as const

export const STOCK_MOVEMENT_HEADERS = [
  'id',
  'productId',
  'type',
  'quantity',
  'reference',
  'status',
  'idempotencyKey',
  'createdBy',
  'createdAt',
] as const

export const STOCK_SNAPSHOT_HEADERS = ['productId', 'quantity', 'calculatedAt'] as const

export const METADATA_HEADERS = ['key', 'value', 'updatedAt'] as const
