import { readonly, ref } from 'vue'

export type ThemePreference = 'light' | 'dark' | 'system'
export type ResolvedTheme = Exclude<ThemePreference, 'system'>

const THEME_STORAGE_KEY = 'stock-sheets.theme.v1'
const THEME_STORAGE_VERSION = 1
const DARK_MODE_QUERY = '(prefers-color-scheme: dark)'

const preference = ref<ThemePreference>('system')
const resolvedTheme = ref<ResolvedTheme>('light')

let initialized = false
let mediaQuery: MediaQueryList | null = null

const isThemePreference = (value: unknown): value is ThemePreference =>
  value === 'light' || value === 'dark' || value === 'system'

const getStorage = () => {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

const readStoredTheme = (): ThemePreference => {
  const storage = getStorage()
  if (!storage) return 'system'

  try {
    const rawValue = storage.getItem(THEME_STORAGE_KEY)
    if (!rawValue) return 'system'
    const payload: unknown = JSON.parse(rawValue)
    if (
      typeof payload === 'object' &&
      payload !== null &&
      'version' in payload &&
      payload.version === THEME_STORAGE_VERSION &&
      'preference' in payload &&
      isThemePreference(payload.preference)
    ) {
      return payload.preference
    }
    storage.removeItem(THEME_STORAGE_KEY)
  } catch {
    try {
      storage.removeItem(THEME_STORAGE_KEY)
    } catch {
      // Theme persistence is optional when browser storage is restricted.
    }
  }
  return 'system'
}

const persistTheme = (value: ThemePreference) => {
  const storage = getStorage()
  if (!storage) return
  try {
    storage.setItem(
      THEME_STORAGE_KEY,
      JSON.stringify({ version: THEME_STORAGE_VERSION, preference: value }),
    )
  } catch {
    // Keep the active theme in memory when persistence is unavailable.
  }
}

const resolveTheme = (value: ThemePreference): ResolvedTheme =>
  value === 'system' ? (mediaQuery?.matches ? 'dark' : 'light') : value

const applyTheme = () => {
  const resolved = resolveTheme(preference.value)
  resolvedTheme.value = resolved
  document.documentElement.classList.toggle('dark', resolved === 'dark')
  document.documentElement.style.colorScheme = resolved
}

const handleSystemThemeChange = () => {
  if (preference.value === 'system') applyTheme()
}

export const initializeTheme = () => {
  if (initialized) return
  initialized = true
  mediaQuery = typeof window.matchMedia === 'function' ? window.matchMedia(DARK_MODE_QUERY) : null
  preference.value = readStoredTheme()
  mediaQuery?.addEventListener('change', handleSystemThemeChange)
  applyTheme()
}

export const setTheme = (value: ThemePreference) => {
  if (!initialized) initializeTheme()
  preference.value = value
  persistTheme(value)
  applyTheme()
}

export const toggleTheme = () => setTheme(resolvedTheme.value === 'dark' ? 'light' : 'dark')

export const useTheme = () => ({
  preference: readonly(preference),
  resolvedTheme: readonly(resolvedTheme),
  setTheme,
  toggleTheme,
})
