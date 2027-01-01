import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // GitHub Pages serves the site from a folder with the name of the repository: BASE=/open-family-archive/
  base: process.env.BASE || '/',
  plugins: [react()],
  build: { target: 'es2022', chunkSizeWarningLimit: 1500 },
})
