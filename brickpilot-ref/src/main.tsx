import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Navigate, redirect, RouterProvider } from 'react-router-dom'
import { App } from './App.tsx'
import './index.css'
import { FormsteadLoading } from './components/FormsteadLoading.tsx'
import { LanguageDocument } from './components/LanguageDocument.tsx'
import { workspacePages } from './lib/workspacePages.ts'

const page = <T extends Record<string, unknown>>(load: () => Promise<T>, name: keyof T) => async () => ({
  Component: (await load())[name] as React.ComponentType,
})

/** Server-verified session loader: unauthenticated visitors are redirected to /access. */
async function requireServerAuth() {
  try {
    const res = await fetch('/api/auth/session', { credentials: 'include' })
    if (!res.ok) return redirect('/access')
    const data = await res.json()
    if (!data?.authenticated) return redirect('/access')
    return null
  } catch {
    return redirect('/access')
  }
}

const Landing = page(() => import('./routes/Landing.tsx'), 'Landing')
const AccessGate = page(() => import('./routes/AccessGate.tsx'), 'AccessGate')
const Brief = page(workspacePages['/workspace'], 'Brief')
const Directions = page(workspacePages['/workspace/directions'], 'Directions')
const Plan = page(workspacePages['/workspace/plan'], 'Plan')
const Massing = page(workspacePages['/workspace/massing'], 'Massing')
const Utilities = page(workspacePages['/workspace/utilities'], 'Utilities')
const FinishesCost = page(workspacePages['/workspace/finishes'], 'FinishesCost')
const VillaDataset = page(workspacePages['/workspace/dataset'], 'VillaDataset')
const Interior = page(workspacePages['/workspace/interior'], 'Interior')
const SocialImpact = page(workspacePages['/workspace/impact'], 'SocialImpact')
const Report = page(workspacePages['/workspace/report'], 'Report')
const Designs = page(() => import('./routes/Designs.tsx'), 'Designs')

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    hydrateFallbackElement: <FormsteadLoading />,
    errorElement: (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-bg text-ink">
        <p>This page could not load.</p>
        <button className="rounded border border-line px-5 py-2" onClick={() => window.location.reload()}>
          Reload page
        </button>
      </div>
    ),
    children: [
      { index: true, lazy: Landing },
      { path: 'access', lazy: AccessGate },
      {
        loader: requireServerAuth,
        children: [
          { path: 'workspace', lazy: Brief },
          { path: 'workspace/directions', lazy: Directions },
          { path: 'workspace/plan', lazy: Plan },
          { path: 'workspace/massing', lazy: Massing },
          { path: 'workspace/utilities', lazy: Utilities },
          { path: 'workspace/finishes', lazy: FinishesCost },
          { path: 'workspace/dataset', lazy: VillaDataset },
          { path: 'workspace/interior', lazy: Interior },
          { path: 'workspace/impact', lazy: SocialImpact },
          { path: 'workspace/report', lazy: Report },
          { path: 'designs', lazy: Designs },
        ],
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageDocument>
      <RouterProvider router={router} />
    </LanguageDocument>
  </StrictMode>,
)
