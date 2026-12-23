import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
export default defineConfig({
  base: './', plugins: [react()],
  build: { target: 'es2022', outDir: 'dist', chunkSizeWarningLimit: 3000, rollupOptions: { input: process.env.ARMORY_LAB ? { lab: 'lab.html' } : { app: 'index.html' } } },
  worker: { format: 'es' }, server: { port: 5211, strictPort: true }, test: { include: ['tests/**/*.test.ts'], testTimeout: 60000 },
});
