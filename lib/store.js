'use strict';
/* Storage adapter. Works with no keys and no setup:
   - DATA_DIR set (Docker)        -> JSON files on disk (persisted by the compose volume)
   - UPSTASH_REDIS_REST_URL+TOKEN -> Upstash Redis over REST (optional, for serverless hosting)
   - otherwise                    -> memory (+ /tmp best effort). Fine for a demo; clients re-upload their copy. */
const fs = require('fs'), path = require('path'), os = require('os');

function fileStore(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const f = k => path.join(dir, encodeURIComponent(k) + '.json');
  let chain = Promise.resolve();
  return {
    kind: 'file',
    async get(k) { try { return JSON.parse(fs.readFileSync(f(k), 'utf8')); } catch (e) { return null; } },
    async set(k, v) { const tmp = f(k) + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(v)); fs.renameSync(tmp, f(k)); },
    lock(fn) { const r = chain.then(fn, fn); chain = r.catch(() => {}); return r; }   // one writer at a time per process
  };
}
function upstashStore(url, token) {
  const call = async cmd => {
    const r = await fetch(url, { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
    const j = await r.json(); if (j.error) throw new Error(j.error); return j.result;
  };
  let chain = Promise.resolve();
  return {
    kind: 'upstash',
    async get(k) { const v = await call(['GET', 'apno:' + k]); return v ? JSON.parse(v) : null; },
    async set(k, v) { await call(['SET', 'apno:' + k, JSON.stringify(v)]); },
    lock(fn) { const r = chain.then(fn, fn); chain = r.catch(() => {}); return r; }
  };
}
function blobStore() {            // Vercel Blob (private store). Shared by every serverless instance.
  const blob = require('@vercel/blob'), name = k => 'apno/' + String(k).replace(/[^A-Za-z0-9_-]/g, '_') + '.json';
  let chain = Promise.resolve();
  return {
    kind: 'vercel-blob',
    async get(k) {
      try { const r = await blob.get(name(k), { access: 'private', useCache: false }); if (!r || !r.stream) { this.err = 'get returned ' + (r ? 'no stream, status ' + r.statusCode : 'null'); return null; } return JSON.parse(await new Response(r.stream).text()); } catch (e) { this.err = String(e && e.message || e).slice(0, 200); return null; }
    },
    async set(k, v) { await blob.put(name(k), JSON.stringify(v), { access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'application/json', cacheControlMaxAge: 60 }); },
    lock(fn) { const r = chain.then(fn, fn); chain = r.catch(() => {}); return r; }
  };
}
function memStore() {
  const m = global.__apnoMem || (global.__apnoMem = new Map());
  const tmp = path.join(os.tmpdir(), 'apno-mem'); try { fs.mkdirSync(tmp, { recursive: true }); } catch (e) {}
  const f = k => path.join(tmp, encodeURIComponent(k) + '.json');
  let chain = Promise.resolve();
  return {
    kind: 'memory',
    async get(k) { if (m.has(k)) return JSON.parse(m.get(k)); try { const v = fs.readFileSync(f(k), 'utf8'); m.set(k, v); return JSON.parse(v); } catch (e) { return null; } },
    async set(k, v) { const s = JSON.stringify(v); m.set(k, s); try { fs.writeFileSync(f(k), s); } catch (e) {} },
    lock(fn) { const r = chain.then(fn, fn); chain = r.catch(() => {}); return r; }
  };
}
let inst;
module.exports = function getStore() {
  if (inst) return inst;
  const e = process.env;
  if (e.UPSTASH_REDIS_REST_URL && e.UPSTASH_REDIS_REST_TOKEN) inst = upstashStore(e.UPSTASH_REDIS_REST_URL, e.UPSTASH_REDIS_REST_TOKEN);
  else if (e.DATA_DIR) inst = fileStore(e.DATA_DIR);
  else if (e.BLOB_READ_WRITE_TOKEN) inst = blobStore();
  else inst = memStore();
  return inst;
};
