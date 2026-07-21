import { afterEach, describe, expect, it, vi } from 'vitest'

import { googleApiRequest, GoogleApiError } from '@/api/google.api'

describe('google api request', () => {
  afterEach(() => vi.restoreAllMocks())

  it('rejects URLs outside the Google API whitelist before fetching', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')

    await expect(googleApiRequest('https://example.com/data', 'token')).rejects.toMatchObject({
      code: 'unknown_error',
    })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('normalizes permission errors without exposing the response payload', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ error: { message: 'sensitive internal detail' } }), {
        status: 403,
      }),
    )

    const request = googleApiRequest('https://sheets.googleapis.com/v4/spreadsheets', 'token')

    await expect(request).rejects.toBeInstanceOf(GoogleApiError)
    await expect(request).rejects.not.toThrow('sensitive internal detail')
  })
})
