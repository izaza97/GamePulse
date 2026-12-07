import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  // relative base supaya bisa di-host di sub-path mana pun (Vercel, GitHub Pages, dll)
  base: './',
  server: {
    host: true,
    port: 5173,
    // izinkan host preview sandbox (e2b.app) selain localhost
    allowedHosts: true,
  },
})
