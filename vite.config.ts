import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
export default defineConfig(({ mode }) => ({
  base: mode === 'pages' ? '/StackShot/' : '/',
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  plugins: [react(), tailwindcss()],
  server: { host: '127.0.0.1', watch: { ignored: ['**/.stackshot/**'] } },
  preview: { host: '127.0.0.1' },
  build: { chunkSizeWarningLimit: 700, outDir: mode === 'pages' ? 'dist-web' : 'dist' },
}))
