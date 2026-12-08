import react from '@vitejs/plugin-react'
import process from 'node:process'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react()],
    server: {
      proxy: {
        '/customer/buytickets': {
          target: env.VITE_THEATER_API_URL || 'http://localhost:8080',
          changeOrigin: true,
        },
        '/theater': {
          target: env.VITE_THEATER_API_URL || 'http://localhost:8080',
          changeOrigin: true,
        },
        '/admin': {
          target: env.VITE_THEATER_API_URL || 'http://localhost:8080',
          changeOrigin: true,
        },
        '/findmovie': {
          target: env.VITE_THEATER_API_URL || 'http://localhost:8080',
          changeOrigin: true,
        },
        '/shows': {
          target: env.VITE_THEATER_API_URL || 'http://localhost:8080',
          changeOrigin: true,
        },
        '/customer': {
          target: env.VITE_CUSTOMER_API_URL || 'http://localhost:8083',
          changeOrigin: true,
        },
      },
    },
  }
})
