import { useEffect, useRef, useState } from 'react'

/* ESG-0060 — Dictée par la reconnaissance vocale du navigateur (gratuite, sans service distant payant).
   Repli : le micro du clavier du téléphone dans le champ de texte. */
type Result = { transcript: string }
type RecognitionEvent = { resultIndex: number; results: ArrayLike<ArrayLike<Result> & { isFinal: boolean }> }
interface Recognition {
  continuous: boolean; interimResults: boolean; lang: string
  onresult?: (e: RecognitionEvent) => void; onend?: () => void; onerror?: (e: { error?: string }) => void
  start(): void; stop(): void
}
type RecognitionCtor = new () => Recognition

function recognitionCtor(): RecognitionCtor | null {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export default function VoiceDictation({ onText }: { onText: (text: string) => void }) {
  const [listening, setListening] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const ref = useRef<Recognition | null>(null)
  const Ctor = recognitionCtor()
  useEffect(() => () => ref.current?.stop(), [])
  if (!Ctor) return <p className="text-sm text-ash">Pour dicter, touche le micro de ton clavier dans le champ ci-dessous.</p>
  function start() {
    setError(null)
    const r = new Ctor!()
    r.lang = 'fr-FR'; r.continuous = true; r.interimResults = false
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) onText(e.results[i][0].transcript.trim())
    }
    r.onerror = (e) => setError(e.error === 'not-allowed' ? 'Micro refusé : autorise-le dans ton navigateur, ou utilise le micro du clavier.' : 'Dictée interrompue. Réessaie ou utilise le micro du clavier.')
    r.onend = () => setListening(false)
    ref.current = r
    r.start()
    setListening(true)
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      {listening
        ? <button type="button" className="btn-primary animate-pulse" onClick={() => ref.current?.stop()}>■ Arrêter la dictée</button>
        : <button type="button" className="btn-primary" onClick={start}>🎙 Dicter ma note</button>}
      {listening && <span className="text-sm text-gold-light">J’écoute… parle naturellement, puis arrête.</span>}
      {error && <p className="text-sm text-red-400">{error}</p>}
    </div>
  )
}
