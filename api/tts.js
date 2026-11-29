/* Server-side text-to-speech for APNO KI AAWAAZ (Vercel Node function).
   Phones often have no voice for Tamil, Telugu, Bengali etc. and silently read them in the system language.
   This route returns natural neural voices for every supported language, independent of the phone.

   Providers, in order (the first that works wins):
     1. Google Cloud TTS   if GOOGLE_TTS_API_KEY is set        (paid after a free tier, very reliable)
     2. ElevenLabs         if ELEVENLABS_API_KEY is set        (paid after a free tier, most natural)
     3. Microsoft Edge neural voices, no key needed            (free, unofficial protocol: could break)
   Set TTS_PROVIDER=edge|google|elevenlabs to force one first.
   GET /api/tts?lang=ta&text=...   -> audio/mpeg
   GET /api/tts?diag=1             -> JSON health check (add &diag=all to test every language) */
const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');

const LOCALE = { en: 'en-IN', hi: 'hi-IN', bn: 'bn-IN', ta: 'ta-IN', te: 'te-IN', mr: 'mr-IN', gu: 'gu-IN', kn: 'kn-IN', ml: 'ml-IN', pa: 'pa-IN', ur: 'ur-IN' };
const PREFERRED = {
  en: 'en-IN-NeerjaNeural', hi: 'hi-IN-SwaraNeural', bn: 'bn-IN-TanishaaNeural', ta: 'ta-IN-PallaviNeural', te: 'te-IN-ShrutiNeural',
  mr: 'mr-IN-AarohiNeural', gu: 'gu-IN-DhwaniNeural', kn: 'kn-IN-SapnaNeural', ml: 'ml-IN-SobhanaNeural', ur: 'ur-IN-GulNeural'
};
const MAX_CHARS = 280;

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const errMsg = e => String((e && e.message) || e).slice(0, 300);

/* ---- Edge neural voices ---- */
let voiceCache = null, voiceCacheAt = 0;
async function voiceMap() {
  if (voiceCache && Date.now() - voiceCacheAt < 6 * 3600e3) return voiceCache;
  const list = await new MsEdgeTTS({ connectionTimeoutMs: 8000 }).getVoices();
  const map = {};
  for (const l in LOCALE) {
    const loc = LOCALE[l], pref = PREFERRED[l];
    const byName = pref && list.find(v => v.ShortName === pref);
    const sameLocale = list.filter(v => v.Locale === loc && /neural/i.test(v.ShortName));
    const sameLang = list.filter(v => v.Locale.toLowerCase().startsWith(l + '-') && /neural/i.test(v.ShortName));
    const pick = byName || sameLocale.find(v => v.Gender === 'Female') || sameLocale[0] || sameLang.find(v => v.Gender === 'Female') || sameLang[0];
    if (pick) map[l] = pick.ShortName;
  }
  voiceCache = map; voiceCacheAt = Date.now();
  return map;
}
async function edgeSynth(lang, text) {
  const voice = (await voiceMap())[lang];
  if (!voice) throw new Error('no Edge voice for ' + lang);
  const tts = new MsEdgeTTS({ connectionTimeoutMs: 8000, synthesisTimeoutMs: 15000 });
  try {
    await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(esc(text));
    const parts = [];
    await new Promise((resolve, reject) => {
      audioStream.on('data', c => parts.push(c));
      audioStream.on('end', resolve); audioStream.on('close', resolve); audioStream.on('error', reject);
    });
    const buf = Buffer.concat(parts);
    if (buf.length < 800) throw new Error('Edge returned no audio');
    return buf;
  } finally { try { tts.close(); } catch (e) { /* ignore */ } }
}

/* ---- optional paid providers ---- */
async function googleSynth(lang, text) {
  const r = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize?key=' + encodeURIComponent(process.env.GOOGLE_TTS_API_KEY), {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ input: { text }, voice: { languageCode: LOCALE[lang], ssmlGender: 'FEMALE' }, audioConfig: { audioEncoding: 'MP3' } })
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.audioContent) throw new Error('Google TTS ' + r.status + ' ' + errMsg(j.error && j.error.message));
  return Buffer.from(j.audioContent, 'base64');
}
async function elevenSynth(lang, text) {
  const voice = process.env.ELEVENLABS_VOICE_ID || 'EXAVITQu4vr4xnSDxMaL';
  const r = await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + voice + '?output_format=mp3_44100_64', {
    method: 'POST', headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ text, model_id: process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2' })
  });
  if (!r.ok) throw new Error('ElevenLabs ' + r.status);
  return Buffer.from(await r.arrayBuffer());
}
function providers() {
  const all = [];
  if (process.env.GOOGLE_TTS_API_KEY) all.push(['google', googleSynth]);
  if (process.env.ELEVENLABS_API_KEY) all.push(['elevenlabs', elevenSynth]);
  all.push(['edge', edgeSynth]);
  const first = process.env.TTS_PROVIDER;
  return first ? all.sort((a, b) => (b[0] === first) - (a[0] === first)) : all;
}
async function synth(lang, text) {
  const tried = [];
  for (const [name, fn] of providers()) {
    try { return { buf: await fn(lang, text), provider: name }; }
    catch (e) { tried.push(name + ': ' + errMsg(e)); }
  }
  const err = new Error(tried.join(' | ')); err.tried = tried; throw err;
}

/* ---- handler ---- */
function query(req) { return req.query || Object.fromEntries(new URL(req.url, 'http://localhost').searchParams); }
async function diag(res, all) {
  const out = { ok: false, node: process.version, providers: providers().map(p => p[0]), voices: null, tests: {} };
  try { out.voices = await voiceMap(); } catch (e) { out.voicesError = errMsg(e); }
  const langs = all ? Object.keys(LOCALE) : ['hi', 'ta'];
  await Promise.all(langs.map(async l => {
    const t0 = Date.now();
    try { const r = await synth(l, ({ hi: 'नमस्ते', ta: 'வணக்கம்' })[l] || 'Hello'); out.tests[l] = { ok: true, provider: r.provider, bytes: r.buf.length, ms: Date.now() - t0 }; }
    catch (e) { out.tests[l] = { ok: false, error: errMsg(e) }; }
  }));
  out.ok = Object.values(out.tests).some(t => t.ok);
  res.setHeader('Cache-Control', 'no-store'); res.setHeader('Content-Type', 'application/json');
  res.status(200).send(JSON.stringify(out, null, 1));
}
module.exports = async function handler(req, res) {
  const q = query(req);
  if (q.diag) return diag(res, q.diag === 'all');
  const sf = req.headers && req.headers['sec-fetch-site'];
  if (sf && !['same-origin', 'none'].includes(sf)) return res.status(403).send('same-origin only');
  const lang = String(q.lang || ''), text = String(q.text || '').trim();
  if (!LOCALE[lang]) return res.status(400).send('unsupported lang');
  if (!text || text.length > MAX_CHARS) return res.status(400).send('text must be 1-' + MAX_CHARS + ' characters');
  try {
    const { buf, provider } = await synth(lang, text);
    res.setHeader('Content-Type', 'audio/mpeg'); res.setHeader('X-TTS-Provider', provider);
    res.setHeader('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable');
    res.status(200).send(buf);
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store'); res.status(502).send('tts failed: ' + errMsg(e));
  }
};
module.exports._test = { voiceMap, esc };
