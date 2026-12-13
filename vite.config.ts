import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
export default defineConfig({
  base: './', // relative paths: works on GitHub Pages under any repo name
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
});
