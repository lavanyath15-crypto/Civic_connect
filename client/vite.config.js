import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [tailwindcss()],
  // API_PROXY_TARGET lets a second copy of the site talk to an API on another port; the default is port 5000.
  server: { proxy: { '/api': process.env.API_PROXY_TARGET || 'http://127.0.0.1:5000' } }
});
