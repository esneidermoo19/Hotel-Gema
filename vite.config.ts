import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 3000,
    // En desarrollo la API corre aparte (npm run dev la arranca también).
    proxy: { '/api': 'http://localhost:4000' },
  },
});
