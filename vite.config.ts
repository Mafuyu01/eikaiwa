import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base: './' so the built files work under a GitHub Pages sub-path.
export default defineConfig({
  base: './',
  plugins: [react()],
})
