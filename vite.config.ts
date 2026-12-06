import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  server: {
    watch: {
      // _local/ guarda material que não faz parte do app (zips, PDFs, logos). Sem este ignore o
      // Vite observa esses arquivos e, no Windows, chegou a cair com EBUSY.
      ignored: ['**/_local/**', '**/.claude/**', '**/.playwright-mcp/**'],
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
    // Os testes de página renderizam telas inteiras no jsdom; com a máquina (ou o CI) ocupada, o limite
    // padrão de 5 s estoura em testes que passam em 2 s numa máquina livre.
    testTimeout: 15000,
    // Fuso fixo: as telas de agenda e de dashboard misturam datas do banco (`AAAA-MM-DD`) com o
    // relógio local, e o resultado de alguns cálculos muda com o fuso. O CI roda em UTC; assim a
    // máquina de quem desenvolve (UTC-4) dá o mesmo resultado que ele.
    env: { TZ: 'UTC' },
    exclude: ['node_modules', 'dist', '_local/**'],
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
        name: 'Ohmega — Mobilidade elétrica UFMT',
        short_name: 'Ohmega',
        description:
          'Equipe de mobilidade elétrica da Engenharia Elétrica da UFMT. Aqui organizamos projetos, horas, agenda e almoxarifado.',
        theme_color: '#202020',
        background_color: '#202020',
        display: 'standalone',
        start_url: '/dashboard',
        icons: [
          { src: '/pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        rollupFormat: 'iife',
      },
    }),
  ],
})
