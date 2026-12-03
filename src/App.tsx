import { HashRouter, Route, Routes, useLocation } from 'react-router-dom'
import { lazy, Suspense, useEffect } from 'react'
import { StoreProvider } from './lib/store'
import { ToastProvider } from './components/Toast'
import { Layout } from './components/Layout'
import { Diary } from './pages/Diary'
import { VisitForm } from './pages/VisitForm'
const Stats = lazy(() => import('./pages/Stats').then((m) => ({ default: m.Stats })))
import { Settings } from './pages/Settings'
import { GroupDetail } from './pages/GroupDetail'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <StoreProvider>
      <ToastProvider>
        <HashRouter>
          <ScrollToTop />
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Diary />} />
              <Route path="add" element={<VisitForm key="new" />} />
              <Route path="visit/:id" element={<VisitForm />} />
              <Route path="show/:key" element={<GroupDetail kind="show" />} />
              <Route path="venue/:key" element={<GroupDetail kind="venue" />} />
              <Route path="person/:key" element={<GroupDetail kind="person" />} />
              <Route path="stats" element={<Suspense fallback={<p className="py-20 text-center text-muted">Raising the curtain…</p>}><Stats /></Suspense>} />
              <Route path="settings" element={<Settings />} />
              <Route path="*" element={<Diary />} />
            </Route>
          </Routes>
        </HashRouter>
      </ToastProvider>
    </StoreProvider>
  )
}
