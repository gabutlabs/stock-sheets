import { googleApiRequest, GoogleApiError } from '@/api/google.api'
import { APP_SPREADSHEET, GOOGLE_API_URLS } from '@/constants/google'
import type { DriveFileListResponse, SpreadsheetWorkspace } from '@/types/spreadsheet'

const SPREADSHEET_MIME_TYPE = 'application/vnd.google-apps.spreadsheet'

const toWorkspace = (file: NonNullable<DriveFileListResponse['files']>[number]) => {
  if (!file.id || !file.name) {
    throw new GoogleApiError(
      'invalid_response',
      'Google Drive memberikan data file yang tidak valid.',
    )
  }

  return {
    id: file.id,
    name: file.name,
    webViewLink: file.webViewLink ?? null,
  } satisfies SpreadsheetWorkspace
}

export const findAppSpreadsheet = async (
  accessToken: string,
  signal?: AbortSignal,
): Promise<SpreadsheetWorkspace | null> => {
  const query = [
    `mimeType = '${SPREADSHEET_MIME_TYPE}'`,
    `appProperties has { key='${APP_SPREADSHEET.markerKey}' and value='${APP_SPREADSHEET.markerValue}' }`,
    'trashed = false',
  ].join(' and ')
  const params = new URLSearchParams({
    q: query,
    fields: 'files(id,name,webViewLink)',
    orderBy: 'createdTime',
    pageSize: '2',
    spaces: 'drive',
  })
  const payload = await googleApiRequest<DriveFileListResponse>(
    `${GOOGLE_API_URLS.driveFiles}?${params.toString()}`,
    accessToken,
    { signal },
  )
  const files = payload.files ?? []
  if (files.length === 0) return null

  return toWorkspace(files[0]!)
}

export const markAppSpreadsheet = async (
  accessToken: string,
  spreadsheetId: string,
  signal?: AbortSignal,
): Promise<SpreadsheetWorkspace> => {
  const params = new URLSearchParams({ fields: 'id,name,webViewLink' })
  const payload = await googleApiRequest<NonNullable<DriveFileListResponse['files']>[number]>(
    `${GOOGLE_API_URLS.driveFiles}/${encodeURIComponent(spreadsheetId)}?${params.toString()}`,
    accessToken,
    {
      method: 'PATCH',
      body: JSON.stringify({
        appProperties: { [APP_SPREADSHEET.markerKey]: APP_SPREADSHEET.markerValue },
      }),
      signal,
    },
  )

  return toWorkspace(payload)
}
