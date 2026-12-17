import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { useUI } from '@/store/ui'
import { useLang } from '@/i18n'
import { WorkspaceShell } from '@/components/shell/WorkspaceShell'
import { PublicShell } from '@/components/shell/PublicShell'
import WsHome from '@/pages/ws/Home'
import Projects from '@/pages/ws/Projects'
import ProjectDetail from '@/pages/ws/ProjectDetail'
import Garden from '@/pages/ws/Garden'
import Graph from '@/pages/ws/Graph'
import { JournalEntry, JournalIndex } from '@/pages/ws/Journal'
import Career from '@/pages/ws/Career'
import News from '@/pages/ws/News'
import Studio from '@/pages/ws/Studio'
import FileLab from '@/pages/ws/FileLab'
import Sandbox from '@/pages/ws/Sandbox'
import NotFoundWs from '@/pages/ws/NotFoundWs'
import Planned from '@/pages/ws/Planned'
import { ActivityPage, AiPage, Integrations, LibraryPage, ProfilePage, SettingsPage } from '@/pages/ws/System'
import { PublicOverview } from '@/pages/public/Overview'
import { PublicAbout } from '@/pages/public/About'
import { PublicProject, PublicProjects } from '@/pages/public/Projects'
import { PublicSkills } from '@/pages/public/Skills'
import { PublicJourney } from '@/pages/public/Journey'
import { ContactRedirect, PublicNotFound } from '@/pages/public/common'
import Security from '@/pages/ws/Security'

// Three.js only loads on the unlock page.
const Unlock = lazy(() => import('@/pages/unlock/Unlock'))
// v0.3.0: the collaborator space (one project), outside the owner's workspace
const CollabSpace = lazy(() => import('@/pages/collab/CollabSpace'))

export default function App() {
  const stored = useUI((s) => s.theme)
  const lang = useLang((s) => s.lang)
  // v0.1.20: the public site is a night sky (cosmos, lit 3D scenes), so it is always dark; the
  // private workspace keeps the light/dark choice.
  const { pathname } = useLocation()
  const theme = pathname === '/w' || pathname.startsWith('/w/') ? stored : 'dark'
  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  useEffect(() => { document.documentElement.lang = lang }, [lang])
  // Keyed on language so every page re-renders its strings (formatters read the language outside React).
  return (
    <Routes key={lang}>
      <Route element={<PublicShell />}>
        <Route index element={<PublicOverview />} />
        <Route path="about" element={<PublicAbout />} />
        <Route path="projects" element={<PublicProjects />} />
        <Route path="projects/:id" element={<PublicProject />} />
        <Route path="skills" element={<PublicSkills />} />
        <Route path="journey" element={<PublicJourney />} />
        <Route path="experience" element={<Navigate to="/journey" replace />} />
        {/* "Writing" was replaced by News (workspace, sign-in); technical notes are hidden for now. */}
        <Route path="writing/*" element={<Navigate to="/" replace />} />
        <Route path="knowledge/*" element={<Navigate to="/" replace />} />
        <Route path="contact" element={<ContactRedirect />} />
        {/* v0.2.0's read-only guest page became the collaborator entry in v0.3.0 */}
        <Route path="guest" element={<Navigate to="/unlock?collab" replace />} />
        <Route path="*" element={<PublicNotFound />} />
      </Route>
      <Route path="c" element={<Suspense fallback={<div className="h-dvh bg-bg" />}><CollabSpace /></Suspense>} />
      <Route path="unlock" element={<Suspense fallback={<div className="fixed inset-0 bg-[#050706]" />}><Unlock /></Suspense>} />
      <Route path="login" element={<Navigate to="/unlock" replace />} />
      <Route path="w" element={<WorkspaceShell />}>
        <Route index element={<WsHome />} />
        <Route path="activity" element={<ActivityPage />} />
        <Route path="projects" element={<Projects />} />
        <Route path="projects/:id" element={<ProjectDetail />} />
        <Route path="career" element={<Career />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="garden" element={<Garden />} />
        <Route path="garden/graph" element={<Graph />} />
        <Route path="garden/:id" element={<Garden />} />
        <Route path="journal" element={<JournalIndex />} />
        <Route path="journal/:id" element={<JournalEntry />} />
        <Route path="library" element={<LibraryPage />} />
        <Route path="news" element={<News />} />
        <Route path="studio" element={<Studio />} />
        <Route path="filelab" element={<FileLab />} />
        <Route path="sandbox" element={<Sandbox />} />
        <Route path="ai" element={<AiPage />} />
        <Route path="repo/*" element={<Planned />} />
        <Route path="data/*" element={<Planned />} />
        <Route path="security" element={<Security />} />
        <Route path="integrations" element={<Integrations />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFoundWs />} />
      </Route>
    </Routes>
  )
}
