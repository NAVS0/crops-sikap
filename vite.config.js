import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// On GitHub Pages the site lives at /<repo-name>/, so the workflow sets VITE_BASE.
// Locally (npm run dev) the base stays "/".
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
})
