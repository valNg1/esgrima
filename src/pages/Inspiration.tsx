import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { deleteRow, insertRow } from '../lib/api'
import { useRows } from '../hooks/useRows'
import { youtubeChannelPath } from '../lib/channelLinks'
import { youtubeId } from '../lib/resources'
import { visualUrl } from '../lib/visuals'
import Visual from '../components/Visual'

interface Channel { id: string; name: string; channel_path: string }
interface Video { id: string; channel_id: string; video_id: string; title: string }

export default function Inspiration() {
  const channels = useRows<Channel>('followedChannels', 'name')
  const videos = useRows<Video>('followedVideos', 'created_at', false)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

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
        const path = youtubeChannelPath(raw)
        if (!path) throw new Error('Indique une URL de chaîne YouTube ou son @identifiant.')
        if (channels.rows.some(channel => channel.channel_path === path)) throw new Error('Cette chaîne figure déjà dans tes abonnements.')
        await insertRow('followedChannels', { name: title, channel_path: path })
        await channels.reload()
      } else {
        const id = youtubeId(raw)
        if (!id || !/^[A-Za-z0-9_-]{11}$/.test(id)) throw new Error('Indique un lien YouTube valide.')
        if (videos.rows.some(video => video.video_id === id)) throw new Error('Cette vidéo est déjà enregistrée.')
        await insertRow('followedVideos', { channel_id: channelId, video_id: id, title })
        await videos.reload()
      }
      form.reset()
      setStatus(kind === 'channel' ? 'Combattant ajouté.' : 'Vidéo ajoutée.')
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
          <label className="grid gap-1">Chaîne YouTube<input name="url" className="input" placeholder="Lien ou @identifiant" required /></label>
          <button className="btn-primary" disabled={busy}>Suivre</button>
        </form>
        <p className="mt-2 text-sm text-ash" role="status">{channels.error || videos.error || status}</p>
      </section>
      {!!channels.rows.length && <section className="grid gap-3 lg:grid-cols-2" aria-label="Combattants suivis">
        {channels.rows.map((channel) => (
          <article key={channel.id} className="card p-4 space-y-3">
            <h2 className="font-display text-xl">{channel.name}</h2>
            <a className="underline" href={`https://www.youtube.com${channel.channel_path}`} target="_blank" rel="noreferrer">Ouvrir la chaîne</a>
            <ul className="grid gap-2 sm:grid-cols-2">{videos.rows.filter(video => video.channel_id === channel.id).map(video => (
              <li key={video.id} className="overflow-hidden rounded-xl border border-line">
                <a className="block" href={`https://www.youtube.com/watch?v=${video.video_id}`} target="_blank" rel="noreferrer">
                  <img className="aspect-video w-full object-cover" alt="" loading="lazy" src={`https://i.ytimg.com/vi/${video.video_id}/hqdefault.jpg`} />
                  <span className="block p-2 text-sm">{video.title}</span>
                </a>
              </li>
            ))}</ul>
            <details><summary className="cursor-pointer">Ajouter une vidéo</summary>
              <form className="mt-2 grid gap-2" onSubmit={(event) => void submit(event, 'video', channel.id)}>
                <label className="grid gap-1">Titre<input name="title" className="input" required maxLength={180} /></label>
                <label className="grid gap-1">Lien YouTube<input name="url" className="input" required /></label>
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
