import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Build directly into the Firebase Hosting public directory.
// viteSingleFile keeps the output as one self-contained index.html so the app
// can still be opened directly via file:// (see AcceptanceInspection.cmd).
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  publicDir: false,
  build: {
    outDir: 'public',
    emptyOutDir: true,
  },
});
