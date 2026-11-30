'use strict';
/* Docker / local server: static app + family API + (optional) translate and speech routes. No keys needed. */
const http = require('http'), fs = require('fs'), path = require('path'), url = require('url');
process.env.DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const { route } = require('./lib/api');
const ROOT = __dirname, PORT = +process.env.PORT || 3000;
const OPEN = ['index.html', 'style.css', 'app.js', 'sw.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

function shim(res) {           // lets the Vercel-style handlers (api/translate.js, api/tts.js) run here too
  res.status = c => { res.statusCode = c; return res; };
  res.send = b => { res.end(b); return res; };
  res.json = o => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); return res; };
  return res;
}
const optional = f => { try { return require(f); } catch (e) { return null; } };
const translate = optional('./api/translate.js'), tts = optional('./api/tts.js');

function readBody(req) {
  return new Promise(r => { let d = ''; req.on('data', c => { d += c; if (d.length > 2e6) req.destroy(); }); req.on('end', () => { try { r(JSON.parse(d || '{}')); } catch (e) { r({}); } }); });
}
http.createServer(async (req, res) => {
  const u = url.parse(req.url, true), p = u.pathname;
  try {
    if (p === '/api/v1') {
      const body = req.method === 'POST' ? await readBody(req) : {};
      const out = await route(u.query.op, body, req.socket.remoteAddress);
      res.writeHead(out.s, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify(out.b));
    }
    if (p === '/api/translate' && translate) { req.query = u.query; return await (translate.default || translate)(req, shim(res)); }
    if (p === '/api/tts' && tts) { req.query = u.query; return await (tts.default || tts)(req, shim(res)); }
    const name = p === '/' ? 'index.html' : p.slice(1);
    if (!OPEN.includes(name)) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(name)] || 'application/octet-stream', 'Cache-Control': name === 'sw.js' ? 'no-cache' : 'public, max-age=300', 'Permissions-Policy': 'microphone=(self)' });
    fs.createReadStream(path.join(ROOT, name)).pipe(res);
  } catch (e) { res.writeHead(500); res.end('server error'); }
}).listen(PORT, () => console.log('APNO KI AAWAAZ on http://localhost:' + PORT + ' (data in ' + process.env.DATA_DIR + ')'));
