import { existsSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

if (existsSync('../../.env')) process.loadEnvFile('../../.env');

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Запросы фронта на /api уходят на бэкенд — не нужен CORS в разработке
    proxy: {
      '/api': `http://localhost:${process.env.PORT ?? 3000}`,
    },
  },
});
