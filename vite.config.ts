import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// Precache the built files so the app opens with no signal.
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    generateBundle(_, bundle) {
      const files = ['/', ...Object.keys(bundle).map((f) => `/${f}`), '/redesign-crossing.svg', '/scene-hero.jpg', '/scene-hero-phone.jpg', '/scene-ramp.jpg', '/scene-street.jpg', '/icon.svg', '/manifest.webmanifest']
      const version = Object.keys(bundle).join('').replace(/[^A-Za-z0-9]/g, '').slice(-24)
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: `const CACHE='safestep-${version}',FILES=${JSON.stringify(files)};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(h=>h||fetch(e.request).catch(()=>e.request.mode==='navigate'?caches.match('/'):Response.error())))});
`,
      })
    },
  }
}

export default defineConfig({ plugins: [react(), tailwindcss(), offline()] })
