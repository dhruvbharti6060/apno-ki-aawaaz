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
| Speech to text (Hindi/English) and spoken replies, via browser APIs | Other family members' phones (you switch user on one device) |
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
