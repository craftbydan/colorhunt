import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: '/colorhunt/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      base: '/colorhunt/',
      scope: '/colorhunt/',
      manifest: {
        name: 'colorhunt',
        short_name: 'colorhunt',
        description: 'A real-world colour hunt game',
        start_url: '/colorhunt/',
        scope: '/colorhunt/',
        display: 'standalone',
        theme_color: '#f5f4f0',
        background_color: '#f5f4f0',
        icons: [
          {
            src: '/colorhunt/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/colorhunt/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: '/colorhunt/icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,json}'],
        globIgnores: ['**/404.html'],
        navigateFallback: '/colorhunt/index.html',
        navigateFallbackAllowlist: [/^\/colorhunt\//],
      },
    }),
  ],
  server: {
    host: 'localhost',
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: 'localhost',
    port: 4173,
    strictPort: true,
  },
  test: {
    environment: 'jsdom',
    globals: false,
    setupFiles: ['./src/test/setup.ts'],
    restoreMocks: true,
    exclude: ['**/node_modules/**', '**/dist/**', 'e2e/**'],
    coverage: {
      provider: 'v8',
      include: ['src/lib/**', 'src/db/**', 'src/components/**', 'src/routes/**'],
      exclude: ['**/*.test.{ts,tsx}', 'src/main.tsx'],
      thresholds: {
        lines: 85,
        functions: 85,
        statements: 85,
        branches: 80,
      },
    },
  },
})
