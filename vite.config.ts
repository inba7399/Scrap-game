import { resolve } from 'node:path';
import preact from '@preact/preset-vite';
import { defineConfig } from 'vite';
export default defineConfig({
  root: 'client', plugins: [preact()], publicDir: resolve('client/public'),
  build: { outDir: resolve('dist/web'), emptyOutDir: true, target: 'es2022' },
  server: { port: 5180, strictPort: true, proxy: { '/ws': { target: 'ws://localhost:8787', ws: true } } },
});
