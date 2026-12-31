import { createBrowserRouter, type RouteObject } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { AppShell } from './components/AppShell'
import { ErrorBoundary, ErrorFallback, StorageGate } from './components/Guards'
import { BrowsePage } from './routes/BrowsePage'
import { EditorPage } from './routes/EditorPage'
import { LibraryPage } from './routes/LibraryPage'
import { NotFoundPage } from './routes/NotFoundPage'

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    errorElement: <ErrorFallback />,
    children: [
      { index: true, element: <BrowsePage /> },
      { path: 'library', element: <LibraryPage /> },
      { path: 'palettes/new', element: <EditorPage /> },
      { path: 'palettes/:id/edit', element: <EditorPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

const router = createBrowserRouter(routes, { basename: import.meta.env.BASE_URL })

export function App() {
  return (
    <ErrorBoundary>
      <StorageGate>
        <RouterProvider router={router} />
      </StorageGate>
    </ErrorBoundary>
  )
}
