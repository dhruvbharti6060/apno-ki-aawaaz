'use strict';
/* APNO KI AAWAAZ family API. One function, used by server.js (Docker) and api/v1.js (Vercel).
   Accounts: scrypt-hashed passwords + HMAC-signed tokens. Family data: merged per item (last update wins). */
const crypto = require('crypto'), getStore = require('./store');
const DEMO_CODE = 'DEMO-1234', DEMO_PASS = 'demo123', DEMO_USERS = ['savitri', 'rohan', 'meera', 'arjun'];
const isDemo = (u, f) => f === DEMO_CODE && DEMO_USERS.includes(u);   // only the four seeded accounts may switch persona
const COLL = ['users', 'messages', 'reminders', 'memories'];
const NOW = () => Date.now();
const b64 = b => Buffer.from(b).toString('base64url');

let secretP;
async function secret() {
  if (process.env.APNO_SECRET) return process.env.APNO_SECRET;
  if (!secretP) secretP = (async () => {
    const st = getStore(); let s = await st.get('secret');
    if (!s) { s = { v: crypto.randomBytes(32).toString('hex') }; await st.set('secret', s); }
    return s.v;
  })();
  return secretP;
}
async function sign(p) { const body = b64(JSON.stringify(p)), mac = crypto.createHmac('sha256', await secret()).update(body).digest('base64url'); return body + '.' + mac; }
async function verify(tok) {
  try {
    const [body, mac] = String(tok).split('.'), ok = crypto.createHmac('sha256', await secret()).update(body).digest('base64url');
    if (!mac || mac.length !== ok.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(ok))) return null;
    const p = JSON.parse(Buffer.from(body, 'base64url').toString()); return p.e > NOW() ? p : null;
  } catch (e) { return null; }
}
const hash = (pw, salt) => new Promise((res, rej) => crypto.scrypt(pw, salt, 32, (e, k) => e ? rej(e) : res(k.toString('hex'))));
const clean = (s, n) => String(s == null ? '' : s).trim().slice(0, n);
const uid = s => clean(s, 24).toLowerCase().replace(/[^a-z0-9_]/g, '');

const tries = new Map();                      // very small login throttle: 10 wrong tries / 10 min / username
function throttled(k) { const t = (tries.get(k) || []).filter(x => x > NOW() - 600000); tries.set(k, t); return t.length >= 10; }

const newFam = (code, name) => ({ code, name, seq: 0, users: {}, messages: {}, reminders: {}, memories: {} });
const famKey = c => 'f:' + c;
async function getFam(code) { return getStore().get(famKey(code)); }

function put(fam, coll, item) { fam.seq++; item._s = fam.seq; fam[coll][item.id] = item; }

async function ensureDemo() {
  const st = getStore();
  if (await st.get(famKey(DEMO_CODE))) return;
  await st.lock(async () => {
    if (await st.get(famKey(DEMO_CODE))) return;
    const fam = newFam(DEMO_CODE, 'Sharma Parivar'), t = NOW() - 3600000;
    const mem = [
      ['savitri', 'Rohan, Meera aur Arjun ke saath Sunday ko mandir jaana hai', 'hi', true], ['savitri', 'The spare house key is with Sharma aunty next door', 'en', false],
      ['savitri', 'Dadaji\'s birthday is on 14 March', 'en', true]];
    const people = [
      ['savitri', 'Savitri', 'सावित्री', 'Grandmother', 'grandmother', 'hi', '', ['savitri', 'mom', 'mother', 'mummy', 'grandmother', 'grandma', 'dadi', 'maa', 'माँ', 'मां', 'मम्मी', 'दादी', 'नानी', 'सावित्री']],
      ['rohan', 'Rohan', 'रोहन', 'Son', 'son', 'en', '', ['rohan', 'son', 'brother', 'बेटा', 'बेटे', 'रोहन']],
      ['meera', 'Meera', 'मीरा', 'Daughter', 'daughter', 'hi', '', ['meera', 'daughter', 'sister', 'बेटी', 'मीरा', 'दीदी']],
      ['arjun', 'Arjun', 'अर्जुन', 'Grandson', 'grandson', 'ta', '', ['arjun', 'grandson', 'पोता', 'अर्जुन']]];
    for (const [id, en, hi, rel, relKey, lang, phone, names] of people) {
      const salt = crypto.randomBytes(8).toString('hex');
      await st.set('u:' + id, { username: id, salt, hash: await hash(DEMO_PASS, salt), fam: DEMO_CODE });
      put(fam, 'users', { id, name: { en, hi }, rel: { en: rel }, relKey, lang, phone, names, account: true, _u: t });
    }
    mem.forEach((m, i) => put(fam, 'memories', { id: 'dm' + i, owner: m[0], text: m[1], lang: m[2], shared: m[3], t, _u: t }));
    await st.set(famKey(DEMO_CODE), fam);
  });
}

const visible = (coll, it, me) => {
  if (coll === 'messages') return it.from === me || it.to === me;
  if (coll === 'memories') return it.shared || it.owner === me;
  if (coll === 'reminders') return it.owner === me || it.med;
  return true;
};
const may = (coll, it, old, me, demo) => {
  if (demo) return true;                           // the shared demo family lets one phone switch persona
  if (coll === 'messages') return it.from === me || it.to === me;
  if (coll === 'memories' || coll === 'reminders') return it.owner === me;
  if (coll === 'users') return it.id === me || it.managed || (old && old.managed);
  return false;
};
const strip = it => { const o = Object.assign({}, it); return o; };

async function route(op, body, ip) {
  body = body || {};
  const st = getStore();
  await ensureDemo();
  if (op === 'health') { const t = String(NOW()); await st.set('ping', { t }); const back = await st.get('ping'); return { s: 200, b: { ok: true, store: st.kind, roundtrip: !!back && back.t === t, err: st.err || null, demo: { family: DEMO_CODE, users: ['savitri', 'rohan', 'meera', 'arjun'], password: DEMO_PASS } } }; }

  if (op === 'understand') {
    const tk = await verify(body.token); if (!tk) return { s: 401, b: { error: 'login again' } };
    const t = (tries.get('u:' + tk.u) || []).filter(x => x > NOW() - 60000); if (t.length >= 30) return { s: 429, b: { error: 'slow down a little' } };
    t.push(NOW()); tries.set('u:' + tk.u, t);
    try { return { s: 200, b: await require('./llm').understand(body) }; } catch (e) { return { s: 503, b: { error: 'understanding service unavailable', why: String(e.message).slice(0, 120) } }; }
  }
  if (op === 'llmcheck') {                                // runs the example sentence through the LLM inside the server
    const q = String(body.q || '').slice(0, 300) || 'मीरा से कहो कि वह मुझे रात 9 बजे फोन करे और पोते से कहो कि वह कल सुबह मेरी दवाइयां ले आए';
    const users = [['savitri', ['Savitri', 'सावित्री', 'Grandmother', 'दादी'], true], ['rohan', ['Rohan', 'रोहन', 'Son', 'बेटा', 'बेटे'], false], ['meera', ['Meera', 'मीरा', 'Daughter', 'बेटी'], false], ['arjun', ['Arjun', 'अर्जुन', 'Grandson', 'पोता', 'पोते'], false]].map(x => ({ id: x[0], names: x[1], me: x[2] }));
    try { return { s: 200, b: await require('./llm').understand({ text: q, lang: 'Hindi', users, now: new Date(Date.now() + 19800000).toISOString().slice(0, 16).replace('T', ' ') + ' IST' }) }; } catch (e) { return { s: 200, b: { error: String(e.message).slice(0, 200) } }; }
  }
  if (op === 'isolation') {                               // proves what each demo login can see (creates and removes one test message)
    const out = {}, tok = async u => (await route('login', { username: u, password: DEMO_PASS })).b.token, id = 'iso' + NOW() % 1e7;
    const T = { s: await tok('savitri'), m: await tok('meera'), r: await tok('rohan') };
    await route('sync', { token: T.s, since: 0, changes: { messages: [{ id, from: 'savitri', to: 'meera', lang: 'en', text: 'iso test', tr: 'iso test', t: NOW(), _u: NOW() }] } });
    for (const [k, t] of Object.entries(T)) { const r = (await route('sync', { token: t, since: 0 })).b; out[k === 's' ? 'savitri' : k === 'm' ? 'meera' : 'rohan'] = { sees_iso_message: r.items.messages.some(m => m.id === id), messages: r.items.messages.length, memories: r.items.memories.length, reminders: r.items.reminders.length }; }
    await route('sync', { token: T.s, since: 0, deleted: { messages: [id] } });
    return { s: 200, b: out };
  }
  if (op === 'timing') {
    const out = {}, T = async (n, f) => { const t = NOW(); try { const v = await Promise.race([f(), new Promise((_, r) => setTimeout(() => r(new Error('>4s')), 4000))]); out[n] = (NOW() - t) + 'ms' + (v === null ? ' null' : ' ok'); } catch (e) { out[n] = 'ERR ' + e.message; } };
    await T('get_user', () => st.get('u:rohan')); await T('get_fam', () => st.get(famKey(DEMO_CODE))); await T('set_ping', () => st.set('ping', { t: 1 })); await T('hash', () => hash('x', 'y'));
    return { s: 200, b: out };
  }
  if (op === 'probe') {                                  // runs the demo login + sync inside the server and reports any error
    const out = {};
    try {
      const l = await route('login', { username: 'rohan', password: DEMO_PASS }); out.login = l.s;
      const sy = await route('sync', { token: l.b.token, since: 0 }); out.sync = sy.s; out.users = sy.b.items && sy.b.items.users.length; out.memories = sy.b.items && sy.b.items.memories.length;
    } catch (e) { out.error = String(e && e.stack || e).slice(0, 400); }
    return { s: 200, b: out };
  }
  if (op === 'register') {
    const username = uid(body.username), pw = clean(body.password, 80), name = clean(body.name, 40) || username;
    if (username.length < 3) return { s: 400, b: { error: 'username must be 3+ letters or digits' } };
    if (pw.length < 6) return { s: 400, b: { error: 'password must be 6+ characters' } };
    return st.lock(async () => {
      if (await st.get('u:' + username)) return { s: 409, b: { error: 'username taken' } };
      let code, fam;
      if (body.join) { code = clean(body.join, 20).toUpperCase(); fam = await getFam(code); if (!fam) return { s: 404, b: { error: 'family code not found' } }; }
      else { code = 'FAM-' + crypto.randomInt(1000, 10000); while (await getFam(code)) code = 'FAM-' + crypto.randomInt(1000, 10000); fam = newFam(code, clean(body.familyName, 40) || name + ' Parivar'); }
      const salt = crypto.randomBytes(8).toString('hex');
      await st.set('u:' + username, { username, salt, hash: await hash(pw, salt), fam: code });
      const lang = clean(body.lang, 3) || 'hi', nm = {}; nm[/[A-Za-z]/.test(name) ? 'en' : lang] = name;
      const rec = { id: username, name: nm, rel: { en: clean(body.rel, 30) || 'Family' }, relKey: clean(body.relKey, 20) || null, lang, phone: clean(body.phone, 20), names: [username, name.toLowerCase()], account: true, _u: NOW() };
      put(fam, 'users', rec); await st.set(famKey(code), fam);
      return { s: 200, b: { token: await sign({ u: username, f: code, e: NOW() + 30 * 864e5 }), me: username, family: { code, name: fam.name }, demo: isDemo(username, code) } };
    });
  }
  if (op === 'login') {
    const username = uid(body.username); if (throttled(username)) return { s: 429, b: { error: 'too many tries, wait a few minutes' } };
    const u = await st.get('u:' + username);
    if (!u || (await hash(clean(body.password, 80), u.salt)) !== u.hash) { (tries.get(username) || tries.set(username, []).get(username)).push(NOW()); return { s: 401, b: { error: 'wrong username or password' } }; }
    const fam = await getFam(u.fam);
    return { s: 200, b: { token: await sign({ u: username, f: u.fam, e: NOW() + 30 * 864e5 }), me: username, family: { code: u.fam, name: fam ? fam.name : '' }, demo: isDemo(username, u.fam) } };
  }
  if (op === 'sync') {
    const tk = await verify(body.token); if (!tk) return { s: 401, b: { error: 'login again' } };
    const demo = isDemo(tk.u, tk.f); let me = tk.u; if (demo && body.as && /^[a-z0-9_]+$/.test(body.as)) me = body.as;
    return st.lock(async () => {
      let fam = await getFam(tk.f); if (!fam) { fam = newFam(tk.f, body.familyName || 'Family'); }
      let n = 0; const ch = body.changes || {}, del = body.deleted || {};
      for (const coll of COLL) {
        for (const it of (ch[coll] || []).slice(0, 500)) {
          if (!it || !it.id || typeof it.id !== 'string' || it.id.length > 40) continue;
          const old = fam[coll][it.id];
          if (!may(coll, it, old, me, demo) || (old && old._u > (it._u || 0))) continue;
          if (JSON.stringify(it).length > 20000) continue;
          const o = strip(it); delete o._s; o._u = it._u || NOW(); put(fam, coll, o); n++;
        }
        for (const id of (del[coll] || []).slice(0, 500)) {
          const old = fam[coll][id]; if (old && old._del) continue;
          if (old && !may(coll, old, old, me, demo)) continue;
          put(fam, coll, { id, _del: true, _u: NOW(), owner: old && old.owner, from: old && old.from, to: old && old.to, shared: old && old.shared, med: old && old.med }); n++;
        }
      }
      if (n) await st.set(famKey(tk.f), fam);
      const since = +body.since || 0, out = { users: [], messages: [], reminders: [], memories: [] };
      for (const coll of COLL) for (const it of Object.values(fam[coll])) if (it._s > since && visible(coll, it, me)) out[coll].push(it);
      return { s: 200, b: { seq: fam.seq, me, family: { code: fam.code, name: fam.name }, items: out, applied: n } };
    });
  }
  return { s: 404, b: { error: 'unknown op' } };
}
module.exports = { route, DEMO_CODE, DEMO_PASS };
