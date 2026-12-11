import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // GitHub Pages needs the repository path; Vercel serves from the domain root.
  base: process.env.GITHUB_ACTIONS ? '/ARZIL-AI-STUDIO/' : '/',
})
