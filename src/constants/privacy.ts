export const PRIVACY_POLICY_URLS = {
  googleUserDataPolicy: 'https://developers.google.com/terms/api-services-user-data-policy',
  googleAccountPermissions: 'https://myaccount.google.com/permissions',
} as const

export const PRIVACY_POLICY_URL_WHITELIST = new Set<string>(Object.values(PRIVACY_POLICY_URLS))
