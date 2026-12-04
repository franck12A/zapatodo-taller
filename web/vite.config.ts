/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * La API vive en otro puerto, así que en desarrollo se proxea `/api` para que
 * el navegador vea un solo origen y el backend no necesite CORS.
 *
 * En modo test (Vitest) no se carga el plugin de PWA: los tests no generan
 * service worker ni manifest.
 */
export default defineConfig(({ mode }) => {
  const testing = mode === 'test';

  return {
    plugins: [
      react(),
      ...(testing
        ? []
        : [
            VitePWA({
              registerType: 'autoUpdate',
              includeAssets: ['favicon.svg', 'icons/apple-touch-icon-180.png'],
              manifest: {
                name: 'Zapatodo Taller',
                short_name: 'Zapatodo',
                description: 'Órdenes, retiros e insumos del taller de calzado.',
                lang: 'es',
                start_url: '/',
                scope: '/',
                display: 'standalone',
                background_color: '#f3eee4',
                theme_color: '#f3eee4',
                icons: [
                  {
                    src: '/icons/icon-192.png',
                    sizes: '192x192',
                    type: 'image/png',
                  },
                  {
                    src: '/icons/icon-512.png',
                    sizes: '512x512',
                    type: 'image/png',
                  },
                  {
                    src: '/icons/icon-maskable-512.png',
                    sizes: '512x512',
                    type: 'image/png',
                    purpose: 'maskable',
                  },
                ],
              },
              workbox: {
                // Precachea solo el shell estático.
                globPatterns: ['**/*.{js,css,html,woff2,svg,png}'],
                navigateFallback: '/index.html',
                // Las rutas de la API nunca caen en el shell ni se cachean: el
                // stock y las órdenes tienen que venir frescos del servidor.
                navigateFallbackDenylist: [/^\/api\//],
                runtimeCaching: [],
              },
            }),
          ]),
    ],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://localhost:3000',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
      },
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      css: false,
    },
  };
});
