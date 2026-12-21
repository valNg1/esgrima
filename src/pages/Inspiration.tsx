import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { deleteRow, insertRow } from '../lib/api'
import { useRows } from '../hooks/useRows'
import { fighterLinkLabel, parseFighterLink, parseInspirationVideo, type InspirationPlatform } from '../lib/inspiration'
import { videoEmbed } from '../lib/resources'
import { visualUrl } from '../lib/visuals'
import Visual from '../components/Visual'
import VideoEmbedFrame from '../components/VideoEmbedFrame'

interface Channel { id: string; name: string; platform?: InspirationPlatform; channel_path: string | null; profile_url?: string | null }
interface Video { id: string; channel_id: string | null; video_id: string; title: string; platform?: InspirationPlatform; url?: string | null }

const FACEBOOK_SHARE = /facebook\.com\/share\//i
const SHARE_HELP = 'Lien de partage Facebook : si le lecteur reste vide, colle plutôt l’adresse directe de la vidéo (…/reel/… ou …/watch/?v=…).'

function channelHref(c: Channel): string | null {
  return c.profile_url ?? (c.channel_path ? `https://www.youtube.com${c.channel_path}` : null)
}

function VideoItem({ video, onRemove }: { video: Video; onRemove?: () => void }) {
  const [open, setOpen] = useState(false)
  const embeddable = !!video.platform && video.platform !== 'youtube' && !!video.url
  const label = video.platform === 'facebook' ? 'Facebook' : 'Instagram'
  const remove = onRemove && <button type="button" className="text-sm underline" onClick={onRemove}>Retirer</button>
  if (!embeddable) {
    return (
      <li className="overflow-hidden rounded-xl border border-line">
        <a className="block" href={`https://www.youtube.com/watch?v=${video.video_id}`} target="_blank" rel="noreferrer">
          <img className="aspect-video w-full object-cover" alt="" loading="lazy" src={`https://i.ytimg.com/vi/${video.video_id}/hqdefault.jpg`} />
          <span className="block p-2 text-sm">{video.title}</span>
        </a>
        {remove && <div className="px-2 pb-2">{remove}</div>}
      </li>
    )
  }
  const url = video.url!
  return (
    <li className="overflow-hidden rounded-xl border border-line">
      {open && videoEmbed(url) && <VideoEmbedFrame url={url} title={`Vidéo : ${video.title}`} />}
      {open && video.platform === 'facebook' && <p className="p-2 pb-0 text-xs text-ash">Si rien ne s’affiche : la vidéo n’est pas publique, ou le lien est un lien de partage. Utilise « Ouvrir sur Facebook », ou enregistre l’adresse directe de la vidéo.</p>}
      <div className="space-y-1 p-2 text-sm">
        <span className="block">{video.title}</span>
        <div className="flex flex-wrap gap-3">
          {!open && <button type="button" className="underline" onClick={() => setOpen(true)}>▶ Lire la vidéo</button>}
          <a className="underline" href={url} target="_blank" rel="noreferrer">Ouvrir sur {label} ↗</a>
          {remove}
        </div>
      </div>
    </li>
  )
}

export default function Inspiration() {
  const channels = useRows<Channel>('followedChannels', 'name')
  const videos = useRows<Video>('followedVideos', 'created_at', false)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  const looseVideos = videos.rows.filter(video => !video.channel_id)

  async function removeVideo(video: Video) {
    if (busy || !window.confirm('Retirer cette vidéo ?')) return
    setBusy(true)
    try { await deleteRow('followedVideos', video.id); await videos.reload(); setStatus('Vidéo retirée.') }
    catch (error) { setStatus(error instanceof Error ? error.message : String(error)) }
    finally { setBusy(false) }
  }

  async function submit(event: FormEvent<HTMLFormElement>, kind: 'channel' | 'video', channelId?: string) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const fields = new FormData(form)
    const raw = String(fields.get('url') ?? '')
    const title = String(fields.get('title') ?? '').trim()
    setBusy(true)
    setStatus('')
    try {
      if (kind === 'channel') {
        const link = parseFighterLink(raw)
        if (!link) throw new Error('Indique une chaîne YouTube (lien ou @identifiant), une page Facebook ou un profil Instagram.')
        if (channels.rows.some(channel => (link.channel_path && channel.channel_path === link.channel_path) || (link.profile_url && channel.profile_url === link.profile_url))) throw new Error('Ce combattant figure déjà dans tes abonnements.')
        await insertRow('followedChannels', { name: title, platform: link.platform, channel_path: link.channel_path, profile_url: link.profile_url })
        await channels.reload()
      } else {
        const video = parseInspirationVideo(raw)
        if (!video) throw new Error('Indique un lien de vidéo YouTube, Facebook ou Instagram valide.')
        if (videos.rows.some(v => v.video_id === video.video_id)) throw new Error('Cette vidéo est déjà enregistrée.')
        await insertRow('followedVideos', { channel_id: channelId ?? null, video_id: video.video_id, title, platform: video.platform, url: video.url })
        await videos.reload()
      }
      form.reset()
      setStatus(kind === 'channel' ? 'Combattant ajouté.' : `Vidéo ajoutée.${FACEBOOK_SHARE.test(raw) ? ` ${SHARE_HELP}` : ''}`)
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error))
    } finally { setBusy(false) }
  }

  return (
    <div className="space-y-5">
      <header data-home="inspirations" className="relative overflow-hidden rounded-3xl border border-line p-4 sm:p-6">
        <div className="absolute inset-0 opacity-40" aria-hidden="true"><Visual src={visualUrl('inspiration-cover')} alt="" className="h-full w-full" /></div>
        <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Inspiration</p>
          <h1 className="font-fight mt-1 text-4xl text-bone sm:text-5xl">Mes inspirations</h1>
          <p className="mt-1 text-sm text-ash">Les combattants que tu suis et leurs vidéos favorites. Tes abonnements et vidéos enregistrés sont conservés.</p>
        </div>
      </header>
      <section id="ajouter-combattant" className="card max-w-3xl scroll-mt-24 p-4 sm:p-6">
        <h2 className="font-display text-xl">Ajouter un combattant</h2>
        <form className="mt-3 flex flex-wrap items-end gap-3" onSubmit={(event) => void submit(event, 'channel')}>
          <label className="grid gap-1">Nom<input name="title" className="input" required maxLength={120} /></label>
          <label className="grid gap-1">Chaîne ou profil<input name="url" className="input" placeholder="@YouTube, page Facebook ou profil Instagram" required /></label>
          <button className="btn-primary" disabled={busy}>Suivre</button>
        </form>
        <p className="mt-2 text-sm text-ash" role="status">{channels.error || videos.error || status}</p>
      </section>
      <section id="ajouter-video" className="card max-w-3xl scroll-mt-24 p-4 sm:p-6">
        <h2 className="font-display text-xl">Ajouter une vidéo</h2>
        <p className="mt-1 text-sm text-ash">YouTube, Facebook ou Instagram, sans avoir à suivre un combattant.</p>
        <form className="mt-3 flex flex-wrap items-end gap-3" onSubmit={(event) => void submit(event, 'video')}>
          <label className="grid gap-1">Titre<input name="title" className="input" required maxLength={180} /></label>
          <label className="grid gap-1">Lien de la vidéo<input name="url" className="input" placeholder="Lien YouTube, Facebook ou Instagram" required /></label>
          <button className="btn-secondary" disabled={busy}>Enregistrer la vidéo</button>
        </form>
      </section>
      {!!looseVideos.length && <section aria-label="Mes vidéos" className="space-y-3">
        <h2 className="font-display text-xl">Mes vidéos</h2>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{looseVideos.map(video => <VideoItem key={video.id} video={video} onRemove={() => void removeVideo(video)} />)}</ul>
      </section>}
      {!!channels.rows.length && <section className="grid gap-3 lg:grid-cols-2" aria-label="Combattants suivis">
        {channels.rows.map((channel) => (
          <article key={channel.id} className="card p-4 space-y-3">
            <h2 className="font-display text-xl">{channel.name}</h2>
            {channelHref(channel) && <a className="underline" href={channelHref(channel)!} target="_blank" rel="noreferrer">{fighterLinkLabel(channel.platform ?? 'youtube')}</a>}
            <ul className="grid gap-2 sm:grid-cols-2">{videos.rows.filter(video => video.channel_id === channel.id).map(video => <VideoItem key={video.id} video={video} />)}</ul>
            <details><summary className="cursor-pointer">Ajouter une vidéo</summary>
              <form className="mt-2 grid gap-2" onSubmit={(event) => void submit(event, 'video', channel.id)}>
                <label className="grid gap-1">Titre<input name="title" className="input" required maxLength={180} /></label>
                <label className="grid gap-1">Lien de la vidéo (YouTube, Facebook, Instagram)<input name="url" className="input" required /></label>
                <button className="btn-secondary" disabled={busy}>Enregistrer la vidéo</button>
              </form>
            </details>
            <button type="button" className="text-sm underline" disabled={busy} onClick={async () => {
              if (!window.confirm('Retirer ce combattant et ses vidéos enregistrées ?')) return
              setBusy(true)
              try { await deleteRow('followedChannels', channel.id); await Promise.all([channels.reload(), videos.reload()]); setStatus('Combattant retiré.') }
              catch (error) { setStatus(error instanceof Error ? error.message : String(error)) }
              finally { setBusy(false) }
            }}>Ne plus suivre</button>
          </article>
        ))}
      </section>}
      <nav className="flex flex-wrap gap-3"><Link to="/culture" className="btn-secondary">Culture JJB</Link><Link to="/presentes" className="btn-secondary">Mes cadeaux</Link></nav>
    </div>
  )
}
