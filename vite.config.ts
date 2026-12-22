import { readFileSync } from 'node:fs'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  plugins: [vue()],
  define: {
    __SNAPSHOT__: readFileSync(new URL('./public/data.json', import.meta.url), 'utf8'),
  },
  server: {
    fs: { deny: ['**/.secrets/**', '**/.env*', '**/*.{crt,pem}', '**/.git/**', '**/.cache/**'] },
  },
})
