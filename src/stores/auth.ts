import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import {
  AuthApiError,
  authenticateWithGoogle,
  authenticateWithGoogleScopes,
  authorizeGoogleScopes,
  revokeGoogleAccessToken,
} from '@/api/auth.api'
import { getGoogleClientId, GOOGLE_LOGIN_SCOPES, GOOGLE_SPREADSHEET_SCOPES } from '@/constants/auth'
import {
  clearStoredSession,
  clearStoredToken,
  readStoredProfile,
  readStoredToken,
  writeStoredProfile,
  writeStoredToken,
} from '@/lib/session-storage'
import type { AuthStatus, AuthUser, GoogleAuthResult, ReconnectResult } from '@/types/auth'

const EXPIRY_SAFETY_WINDOW_MS = 30_000
const AUTH_CHANNEL_NAME = 'stock-sheets.auth.v1'

let accessToken: string | null = null
let grantedScopes = new Set<string>()

type AuthChannelMessage = { type: 'expired' | 'logout' | 'account-changed' }

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser | null>(null)
  const status = ref<AuthStatus>('idle')
  const errorMessage = ref<string | null>(null)
  const expiresAt = ref<number | null>(null)
  const isAuthenticated = computed(
    () =>
      status.value === 'authenticated' &&
      user.value !== null &&
      accessToken !== null &&
      expiresAt.value !== null &&
      expiresAt.value > Date.now(),
  )
  const hasSession = computed(
    () =>
      user.value !== null &&
      (status.value === 'authenticated' ||
        status.value === 'authenticating' ||
        status.value === 'expired'),
  )

  let activeController: AbortController | null = null
  let authorizationController: AbortController | null = null
  let activeRequestId = 0
  let expiryTimerId: ReturnType<typeof setTimeout> | null = null
  let pendingLogin: Promise<boolean> | null = null
  let pendingReconnect: Promise<ReconnectResult> | null = null
  let pendingSpreadsheetAuthorization: Promise<string> | null = null
  let hydrated = false

  const authChannel =
    typeof BroadcastChannel === 'function' ? new BroadcastChannel(AUTH_CHANNEL_NAME) : null

  const broadcast = (message: AuthChannelMessage) => authChannel?.postMessage(message)

  const clearExpiryTimer = () => {
    if (expiryTimerId === null) return
    clearTimeout(expiryTimerId)
    expiryTimerId = null
  }

  const cancelRequests = () => {
    activeRequestId += 1
    activeController?.abort()
    activeController = null
    authorizationController?.abort()
    authorizationController = null
    pendingLogin = null
    pendingReconnect = null
    pendingSpreadsheetAuthorization = null
  }

  const scheduleExpiry = (expiration: number) => {
    clearExpiryTimer()
    expiryTimerId = setTimeout(() => expireSession(), Math.max(0, expiration - Date.now()))
  }

  const persistAuthenticatedSession = (result: GoogleAuthResult) => {
    accessToken = result.accessToken
    grantedScopes = new Set(result.grantedScopes)
    expiresAt.value = result.expiresAt
    user.value = result.user
    status.value = 'authenticated'
    errorMessage.value = null
    writeStoredProfile(result.user)
    writeStoredToken({
      accessToken: result.accessToken,
      expiresAt: result.expiresAt,
      grantedScopes: result.grantedScopes,
    })
    scheduleExpiry(result.expiresAt)
  }

  const hydrateSession = () => {
    if (hydrated) return
    hydrated = true
    const storedProfile = readStoredProfile()
    const storedToken = readStoredToken()
    user.value = storedProfile

    if (
      storedProfile &&
      storedToken &&
      storedToken.expiresAt > Date.now() + EXPIRY_SAFETY_WINDOW_MS
    ) {
      accessToken = storedToken.accessToken
      grantedScopes = new Set(storedToken.grantedScopes)
      expiresAt.value = storedToken.expiresAt
      status.value = 'authenticated'
      scheduleExpiry(storedToken.expiresAt)
      return
    }

    clearStoredToken()
    accessToken = null
    grantedScopes = new Set()
    expiresAt.value = null
    status.value = storedProfile ? 'expired' : 'idle'
  }

  const expireSession = (notifyOtherTabs = true) => {
    cancelRequests()
    clearExpiryTimer()
    clearStoredToken()
    accessToken = null
    grantedScopes = new Set()
    expiresAt.value = null
    errorMessage.value = null
    status.value = user.value ? 'expired' : 'idle'
    if (notifyOtherTabs) broadcast({ type: 'expired' })
  }

  const clearError = () => {
    errorMessage.value = null
    if (status.value === 'error') status.value = user.value ? 'expired' : 'idle'
  }

  const login = (): Promise<boolean> => {
    if (pendingLogin) return pendingLogin

    const clientId = getGoogleClientId()
    if (!clientId) {
      status.value = 'error'
      errorMessage.value =
        'Google OAuth belum dikonfigurasi. Tambahkan VITE_GOOGLE_CLIENT_ID sesuai .env.example.'
      return Promise.resolve(false)
    }

    const requestId = ++activeRequestId
    activeController?.abort()
    activeController = new AbortController()
    status.value = 'authenticating'
    errorMessage.value = null

    pendingLogin = (async () => {
      try {
        const result = await authenticateWithGoogle(clientId, activeController?.signal)
        if (requestId !== activeRequestId) return false
        persistAuthenticatedSession(result)
        return true
      } catch (error) {
        if (requestId !== activeRequestId) return false
        if (error instanceof DOMException && error.name === 'AbortError') {
          status.value = user.value ? 'expired' : 'idle'
          return false
        }
        status.value = 'error'
        errorMessage.value =
          error instanceof AuthApiError
            ? error.message
            : 'Terjadi kesalahan saat login. Silakan coba lagi.'
        return false
      } finally {
        if (requestId === activeRequestId) activeController = null
        pendingLogin = null
      }
    })()

    return pendingLogin
  }

  const reconnect = (): Promise<ReconnectResult> => {
    if (pendingReconnect) return pendingReconnect
    const clientId = getGoogleClientId()
    if (!clientId) {
      errorMessage.value = 'Google OAuth belum dikonfigurasi.'
      return Promise.resolve(null)
    }

    const previousUserId = user.value?.id ?? null
    const requestId = ++activeRequestId
    activeController?.abort()
    activeController = new AbortController()
    status.value = 'authenticating'
    errorMessage.value = null
    const scopes = [...new Set([...GOOGLE_LOGIN_SCOPES, ...GOOGLE_SPREADSHEET_SCOPES])]

    pendingReconnect = (async () => {
      try {
        const result = await authenticateWithGoogleScopes(
          clientId,
          scopes,
          activeController?.signal,
        )
        if (requestId !== activeRequestId) return null
        const accountChanged = previousUserId !== null && previousUserId !== result.user.id
        persistAuthenticatedSession(result)
        if (accountChanged) broadcast({ type: 'account-changed' })
        return accountChanged ? 'account-changed' : 'same-account'
      } catch (error) {
        if (requestId !== activeRequestId) return null
        status.value = 'expired'
        errorMessage.value =
          error instanceof AuthApiError
            ? error.message
            : 'Sesi Google belum dapat dihubungkan kembali.'
        return null
      } finally {
        if (requestId === activeRequestId) activeController = null
        pendingReconnect = null
      }
    })()

    return pendingReconnect
  }

  const authorizeSpreadsheetAccess = (): Promise<string> => {
    if (!isAuthenticated.value || !user.value) {
      return Promise.reject(
        new AuthApiError(
          'access_denied',
          'Silakan hubungkan kembali sesi Google sebelum mengakses spreadsheet.',
        ),
      )
    }

    if (
      accessToken &&
      expiresAt.value &&
      expiresAt.value > Date.now() + EXPIRY_SAFETY_WINDOW_MS &&
      GOOGLE_SPREADSHEET_SCOPES.every((scope) => grantedScopes.has(scope))
    ) {
      return Promise.resolve(accessToken)
    }

    if (pendingSpreadsheetAuthorization) return pendingSpreadsheetAuthorization
    const clientId = getGoogleClientId()
    if (!clientId) {
      return Promise.reject(
        new AuthApiError('configuration_error', 'Google OAuth belum dikonfigurasi.'),
      )
    }

    authorizationController?.abort()
    authorizationController = new AbortController()
    pendingSpreadsheetAuthorization = (async () => {
      try {
        const result = await authorizeGoogleScopes(
          clientId,
          GOOGLE_SPREADSHEET_SCOPES,
          authorizationController?.signal,
        )
        accessToken = result.accessToken
        grantedScopes = new Set(result.grantedScopes)
        expiresAt.value = result.expiresAt
        writeStoredToken(result)
        scheduleExpiry(result.expiresAt)
        return result.accessToken
      } finally {
        authorizationController = null
        pendingSpreadsheetAuthorization = null
      }
    })()

    return pendingSpreadsheetAuthorization
  }

  const logout = async (notifyOtherTabs = true) => {
    const tokenToRevoke = accessToken
    cancelRequests()
    clearExpiryTimer()
    clearStoredSession()
    accessToken = null
    grantedScopes = new Set()
    user.value = null
    expiresAt.value = null
    errorMessage.value = null
    status.value = 'idle'
    if (notifyOtherTabs) broadcast({ type: 'logout' })
    if (tokenToRevoke) await revokeGoogleAccessToken(tokenToRevoke)
  }

  authChannel?.addEventListener('message', (event: MessageEvent<AuthChannelMessage>) => {
    if (event.data.type === 'logout') {
      void logout(false)
      return
    }
    if (event.data.type === 'expired' || event.data.type === 'account-changed') {
      user.value = readStoredProfile()
      expireSession(false)
    }
  })

  hydrateSession()

  return {
    authorizeSpreadsheetAccess,
    clearError,
    errorMessage,
    expireSession,
    expiresAt,
    hasSession,
    hydrateSession,
    isAuthenticated,
    login,
    logout,
    reconnect,
    status,
    user,
  }
})
