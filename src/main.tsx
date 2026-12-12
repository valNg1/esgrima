import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { targetBlockedReason } from './lib/supabase'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {targetBlockedReason ? (
      <p role="alert" className="p-8 text-center text-bone">{targetBlockedReason}</p>
    ) : (
      <>
        <p className="bg-amber-600 px-3 py-1 text-center text-xs font-semibold text-black">ENVIRONNEMENT UAT — données de test, ne pas utiliser de données réelles</p>
        <App />
      </>
    )}
  </StrictMode>,
)
