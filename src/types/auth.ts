export interface AuthUser {
  id: string
  name: string
  email: string
}

export type AuthStatus = 'idle' | 'authenticating' | 'authenticated' | 'expired' | 'error'

export type ReconnectResult = 'same-account' | 'account-changed' | null

export type AuthErrorCode =
  | 'configuration_error'
  | 'google_unavailable'
  | 'popup_closed'
  | 'access_denied'
  | 'network_error'
  | 'invalid_response'
  | 'unknown_error'

export interface GoogleAuthResult {
  accessToken: string
  expiresAt: number
  grantedScopes: string[]
  user: AuthUser
}

export interface GoogleAuthorizationResult {
  accessToken: string
  expiresAt: number
  grantedScopes: string[]
}
