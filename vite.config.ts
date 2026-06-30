import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  // Served from https://<user>.github.io/contract_outliner/ on GitHub Pages.
  base: '/contract_outliner/',
});
