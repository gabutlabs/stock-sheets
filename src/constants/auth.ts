export const GOOGLE_AUTH_URLS = {
  identityServicesScript: 'https://accounts.google.com/gsi/client',
  userInfo: 'https://openidconnect.googleapis.com/v1/userinfo',
} as const

export const GOOGLE_AUTH_URL_WHITELIST = new Set<string>(Object.values(GOOGLE_AUTH_URLS))

export const GOOGLE_LOGIN_SCOPES = ['openid', 'email', 'profile'] as const

export const GOOGLE_SPREADSHEET_SCOPES = ['https://www.googleapis.com/auth/drive.file'] as const

export const getGoogleClientId = () => import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() ?? ''
