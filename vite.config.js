import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import fs from 'fs';

const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'package.json'), 'utf8'));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: '/',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version || '1.0.4'),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(rawId) {
          const id = rawId.replace(/\\/g, '/');
          if (id.includes('/node_modules/react/') || id.includes('/node_modules/react-dom/') || id.includes('/node_modules/scheduler/')) {
            return 'vendor';
          }
          if (id.includes('/src/locales/en')) return 'locale-en';
          if (id.includes('/src/locales/hi')) return 'locale-hi';
          if (id.includes('/src/components/admin/PdfBookMaker')) return 'admin-pdf';
          if (id.includes('/src/components/admin/')) return 'admin';
          if (id.includes('/src/components/ai/')) return 'ai-chat';
          if (
            id.includes('/src/components/kp/') ||
            id.includes('/src/components/numerology/') ||
            id.includes('/src/components/matchmaking/')
          ) {
            return 'astro-modes';
          }
          if (id.includes('/node_modules/')) return 'vendor-deps';
        },
      },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: `http://127.0.0.1:${process.env.JYOTISH_PORT || 3456}`,
        changeOrigin: true,
      },
    },
  },
});
