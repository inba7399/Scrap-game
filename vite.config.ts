import { resolve } from 'node:path';
import preact from '@preact/preset-vite';
import { defineConfig } from 'vite';
export default defineConfig({
  root: 'client', plugins: [preact()], publicDir: resolve('client/public'),
  build: { outDir: resolve('dist/web'), emptyOutDir: true, target: 'es2022' },
  server: { port: 5180, strictPort: true, // NOHMR=1: pages do not reload by themselves when a file changes
    hmr: process.env.NOHMR ? false : undefined, proxy: { '/ws': { target: 'ws://localhost:8787', ws: true }, '/find': { target: 'http://localhost:8787' } } },
});
