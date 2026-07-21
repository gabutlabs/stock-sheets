import { googleApiRequest, GoogleApiError } from '@/api/google.api'
import { markAppSpreadsheet } from '@/api/drive.api'
import {
  APP_SPREADSHEET,
  GOOGLE_API_URLS,
  METADATA_HEADERS,
  PRODUCT_HEADERS,
  SHEET_NAMES,
  STOCK_MOVEMENT_HEADERS,
  STOCK_SNAPSHOT_HEADERS,
} from '@/constants/google'
import type { GoogleSpreadsheetResponse, SpreadsheetWorkspace } from '@/types/spreadsheet'

const sheetDefinition = (title: string, columnCount: number) => ({
  properties: {
    title,
    gridProperties: { frozenRowCount: 1, rowCount: 1000, columnCount },
  },
})

export const createAppSpreadsheet = async (
  accessToken: string,
  signal?: AbortSignal,
  onCreated?: (spreadsheetId: string) => void,
): Promise<SpreadsheetWorkspace> => {
  const payload = await googleApiRequest<GoogleSpreadsheetResponse>(
    GOOGLE_API_URLS.spreadsheets,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        properties: { title: APP_SPREADSHEET.title },
        sheets: [
          sheetDefinition(SHEET_NAMES.products, PRODUCT_HEADERS.length),
          sheetDefinition(SHEET_NAMES.stockMovements, STOCK_MOVEMENT_HEADERS.length),
          sheetDefinition(SHEET_NAMES.stockSnapshots, STOCK_SNAPSHOT_HEADERS.length),
          sheetDefinition(SHEET_NAMES.appMetadata, METADATA_HEADERS.length),
        ],
      }),
      signal,
    },
  )

  if (!payload.spreadsheetId) {
    throw new GoogleApiError('invalid_response', 'Google gagal membuat spreadsheet yang valid.')
  }

  onCreated?.(payload.spreadsheetId)
  await initializeAppSpreadsheet(accessToken, payload.spreadsheetId, signal)
  return markAppSpreadsheet(accessToken, payload.spreadsheetId, signal)
}

export const initializeAppSpreadsheet = async (
  accessToken: string,
  spreadsheetId: string,
  signal?: AbortSignal,
) => {
  const now = new Date().toISOString()
  await googleApiRequest(
    `${GOOGLE_API_URLS.spreadsheets}/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'RAW',
        data: [
          { range: `${SHEET_NAMES.products}!A1:L1`, values: [[...PRODUCT_HEADERS]] },
          {
            range: `${SHEET_NAMES.stockMovements}!A1:I1`,
            values: [[...STOCK_MOVEMENT_HEADERS]],
          },
          {
            range: `${SHEET_NAMES.stockSnapshots}!A1:C1`,
            values: [[...STOCK_SNAPSHOT_HEADERS]],
          },
          {
            range: `${SHEET_NAMES.appMetadata}!A1:C2`,
            values: [[...METADATA_HEADERS], ['schemaVersion', APP_SPREADSHEET.schemaVersion, now]],
          },
        ],
      }),
      signal,
    },
  )
}
