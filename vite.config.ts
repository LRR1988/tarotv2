import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { '/api': 'http://127.0.0.1:8788' },
  },
  build: {
    modulePreload: {
      resolveDependencies: (_filename, deps, context) => {
        if (context.hostType !== 'html') return deps;

        const priority = ['react-core-', 'router-', 'index-'];
        const deferred = ['markdown-', 'motion-'];

        const prioritized = deps.filter((dep) => priority.some((p) => dep.includes(p)));
        const normal = deps.filter((dep) => !priority.some((p) => dep.includes(p)) && !deferred.some((d) => dep.includes(d)));

        return [...prioritized, ...normal];
      },
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;

          if (id.includes('react-markdown') || id.includes('remark') || id.includes('rehype')) {
            return 'markdown';
          }

          if (id.includes('framer-motion')) {
            return 'motion';
          }

          if (id.includes('@supabase/')) {
            return 'supabase';
          }

          if (id.includes('lucide-react')) {
            return 'icons';
          }

          if (id.includes('react-router-dom') || id.includes('react-router')) {
            return 'router';
          }

          if (id.includes('react') || id.includes('scheduler')) {
            return 'react-core';
          }
        },
      },
    },
  },
})
