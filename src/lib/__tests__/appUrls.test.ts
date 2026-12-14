import { describe, it, expect } from 'vitest'
import { appBaseUrl, authRedirects } from '../appUrls'

describe('appUrls — redirections e-mail propres à ESGRIMA', () => {
  it('sans configuration : origine courante', () => {
    expect(appBaseUrl(undefined, 'https://esgrima-x.vercel.app')).toBe('https://esgrima-x.vercel.app')
  })
  it('VITE_APP_URL prioritaire, sans slash final', () => {
    expect(appBaseUrl('https://esgrima.everboarding.fr/', 'https://autre.app')).toBe('https://esgrima.everboarding.fr')
  })
  it('valeur vide ou invalide : repli sur l’origine', () => {
    expect(appBaseUrl('', 'https://a.b')).toBe('https://a.b')
    expect(appBaseUrl('pas une url', 'https://a.b')).toBe('https://a.b')
    expect(appBaseUrl('javascript:alert(1)', 'https://a.b')).toBe('https://a.b')
  })
  it('activation → racine ESGRIMA ; réinitialisation → /nouveau-mot-de-passe', () => {
    expect(authRedirects('https://esgrima-x.vercel.app')).toEqual({ confirm: 'https://esgrima-x.vercel.app/', reset: 'https://esgrima-x.vercel.app/nouveau-mot-de-passe' })
  })
})
