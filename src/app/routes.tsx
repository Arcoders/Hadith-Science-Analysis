/**
 * Router definition. createBrowserRouter para soporte de loaders/actions
 * en fases futuras (F10 podrá usar loaders para fetch de hadith).
 *
 * Lazy: las páginas se importan estáticamente en F6 (bundle tiny) — cuando
 * F8-F11 metan SVGs/zustand reales, migraremos a `lazy:` por route.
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
