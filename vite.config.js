import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    // Em desenvolvimento, /api vai para o backend Java (porta 8000). Como o navegador fala com o Vite
    // (mesma origem), o cabeçalho Origin é removido: o CORS do backend só importa em produção.
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        configure: (proxy) => proxy.on('proxyReq', (req) => req.removeHeader('origin')),
      },
    },
  },
});
