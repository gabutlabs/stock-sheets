import type { AuthUser } from '@/types/auth'
import type { SpreadsheetWorkspace } from '@/types/spreadsheet'

const STORAGE_VERSION = 1

export const SESSION_STORAGE_KEYS = {
  token: 'stock-sheets.token.v1',
  profile: 'stock-sheets.profile.v1',
  workspace: 'stock-sheets.workspace.v1',
} as const

export interface StoredTokenSession {
  accessToken: string
  expiresAt: number
  grantedScopes: string[]
}

interface StoredProfile {
  version: typeof STORAGE_VERSION
  user: AuthUser
}

interface StoredToken extends StoredTokenSession {
  version: typeof STORAGE_VERSION
}

interface StoredWorkspace {
  version: typeof STORAGE_VERSION
  ownerUserId: string
  workspace: SpreadsheetWorkspace
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const getStorage = (type: 'localStorage' | 'sessionStorage'): Storage | null => {
  try {
    return window[type]
  } catch {
    return null
  }
}

const parse = (storage: Storage | null, key: string): unknown => {
  if (!storage) return null
  try {
    const value = storage.getItem(key)
    return value ? (JSON.parse(value) as unknown) : null
  } catch {
    try {
      storage.removeItem(key)
    } catch {
      // Storage can be unavailable in privacy-restricted browsers.
    }
    return null
  }
}

const write = (storage: Storage | null, key: string, value: unknown) => {
  if (!storage) return false
  try {
    storage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

const remove = (storage: Storage | null, key: string) => {
  if (!storage) return
  try {
    storage.removeItem(key)
  } catch {
    // Keep the active in-memory session when storage is unavailable.
  }
}

const readUser = (value: unknown): AuthUser | null => {
  if (!isRecord(value)) return null
  const { id, name, email } = value
  return typeof id === 'string' &&
    id &&
    typeof name === 'string' &&
    name &&
    typeof email === 'string'
    ? { id, name, email }
    : null
}

export const readStoredProfile = (): AuthUser | null => {
  const storage = getStorage('localStorage')
  const payload = parse(storage, SESSION_STORAGE_KEYS.profile)
  const profile =
    isRecord(payload) && payload.version === STORAGE_VERSION ? readUser(payload.user) : null
  if (payload !== null && !profile) remove(storage, SESSION_STORAGE_KEYS.profile)
  return profile
}

export const writeStoredProfile = (user: AuthUser) =>
  write(getStorage('localStorage'), SESSION_STORAGE_KEYS.profile, {
    version: STORAGE_VERSION,
    user,
  } satisfies StoredProfile)

export const readStoredToken = (): StoredTokenSession | null => {
  const storage = getStorage('sessionStorage')
  const payload = parse(storage, SESSION_STORAGE_KEYS.token)
  if (
    !isRecord(payload) ||
    payload.version !== STORAGE_VERSION ||
    typeof payload.accessToken !== 'string' ||
    !payload.accessToken ||
    typeof payload.expiresAt !== 'number' ||
    !Number.isFinite(payload.expiresAt) ||
    !Array.isArray(payload.grantedScopes) ||
    !payload.grantedScopes.every((scope) => typeof scope === 'string')
  ) {
    if (payload !== null) remove(storage, SESSION_STORAGE_KEYS.token)
    return null
  }
  return {
    accessToken: payload.accessToken,
    expiresAt: payload.expiresAt,
    grantedScopes: payload.grantedScopes,
  }
}

export const writeStoredToken = (session: StoredTokenSession) =>
  write(getStorage('sessionStorage'), SESSION_STORAGE_KEYS.token, {
    version: STORAGE_VERSION,
    ...session,
  } satisfies StoredToken)

export const clearStoredToken = () =>
  remove(getStorage('sessionStorage'), SESSION_STORAGE_KEYS.token)

export const readStoredWorkspace = (ownerUserId: string): SpreadsheetWorkspace | null => {
  const storage = getStorage('localStorage')
  const payload = parse(storage, SESSION_STORAGE_KEYS.workspace)
  if (
    !isRecord(payload) ||
    payload.version !== STORAGE_VERSION ||
    payload.ownerUserId !== ownerUserId ||
    !isRecord(payload.workspace)
  ) {
    if (payload !== null) remove(storage, SESSION_STORAGE_KEYS.workspace)
    return null
  }
  const { id, name, webViewLink } = payload.workspace
  const workspace =
    typeof id === 'string' &&
    id &&
    typeof name === 'string' &&
    name &&
    (typeof webViewLink === 'string' || webViewLink === null)
      ? { id, name, webViewLink }
      : null
  if (!workspace) remove(storage, SESSION_STORAGE_KEYS.workspace)
  return workspace
}

export const writeStoredWorkspace = (ownerUserId: string, workspace: SpreadsheetWorkspace) =>
  write(getStorage('localStorage'), SESSION_STORAGE_KEYS.workspace, {
    version: STORAGE_VERSION,
    ownerUserId,
    workspace,
  } satisfies StoredWorkspace)

export const clearStoredSession = () => {
  clearStoredToken()
  remove(getStorage('localStorage'), SESSION_STORAGE_KEYS.profile)
  remove(getStorage('localStorage'), SESSION_STORAGE_KEYS.workspace)
}

export const clearStoredWorkspace = () =>
  remove(getStorage('localStorage'), SESSION_STORAGE_KEYS.workspace)
