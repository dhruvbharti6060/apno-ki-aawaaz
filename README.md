# APNO KI AAWAAZ (अपनों की आवाज़)

Voice-first family messages, memories and reminders for Indian families, built for the
Scaler x Wispr Flow **Build for Bharat** hackathon (Round 2).

A grandmother can say *"Tell my son that I need him to call me this Sunday"* in Hindi or English.
The app confirms the recipient and message, sends it translated into the son's language, keeps the
original voice, and tracks Sent → Delivered → Heard → Acknowledged. She can later ask
*"Did my son reply?"*.

## Run it
- **Docker:** `docker compose up --build` then open http://localhost:8080
- **No Docker:** serve this folder with any static server, e.g. `python3 -m http.server 8080`
- Use **Chrome or Edge** (speech recognition needs it). The microphone needs HTTPS or localhost.

## Features
- **11 languages** for speech, spoken replies and translation: English, हिन्दी, বাংলা, தமிழ், తెలుగు, मराठी, ગુજરાતી, ಕನ್ನಡ, മലയാളം, ਪੰਜਾਬੀ, اردو. Pick one with the 🌐 button; each family member has their own language.
- **Voice messages** to one person or **"tell everyone"**, with confirm-before-send, translation into each receiver's language, and the original voice kept.
- **Message tracking:** Sent, Delivered, Heard, Acknowledged. Ask "Did my son reply?".
- **Send on WhatsApp** button on every sent message, and a share-invite button (uses the phone's real share sheet).
- **Memories:** save by voice (private by default, or "share with family"), search by asking, **forget by voice**, keep the original voice of a story, read aloud, share/unshare, delete, export.
- **Reminders, promise tracking** ("Rohan promised to call me on Sunday") and **tasks**; "What did I miss?" digest.
- **SOS** button: confirm, then alerts the whole family (delivered to the other phones through the server).
- **Elder-friendly:** big mic, text size (3 steps), voice speed, choice of phone voice.
- **Installable** (PWA) with offline shell; Docker image included.

## Voices
Spoken replies try Google's online voice first (more natural than phone voices), and fall back to the best installed phone voice
(ranked: natural/neural/online voices first). Settings → Family tab lets you turn the online voice off, change speed and pick a phone voice.
For the most natural sound on Android/Chrome, install Google's text-to-speech voices for the language.

## Try the demo (one phone, three people)
1. Top bar: pick **Savitri** (Hindi). Tap the big mic: *"बेटे को बोलो कि इस रविवार मुझे फ़ोन करे"* → confirm.
2. Switch to **Rohan** (English): Messages tab → play original voice / translated → *Got it ✓* → *Reply by voice*.
3. Switch back to Savitri: *"क्या बेटे ने जवाब दिया?"* — she hears the reply.
4. *"Remember that the wifi password is mango123"* (private) → *"What is the wifi password?"*
5. *"Remind me to take my medicine in 1 minute"* → the reminder speaks aloud.
6. Memories tab: share / make private / delete. Family tab: add member, change language, delete my data.

## Run it (no keys)
`docker compose up --build` then open http://localhost:3000. A Node server serves the app and a small family API
(`lib/api.js`); accounts and family data are kept in a Docker volume. Without Docker: `npm install && npm start`.

**Demo logins** (one tap on the login screen): `savitri`, `rohan`, `meera`, `arjun`, password `demo123`, family code `DEMO-1234`.
Open two browsers, log in as two different people, and messages, SOS, check-ins and shared memories travel between them.
Anyone can also register and create a family or join one with its code.

## What is real vs simulated
| Real | Not built / limited |
|---|---|
| Accounts: register/login, scrypt password hashes, signed 30-day tokens, family create/join by code | Push notifications when the app is fully closed, SMS (need paid/key services) |
| Messages, SOS (with map link), "I am fine" check-ins, medicine taken/missed, shared memories synced between phones through the server; private memories never leave their owner | Original voice recording is stored only on the sender's phone; text and translations are delivered |
| New messages are read aloud automatically in the receiver's language and shown as a notification | Understanding is rule-based phrases (English/Hindi, others via translation), not an AI model |
| "Family today" strip: who checked in, whether medicines were taken | Translation needs internet; offline, safety messages use built-in wording in 11 languages |
| Backup via the phone share sheet (choose Google Drive) and restore | |
| Speech to text and spoken replies in 11 languages; several commands in one sentence | |

Storage: Docker uses files in `/app/data`; the live Vercel site uses a private Vercel Blob store; Upstash Redis is supported too.
All secrets (translation keys, token secret, storage tokens) live only in the hosting environment; `.env.example` has empty placeholders.

## Understanding speech
Logged-in users' sentences go to `/api/v1?op=understand`, where an LLM (Groq, Mistral as backup; keys only in the hosting environment) returns structured actions: messages (one per person), calendar events with invites, medicine schedules, reminders, tasks, memories, status questions, check-ins. If no key is set or the service is down, the built-in phrase rules in `app.js` handle the sentence. Calendar events open Google Calendar with the details filled in (no Google keys needed).

## Known limits
- Speech recognition needs Chrome/Edge and internet. If the original voice cannot be recorded together with speech, leave "Keep my original voice recording" off.
- Intent parsing handles common phrasings only. Alarms ring only while the app is open.
- Sync polls every 5 seconds; two edits to the same item at once resolve to the latest.

## Update: voices, batching, practical features
- **Voices**: `/api/tts` (Vercel function, Microsoft neural voices via `msedge-tts`; optional `GOOGLE_TTS_API_KEY` / `ELEVENLABS_API_KEY`). Client chain: server → Google online voice → phone voice only if it matches the language. Punjabi has no server voice. `Family > Check voices` shows what works. The Docker server also serves `/api/tts` and `/api/translate`.
- **Multiple instructions** in one sentence are split, confirmed once, and sent to each relative in their language.
- **Emergency alert / "I am fine today"** use built-in wording in all 11 languages (no network needed).
- **Practical**: add/edit/delete memories, reminders, medicines (daily/weekly, snooze, taken, family alert after 30 min), tasks; remove members; delete messages; phone numbers with call/WhatsApp buttons; dictation in forms.
