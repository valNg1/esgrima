export const UAT_PROJECT_REF = 'dyxtnsfhpzhnlhvzddfh'

export function uatTargetError(url: string | undefined): string | null {
  const msg = 'Environnement UAT non configuré : cette version n’accepte que la base UAT. Aucune connexion n’est établie.'
  if (!url) return msg
  try {
    const u = new URL(url)
    return u.protocol === 'https:' && u.hostname === `${UAT_PROJECT_REF}.supabase.co` ? null : msg
  } catch {
    return msg
  }
}
