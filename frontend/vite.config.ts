import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss  from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(),
    tailwindcss(),
  ],
  // server: {
  //   host: '0.0.0.0',
  //   port: Number(process.env.PORT) || 5173,
  //   strictPort: true,
  //   allowedHosts: true,

  //   proxy: {
  //     '/api/auth': {
  //       target: 'http://localhost:5000',
  //       changeOrigin: true,
  //       cookieDomainRewrite: '',
  //     },
  //   },
  // },
})