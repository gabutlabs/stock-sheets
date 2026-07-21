import { GOOGLE_AUTH_URLS, GOOGLE_AUTH_URL_WHITELIST, GOOGLE_LOGIN_SCOPES } from '@/constants/auth'
import type {
  AuthErrorCode,
  AuthUser,
  GoogleAuthorizationResult,
  GoogleAuthResult,
} from '@/types/auth'
import type { GoogleIdentityServices } from '@/types/google-identity'

export class AuthApiError extends Error {
  constructor(
    public readonly code: AuthErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'AuthApiError'
  }
}

let identityServicesPromise: Promise<void> | null = null

const getGoogleIdentityServices = () =>
  (window as Window & { google?: GoogleIdentityServices }).google

const assertWhitelistedUrl = (url: string) => {
  if (!GOOGLE_AUTH_URL_WHITELIST.has(url)) {
    throw new AuthApiError('configuration_error', 'URL layanan autentikasi tidak diizinkan.')
  }
}

const createAbortError = () => new DOMException('Permintaan dibatalkan.', 'AbortError')

const loadGoogleIdentityServices = async (signal?: AbortSignal) => {
  if (signal?.aborted) throw createAbortError()
  if (getGoogleIdentityServices()?.accounts.oauth2) return

  assertWhitelistedUrl(GOOGLE_AUTH_URLS.identityServicesScript)

  identityServicesPromise ??= new Promise<void>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[data-google-identity-services]',
    )

    const handleLoad = () => {
      if (getGoogleIdentityServices()?.accounts.oauth2) {
        resolve()
        return
      }

      identityServicesPromise = null
      reject(
        new AuthApiError(
          'google_unavailable',
          'Layanan login Google belum dapat digunakan. Silakan coba lagi.',
        ),
      )
    }

    const handleError = () => {
      identityServicesPromise = null
      reject(
        new AuthApiError(
          'google_unavailable',
          'Layanan login Google gagal dimuat. Periksa koneksi Anda lalu coba lagi.',
        ),
      )
    }

    if (existingScript) {
      existingScript.addEventListener('load', handleLoad, { once: true })
      existingScript.addEventListener('error', handleError, { once: true })
      return
    }

    const script = document.createElement('script')
    script.src = GOOGLE_AUTH_URLS.identityServicesScript
    script.async = true
    script.dataset.googleIdentityServices = 'true'
    script.addEventListener('load', handleLoad, { once: true })
    script.addEventListener('error', handleError, { once: true })
    document.head.append(script)
  })

  await identityServicesPromise
  if (signal?.aborted) throw createAbortError()
}

const requestGoogleAccessToken = async (
  clientId: string,
  scopes: readonly string[],
  prompt: '' | 'none' | 'consent' | 'select_account',
  signal?: AbortSignal,
): Promise<GoogleAuthorizationResult> => {
  await loadGoogleIdentityServices(signal)

  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(createAbortError())
      return
    }

    const oauth2 = getGoogleIdentityServices()?.accounts.oauth2
    if (!oauth2) {
      reject(
        new AuthApiError(
          'google_unavailable',
          'Layanan login Google belum dapat digunakan. Silakan coba lagi.',
        ),
      )
      return
    }

    let settled = false
    const finish = (callback: () => void) => {
      if (settled) return
      settled = true
      signal?.removeEventListener('abort', handleAbort)
      callback()
    }
    const handleAbort = () => finish(() => reject(createAbortError()))

    signal?.addEventListener('abort', handleAbort, { once: true })

    const tokenClient = oauth2.initTokenClient({
      client_id: clientId,
      scope: scopes.join(' '),
      callback: (response) => {
        if (response.error) {
          const code = response.error === 'access_denied' ? 'access_denied' : 'unknown_error'
          finish(() =>
            reject(
              new AuthApiError(
                code,
                code === 'access_denied'
                  ? 'Izin login Google tidak diberikan.'
                  : 'Login Google tidak berhasil. Silakan coba lagi.',
              ),
            ),
          )
          return
        }

        if (!response.access_token) {
          finish(() =>
            reject(
              new AuthApiError(
                'invalid_response',
                'Google memberikan respons login yang tidak valid.',
              ),
            ),
          )
          return
        }

        if (!oauth2.hasGrantedAllScopes(response, ...scopes)) {
          finish(() =>
            reject(
              new AuthApiError('access_denied', 'Semua izin yang dibutuhkan belum diberikan.'),
            ),
          )
          return
        }

        finish(() =>
          resolve({
            accessToken: response.access_token!,
            expiresAt: Date.now() + (response.expires_in ?? 3600) * 1000,
            grantedScopes: response.scope?.split(' ').filter(Boolean) ?? [...scopes],
          }),
        )
      },
      error_callback: (error) => {
        const isClosed = error.type === 'popup_closed'
        finish(() =>
          reject(
            new AuthApiError(
              isClosed ? 'popup_closed' : 'google_unavailable',
              isClosed
                ? 'Jendela login Google ditutup sebelum proses selesai.'
                : 'Jendela login Google tidak dapat dibuka. Izinkan pop-up lalu coba lagi.',
            ),
          ),
        )
      },
    })

    tokenClient.requestAccessToken({ prompt })
  })
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const readRequiredString = (value: Record<string, unknown>, key: string) => {
  const field = value[key]
  return typeof field === 'string' && field.trim() ? field.trim() : null
}

const fetchGoogleUser = async (accessToken: string, signal?: AbortSignal): Promise<AuthUser> => {
  assertWhitelistedUrl(GOOGLE_AUTH_URLS.userInfo)

  let response: Response
  try {
    response = await fetch(GOOGLE_AUTH_URLS.userInfo, {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new AuthApiError(
      'network_error',
      'Profil Google tidak dapat dimuat. Periksa koneksi Anda lalu coba lagi.',
    )
  }

  if (!response.ok) {
    throw new AuthApiError('invalid_response', 'Profil Google tidak dapat diverifikasi.')
  }

  const payload: unknown = await response.json()
  if (!isRecord(payload)) {
    throw new AuthApiError('invalid_response', 'Google memberikan data profil yang tidak valid.')
  }

  const id = readRequiredString(payload, 'sub')
  const name = readRequiredString(payload, 'name')
  const email = readRequiredString(payload, 'email')
  if (!id || !name || !email) {
    throw new AuthApiError('invalid_response', 'Data profil Google belum lengkap.')
  }

  return { id, name, email }
}

export const authenticateWithGoogle = async (
  clientId: string,
  signal?: AbortSignal,
): Promise<GoogleAuthResult> => authenticateWithGoogleScopes(clientId, GOOGLE_LOGIN_SCOPES, signal)

export const authenticateWithGoogleScopes = async (
  clientId: string,
  scopes: readonly string[],
  signal?: AbortSignal,
): Promise<GoogleAuthResult> => {
  const authorization = await requestGoogleAccessToken(clientId, scopes, 'select_account', signal)

  try {
    const user = await fetchGoogleUser(authorization.accessToken, signal)
    return {
      ...authorization,
      user,
    }
  } catch (error) {
    await revokeGoogleAccessToken(authorization.accessToken)
    throw error
  }
}

export const authorizeGoogleScopes = async (
  clientId: string,
  scopes: readonly string[],
  signal?: AbortSignal,
): Promise<GoogleAuthorizationResult> => requestGoogleAccessToken(clientId, scopes, '', signal)

export const revokeGoogleAccessToken = async (accessToken: string): Promise<void> => {
  const oauth2 = getGoogleIdentityServices()?.accounts.oauth2
  if (!oauth2 || !accessToken) return

  await new Promise<void>((resolve) => {
    const timeoutId = window.setTimeout(resolve, 2_000)
    oauth2.revoke(accessToken, () => {
      window.clearTimeout(timeoutId)
      resolve()
    })
  })
}
