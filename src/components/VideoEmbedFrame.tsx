import { videoEmbed } from '../lib/resources'

/* Intégration d'une vidéo YouTube, Facebook ou Instagram à partir de son adresse. Rien n'est affiché si l'adresse n'est pas intégrable. */
export default function VideoEmbedFrame({ url, title, tone = 'bg-black' }: { url: string | null | undefined; title: string; tone?: string }) {
  const embed = url ? videoEmbed(url) : null
  if (!embed) return null
  const box = embed.portrait ? `mx-auto h-[620px] w-full max-w-sm ${tone}` : `aspect-video ${tone}`
  return (
    <div className={box} data-provider={embed.provider}>
      <iframe className="h-full w-full border-0" src={embed.url} title={title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen; web-share" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
    </div>
  )
}
