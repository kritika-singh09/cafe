import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // The API is proxied, so the browser sees one origin in development and preview.
  const proxy = { '/api': env.API_PROXY_TARGET || 'http://localhost:4000' };
  // Port 3000 matches the backend's default APP_URL, which emailed links point to.
  return {
    plugins: [react()],
    server: { port: 3000, strictPort: true, proxy },
    preview: { port: 3000, strictPort: true, proxy },
  };
});
