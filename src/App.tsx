import Presentes from './pages/Presentes'
import Culture from './pages/Culture'
import Planning from './pages/Planning'
import GiftProvider from './components/GiftProvider'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import SessionProvider from './components/SessionProvider'
import AccessGate from './components/AccessGate'
import Layout from './components/Layout'
import Login from './pages/Login'
import Signup from './pages/Signup'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import Account from './pages/Account'
import Dashboard from './pages/Dashboard'
import ChiefOfStaff from './pages/ChiefOfStaff'
import Library from './pages/Library'
import Reference from './pages/Reference'
import CrossReferences from './pages/CrossReferences'
import Journal from './pages/Journal'
import VoiceNotePage from './pages/VoiceNotePage'
import Lessons from './pages/Lessons'
import SeasonPage from './pages/SeasonPage'
import Chains from './pages/Chains'
import Admin from './pages/Admin'
import Capsule from './pages/Capsule'
import Resources from './pages/Resources'
import IntensityPage from './pages/IntensityPage'
import BaggagePage from './pages/BaggagePage'
import ProgressionPage from './pages/ProgressionPage'
import ProfileDetailPage from './pages/ProfileDetailPage'
import ConquistasPage from './pages/ConquistasPage'
import Inspiration from './pages/Inspiration'
import AvatarPilot from './pages/AvatarPilot'

export default function App() {
  return (
    <SessionProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/avatar-pilote" element={<AvatarPilot />} />
          <Route path="/inscription" element={<Signup />} />
          <Route path="/mot-de-passe-oublie" element={<ForgotPassword />} />
          <Route path="/nouveau-mot-de-passe" element={<ResetPassword />} />
          <Route element={<AccessGate><GiftProvider><Layout /></GiftProvider></AccessGate>}>
            <Route index element={<Dashboard />} />
            <Route path="intensite" element={<IntensityPage />} />
            <Route path="bagage" element={<BaggagePage />} />
            <Route path="progression" element={<ProgressionPage />} />
            <Route path="profil-detaille" element={<ProfileDetailPage />} />
            <Route path="conquistas" element={<ConquistasPage />} />
            <Route path="chief-of-staff" element={<ChiefOfStaff />} />
            <Route path="bibliotheque" element={<Library />} />
            <Route path="capsule/:id" element={<Capsule />} />
            <Route path="ressources" element={<Resources />} />
            <Route path="presentes" element={<Presentes />} />
            <Route path="inspiration" element={<Inspiration />} />
            <Route path="culture" element={<Culture />} />
            <Route path="planning" element={<Planning />} />
            <Route path="referentiel" element={<Reference />} />
            <Route path="correspondances" element={<CrossReferences />} />
            <Route path="journal" element={<Journal />} />
            <Route path="note-audio" element={<VoiceNotePage />} />
            <Route path="cours" element={<Lessons />} />
            <Route path="saison" element={<SeasonPage />} />
            <Route path="enchainements" element={<Chains />} />
            <Route path="compte" element={<Account />} />
            <Route path="admin" element={<AccessGate staffOnly><Admin /></AccessGate>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </SessionProvider>
  )
}
