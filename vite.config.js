import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Build directly into the Firebase Hosting public directory.
export default defineConfig({
  plugins: [react()],
  publicDir: false,
  build: {
    outDir: 'public',
    emptyOutDir: true,
  },
});
