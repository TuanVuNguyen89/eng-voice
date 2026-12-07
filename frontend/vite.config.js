import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Code shared with the mobile app lives in ../shared and is imported as '@shared/...'.
const shared = fileURLToPath(new URL('../shared', import.meta.url));

// In development, /api goes to the FastAPI backend (run it on port 8000).
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@shared': shared } },
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:8000' },
    fs: { allow: ['.', shared] },
  },
});
