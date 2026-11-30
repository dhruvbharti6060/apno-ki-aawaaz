'use strict';
const { route } = require('../lib/api');
module.exports = async function handler(req, res) {
  let body = req.body; if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  res.setHeader('Cache-Control', 'no-store');
  try { const out = await route(req.query.op, req.method === 'POST' ? body : {}, req.headers['x-forwarded-for']); res.status(out.s).json(out.b); }
  catch (e) { res.status(500).json({ error: 'server error: ' + String(e && e.message || e).slice(0, 160) }); }
};
