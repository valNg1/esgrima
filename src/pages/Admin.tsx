import { useEffect, useState, type FormEvent } from 'react'
import { importGifts, insertRows, listMembers, updateRow, upsertMember, type MemberRow } from '../lib/api'
import { useRows } from '../hooks/useRows'
import { roleLabel } from '../lib/roles'
import { useSession } from '../lib/session'
import type { NoteMerge, Role, Technique, TechniqueDraft } from '../types'
import NotesImport from '../components/NotesImport'
import GiftImport from '../components/GiftImport'
import CapsuleImport from '../components/CapsuleImport'
import { applyCapsuleImport, type ImportPlan } from '../lib/capsuleImport'
import { useGifts } from '../components/GiftProvider'
import { importEventKey } from '../lib/gifts'
import { Card, CardTitle, ErrorText, Field, PageHeader } from '../components/ui'

export default function Admin() {
  const { member } = useSession()
  const { offer } = useGifts()
  const [members, setMembers] = useState<MemberRow[]>([])
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [form, setForm] = useState({ email: '', role: 'eleve' as Role, name: '' })

  async function load() {
    try { setMembers(await listMembers()) } catch (e) { setError(e instanceof Error ? e.message : String(e)) }
  }
  useEffect(() => {
    let active = true
    listMembers().then((m) => { if (active) setMembers(m) }).catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : String(e)) })
    return () => { active = false }
  }, [])

  async function submit(e: FormEvent) {
    e.preventDefault()
    try {
      setError(null)
      setOk(null)
      await upsertMember(form.email, form.role, form.name || undefined)
      setOk(`${form.email} habilité comme ${roleLabel(form.role)}.`)
      setForm({ email: '', role: 'eleve', name: '' })
      await load()
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      setError(msg.includes('unknown account') ? "Aucun compte Everboarding pour cet email. Le compte doit exister avant l'habilitation." : msg)
    }
  }

  const techniques = useRows<Technique>('techniques')
  const mine = techniques.rows.filter((t) => t.owner_id === member?.user_id)

  async function importNotes(drafts: TechniqueDraft[], merges: NoteMerge[]) {
    const created = drafts.length ? await insertRows<Technique>('techniques', drafts) : []
    for (const m of merges) {
      const t = mine.find((x) => x.id === m.techniqueId)
      if (!t) continue
      await updateRow('techniques', t.id, { original_note: [t.original_note, m.note].filter(Boolean).join('\n\n---\n\n'), validation_status: 'a_valider' })
    }
    await techniques.reload()
    const key = importEventKey(created.map((c) => c.id))
    if (key) void offer(key)
  }

  async function importCapsules(plan: ImportPlan) {
    const r = await applyCapsuleImport(plan, {
      update: (id, patch) => updateRow('techniques', id, patch),
      insert: (drafts) => insertRows<Technique>('techniques', drafts),
      offer: (key) => offer(key),
    })
    await techniques.reload()
    return r
  }

  return (
    <>
      <PageHeader title="Administration" subtitle="Habilitations Esgrima et initialisation de la bibliothèque. Admin et Dirigeant disposent des mêmes droits." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle>Membres Esgrima</CardTitle>
          <ul className="mb-4 divide-y divide-stone-100 text-sm">
            {members.map((m) => (
              <li key={m.user_id} className="flex items-center justify-between py-2">
                <span>{m.email}{m.display_name ? ` · ${m.display_name}` : ''}{m.user_id === member?.user_id ? ' (toi)' : ''}</span>
                <span className="text-stone-500">{roleLabel(m.role)}</span>
              </li>
            ))}
          </ul>
          <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2"><Field label="Email du compte existant"><input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field></div>
            <Field label="Rôle"><select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}><option value="eleve">Élève</option><option value="dirigeant">Dirigeant</option><option value="admin">Admin</option></select></Field>
            <Field label="Nom affiché"><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <div className="sm:col-span-2"><button className="btn-primary">Habiliter / modifier le rôle</button></div>
          </form>
          <ErrorText error={error} />
          {ok && <p role="status" className="mt-2 text-sm text-emerald-800">{ok}</p>}
          <p className="mt-3 text-xs text-stone-500">Aucun mot de passe n'est créé ni réinitialisé depuis Esgrima : les comptes sont mutualisés avec le socle Everboarding.</p>
        </Card>
        <Card>
          <CardTitle>Initialiser la bibliothèque depuis les notes</CardTitle>
          <p className="mb-3 text-sm text-stone-600">Nouvelles notes d'entraînement : les fiches sont créées dans ta bibliothèque, les doublons détectés sont fusionnés dans la fiche existante (note ajoutée, rien n'est écrasé), les interprétations incertaines sont marquées « À valider ».</p>
          <NotesImport existing={mine} onImport={importNotes} />
        </Card>
        <Card>
          <CardTitle>Import Excel des capsules</CardTitle>
          <p className="mb-3 text-sm text-stone-600">Mise à jour en masse des dates d'apprentissage (par identifiant de capsule) ou création de nouvelles capsules. Prévisualisation et confirmation avant toute écriture ; semaine, mois, calendrier et activité hebdomadaire sont recalculés à partir de la date.</p>
          <CapsuleImport existing={mine} onApply={importCapsules} />
        </Card>
        <Card>
          <CardTitle>Référentiel Culture JJB &amp; cadeaux</CardTitle>
          <p className="mb-3 text-sm text-stone-600">Ajout ou enrichissement des contenus par le DT, sans développement : une clé <code>external_key</code> existante met à jour le contenu, une nouvelle clé l’ajoute. Seuls les contenus « valide » sont visibles et offerts.</p>
          <GiftImport onImport={importGifts} />
        </Card>
      </div>
    </>
  )
}
