'use strict';
const { route } = require('../lib/api');
module.exports = async function handler(req, res) {
  let body = req.body; if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const out = await route(req.query.op, req.method === 'POST' ? body : {}, req.headers['x-forwarded-for']);
  res.setHeader('Cache-Control', 'no-store'); res.status(out.s).json(out.b);
};
