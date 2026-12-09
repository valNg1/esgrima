import { normalizeText } from './text'

export function suggestedTechniques(body: string, techniques: { id: string; name: string }[], existing: Iterable<string>) {
  const already = new Set(existing)
  const words = (value: string) => ' ' + normalizeText(value).replace(/[^a-z0-9]+/g, ' ').trim() + ' '
  const story = words(body)
  return techniques.filter((technique) => {
    const name = words(technique.name)
    return name.trim() && story.includes(name) && !already.has(technique.id)
  })
}
