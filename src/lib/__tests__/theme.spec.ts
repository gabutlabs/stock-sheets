import { beforeEach, describe, expect, it, vi } from 'vitest'

const createMatchMedia = (initialMatches: boolean) => {
  let matches = initialMatches
  const listeners = new Set<(event: MediaQueryListEvent) => void>()
  const mediaQuery = {
    get matches() {
      return matches
    },
    media: '(prefers-color-scheme: dark)',
    onchange: null,
    addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) =>
      listeners.add(listener),
    removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) =>
      listeners.delete(listener),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  } as MediaQueryList

  return {
    mediaQuery,
    setMatches(value: boolean) {
      matches = value
      listeners.forEach((listener) => listener({ matches: value } as MediaQueryListEvent))
    },
  }
}

describe('theme', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('dark')
    document.documentElement.style.colorScheme = ''
    vi.resetModules()
  })

  it('follows system preference until the user selects an explicit theme', async () => {
    const systemTheme = createMatchMedia(true)
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => systemTheme.mediaQuery),
    )
    const theme = await import('@/lib/theme')

    theme.initializeTheme()
    expect(theme.useTheme().resolvedTheme.value).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    systemTheme.setMatches(false)
    expect(theme.useTheme().resolvedTheme.value).toBe('light')

    theme.setTheme('dark')
    systemTheme.setMatches(false)
    expect(theme.useTheme().resolvedTheme.value).toBe('dark')
  })

  it('persists and restores a validated theme preference', async () => {
    const systemTheme = createMatchMedia(false)
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => systemTheme.mediaQuery),
    )
    let theme = await import('@/lib/theme')

    theme.initializeTheme()
    theme.setTheme('dark')
    expect(localStorage.getItem('stock-sheets.theme.v1')).toContain('dark')

    vi.resetModules()
    theme = await import('@/lib/theme')
    theme.initializeTheme()
    expect(theme.useTheme().preference.value).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })
})
