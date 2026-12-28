import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // A fixed port, so a second copy fails loudly instead of quietly moving somewhere else.
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
});
