import { GOOGLE_API_ORIGINS } from '@/constants/google'

export type GoogleApiErrorCode =
  | 'access_denied'
  | 'conflict'
  | 'invalid_response'
  | 'network_error'
  | 'not_found'
  | 'unknown_error'

export class GoogleApiError extends Error {
  constructor(
    public readonly code: GoogleApiErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'GoogleApiError'
  }
}

const assertAllowedGoogleUrl = (url: string) => {
  let parsedUrl: URL
  try {
    parsedUrl = new URL(url)
  } catch {
    throw new GoogleApiError('unknown_error', 'URL Google API tidak valid.')
  }

  if (!GOOGLE_API_ORIGINS.has(parsedUrl.origin) || parsedUrl.protocol !== 'https:') {
    throw new GoogleApiError('unknown_error', 'URL Google API tidak diizinkan.')
  }
}

const safeErrorMessage = (status: number) => {
  if (status === 401 || status === 403) {
    return 'Izin Google Spreadsheet tidak tersedia. Hubungkan ulang akun Google Anda.'
  }
  if (status === 404) return 'Spreadsheet atau data yang diminta tidak ditemukan.'
  if (status === 409 || status === 412) {
    return 'Data sudah berubah. Muat ulang data sebelum mencoba kembali.'
  }
  if (status === 429) return 'Google API sedang membatasi permintaan. Silakan coba lagi sebentar.'
  return 'Google Spreadsheet belum dapat diakses. Silakan coba lagi.'
}

export const googleApiRequest = async <T>(
  url: string,
  accessToken: string,
  init: RequestInit = {},
): Promise<T> => {
  assertAllowedGoogleUrl(url)

  let response: Response
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...init.headers,
      },
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new GoogleApiError(
      'network_error',
      'Google Spreadsheet tidak dapat dijangkau. Periksa koneksi Anda lalu coba lagi.',
    )
  }

  if (!response.ok) {
    const code: GoogleApiErrorCode =
      response.status === 401 || response.status === 403
        ? 'access_denied'
        : response.status === 404
          ? 'not_found'
          : response.status === 409 || response.status === 412
            ? 'conflict'
            : 'unknown_error'
    throw new GoogleApiError(code, safeErrorMessage(response.status))
  }

  if (response.status === 204) return undefined as T

  try {
    return (await response.json()) as T
  } catch {
    throw new GoogleApiError('invalid_response', 'Google memberikan respons yang tidak valid.')
  }
}

export const encodeSheetRange = (sheetName: string, range: string) =>
  encodeURIComponent(`'${sheetName.split("'").join("''")}'!${range}`)
