import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/**
 * La API vive en otro puerto, así que en desarrollo se proxea `/api` para que
 * el navegador vea un solo origen y el backend no necesite CORS.
 */
export default defineConfig({
  plugins: [react()],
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
});
