'use strict';
/* Turns a spoken sentence (any Indian language) into structured actions with an LLM (Groq first, Mistral as backup).
   Needs GROQ_API_KEY or MISTRAL_API_KEY in the hosting environment. Without a key the app falls back to its built-in phrase rules. */
const TYPES = ['send', 'remind', 'task', 'remember', 'event', 'medicine', 'commit', 'listRem', 'listPend', 'digest', 'listMem', 'readMsgs', 'sos', 'replyCheck', 'forget', 'ask', 'status', 'briefing', 'location', 'rsvp'];
const pad = n => String(n).padStart(2, '0');

function system(p) {
  const people = p.users.map(u => `- id "${u.id}"${u.me ? ' (THE SPEAKER)' : ''}: names/relations: ${u.names.join(', ')}`).join('\n');
  return `You are the understanding engine of APNO KI AAWAAZ, a voice app for Indian families. The speaker talks in ${p.lang} (or mixed Hinglish). Convert what they said into JSON actions. Output ONLY JSON: {"actions":[ ... ]}.
Now (speaker's local time): ${p.now}
Family members:
${people}
Action objects (use only these "type"s):
{"type":"send","to":"<member id>"|"all","body":"message for that person"}  tell/ask/inform someone. body = short direct message TO the recipient, in the speaker's own language, keeping times and details ("वह मुझे रात 9 बजे फोन करे" -> "मुझे रात 9 बजे फोन करना"). Never include the recipient's name or "tell him".
{"type":"remind","body":"...","due":"YYYY-MM-DDTHH:MM"|null}  reminder for the speaker.
{"type":"task","body":"..."}  to-do / shopping item.
{"type":"remember","body":"...","shared":false}  a fact to save (shared true only if they say family can see it).
{"type":"event","title":"...","start":"YYYY-MM-DDTHH:MM","durationMin":60,"to":["<id>",...]|"all"|[],"body":"short invitation text in the speaker's language"}  a function, appointment, visit, meeting at a date and time; put it in the calendar and invite those people.
{"type":"medicine","body":"medicine name and dose","times":["08:00","20:00"],"repeat":"daily"|"weekly"}  a medicine schedule for the speaker.
{"type":"commit","who":"<id>","body":"what that person promised","due":"YYYY-MM-DDTHH:MM"|null}
{"type":"replyCheck","who":"<id>","statusOnly":false}  did X reply / hear my message.
{"type":"forget","q":"what to delete"}   {"type":"ask","q":"the question"}  question about saved memories.
{"type":"status","who":"<id>"|null}  asks how a family member is doing: did they check in, did they take their medicine, is everyone ok.
{"type":"rsvp","answer":"yes"|"no"}  the speaker says they will / will not come to the event they were just invited to.
{"type":"briefing"} (what is my day / plan for today)  {"type":"location"} (share my location with the family)
{"type":"listRem"} {"type":"listPend"} {"type":"digest"} {"type":"listMem"} {"type":"readMsgs"} {"type":"sos"}
Rules: 1) One sentence can hold several instructions: output one action for each, and ONE "send" PER RECIPIENT; never merge two recipients. 2) Resolve relation words in any language and grammatical case (पोते/पोता=grandson, बेटे/बेटा=son, बेटी=daughter, बहू=daughter-in-law, भाई, बहन, मम्मी, पापा, दादी, नानी, அம்மா, ...) to the matching member id; "me/मुझे/मेरा" is the speaker. If a recipient matches nobody, use to:null. 3) Resolve relative dates ("कल", "रविवार", "next Monday", "tonight") from Now; times are 24h; assume 09:00 if only a day is given. 4) Keep every body in the speaker's language. 5) If unsure it is a command, use {"type":"ask"}. 6) No text outside the JSON.`;
}

async function chat(p, text) {
  const e = process.env, msgs = [{ role: 'system', content: system(p) }, { role: 'user', content: text }];
  const tries = [];
  if (e.GROQ_API_KEY) for (const m of [e.GROQ_MODEL, 'llama-3.3-70b-versatile', 'openai/gpt-oss-20b', 'llama-3.1-8b-instant'].filter(Boolean)) tries.push(['https://api.groq.com/openai/v1/chat/completions', e.GROQ_API_KEY, m]);
  if (e.MISTRAL_API_KEY) tries.push(['https://api.mistral.ai/v1/chat/completions', e.MISTRAL_API_KEY, 'mistral-small-latest']);
  let last = 'no LLM key configured';
  for (const [url, key, model] of tries) {
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 9000);
      const r = await fetch(url, { method: 'POST', signal: ctl.signal, headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify({ model, messages: msgs, temperature: 0, max_tokens: 900, response_format: { type: 'json_object' } }) });
      clearTimeout(t);
      if (!r.ok) { last = model + ' ' + r.status; if (r.status === 429 || r.status === 401 || r.status === 402) continue; continue; }
      const j = await r.json(), out = JSON.parse(j.choices[0].message.content);
      if (out && Array.isArray(out.actions)) return { actions: out.actions, model };
      last = model + ' bad shape';
    } catch (err) { last = model + ' ' + String(err.message || err).slice(0, 60); }
  }
  throw new Error(last);
}

const isTime = s => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s || '');
function clean(actions, ids) {
  const ok = id => ids.has(id), out = [], str = (s, n) => String(s == null ? '' : s).trim().slice(0, n);
  for (const a of actions.slice(0, 8)) {
    if (!a || !TYPES.includes(a.type)) continue;
    if (a.type === 'send') { const to = a.to === 'all' ? 'all' : ok(a.to) ? a.to : null; out.push({ type: 'send', to, body: str(a.body, 500) }); }
    else if (a.type === 'remind') out.push({ type: 'remind', body: str(a.body, 300), due: isTime(a.due) ? a.due : null });
    else if (a.type === 'task') out.push({ type: 'task', body: str(a.body, 300) });
    else if (a.type === 'remember') out.push({ type: 'remember', body: str(a.body, 500), shared: !!a.shared });
    else if (a.type === 'event' && isTime(a.start)) out.push({ type: 'event', title: str(a.title, 120), start: a.start, durationMin: Math.min(1440, Math.max(10, +a.durationMin || 60)), to: a.to === 'all' ? 'all' : (Array.isArray(a.to) ? a.to.filter(ok) : []), body: str(a.body, 400) });
    else if (a.type === 'medicine') out.push({ type: 'medicine', body: str(a.body, 200), times: (Array.isArray(a.times) ? a.times : []).filter(t => /^\d{1,2}:\d{2}$/.test(t)).slice(0, 6), repeat: a.repeat === 'weekly' ? 'weekly' : 'daily' });
    else if (a.type === 'commit' && ok(a.who)) out.push({ type: 'commit', who: a.who, body: str(a.body, 300), due: isTime(a.due) ? a.due : null });
    else if (a.type === 'replyCheck' && ok(a.who)) out.push({ type: 'replyCheck', who: a.who, statusOnly: !!a.statusOnly });
    else if (a.type === 'rsvp') out.push({ type: 'rsvp', answer: a.answer === 'no' ? 'no' : 'yes' });
    else if (a.type === 'status') out.push({ type: 'status', who: ok(a.who) ? a.who : null });
    else if (a.type === 'forget' || a.type === 'ask') out.push({ type: a.type, q: str(a.q, 300) });
    else if (['listRem', 'listPend', 'digest', 'listMem', 'readMsgs', 'sos', 'briefing', 'location'].includes(a.type)) out.push({ type: a.type });
  }
  return out;
}

async function understand(body) {
  const text = String(body.text || '').trim().slice(0, 600);
  if (!text) return { actions: [] };
  const users = (Array.isArray(body.users) ? body.users : []).slice(0, 20).map(u => ({ id: String(u.id).slice(0, 40), me: !!u.me, names: (Array.isArray(u.names) ? u.names : []).map(x => String(x).slice(0, 40)).slice(0, 14) }));
  const now = String(body.now || '').slice(0, 40) || new Date().toISOString();
  const r = await chat({ users, lang: String(body.lang || 'hi').slice(0, 12), now }, text);
  return { actions: clean(r.actions, new Set(users.map(u => u.id))), model: r.model };
}
module.exports = { understand };
