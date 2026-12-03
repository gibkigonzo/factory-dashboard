/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const host = process.env.TAURI_DEV_HOST

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },

  // Zależności ładowane dynamicznie przygotowujemy z góry, żeby zimny serwer nie przeładowywał strony w trakcie startu (e2e).
  optimizeDeps: {
    include: [
      '@tauri-apps/api/core',
      '@tauri-apps/api/mocks',
      '@tanstack/react-query',
      'react-router',
      'react-dom/client',
      'class-variance-authority',
      'cn',
      'lucide-react',
      'next-themes',
      'radix-ui',
      'sonner',
    ],
  },

  // Ustawienia dla `tauri dev` i `tauri build`: stały port, błędy Rusta widoczne w terminalu.
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host ? { protocol: 'ws', host, port: 1421 } : undefined,
    warmup: { clientFiles: ['./src/main.tsx', './src/mocks/ipc.ts', './src/router/index.ts'] },
    watch: { ignored: ['**/src-tauri/**'] },
  },

  test: {
    environment: 'happy-dom',
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.js'],
  },
})
