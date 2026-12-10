// ESG-0060 — Note audio de séance : dicter, analyser, corriger, confirmer, enregistrer.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, within, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech } from '../../test/fixtures'

const PO_NOTE = "Ouais, séance, super intense. On a retravaillé, position 100 kg, enfin en croix et ce qu'on a travaillé là, c'est, un étranglement qu'on appelle paper shock, non, paper cut. Super intéressant. Voilà, principalement paper cut. Écoute, après sur l'expérience, j'ai eu du mal à repasser Sao Paulo. C'est trop prévisible sur prise de main. Donc ça, c'est un gradé qui me l'a dit. Donc je rétrograde mon score de 4 à 3 sur Sao Paulo Pass. Ensuite, parmi les trucs positifs, c'est j'étais pris sur le dos et on m'a pas soumis une fois que j'étais sur le dos. Donc voilà, petit compte rendu de la séance intense. Très bien, 4 sur 5. Voilà."

let db: Record<string, unknown[]> = {}
const api = vi.hoisted(() => ({
  insertRow: vi.fn(), updateRow: vi.fn(), saveSessionReport: vi.fn(), assessTechnique: vi.fn(),
}))
vi.mock('../../lib/api', () => ({
  fetchStaffIds: () => Promise.resolve(['prof']), listRows: (k: string) => Promise.resolve(db[k] ?? []), ...api,
}))
vi.mock('../../lib/dates', async (orig) => ({ ...(await orig<typeof import('../../lib/dates')>()), todayIso: () => '2026-12-09' }))

import VoiceNotePage from '../VoiceNotePage'

function renderPage() {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'admin', display_name: 'Val' }, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter><VoiceNotePage /></MemoryRouter></SessionContext.Provider>)
}
async function analyse(text = PO_NOTE) {
  renderPage()
  const box = await screen.findByRole('textbox', { name: /ma note de séance/i })
  await userEvent.click(box)
  await userEvent.paste(text)
  await userEvent.click(screen.getByRole('button', { name: /analyser/i }))
  return screen.findByRole('region', { name: /proposition/i })
}

beforeEach(() => {
  db = {
    techniques: [tech({ id: 'sp', name: 'Passage São Paulo', owner_id: 'prof' }), tech({ id: 'kim', name: 'Kimura', owner_id: 'prof' })],
    assessments: [{ user_id: 'u1', technique_id: 'sp', ease: null, efficacy: 4, experience: null, difficulty: 4, preference: 4, updated_at: 'x' }],
  }
  Object.values(api).forEach((f) => f.mockReset())
  api.insertRow.mockImplementation(async (key: string, row: Record<string, unknown>) => ({ id: key === 'sessions' ? 's-new' : 't-new', ...row }))
  api.updateRow.mockResolvedValue({})
  api.saveSessionReport.mockResolvedValue({ session_id: 's-new', revision: 1, body: PO_NOTE, original_body: PO_NOTE, events: [] })
  api.assessTechnique.mockResolvedValue(undefined)
})
afterEach(() => { delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition })

describe('analyse de la note du PO', () => {
  it('propose séance, intensité 5, note 4, technique reconnue, changement de note, fiche à créer et point positif', async () => {
    const box = await analyse()
    expect(within(box).getByLabelText(/date/i)).toHaveValue('2026-12-09')
    expect(within(box).getByLabelText(/intensité/i)).toHaveValue('5')
    expect(within(box).getByLabelText(/note de la séance/i)).toHaveValue('4')
    expect(within(box).getByRole('checkbox', { name: 'Passage São Paulo' })).toBeChecked()
    const change = within(box).getByRole('group', { name: /changement de note · passage são paulo/i })
    expect(change).toHaveTextContent('4 → 3')
    expect(within(change).getByRole('combobox', { name: /axe/i })).toHaveValue('experience')
    expect(change).toHaveTextContent(/note actuelle en expérience : aucune/i)
    expect(within(box).getByRole('checkbox', { name: /créer la fiche « paper cut »/i })).toBeChecked()
    expect(box).toHaveTextContent(/pris sur le dos et on m'a pas soumis/)
  })
  it('durée non dite : demandée, enregistrement bloqué tant qu’elle manque', async () => {
    const box = await analyse()
    expect(within(box).getByLabelText(/durée/i)).toHaveValue(null)
    expect(within(box).getByRole('button', { name: /enregistrer/i })).toBeDisabled()
    expect(box).toHaveTextContent(/indique la durée/i)
  })
  it('rien n’est écrit avant confirmation', async () => {
    await analyse()
    expect(api.insertRow).not.toHaveBeenCalled()
    expect(api.assessTechnique).not.toHaveBeenCalled()
  })
})

describe('enregistrement confirmé', () => {
  it('séance, note, compte rendu verbatim, note d’axe et fiche créée ; confirmation après persistance', async () => {
    const box = await analyse()
    await userEvent.type(within(box).getByLabelText(/durée/i), '90')
    await userEvent.click(within(box).getByRole('button', { name: /enregistrer/i }))
    expect(await screen.findByRole('status')).toHaveTextContent(/séance enregistrée ✓/i)
    expect(api.insertRow).toHaveBeenCalledWith('sessions', expect.objectContaining({ session_date: '2026-12-09', duration_min: 90, intensity: 5, technique_ids: ['sp'] }))
    expect(api.updateRow).toHaveBeenCalledWith('sessions', 's-new', expect.objectContaining({ rating: 4 }))
    expect(api.saveSessionReport).toHaveBeenCalledWith('s-new', PO_NOTE, [], null)
    expect(api.assessTechnique).toHaveBeenCalledWith('sp', 'experience', 3)
    expect(api.insertRow).toHaveBeenCalledWith('techniques', expect.objectContaining({ name: 'Paper cut', category: 'Soumissions' }))
  })
  it('choix corrigés : axe Efficacité, fiche non créée, technique décochée', async () => {
    const box = await analyse()
    await userEvent.type(within(box).getByLabelText(/durée/i), '60')
    await userEvent.selectOptions(within(within(box).getByRole('group', { name: /changement de note/i })).getByRole('combobox', { name: /axe/i }), 'efficacy')
    await userEvent.click(within(box).getByRole('checkbox', { name: /créer la fiche/i }))
    await userEvent.click(within(box).getByRole('checkbox', { name: 'Passage São Paulo' }))
    await userEvent.click(within(box).getByRole('button', { name: /enregistrer/i }))
    await screen.findByText(/séance enregistrée ✓/i)
    expect(api.assessTechnique).toHaveBeenCalledWith('sp', 'efficacy', 3)
    expect(api.insertRow).not.toHaveBeenCalledWith('techniques', expect.anything())
    expect(api.insertRow).toHaveBeenCalledWith('sessions', expect.objectContaining({ technique_ids: [] }))
  })
  it('échec partiel : erreur affichée, saisie conservée, la relance ne recrée pas la séance', async () => {
    api.assessTechnique.mockRejectedValueOnce(new Error('API down'))
    const box = await analyse()
    await userEvent.type(within(box).getByLabelText(/durée/i), '90')
    await userEvent.click(within(box).getByRole('button', { name: /enregistrer/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/API down/)
    expect(screen.queryByText(/séance enregistrée ✓/i)).toBeNull()
    expect(screen.getByRole('textbox', { name: /ma note de séance/i })).toHaveValue(PO_NOTE)
    await userEvent.click(within(box).getByRole('button', { name: /réessayer|enregistrer/i }))
    expect(await screen.findByText(/séance enregistrée ✓/i)).toBeInTheDocument()
    expect(api.insertRow.mock.calls.filter(([k]) => k === 'sessions')).toHaveLength(1)
    expect(api.saveSessionReport).toHaveBeenCalledTimes(1)
    expect(api.assessTechnique).toHaveBeenCalledTimes(2)
  })
})

describe('correctif ESG-0061', () => {
  it('« Analyser » amène la proposition à l’écran (mobile)', async () => {
    const scroll = vi.fn()
    Element.prototype.scrollIntoView = scroll
    await analyse()
    expect(scroll).toHaveBeenCalled()
  })
  it('famille devinée proposée dans un menu, modifiable', async () => {
    const box = await analyse()
    const family = within(box).getByRole('combobox', { name: /famille de « paper cut »/i })
    expect(family).toHaveValue('Soumissions')
    await userEvent.type(within(box).getByLabelText(/durée/i), '90')
    await userEvent.selectOptions(family, 'Contrôles et immobilisations')
    await userEvent.click(within(box).getByRole('button', { name: /enregistrer/i }))
    await screen.findByText(/séance enregistrée ✓/i)
    expect(api.insertRow).toHaveBeenCalledWith('techniques', expect.objectContaining({ name: 'Paper cut', category: 'Contrôles et immobilisations' }))
  })
  it('famille introuvable : le combattant doit la choisir avant d’enregistrer', async () => {
    const box = await analyse("Séance d'une heure. On a vu une technique qu'on appelle le moulin. Très bien, 4 sur 5.")
    const family = within(box).getByRole('combobox', { name: /famille de « le moulin »/i })
    expect(family).toHaveValue('')
    expect(within(box).getByRole('button', { name: /enregistrer/i })).toBeDisabled()
    expect(box).toHaveTextContent(/choisis la famille/i)
    await userEvent.selectOptions(family, 'Renversements')
    expect(within(box).getByRole('button', { name: /enregistrer/i })).toBeEnabled()
  })
})

describe('dictée', () => {
  it('reconnaissance vocale disponible : le texte dicté s’ajoute à la note', async () => {
    let instance: { onresult?: (e: unknown) => void; start: () => void; stop: () => void; onend?: () => void; continuous?: boolean; lang?: string } | null = null
    ;(window as unknown as Record<string, unknown>).webkitSpeechRecognition = class {
      continuous = false; interimResults = false; lang = ''; onresult?: (e: unknown) => void; onend?: () => void; onerror?: () => void
      constructor() { instance = this as never }
      start() {} stop() { this.onend?.() }
    }
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: /dicter ma note/i }))
    expect(instance!.lang).toBe('fr-FR')
    act(() => instance!.onresult!({ resultIndex: 0, results: [Object.assign([{ transcript: 'Séance super intense' }], { isFinal: true })] }))
    expect(screen.getByRole('textbox', { name: /ma note de séance/i })).toHaveValue('Séance super intense')
    await userEvent.click(screen.getByRole('button', { name: /arrêter/i }))
    expect(screen.getByRole('button', { name: /dicter ma note/i })).toBeInTheDocument()
  })
  it('sans reconnaissance vocale : invitation au micro du clavier', async () => {
    renderPage()
    expect(await screen.findByText(/micro de ton clavier/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /dicter ma note/i })).toBeNull()
  })
})
