import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Royal Barber Club',
        short_name: 'Royal Barber',
        description: 'Sistema de gestión integral de Royal Barber Club',
        theme_color: '#16181d',
        background_color: '#f7f7f5',
        display: 'standalone',
        start_url: '/',
        icons: [{ src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      workbox: {
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/api/v1/servicios') || url.pathname.startsWith('/api/v1/combos') || url.pathname.startsWith('/api/v1/sucursales'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'catalogo' },
          },
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/imagenes/'),
            handler: 'CacheFirst',
            options: { cacheName: 'imagenes', expiration: { maxEntries: 30 } },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3000',
      '/archivos': 'http://localhost:3000',
      '/socket.io': { target: 'http://localhost:3000', ws: true },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
  },
});
