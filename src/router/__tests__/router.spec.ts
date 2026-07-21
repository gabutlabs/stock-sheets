import { describe, expect, it } from 'vitest'

import router from '@/router'

describe('router', () => {
  it('menyediakan halaman kebijakan privasi tanpa autentikasi', () => {
    const route = router.resolve('/privacy')

    expect(route.name).toBe('privacy')
    expect(route.meta.requiresAuth).toBeUndefined()
  })
})
