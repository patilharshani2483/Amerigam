import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { hoverOnlyPointer } from './build/hoverOnlyPointer';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const api = env.VITE_DEV_API_TARGET || 'http://localhost:4000';
  return {
    plugins: [react()],
    // hover looks only on devices that can hover: no 'stuck' hover after a tap on phones
    css: { postcss: { plugins: [hoverOnlyPointer()] } },
    // Vercel has no WebSockets: the app polls there. Anywhere else it uses Socket.IO.
    define: { 'import.meta.env.VITE_REALTIME': JSON.stringify(env.VITE_REALTIME || (process.env.VERCEL ? 'poll' : 'socket')) },
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: {
      port: 5173,
      proxy: {
        '/api': { target: api, changeOrigin: true },
        '/uploads': { target: api, changeOrigin: true },
        '/socket.io': { target: api, ws: true, changeOrigin: true },
      },
    },
    build: {
      target: 'es2022',
      sourcemap: false,
      // three.js (~1.1 MB raw / 330 KB gzip) is its own lazy chunk, loaded only by the wide-screen login scene.
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            motion: ['framer-motion'],
            three: ['three', '@react-three/fiber', '@react-three/drei'],
            gsap: ['gsap'],
          },
        },
      },
    },
  };
});
