/**
 * Router definition. createBrowserRouter for loaders/actions support in
 * future phases (F10 may use loaders to fetch hadith).
 *
 * Lazy: the pages are imported statically in F6 (tiny bundle) — when F8-F11
 * bring real SVGs/zustand, we'll migrate to per-route `lazy:`.
 */
import { createBrowserRouter, Navigate } from 'react-router-dom'
import { Layout } from './Layout'
import { MeasurePage } from '../features/measure/MeasurePage'
import { ChainPage } from '../features/chain/ChainPage'
import { NarratorsPage } from '../features/narrators/NarratorsPage'
import { IllalPage } from '../features/illal/IllalPage'
import { QuizPage } from '../features/quiz/QuizPage'
import { EducationPage } from '../features/education/EducationPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Navigate to="/measure" replace /> },
      { path: 'measure', element: <MeasurePage /> },
      { path: 'chain', element: <ChainPage /> },
      { path: 'narrators', element: <NarratorsPage /> },
      { path: 'illal', element: <IllalPage /> },
      { path: 'quiz', element: <QuizPage /> },
      { path: 'education', element: <EducationPage /> },
      { path: '*', element: <Navigate to="/measure" replace /> },
    ],
  },
])
