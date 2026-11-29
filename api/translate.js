// Server-side translation. Runs on Vercel, so it does not depend on the user's phone/network/IP.
// Chain: Google Cloud Translate (if GOOGLE_TRANSLATE_API_KEY set) -> Google web endpoint -> MyMemory.
// GET /api/translate?from=hi&to=ta&text=...   -> { text, provider }
// GET /api/translate?diag=1                   -> health check of every provider and language
const LANGS = ['en', 'hi', 'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', 'pa', 'ur'];
const T = (ms, p) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error('timeout')), ms))]);
const norm = s => String(s).toLowerCase().replace(/[.!?।,\s]+/g, ' ').trim();

async function gcloud(text, from, to) {
  const k = process.env.GOOGLE_TRANSLATE_API_KEY; if (!k) throw new Error('no key');
  const r = await T(8000, fetch('https://translation.googleapis.com/language/translate/v2?key=' + k, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q: text, source: from, target: to, format: 'text' }) }));
  if (!r.ok) throw new Error('gcloud ' + r.status);
  const j = await r.json(); return j.data.translations[0].translatedText;
}
async function gweb(text, from, to) {
  const r = await T(8000, fetch('https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=' + from + '&tl=' + to + '&q=' + encodeURIComponent(text), { headers: { 'user-agent': 'Mozilla/5.0' } }));
  if (!r.ok) throw new Error('google ' + r.status);
  const j = await r.json(); const out = (j[0] || []).map(x => x[0]).join(''); if (!out) throw new Error('empty'); return out;
}
async function mymemory(text, from, to) {
  const r = await T(8000, fetch('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(text) + '&langpair=' + from + '|' + to));
  if (!r.ok) throw new Error('mymemory ' + r.status);
  const j = await r.json(), t = j && j.responseData && j.responseData.translatedText;
  if (!t || /MYMEMORY WARNING|INVALID|QUERY LENGTH/i.test(t)) throw new Error('mymemory refused');
  return t;
}
const PROVIDERS = [['gcloud', gcloud], ['google', gweb], ['mymemory', mymemory]];
async function run(text, from, to) {
  const errs = [];
  for (const [name, fn] of PROVIDERS) {
    try { const out = (await fn(text, from, to)).trim(); if (out) return { text: out, provider: name }; }
    catch (e) { if (e.message !== 'no key') errs.push(name + ': ' + e.message); }
  }
  const e = new Error('all providers failed: ' + errs.join(' | ')); e.errs = errs; throw e;
}
module.exports = async (req, res) => {
  const q = req.query || {};
  res.setHeader('cache-control', 'no-store');
  if (q.diag) {
    const out = {}; const phrase = 'Please call me this Sunday';
    await Promise.all(LANGS.filter(l => l !== 'en').map(async l => {
      const per = {};
      await Promise.all(PROVIDERS.map(async ([n, fn]) => { try { per[n] = (await fn(phrase, 'en', l)).slice(0, 60); } catch (e) { per[n] = 'FAIL ' + e.message; } }));
      out[l] = per;
    }));
    const okAll = Object.values(out).every(p => Object.values(p).some(v => !String(v).startsWith('FAIL')));
    return res.status(200).json({ ok: okAll, hasCloudKey: !!process.env.GOOGLE_TRANSLATE_API_KEY, results: out });
  }
  const { from, to } = q, text = String(q.text || '');
  if (!LANGS.includes(from) || !LANGS.includes(to) || !text || text.length > 1500) return res.status(400).json({ error: 'bad request' });
  if (from === to) return res.status(200).json({ text, provider: 'same' });
  try { return res.status(200).json(await run(text, from, to)); }
  catch (e) { return res.status(502).json({ error: e.message }); }
};
