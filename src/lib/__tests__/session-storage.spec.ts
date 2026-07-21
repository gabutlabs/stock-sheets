import { beforeEach, describe, expect, it } from 'vitest'

import {
  readStoredProfile,
  readStoredToken,
  readStoredWorkspace,
  SESSION_STORAGE_KEYS,
  writeStoredProfile,
  writeStoredToken,
  writeStoredWorkspace,
} from '@/lib/session-storage'

const user = { id: 'user-1', name: 'Madina', email: 'madina@example.com' }
const workspace = {
  id: 'sheet-1',
  name: 'Stock Sheets Inventory',
  webViewLink: 'https://docs.google.com/spreadsheets/d/sheet-1',
}

describe('session storage', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
  })

  it('stores credentials in session storage and metadata in local storage', () => {
    writeStoredToken({
      accessToken: 'token',
      expiresAt: Date.now() + 60_000,
      grantedScopes: ['scope'],
    })
    writeStoredProfile(user)
    writeStoredWorkspace(user.id, workspace)

    expect(readStoredToken()).toMatchObject({ accessToken: 'token', grantedScopes: ['scope'] })
    expect(readStoredProfile()).toEqual(user)
    expect(readStoredWorkspace(user.id)).toEqual(workspace)
    expect(localStorage.getItem(SESSION_STORAGE_KEYS.token)).toBeNull()
    expect(sessionStorage.getItem(SESSION_STORAGE_KEYS.profile)).toBeNull()
  })

  it('rejects and removes malformed storage records', () => {
    sessionStorage.setItem(
      SESSION_STORAGE_KEYS.token,
      JSON.stringify({ version: 1, accessToken: 42 }),
    )
    localStorage.setItem(SESSION_STORAGE_KEYS.profile, '{invalid json')

    expect(readStoredToken()).toBeNull()
    expect(readStoredProfile()).toBeNull()
    expect(sessionStorage.getItem(SESSION_STORAGE_KEYS.token)).toBeNull()
    expect(localStorage.getItem(SESSION_STORAGE_KEYS.profile)).toBeNull()
  })

  it('rejects a workspace owned by another Google account', () => {
    writeStoredWorkspace(user.id, workspace)

    expect(readStoredWorkspace('user-2')).toBeNull()
    expect(localStorage.getItem(SESSION_STORAGE_KEYS.workspace)).toBeNull()
  })
})
