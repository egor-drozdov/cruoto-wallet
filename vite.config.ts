import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';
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

/** Dev server only: allow the local test chain in the Content Security Policy when VITE_DEV_EVM_RPC is set. */
function devChainCspPlugin(devRpc: string | undefined) {
  return {
    name: 'cruoto-dev-chain-csp',
    apply: 'serve' as const,
    transformIndexHtml(html: string) {
      if (!devRpc) return html;
      return html.replace('connect-src ', `connect-src ${new URL(devRpc).origin} `);
    },
  };
}

/**
 * The rewards server address goes into the Content Security Policy exactly, instead of any *.workers.dev.
 * Without VITE_REWARDS_API the wildcard is removed too: the app then makes no calls to a rewards server.
 */
function rewardsCspPlugin(api: string | undefined) {
  return {
    name: 'cruoto-rewards-csp',
    apply: 'build' as const,
    transformIndexHtml(html: string) {
      const origin = api ? new URL(api).origin : '';
      // Used twice: connect-src (API) and img-src (gift stickers).
      return html.replaceAll(' https://*.workers.dev', origin ? ` ${origin}` : '');
    },
  };
}

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [
    react(),
    swVersionPlugin(),
    devChainCspPlugin(loadEnv(mode, process.cwd(), '').VITE_DEV_EVM_RPC),
    rewardsCspPlugin(loadEnv(mode, process.cwd(), '').VITE_REWARDS_API),
  ],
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
    include: ['buffer', '@ton/ton/dist/wallets/v5r1/WalletContractV5R1'],
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        // A function, not a map: a map only catches the bare package name, so react-dom/client
        // (the 200 KB renderer) used to land in the main chunk.
        manualChunks(id: string) {
          // The Buffer polyfill gets its own chunk, imported first by the entry, so it runs before
          // vendor-ton: the TON libraries read the global Buffer as soon as their chunk loads.
          if (id.endsWith('/src/polyfills.ts') || /node_modules\/(buffer|base64-js|ieee754)\//.test(id)) return 'polyfills';
          if (!id.includes('node_modules')) return undefined;
          if (/node_modules\/(react|react-dom|scheduler|lucide-react|qrcode\.react)\//.test(id)) return 'vendor-react';
          if (/node_modules\/@ton\/(core|crypto|crypto-primitives)\//.test(id)) return 'vendor-ton';
          // Only the wallet contracts of @ton/ton go to the start bundle; its client (zod, axios) stays lazy.
          if (/node_modules\/@ton\/ton\/dist\/wallets\//.test(id)) return 'vendor-ton';
          if (/node_modules\/(viem|@scure\/bip39)\//.test(id)) return 'vendor-viem';
          return undefined;
        },
      },
    },
  },
}));
