import type { GiftItem } from '../types'

export const PRODUCTION_HOST = 'esgrima.everboarding.fr'

export function currentHost(): string {
  return typeof window === 'undefined' ? PRODUCTION_HOST : window.location.hostname
}

export function includeTestContent(host: string = currentHost()): boolean {
  return host !== PRODUCTION_HOST
}

export function visibleGifts(list: GiftItem[], host: string = currentHost()): GiftItem[] {
  return includeTestContent(host) ? list : list.filter((g) => !g.is_test)
}
