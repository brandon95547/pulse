// The browser app. In development the server (server/index.js) runs Vite
// inside itself, so `npm run dev` is one process on one port.
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// `--mode hosted` builds the app sold on skylanex.com, which is served under /pulse/.
export default defineConfig(({ mode }) => ({
  base: mode === 'hosted' ? '/pulse/' : '/',
  plugins: [react(), tailwindcss()],
  build: { target: 'es2022' },
  test: {
    include: ['src/**/*.test.{js,jsx}', 'server/**/*.test.js'],
  },
}));
