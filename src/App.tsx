import { createBrowserRouter, type RouteObject } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { AppShell } from './components/AppShell'
import { BrowsePage } from './routes/BrowsePage'
import { EditorPage } from './routes/EditorPage'
import { LibraryPage } from './routes/LibraryPage'

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <BrowsePage /> },
      { path: 'library', element: <LibraryPage /> },
      { path: 'palettes/new', element: <EditorPage /> },
      { path: 'palettes/:id/edit', element: <EditorPage /> },
    ],
  },
]

const router = createBrowserRouter(routes)

export function App() {
  return <RouterProvider router={router} />
}
