/* eslint-disable react-refresh/only-export-components --
   This is the router config: it intentionally exports `router` (non-component)
   alongside the lazy route components. Fast-refresh of a route table is N/A. */
/**
 * Router definition. Pages are code-split with React.lazy so each feature
 * (and its SVGs / data) loads on demand; the Layout (shell + sidebar) stays
 * eager. A Suspense boundary in the Layout renders the fallback while a route
 * chunk loads.
 */
import { lazy } from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'
import { Layout } from './Layout'

const OverviewPage = lazy(() =>
  import('../features/overview/OverviewPage').then((m) => ({ default: m.OverviewPage })),
)
const MeasurePage = lazy(() =>
  import('../features/measure/MeasurePage').then((m) => ({ default: m.MeasurePage })),
)
const ChainPage = lazy(() =>
  import('../features/chain/ChainPage').then((m) => ({ default: m.ChainPage })),
)
const NarratorsPage = lazy(() =>
  import('../features/narrators/NarratorsPage').then((m) => ({ default: m.NarratorsPage })),
)
const IllalPage = lazy(() =>
  import('../features/illal/IllalPage').then((m) => ({ default: m.IllalPage })),
)
const QuizPage = lazy(() =>
  import('../features/quiz/QuizPage').then((m) => ({ default: m.QuizPage })),
)
const EducationPage = lazy(() =>
  import('../features/education/EducationPage').then((m) => ({ default: m.EducationPage })),
)

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Navigate to="/overview" replace /> },
      { path: 'overview', element: <OverviewPage /> },
      { path: 'measure', element: <MeasurePage /> },
      { path: 'chain', element: <ChainPage /> },
      { path: 'narrators', element: <NarratorsPage /> },
      { path: 'illal', element: <IllalPage /> },
      { path: 'quiz', element: <QuizPage /> },
      { path: 'education', element: <EducationPage /> },
      { path: '*', element: <Navigate to="/overview" replace /> },
    ],
  },
])
