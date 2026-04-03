import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/quiz-tenses/', // <-- GANTI JIKA NAMA REPO GITHUB ANDA BUKAN quiz-tenses
})