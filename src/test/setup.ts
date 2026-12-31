import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import 'fake-indexeddb/auto'
import { createElement } from 'react'
import { afterEach, vi } from 'vitest'

vi.mock('@number-flow/react', () => ({
  default: ({ value }: { value: number }) => createElement('span', null, String(value)),
}))

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({
    offlineReady: [false, vi.fn()],
    needRefresh: [false, vi.fn()],
    updateServiceWorker: vi.fn(async () => {}),
  }),
}))

afterEach(() => {
  cleanup()
})
