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
async function mm1(text, from, to) {
  const de = process.env.MYMEMORY_EMAIL ? '&de=' + encodeURIComponent(process.env.MYMEMORY_EMAIL) : '';   // email raises the free daily quota
  const r = await T(8000, fetch('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(text) + '&langpair=' + from + '|' + to + de));
  if (!r.ok) throw new Error('mymemory ' + r.status);
  const j = await r.json(), t = j && j.responseData && j.responseData.translatedText;
  if (!t || /MYMEMORY WARNING|INVALID|QUERY LENGTH/i.test(t)) throw new Error('mymemory refused');
  return t;
}
async function mymemory(text, from, to) {            // MyMemory accepts at most ~500 characters per request
  if (text.length <= 450) return mm1(text, from, to);
  const lines = text.split('\n'), groups = []; let cur = [];
  for (const ln of lines) { if (cur.join('\n').length + ln.length > 400 && cur.length) { groups.push(cur); cur = []; } cur.push(ln); }
  if (cur.length) groups.push(cur);
  const outs = []; for (const g of groups) outs.push(await mm1(g.join('\n'), from, to));
  return outs.join('\n');
}

// Microsoft Edge translator: the free endpoint the Edge browser itself uses. No key; good Indic quality; all 11 languages.
let edgeTok = null, edgeTokAt = 0;
async function edgeToken() {
  if (edgeTok && Date.now() - edgeTokAt < 8 * 60000) return edgeTok;
  const r = await T(6000, fetch('https://edge.microsoft.com/translate/auth', { headers: { 'user-agent': 'Mozilla/5.0 Edg/124.0' } }));
  if (!r.ok) throw new Error('edge auth ' + r.status);
  edgeTok = (await r.text()).trim(); edgeTokAt = Date.now(); return edgeTok;
}
async function medge(text, from, to) {
  const tok = await edgeToken();
  const lines = text.split('\n');
  const r = await T(9000, fetch('https://api-edge.cognitive.microsofttranslator.com/translate?api-version=3.0&from=' + from + '&to=' + to, { method: 'POST', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify(lines.map(Text => ({ Text }))) }));
  if (r.status === 401) edgeTok = null;
  if (!r.ok) throw new Error('edge ' + r.status);
  const j = await r.json(); if (!Array.isArray(j) || j.length !== lines.length) throw new Error('edge shape');
  return j.map(x => x.translations[0].text).join('\n');
}
// Lingva: open-source Google front end; several public mirrors.
async function lingva(text, from, to) {
  let last;
  for (const host of ['lingva.ml', 'lingva.lunar.icu', 'translate.plausibility.cloud']) {
    try {
      const r = await T(6000, fetch('https://' + host + '/api/v1/' + from + '/' + to + '/' + encodeURIComponent(text)));
      if (!r.ok) throw new Error(host + ' ' + r.status);
      const j = await r.json(); if (j && j.translation) return j.translation;
    } catch (e) { last = e; }
  }
  throw last || new Error('lingva');
}

async function gclients5(text, from, to) {          // Google's Chrome-extension dictionary endpoint (different host, own quota)
  const r = await T(8000, fetch('https://clients5.google.com/translate_a/t?client=dict-chrome-ex&dt=t&sl=' + from + '&tl=' + to + '&q=' + encodeURIComponent(text), { headers: { 'user-agent': 'Mozilla/5.0' } }));
  if (!r.ok) throw new Error('clients5 ' + r.status);
  const j = await r.json(); const o = Array.isArray(j) ? j.map(x => Array.isArray(x) ? x[0] : x).join('') : (j.sentences || []).map(x => x.trans).join('');
  if (!o) throw new Error('empty'); return o;
}
async function gmobile(text, from, to) {           // Google's lightweight mobile page
  const r = await T(8000, fetch('https://translate.google.com/m?sl=' + from + '&tl=' + to + '&q=' + encodeURIComponent(text), { headers: { 'user-agent': 'Mozilla/5.0 (Linux; Android 12) Chrome/124 Mobile' } }));
  if (!r.ok) throw new Error('gmobile ' + r.status);
  const h = await r.text(), m = h.match(/class="result-container">([\s\S]*?)<\/div>/); if (!m) throw new Error('no result');
  return m[1].replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}
async function lingva2(text, from, to) {
  let last;
  for (const host of ['lingva.thedaviddelta.com', 'lingva.garudalinux.org', 'translate.projectsegfau.lt', 'lingva.perennialte.ch']) {
    try { const r = await T(6000, fetch('https://' + host + '/api/v1/' + from + '/' + to + '/' + encodeURIComponent(text))); if (!r.ok) throw new Error(host + ' ' + r.status); const j = await r.json(); if (j && j.translation) return j.translation; }
    catch (e) { last = e; }
  }
  throw last || new Error('lingva2');
}

// Groq (LLM translation, fast). Key comes only from the GROQ_API_KEY environment variable; it is never in the code.
const NAMES = { en: 'English', hi: 'Hindi', bn: 'Bengali', ta: 'Tamil', te: 'Telugu', mr: 'Marathi', gu: 'Gujarati', kn: 'Kannada', ml: 'Malayalam', pa: 'Punjabi (Gurmukhi script)', ur: 'Urdu' };
const SYS = (from, to, mode) => mode === 'name' ? 'Write the given person\'s name in ' + NAMES[to] + ' script (transliterate how it is pronounced; do not translate). Output ONLY the name.' : 'You are a translation engine for family messages. Translate the user text from ' + NAMES[from] + ' to ' + NAMES[to] + ' in natural, polite, spoken style. Keep names, numbers and times unchanged. Keep the same number of lines. Output ONLY the translation, with no quotes, notes or explanations.';
async function chat(url, key, model, text, from, to, mode) {      // any OpenAI-compatible chat endpoint
  const r = await T(14000, fetch(url, { method: 'POST', headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' },
    body: JSON.stringify({ model, temperature: 0, max_tokens: 1500, messages: [{ role: 'system', content: SYS(from, to, mode) }, { role: 'user', content: text }] }) }));
  if (!r.ok) { const e = new Error(r.status + ' (' + model + ')'); e.status = r.status; throw e; }
  const j = await r.json(), o = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
  if (!o) throw new Error('empty'); return o.trim().replace(/^["“]|["”]$/g, '');
}
// --- Groq: models get retired, so choose one that exists right now
let groqModel = null;
const GROQ_PREFER = ['llama-3.3-70b-versatile', 'openai/gpt-oss-120b', 'meta-llama/llama-4-maverick-17b-128e-instruct', 'qwen/qwen3-32b', 'meta-llama/llama-4-scout-17b-16e-instruct', 'openai/gpt-oss-20b', 'llama-3.1-8b-instant'];
async function groqModels() {
  const r = await T(8000, fetch('https://api.groq.com/openai/v1/models', { headers: { authorization: 'Bearer ' + process.env.GROQ_API_KEY } }));
  if (!r.ok) throw new Error('groq models ' + r.status);
  return ((await r.json()).data || []).map(m => m.id);
}
async function groq(text, from, to, mode) {
  const k = process.env.GROQ_API_KEY; if (!k) throw new Error('no key');
  if (!groqModel) {
    if (process.env.GROQ_MODEL) groqModel = process.env.GROQ_MODEL;
    else { const ids = await groqModels(); groqModel = GROQ_PREFER.find(m => ids.includes(m)) || ids.find(m => /llama|gpt-oss|qwen/.test(m) && !/guard|whisper|tts/.test(m)); }
    if (!groqModel) throw new Error('no groq model');
  }
  try { return await chat('https://api.groq.com/openai/v1/chat/completions', k, groqModel, text, from, to, mode); }
  catch (e) { if (e.status === 404 || e.status === 400) groqModel = null; throw new Error('groq ' + e.message); }
}
// --- Mistral
async function mistral(text, from, to, mode) {
  const k = process.env.MISTRAL_API_KEY; if (!k) throw new Error('no key');
  try { return await chat('https://api.mistral.ai/v1/chat/completions', k, process.env.MISTRAL_MODEL || 'mistral-small-latest', text, from, to, mode); }
  catch (e) { throw new Error('mistral ' + e.message); }
}
// --- LLM7 (OpenAI-compatible gateway)
async function llm7(text, from, to, mode) {
  const k = process.env.LLM7_API_KEY; if (!k) throw new Error('no key');
  try { return await chat('https://api.llm7.io/v1/chat/completions', k, process.env.LLM7_MODEL || 'default', text, from, to, mode); }
  catch (e) { throw new Error('llm7 ' + e.message); }
}
// --- Cloudflare Workers AI (m2m100 translation model); account id is found from the token if not set
let cfAccount = null;
async function cfAccountId(k) {
  if (process.env.CLOUDFLARE_ACCOUNT_ID) return process.env.CLOUDFLARE_ACCOUNT_ID;
  if (cfAccount) return cfAccount;
  const r = await T(8000, fetch('https://api.cloudflare.com/client/v4/accounts', { headers: { authorization: 'Bearer ' + k } }));
  if (!r.ok) throw new Error('accounts ' + r.status);
  const j = await r.json(); cfAccount = j.result && j.result[0] && j.result[0].id; if (!cfAccount) throw new Error('no account');
  return cfAccount;
}
async function cloudflare(text, from, to) {
  const k = process.env.CLOUDFLARE_API_TOKEN; if (!k) throw new Error('no key');
  try {
    const acc = await cfAccountId(k);
    const one = async t => {
      if (!t.trim()) return t;
      const r = await T(12000, fetch('https://api.cloudflare.com/client/v4/accounts/' + acc + '/ai/run/@cf/meta/m2m100-1.2b', { method: 'POST', headers: { authorization: 'Bearer ' + k, 'content-type': 'application/json' }, body: JSON.stringify({ text: t, source_lang: from, target_lang: to }) }));
      if (!r.ok) throw new Error(r.status);
      const j = await r.json(), o = j.result && j.result.translated_text; if (!o) throw new Error('empty'); return o;
    };
    return (await Promise.all(text.split('\n').map(one))).join('\n');
  } catch (e) { throw new Error('cloudflare ' + e.message); }
}
// Verified on the live deployment: clients5 and mymemory work for all 11 languages; google/gmobile answer 429; edge auth, lingva mirrors are dead.
const AI = [['groq', groq], ['mistral', mistral], ['llm7', llm7], ['cloudflare', cloudflare]];   // keyed providers, used in rotation
const FREE = [['gcloud', gcloud], ['clients5', gclients5], ['mymemory', mymemory], ['google', gweb], ['gmobile', gmobile], ['lingva', lingva]];
const PROVIDERS = [...AI, ...FREE];                                                           // used by the diagnostics
function chain() {                                  // Groq handles every language first; other keyed AI services and the free translators are only backups
  const key = { groq: process.env.GROQ_API_KEY, mistral: process.env.MISTRAL_API_KEY, llm7: process.env.LLM7_API_KEY, cloudflare: process.env.CLOUDFLARE_API_TOKEN };
  return [...AI.filter(([n]) => key[n]), ...FREE];
}
const downUntil = {};                              // Google's web endpoint answers 429 when it rate-limits us: skip it for a while
async function run(text, from, to, mode) {
  const errs = [];
  for (const [name, fn] of (mode === 'name' ? chain().filter(([n]) => n !== 'cloudflare' && AI.some(a => a[0] === n)) : chain())) {
    if (downUntil[name] > Date.now()) continue;
    try { const out = (await fn(text, from, to, mode)).trim();
      if (text.includes('\n') && out.split('\n').length !== text.split('\n').length) throw new Error('line count changed');
      if (out) return { text: out, provider: name }; }
    catch (e) { if (/ 429| 403| 402| 401|refused|no account/.test(e.message)) downUntil[name] = Date.now() + 300000; if (e.message !== 'no key') errs.push(name + ': ' + e.message); }
  }
  const e = new Error('all providers failed: ' + errs.join(' | ')); e.errs = errs; throw e;
}
module.exports = async (req, res) => {
  const q = req.query || {};
  res.setHeader('cache-control', 'no-store');
  if (q.models && process.env.GROQ_API_KEY) { try { return res.status(200).json({ models: await groqModels() }); } catch (e) { return res.status(200).json({ error: e.message }); } }
  if (q.diag) {
    const out = {}; const phrase = 'Please call me this Sunday';
    await Promise.all((q.diag === 'all' ? LANGS.filter(l => l !== 'en') : ['hi', 'ta', 'pa']).map(async l => {
      const per = {};
      await Promise.all(PROVIDERS.map(async ([n, fn]) => { try { per[n] = (await fn(phrase, 'en', l)).slice(0, 60); } catch (e) { per[n] = 'FAIL ' + e.message; } }));
      out[l] = per;
    }));
    const okAll = Object.values(out).every(p => Object.values(p).some(v => !String(v).startsWith('FAIL')));
    return res.status(200).json({ ok: okAll, hasCloudKey: !!process.env.GOOGLE_TRANSLATE_API_KEY, keys: { groq: !!process.env.GROQ_API_KEY, mistral: !!process.env.MISTRAL_API_KEY, llm7: !!process.env.LLM7_API_KEY, cloudflare: !!process.env.CLOUDFLARE_API_TOKEN }, results: out });
  }
  const { from, to } = q, text = String(q.text || '');
  if (q.via) { const f = (PROVIDERS.find(([n]) => n === q.via) || [])[1]; if (!f || !LANGS.includes(from) || !LANGS.includes(to)) return res.status(400).json({ error: 'bad request' }); try { return res.status(200).json({ text: await f(text.slice(0, 300), from, to), provider: q.via }); } catch (e) { return res.status(200).json({ error: e.message }); } }
  if (!LANGS.includes(from) || !LANGS.includes(to) || !text || text.length > (q.mode === 'name' ? 60 : 6000)) return res.status(400).json({ error: 'bad request' });
  if (from === to) return res.status(200).json({ text, provider: 'same' });
  try { const o = await run(text, from, to, q.mode === 'name' ? 'name' : undefined); res.setHeader('cache-control', 'public, s-maxage=86400, max-age=3600'); return res.status(200).json(o); }
  catch (e) { return res.status(502).json({ error: e.message }); }
};
