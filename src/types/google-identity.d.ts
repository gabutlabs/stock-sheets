export interface GoogleTokenResponse {
  access_token?: string
  error?: string
  error_description?: string
  expires_in?: number
  scope?: string
  token_type?: string
}

export interface GoogleOAuthError {
  type: 'popup_failed_to_open' | 'popup_closed' | 'unknown'
}

export interface GoogleTokenClient {
  requestAccessToken(config?: {
    prompt?: '' | 'none' | 'consent' | 'select_account'
    scope?: string
  }): void
}

export interface GoogleOAuth2Api {
  initTokenClient(config: {
    client_id: string
    scope: string
    callback(response: GoogleTokenResponse): void
    error_callback?(error: GoogleOAuthError): void
  }): GoogleTokenClient
  hasGrantedAllScopes(response: GoogleTokenResponse, ...scopes: string[]): boolean
  revoke(accessToken: string, done?: () => void): void
}

export interface GoogleIdentityServices {
  accounts: {
    oauth2: GoogleOAuth2Api
  }
}
