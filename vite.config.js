import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        editor: resolve(__dirname, 'index.html'),
        sample: resolve(__dirname, 'hero-sample.html'),
      },
    },
  },
});
