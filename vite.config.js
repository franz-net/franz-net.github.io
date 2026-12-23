import { defineConfig } from 'vite';

export default defineConfig({
  build: { outDir: 'build', chunkSizeWarningLimit: 800 },
});
