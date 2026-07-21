export type AsyncStatus = 'idle' | 'loading' | 'success' | 'error'

export interface SpreadsheetWorkspace {
  id: string
  name: string
  webViewLink: string | null
}

export interface DriveFileListResponse {
  files?: Array<{
    id?: string
    name?: string
    webViewLink?: string
  }>
}

export interface GoogleSpreadsheetResponse {
  spreadsheetId?: string
  spreadsheetUrl?: string
}
