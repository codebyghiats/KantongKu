import type { Plugin } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const assets: Record<string,string> = {
  'worker.min.js': 'tesseract.js/dist/worker.min.js',
  'tesseract-core-lstm.wasm.js': 'tesseract.js-core/tesseract-core-lstm.wasm.js',
  'ind.traineddata.gz': '@tesseract.js-data/ind/4.0.0_best_int/ind.traineddata.gz',
  'eng.traineddata.gz': '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
};

export function offline(): Plugin {
  return {
    name: 'kantongku-offline',
    enforce: 'post',
    configureServer(server) {
      server.middlewares.use('/ocr',(req,res,next) => {
        const file = assets[(req.url || '').slice(1)];
        if (!file) return next();
        res.setHeader('Content-Type',file.endsWith('.js') ? 'text/javascript' : 'application/octet-stream');
        res.end(readFileSync('node_modules/' + file));
      });
    },
    generateBundle(_, bundle) {
      const paths = Object.keys(bundle).map(name => '/' + name);
      const hash = createHash('sha256').update(paths.join('|'));
      for (const [name,file] of Object.entries(assets)) {
        const source = readFileSync('node_modules/' + file);
        hash.update(source);
        this.emitFile({type:'asset',fileName:'ocr/' + name,source});
        paths.push('/ocr/' + name);
      }
      const cache = 'kantongku-offline-' + hash.digest('hex').slice(0,16);
      this.emitFile({type:'asset',fileName:'sw.js',source:`
const cacheName = ${JSON.stringify(cache)};
const paths = ${JSON.stringify([...new Set([...paths,'/index.html'])])};
self.addEventListener('install', event => event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(paths))));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith('kantongku-offline-') && key !== cacheName) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin) return;
  const path = event.request.mode === 'navigate' ? '/index.html' : url.pathname;
  if (paths.includes(path)) event.respondWith(caches.open(cacheName).then(cache => cache.match(path)).then(hit => hit || fetch(event.request)));
});`});
    }
  };
}
