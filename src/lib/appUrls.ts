export function appBaseUrl(configured: string | undefined = import.meta.env.VITE_APP_URL as string | undefined, origin: string = window.location.origin): string {
  const value = configured?.trim()
  if (value) {
    try {
      const url = new URL(value)
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.origin
    } catch { /* repli sur l'origine courante */ }
  }
  return origin
}

export function authRedirects(base: string = appBaseUrl()): { confirm: string; reset: string } {
  return { confirm: `${base}/`, reset: `${base}/nouveau-mot-de-passe` }
}
