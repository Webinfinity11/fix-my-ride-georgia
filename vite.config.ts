import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { readFileSync } from "node:fs";
import { mapLayerCountsPlugin } from "./scripts/map-layer-counts.mjs";
import { routeLoadingPlugin } from "./scripts/route-loading.mjs";
import { injectServiceImagePreload } from "./scripts/service-image-preload.mjs";
import { injectCategoryBootShells } from "./scripts/category-boot-shell.mjs";

// Public category headings cached from the last verified build. React refreshes metadata and
// listings from the database; this cache only avoids a blank first screen.
// Refresh after a full build with node scripts/update-category-boot-data.mjs.
const categoryBootData = JSON.parse(readFileSync(path.resolve(__dirname, "scripts/category-boot-data.json"), "utf8"));
import { componentTagger } from "lovable-tagger";
import { VitePWA } from 'vite-plugin-pwa';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    proxy: {
      '/api/fuel-prices': {
        target: 'https://fuel-prices-backend.onrender.com',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api\/fuel-prices/, '/api/fuel-prices'),
      },
      '/api/health': {
        target: 'https://fuel-prices-backend.onrender.com',
        changeOrigin: true,
        secure: false,
      },
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  build: {
    target: 'es2020',
    sourcemap: mode !== 'production',
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          // clsx + tailwind-merge + cva power the `cn()` helper used by almost
          // every component (eager graph). They MUST live in their own tiny
          // chunk — otherwise Rollup folds clsx into charts-vendor (recharts
          // also depends on it), and the eager entry then statically imports
          // the whole ~384KB charts chunk just to get clsx. Keeping them here
          // makes charts-vendor truly lazy-only (homepage no longer downloads it).
          'utils-vendor': ['clsx', 'tailwind-merge', 'class-variance-authority'],
          'ui-vendor': ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu', '@radix-ui/react-select'],
          'query-vendor': ['@tanstack/react-query'],
          'form-vendor': ['react-hook-form', 'zod'],
          'map-vendor': ['leaflet', 'react-leaflet'],
          'supabase': ['@supabase/supabase-js'],
          'embla': ['embla-carousel-react'],
          'helmet': ['react-helmet-async'],
          // recharts pulled in by FuelPriceHistory + admin charts; split out so
          // pages that don't use it don't pay the ~384KB tax.
          'charts-vendor': ['recharts'],
          'date-vendor': ['date-fns'],
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
  // Strip console.* and debugger statements from production builds.
  // Prevents leaking PII (user IDs, JWTs, session data) into browser console.
  esbuild: mode === 'production' ? { drop: ['console', 'debugger'] } : undefined,
  plugins: [
    mapLayerCountsPlugin(__dirname),
    routeLoadingPlugin(),
    {
      name: 'category-boot-shell',
      apply: 'build',
      transformIndexHtml(html: string) {
        const recovery = readFileSync(path.resolve(__dirname, 'public/app-recovery.js'), 'utf8');
        const guarded = html.replace('<!-- App update recovery -->', `<script id="app-update-recovery">${recovery}</script>`);
        return injectServiceImagePreload(injectCategoryBootShells(guarded, categoryBootData.header, categoryBootData.categories), JSON.parse(readFileSync(path.resolve(__dirname, "scripts/service-boot-data.json"), "utf8")), categoryBootData.header);
      },
    },
    react(),
    mode === 'development' &&
    componentTagger(),
    VitePWA({
      registerType: 'autoUpdate',
      // Inject the service-worker registration as a deferred external script so
      // it doesn't sit render-blocking in <head> (PSI: "render-blocking
      // requests"). SW registration is not needed for first paint.
      injectRegister: false, // public/registerSW.js explicitly checks for updates on load.
      includeAssets: ['icons/service-pin.png', 'fixup-logo.jpg'],
      manifest: {
        name: 'FixUp - ავტოსერვისების პლატფორმა',
        short_name: 'FixUp',
        description: 'პლატფორმა, რომელიც აკავშირებს ავტომობილის ხელოსნებს და მომხმარებლებს',
        theme_color: '#0f172a',
        background_color: '#ffffff',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/',
        icons: [
          {
            src: '/icons/service-pin.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable'
          },
          {
            src: '/icons/service-pin.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        // External registration has no virtual-module helper to activate a waiting SW.
        // Claim clients after installation; the next navigation uses the new shell.
        skipWaiting: true,
        clientsClaim: true,
        // precacheAndRoute runs before runtimeCaching. Its default directory
        // index would serve / from the precache even with the denylist below.
        directoryIndex: null,
        importScripts: ['/sw-cleanup.js'],
        // Every online navigation must revalidate its own document. A cached
        // universal shell can reference deleted chunks after deployment.
        navigateFallbackDenylist: [/./],
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024, // 5MB limit
        // Precache ONLY the tiny app shell (html/css/manifest). Previously this
        // globbed **/*.js + all images, so the service worker downloaded the
        // ENTIRE ~2.8MB app on the first visit (killing mobile Speed Index).
        // JS chunks + images now load on demand and are cached via runtimeCaching.
        globPatterns: ['index.html', 'assets/*.css', 'manifest.webmanifest'],
        runtimeCaching: [
          {
            urlPattern: ({ url, request, sameOrigin }) => sameOrigin
              && request.mode === 'navigate' && !/^\/(dashboard|chat|book|login|register|reset-password|update-password|api|rest|auth|functions)(\/|$)/.test(url.pathname),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'public-documents-v2',
              fetchOptions: { cache: 'no-cache' } as RequestInit,
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 120, maxAgeSeconds: 60 * 60 },
              precacheFallback: { fallbackURL: '/index.html' },
            },
          },
          {
            // Hashed files are immutable. Keep cached old chunks usable for open
            // tabs instead of revalidating removed filenames in the background.
            urlPattern: ({ url, sameOrigin }) => sameOrigin && /\/assets\/.*\.(js|css)$/.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'app-assets',
              // An SPA host can return its HTML fallback with 200 for a removed
              // chunk. Never keep it as JS/CSS or reuse it from an older worker.
              plugins: [{
                cachedResponseWillBeUsed: async ({ cachedResponse }) =>
                  cachedResponse?.headers.get('content-type')?.includes('text/html') ? null : cachedResponse,
                cacheWillUpdate: async ({ request, response }) => {
                  const mime = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
                  const css = new URL(request.url).pathname.endsWith('.css');
                  const valid = css ? mime === 'text/css' : /^(text|application)\/(java|ecma)script$/.test(mime || '');
                  return response.status === 200 && valid ? response : null;
                },
                // Retry temporary gateway failures before Chrome remembers a
                // failed module. Respect server backoff and never retry a 404.
                fetchDidSucceed: async ({ request, response }) => {
                  if (![408, 502, 503, 504].includes(response.status) ||
                      response.headers.has('retry-after') || new URL(request.url).search) return response;
                  return fetch(request, { cache: 'reload' } as RequestInit).catch(() => response);
                },
                handlerDidError: async ({ request }) => fetch(request, { cache: 'reload' } as RequestInit),
              }],
              expiration: { maxEntries: 120, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            // Local static images (logos, icons, uploads).
            urlPattern: ({ url, sameOrigin }) => sameOrigin && /\.(png|jpg|jpeg|svg|webp|ico)$/.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'app-images',
              expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /^https:\/\/kwozniwtygkdoagjegom\.supabase\.co\/storage\/v1\/object\/public\//i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'supabase-images',
              expiration: {
                maxEntries: 200,
                maxAgeSeconds: 60 * 60 * 24 * 30 // 30 days
              },
              cacheableResponse: { statuses: [0, 200] }
            }
          },
          // REST and private storage responses must not outlive the session.
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
              },
              cacheableResponse: { statuses: [0, 200] }
            }
          },
          {
            urlPattern: /^https:\/\/tile\.openstreetmap\.org\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'map-tiles',
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24 * 7 // 7 days
              }
            }
          }
        ]
      }
    })
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
