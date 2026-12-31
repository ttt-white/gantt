import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  // Relative assets keep hash links working under any Pages repository name.
  base: './',
  plugins: [vue(), react()],
  build: { outDir: '../../dist', emptyOutDir: true }
})
