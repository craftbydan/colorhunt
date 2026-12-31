import { defineConfig, devices } from '@playwright/test'

const nodeProcess = (globalThis as { process?: { env?: Record<string, string | undefined> } })
  .process
const isPreview = nodeProcess?.env?.E2E_TARGET === 'preview'
const baseURL = isPreview ? 'http://localhost:4173/colorhunt/' : 'http://localhost:5173/colorhunt/'

export default defineConfig({
  testDir: 'e2e',
  reporter: 'list',
  use: {
    baseURL,
  },
  webServer: {
    command: isPreview ? 'npm run build && vite preview' : 'npm run dev',
    url: baseURL,
    reuseExistingServer: true,
  },
  projects: [
    {
      name: 'mobile-390',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
      },
    },
    {
      name: 'desktop-1440',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
})
