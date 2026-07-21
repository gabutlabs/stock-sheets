import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const authApiMocks = vi.hoisted(() => ({
  authenticateWithGoogle: vi.fn(),
  authenticateWithGoogleScopes: vi.fn(),
  authorizeGoogleScopes: vi.fn(),
  revokeGoogleAccessToken: vi.fn(),
}))

vi.mock('@/api/auth.api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/api/auth.api')>()
  return { ...original, ...authApiMocks }
})
vi.mock('@/constants/auth', () => ({
  getGoogleClientId: () => 'client-id',
  GOOGLE_LOGIN_SCOPES: ['openid', 'email', 'profile'],
  GOOGLE_SPREADSHEET_SCOPES: ['https://www.googleapis.com/auth/drive.file'],
}))

import { SESSION_STORAGE_KEYS } from '@/lib/session-storage'
import { useAuthStore } from '@/stores/auth'

const user = { id: 'user-1', name: 'Madina', email: 'madina@example.com' }

describe('auth store persistence', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    setActivePinia(createPinia())
    vi.clearAllMocks()
    vi.stubGlobal('BroadcastChannel', undefined)
  })

  it('hydrates a valid token after a page refresh', () => {
    const expiresAt = Date.now() + 120_000
    localStorage.setItem(SESSION_STORAGE_KEYS.profile, JSON.stringify({ version: 1, user }))
    sessionStorage.setItem(
      SESSION_STORAGE_KEYS.token,
      JSON.stringify({ version: 1, accessToken: 'token', expiresAt, grantedScopes: ['scope'] }),
    )

    const store = useAuthStore()

    expect(store.status).toBe('authenticated')
    expect(store.isAuthenticated).toBe(true)
    expect(store.expiresAt).toBe(expiresAt)
  })

  it('keeps the profile locked when the token is expired', () => {
    localStorage.setItem(SESSION_STORAGE_KEYS.profile, JSON.stringify({ version: 1, user }))
    sessionStorage.setItem(
      SESSION_STORAGE_KEYS.token,
      JSON.stringify({
        version: 1,
        accessToken: 'expired-token',
        expiresAt: Date.now() - 1,
        grantedScopes: ['scope'],
      }),
    )

    const store = useAuthStore()

    expect(store.status).toBe('expired')
    expect(store.hasSession).toBe(true)
    expect(store.isAuthenticated).toBe(false)
    expect(sessionStorage.getItem(SESSION_STORAGE_KEYS.token)).toBeNull()
  })

  it('reconnects the same account and persists the new token only for the tab', async () => {
    localStorage.setItem(SESSION_STORAGE_KEYS.profile, JSON.stringify({ version: 1, user }))
    authApiMocks.authenticateWithGoogleScopes.mockResolvedValue({
      accessToken: 'new-token',
      expiresAt: Date.now() + 120_000,
      grantedScopes: ['openid', 'https://www.googleapis.com/auth/drive.file'],
      user,
    })
    const store = useAuthStore()

    const result = await store.reconnect()

    expect(result).toBe('same-account')
    expect(store.status).toBe('authenticated')
    expect(sessionStorage.getItem(SESSION_STORAGE_KEYS.token)).toContain('new-token')
    expect(localStorage.getItem(SESSION_STORAGE_KEYS.token)).toBeNull()
  })
})
