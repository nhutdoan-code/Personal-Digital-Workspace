import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import pkg from './package.json' with { type: 'json' }

// `--mode preview` builds one self-contained HTML file (used for the hosted preview).
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), ...(mode === 'preview' ? [viteSingleFile()] : [])],
  resolve: { alias: { '@': '/src' } },
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  // Dev: the platform API runs on :8080 (docker compose or `mvn spring-boot:run`).
  server: { proxy: { '/api': { target: process.env.API_URL ?? 'http://localhost:8080', changeOrigin: true, ws: true } } },
}))
