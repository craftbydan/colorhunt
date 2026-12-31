import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  applyTheme,
  getStoredTheme,
  resolveTheme,
  setStoredTheme,
  THEME_STORAGE_KEY,
} from './theme'

function stubMatchMedia(matches: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  )
}

describe('theme', () => {
  afterEach(() => {
    window.localStorage.clear()
    delete document.documentElement.dataset.theme
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('defaults to system when nothing is stored', () => {
    expect(getStoredTheme()).toBe('system')
  })

  it('reads valid stored theme preferences', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    expect(getStoredTheme()).toBe('dark')
    window.localStorage.setItem(THEME_STORAGE_KEY, 'light')
    expect(getStoredTheme()).toBe('light')
    window.localStorage.setItem(THEME_STORAGE_KEY, 'system')
    expect(getStoredTheme()).toBe('system')
  })

  it('falls back to system for invalid stored values', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'purple')
    expect(getStoredTheme()).toBe('system')
  })

  it('falls back to system when localStorage.getItem throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(getStoredTheme()).toBe('system')
  })

  it('stores theme preference and swallows throwing localStorage.setItem', () => {
    setStoredTheme('dark')
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded')
    })
    expect(() => setStoredTheme('light')).not.toThrow()
  })

  it('resolves explicit and system preferences', () => {
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
  })

  it('applies resolved theme to document.documentElement.dataset.theme', () => {
    stubMatchMedia(true)
    expect(applyTheme('system')).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')

    stubMatchMedia(false)
    expect(applyTheme('system')).toBe('light')
    expect(document.documentElement.dataset.theme).toBe('light')

    expect(applyTheme('dark')).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })
})
