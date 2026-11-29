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
- **SOS** button: confirm, then alerts the whole family (delivery simulated).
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

## What is real vs simulated
| Real | Simulated |
|---|---|
| Speech to text and spoken replies in 11 languages, via browser APIs and Google's public voice/translation endpoints | Other family members' phones (you switch user on one device) |
| Recording and playback of the original voice message | Delivery over a network, SMS/WhatsApp alerts (shown as a toast) |
| Intent understanding for send / remember / remind / ask / reply check (rule-based phrases, not an AI model) | Family invites and group codes |
| Memory save, search, private/shared, delete | Login and accounts (3 sample accounts) |
| Reminders with a spoken alarm (while the app is open) | Translation falls back to a tiny demo phrase list when the free MyMemory API is unreachable (labelled "simulated") |
| Message status tracking, driven by the receiver's actions | |

Everything is stored in the browser (`localStorage`); there is no backend and no data leaves the device
except text sent to the translation API and to the browser's speech service.

## Known limits
- Speech recognition needs Chrome/Edge and internet. Some phones cannot record the original voice and
  recognise speech at once; if so, turn off "Keep my original voice recording" in the Family tab.
- Intent parsing handles common phrasings only. Reminders fire only while the app is open.
- Messages do not sync between devices (needs a backend: planned next).

## Update: voices, batching, practical features
- **Voices**: `/api/tts` (Vercel function, Microsoft neural voices via `msedge-tts`; optional `GOOGLE_TTS_API_KEY` / `ELEVENLABS_API_KEY`). Client chain: server → Google online voice → phone voice only if it matches the language. Punjabi has no server voice. `Family > Check voices` shows what works. The Docker build serves only static files, so it has no `/api/tts`.
- **Multiple instructions** in one sentence are split, confirmed once, and sent to each relative in their language.
- **Emergency alert / "I am fine today"** use built-in wording in all 11 languages (no network needed).
- **Practical**: add/edit/delete memories, reminders, medicines (daily/weekly, snooze, taken, family alert after 30 min), tasks; remove members; delete messages; phone numbers with call/WhatsApp buttons; dictation in forms.
