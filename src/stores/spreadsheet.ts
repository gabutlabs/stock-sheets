import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import { findAppSpreadsheet, markAppSpreadsheet } from '@/api/drive.api'
import { AuthApiError } from '@/api/auth.api'
import { GoogleApiError } from '@/api/google.api'
import { createAppSpreadsheet, initializeAppSpreadsheet } from '@/api/spreadsheet.api'
import {
  clearStoredWorkspace,
  readStoredWorkspace,
  writeStoredWorkspace,
} from '@/lib/session-storage'
import { useAuthStore } from '@/stores/auth'
import type { AsyncStatus, SpreadsheetWorkspace } from '@/types/spreadsheet'

export const useSpreadsheetStore = defineStore('spreadsheet', () => {
  const authStore = useAuthStore()
  const restoredWorkspace = authStore.user ? readStoredWorkspace(authStore.user.id) : null
  const workspace = ref<SpreadsheetWorkspace | null>(restoredWorkspace)
  const status = ref<AsyncStatus>(restoredWorkspace ? 'success' : 'idle')
  const errorMessage = ref<string | null>(null)
  const isReady = computed(() => status.value === 'success' && workspace.value !== null)

  let pendingSetup: Promise<boolean> | null = null
  let activeController: AbortController | null = null
  let activeRequestId = 0
  let recoverableSpreadsheetId: string | null = null

  const setup = (): Promise<boolean> => {
    if (pendingSetup) return pendingSetup
    if (isReady.value) return Promise.resolve(true)

    const requestId = ++activeRequestId
    activeController?.abort()
    activeController = new AbortController()
    status.value = 'loading'
    errorMessage.value = null

    pendingSetup = (async () => {
      try {
        const accessToken = await authStore.authorizeSpreadsheetAccess()
        if (requestId !== activeRequestId) return false

        let result = await findAppSpreadsheet(accessToken, activeController?.signal)
        if (!result && recoverableSpreadsheetId) {
          await initializeAppSpreadsheet(
            accessToken,
            recoverableSpreadsheetId,
            activeController?.signal,
          )
          result = await markAppSpreadsheet(
            accessToken,
            recoverableSpreadsheetId,
            activeController?.signal,
          )
        }
        if (!result) {
          result = await createAppSpreadsheet(
            accessToken,
            activeController?.signal,
            (spreadsheetId) => {
              recoverableSpreadsheetId = spreadsheetId
            },
          )
        }
        if (requestId !== activeRequestId) return false

        workspace.value = result
        if (authStore.user) writeStoredWorkspace(authStore.user.id, result)
        recoverableSpreadsheetId = null
        status.value = 'success'
        return true
      } catch (error) {
        if (requestId !== activeRequestId) return false
        if (error instanceof DOMException && error.name === 'AbortError') {
          status.value = 'idle'
          return false
        }
        status.value = 'error'
        if (error instanceof GoogleApiError && error.code === 'access_denied') {
          authStore.expireSession()
        }
        errorMessage.value =
          error instanceof GoogleApiError || error instanceof AuthApiError
            ? error.message
            : 'Spreadsheet belum dapat disiapkan. Silakan coba lagi.'
        return false
      } finally {
        if (requestId === activeRequestId) activeController = null
        pendingSetup = null
      }
    })()

    return pendingSetup
  }

  const reset = (clearPersistence = true) => {
    activeRequestId += 1
    activeController?.abort()
    activeController = null
    pendingSetup = null
    recoverableSpreadsheetId = null
    workspace.value = null
    status.value = 'idle'
    errorMessage.value = null
    if (clearPersistence) clearStoredWorkspace()
  }

  return { errorMessage, isReady, reset, setup, status, workspace }
})
