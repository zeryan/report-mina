import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/report-mina/',
  build: {
    rollupOptions: {
      output: {
        // Flat output - no assets/ subdirectory
        entryFileNames: '[name]-[hash].js',
        chunkFileNames: '[name]-[hash].js',
        assetFileNames: '[name]-[hash].[ext]',
      }
    }
  }
})
