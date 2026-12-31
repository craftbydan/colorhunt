import { createBrowserRouter, type RouteObject } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { AppShell } from './components/AppShell'
import { ErrorBoundary, ErrorFallback, StorageGate } from './components/Guards'
import { DailyPage } from './routes/DailyPage'
import { FriendsPage } from './routes/FriendsPage'
import { HistoryPage } from './routes/HistoryPage'
import { HomePage } from './routes/HomePage'
import { NotFoundPage } from './routes/NotFoundPage'
import { RoomPage } from './routes/RoomPage'
import { SoloPage } from './routes/SoloPage'

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    errorElement: <ErrorFallback />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'solo', element: <SoloPage /> },
      { path: 'daily', element: <DailyPage /> },
      { path: 'friends', element: <FriendsPage /> },
      { path: 'r/:code', element: <RoomPage /> },
      { path: 'history', element: <HistoryPage /> },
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
