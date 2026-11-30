import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'package.json'), 'utf-8')) as { version: string };
const BUILD_STAMP = `${pkg.version}-${Date.now().toString(36)}`;

function swVersionPlugin() {
  return {
    name: 'cruoto-sw-version',
    closeBundle() {
      const swPath = path.resolve(__dirname, 'dist', 'sw.js');
      if (fs.existsSync(swPath)) {
        const content = fs.readFileSync(swPath, 'utf-8').replace(/__SW_CACHE_VERSION__/g, BUILD_STAMP);
        fs.writeFileSync(swPath, content, 'utf-8');
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), swVersionPlugin()],
  server: {
    allowedHosts: true,
  },
  define: {
    global: 'globalThis',
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  resolve: {
    alias: {
      buffer: 'buffer',
    },
  },
  optimizeDeps: {
    include: ['buffer'],
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'lucide-react', 'qrcode.react'],
          'vendor-ton': ['@ton/core', '@ton/crypto', '@ton/ton'],
          'vendor-viem': ['viem', '@scure/bip39'],
        },
      },
    },
  },
});
