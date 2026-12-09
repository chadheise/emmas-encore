import { HashRouter, Route, Routes, useLocation } from 'react-router-dom'
import { lazy, Suspense, useEffect, type ReactNode } from 'react'
import { StoreProvider } from './lib/store'
import { ToastProvider } from './components/Toast'
import { Layout } from './components/Layout'
import { Diary } from './pages/Diary'
import { VisitForm } from './pages/VisitForm'
const YearReview = lazy(() => import('./pages/YearReview').then((m) => ({ default: m.YearReview })))
const SharedRecap = lazy(() => import('./pages/YearReview').then((m) => ({ default: m.SharedRecap })))
const Stats = lazy(() => import('./pages/Stats').then((m) => ({ default: m.Stats })))
import { Settings } from './pages/Settings'
import { GroupDetail } from './pages/GroupDetail'
import { Plans } from './pages/Plans'
import { RateShow } from './pages/RateShow'
const ShowShare = lazy(() => import('./pages/ShowShare').then((m) => ({ default: m.ShowShare })))
const YearsIndex = lazy(() => import('./pages/YearReview').then((m) => ({ default: m.YearsIndex })))

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function Lazy({ children }: { children: ReactNode }) {
  return <Suspense fallback={<p className="py-20 text-center text-muted">Raising the curtain…</p>}>{children}</Suspense>
}

export default function App() {
  return (
    <StoreProvider>
      <ToastProvider>
        <HashRouter>
          <ScrollToTop />
          <Routes>
            <Route
              path="recap/:data"
              element={
                <Lazy>
                  <SharedRecap />
                </Lazy>
              }
            />
            <Route element={<Layout />}>
              <Route index element={<Diary />} />
              <Route path="add" element={<VisitForm key="new" />} />
              <Route path="visit/:id" element={<VisitForm />} />
              <Route path="show/:key" element={<GroupDetail kind="show" />} />
              <Route path="venue/:key" element={<GroupDetail kind="venue" />} />
              <Route path="person/:key" element={<GroupDetail kind="person" />} />
              <Route
                path="stats"
                element={
                  <Lazy>
                    <Stats />
                  </Lazy>
                }
              />
              <Route
                path="review"
                element={
                  <Lazy>
                    <YearsIndex />
                  </Lazy>
                }
              />
              <Route
                path="review/:year"
                element={
                  <Lazy>
                    <YearReview />
                  </Lazy>
                }
              />
              <Route path="plans" element={<Plans />} />
              <Route path="rate/:id" element={<RateShow />} />
              <Route
                path="share/:id"
                element={
                  <Lazy>
                    <ShowShare />
                  </Lazy>
                }
              />
              <Route path="settings" element={<Settings />} />
              <Route path="*" element={<Diary />} />
            </Route>
          </Routes>
        </HashRouter>
      </ToastProvider>
    </StoreProvider>
  )
}
