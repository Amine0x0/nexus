import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // tests, the fake server and test reports are not part of the page: saving them must not reload it
  server: { port: 5180, strictPort: true, watch: { ignored: ['**/tests/**', '**/fake-server/**', '**/test-results/**', '**/playwright-report/**'] } },
});
