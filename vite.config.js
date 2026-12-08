import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => ({
  base: '/pokejos_signboard/',

  plugins: [
    react(),
    tailwindcss(),

    VitePWA({
      strategies: 'generateSW',
      injectRegister: 'script',
      registerType: 'prompt',
      manifest: false,
      scope: '/pokejos_signboard/',

      workbox: {
        cacheId: `pokejos-signboard-${mode}`,

        globPatterns: [
          '**/*.{html,js,css,woff,woff2,ttf,otf,svg,png,jpg,jpeg,webp,ico}'
        ],

        maximumFileSizeToCacheInBytes:
          5 * 1024 * 1024,

        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: false,

        runtimeCaching: [
          {
            urlPattern: ({ request }) =>
              request.destination === 'image',

            handler: 'StaleWhileRevalidate',

            options: {
              cacheName:
                `pokejos-images-${mode}-v1`,

              cacheableResponse: {
                statuses: [0, 200]
              },

              expiration: {
                maxEntries: 30,
                purgeOnQuotaError: true
              }
            }
          }
        ]
      },

      devOptions: {
        enabled: false
      }
    })
  ]
}));