import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { parseGoogleSheetUrl } from './src/utils/googleSheetUrl';

function googleSheetDevProxy(): Plugin {
  return {
    name: 'google-sheet-dev-proxy',
    configureServer(server) {
      server.middlewares.use('/api/sheet', async (req, res) => {
        const reqUrl = new URL(req.originalUrl ?? '/api/sheet', 'http://localhost');
        const rawUrl = reqUrl.searchParams.get('url') ?? '';
        try {
          const target = parseGoogleSheetUrl(rawUrl);
          const upstream = await fetch(target.xlsxUrl, { redirect: 'follow' });
          const ct = upstream.headers.get('content-type') ?? '';
          if (upstream.ok && !ct.includes('text/html')) {
            res.statusCode = 200;
            res.setHeader('Content-Type', ct);
            res.end(Buffer.from(await upstream.arrayBuffer()));
            return;
          }
          const csvRes = await fetch(target.csvUrl, { redirect: 'follow' });
          res.statusCode = csvRes.ok ? 200 : 403;
          res.setHeader('Content-Type', csvRes.headers.get('content-type') ?? 'text/csv');
          res.end(Buffer.from(await csvRes.arrayBuffer()));
        } catch (err) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'Invalid URL' }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    googleSheetDevProxy(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Tra Cứu Lịch Thi',
        short_name: 'Lịch Thi',
        description:
          'Đọc file Excel lịch thi, tìm kiếm nhanh, sắp xếp môn thi trước và nhắc lịch cá nhân.',
        theme_color: '#2563eb',
        background_color: '#f8fafc',
        display: 'standalone',
        orientation: 'portrait-primary',
        lang: 'vi',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: '/icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          xlsx: ['xlsx'],
          react: ['react', 'react-dom'],
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
