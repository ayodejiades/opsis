import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// Precache the shell so the app opens with no signal. API calls are never cached.
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    generateBundle(_, bundle) {
      const files = ['/', '/app', ...Object.keys(bundle).filter((f) => !f.endsWith('.map')).map((f) => `/${f}`), '/icon.svg', '/manifest.webmanifest']
      const version = Object.keys(bundle).join('').replace(/[^A-Za-z0-9]/g, '').slice(-24)
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: `const CACHE='opsis-${version}',FILES=${JSON.stringify(files)};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return;e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(h=>h||fetch(e.request).catch(()=>e.request.mode==='navigate'?caches.match('/'):Response.error())))});
`,
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), offline()],
  server: { proxy: { '/api': 'http://localhost:8787' } },
  build: { chunkSizeWarningLimit: 600 },
})
