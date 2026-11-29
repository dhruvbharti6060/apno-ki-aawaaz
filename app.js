/* APNO KI AAWAAZ — voice-first family messages, memories and reminders.
   No build step, no backend. Real: speech in/out (browser), voice recording, intent parsing,
   storage (localStorage), message status tracking, reminders, privacy controls.
   Simulated: other family members' devices (switch user on top), SMS/WhatsApp delivery, invites,
   and translation fallback when the free translation API is unreachable. */
(function () {
'use strict';

/* ---------- strings ---------- */
const T = {
  en: {
    speak: 'Tap and speak', listening: 'Listening… tap to stop', type: 'Or type instead', go: 'Go',
    tabs: { home: 'Talk', msgs: 'Messages', mems: 'Memories', rems: 'Reminders', fam: 'Family', about: 'About' },
    hello: n => `Hello ${n}. Tap the big button and speak.`,
    ex: ['Tell my son that I need him to call me this Sunday', 'Remember that Dadaji\'s birthday is on 14 March', 'When is Dadaji\'s birthday?', 'Remind me to take my medicine in 1 minute', 'Did my son reply?', 'Read my messages'],
    noSpeech: 'Voice input is not supported on this browser. Please use Chrome, or type below.',
    micDenied: 'Microphone is blocked. Allow the microphone, or type below.',
    didntGet: 'I did not catch that. Please try again.',
    unknown: 'I can send messages, save memories, set reminders, and answer questions. Try: "Tell my son that I need him to call me".',
    whoSend: 'Who should I send this to?', whatSay: n => `What should I tell ${n}?`,
    confirm: (n, m) => `I will tell ${n}: "${m}". Shall I send it? Say yes or no.`,
    sent: n => `Done. Message sent to ${n}.`, cancelled: 'Okay, I did not send it.',
    send: 'Send', cancel: 'Cancel', yes: 'Yes, send',
    noUser: 'I could not find that person in your family. Please check the Family tab.',
    replyYes: (n, m) => `${n} replied: "${m}"`, replyNo: n => `${n} has not replied yet.`,
    lastStatus: (s) => `Your last message to them is ${s}.`,
    st: { sent: 'sent', delivered: 'delivered', heard: 'heard', ack: 'acknowledged' },
    noMsgs: 'You have no new messages.', msgFrom: (n, m) => `Message from ${n}: ${m}`,
    memSaved: 'Saved. I will remember that.', memPrivate: 'It is private to you.', memShared: 'Family can see it.',
    memFound: m => `Here is what I have: ${m}`, memNone: 'I could not find anything saved about that.',
    remSaved: (m, w) => `Reminder set: ${m}${w ? ', ' + w : ''}.`, remNone: 'You have no reminders.', remList: n => `You have ${n} reminders.`,
    remNow: m => `Reminder: ${m}`,
    inbox: 'Inbox', sentbox: 'Sent', none: 'Nothing here yet.',
    playOrig: 'Original voice', playTr: 'Hear in my language', gotIt: 'Got it ✓', reply: 'Reply by voice',
    from: 'From', to: 'To', original: 'Original', translated: 'Translated', live: 'live translation', sim: 'simulated translation', miss: 'NOT translated', retry: 'Translate again', trFail: 'Translation is unavailable right now. Playing the original message instead.',
    stepSent: 'Sent', stepDel: 'Delivered', stepHeard: 'Heard', stepAck: 'Acknowledged',
    private: 'Private', shared: 'Shared with family', makeShared: 'Share', makePrivate: 'Make private', del: 'Delete',
    mine: 'My memories', fams: 'Shared by family', mems: 'Saved memories', rems: 'My reminders', done: 'Done', undo: 'Undo',
    group: 'Family group', code: 'Invite code', members: 'Members', addMember: 'Add family member', name: 'Name', rel: 'Relation',
    prefLang: 'Preferred language', addBtn: 'Send invite', invited: n => `Invite sent to ${n} (simulated).`, keepVoice: 'Keep my original voice recording',
    wipe: 'Delete all my saved data', wiped: 'All your data was deleted.', whoTitle: 'Who is using this phone?',
    speaking: 'Speaking', replyingTo: n => `Replying to ${n}. Speak your message.`,
    aboutTitle: 'What works and what is simulated', real: 'REAL', simB: 'SIMULATED',
    thisSunday: 'this Sunday'
  },
  hi: {
    speak: 'दबाएँ और बोलें', listening: 'सुन रहा हूँ… रोकने के लिए दबाएँ', type: 'या लिखकर बताएँ', go: 'भेजें',
    tabs: { home: 'बोलें', msgs: 'संदेश', mems: 'यादें', rems: 'रिमाइंडर', fam: 'परिवार', about: 'जानकारी' },
    hello: n => `नमस्ते ${n}। बड़ा बटन दबाइए और बोलिए।`,
    ex: ['बेटे को बोलो कि इस रविवार मुझे फ़ोन करे', 'याद रखो कि दादाजी का जन्मदिन 14 मार्च को है', 'दादाजी का जन्मदिन कब है?', 'मुझे 1 मिनट में दवाई लेने की याद दिलाओ', 'क्या बेटे ने जवाब दिया?', 'मेरे संदेश सुनाओ'],
    noSpeech: 'इस ब्राउज़र में बोलकर काम नहीं होता। Chrome इस्तेमाल करें, या नीचे लिखें।',
    micDenied: 'माइक्रोफ़ोन बंद है। माइक की अनुमति दें, या नीचे लिखें।',
    didntGet: 'मैं समझ नहीं पाया। कृपया फिर से बोलिए।',
    unknown: 'मैं संदेश भेज सकता हूँ, यादें सहेज सकता हूँ, रिमाइंडर लगा सकता हूँ और सवालों के जवाब दे सकता हूँ। बोलिए: "बेटे को बोलो कि मुझे फ़ोन करे"।',
    whoSend: 'यह किसे भेजना है?', whatSay: n => `${n} को क्या कहना है?`,
    confirm: (n, m) => `मैं ${n} को बताऊँगा: "${m}"। भेज दूँ? हाँ या नहीं बोलिए।`,
    sent: n => `हो गया। ${n} को संदेश भेज दिया।`, cancelled: 'ठीक है, मैंने नहीं भेजा।',
    send: 'भेजें', cancel: 'रद्द करें', yes: 'हाँ, भेजो',
    noUser: 'यह व्यक्ति आपके परिवार में नहीं मिला। परिवार टैब देखें।',
    replyYes: (n, m) => `${n} ने जवाब दिया: "${m}"`, replyNo: n => `${n} ने अभी जवाब नहीं दिया।`,
    lastStatus: s => `आपका आख़िरी संदेश: ${s}।`,
    st: { sent: 'भेजा गया', delivered: 'पहुँच गया', heard: 'सुन लिया गया', ack: 'समझ लिया गया' },
    noMsgs: 'आपके कोई नए संदेश नहीं हैं।', msgFrom: (n, m) => `${n} का संदेश: ${m}`,
    memSaved: 'सहेज लिया। मैं याद रखूँगा।', memPrivate: 'यह सिर्फ़ आपके लिए है।', memShared: 'परिवार इसे देख सकता है।',
    memFound: m => `मेरे पास यह है: ${m}`, memNone: 'इस बारे में मुझे कुछ सहेजा हुआ नहीं मिला।',
    remSaved: (m, w) => `रिमाइंडर लग गया: ${m}${w ? ', ' + w : ''}।`, remNone: 'आपका कोई रिमाइंडर नहीं है।', remList: n => `आपके ${n} रिमाइंडर हैं।`,
    remNow: m => `रिमाइंडर: ${m}`,
    inbox: 'आए हुए', sentbox: 'भेजे हुए', none: 'अभी कुछ नहीं है।',
    playOrig: 'असली आवाज़', playTr: 'मेरी भाषा में सुनें', gotIt: 'समझ गया ✓', reply: 'बोलकर जवाब दें',
    from: 'से', to: 'को', original: 'मूल', translated: 'अनुवाद', live: 'लाइव अनुवाद', sim: 'नमूना अनुवाद', miss: 'अनुवाद नहीं हुआ', retry: 'फिर से अनुवाद करें', trFail: 'अभी अनुवाद नहीं हो पा रहा। मूल संदेश सुना रहा हूँ।',
    stepSent: 'भेजा', stepDel: 'पहुँचा', stepHeard: 'सुना', stepAck: 'समझा',
    private: 'निजी', shared: 'परिवार के साथ', makeShared: 'साझा करें', makePrivate: 'निजी करें', del: 'मिटाएँ',
    mine: 'मेरी यादें', fams: 'परिवार ने साझा किया', mems: 'सहेजी हुई यादें', rems: 'मेरे रिमाइंडर', done: 'हो गया', undo: 'वापस',
    group: 'परिवार समूह', code: 'न्योता कोड', members: 'सदस्य', addMember: 'सदस्य जोड़ें', name: 'नाम', rel: 'रिश्ता',
    prefLang: 'पसंदीदा भाषा', addBtn: 'न्योता भेजें', invited: n => `${n} को न्योता भेजा (नमूना)।`, keepVoice: 'मेरी असली आवाज़ रिकॉर्ड रखें',
    wipe: 'मेरा सारा डेटा मिटाएँ', wiped: 'आपका सारा डेटा मिटा दिया गया।', whoTitle: 'अभी फ़ोन कौन चला रहा है?',
    speaking: 'बोल रहा हूँ', replyingTo: n => `${n} को जवाब दे रहे हैं। अपना संदेश बोलिए।`,
    aboutTitle: 'क्या सच में चलता है और क्या नमूना है', real: 'असली', simB: 'नमूना',
    thisSunday: 'इस रविवार'
  }
};

/* ---------- sample family (simulated accounts) ---------- */
const SEED_USERS = [
  { id: 'savitri', name: { en: 'Savitri', hi: 'सावित्री' }, rel: { en: 'Grandmother', hi: 'दादी' }, lang: 'hi',
    names: ['savitri', 'mom', 'mother', 'mummy', 'grandmother', 'grandma', 'dadi', 'maa', 'माँ', 'मां', 'मम्मी', 'दादी', 'नानी', 'सावित्री'] },
  { id: 'rohan', name: { en: 'Rohan', hi: 'रोहन' }, rel: { en: 'Son', hi: 'बेटा' }, lang: 'en',
    names: ['rohan', 'son', 'brother', 'बेटा', 'बेटे', 'रोहन', 'भाई', 'भैया'] },
  { id: 'meera', name: { en: 'Meera', hi: 'मीरा' }, rel: { en: 'Daughter', hi: 'बेटी' }, lang: 'hi',
    names: ['meera', 'daughter', 'sister', 'बेटी', 'मीरा', 'दीदी', 'बहन'] }
];
const nowTs = () => Date.now();
function seed() {
  return {
    v: 1, me: 'savitri', ui: 'hi', keepVoice: true,
    group: { name: 'Sharma Parivar', code: 'SHARMA-' + Math.floor(1000 + Math.random() * 9000) },
    users: JSON.parse(JSON.stringify(SEED_USERS)), messages: [], reminders: [],
    memories: [
      { id: 'm1', owner: 'savitri', text: 'Dadaji\'s birthday is on 14 March', shared: true, t: nowTs() },
      { id: 'm2', owner: 'savitri', text: 'The spare house key is with Sharma aunty next door', shared: false, t: nowTs() },
      { id: 'm3', owner: 'savitri', text: 'मेरी दवाई रोज़ सुबह नाश्ते के बाद लेनी है', shared: false, t: nowTs() }
    ],
    pendingSend: null, replyTarget: null
  };
}
let S;
try { S = JSON.parse(localStorage.getItem('apno_v1')); } catch (e) { S = null; }
if (!S || S.v !== 1) S = seed();
const save = () => { try { localStorage.setItem('apno_v1', JSON.stringify(S)); } catch (e) {} };
const audioStore = {};                         // id -> dataURL (also persisted when small)
function putAudio(id, url) { audioStore[id] = url; try { if (url.length < 400000) localStorage.setItem('apno_a_' + id, url); } catch (e) {} }
function getAudio(id) { if (audioStore[id]) return audioStore[id]; try { return localStorage.getItem('apno_a_' + id); } catch (e) { return null; } }

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const L = () => T[S.ui];
const me = () => S.users.find(u => u.id === S.me);
const user = id => S.users.find(u => u.id === id);
const uname = (u, lang) => u.name[lang || S.ui] || u.name.en;
const urel = (u, lang) => u.rel[lang || S.ui] || u.rel.en;
const rid = () => Math.random().toString(36).slice(2, 9);
let toastTimer;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.hidden = true, 3800); }
const ago = ts => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

/* ---------- speech ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function speak(text, lang) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const code = (lang || S.ui) === 'hi' ? 'hi-IN' : 'en-IN';
  u.lang = code; u.rate = 0.9;
  const v = speechSynthesis.getVoices().find(v => v.lang === code) || speechSynthesis.getVoices().find(v => v.lang.startsWith(code.slice(0, 2)));
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}
function say(text, lang) { $('#reply').textContent = text; speak(text, lang); }

/* ---------- translation (live API with simulated fallback) ---------- */
const norm = s => s.toLowerCase().replace(/\u093c/g, '').replace(/[.!?।,]+/g, ' ').replace(/\s+/g, ' ').trim();
async function fetchJSON(url) {
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 6000);
  try { const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) throw new Error('http'); return await r.json(); }
  finally { clearTimeout(tm); }
}
/* tiny offline demo rules, used only if every live provider fails (labelled "simulated") */
function demoTranslate(text, to) {
  const n = norm(text);
  if (to === 'en') {
    if (/(फोन|कॉल)/.test(n) && /(रविवार|संडे)/.test(n)) return 'Please call me this Sunday';
    if (/(फोन|कॉल)/.test(n)) return 'Please call me';
    if (/दवाई/.test(n)) return 'Please take your medicine';
    if (/खाना/.test(n)) return 'Please eat your meal';
    if (/(हाँ|हां)/.test(n) && /रविवार/.test(n)) return 'Yes, I will call on Sunday';
  } else if (to === 'hi') {
    if (/call/.test(n) && /sunday/.test(n) && /(i will|i ll)/.test(n)) return 'हाँ, मैं रविवार को फ़ोन करूँगा';
    if (/call/.test(n) && /sunday/.test(n)) return 'इस रविवार मुझे फ़ोन करना';
    if (/call/.test(n)) return 'मुझे फ़ोन करना';
    if (/medicine/.test(n)) return 'अपनी दवाई ले लेना';
  }
  return null;
}
async function translate(text, from, to) {
  if (from === to) return { text, src: 'same' };
  const q = encodeURIComponent(text);
  try { // provider 1: Google translate (public endpoint)
    const j = await fetchJSON('https://translate.googleapis.com/translate_a/single?client=gtx&sl=' + from + '&tl=' + to + '&dt=t&q=' + q);
    const out = (j[0] || []).map(x => x[0]).join('').trim();
    if (out && norm(out) !== norm(text)) return { text: out, src: 'live' };
  } catch (e) { /* next */ }
  try { // provider 2: MyMemory
    const j = await fetchJSON('https://api.mymemory.translated.net/get?q=' + q + '&langpair=' + from + '|' + to);
    const tt = j && j.responseData && j.responseData.translatedText;
    if (tt && !/MYMEMORY WARNING|INVALID|QUERY LENGTH/i.test(tt) && norm(tt) !== norm(text)) return { text: tt, src: 'live' };
  } catch (e) { /* next */ }
  const d = demoTranslate(text, to);
  if (d) return { text: d, src: 'sim' };
  return { text: text, src: 'sim-miss' };
}

/* ---------- family lookup ---------- */
function findUser(text) {
  const lo = text.toLowerCase();
  for (const u of S.users) {
    if (u.id === S.me) continue;
    for (const n of u.names) {
      const ascii = /^[a-z ]+$/.test(n);
      const hit = ascii ? new RegExp('(^|[^a-z])' + n + '([^a-z]|$)').test(lo) : lo.includes(n);
      if (hit) return u;
    }
  }
  return null;
}

/* ---------- intent parsing (English + Hindi, rule-based) ---------- */
const DAYS = { sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6, 'रविवार': 0, 'सोमवार': 1, 'मंगलवार': 2, 'बुधवार': 3, 'गुरुवार': 4, 'शुक्रवार': 5, 'शनिवार': 6 };
function parseWhen(t) {
  const lo = t.toLowerCase();
  let m = lo.match(/in (\d+)\s*(?:minutes?|mins?)/) || lo.match(/(\d+)\s*मिनट/);
  if (m) return { label: m[0], dueAt: nowTs() + (+m[1]) * 60000 };
  m = lo.match(/in (\d+)\s*hours?/) || lo.match(/(\d+)\s*घंटे/);
  if (m) return { label: m[0], dueAt: nowTs() + (+m[1]) * 3600000 };
  let label = '', base = null;
  if (/tomorrow|कल/.test(lo)) { label = /tomorrow/.test(lo) ? 'tomorrow' : 'कल'; base = new Date(); base.setDate(base.getDate() + 1); }
  else if (/today|tonight|आज/.test(lo)) { label = /today|tonight/.test(lo) ? 'today' : 'आज'; base = new Date(); }
  for (const d in DAYS) if (lo.includes(d)) { label = d; base = new Date(); const diff = (DAYS[d] - base.getDay() + 7) % 7 || 7; base.setDate(base.getDate() + diff); }
  if (!base) return { label: '', dueAt: null };
  base.setHours(9, 0, 0, 0);
  const tm = lo.match(/(?:at\s*)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)/);
  if (tm) { let h = +tm[1] % 12; if (tm[3] === 'pm') h += 12; base.setHours(h, +(tm[2] || 0), 0, 0); label += ' ' + tm[0]; }
  return { label, dueAt: base.getTime() };
}
const STOP = new Set(['what', 'when', 'where', 'who', 'is', 'the', 'my', 'a', 'an', 'of', 'to', 'and', 'did', 'do', 'does', 'tell', 'me', 'about', 'on', 'in', 'क्या', 'कब', 'कहाँ', 'कौन', 'है', 'का', 'की', 'के', 'में', 'को', 'मुझे', 'बताओ', 'था', 'थी', 'से', 'पर']);

function parse(raw) {
  const text = raw.trim().replace(/[?!।.]+$/g, '').trim();
  const lo = text.toLowerCase();
  if (S.pendingSend) {
    if (/^(yes|yeah|yep|ok|okay|send|send it|sure|haan|han|हाँ|हां|जी|ठीक|ठीक है|भेज दो|भेजो)/i.test(lo)) return { type: 'confirmYes' };
    if (/^(no|nope|cancel|stop|नहीं|नही|रुको|मत|रद्द)/i.test(lo)) return { type: 'confirmNo' };
  }
  if (S.replyTarget) return { type: 'send', to: user(S.replyTarget), body: text };

  if (/(my reminders|what.*reminders|list.*reminders|मेरे रिमाइंडर|कौन.*रिमाइंडर|रिमाइंडर.*(सुनाओ|बताओ))/i.test(lo)) return { type: 'listRem' };
  if (/(read|play|check).*(message|messages)|new messages|मेरे (संदेश|मैसेज)|संदेश (सुनाओ|पढ़ो)|कोई (संदेश|मैसेज)/i.test(lo)) return { type: 'readMsgs' };

  const u = findUser(text);
  if (u && /(reply|replied|respond|responded|answer|जवाब|उत्तर|रिप्लाई)/i.test(lo)) return { type: 'replyCheck', who: u };
  if (u && /(\bhear\b|\bheard\b|listen|सुना|सुन\b)/i.test(lo)) return { type: 'replyCheck', who: u, statusOnly: true };

  let m = text.match(/^(?:please\s+)?(?:tell|message|inform|ask|say to|text)\s+(?:my\s+)?(.+?)\s+(?:that|to)\s+(.+)$/i);
  if (m) { const w = findUser(m[1]); return { type: 'send', to: w, body: m[2], nameText: m[1] }; }
  m = text.match(/^(?:please\s+)?(?:tell|message|inform|text)\s+(?:my\s+)?(.+)$/i);
  if (m && findUser(m[1])) return { type: 'send', to: findUser(m[1]), body: '' };
  m = text.match(/^(.+?)\s*(?:से|को)\s*(?:कहो|बोलो|बताओ|कह दो|बोल दो|कहना)\s*(?:कि|की)?\s*(.*)$/);
  if (m) return { type: 'send', to: findUser(m[1]), body: m[2], nameText: m[1] };

  if (/remind me|याद दिला|रिमाइंडर/i.test(lo)) {
    let body = text.replace(/^(please\s+)?remind me\s*(to|about|that)?\s*/i, '').replace(/(मुझे|याद दिलाना|याद दिला देना|याद दिलाओ|याद दिला दो|रिमाइंडर लगाओ|रिमाइंडर)/g, ' ').replace(/\s+/g, ' ').trim();
    const w = parseWhen(text);
    return { type: 'remind', body: body || text, when: w };
  }
  m = text.match(/^(?:please\s+)?(?:remember|save|note|store)\s*(?:that)?\s+(.+)$/i);
  if (m) return { type: 'remember', body: m[1] };
  if (/(याद रखो|याद रखना|सेव करो|नोट करो|लिख लो)/.test(text)) {
    const body = text.replace(/(याद रखो|याद रखना|सेव करो|नोट करो|लिख लो)/g, ' ').replace(/^\s*कि\s+/, '').replace(/\s+कि\s+/, ' ').replace(/\s+/g, ' ').trim();
    return { type: 'remember', body };
  }
  return { type: 'ask', q: text };
}

/* ---------- actions ---------- */
async function handle(raw) {
  raw = (raw || '').trim();
  if (!raw) { say(L().didntGet); return; }
  const p = parse(raw);
  const l = L();
  switch (p.type) {
    case 'confirmYes': return doSend();
    case 'confirmNo': S.pendingSend = null; save(); render(); return say(l.cancelled);
    case 'send': {
      const to = p.to;
      if (!to) { S.replyTarget = null; say(l.noUser); return; }
      if (!p.body) { S.replyTarget = to.id; save(); return say(l.whatSay(uname(to))); }
      S.replyTarget = null;
      S.pendingSend = { to: to.id, body: p.body, audioPromise: lastAudioPromise };
      lastAudioPromise = null; renderConfirm(to, p.body); return;
    }
    case 'replyCheck': return replyCheck(p);
    case 'readMsgs': return readMsgs();
    case 'listRem': {
      const mine = S.reminders.filter(r => r.owner === S.me && !r.done);
      if (!mine.length) return say(l.remNone);
      say(l.remList(mine.length) + ' ' + mine.map(r => r.text + (r.when ? ' (' + r.when + ')' : '')).join('. '));
      return setTab('rems');
    }
    case 'remind': {
      S.reminders.push({ id: rid(), owner: S.me, text: p.body, when: p.when.label, dueAt: p.when.dueAt, done: false, fired: false, t: nowTs() });
      save(); render(); return say(l.remSaved(p.body, p.when.label));
    }
    case 'remember': {
      const lo = raw.toLowerCase();
      const shared = /(share|family can|tell everyone|सबको|परिवार को बता|साझा)/.test(lo);
      S.memories.push({ id: rid(), owner: S.me, text: p.body, shared, t: nowTs() });
      save(); render(); return say(l.memSaved + ' ' + (shared ? l.memShared : l.memPrivate));
    }
    default: return answer(p.q);
  }
}

let lastAudioPromise = null;
function renderConfirm(to, body) {
  const l = L();
  const msg = l.confirm(uname(to), body);
  $('#reply').innerHTML = esc(msg) + '<div class="row"><button class="btn green" id="c-yes">' + esc(l.yes) + '</button><button class="btn alt" id="c-no">' + esc(l.cancel) + '</button></div>';
  $('#c-yes').onclick = doSend; $('#c-no').onclick = () => handle('no');
  speak(msg);
}
async function doSend() {
  const ps = S.pendingSend; if (!ps) return;
  S.pendingSend = null;
  const to = user(ps.to), from = me();
  const tr = await translate(ps.body, from.lang, to.lang);
  const id = rid();
  const audio = ps.audioPromise ? await ps.audioPromise : null;
  if (audio) putAudio(id, audio);
  const prev = [...S.messages].reverse().find(m => m.from === to.id && m.to === from.id && !m.answered);
  S.messages.push({ id, from: from.id, to: to.id, lang: from.lang, text: ps.body, tr: tr.text, trSrc: tr.src, hasAudio: !!audio, t: nowTs(), delivered: nowTs(), heard: null, ack: null });
  if (prev) prev.answered = true;
  save(); render();
  toast('📲 ' + (S.ui === 'hi' ? 'SMS/WhatsApp सूचना भेजी (नमूना) → ' : 'SMS/WhatsApp alert sent (simulated) → ') + uname(to));
  say(L().sent(uname(to)));
}
function statusOf(m) { const st = L().st; return m.ack ? st.ack : m.heard ? st.heard : m.delivered ? st.delivered : st.sent; }
function replyCheck(p) {
  const l = L(), w = p.who;
  const out = [...S.messages].reverse().find(m => m.from === S.me && m.to === w.id);
  const reply = out && [...S.messages].reverse().find(m => m.from === w.id && m.to === S.me && m.t > out.t);
  if (p.statusOnly || !reply) {
    let msg = reply ? '' : l.replyNo(uname(w));
    if (out) msg += ' ' + l.lastStatus(statusOf(out));
    else if (!reply) msg = l.replyNo(uname(w));
    if (p.statusOnly && reply) msg = l.replyYes(uname(w), reply.lang === S.ui ? reply.text : reply.tr);
    return say(msg.trim());
  }
  const body = reply.lang === me().lang ? reply.text : reply.tr;
  say(l.replyYes(uname(w), body), me().lang);
}
function readMsgs() {
  const l = L();
  const inbox = S.messages.filter(m => m.to === S.me && !m.heard);
  if (!inbox.length) return say(l.noMsgs);
  const first = inbox[0];
  inbox.forEach(m => m.heard = nowTs()); save(); render();
  const parts = inbox.map(m => l.msgFrom(uname(user(m.from)), m.tr));
  say(parts.join(' '), me().lang);
}
function answer(q) {
  const l = L();
  const toks = q.toLowerCase().split(/[\s,]+/).map(w => w.replace(/['’]s$/, '')).filter(w => w.length > 1 && !STOP.has(w));
  const visible = S.memories.filter(m => m.owner === S.me || m.shared);
  let best = null, bestScore = 0;
  for (const m of visible) {
    const mt = m.text.toLowerCase();
    const score = toks.reduce((a, w) => a + (mt.includes(w) ? 1 : 0), 0);
    if (score > bestScore) { best = m; bestScore = score; }
  }
  if (best && bestScore > 0) { setTab('mems'); return say(l.memFound(best.text), /[ऀ-ॿ]/.test(best.text) ? 'hi' : 'en'); }
  const looksQ = /^(what|when|where|who|how|which|क्या|कब|कहाँ|कौन|कैसे)|\?$/i.test(q.trim()) || toks.length > 0 && /(birthday|key|medicine|जन्मदिन|दवाई)/i.test(q);
  say(looksQ ? l.memNone : l.unknown);
}

/* ---------- mic: speech recognition + best-effort original-voice recording ---------- */
let rec = null, listening = false, mediaRec = null, chunks = [], micStream = null, finalText = '';
async function startRecorder() {
  if (!S.keepVoice || !navigator.mediaDevices || !window.MediaRecorder) return;
  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRec = new MediaRecorder(micStream); chunks = [];
    mediaRec.ondataavailable = e => e.data.size && chunks.push(e.data);
    mediaRec.start();
  } catch (e) { mediaRec = null; }
}
function stopRecorder() {
  if (!mediaRec) return null;
  const mr = mediaRec, ms = micStream; mediaRec = null; micStream = null;
  return new Promise(res => {
    mr.onstop = () => {
      ms && ms.getTracks().forEach(t => t.stop());
      const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
      const fr = new FileReader(); fr.onloadend = () => res(fr.result); fr.onerror = () => res(null); fr.readAsDataURL(blob);
    };
    try { mr.stop(); } catch (e) { res(null); }
  });
}
function setMic(on) {
  listening = on; const b = $('#mic'); b.classList.toggle('rec', on);
  $('#mic-label').textContent = on ? L().listening : L().speak;
  b.querySelector('.mic-ico').textContent = on ? '⏹' : '🎤';
}
function toggleMic() {
  if (listening) { try { rec && rec.stop(); } catch (e) {} return; }
  if (!SR) { say(L().noSpeech); $('.typebox').open = true; return; }
  speechSynthesis && speechSynthesis.cancel();
  rec = new SR(); rec.lang = S.ui === 'hi' ? 'hi-IN' : 'en-IN'; rec.interimResults = true; rec.continuous = false;
  finalText = ''; $('#heard').textContent = '';
  rec.onresult = e => { let t = ''; for (const r of e.results) t += r[0].transcript; finalText = t; $('#heard').textContent = '“' + t + '”'; };
  rec.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') say(L().micDenied); else if (e.error === 'audio-capture') { S.keepVoice = false; save(); say(L().micDenied); } };
  rec.onend = () => {
    setMic(false);
    const ap = stopRecorder();
    const txt = finalText;
    lastAudioPromise = ap;
    if (txt) handle(txt); else if (!$('#reply').textContent) say(L().didntGet);
  };
  rec.start(); setMic(true); startRecorder();
}

/* ---------- views ---------- */
let tab = 'home';
function setTab(t) { tab = t; render(); }
async function retranslate(m) {
  const r = await translate(m.text, m.lang, user(m.to).lang);
  m.tr = r.text; m.trSrc = r.src; save();
}
function steps(m) {
  const l = L();
  const st = (on, txt, ts) => `<span class="${on ? 'done' : ''}">${on ? '✓ ' : ''}${esc(txt)}${on && ts ? ' ' + ago(ts) : ''}</span>`;
  return `<div class="steps">${st(true, l.stepSent, m.t)}${st(m.delivered, l.stepDel, m.delivered)}${st(m.heard, l.stepHeard, m.heard)}${st(m.ack, l.stepAck, m.ack)}</div>`;
}
function msgCard(m, incoming) {
  const l = L(), other = user(incoming ? m.from : m.to), meU = me();
  const showTr = m.lang !== (incoming ? meU.lang : other.lang);
  const trLabel = m.trSrc === 'live' ? l.live : m.trSrc === 'sim-miss' ? l.miss : l.sim;
  return `<div class="card">
    <div class="meta">${incoming ? l.from : l.to} <b>${esc(uname(other))}</b> · ${ago(m.t)}</div>
    <div>${esc(incoming ? m.tr : m.text)}</div>
    ${showTr || incoming ? `<div class="orig">${l.original}: ${esc(m.text)} ${m.lang !== meU.lang && incoming ? `<span class="badge ${m.trSrc === 'live' ? 'real' : 'sim'}">${trLabel}</span>${m.trSrc === 'sim-miss' ? `<button class="btn alt tog" data-act="retr" data-id="${m.id}">${l.retry}</button>` : ''}` : ''}</div>` : ''}
    ${incoming ? `<div class="row">
      <button class="btn alt" data-act="orig" data-id="${m.id}">▶ ${l.playOrig}${m.hasAudio ? '' : ' (TTS)'}</button>
      <button class="btn alt" data-act="tr" data-id="${m.id}">🔊 ${l.playTr}</button>
      ${m.ack ? '' : `<button class="btn green" data-act="ack" data-id="${m.id}">${l.gotIt}</button>`}
      <button class="btn" data-act="reply" data-id="${m.id}">🎤 ${l.reply}</button></div>` : steps(m)}
  </div>`;
}
function renderMsgs() {
  const l = L();
  const inbox = S.messages.filter(m => m.to === S.me).sort((a, b) => b.t - a.t);
  const sent = S.messages.filter(m => m.from === S.me).sort((a, b) => b.t - a.t);
  $('#tab-msgs').innerHTML = `<h2>${l.inbox}</h2>${inbox.map(m => msgCard(m, true)).join('') || `<div class="empty">${l.none}</div>`}<h2>${l.sentbox}</h2>${sent.map(m => msgCard(m, false)).join('') || `<div class="empty">${l.none}</div>`}`;
}
function memCard(m, mine) {
  const l = L(), o = user(m.owner);
  return `<div class="card"><div class="meta">${mine ? '' : esc(uname(o)) + ' · '}<span class="badge">${m.shared ? l.shared : l.private}</span></div>
    <div>${esc(m.text)}</div>
    ${mine ? `<div class="row"><button class="btn alt tog" data-act="memshare" data-id="${m.id}">${m.shared ? l.makePrivate : l.makeShared}</button><button class="btn red tog" data-act="memdel" data-id="${m.id}">${l.del}</button></div>` : ''}</div>`;
}
function renderMems() {
  const l = L();
  const mine = S.memories.filter(m => m.owner === S.me), fam = S.memories.filter(m => m.owner !== S.me && m.shared);
  $('#tab-mems').innerHTML = `<h2>${l.mine}</h2>${mine.map(m => memCard(m, true)).join('') || `<div class="empty">${l.none}</div>`}<h2>${l.fams}</h2>${fam.map(m => memCard(m, false)).join('') || `<div class="empty">${l.none}</div>`}`;
}
function renderRems() {
  const l = L();
  const mine = S.reminders.filter(r => r.owner === S.me).sort((a, b) => (a.done - b.done) || b.t - a.t);
  $('#tab-rems').innerHTML = `<h2>${l.rems}</h2>` + (mine.map(r => `<div class="card"><div style="${r.done ? 'text-decoration:line-through;opacity:.6' : ''}">${esc(r.text)}</div>
    <div class="meta">${esc(r.when || '')}${r.dueAt ? ' · ' + new Date(r.dueAt).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' }) : ''}</div>
    <div class="row"><button class="btn ${r.done ? 'alt' : 'green'} tog" data-act="remdone" data-id="${r.id}">${r.done ? l.undo : l.done}</button><button class="btn red tog" data-act="remdel" data-id="${r.id}">${l.del}</button></div></div>`).join('') || `<div class="empty">${l.none}</div>`);
}
function renderFam() {
  const l = L();
  $('#tab-fam').innerHTML = `<h2>${l.group}: ${esc(S.group.name)}</h2>
  <div class="card"><div class="meta">${l.code} <span class="badge sim">${l.simB}</span></div><b style="font-size:26px;letter-spacing:2px">${esc(S.group.code)}</b></div>
  <h2>${l.members}</h2>
  ${S.users.map(u => `<div class="card"><b>${esc(uname(u))}</b> · ${esc(urel(u))}
    <div class="row"><label class="meta" style="margin:0">${l.prefLang}</label>
    <select class="f" data-act="ulang" data-id="${u.id}" style="width:auto"><option value="hi"${u.lang === 'hi' ? ' selected' : ''}>हिन्दी</option><option value="en"${u.lang === 'en' ? ' selected' : ''}>English</option></select></div></div>`).join('')}
  <h2>${l.addMember}</h2><div class="card">
    <input class="f" id="nm-name" placeholder="${l.name}"><input class="f" id="nm-rel" placeholder="${l.rel}">
    <select class="f" id="nm-lang"><option value="hi">हिन्दी</option><option value="en">English</option></select>
    <button class="btn" data-act="addmember">${l.addBtn}</button></div>
  <div class="card"><label><input type="checkbox" id="keepvoice" ${S.keepVoice ? 'checked' : ''}> ${l.keepVoice}</label></div>
  <button class="btn red" data-act="wipe">${l.wipe}</button>`;
}
function renderAbout() {
  const l = L();
  const rows = [
    ['Speech to text (Hindi / English)', 1, 'Browser Web Speech API (Chrome/Edge/Android). Needs internet.'],
    ['Spoken replies', 1, 'Browser speech synthesis; quality depends on installed voices.'],
    ['Record & keep original voice message', 1, 'MediaRecorder; stored on this device. May not work alongside speech on some phones.'],
    ['Intent understanding (send / remember / remind / ask)', 1, 'Rule-based Hindi and English phrases, not an AI model.'],
    ['Memory save, search, privacy, delete', 1, 'Stored in this browser (localStorage).'],
    ['Reminders with spoken alarm', 1, 'Fires while the app is open. No background push.'],
    ['Message status: sent / delivered / heard / acknowledged', 1, 'Real state changes in the app when the receiver acts.'],
    ['Translation', 1, 'Live via a free public API; falls back to a small demo phrase list (labelled).'],
    ['Other family members\' phones', 0, 'Simulated: switch user at the top to act as them on one phone.'],
    ['Delivery over network / SMS / WhatsApp', 0, 'Simulated: shown as a toast. No server, no real delivery.'],
    ['Family invites & group codes', 0, 'Simulated: code is generated locally.'],
    ['Accounts & login', 0, 'Simulated: three sample accounts, no authentication.']
  ];
  $('#tab-about').innerHTML = `<h2>${l.aboutTitle}</h2><table>${rows.map(r => `<tr><td><span class="badge ${r[1] ? 'real' : 'sim'}">${r[1] ? l.real : l.simB}</span></td><td><b>${r[0]}</b><br><small>${r[2]}</small></td></tr>`).join('')}</table>`;
}
function renderHome() {
  const l = L();
  if (!$('#reply').textContent) $('#reply').textContent = l.hello(uname(me()));
  $('#mic-label').textContent = listening ? l.listening : l.speak;
  $('#t-type').textContent = l.type; $('#t-go').textContent = l.go;
  $('#examples').innerHTML = l.ex.map(e => `<button data-ex="${esc(e)}">“${esc(e)}”</button>`).join('');
}
function render() {
  const l = L();
  document.documentElement.lang = S.ui;
  $('#lang-hi').classList.toggle('on', S.ui === 'hi'); $('#lang-en').classList.toggle('on', S.ui === 'en');
  $('#who').innerHTML = S.users.map(u => `<button data-who="${u.id}" class="${u.id === S.me ? 'on' : ''}">${esc(uname(u))}<small>${esc(urel(u))}</small></button>`).join('');
  const icons = { home: '🎤', msgs: '✉️', mems: '🧠', rems: '⏰', fam: '👪', about: 'ℹ️' };
  const unread = S.messages.filter(m => m.to === S.me && !m.heard).length;
  document.querySelectorAll('#nav button').forEach(b => {
    const k = b.dataset.tab; b.classList.toggle('on', k === tab);
    b.innerHTML = `<i>${icons[k]}</i>${esc(l.tabs[k])}${k === 'msgs' && unread ? ' (' + unread + ')' : ''}`;
  });
  document.querySelectorAll('.tab').forEach(s => s.hidden = s.id !== 'tab-' + tab);
  renderHome();
  if (tab === 'msgs') renderMsgs(); if (tab === 'mems') renderMems(); if (tab === 'rems') renderRems(); if (tab === 'fam') renderFam(); if (tab === 'about') renderAbout();
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('button,[data-ex]'); if (!t) return;
  if (t.dataset.lang) { S.ui = t.dataset.lang; save(); $('#reply').textContent = ''; return render(); }
  if (t.dataset.who) { S.me = t.dataset.who; S.ui = me().lang; S.pendingSend = null; S.replyTarget = null; save(); $('#reply').textContent = ''; $('#heard').textContent = ''; tab = 'home'; render(); return speak(L().hello(uname(me()))); }
  if (t.dataset.tab) return setTab(t.dataset.tab);
  if (t.dataset.ex !== undefined) { return handle(t.dataset.ex); }
  if (t.id === 'mic' || t.closest('#mic')) return toggleMic();
  const id = t.dataset.id, act = t.dataset.act; if (!act) return;
  const m = S.messages.find(x => x.id === id);
  if (act === 'orig' && m) {
    if (!m.heard) m.heard = nowTs(); save(); renderMsgs();
    const a = getAudio(m.id);
    if (a) new Audio(a).play(); else speak(m.text, m.lang);
  }
  if (act === 'retr' && m) { retranslate(m).then(() => renderMsgs()); }
  if (act === 'tr' && m) {
    if (!m.heard) m.heard = nowTs(); save();
    (m.trSrc === 'sim-miss' ? retranslate(m) : Promise.resolve()).then(() => {
      renderMsgs();
      if (m.trSrc === 'sim-miss') { toast(L().trFail); speak(m.text, m.lang); } else speak(m.tr, me().lang);
    });
  }
  if (act === 'ack' && m) { if (!m.heard) m.heard = nowTs(); m.ack = nowTs(); save(); render(); toast('✓'); }
  if (act === 'reply' && m) { S.replyTarget = m.from; save(); setTab('home'); say(L().replyingTo(uname(user(m.from)))); }
  if (act === 'memshare') { const x = S.memories.find(y => y.id === id); x.shared = !x.shared; save(); renderMems(); }
  if (act === 'memdel') { S.memories = S.memories.filter(y => y.id !== id); save(); renderMems(); }
  if (act === 'remdone') { const x = S.reminders.find(y => y.id === id); x.done = !x.done; save(); renderRems(); }
  if (act === 'remdel') { S.reminders = S.reminders.filter(y => y.id !== id); save(); renderRems(); }
  if (act === 'addmember') {
    const n = $('#nm-name').value.trim(), r = $('#nm-rel').value.trim() || 'Family'; if (!n) return;
    S.users.push({ id: rid(), name: { en: n, hi: n }, rel: { en: r, hi: r }, lang: $('#nm-lang').value, names: [n.toLowerCase(), r.toLowerCase()] });
    save(); render(); toast(L().invited(n));
  }
  if (act === 'wipe') {
    S.memories = S.memories.filter(x => x.owner !== S.me); S.reminders = S.reminders.filter(x => x.owner !== S.me);
    S.messages = S.messages.filter(x => x.from !== S.me && x.to !== S.me); save(); render(); toast(L().wiped);
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset && t.dataset.act === 'ulang') { user(t.dataset.id).lang = t.value; if (t.dataset.id === S.me) S.ui = t.value; save(); render(); }
  if (t.id === 'keepvoice') { S.keepVoice = t.checked; save(); }
});
$('#typeform').addEventListener('submit', e => { e.preventDefault(); const v = $('#typeinput').value; $('#typeinput').value = ''; $('#heard').textContent = '“' + v + '”'; lastAudioPromise = null; handle(v); });

/* reminder alarms (while the app is open) */
setInterval(() => {
  S.reminders.forEach(r => {
    if (!r.done && !r.fired && r.dueAt && r.dueAt <= nowTs() && r.owner === S.me) {
      r.fired = true; save(); const m = L().remNow(r.text); toast('⏰ ' + m); speak(m); if (tab === 'rems') renderRems();
    }
  });
}, 4000);

if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => {};
render(); setMic(false);
})();
