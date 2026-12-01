import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'ADMIN_HOME_');
  const target = env.ADMIN_HOME_API_TARGET || 'http://127.0.0.1:8080';
  return { plugins: [react()], build: { rollupOptions: { input: ['admin-home.html', 'admin-portal.html'] } },
    server: { proxy: { '/api': target } } };
});
