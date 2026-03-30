import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
    exclude: ['node_modules', 'dist'],
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // injectManifest: usa nosso sw.ts customizado (suporta push notifications)
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png'],
      manifest: {
        name: 'Ohmega — Projeto UFMT',
        short_name: 'Ohmega',
        description: 'Plataforma de gestão do Projeto Ohmega — UFMT Engenharia Elétrica',
        theme_color: '#00FFA3',
        background_color: '#121212',
        display: 'standalone',
        start_url: '/dashboard',
        icons: [
          { src: '/pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        rollupFormat: 'iife',
      },
    }),
  ],
})
