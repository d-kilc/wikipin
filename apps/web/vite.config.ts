import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { SECURITY_HEADERS } from './headers.ts';
import { jsBudget } from './vite/js-budget.ts';
import { practiceDays } from './vite/practice-days.ts';

export default defineConfig({
  // Several pages, so an address that doesn't exist gives an error here too, and not the game.
  appType: 'mpa',
  plugins: [react(), jsBudget(100), practiceDays()],
  // MapLibre finds its background worker by itself, and Vite's bundling for development breaks that.
  optimizeDeps: { exclude: ['maplibre-gl'] },
  // MapLibre alone is about a megabyte before compression. It loads after the first screen, which
  // has a limit of its own above.
  build: {
    chunkSizeWarningLimit: 1100,
    rolldownOptions: { input: ['index.html', 'about.html', '404.html'] },
  },
  // A fixed port, so a second copy fails loudly instead of quietly moving somewhere else.
  server: { port: 5173, strictPort: true },
  // Without headers for other sites, as on the real server. With them, Safari loads fonts twice.
  preview: { port: 4173, strictPort: true, cors: false, headers: SECURITY_HEADERS },
});
