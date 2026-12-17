/**
 * Purpose: Configures Vite with the React and Tailwind CSS v4 plugins, a dev-server proxy that
 * forwards /api to the backend (so session cookies stay same-origin in development), and build
 * output.
 */
import process from 'node:process'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // '' prefix also reads non-VITE_ vars; they are used here only and never reach the browser.
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        '/api': { target: env.DEV_API_PROXY_TARGET || 'http://localhost:3000', changeOrigin: true },
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: false, // a source map would publish the original code
    },
  }
})
