// Comptes liés (P0 07/12/2026) : plusieurs comptes d'une même personne forment un seul pratiquant.
// Les séances et expériences des comptes liés sont lues (RLS esg_linked_ids) puis attribuées au compte
// connecté : un seul jeu de données, aucune copie, mêmes totaux quel que soit le compte utilisé.
import { supabase } from './supabase'

export function mergeLinkedOwners<T extends { owner_id: string }>(rows: T[], me: string, linked: string[]): T[] {
  const others = new Set(linked.filter((id) => id !== me))
  if (!others.size) return rows
  return rows.map((r) => (others.has(r.owner_id) ? { ...r, owner_id: me } : r))
}

let cache: { me: string; linked: Promise<string[]> } | null = null

export function resetPractitionerCache(): void {
  cache = null
}

async function linkedIds(me: string): Promise<string[]> {
  if (cache?.me !== me) {
    cache = {
      me,
      linked: Promise.resolve(supabase.rpc('esg_linked_ids')).then(({ data, error }) =>
        !error && Array.isArray(data) ? data.filter((x): x is string => typeof x === 'string') : [me],
      ).catch(() => [me]),
    }
  }
  return cache.linked
}

export async function asPractitioner<T extends { owner_id: string }>(rows: T[]): Promise<T[]> {
  const { data } = await supabase.auth.getUser()
  const me = data.user?.id
  if (!me) return rows
  return mergeLinkedOwners(rows, me, await linkedIds(me))
}
