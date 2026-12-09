/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// BASE_PATH lets the same build serve from a sub-path (e.g. GitHub Pages: /emmas-encore/).
const base = process.env.BASE_PATH ?? '/'

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Emma’s Encore',
        short_name: 'Encore',
        description: "See it. Save it. Score it. Emma's diary of every show she sees: ratings, seats, stats and more.",
        theme_color: '#E8457A',
        background_color: '#FFF1F5',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '.',
        scope: '.',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
      },
    }),
  ],
  build: {
    rolldownOptions: {
      output: {
        // Libraries get their own files, which stay cached in the browser when only the app's code changes.
        codeSplitting: {
          groups: [
            // React first (higher priority), or it would be pulled into the charts file along with Recharts.
            { name: 'react', priority: 2, test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/ },
            {
              name: 'charts',
              priority: 1,
              test: /node_modules[\\/](recharts|d3-[a-z]+|victory-vendor|@reduxjs|redux|reselect|immer|es-toolkit|decimal\.js-light)[\\/]/,
            },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // Playwright's browser tests live in e2e/ and run with `npm run e2e`.
    exclude: ['**/node_modules/**', 'e2e/**'],
    globals: true,
  },
})
