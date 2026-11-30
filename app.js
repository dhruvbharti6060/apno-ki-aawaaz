/* APNO KI AAWAAZ — voice-first family messages, memories, reminders and commitments.
   Static client + small Node server (lib/api.js). See the About tab (and README) for what is real vs simulated. */
(function () {
'use strict';

/* ---------- languages ---------- */
const LANGS = [
  { c: 'en', n: 'English', sr: 'en-IN' }, { c: 'hi', n: 'हिन्दी', sr: 'hi-IN' }, { c: 'bn', n: 'বাংলা', sr: 'bn-IN' },
  { c: 'ta', n: 'தமிழ்', sr: 'ta-IN' }, { c: 'te', n: 'తెలుగు', sr: 'te-IN' }, { c: 'mr', n: 'मराठी', sr: 'mr-IN' },
  { c: 'gu', n: 'ગુજરાતી', sr: 'gu-IN' }, { c: 'kn', n: 'ಕನ್ನಡ', sr: 'kn-IN' }, { c: 'ml', n: 'മലയാളം', sr: 'ml-IN' },
  { c: 'pa', n: 'ਪੰਜਾਬੀ', sr: 'pa-Guru-IN' }, { c: 'ur', n: 'اردو', sr: 'ur-IN' }
];
const lang = c => LANGS.find(l => l.c === c) || LANGS[0];
const native = c => c === 'en' || c === 'hi';          // languages with hand-written phrase rules and UI text
const needsTr = c => !native(c);                       // others are understood by translating to English first

/* ---------- hand-written strings (English + Hindi). Other languages: static labels are translated live and cached. ---------- */
const T = {
  en: {
    speak: 'Tap and speak', listening: 'Listening… tap to stop', type: 'Or type instead', go: 'Go',
    tabs: { home: 'Talk', msgs: 'Messages', mems: 'Memories', rems: 'To-do', fam: 'Family', about: 'About' },
    au: { title: 'Welcome', sub: 'Your family\'s voice, delivered to their phones.', user: 'Username', pass: 'Password', login: 'Log in', reg: 'Create account', demoH: 'Try the demo family (one tap)', demoN: 'Password for all demo users: demo123 · Family code DEMO-1234', guest: 'Use offline on this phone only', name: 'Your name', lang: 'Your language', rel: 'You are the family\'s…', famNew: 'Start a new family', famJoin: 'Join with a family code', famName: 'Family name', code: 'Family code', phone: 'Phone number (optional)', toReg: 'New here? Create an account', toLogin: 'Already have an account? Log in', wait: 'Please wait…', out: 'Log out', signed: 'Signed in as', cloud: 'Synced with your family', offline: 'Offline, will sync later', backup: 'Back up / save to Drive', restore: 'Restore backup', autoRead: 'Read new messages aloud automatically', inviteWa: 'Invite on WhatsApp', famToday: 'Family today', myDay: 'My day', shareLoc: 'Share my location', install: 'Install app', nudge: 'Ask to check in', simple: 'Simple mode (big buttons, fewer tabs)', qrOk: '👍 OK, got it', qrCall: '📞 I will call you', qrThanks: '🙏 Thank you', qrYes: '✅ Yes', qrNo: '❌ No', rsvpYes: '✅ I am coming', rsvpNo: '❌ I cannot come', nudgeText: 'Please tap “I am fine today” when you can.', locText: 'I am here:', locFail: 'Could not get the location. Allow location for this site.', nudged: 'Asked to check in.', locSent: 'Location sent to the family.', replied: 'Reply sent.', bkDone: 'Backup ready. Choose Google Drive in the share sheet.', bkRestored: 'Backup restored.', bad: 'That file is not an APNO backup.' },
    hello: n => `Hello ${n}. Tap the big button and speak.`,
    ex: ['Tell my son that I need him to call me this Sunday', 'Remember that Dadaji\'s birthday is on 14 March', 'When is Dadaji\'s birthday?', 'Remind me to take my medicine in 1 minute', 'Rohan promised to call me on Sunday', 'Did my son reply?', 'What did I miss?', 'Read my messages'],
    noSpeech: 'Voice input is not supported on this browser. Please use Chrome, or type below.',
    micDenied: 'Microphone is blocked. Allow the microphone, or type below.',
    didntGet: 'I did not catch that. Please try again.', noHear: 'I could not hear anything. Tap the mic, wait a moment, then speak clearly.', micNet: 'Voice input needs an internet connection. Check your network, or type below.', themeSw: 'Switch theme', pauseBtn: 'Pause', resumeBtn: 'Resume', paused: 'Paused. Tap Resume or tap here to send', listenStop: 'Listening… tap to finish',
    noTrIn: 'I could not understand that language right now. Check your internet, or try English or Hindi.',
    unknown: 'I can send messages, save memories, set reminders, track promises, and answer questions. Try: "Tell my son that I need him to call me".',
    whatSay: n => `What should I tell ${n}?`,
    confirm: (n, m) => `I will tell ${n}: "${m}". Shall I send it? Say yes or no.`,
    confirmAll: m => `I will tell everyone: "${m}". Shall I send it? Say yes or no.`,
    sent: n => `Done. Message sent to ${n}.`, sentAll: 'Done. I sent it to everyone in the family.', cancelled: 'Okay, I did not do it.',
    send: 'Send', cancel: 'Cancel', yes: 'Yes',
    noUser: 'I could not find that person in your family. Please check the Family tab.',
    replyYes: (n, m) => `${n} replied: "${m}"`, replyNo: n => `${n} has not replied yet.`,
    lastStatus: s => `Your last message to them is ${s}.`,
    st: { sent: 'sent', delivered: 'delivered', heard: 'heard', ack: 'acknowledged' },
    noMsgs: 'You have no new messages.', msgFrom: n => `Message from ${n}:`,
    memSaved: 'Saved. I will remember that.', memPrivate: 'It is private to you.', memShared: 'Family can see it.',
    memFound: m => `Here is what I have: ${m}`, memNone: 'I could not find anything saved about that.',
    memList: n => `You have ${n} saved memories. Opening them.`,
    remSaved: (m, w) => `Reminder set: ${m}${w ? ', ' + w : ''}.`, remNone: 'You have no reminders.', remList: n => `You have ${n} reminders.`,
    remNow: m => `Reminder: ${m}`,
    commSaved: (w, t) => `Noted. ${w}: ${t}. I will keep track of it.`, taskSaved: t => `Task added: ${t}.`,
    pendNone: 'You have nothing pending.', pendHead: n => `You have ${n} things pending.`,
    digest: (a, b, c) => `You have ${a} new messages, ${b} reminders and ${c} pending promises or tasks.`,
    delAsk: m => `Delete this memory: "${m}"? Say yes or no.`, delDone: 'Deleted.', delNone: 'I could not find that to delete.',
    sosBtn: '🆘 Alert my family', sosAsk: 'Send an emergency alert to your whole family? Say yes or no.', sosSent: 'Emergency alert sent to your family.',
    sosText: n => `EMERGENCY: ${n} needs help. Please call immediately.`,
    inbox: 'Inbox', sentbox: 'Sent', none: 'Nothing here yet.',
    playOrig: 'Original voice', playTr: 'Hear in my language', gotIt: 'Got it ✓', reply: 'Reply by voice',
    from: 'From', to: 'To', original: 'Original', live: 'live translation', sim: 'simulated translation', miss: 'NOT translated', retry: 'Translate again',
    trFail: 'Translation is unavailable right now. Playing the original message instead.',
    stepSent: 'Sent', stepDel: 'Delivered', stepHeard: 'Heard', stepAck: 'Acknowledged',
    private: 'Private', shared: 'Shared with family', makeShared: 'Share', makePrivate: 'Make private', del: 'Delete',
    mine: 'My memories', fams: 'Shared by family', rems: 'Reminders', comms: 'Promises I am tracking', tasks: 'Tasks', done: 'Done', undo: 'Undo',
    play: 'Play voice', readAloud: 'Read aloud', wa: 'Send on WhatsApp',
    group: 'Family group', code: 'Invite code', members: 'Members', addMember: 'Add family member', name: 'Name', rel: 'Relation',
    prefLang: 'Language', addBtn: 'Send invite', invited: n => `Invite sent to ${n} (simulated).`, shareInvite: 'Share invite (WhatsApp, etc.)',
    newGroup: 'Create a new family group', groupName: 'Group name', create: 'Create', joinGroup: 'Join with a code', joinBtn: 'Join', joined: g => `Joined ${g} (simulated).`,
    settings: 'Settings', textSize: 'Text size', sizes: ['Normal', 'Large', 'Extra large'], voiceSpeed: 'Voice speed', natural: 'Natural online voice (falls back to phone voice)',
    voiceFor: 'Phone voice', auto: 'Automatic (best available)', keepVoice: 'Keep my original voice recording (can stop the mic working on some phones)', exportData: 'Download my data',
    wipe: 'Delete all my saved data', wiped: 'All your data was deleted.', chooseLang: 'Choose language',
    replyingTo: n => `Replying to ${n}. Speak your message.`, tryVoice: 'Test voice', checkVoices: 'Check voices', noVoice: n => `No voice is available for ${n} right now, so I am only showing the text.`, builtin: 'built-in translation',
    bTell: (n, m) => `tell ${n}: "${m}"`, bRemind: m => `remind you: ${m}`, bTask: m => `add task: ${m}`, bRem2: m => `remember: ${m}`,
    bEvent: (t, w, who) => `put "${t}" in your calendar for ${w}${who ? ' and invite ' + who : ''}`, bMed: (m, t) => `set medicine reminders: ${m} at ${t}`, bComm: (w, t) => `note that ${w}: ${t}`,
    statLine: (n, ok, tk, ms, hm) => `${n}: ${ok ? 'checked in ' + ok : 'has not checked in today'}${hm ? '; medicines taken ' + tk + (ms ? ', missed ' + ms : '') : ''}.`, noOthers: 'There is nobody else in the family yet.',
    dayHi: n => `Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'} ${n}.`, dayMsg: n => n ? `You have ${n} new messages.` : 'No new messages.', dayRem: (n, list) => n ? `Coming up: ${list}.` : 'Nothing is due today.', dayTask: n => n ? `${n} tasks are pending.` : '',
    evSaved: (t, w, who) => `Calendar entry saved: ${t}, ${w}.${who ? ' Invite sent to ' + who + '.' : ''}`, medSaved: (m, t) => `Medicine reminders set: ${m} at ${t}.`, calBtn: 'Add to Google Calendar', evAdded: 'Added to your reminders and calendar.', noUnderstand: 'I could not understand that. Please say it again.',
    batchAsk: (n, list) => `I will do ${n} things: ${list}. Shall I go ahead? Say yes or no.`, batchDone: n => `Done. ${n} things taken care of.`,
    addMem: 'Add a memory', memPh: 'Type or dictate a memory…', shareFam: 'Share with family', saveBtn: 'Save', editBtn: 'Edit', editAsk: 'Edit this memory',
    addRem: 'Add a reminder', remPh: 'What should I remind you about?', when: 'When', repeat: 'Repeat', rOnce: 'Once', rDaily: 'Every day', rWeekly: 'Every week',
    kind: 'Type', kRem: 'Reminder', kMed: 'Medicine', kTask: 'Task', meds: 'Medicines', snooze: 'Snooze 10 min', taken: 'Taken ✓', missed: 'Missed',
    takenCount: n => `taken ${n} times`, medAlert: (n, t) => `${n} has not confirmed: ${t}`, medDue: t => `Time for your medicine: ${t}`,
    removeMember: 'Remove', phone: 'Phone number', call: 'Call', chat: 'WhatsApp', imOk: '✅ I am fine today', imOkSent: 'Your family has been told you are fine.', lastOk: 'Last check-in', never: 'never',
    delMsg: 'Delete', fillText: 'Please type something first.', dictate: 'Dictate', listenNow: 'Listening…',
    aboutTitle: 'What works and what is simulated', real: 'REAL', simB: 'SIMULATED', urgent: 'URGENT'
  },
  hi: {
    speak: 'दबाएँ और बोलें', listening: 'सुन रहा हूँ… रोकने के लिए दबाएँ', type: 'या लिखकर बताएँ', go: 'भेजें',
    tabs: { home: 'बोलें', msgs: 'संदेश', mems: 'यादें', rems: 'काम', fam: 'परिवार', about: 'जानकारी' },
    au: { title: 'स्वागत है', sub: 'आपके परिवार की आवाज़, उनके फ़ोन तक।', user: 'यूज़रनेम', pass: 'पासवर्ड', login: 'लॉग इन', reg: 'खाता बनाएँ', demoH: 'डेमो परिवार आज़माइए (एक टैप)', demoN: 'सभी डेमो खातों का पासवर्ड: demo123 · परिवार कोड DEMO-1234', guest: 'सिर्फ़ इसी फ़ोन पर बिना खाते के चलाएँ', name: 'आपका नाम', lang: 'आपकी भाषा', rel: 'आप परिवार के…', famNew: 'नया परिवार बनाएँ', famJoin: 'परिवार कोड से जुड़ें', famName: 'परिवार का नाम', code: 'परिवार कोड', phone: 'फ़ोन नंबर (वैकल्पिक)', toReg: 'नए हैं? खाता बनाइए', toLogin: 'खाता है? लॉग इन कीजिए', wait: 'ज़रा रुकिए…', out: 'लॉग आउट', signed: 'लॉग इन:', cloud: 'परिवार के साथ सिंक हो रहा है', offline: 'ऑफ़लाइन, बाद में सिंक होगा', backup: 'बैकअप / Drive में सेव करें', restore: 'बैकअप वापस लाएँ', autoRead: 'नए संदेश अपने आप सुनाएँ', inviteWa: 'WhatsApp पर बुलाएँ', famToday: 'आज परिवार', myDay: 'मेरा दिन', shareLoc: 'मेरी लोकेशन भेजें', install: 'ऐप इंस्टॉल करें', nudge: 'हाल पूछें', simple: 'सरल मोड (बड़े बटन, कम टैब)', qrOk: '👍 ठीक है, समझ गया', qrCall: '📞 मैं फ़ोन करूँगा', qrThanks: '🙏 धन्यवाद', qrYes: '✅ हाँ', qrNo: '❌ नहीं', rsvpYes: '✅ मैं आ रहा हूँ', rsvpNo: '❌ मैं नहीं आ पाऊँगा', nudgeText: 'जब हो सके, “आज मैं ठीक हूँ” दबा दीजिए।', locText: 'मैं यहाँ हूँ:', locFail: 'लोकेशन नहीं मिली। इस साइट को लोकेशन की अनुमति दीजिए।', nudged: 'हाल पूछ लिया।', locSent: 'लोकेशन परिवार को भेज दी।', replied: 'जवाब भेज दिया।', bkDone: 'बैकअप तैयार है। शेयर में Google Drive चुनिए।', bkRestored: 'बैकअप वापस आ गया।', bad: 'यह फ़ाइल APNO बैकअप नहीं है।' },
    hello: n => `नमस्ते ${n}। बड़ा बटन दबाइए और बोलिए।`,
    ex: ['बेटे को बोलो कि इस रविवार मुझे फ़ोन करे', 'याद रखो कि दादाजी का जन्मदिन 14 मार्च को है', 'दादाजी का जन्मदिन कब है?', 'मुझे 1 मिनट में दवाई लेने की याद दिलाओ', 'रोहन ने वादा किया है कि रविवार को फ़ोन करेगा', 'क्या बेटे ने जवाब दिया?', 'क्या नया है?', 'मेरे संदेश सुनाओ'],
    noSpeech: 'इस ब्राउज़र में बोलकर काम नहीं होता। Chrome इस्तेमाल करें, या नीचे लिखें।',
    micDenied: 'माइक्रोफ़ोन बंद है। माइक की अनुमति दें, या नीचे लिखें।',
    didntGet: 'मैं समझ नहीं पाया। कृपया फिर से बोलिए।', noHear: 'कुछ सुनाई नहीं दिया। माइक दबाइए, एक पल रुकिए, फिर साफ़ बोलिए।', micNet: 'बोलकर काम करने के लिए इंटरनेट चाहिए। नेटवर्क जाँचिए, या नीचे लिखिए।', themeSw: 'थीम बदलें', pauseBtn: 'रुकें', resumeBtn: 'फिर शुरू करें', paused: 'रुका हुआ है। आगे बोलना हो तो फिर शुरू करें', listenStop: 'सुन रहा हूँ… पूरा होने पर दबाइए',
    noTrIn: 'मैं अभी यह भाषा समझ नहीं पाया। इंटरनेट देखें, या हिन्दी या अंग्रेज़ी में बोलें।',
    unknown: 'मैं संदेश भेज सकता हूँ, यादें सहेज सकता हूँ, रिमाइंडर लगा सकता हूँ, वादे याद रख सकता हूँ और सवालों के जवाब दे सकता हूँ। बोलिए: "बेटे को बोलो कि मुझे फ़ोन करे"।',
    whatSay: n => `${n} को क्या कहना है?`,
    confirm: (n, m) => `मैं ${n} को बताऊँगा: "${m}"। भेज दूँ? हाँ या नहीं बोलिए।`,
    confirmAll: m => `मैं सबको बताऊँगा: "${m}"। भेज दूँ? हाँ या नहीं बोलिए।`,
    sent: n => `हो गया। ${n} को संदेश भेज दिया।`, sentAll: 'हो गया। परिवार में सबको भेज दिया।', cancelled: 'ठीक है, मैंने नहीं किया।',
    send: 'भेजें', cancel: 'रद्द करें', yes: 'हाँ',
    noUser: 'यह व्यक्ति आपके परिवार में नहीं मिला। परिवार टैब देखें।',
    replyYes: (n, m) => `${n} ने जवाब दिया: "${m}"`, replyNo: n => `${n} ने अभी जवाब नहीं दिया।`,
    lastStatus: s => `आपका आख़िरी संदेश: ${s}।`,
    st: { sent: 'भेजा गया', delivered: 'पहुँच गया', heard: 'सुन लिया गया', ack: 'समझ लिया गया' },
    noMsgs: 'आपके कोई नए संदेश नहीं हैं।', msgFrom: n => `${n} का संदेश:`,
    memSaved: 'सहेज लिया। मैं याद रखूँगा।', memPrivate: 'यह सिर्फ़ आपके लिए है।', memShared: 'परिवार इसे देख सकता है।',
    memFound: m => `मेरे पास यह है: ${m}`, memNone: 'इस बारे में मुझे कुछ सहेजा हुआ नहीं मिला।',
    memList: n => `आपकी ${n} सहेजी हुई यादें हैं। खोल रहा हूँ।`,
    remSaved: (m, w) => `रिमाइंडर लग गया: ${m}${w ? ', ' + w : ''}।`, remNone: 'आपका कोई रिमाइंडर नहीं है।', remList: n => `आपके ${n} रिमाइंडर हैं।`,
    remNow: m => `रिमाइंडर: ${m}`,
    commSaved: (w, t) => `ठीक है। ${w}: ${t}। मैं इसका ध्यान रखूँगा।`, taskSaved: t => `काम जुड़ गया: ${t}।`,
    pendNone: 'आपका कुछ भी बाक़ी नहीं है।', pendHead: n => `आपके ${n} काम या वादे बाक़ी हैं।`,
    digest: (a, b, c) => `आपके ${a} नए संदेश, ${b} रिमाइंडर और ${c} बाक़ी वादे या काम हैं।`,
    delAsk: m => `यह याद मिटानी है: "${m}"? हाँ या नहीं बोलिए।`, delDone: 'मिटा दिया।', delNone: 'मिटाने के लिए यह नहीं मिला।',
    sosBtn: '🆘 परिवार को ख़बर करें', sosAsk: 'पूरे परिवार को आपातकालीन संदेश भेजना है? हाँ या नहीं बोलिए।', sosSent: 'परिवार को आपातकालीन संदेश भेज दिया।',
    sosText: n => `आपातकाल: ${n} को मदद चाहिए। कृपया तुरंत फ़ोन करें।`,
    inbox: 'आए हुए', sentbox: 'भेजे हुए', none: 'अभी कुछ नहीं है।',
    playOrig: 'असली आवाज़', playTr: 'मेरी भाषा में सुनें', gotIt: 'समझ गया ✓', reply: 'बोलकर जवाब दें',
    from: 'से', to: 'को', original: 'मूल', live: 'लाइव अनुवाद', sim: 'नमूना अनुवाद', miss: 'अनुवाद नहीं हुआ', retry: 'फिर से अनुवाद करें',
    trFail: 'अभी अनुवाद नहीं हो पा रहा। मूल संदेश सुना रहा हूँ।',
    stepSent: 'भेजा', stepDel: 'पहुँचा', stepHeard: 'सुना', stepAck: 'समझा',
    private: 'निजी', shared: 'परिवार के साथ', makeShared: 'साझा करें', makePrivate: 'निजी करें', del: 'मिटाएँ',
    mine: 'मेरी यादें', fams: 'परिवार ने साझा किया', rems: 'रिमाइंडर', comms: 'जिन वादों पर नज़र है', tasks: 'काम', done: 'हो गया', undo: 'वापस',
    play: 'आवाज़ सुनें', readAloud: 'पढ़कर सुनाएँ', wa: 'WhatsApp पर भेजें',
    group: 'परिवार समूह', code: 'न्योता कोड', members: 'सदस्य', addMember: 'सदस्य जोड़ें', name: 'नाम', rel: 'रिश्ता',
    prefLang: 'भाषा', addBtn: 'न्योता भेजें', invited: n => `${n} को न्योता भेजा (नमूना)।`, shareInvite: 'न्योता साझा करें (WhatsApp आदि)',
    newGroup: 'नया परिवार समूह बनाएँ', groupName: 'समूह का नाम', create: 'बनाएँ', joinGroup: 'कोड से जुड़ें', joinBtn: 'जुड़ें', joined: g => `${g} से जुड़ गए (नमूना)।`,
    settings: 'सेटिंग', textSize: 'अक्षर का आकार', sizes: ['सामान्य', 'बड़ा', 'बहुत बड़ा'], voiceSpeed: 'आवाज़ की गति', natural: 'प्राकृतिक ऑनलाइन आवाज़ (न चले तो फ़ोन की आवाज़)',
    voiceFor: 'फ़ोन की आवाज़', auto: 'अपने-आप (सबसे अच्छी)', keepVoice: 'मेरी असली आवाज़ रिकॉर्ड रखें (कुछ फ़ोन में माइक बंद हो सकता है)', exportData: 'मेरा डेटा डाउनलोड करें',
    wipe: 'मेरा सारा डेटा मिटाएँ', wiped: 'आपका सारा डेटा मिटा दिया गया।', chooseLang: 'भाषा चुनें',
    replyingTo: n => `${n} को जवाब दे रहे हैं। अपना संदेश बोलिए।`, tryVoice: 'आवाज़ जाँचें', checkVoices: 'आवाज़ें जाँचें', noVoice: n => `अभी ${n} के लिए कोई आवाज़ नहीं है, इसलिए सिर्फ़ लिखा हुआ दिखा रहा हूँ।`, builtin: 'अंतर्निहित अनुवाद',
    bTell: (n, m) => `${n} से कहूँगा: "${m}"`, bRemind: m => `आपको याद दिलाऊँगा: ${m}`, bTask: m => `काम जोड़ूँगा: ${m}`, bRem2: m => `याद रखूँगा: ${m}`,
    bEvent: (t, w, who) => `"${t}" को कैलेंडर में ${w} के लिए डालूँगा${who ? ' और ' + who + ' को बुलाऊँगा' : ''}`, bMed: (m, t) => `दवा के रिमाइंडर लगाऊँगा: ${m}, ${t} बजे`, bComm: (w, t) => `नोट करूँगा कि ${w}: ${t}`,
    statLine: (n, ok, tk, ms, hm) => `${n}: ${ok ? ok + ' बजे हाल बताया' : 'आज हाल नहीं बताया'}${hm ? '; दवा ली ' + tk + (ms ? ', छूटी ' + ms : '') : ''}।`, noOthers: 'परिवार में अभी कोई और नहीं है।',
    dayHi: n => `${new Date().getHours() < 12 ? 'सुप्रभात' : new Date().getHours() < 17 ? 'नमस्ते' : 'शुभ संध्या'} ${n}।`, dayMsg: n => n ? `आपके ${n} नए संदेश हैं।` : 'कोई नया संदेश नहीं है।', dayRem: (n, list) => n ? `आज आगे: ${list}।` : 'आज कुछ बाकी नहीं है।', dayTask: n => n ? `${n} काम बाकी हैं।` : '',
    evSaved: (t, w, who) => `कैलेंडर में जुड़ गया: ${t}, ${w}।${who ? ' ' + who + ' को न्योता भेज दिया।' : ''}`, medSaved: (m, t) => `दवा के रिमाइंडर लग गए: ${m}, ${t} बजे।`, calBtn: 'Google Calendar में जोड़ें', evAdded: 'आपके रिमाइंडर और कैलेंडर में जुड़ गया।', noUnderstand: 'मैं समझ नहीं पाया। कृपया फिर से बोलिए।',
    batchAsk: (n, list) => `मैं ${n} काम करूँगा: ${list}। क्या आगे बढ़ूँ? हाँ या नहीं बोलिए।`, batchDone: n => `हो गया। ${n} काम निपट गए।`,
    addMem: 'याद जोड़ें', memPh: 'यहाँ लिखें या बोलकर लिखवाएँ…', shareFam: 'परिवार के साथ साझा करें', saveBtn: 'सहेजें', editBtn: 'बदलें', editAsk: 'इस याद को बदलें',
    addRem: 'रिमाइंडर जोड़ें', remPh: 'किस बात की याद दिलाऊँ?', when: 'कब', repeat: 'दोहराएँ', rOnce: 'एक बार', rDaily: 'हर दिन', rWeekly: 'हर हफ़्ते',
    kind: 'प्रकार', kRem: 'रिमाइंडर', kMed: 'दवाई', kTask: 'काम', meds: 'दवाइयाँ', snooze: '10 मिनट बाद', taken: 'ले ली ✓', missed: 'छूट गई',
    takenCount: n => `${n} बार ली`, medAlert: (n, t) => `${n} ने पुष्टि नहीं की: ${t}`, medDue: t => `दवाई का समय: ${t}`,
    removeMember: 'हटाएँ', phone: 'फ़ोन नंबर', call: 'फ़ोन करें', chat: 'WhatsApp', imOk: '✅ मैं आज ठीक हूँ', imOkSent: 'परिवार को बता दिया कि आप ठीक हैं।', lastOk: 'आख़िरी खैरियत', never: 'कभी नहीं',
    delMsg: 'मिटाएँ', fillText: 'पहले कुछ लिखिए।', dictate: 'बोलकर लिखें', listenNow: 'सुन रहा हूँ…',
    aboutTitle: 'क्या सच में चलता है और क्या नमूना है', real: 'असली', simB: 'नमूना', urgent: 'ज़रूरी'
  }
};

/* ---------- sample family (simulated accounts) ---------- */
const SEED_USERS = [
  { id: 'savitri', name: { en: 'Savitri', hi: 'सावित्री' }, rel: { en: 'Grandmother', hi: 'दादी' }, lang: 'hi',
    names: ['savitri', 'mom', 'mother', 'mummy', 'grandmother', 'grandma', 'dadi', 'maa', 'माँ', 'मां', 'मम्मी', 'दादी', 'नानी', 'सावित्री'] },
  { id: 'rohan', name: { en: 'Rohan', hi: 'रोहन' }, rel: { en: 'Son', hi: 'बेटा' }, lang: 'en',
    names: ['rohan', 'son', 'brother', 'बेटा', 'बेटे', 'रोहन', 'भाई', 'भैया'] },
  { id: 'meera', name: { en: 'Meera', hi: 'मीरा' }, rel: { en: 'Daughter', hi: 'बेटी' }, lang: 'hi',
    names: ['meera', 'daughter', 'sister', 'बेटी', 'मीरा', 'दीदी', 'बहन'] },
  { id: 'arjun', name: { en: 'Arjun', hi: 'अर्जुन' }, rel: { en: 'Grandson', hi: 'पोता' }, lang: 'ta',
    names: ['arjun', 'grandson', 'पोता', 'अर्जुन', 'nephew'] }
];

/* ---------- relations: one entry, all 11 languages, plus words people say when they mean this person ---------- */
const LC = ['en', 'hi', 'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', 'pa', 'ur'];
const R = (a, al) => { const o = {}; LC.forEach((c, i) => o[c] = a.split('|')[i]); o.al = al; return o; };
const RELS = {
  mother: R('Mother|माँ|মা|அம்மா|అమ్మ|आई|મા|ಅಮ್ಮ|അമ്മ|ਮਾਂ|ماں', ['mother', 'mom', 'mummy', 'maa', 'माँ', 'मां', 'मम्मी', 'आई']),
  father: R('Father|पिता|বাবা|அப்பா|నాన్న|वडील|પિતા|ಅಪ್ಪ|അച്ഛൻ|ਪਿਤਾ|والد', ['father', 'dad', 'papa', 'पिता', 'पापा', 'पिताजी']),
  grandmother: R('Grandmother|दादी|ঠাকুমা|பாட்டி|నానమ్మ|आजी|દાદી|ಅಜ್ಜಿ|അമ്മൂമ്മ|ਦਾਦੀ|دادی', ['grandmother', 'grandma', 'dadi', 'दादी']),
  nani: R('Maternal grandmother|नानी|দিদা|பாட்டி|అమ్మమ్మ|आजी|નાની|ಅಜ್ಜಿ|അമ്മൂമ്മ|ਨਾਨੀ|نانی', ['maternal grandmother', 'nani', 'नानी']),
  grandfather: R('Grandfather|दादा|ঠাকুরদা|தாத்தா|తాత|आजोबा|દાદા|ಅಜ್ಜ|അപ്പൂപ്പൻ|ਦਾਦਾ|دادا', ['grandfather', 'grandpa', 'dada', 'dadaji', 'दादा', 'दादाजी']),
  nana: R('Maternal grandfather|नाना|দাদু|தாத்தா|తాత|आजोबा|નાના|ಅಜ್ಜ|അപ്പൂപ്പൻ|ਨਾਨਾ|نانا', ['maternal grandfather', 'nana', 'नाना']),
  son: R('Son|बेटा|ছেলে|மகன்|కొడుకు|मुलगा|દીકરો|ಮಗ|മകൻ|ਪੁੱਤਰ|بیٹا', ['son', 'बेटा', 'बेटे', 'बेटे को', 'beta']),
  daughter: R('Daughter|बेटी|মেয়ে|மகள்|కూతురు|मुलगी|દીકરી|ಮಗಳು|മകൾ|ਧੀ|بیٹی', ['daughter', 'बेटी', 'beti']),
  daughterinlaw: R('Daughter-in-law|बहू|পুত্রবধূ|மருமகள்|కోడలు|सून|વહુ|ಸೊಸೆ|മരുമകൾ|ਨੂੰਹ|بہو', ['daughter in law', 'daughter-in-law', 'bahu', 'बहू', 'बहु', 'बहुरानी']),
  soninlaw: R('Son-in-law|दामाद|জামাই|மருமகன்|అల్లుడు|जावई|જમાઈ|ಅಳಿಯ|മരുമകൻ|ਜਵਾਈ|داماد', ['son in law', 'son-in-law', 'damad', 'दामाद', 'जमाई']),
  grandson: R('Grandson|पोता|নাতি|பேரன்|మనవడు|नातू|પૌત્ર|ಮೊಮ್ಮಗ|ചെറുമകൻ|ਪੋਤਾ|پوتا', ['grandson', 'पोता', 'पोते', 'नाती', 'pota']),
  granddaughter: R('Granddaughter|पोती|নাতনি|பேத்தி|మనవరాలు|नात|પૌત્રી|ಮೊಮ್ಮಗಳು|ചെറുമകൾ|ਪੋਤੀ|پوتی', ['granddaughter', 'पोती', 'नातिन', 'poti']),
  brother: R('Brother|भाई|ভাই|அண்ணன்|అన్న|भाऊ|ભાઈ|ಅಣ್ಣ|സഹോദരൻ|ਭਰਾ|بھائی', ['brother', 'भाई', 'भैया', 'bhai']),
  sister: R('Sister|बहन|বোন|அக்கா|అక్క|बहीण|બહેન|ಅಕ್ಕ|സഹോദരി|ਭੈਣ|بہن', ['sister', 'बहन', 'दीदी', 'didi']),
  husband: R('Husband|पति|স্বামী|கணவர்|భర్త|पती|પતિ|ಪತಿ|ഭർത്താവ്|ਪਤੀ|شوہر', ['husband', 'पति']),
  wife: R('Wife|पत्नी|স্ত্রী|மனைவி|భార్య|पत्नी|પત્ની|ಪತ್ನಿ|ഭാര്യ|ਪਤਨੀ|بیوی', ['wife', 'पत्नी', 'बीवी']),
  uncle: R('Uncle|चाचा|কাকা|மாமா|మామయ్య|काका|કાકા|ಚಿಕ್ಕಪ್ಪ|അമ്മാവൻ|ਚਾਚਾ|چچا', ['uncle', 'chacha', 'चाचा', 'मामा', 'ताऊ']),
  aunt: R('Aunt|चाची|কাকিমা|அத்தை|అత్త|काकू|કાકી|ಚಿಕ್ಕಮ್ಮ|അമ്മായി|ਚਾਚੀ|چچی', ['aunt', 'aunty', 'auntie', 'chachi', 'चाची', 'मौसी', 'बुआ']),
  cousin: R('Cousin|कज़िन|কাজিন|உறவினர்|కజిన్|चुलत भावंड|કઝિન|ಸೋದರ ಸಂಬಂಧಿ|ബന്ധു|ਚਚੇਰਾ ਭੈਣ-ਭਰਾ|کزن', ['cousin', 'कज़िन', 'कजिन']),
  friend: R('Friend|दोस्त|বন্ধু|நண்பர்|స్నేహితుడు|मित्र|મિત્ર|ಸ್ನೇಹಿತ|സുഹൃത്ത്|ਦੋਸਤ|دوست', ['friend', 'दोस्त']),
  other: R('Family|परिवार|পরিবার|குடும்பம்|కుటుంబం|कुटुंब|પરિવાર|ಕುಟುಂಬ|കുടുംബം|ਪਰਿਵਾਰ|خاندان', [])
};
const SEED_REL = { savitri: 'grandmother', rohan: 'son', meera: 'daughter', arjun: 'grandson' };
function matchRel(txt) {
  const t = (txt || '').toLowerCase().trim(); if (!t) return null;
  let best = null, bl = 0;
  for (const [k, r] of Object.entries(RELS)) for (const a of r.al.concat(LC.map(c => r[c].toLowerCase()))) if (a && (t === a || t.includes(a)) && a.length > bl) { best = k; bl = a.length; }
  return best;
}
function fixUser(u) {                                // older saved members only had free-text relations
  if (!u.relKey) u.relKey = SEED_REL[u.id] || matchRel(u.rel && (u.rel.en || Object.values(u.rel)[0]));
  if (u.relKey && RELS[u.relKey]) { u.names = u.names || []; RELS[u.relKey].al.concat(LC.map(c => RELS[u.relKey][c].toLowerCase())).forEach(a => { if (a && !u.names.includes(a)) u.names.push(a); }); }
  Object.values(u.name || {}).forEach(n => { const l = String(n).toLowerCase(); u.names = u.names || []; if (l && !u.names.includes(l)) u.names.push(l); });
}
const nowTs = () => Date.now();
const rid = () => Math.random().toString(36).slice(2, 9);
function seed() {
  return {
    v: 2, me: 'savitri', ui: 'hi',
    set: { scale: 1, rate: 1, natural: true, keepVoice: false, voice: {}, theme: 'dark', sv: 3 },
    group: { name: 'Sharma Parivar', code: 'SHARMA-' + Math.floor(1000 + Math.random() * 9000) },
    users: JSON.parse(JSON.stringify(SEED_USERS)), messages: [], reminders: [],
    memories: [
      { id: 'm1', owner: 'savitri', text: 'Dadaji\'s birthday is on 14 March', lang: 'en', shared: true, t: nowTs() },
      { id: 'm2', owner: 'savitri', text: 'The spare house key is with Sharma aunty next door', lang: 'en', shared: false, t: nowTs() },
      { id: 'm3', owner: 'savitri', text: 'मेरी दवाई रोज़ सुबह नाश्ते के बाद लेनी है', lang: 'hi', shared: false, t: nowTs() }
    ],
    pending: null, replyTarget: null
  };
}
let S;
try { S = JSON.parse(localStorage.getItem('apno_v2')); } catch (e) { S = null; }
if (!S || S.v !== 2) S = seed();
if (!S.set.theme) S.set.theme = 'dark';
S.users.forEach(fixUser);
if (S.set.sv !== 3) { S.set.keepVoice = false; S.set.sv = 3; }   // recording the mic twice (speech + MediaRecorder) made some phones capture nothing, so it is now opt-in
const persist = () => { try { localStorage.setItem('apno_v2', JSON.stringify(S)); } catch (e) {} };
const save = () => { persist(); if (S.auth) schedSync(); };
function whereAmI() {                              // SOS carries a map link when the phone allows location (3 s limit, never blocks the alert)
  return new Promise(res => { if (!navigator.geolocation) return res(''); const t = setTimeout(() => res(''), 3500); navigator.geolocation.getCurrentPosition(p => { clearTimeout(t); res('📍 https://maps.google.com/?q=' + p.coords.latitude.toFixed(5) + ',' + p.coords.longitude.toFixed(5)); }, () => { clearTimeout(t); res(''); }, { timeout: 3000, maximumAge: 60000 }); });
}
const DL = () => S.auth ? null : nowTs();   // with a real server, "delivered" is set by the receiving phone
const audioStore = {};
function putAudio(id, url) { audioStore[id] = url; try { if (url.length < 400000) localStorage.setItem('apno_a_' + id, url); } catch (e) {} }
function getAudio(id) { if (audioStore[id]) return audioStore[id]; try { return localStorage.getItem('apno_a_' + id); } catch (e) { return null; } }

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const me = () => S.users.find(u => u.id === S.me);
const user = id => S.users.find(u => u.id === id);
const uname = (u, l) => u.name[l || S.ui] || u.name.en || Object.values(u.name)[0];
const urel = (u, l) => (u.relKey && RELS[u.relKey] && u.relKey !== 'other' ? RELS[u.relKey][l || S.ui] : null) || (u.rel && (u.rel[l || S.ui] || u.rel.en)) || RELS.other[l || S.ui];
let toastTimer;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.hidden = true, 4200); }
const ago = ts => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

/* ---------- translated static UI for other languages (live, cached) ---------- */
const OV = {};                                    // lang -> { key: text }
function flatKeys() {
  const out = [], b = T.en;
  for (const k in b) {
    if (typeof b[k] === 'string') out.push([k, b[k]]);
    else if (Array.isArray(b[k])) b[k].forEach((v, i) => out.push([k + '.' + i, v]));
    else if (typeof b[k] === 'object') for (const j in b[k]) out.push([k + '.' + j, b[k][j]]);
  }
  return out;
}
const Lcache = {};
function L() {
  const key = S.ui + (OV[S.ui] ? '*' : '');
  if (Lcache[key]) return Lcache[key];
  const base = T[S.ui === 'hi' ? 'hi' : 'en'];
  if (native(S.ui)) return Lcache[key] = base;
  const o = OV[S.ui], l = JSON.parse(JSON.stringify(base));
  for (const k in base) if (typeof base[k] === 'function') l[k] = base[k];   // functions do not survive JSON
  if (o) for (const k in o) {
    const p = k.split('.');
    if (p.length === 1) l[p[0]] = o[k]; else l[p[0]][p[1]] = o[k];
  }
  return Lcache[key] = l;
}
async function loadOverlay(c) {
  if (native(c) || OV[c]) return;
  try { const cached = JSON.parse(localStorage.getItem('apno_ov_' + c)); if (cached) { OV[c] = cached; delete Lcache[c]; render(); return; } } catch (e) {}
  const pairs = flatKeys();
  const res = await translateBatch(pairs.map(p => p[1]), 'en', c);
  if (!res) return;
  const o = {}; pairs.forEach((p, i) => o[p[0]] = res[i]);
  OV[c] = o; try { localStorage.setItem('apno_ov_' + c, JSON.stringify(o)); } catch (e) {}
  delete Lcache[c]; delete Lcache[c + '*'];
  if (S.ui === c) { render(); if ($('#auth') && !$('#auth').hidden) authForm($('#a-name') ? 'register' : 'login'); }
}

/* ---------- translation ---------- */
const norm = s => s.toLowerCase().replace(/़/g, '').replace(/[.!?।,]+/g, ' ').replace(/\s+/g, ' ').trim();
async function fetchJSON(url) {
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 7000);
  try { const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) throw new Error('http'); return await r.json(); }
  finally { clearTimeout(tm); }
}
function demoTranslate(text, to) {
  const n = norm(text);
  if (to === 'en') {
    if (/(फोन|कॉल)/.test(n) && /(रविवार|संडे)/.test(n)) return 'Please call me this Sunday';
    if (/(फोन|कॉल)/.test(n)) return 'Please call me';
    if (/दवाई/.test(n)) return 'Please take your medicine';
    if (/खाना/.test(n)) return 'Please eat your meal';
  } else if (to === 'hi') {
    if (/call/.test(n) && /sunday/.test(n) && /(i will|i ll)/.test(n)) return 'हाँ, मैं रविवार को फ़ोन करूँगा';
    if (/call/.test(n) && /sunday/.test(n)) return 'इस रविवार मुझे फ़ोन करना';
    if (/call/.test(n)) return 'मुझे फ़ोन करना';
    if (/medicine/.test(n)) return 'अपनी दवाई ले लेना';
  }
  return null;
}
/* Translation chain. 1) our server (/api/translate: several providers, works when a phone's own network is blocked or rate-limited)
   2) direct from the phone to public endpoints (used for Docker/offline-server builds) 3) labelled demo phrases 4) "NOT translated". */
const SERVER_OK = location.protocol.startsWith('http') && !/^(localhost|127\.)/.test(location.hostname);
async function serverTr(text, from, to) {
  const j = await fetchJSON('/api/translate?from=' + from + '&to=' + to + '&text=' + encodeURIComponent(text));
  if (!j || !j.text) throw new Error('empty'); return j.text;
}
async function directTr(text, from, to) {
  const q = encodeURIComponent(text);
  try {
    const j = await fetchJSON('https://translate.googleapis.com/translate_a/single?client=gtx&sl=' + from + '&tl=' + to + '&dt=t&q=' + q);
    const out = (j[0] || []).map(x => x[0]).join('').trim(); if (out) return out;
  } catch (e) { /* next */ }
  const j = await fetchJSON('https://api.mymemory.translated.net/get?q=' + q.slice(0, 450) + '&langpair=' + from + '|' + to);
  const tt = j && j.responseData && j.responseData.translatedText;
  if (tt && !/MYMEMORY WARNING|INVALID|QUERY LENGTH/i.test(tt)) return tt;
  throw new Error('none');
}
const trCache = {};
async function translate(text, from, to) {
  if (from === to) return { text, src: 'same' };
  const ck = from + '>' + to + '>' + text; if (trCache[ck]) return trCache[ck];
  const same = o => norm(o) === norm(text) && text.trim().split(/\s+/).length > 3;   // identical output for a long sentence means it was not translated
  for (const fn of SERVER_OK ? [serverTr, directTr] : [directTr]) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try { const out = (await fn(text, from, to)).trim(); if (out && !same(out)) return trCache[ck] = { text: out, src: 'live' }; break; }
      catch (e) { if (attempt === 0 && fn === serverTr) await new Promise(r => setTimeout(r, 400)); }
    }
  }
  const d = demoTranslate(text, to);
  if (d) return { text: d, src: 'sim' };
  return { text, src: 'sim-miss' };
}
async function translateBatch(arr, from, to) {       // many short labels at once; null on any problem
  const joined = arr.join('\n');
  for (const fn of SERVER_OK ? [serverTr, directTr] : [directTr]) {
    try {
      const out = (await fn(joined, from, to)).split('\n').map(x => x.trim());
      if (out.length === arr.length) return out;
    } catch (e) { /* next */ }
  }
  return null;
}

/* ---------- built-in phrases (work offline, no translation needed) ---------- */
const SAMPLE = {
  en: 'Hello, this is how I sound.', hi: 'नमस्ते, मैं आपकी आवाज़ हूँ।', bn: 'নমস্কার, আমি আপনার সহায়ক।', ta: 'வணக்கம், நான் உங்கள் உதவியாளர்.',
  te: 'నమస్కారం, నేను మీ సహాయకుడిని.', mr: 'नमस्कार, मी तुमचा मदतनीस आहे.', gu: 'નમસ્તે, હું તમારો સહાયક છું.', kn: 'ನಮಸ್ಕಾರ, ನಾನು ನಿಮ್ಮ ಸಹಾಯಕ.',
  ml: 'നമസ്കാരം, ഞാൻ നിങ്ങളുടെ സഹായിയാണ്.', pa: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ, ਮੈਂ ਤੁਹਾਡਾ ਸਹਾਇਕ ਹਾਂ।', ur: 'السلام علیکم، میں آپ کا مددگار ہوں۔'
};
const PH = {                                         // safety phrases must never depend on the network
  sos: {
    en: n => `EMERGENCY: ${n} needs help. Please call immediately.`, hi: n => `आपातकाल: ${n} को मदद चाहिए। कृपया तुरंत फ़ोन करें।`,
    bn: n => `জরুরি: ${n}-এর সাহায্য দরকার। দয়া করে এখনই ফোন করুন।`, ta: n => `அவசரம்: ${n} அவர்களுக்கு உதவி தேவை. உடனே அழைக்கவும்.`,
    te: n => `అత్యవసరం: ${n} గారికి సహాయం కావాలి. దయచేసి వెంటనే ఫోన్ చేయండి.`, mr: n => `आणीबाणी: ${n} यांना मदत हवी आहे. कृपया लगेच फोन करा.`,
    gu: n => `કટોકટી: ${n} ને મદદની જરૂર છે. કૃપા કરીને તરત ફોન કરો.`, kn: n => `ತುರ್ತು: ${n} ಅವರಿಗೆ ಸಹಾಯ ಬೇಕು. ದಯವಿಟ್ಟು ತಕ್ಷಣ ಕರೆ ಮಾಡಿ.`,
    ml: n => `അടിയന്തരം: ${n} ന് സഹായം വേണം. ദയവായി ഉടൻ വിളിക്കൂ.`, pa: n => `ਐਮਰਜੈਂਸੀ: ${n} ਨੂੰ ਮਦਦ ਚਾਹੀਦੀ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਤੁਰੰਤ ਫ਼ੋਨ ਕਰੋ।`,
    ur: n => `ہنگامی صورتحال: ${n} کو مدد کی ضرورت ہے۔ براہ کرم فوراً فون کریں۔`
  },
  fine: {
    en: n => `${n}: I am fine today. Please do not worry.`, hi: n => `${n}: मैं आज ठीक हूँ। चिंता मत कीजिए।`, bn: n => `${n}: আমি আজ ভালো আছি। চিন্তা করবেন না।`,
    ta: n => `${n}: நான் இன்று நலமாக இருக்கிறேன். கவலைப்பட வேண்டாம்.`, te: n => `${n}: నేను ఈ రోజు బాగున్నాను. చింతించకండి.`, mr: n => `${n}: मी आज ठीक आहे. काळजी करू नका.`,
    gu: n => `${n}: હું આજે ઠીક છું. ચિંતા કરશો નહીં.`, kn: n => `${n}: ನಾನು ಇಂದು ಚೆನ್ನಾಗಿದ್ದೇನೆ. ಚಿಂತಿಸಬೇಡಿ.`, ml: n => `${n}: ഞാൻ ഇന്ന് സുഖമായിരിക്കുന്നു. വിഷമിക്കേണ്ട.`,
    pa: n => `${n}: ਮੈਂ ਅੱਜ ਠੀਕ ਹਾਂ। ਚਿੰਤਾ ਨਾ ਕਰੋ।`, ur: n => `${n}: میں آج ٹھیک ہوں۔ فکر نہ کریں۔`
  }
};

/* ---------- speech out ----------
   Order: 1) our server's neural voice (/api/tts, same quality for every language, independent of the phone)
          2) Google's online voice  3) a phone voice, ONLY if the phone really has one for that exact language.
   We never speak with a voice for a different language (that is what made Tamil sound like Hindi). */
let speechToken = 0, curAudio = null, lastEngine = '';
const serverBad = {};                              // lang -> time until which we skip the server voice
const ONLINE = location.protocol.startsWith('http') && !/^(localhost|127\.)/.test(location.hostname);
function stopSpeech() { speechToken++; try { speechSynthesis.cancel(); } catch (e) {} if (curAudio) { try { curAudio.pause(); } catch (e) {} curAudio = null; } }
function voices() { try { return speechSynthesis.getVoices() || []; } catch (e) { return []; } }
function phoneVoices(code) { return voices().filter(v => v.lang && v.lang.toLowerCase().replace('_', '-').startsWith(code)); }
function bestVoice(code) {
  const all = phoneVoices(code), pref = S.set.voice[code];
  if (pref) { const v = all.find(x => x.voiceURI === pref); if (v) return v; }
  const score = v => (/natural|neural|online/i.test(v.name) ? 6 : 0) + (/google/i.test(v.name) ? 4 : 0) + (/premium|enhanced/i.test(v.name) ? 5 : 0) + (/microsoft/i.test(v.name) ? 2 : 0) + (v.localService ? 0 : 1) + (v.lang.toLowerCase().replace('_', '-') === lang(code).sr.toLowerCase() ? 1 : 0);
  return all.sort((a, b) => score(b) - score(a))[0] || null;
}
function phoneSpeak(text, code) {
  const v = bestVoice(code); if (!v || !('speechSynthesis' in window)) return false;
  const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = 0.92 * S.set.rate;
  speechSynthesis.speak(u); return true;
}
function chunks(text) {
  const parts = text.replace(/\s+/g, ' ').match(/[^.!?।۔\n]+[.!?।۔]?/g) || [text], out = [];
  let cur = '';
  for (const p of parts) { if ((cur + p).length > 170) { if (cur) out.push(cur.trim()); cur = p; } else cur += p; }
  if (cur.trim()) out.push(cur.trim());
  return out.flatMap(c => c.length > 190 ? c.match(/.{1,170}(\s|$)/g) : [c]);
}
function playSeq(list, urlFor, token) {              // plays chunks one after another; rejects with {idx} of the chunk that failed
  return new Promise((resolve, reject) => {
    let i = 0;
    const next = () => {
      if (token !== speechToken || i >= list.length) return resolve();
      const idx = i++, a = new Audio(urlFor(list[idx]));
      curAudio = a; a.playbackRate = S.set.rate;
      a.onended = next; a.onerror = () => reject({ idx }); a.play().catch(() => reject({ idx }));
    };
    next();
  });
}
async function speak(text, code) {
  code = code || S.ui; stopSpeech(); const token = speechToken;
  if (!text) return;
  let list = chunks(text);
  const engines = [];
  if (S.set.natural && ONLINE && !(serverBad[code] > Date.now())) engines.push('server');
  if (S.set.natural) engines.push('google');
  engines.push('phone');
  for (const e of engines) {
    if (token !== speechToken || !list.length) return;
    try {
      if (e === 'server') await playSeq(list, c => '/api/tts?lang=' + code + '&text=' + encodeURIComponent(c), token);
      else if (e === 'google') await playSeq(list, c => 'https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=' + code + '&q=' + encodeURIComponent(c), token);
      else if (!phoneSpeak(list.join(' '), code)) continue;
      lastEngine = e; return;
    } catch (err) {
      if (e === 'server') serverBad[code] = Date.now() + 120000;
      list = list.slice((err && err.idx) || 0);       // continue with what has not been spoken yet
    }
  }
  if (token === speechToken) toast(L().noVoice(lang(code).n));
}
let speaking = Promise.resolve(), answerRec = null;
async function say(text, opts) {                    // text is in the UI language for en/hi, English otherwise
  opts = opts || {}; const code = opts.lang || S.ui;
  $('#reply').textContent = text;
  let out = text, spoken = needsTr(code) && !opts.noTr ? 'en' : code;
  if (!opts.noTr && needsTr(code)) { const r = await translate(text, 'en', code); if (r.src === 'live') { out = r.text; spoken = code; } $('#reply').textContent = out; }
  speaking = speak(out, spoken);
  return out;
}
async function voiceCheck() {
  const box = $('#vc'); if (!box) return; box.innerHTML = '<div class="empty">…</div>';
  let d = null; try { d = await fetchJSON('/api/tts?diag=all'); } catch (e) { /* server voice not available here */ }
  const rows = LANGS.map(x => {
    const t = d && d.tests && d.tests[x.c], n = phoneVoices(x.c).length;
    return `<tr><td><b>${x.n}</b></td><td>${t ? (t.ok ? '✓ ' + esc(t.provider) : '✗') : '—'}</td><td>${n ? n : '✗'}</td><td><button class="btn alt tog" data-act="sample" data-v="${x.c}">▶</button></td></tr>`;
  }).join('');
  box.innerHTML = `<table><tr><th>Language</th><th>Server voice</th><th>Phone voices</th><th></th></tr>${rows}</table>
    <small>${d ? 'Server voices: ' + (d.ok ? 'working' : 'not working') + '. ' : 'Server voice route not reachable (offline or Docker build). '}Last used: ${esc(lastEngine || 'none yet')}. A language with ✗ in both columns can only be shown as text, never read in a wrong voice.</small>`;
}

/* ---------- family lookup ---------- */
function findUser(text) {                           // the longest matching name or relation wins ("son in law" beats "son")
  const lo = text.toLowerCase(); let best = null, bl = 0;
  for (const u of S.users) {
    if (u.id === S.me) continue;
    for (const n of u.names || []) {
      if (!n) continue;
      const ascii = /^[a-z \-]+$/.test(n);
      const hit = ascii ? new RegExp('(^|[^a-z])' + n.replace(/[-]/g, '[- ]') + '([^a-z]|$)').test(lo) : lo.includes(n);
      if (hit && n.length > bl) { best = u; bl = n.length; }
    }
  }
  return best;
}

/* ---------- intent parsing (English + Hindi phrase rules; other languages go through English) ---------- */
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

const HV = '(?:कह दो|कह दे|कह दें|कह देना|कहिए|कहो|कहना|बोल दो|बोल दे|बोल दें|बोल देना|बोलिए|बोलो|बोलना|बता दो|बता दे|बता दें|बता दीजिए|बता देना|बताइए|बताओ|बताना)';
const VALID_BATCH = p => (p.type === 'send' && p.to && p.body) || p.type === 'remind' || p.type === 'task' || p.type === 'remember';
function splitBatch(text) {
  // Split at sentence ends and at "and / then / और / फिर". A piece that is not a command of its own (e.g. "eggs" in
  // "bring milk and eggs") is glued back onto the previous command, so conjunctions inside a message are kept.
  const segs = text.split(/(\s*[;.।]\s+|\s*,?\s+(?:and then|and also|and|then|also|plus)\s+|\s+(?:और फिर|और|फिर|तथा|साथ ही)\s+)/i);
  const raws = [];
  for (let i = 0; i < segs.length; i += 2) {
    const piece = (segs[i] || '').trim(), sep = i ? segs[i - 1] : '';
    if (!piece) continue;
    if (!raws.length || VALID_BATCH(parse(piece, true))) raws.push(piece);
    else raws[raws.length - 1] += sep + piece;
  }
  if (raws.length < 2) return null;
  const items = raws.map(r => parse(r, true));
  return items.every(VALID_BATCH) ? { type: 'batch', items } : null;
}
function parse(raw, noSplit) {
  const text = raw.trim().replace(/[?!।.]+$/g, '').trim();
  const lo = text.toLowerCase();
  if (S.pending) {
    if (/^(yes|yeah|yep|yup|ok|okay|send|send it|sure|confirm|go ahead|do it|please do|haan|han|ha|ji|bilkul|theek|हाँ|हां|हा|जी|जी हाँ|जी हां|बिल्कुल|ठीक|भेज|कर दो|कर दीजिए|करो|चलो|हाँ जी|हां जी)/i.test(lo)) return { type: 'confirmYes' };
    if (/^(no|nope|nah|cancel|stop|don'?t|nahi|na|नहीं|नही|ना|रुको|मत|रद्द|रहने दो|छोड़|कैंसल|बंद)/i.test(lo)) return { type: 'confirmNo' };
  }
  if (S.replyTarget) return { type: 'send', to: S.replyTarget === 'all' ? 'all' : user(S.replyTarget), body: text };
  if (!noSplit && !/^(emergency|sos|help me)/i.test(lo)) { const b = splitBatch(text); if (b) return b; }

  if (/^(emergency|sos|help me|i need help|alert (the |my )?family)|बचाओ|मदद करो|आपातकाल|इमरजेंसी/i.test(lo)) return { type: 'sos' };
  if (/(my reminders|what.*reminders|list.*reminders|मेरे रिमाइंडर|कौन.*रिमाइंडर|रिमाइंडर.*(सुनाओ|बताओ))/i.test(lo)) return { type: 'listRem' };
  if (/(commitments|pending (tasks|items|things|promises)|my tasks|to-?do list|what.*pending|मेरे काम|लंबित|बाक़ी काम|वादे)/i.test(lo)) return { type: 'listPend' };
  if (/(what did i miss|catch me up|any news|what.?s new|summary)|क्या (छूट|नया)|नया क्या/i.test(lo)) return { type: 'digest' };
  if (/(my memories|what do you remember|what have i saved|list (my )?memories)|मेरी यादें|क्या सहेजा/i.test(lo)) return { type: 'listMem' };
  if (/(read|play|check).*(message|messages)|new messages|मेरे (संदेश|मैसेज)|संदेश (सुनाओ|पढ़ो)|कोई (संदेश|मैसेज)/i.test(lo)) return { type: 'readMsgs' };

  let m = text.match(/^(?:please\s+)?(?:forget|delete|remove)\s+(?:that\s+|the\s+|my\s+)?(.+)$/i) || text.match(/^(.+?)\s*(?:भूल जाओ|मिटा दो|हटा दो|डिलीट करो)$/);
  if (m) return { type: 'forget', q: m[1] };

  const u = findUser(text);
  if (u && /(reply|replied|respond|responded|answer|जवाब|उत्तर|रिप्लाई)/i.test(lo) && !/promised|will/.test(lo)) return { type: 'replyCheck', who: u };
  if (u && /(\bhear\b|\bheard\b|listen|सुना|सुन\b)/i.test(lo)) return { type: 'replyCheck', who: u, statusOnly: true };

  m = text.match(/^(?:please\s+)?(?:tell|message|inform|text)\s+(?:everyone|everybody|all|the family|my family|all of them)\s*(?:that|to)?\s*(.*)$/i)
    || text.match(new RegExp('^(?:सबको|सभी को|सब को|सबसे|सभी से|परिवार को|परिवार से)\\s*' + HV + '\\s*(?:कि|की)?\\s*(.*)$'))
    || text.match(/^(?:please\s+)?let\s+(?:everyone|everybody|all|the family)\s+know\s*(?:that)?\s*(.*)$/i);
  if (m) return m[1] ? { type: 'send', to: 'all', body: m[1] } : { type: 'send', to: 'all', body: '' };

  m = text.match(/^(?:please\s+)?(?:tell|message|inform|ask|say to|text)\s+(?:my\s+)?(.+?)\s+(?:that|to)\s+(.+)$/i);
  if (m) return { type: 'send', to: findUser(m[1]), body: m[2] };
  m = text.match(/^(?:please\s+)?(?:tell|message|inform|text)\s+(?:my\s+)?(.+)$/i);
  if (m && findUser(m[1])) return { type: 'send', to: findUser(m[1]), body: '' };
  m = text.match(new RegExp('^(.+?)\\s*(?:से|को)\\s*' + HV + '\\s*(?:कि|की)?\\s*(.*)$'));
  if (m) return { type: 'send', to: findUser(m[1]), body: m[2] };
  m = text.match(/^(?:please\s+)?let\s+(?:my\s+)?(.+?)\s+know\s*(?:that)?\s+(.+)$/i);
  if (m && findUser(m[1])) return { type: 'send', to: findUser(m[1]), body: m[2] };

  if (/remind me|याद दिला|रिमाइंडर/i.test(lo)) {
    const body = text.replace(/^(please\s+)?remind me\s*(to|about|that)?\s*/i, '').replace(/(मुझे|याद दिलाना|याद दिला देना|याद दिलाओ|याद दिला दो|रिमाइंडर लगाओ|रिमाइंडर)/g, ' ').replace(/\s+/g, ' ').trim();
    return { type: 'remind', body: body || text, when: parseWhen(text) };
  }
  m = text.match(/^(?:please\s+)?(?:add|new|create)\s+(?:a\s+)?(?:task|todo|to-do)\s*(?:to|:)?\s*(.+)$/i) || text.match(/(?:टास्क|काम)\s*(?:जोड़ो|जोड़ दो|जोड़ें)\s*(?:कि|:)?\s*(.+)/);
  if (m) return { type: 'task', body: m[1] };
  m = text.match(/^(?:please\s+)?(?:remember|save|note|store)\s*(?:that)?\s+(.+)$/i);
  if (m) return { type: 'remember', body: m[1] };
  if (/(याद रखो|याद रखना|सेव करो|नोट करो|लिख लो)/.test(text)) {
    const body = text.replace(/(याद रखो|याद रखना|सेव करो|नोट करो|लिख लो)/g, ' ').replace(/^\s*कि\s+/, '').replace(/\s+कि\s+/, ' ').replace(/\s+/g, ' ').trim();
    return { type: 'remember', body };
  }
  if (u && !/^(what|when|where|who|how|did|do|does|is|are|क्या|कब|कहाँ|कौन)/i.test(lo) && /(promised|promise|committed|will |is going to|has to|must |वादा|करेगा|करेगी|आएगा|आएगी)/i.test(lo))
    return { type: 'commit', who: u, body: text };
  return { type: 'ask', q: text };
}

/* ---------- actions ---------- */
let pendingAudio = null, lastAudioPromise = null;
async function handle(raw) {
  raw = (raw || '').trim();
  if (!raw) { say(L().didntGet); return; }
  let text = raw, srcLang = S.ui, p = null;
  if (S.auth && !S.pending && !S.replyTarget && parse(raw, true).type !== 'sos') {   // an LLM understands the sentence; the phrase rules below are the offline fallback
    $('#reply').textContent = '…'; p = await understand(raw);
  }
  if (!p && S.pending && ynQuick(raw)) p = { type: ynQuick(raw) === 'y' ? 'confirmYes' : 'confirmNo' };   // answers to a question are understood in every language without translating
  if (!p && needsTr(S.ui)) {                               // understand other languages by translating to English first
    $('#reply').textContent = '…';
    const r = await translate(raw, S.ui, 'en');
    if (r.src !== 'live') { lastAudioPromise = null; return say(L().noTrIn, { lang: 'en', noTr: true }); }
    text = r.text; srcLang = 'en'; $('#heard').textContent = '“' + raw + '” → “' + text + '”';
  }
  if (!p) p = parse(text);
  const l = L();
  switch (p.type) {
    case 'confirmYes': return doConfirm();
    case 'confirmNo': S.pending = null; pendingAudio = null; save(); render(); return say(l.cancelled);
    case 'sos': return askSOS();
    case 'send': {
      const to = p.to;
      if (!to) { S.replyTarget = null; save(); return say(l.noUser); }
      if (!p.body) { S.replyTarget = to === 'all' ? 'all' : to.id; save(); const q = say(l.whatSay(to === 'all' ? (S.ui === 'hi' ? 'सबको' : 'everyone') : uname(to))); listenAnswer(); return q; }
      S.replyTarget = null;
      S.pending = { kind: 'send', to: to === 'all' ? 'all' : to.id, body: p.body, lang: srcLang, orig: raw !== text ? raw : null };
      pendingAudio = lastAudioPromise; lastAudioPromise = null; save();
      return askConfirm(to === 'all' ? l.confirmAll(p.body) : l.confirm(uname(to), p.body));
    }
    case 'batch': {
      S.replyTarget = null;
      const lines = p.items.map(i => batchLine(i, l));
      S.pending = { kind: 'send', lang: srcLang, orig: raw !== text ? raw : null, items: p.items.map(i => i.type === 'send' ? { type: 'send', to: i.to === 'all' ? 'all' : i.to.id, body: i.body } : i.type === 'event' ? Object.assign({}, i, { to: i.to === 'all' ? 'all' : (i.to || []).map(u => u.id || u) }) : i.type === 'commit' ? Object.assign({}, i, { who: i.who.id || i.who }) : i) }; save();
      pendingAudio = null; lastAudioPromise = null;
      return askConfirm(l.batchAsk(p.items.length, lines.join('; ')));
    }
    case 'direct': {                                   // purely personal actions need no confirmation
      S.pending = { kind: 'send', lang: srcLang, items: p.items }; save(); return doSend();
    }
    case 'unclear': return say(l.noUnderstand);
    case 'rsvp': { const m = [...S.messages].reverse().find(x => x.to === S.me && x.ev); if (!m) return say(l.noUnderstand); await quickMsg(m.from, p.yes ? 'rsvpYes' : 'rsvpNo'); return say(l.au.replied); }
    case 'status': return say(statusFor(p.who));
    case 'briefing': return myDay();
    case 'location': return shareLocation();
    case 'replyCheck': return replyCheck(p);
    case 'readMsgs': return readMsgs();
    case 'digest': {
      const a = S.messages.filter(m => m.to === S.me && !m.heard).length, b = S.reminders.filter(r => r.owner === S.me && r.kind === 'reminder' && !r.done).length, c = S.reminders.filter(r => r.owner === S.me && r.kind !== 'reminder' && !r.done).length;
      return say(l.digest(a, b, c));
    }
    case 'listRem': {
      const mine = S.reminders.filter(r => r.owner === S.me && r.kind === 'reminder' && !r.done);
      if (!mine.length) return say(l.remNone);
      setTab('rems'); return say(l.remList(mine.length));
    }
    case 'listPend': {
      const mine = S.reminders.filter(r => r.owner === S.me && r.kind !== 'reminder' && !r.done);
      setTab('rems'); if (!mine.length) return say(l.pendNone);
      return say(l.pendHead(mine.length));
    }
    case 'listMem': { const n = S.memories.filter(x => x.owner === S.me).length; setTab('mems'); return say(l.memList(n)); }
    case 'remind': {
      S.reminders.push({ id: rid(), owner: S.me, kind: 'reminder', text: p.body, when: p.when.label, dueAt: p.when.dueAt, done: false, fired: false, t: nowTs() });
      save(); render(); return say(l.remSaved(p.body, p.when.label));
    }
    case 'task': { S.reminders.push({ id: rid(), owner: S.me, kind: 'task', text: p.body, done: false, t: nowTs() }); save(); render(); return say(l.taskSaved(p.body)); }
    case 'commit': {
      const w = parseWhen(p.body);
      S.reminders.push({ id: rid(), owner: S.me, kind: 'commitment', who: p.who.id, text: p.body, when: w.label, dueAt: w.dueAt, done: false, fired: false, t: nowTs() });
      save(); render(); return say(l.commSaved(uname(p.who), p.body));
    }
    case 'remember': {
      const shared = /(share|family can|tell everyone|सबको|परिवार को बता|साझा)/.test(text.toLowerCase());
      const id = rid(), ap = lastAudioPromise; lastAudioPromise = null;
      const audio = ap ? await ap : null; if (audio) putAudio('mem_' + id, audio);
      S.memories.push({ id, owner: S.me, text: p.body, lang: srcLang, orig: raw !== text ? raw : null, hasAudio: !!audio, shared, t: nowTs() });
      save(); render(); return say(l.memSaved + ' ' + (shared ? l.memShared : l.memPrivate));
    }
    case 'forget': {
      const best = bestMemory(p.q, S.memories.filter(x => x.owner === S.me));
      if (!best) return say(l.delNone);
      S.pending = { kind: 'delete', id: best.id }; save();
      return askConfirm(l.delAsk(best.text));
    }
    default: return answer(p.q, text);
  }
}
const YES_RE = /^\s*(yes|yeah|yep|yup|ok|okay|sure|confirm|go ahead|do it|send( it)?|haan\w*|han\b|hanji|ji\b|jee|bilkul|theek|thik|ha\b|haa|हाँ|हां|हा\b|जी|बिल्कुल|ठीक|भेज|कर दो|कर दीजिए|करो|चलो|ஆம்|சரி|అవును|సరే|হ্যাঁ|ঠিক|হ্যা|हो\b|होय|ठीक आहे|હા\b|હા|ಹೌದು|ಸರಿ|അതെ|ശരി|ਹਾਂ|ਠੀਕ|ہاں|جی|ٹھیک)/i;
const NO_RE = /^\s*(no\b|nope|nah|cancel|stop|don'?t|nahi\w*|nahin|nhi|nai\b|na\b|naa\b|नहीं|नही|नहि|ना\b|रुको|मत|रद्द|रहने दो|छोड़|कैंसल|बंद|இல்லை|வேண்டாம்|కాదు|వద్దు|లేదు|না\b|নাহ|না|नाही|नको|ના\b|ના|ಇಲ್ಲ|ಬೇಡ|ഇല്ല|വേണ്ട|ਨਹੀਂ|ਨਾ\b|نہیں|نہ\b|نا\b)/i;
const ynQuick = t => YES_RE.test(t) ? 'y' : NO_RE.test(t) ? 'n' : '';
function stopAnswer() { if (answerRec) { const r = answerRec; answerRec = null; r.onend = r.onresult = null; try { r.abort(); } catch (e) {} } }
function askConfirm(msg) {
  stopAnswer(); const l = L();
  $('#reply').innerHTML = esc(msg) + '<div class="row"><button class="btn green" id="c-yes">' + esc(l.yes) + '</button><button class="btn alt" id="c-no">' + esc(l.cancel) + '</button></div>';
  $('#c-yes').onclick = () => { stopAnswer(); doConfirm(); }; $('#c-no').onclick = () => { stopAnswer(); S.pending = null; pendingAudio = null; save(); say(l.cancelled); };
  speaking = needsTr(S.ui) ? translate(msg, 'en', S.ui).then(r => speak(r.src === 'live' ? r.text : msg, r.src === 'live' ? S.ui : 'en')) : speak(msg);
  listenAnswer();
}
function listenAnswer() {                           // after a question the phone listens once for the answer, so voice and taps both work
  if (!SR) return;
  const mark = S.pending ? 'p' : S.replyTarget || '';
  Promise.race([Promise.resolve(speaking).catch(() => {}), new Promise(r => setTimeout(r, 20000))]).then(() => {
    if (listening || answerRec || (S.pending ? 'p' : S.replyTarget || '') !== mark || !mark) return;
    try {
      const r = answerRec = new SR(); r.lang = lang(S.ui).sr; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
      let got = '', done = false;
      const fin = () => { if (done) return; done = true; r.onend = r.onresult = null; try { r.abort(); } catch (e) {} if (answerRec === r) answerRec = null; $('#mic-label').textContent = L().speak; if (got) { $('#heard').textContent = '“' + got + '”'; handle(got); } };
      r.onresult = e => { got = Array.from(e.results).map(x => x[0].transcript).join(' ').trim(); if (S.pending && ynQuick(got)) fin(); };   // yes / no: act the moment it is heard
      r.onend = fin;
      r.onerror = () => { answerRec = null; $('#mic-label').textContent = L().speak; };
      r.start(); $('#mic-label').textContent = '🎤 …'; setTimeout(() => { try { r.stop(); } catch (e) {} }, 9000);
    } catch (e) { answerRec = null; }
  });
}
function askSOS() {
  S.pending = { kind: 'send', to: 'all', builtin: 'sos', urgent: true }; save();
  askConfirm(L().sosAsk);
}
async function imOk() {
  S.pending = null; pendingAudio = null; save();
  const from = me(), l = L(), now = nowTs();
  for (const to of S.users.filter(u => u.id !== from.id)) pushBuiltin('fine', from, to, false);
  from.lastOk = now; save(); render(); toast('📲 ' + l.imOkSent); say(l.imOkSent);
}
function pushBuiltin(key, from, to, urgent, loc) {
  const own = from.lang, txt = (PH[key][own] || PH[key].en)(uname(from, own)), tr = (PH[key][to.lang] || PH[key].en)(uname(from, to.lang));
  S.messages.push({ id: rid(), from: from.id, to: to.id, lang: own, text: txt + (loc ? ' ' + loc : ''), orig: null, tr: tr + (loc ? ' ' + loc : ''), trSrc: own === to.lang ? 'same' : 'builtin', hasAudio: false, urgent, t: nowTs(), delivered: DL(), heard: null, ack: null });
}
async function doConfirm() {
  const ps = S.pending; if (!ps) return;
  if (ps.kind === 'delete') { S.memories = S.memories.filter(x => x.id !== ps.id); S.pending = null; save(); render(); return say(L().delDone); }
  return doSend();
}
const pad2 = n => String(n).padStart(2, '0');
const fmtWhen = ms => new Date(ms).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const nextAt = hhmm => { const [h, m] = hhmm.split(':').map(Number), d = new Date(); d.setHours(h, m, 0, 0); if (d.getTime() <= nowTs()) d.setDate(d.getDate() + 1); return d.getTime(); };
const medTimes = it => (it.times && it.times.length ? it.times : ['09:00']);
function gcalUrl(ev) {                                // opens Google Calendar with the event filled in (no key or login needed here)
  const f = ms => { const d = new Date(ms); return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + 'T' + pad2(d.getHours()) + pad2(d.getMinutes()) + '00'; };
  let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(ev.title) + '&dates=' + f(ev.start) + '/' + f(ev.end) + '&details=' + encodeURIComponent('APNO KI AAWAAZ') + (tz ? '&ctz=' + encodeURIComponent(tz) : '');
}
const calBtn = ev => `<div class="row"><a class="btn" target="_blank" rel="noopener" href="${esc(gcalUrl(ev))}">📅 ${esc(L().calBtn)}</a></div>`;
function batchLine(i, l) {
  const who = u => u === 'all' ? (S.ui === 'hi' ? 'सबको' : 'everyone') : uname(u);
  if (i.type === 'send') return l.bTell(who(i.to), i.body);
  if (i.type === 'remind') return l.bRemind(i.body);
  if (i.type === 'task') return l.bTask(i.body);
  if (i.type === 'event') return l.bEvent(i.title, fmtWhen(i.start), i.to === 'all' ? who('all') : (i.to || []).map(u => uname(u.id ? u : user(u))).join(', '));
  if (i.type === 'medicine') return l.bMed(i.body, (i.times || []).join(', '));
  if (i.type === 'commit') return l.bComm(uname(i.who.id ? i.who : user(i.who)), i.body);
  return l.bRem2(i.body);
}
const whenOf = due => due ? { label: fmtWhen(new Date(due).getTime()), dueAt: new Date(due).getTime() } : { label: '', dueAt: null };
async function understand(raw) {
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 9000);
    const names = u => [...new Set([...Object.values(u.name || {}), ...(u.names || []), ...Object.values(u.rel || {})])].filter(Boolean);
    const r = await fetch('/api/v1?op=understand', { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: S.auth.token, text: raw, lang: lang(S.ui).n, now: new Date().toLocaleString('en-CA', { hour12: false, weekday: 'long', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }), users: S.users.map(u => ({ id: u.id, me: u.id === S.me, names: names(u) })) }) });
    clearTimeout(t); if (!r.ok) return null;
    const a = (await r.json()).actions || []; if (!a.length) return null;
    return fromActions(a);
  } catch (e) { return null; }
}
function fromActions(a) {
  const U = id => id === 'all' ? 'all' : user(id) || null, single = a.length === 1 ? a[0] : null;
  if (single && ['listRem', 'listPend', 'digest', 'listMem', 'readMsgs', 'sos'].includes(single.type)) return { type: single.type };
  if (single && single.type === 'rsvp') return { type: 'rsvp', yes: single.answer !== 'no' };
  if (single && ['briefing', 'location'].includes(single.type)) return { type: single.type };
  if (single && single.type === 'status') return { type: 'status', who: single.who || null };
  if (single && single.type === 'replyCheck') return { type: 'replyCheck', who: user(single.who), statusOnly: single.statusOnly };
  if (single && single.type === 'forget') return { type: 'forget', q: single.q };
  if (single && single.type === 'ask') return { type: 'ask', q: single.q };
  const items = [];
  for (const x of a) {
    if (x.type === 'send') { const to = U(x.to); if (to && x.body) items.push({ type: 'send', to, body: x.body }); }
    else if (x.type === 'remind') items.push({ type: 'remind', body: x.body, when: whenOf(x.due) });
    else if (x.type === 'task') items.push({ type: 'task', body: x.body });
    else if (x.type === 'remember') items.push({ type: 'remember', body: x.body, shared: x.shared });
    else if (x.type === 'medicine' && x.body) items.push({ type: 'medicine', body: x.body, times: x.times, repeat: x.repeat });
    else if (x.type === 'commit' && user(x.who)) items.push({ type: 'commit', who: user(x.who), body: x.body, when: whenOf(x.due) });
    else if (x.type === 'event') { const to = x.to === 'all' ? 'all' : (x.to || []).map(user).filter(Boolean); items.push({ type: 'event', title: x.title || x.body, start: new Date(x.start).getTime(), durationMin: x.durationMin, to, body: x.body }); }
  }
  if (!items.length) return a.some(x => x.type === 'send') ? { type: 'send', to: null, body: '' } : { type: 'unclear' };
  const outward = items.some(i => i.type === 'send' || (i.type === 'event' && i.to && i.to.length));
  if (!outward) return { type: 'direct', items: items.map(i => i.type === 'commit' ? Object.assign({}, i, { who: i.who.id }) : i) };
  if (items.length === 1 && items[0].type === 'send') return { type: 'send', to: items[0].to, body: items[0].body };
  return { type: 'batch', items };
}
async function doSend() {
  const ps = S.pending; if (!ps || ps.kind !== 'send') return;
  S.pending = null; save();
  const from = me();
  if (ps.builtin) {                                  // safety messages never depend on the network
    const targets = S.users.filter(u => u.id !== from.id);
    const loc = ps.builtin === 'sos' ? await whereAmI() : '';
    targets.forEach(to => pushBuiltin(ps.builtin, from, to, !!ps.urgent, loc));
    save(); render();
    toast(sentToast('👪'));
    return say(ps.urgent ? L().sosSent : L().sentAll);
  }
  const items = ps.items || [{ type: 'send', to: ps.to, body: ps.body }];
  const audio = items.length === 1 && pendingAudio ? await pendingAudio : null; pendingAudio = null;
  const names = [], done = []; let lastEv = null;
  for (const it of items) {
    if (it.type === 'medicine') { medTimes(it).forEach(t => S.reminders.push({ id: rid(), owner: S.me, kind: 'reminder', med: true, text: it.body, when: '', dueAt: nextAt(t), repeat: it.repeat || 'daily', done: false, fired: false, log: [], t: nowTs() })); done.push(L().medSaved(it.body, (it.times || []).join(', '))); continue; }
    if (it.type === 'commit') { const w = it.when || { label: '', dueAt: null }; S.reminders.push({ id: rid(), owner: S.me, kind: 'commitment', who: it.who, text: it.body, when: w.label, dueAt: w.dueAt, done: false, fired: false, t: nowTs() }); done.push(L().commSaved(uname(user(it.who)), it.body)); continue; }
    if (it.type === 'event') {
      const ev = { title: it.title, start: it.start, end: it.start + (it.durationMin || 60) * 60000 }, wl = fmtWhen(it.start);
      S.reminders.push({ id: rid(), owner: S.me, kind: 'reminder', text: it.title, when: wl, dueAt: Math.max(nowTs() + 5000, it.start - 15 * 60000), ev, done: false, fired: false, t: nowTs() });
      const inv = [];
      for (const to of (it.to === 'all' ? S.users.filter(u => u.id !== from.id) : (it.to || []).map(user)).filter(u => u && u.id !== from.id)) {
        const txt = it.body || it.title, tr = await translate(txt, ps.lang, to.lang), id = rid();
        S.messages.push({ id, from: from.id, to: to.id, lang: ps.lang, text: txt + ' 📅 ' + wl, orig: null, tr: tr.text + ' 📅 ' + wl, trSrc: tr.src, hasAudio: false, urgent: false, ev, t: nowTs(), delivered: DL(), heard: null, ack: null });
        inv.push(uname(to)); names.push(uname(to));
      }
      lastEv = ev; done.push(L().evSaved(it.title, wl, inv.join(', '))); continue;
    }
    if (it.type === 'remind') { S.reminders.push({ id: rid(), owner: S.me, kind: 'reminder', text: it.body, when: it.when.label, dueAt: it.when.dueAt, done: false, fired: false, t: nowTs() }); done.push(L().remSaved(it.body, it.when.label)); continue; }
    if (it.type === 'task') { S.reminders.push({ id: rid(), owner: S.me, kind: 'task', text: it.body, done: false, t: nowTs() }); done.push(L().taskSaved(it.body)); continue; }
    if (it.type === 'remember') { S.memories.push({ id: rid(), owner: S.me, text: it.body, lang: ps.lang, shared: !!it.shared, t: nowTs() }); done.push(L().memSaved); continue; }
    const targets = it.to === 'all' ? S.users.filter(u => u.id !== from.id) : [user(it.to)];
    for (const to of targets) {
      const tr = await translate(it.body, ps.lang, to.lang), id = rid();
      if (audio) putAudio(id, audio);
      const prev = [...S.messages].reverse().find(m => m.from === to.id && m.to === from.id && !m.answered);
      S.messages.push({ id, from: from.id, to: to.id, lang: ps.lang, text: it.body, orig: items.length === 1 ? ps.orig : null, tr: tr.text, trSrc: tr.src, hasAudio: !!audio, urgent: !!ps.urgent, t: nowTs(), delivered: DL(), heard: null, ack: null });
      if (prev) prev.answered = true;
      names.push(uname(to));
    }
  }
  save(); render();
  toast(sentToast(names.join(', ') || '✓'));
  const sentN = items.filter(i => i.type === 'send').length;
  if (ps.items) {
    const msg = items.length === 1 && done.length ? done[0] : items.length === done.length + sentN && done.length ? L().batchDone(items.length) + ' ' + done.join(' ') : L().batchDone(items.length);
    await say(msg); if (lastEv) $('#reply').insertAdjacentHTML('beforeend', calBtn(lastEv)); return;
  }
  say(ps.to === 'all' ? L().sentAll : L().sent(names[0]));
}
const sentToast = who => S.auth ? '📲 ' + (S.ui === 'hi' ? 'परिवार को भेज दिया' : 'Sent to') + ' → ' + who : '📲 ' + (S.ui === 'hi' ? 'SMS/WhatsApp सूचना भेजी (नमूना)' : 'SMS/WhatsApp alert sent (simulated)') + ' → ' + who;
function statusOf(m) { const st = L().st; return m.ack ? st.ack : m.heard ? st.heard : m.delivered ? st.delivered : st.sent; }
async function replyCheck(p) {
  const l = L(), w = p.who;
  const out = [...S.messages].reverse().find(m => m.from === S.me && m.to === w.id);
  const reply = out && [...S.messages].reverse().find(m => m.from === w.id && m.to === S.me && m.t > out.t);
  if (reply) {
    const body = reply.lang === me().lang ? reply.text : reply.tr;
    $('#reply').textContent = l.replyYes(uname(w), body);
    return speak(body, me().lang);
  }
  let msg = l.replyNo(uname(w)); if (out) msg += ' ' + l.lastStatus(statusOf(out));
  say(msg);
}
async function readMsgs() {
  const l = L(), inbox = S.messages.filter(m => m.to === S.me && !m.heard);
  if (!inbox.length) return say(l.noMsgs);
  inbox.forEach(m => m.heard = nowTs()); save(); render();
  let intro = l.msgFrom(uname(user(inbox[0].from)));
  if (needsTr(S.ui)) { const r = await translate(intro, 'en', S.ui); if (r.src === 'live') intro = r.text; }
  const full = inbox.map(m => (m.urgent ? '🆘 ' : '') + intro + ' ' + m.tr).join(' ');
  $('#reply').textContent = full; speak(full, me().lang);
}
function bestMemory(q, list) {
  const toks = q.toLowerCase().split(/[\s,]+/).map(w => w.replace(/['’]s$/, '')).filter(w => w.length > 1 && !STOP.has(w));
  let best = null, bs = 0;
  for (const m of list) { const mt = (m.text + ' ' + (m.orig || '')).toLowerCase(); const sc = toks.reduce((a, w) => a + (mt.includes(w) ? 1 : 0), 0); if (sc > bs) { best = m; bs = sc; } }
  return best;
}
async function answer(q, englishQ) {
  const l = L(), visible = S.memories.filter(m => m.owner === S.me || m.shared);
  const best = bestMemory(q, visible);
  if (best) {
    setTab('mems');
    let t = best.text, code = best.lang || 'en';
    if (code !== S.ui) { const r = await translate(best.text, code, S.ui); if (r.src === 'live' || r.src === 'sim') { t = r.text; code = S.ui; } }
    const msg = native(S.ui) ? l.memFound(t) : t;
    $('#reply').textContent = msg; speak(msg, code);
    return;
  }
  const looksQ = /^(what|when|where|who|how|which|क्या|कब|कहाँ|कौन|कैसे)|\?$/i.test((englishQ || q).trim()) || /(birthday|key|medicine|password|जन्मदिन|दवाई)/i.test(q);
  say(looksQ ? l.memNone : l.unknown);
}

/* ---------- mic ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null, listening = false, mediaRec = null, chunksBuf = [], micStream = null, finalText = '';
async function startRecorder() {
  if (!S.set.keepVoice || !navigator.mediaDevices || !window.MediaRecorder) return;
  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRec = new MediaRecorder(micStream); chunksBuf = [];
    mediaRec.ondataavailable = e => e.data.size && chunksBuf.push(e.data);
    mediaRec.start();
  } catch (e) { mediaRec = null; }
}
function stopRecorder() {
  if (!mediaRec) return null;
  const mr = mediaRec, ms = micStream; mediaRec = null; micStream = null;
  return new Promise(res => {
    mr.onstop = () => {
      ms && ms.getTracks().forEach(t => t.stop());
      const blob = new Blob(chunksBuf, { type: mr.mimeType || 'audio/webm' });
      const fr = new FileReader(); fr.onloadend = () => res(fr.result); fr.onerror = () => res(null); fr.readAsDataURL(blob);
    };
    try { mr.stop(); } catch (e) { res(null); }
  });
}
let micPaused = false, userStop = false, committed = '', sessionFinal = '', sessionInterim = '', quickEnds = 0, sessStart = 0, micFatal = false;
function setMic(on) {
  listening = on; if (!on) micPaused = false;
  const b = $('#mic'); b.classList.toggle('rec', on && !micPaused);
  $('#mic-label').textContent = on ? (micPaused ? L().paused : L().listenStop) : L().speak;
  b.querySelector('.mic-ico').textContent = on ? '⏹' : '🎤';
  const pb = $('#pausebtn'); pb.hidden = !on; pb.textContent = micPaused ? '▶ ' + L().resumeBtn : '⏸ ' + L().pauseBtn;
}
function showHeard() { const t = (committed + ' ' + sessionFinal + ' ' + sessionInterim).replace(/\s+/g, ' ').trim(); $('#heard').textContent = t ? '“' + t + '”' : ''; return t; }
function startSession() {                           // one recognition session; it is restarted automatically until the user taps stop
  rec = new SR(); rec.lang = lang(S.ui).sr; rec.interimResults = true; rec.continuous = true; rec.maxAlternatives = 1;
  sessionFinal = ''; sessionInterim = ''; sessStart = Date.now();
  rec.onresult = e => {
    let f = '', i = '';
    for (let k = 0; k < e.results.length; k++) { const r = e.results[k]; if (r.isFinal) f += r[0].transcript + ' '; else i += r[0].transcript; }
    sessionFinal = f.trim(); sessionInterim = i.trim(); quickEnds = 0; showHeard();
  };
  rec.onerror = e => {
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'audio-capture') { micFatal = true; userStop = true; say(L().micDenied); }
    else if (e.error === 'network') { micFatal = true; userStop = true; say(L().micNet); }
    /* no-speech / aborted: normal while someone is thinking; the session simply restarts */
  };
  rec.onend = () => {
    committed = (committed + ' ' + sessionFinal + ' ' + sessionInterim).replace(/\s+/g, ' ').trim(); sessionFinal = sessionInterim = '';
    if (Date.now() - sessStart < 1200) quickEnds++; else quickEnds = 0;
    if (!userStop && !micPaused && quickEnds < 6) { setTimeout(() => { if (listening && !userStop && !micPaused) { try { startSession(); } catch (e) { finishMic(); } } }, 120); return; }
    if (micPaused && !userStop) return;              // paused: stay open, nothing is sent yet
    finishMic();
  };
  rec.start();
}
function finishMic() {
  clearTimeout(micTimer); const wasFatal = micFatal; micFatal = false;
  setMic(false);
  lastAudioPromise = S.set.keepVoice ? stopRecorder() : null;
  const txt = committed.trim(); committed = ''; userStop = false;
  if (txt) handle(txt); else if (!wasFatal) say(L().noHear);
}
function toggleMic() {
  if (listening) { if (micPaused) { userStop = true; micPaused = false; return finishMic(); } userStop = true; try { rec && rec.stop(); } catch (e) { finishMic(); } return; }
  if (!SR) { say(L().noSpeech); $('.typebox').open = true; return; }
  stopSpeech(); if (answerRec) { try { answerRec.abort(); } catch (e) {} answerRec = null; }
  committed = ''; userStop = false; micPaused = false; micFatal = false; quickEnds = 0; $('#heard').textContent = '';
  try { startSession(); } catch (e) { setMic(false); say(L().didntGet); return; }
  setMic(true); if (S.set.keepVoice) startRecorder();
  clearTimeout(micTimer); micTimer = setTimeout(() => { if (listening) { userStop = true; try { rec.stop(); } catch (e) { finishMic(); } } }, 600000);  // safety: 10 minutes
}
function togglePause() {
  if (!listening) return;
  if (!micPaused) { micPaused = true; setMic(true); try { rec.stop(); } catch (e) {} }
  else { micPaused = false; setMic(true); try { startSession(); } catch (e) { finishMic(); } }
}
let micTimer = null;

/* ---------- views ---------- */
let tab = 'home';
function setTab(t) { tab = t; render(); }
function steps(m) {
  const l = L();
  const st = (on, txt, ts) => `<span class="${on ? 'done' : ''}">${on ? '✓ ' : ''}${esc(txt)}${on && ts ? ' ' + ago(ts) : ''}</span>`;
  return `<div class="steps">${st(true, l.stepSent, m.t)}${st(m.delivered, l.stepDel, m.delivered)}${st(m.heard, l.stepHeard, m.heard)}${st(m.ack, l.stepAck, m.ack)}</div>`;
}
function msgCard(m, incoming) {
  const l = L(), other = user(incoming ? m.from : m.to);
  const trLabel = m.trSrc === 'live' ? l.live : m.trSrc === 'sim-miss' ? l.miss : m.trSrc === 'builtin' ? l.builtin : l.sim;
  const translated = m.lang !== user(m.to).lang;
  return `<div class="card${m.urgent ? ' urgent' : ''}">
    <div class="meta">${m.urgent ? '🆘 ' + l.urgent + ' · ' : ''}${incoming ? l.from : l.to} <b>${esc(uname(other))}</b> · ${ago(m.t)}</div>
    <div>${esc(incoming ? m.tr : (m.orig || m.text))}</div>
    ${incoming && translated ? `<div class="orig">${l.original}: ${esc(m.orig || m.text)} <span class="badge ${m.trSrc === 'live' || m.trSrc === 'builtin' ? 'real' : 'sim'}">${trLabel}</span>${m.trSrc === 'sim-miss' ? `<button class="btn alt tog" data-act="retr" data-id="${m.id}">${l.retry}</button>` : ''}</div>` : ''}
    ${m.ev ? calBtn(m.ev) + (incoming ? `<div class="row"><button class="btn alt" data-act="evadd" data-id="${m.id}">⏰ ${esc(l.evAdded.split('.')[0])}</button></div>` : '') : ''}
    ${incoming ? `<div class="row">
      <button class="btn alt" data-act="orig" data-id="${m.id}">▶ ${l.playOrig}${m.hasAudio ? '' : ' (TTS)'}</button>
      <button class="btn alt" data-act="tr" data-id="${m.id}">🔊 ${l.playTr}</button>
      ${m.ack ? '' : `<button class="btn green" data-act="ack" data-id="${m.id}">${l.gotIt}</button>`}
      ${(m.ev ? ['rsvpYes', 'rsvpNo'] : ['qrOk', 'qrCall', 'qrThanks']).map(k => `<button class="btn alt tog" data-act="qr" data-k="${k}" data-to="${esc(m.from)}">${esc(l.au[k])}</button>`).join('')}
      <button class="btn" data-act="reply" data-id="${m.id}">🎤 ${l.reply}</button></div>`
      : steps(m) + `<div class="row"><button class="btn wa tog" data-act="wa" data-id="${m.id}">💬 ${l.wa}</button></div>`}
    <div class="row"><button class="btn red tog" data-act="msgdel" data-id="${m.id}">${l.delMsg}</button></div>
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
    <div>${esc(m.text)}</div>${m.orig ? `<div class="orig">${esc(m.orig)}</div>` : ''}
    <div class="row"><button class="btn alt tog" data-act="memread" data-id="${m.id}">🔊 ${l.readAloud}</button>${m.hasAudio ? `<button class="btn alt tog" data-act="memplay" data-id="${m.id}">▶ ${l.play}</button>` : ''}
    ${mine ? `<button class="btn alt tog" data-act="memedit" data-id="${m.id}">✎ ${l.editBtn}</button><button class="btn alt tog" data-act="memshare" data-id="${m.id}">${m.shared ? l.makePrivate : l.makeShared}</button><button class="btn red tog" data-act="memdel" data-id="${m.id}">${l.del}</button>` : ''}</div></div>`;
}
function renderMems() {
  const l = L();
  const mine = S.memories.filter(m => m.owner === S.me), fam = S.memories.filter(m => m.owner !== S.me && m.shared);
  $('#tab-mems').innerHTML = `<h2>${l.addMem}</h2><div class="card"><textarea class="f" id="mem-text" rows="2" placeholder="${esc(l.memPh)}"></textarea>
    <label><input type="checkbox" id="mem-shared"> ${l.shareFam}</label>
    <div class="row"><button class="btn alt" data-act="dictate" data-v="mem-text">🎤 ${l.dictate}</button><button class="btn" data-act="memadd">${l.saveBtn}</button></div></div><h2>${l.mine}</h2>${mine.map(m => memCard(m, true)).join('') || `<div class="empty">${l.none}</div>`}<h2>${l.fams}</h2>${fam.map(m => memCard(m, false)).join('') || `<div class="empty">${l.none}</div>`}`;
}
function remCard(r) {
  const l = L(), who = r.who && user(r.who), log = r.log || [], tk = log.filter(x => x.s === 'taken').length;
  const rp = r.repeat === 'daily' ? ' · 🔁 ' + l.rDaily : r.repeat === 'weekly' ? ' · 🔁 ' + l.rWeekly : '';
  return `<div class="card"><div style="${r.done ? 'text-decoration:line-through;opacity:.6' : ''}">${r.med ? '💊 ' : ''}${who ? '<b>' + esc(uname(who)) + '</b>: ' : ''}${esc(r.text)}</div>
    <div class="meta">${esc(r.when || '')}${r.dueAt ? ' · ' + new Date(r.dueAt).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' }) : ''}${rp}${tk ? ' · ' + l.takenCount(tk) : ''}</div>
    ${r.ev ? calBtn(r.ev) : ''}
    <div class="row"><button class="btn ${r.done ? 'alt' : 'green'} tog" data-act="remdone" data-id="${r.id}">${r.done ? l.undo : l.done}</button>
    ${r.dueAt && !r.done ? `<button class="btn alt tog" data-act="remsnooze" data-id="${r.id}">⏰ ${l.snooze}</button>` : ''}
    <button class="btn red tog" data-act="remdel" data-id="${r.id}">${l.del}</button></div></div>`;
}
function renderRems() {
  const l = L(), mine = S.reminders.filter(r => r.owner === S.me).sort((a, b) => (a.done - b.done) || (a.dueAt || 9e15) - (b.dueAt || 9e15));
  const sec = (title, f) => { const xs = mine.filter(f); return `<h2>${title}</h2>${xs.map(remCard).join('') || `<div class="empty">${l.none}</div>`}`; };
  const d = new Date(Date.now() + 3600000); d.setMinutes(0, 0, 0); const dv = new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  $('#tab-rems').innerHTML = `<h2>${l.addRem}</h2><div class="card"><input class="f" id="rem-text" placeholder="${esc(l.remPh)}">
    <div class="meta">${l.kind}</div><select class="f" id="rem-kind"><option value="reminder">${l.kRem}</option><option value="med">💊 ${l.kMed}</option><option value="task">${l.kTask}</option></select>
    <div class="meta">${l.when}</div><input class="f" id="rem-when" type="datetime-local" value="${dv}">
    <div class="meta">${l.repeat}</div><select class="f" id="rem-rep"><option value="">${l.rOnce}</option><option value="daily">${l.rDaily}</option><option value="weekly">${l.rWeekly}</option></select>
    <div class="row"><button class="btn alt" data-act="dictate" data-v="rem-text">🎤 ${l.dictate}</button><button class="btn" data-act="remadd">${l.saveBtn}</button></div></div>`
    + sec(l.meds, r => r.kind === 'reminder' && r.med) + sec(l.rems, r => r.kind === 'reminder' && !r.med) + sec(l.comms, r => r.kind === 'commitment') + sec(l.tasks, r => r.kind === 'task');
}
function voiceOptions() {
  const code = S.ui, all = voices().filter(v => v.lang && v.lang.toLowerCase().startsWith(code.slice(0, 2)));
  return `<option value="">${esc(L().auto)}</option>` + all.map(v => `<option value="${esc(v.voiceURI)}"${S.set.voice[code] === v.voiceURI ? ' selected' : ''}>${esc(v.name)}</option>`).join('');
}
function langOptions(sel) { return LANGS.map(x => `<option value="${x.c}"${x.c === sel ? ' selected' : ''}>${x.n}</option>`).join(''); }
function renderFam() {
  const l = L();
  const au = l.au, acct = S.auth ? `<div class="card"><div class="meta">${esc(au.signed)} <b>${esc(S.auth.me)}</b> · ☁️ ${esc(online ? au.cloud : au.offline)}</div><div class="row"><button class="btn alt" data-act="logout">${esc(au.out)}</button></div></div>` : '';
  $('#tab-fam').innerHTML = `${acct}<h2>${l.group}: ${esc(S.group.name)}</h2>
  <div class="card"><div class="meta">${l.code}${S.auth ? '' : ` <span class="badge sim">${l.simB}</span>`}</div><b style="font-size:26px;letter-spacing:2px">${esc(S.group.code)}</b>
    <div class="row"><button class="btn" data-act="invite">📤 ${esc(au.inviteWa)}</button></div></div>
  <h2>${l.members}</h2>
  ${S.users.map(u => { const ph = (u.phone || '').replace(/[^\d+]/g, ''), wa = ph.replace(/\D/g, '');
    return `<div class="card"><b>${esc(uname(u))}</b> · ${esc(urel(u))}<div class="meta">${l.lastOk}: ${u.lastOk ? new Date(u.lastOk).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' }) : l.never}</div>
    <div class="row"><label class="meta" style="margin:0">${l.prefLang}</label>
    <select class="f" data-act="ulang" data-id="${u.id}" style="width:auto">${langOptions(u.lang)}</select></div>
    <input class="f" data-act="uphone" data-id="${u.id}" type="tel" placeholder="${esc(l.phone)}" value="${esc(u.phone || '')}">
    <div class="row">${ph ? `<a class="btn green tog" href="tel:${esc(ph)}">📞 ${l.call}</a><a class="btn wa tog" target="_blank" rel="noopener" href="https://wa.me/${esc(wa)}">💬 ${l.chat}</a>` : ''}
    ${u.id !== S.me ? `<button class="btn red tog" data-act="rmmember" data-id="${u.id}">${l.removeMember}</button>` : ''}</div></div>`; }).join('')}
  <h2>${l.addMember}</h2><div class="card">
    <input class="f" id="nm-name" placeholder="${l.name}"><select class="f" id="nm-rel">${Object.keys(RELS).map(k => `<option value="${k}">${esc(RELS[k][S.ui])}</option>`).join('')}</select>
    <input class="f" id="nm-phone" type="tel" placeholder="${esc(l.phone)}"><select class="f" id="nm-lang">${langOptions('hi')}</select>
    <button class="btn" data-act="addmember">${l.addBtn}</button></div>
  ${S.auth ? '' : `<h2>${l.newGroup}</h2><div class="card"><input class="f" id="g-name" placeholder="${l.groupName}"><button class="btn" data-act="newgroup">${l.create}</button></div>
  <h2>${l.joinGroup}</h2><div class="card"><input class="f" id="g-code" placeholder="${l.code}"><button class="btn" data-act="joingroup">${l.joinBtn}</button></div>`}
  <h2>${l.settings}</h2><div class="card">
    <div class="meta">${l.textSize}</div><div class="seg">${l.sizes.map((x, i) => `<button data-act="scale" data-v="${[1, 1.25, 1.5][i]}" class="${S.set.scale === [1, 1.25, 1.5][i] ? 'on' : ''}">${esc(x)}</button>`).join('')}</div>
    <div class="meta">${l.voiceSpeed}: ${S.set.rate.toFixed(2)}×</div><input type="range" class="rng" id="rate" min="0.7" max="1.3" step="0.05" value="${S.set.rate}">
    <label><input type="checkbox" id="natural" ${S.set.natural ? 'checked' : ''}> ${l.natural}</label>
    <div class="meta" style="margin-top:12px">${l.voiceFor} (${lang(S.ui).n})</div><select class="f" id="voicesel">${voiceOptions()}</select>
    <div class="row"><button class="btn alt" data-act="testvoice">🔊 ${l.tryVoice}</button><button class="btn alt" data-act="vcheck">🩺 ${l.checkVoices}</button></div><div id="vc"></div>
    <label style="display:block;margin-top:12px"><input type="checkbox" id="keepvoice" ${S.set.keepVoice ? 'checked' : ''}> ${l.keepVoice}</label>
    <label style="display:block;margin-top:8px"><input type="checkbox" id="simplemode" ${S.set.simple ? 'checked' : ''}> ${esc(au.simple)}</label>
    <label style="display:block;margin-top:8px"><input type="checkbox" id="autoread" ${S.set.autoRead !== false ? 'checked' : ''}> ${esc(au.autoRead)}</label></div>
  <div class="row"><button class="btn" data-act="backup">☁️ ${esc(au.backup)}</button><label class="btn alt" style="cursor:pointer">⬆ ${esc(au.restore)}<input type="file" id="restorefile" accept="application/json" hidden></label></div>
  <div class="row"><button class="btn alt" data-act="export">⬇ ${l.exportData}</button><button class="btn red" data-act="wipe">${l.wipe}</button></div>`;
}
function renderAbout() {
  const l = L();
  const rows = [
    ['Speech to text in 11 Indian languages', 1, 'Browser Web Speech API (Chrome/Edge/Android). Needs internet. Accuracy varies by language and accent.'],
    ['Spoken replies in all 11 languages', 1, 'Neural voices from our own server route (/api/tts) for every language except Punjabi, then Google\'s online voice, then a phone voice only if the phone has one for that exact language. It never reads a language in a different language\'s voice. Use Family > Check voices to see what works on this phone.'],
    ['Several instructions at once ("tell daughter to call me at 9 and tell son to bring medicines")', 1, 'Split into separate actions, confirmed once, then sent to each person in their own language.'],
    ['Emergency alert and "I am fine today" check-in', 1, 'Built-in wording in all 11 languages, so it works even when online translation is down. SOS also carries a map link when the phone allows location. Delivered to the other phones through the server.'],
    ['Add / edit / delete memories, reminders, medicines, tasks; remove members; delete messages', 1, 'Forms in each tab, with dictation. Medicine reminders repeat daily or weekly and, if not confirmed in 30 minutes, the family is told (real message through the server).'],
    ['Call and WhatsApp a relative', 1, 'Add a phone number on the Family tab; the buttons open the phone dialer and WhatsApp.'],
    ['Record & keep original voice (messages and memories)', 1, 'MediaRecorder; stored on this device. May not work alongside speech on some phones.'],
    ['Understanding (send / everyone / remember / forget / remind / promises / tasks / ask / digest / SOS)', 1, 'Rule-based phrases in English and Hindi. Other languages are translated to English first, then understood. Not an AI model.'],
    ['Translation between all 11 languages', 1, 'Live via public translation services; falls back to a few labelled demo phrases, then says "NOT translated".'],
    ['Memory save, search, voice delete, private/shared, export, delete', 1, 'Stored in this browser (localStorage).'],
    ['Reminders, promise tracking and tasks', 1, 'Spoken alarm fires while the app is open. No background push.'],
    ['Message status: sent / delivered / heard / acknowledged', 1, 'Real state changes in the app when the receiver acts.'],
    ['Send a message on WhatsApp / share an invite', 1, 'Uses the phone\'s own WhatsApp/share sheet, so a real relative can receive it.'],
    ['Installable app (PWA) with offline shell', 1, 'Add to Home Screen from the browser menu.'],
    ['Real accounts, login and family groups', 1, 'Register with a username and password (hashed with scrypt, signed 30-day login). Create a family or join with its code. Demo family: savitri, rohan, meera, arjun, password demo123.'],
    ['Messages, SOS, check-ins, shared memories and medicine status between different phones', 1, 'Synced through our server every few seconds. New messages are read aloud automatically and show a notification when the app is in the background tab. Private memories never leave their owner.'],
    ['Family today strip', 1, 'Shows who checked in today and whether medicines were taken or missed, so nobody has to ask.'],
    ['Backup to Google Drive', 1, 'Uses the phone share sheet (pick Drive) to save a backup file, and restores it later. No Google login or key inside the app.'],
    ['Understands natural speech (Groq AI) in 11 languages', 1, 'One sentence can carry several instructions to different people. It sends one message per person, creates calendar events with invites, medicine schedules, reminders, tasks and memories. Without the AI key the app falls back to built-in phrase rules.'],
    ['Calendar invites and RSVP', 1, 'Events are saved as reminders and sent to the family with an Add to Google Calendar button. Invitees answer coming or not coming in one tap.'],
    ['One-tap replies, nudge, my day, share location', 1, 'Quick answers in the receiver\'s language; a bell to ask someone to check in; a spoken summary of the day; a map link to the whole family. Ask by voice: has Dadi taken her medicine?'],
    ['Simple mode and install', 1, 'Fewer tabs and bigger buttons for older users; install to the home screen from the browser.'],
    ['Push notifications when the app is fully closed, SMS', 0, 'Not built: needs paid or key-based services. Open the app (or keep it in a tab) to receive. The WhatsApp button covers urgent cases.'],
    ['Voice messages as audio between phones', 0, 'Text and translated text are delivered. The optional original-voice recording stays on the sender\'s phone.']
  ];
  $('#tab-about').innerHTML = `<h2>${l.aboutTitle}</h2><table>${rows.map(r => `<tr><td><span class="badge ${r[1] ? 'real' : 'sim'}">${r[1] ? l.real : l.simB}</span></td><td><b>${r[0]}</b><br><small>${r[2]}</small></td></tr>`).join('')}</table>`;
}
function renderHome() {
  const l = L();
  if (!$('#reply').textContent) $('#reply').textContent = l.hello(uname(me()));
  $('#mic-label').textContent = listening ? (micPaused ? l.paused : l.listenStop) : l.speak;
  $('#fstrip').innerHTML = strip();
  $('#quick').innerHTML = `<button class="btn alt" data-act="myday">🌅 ${esc(l.au.myDay)}</button><button class="btn alt" data-act="shareloc">📍 ${esc(l.au.shareLoc)}</button>${deferredInstall ? `<button class="btn alt" data-act="install">⬇ ${esc(l.au.install)}</button>` : ''}`;
  $('#t-type').textContent = l.type; $('#t-go').textContent = l.go; $('#sos').textContent = l.sosBtn; $('#imok').textContent = l.imOk;
  $('#examples').innerHTML = l.ex.map(e => `<button data-ex="${esc(e)}">“${esc(e)}”</button>`).join('');
}
const nameTried = {};
async function ensureNames() {                       // show each member's name in the reader's script (Himank -> हिमांक)
  const lang = S.ui; let changed = false;
  for (const u of S.users) {
    const latin = u.name.en && /[A-Za-z]/.test(u.name.en), have = u.name[lang] && !(lang !== 'en' && latin && /^[\x00-\x7F\s]+$/.test(u.name[lang]));   // older members had the Latin spelling copied into every language
    const key = u.id + '>' + lang; if (have || nameTried[key]) continue; nameTried[key] = 1;
    const src = latin ? 'en' : Object.keys(u.name)[0]; if (src === lang) continue;
    try { const j = await fetchJSON('/api/translate?mode=name&from=' + src + '&to=' + lang + '&text=' + encodeURIComponent(u.name[src])); if (j && j.text) { u.name[lang] = j.text.trim(); (u.names = u.names || []).push(j.text.trim().toLowerCase()); changed = true; } } catch (e) { /* keep the original spelling */ }
  }
  if (changed) { save(); render(); }
}
function render() {
  scrub();
  const l = L();
  document.documentElement.lang = S.ui; document.documentElement.style.fontSize = (16 * S.set.scale) + 'px';
  document.documentElement.dataset.simple = S.set.simple ? '1' : '';
  document.documentElement.dataset.theme = S.set.theme; const tc = document.querySelector('meta[name=theme-color]'); if (tc) tc.content = S.set.theme === 'light' ? '#f4f3ee' : '#0d0e11';
  $('#themebtn').textContent = S.set.theme === 'light' ? '🌙' : '☀️'; $('#themebtn').title = l.themeSw;
  $('#langname').textContent = lang(S.ui).n;
  $('#who').hidden = !!S.auth;                 // a logged-in phone is one person; switching profile = log out and in
  $('#who').innerHTML = S.auth ? '' : S.users.map(u => `<button data-who="${u.id}" class="${u.id === S.me ? 'on' : ''}">${esc(uname(u))}<small>${esc(urel(u))}</small></button>`).join('');
  const icons = { home: '🎤', msgs: '✉️', mems: '🧠', rems: '✅', fam: '👪', about: 'ℹ️' };
  const unread = S.messages.filter(m => m.to === S.me && !m.heard).length;
  document.querySelectorAll('#nav button').forEach(b => {
    const k = b.dataset.tab; b.classList.toggle('on', k === tab);
    b.innerHTML = `<i>${icons[k]}</i>${esc(l.tabs[k])}${k === 'msgs' && unread ? ' (' + unread + ')' : ''}`;
  });
  document.querySelectorAll('.tab').forEach(s => s.hidden = s.id !== 'tab-' + tab);
  renderHome(); ensureNames();
  if (tab === 'msgs') renderMsgs(); if (tab === 'mems') renderMems(); if (tab === 'rems') renderRems(); if (tab === 'fam') renderFam(); if (tab === 'about') renderAbout();
}
function openLang() {
  $('#langtitle').textContent = L().chooseLang;
  $('#langgrid').innerHTML = LANGS.map(x => `<button data-setlang="${x.c}" class="${x.c === S.ui ? 'on' : ''}">${x.n}</button>`).join('');
  $('#langmodal').hidden = false;
}
function setLang(c) {
  S.ui = c; if (me()) me().lang = c; S.pending = null; S.replyTarget = null; save(); $('#reply').textContent = ''; $('#heard').textContent = '';
  $('#langmodal').hidden = true; render(); loadOverlay(c);
  if (!$('#auth').hidden) authForm($('#a-name') ? 'register' : 'login');
}
async function retranslate(m) { const r = await translate(m.text, m.lang, user(m.to).lang); m.tr = r.text; m.trSrc = r.src; save(); }

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('button,[data-ex]'); if (!t) return;
  if (t.id === 'langbtn') return openLang();
  if (t.id === 'langclose') return $('#langmodal').hidden = true;
  if (t.dataset.setlang) return setLang(t.dataset.setlang);
  if (t.id === 'pausebtn') return togglePause();
  if (t.id === 'themebtn') { S.set.theme = S.set.theme === 'light' ? 'dark' : 'light'; save(); return render(); }
  if (t.id === 'sos') return askSOS();
  if (t.id === 'imok') return imOk();
  if (t.dataset.who) { S.me = t.dataset.who; if (S.auth) { S.auth.as = S.me; S.sync.since = 0; firstPull = true; announced = new Set(); syncNow(); } S.ui = me().lang; S.pending = null; S.replyTarget = null; save(); $('#reply').textContent = ''; $('#heard').textContent = ''; render(); loadOverlay(S.ui); if (tab === 'home') speak(L().hello(uname(me()))); return; }
  if (t.dataset.tab) return setTab(t.dataset.tab);
  if (t.dataset.ex !== undefined) { lastAudioPromise = null; return handle(t.dataset.ex); }
  if (t.id === 'mic' || t.closest('#mic')) return toggleMic();
  const id = t.dataset.id, act = t.dataset.act; if (!act) return;
  const m = S.messages.find(x => x.id === id), mem = S.memories.find(x => x.id === id);
  if (act === 'orig' && m) { if (!m.heard) m.heard = nowTs(); save(); renderMsgs(); stopSpeech(); const a = getAudio(m.id); if (a) new Audio(a).play(); else speak(m.orig || m.text, m.lang); }
  if (act === 'retr' && m) retranslate(m).then(renderMsgs);
  if (act === 'tr' && m) {
    if (!m.heard) m.heard = nowTs(); save();
    (m.trSrc === 'sim-miss' ? retranslate(m) : Promise.resolve()).then(() => { renderMsgs(); if (m.trSrc === 'sim-miss') { toast(L().trFail); speak(m.text, m.lang); } else speak(m.tr, me().lang); });
  }
  if (act === 'ack' && m) { if (!m.heard) m.heard = nowTs(); m.ack = nowTs(); save(); render(); toast('✓'); }
  if (act === 'reply' && m) { S.replyTarget = m.from; save(); setTab('home'); say(L().replyingTo(uname(user(m.from)))); }
  if (act === 'wa' && m) { const txt = (uname(me(), 'en') + ': ' + (m.orig || m.text) + (m.tr && m.tr !== m.text ? '\n\n' + m.tr : '')); window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank'); }
  if (act === 'memread' && mem) speak(mem.text, mem.lang || S.ui);
  if (act === 'memplay' && mem) { stopSpeech(); const a = getAudio('mem_' + mem.id); if (a) new Audio(a).play(); }
  if (act === 'memshare' && mem) { mem.shared = !mem.shared; save(); renderMems(); }
  if (act === 'memdel' && mem) { S.memories = S.memories.filter(y => y.id !== id); save(); renderMems(); }
  if (act === 'msgdel' && m) { S.messages = S.messages.filter(y => y.id !== id); try { localStorage.removeItem('apno_a_' + id); } catch (e) {} save(); render(); }
  if (act === 'memadd') { const v = $('#mem-text').value.trim(); if (!v) return toast(L().fillText); S.memories.push({ id: rid(), owner: S.me, text: v, lang: S.ui, shared: $('#mem-shared').checked, t: nowTs() }); save(); renderMems(); toast('✓'); }
  if (act === 'memedit' && mem) { const v = window.prompt(L().editAsk, mem.text); if (v && v.trim()) { mem.text = v.trim(); mem.orig = null; save(); renderMems(); } }
  if (act === 'dictate') dictate(t.dataset.v);
  if (act === 'remadd') {
    const v = $('#rem-text').value.trim(); if (!v) return toast(L().fillText);
    const k = $('#rem-kind').value, w = $('#rem-when').value, dueAt = w ? new Date(w).getTime() : null;
    S.reminders.push({ id: rid(), owner: S.me, kind: k === 'task' ? 'task' : 'reminder', med: k === 'med', text: v, when: '', dueAt: k === 'task' ? null : dueAt, repeat: $('#rem-rep').value, done: false, fired: false, log: [], t: nowTs() });
    save(); renderRems(); toast('✓');
  }
  if (act === 'remsnooze') { const x = S.reminders.find(y => y.id === id); if (x) { x.dueAt = nowTs() + 600000; x.fired = false; x.awaiting = null; save(); renderRems(); toast('⏰ +10'); } }
  if (act === 'rmmember') { const u = user(id); if (u && u.id !== S.me) { S.users = S.users.filter(y => y.id !== id); S.messages = S.messages.filter(y => y.from !== id && y.to !== id); save(); render(); } }
  if (act === 'imok') imOk();
  if (act === 'medtaken' || act === 'medsnooze') { medAnswer(id, act === 'medtaken'); }
  if (act === 'myday') return myDay();
  if (act === 'shareloc') return shareLocation();
  if (act === 'nudge') return quickMsg(id, 'nudgeText');
  if (act === 'qr') return quickMsg(t.dataset.to, t.dataset.k);
  if (act === 'install' && deferredInstall) { deferredInstall.prompt(); deferredInstall = null; return render(); }
  if (act === 'evadd') { const mm = S.messages.find(y => y.id === id); if (mm && mm.ev && !S.reminders.some(r => r.ev && r.ev.start === mm.ev.start && r.text === mm.ev.title && r.owner === S.me)) { S.reminders.push({ id: rid(), owner: S.me, kind: 'reminder', text: mm.ev.title, when: fmtWhen(mm.ev.start), dueAt: Math.max(nowTs() + 5000, mm.ev.start - 15 * 60000), ev: mm.ev, done: false, fired: false, t: nowTs() }); save(); } toast(L().evAdded); return; }
  if (act === 'remdone') { const x = S.reminders.find(y => y.id === id); x.done = !x.done; save(); renderRems(); }
  if (act === 'remdel') { S.reminders = S.reminders.filter(y => y.id !== id); save(); renderRems(); }
  if (act === 'scale') { S.set.scale = +t.dataset.v; save(); render(); }
  if (act === 'testvoice') speak(SAMPLE[S.ui], S.ui);
  if (act === 'vcheck') voiceCheck();
  if (act === 'sample') speak(SAMPLE[t.dataset.v], t.dataset.v);
  if (act === 'logout') { logout(); showAuth('login'); render(); return; }
  if (act === 'backup') return backup();
  if (act === 'invite') {
    const text = `Join our family on APNO KI AAWAAZ. Open ${location.origin} , tap "Create account" > "Join with a family code" and enter ${S.group.code}`;
    if (navigator.share) navigator.share({ title: 'APNO KI AAWAAZ', text }).catch(() => {}); else window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  }
  if (act === 'addmember') {
    const n = $('#nm-name').value.trim(), k = $('#nm-rel').value; if (!n) return;
    const u = { id: rid(), name: {}, rel: {}, relKey: k, lang: $('#nm-lang').value, phone: $('#nm-phone').value.trim(), names: [n.toLowerCase()], managed: true };
    if (/[A-Za-z]/.test(n)) u.name.en = n; else u.name[S.ui] = n;   // a name typed in Latin letters is transliterated for each reader later
    fixUser(u); S.users.push(u); save(); render(); toast(L().invited(n)); ensureNames();
  }
  if (act === 'newgroup') { const n = $('#g-name').value.trim(); if (!n) return; S.group = { name: n, code: n.slice(0, 6).toUpperCase().replace(/\s/g, '') + '-' + Math.floor(1000 + Math.random() * 9000) }; save(); render(); }
  if (act === 'joingroup') { const c = $('#g-code').value.trim(); if (!c) return; S.group = { name: c.split('-')[0], code: c.toUpperCase() }; save(); render(); toast(L().joined(S.group.name)); }
  if (act === 'export') {
    const data = JSON.stringify({ exportedAt: new Date().toISOString(), user: me().id, memories: S.memories.filter(x => x.owner === S.me), reminders: S.reminders.filter(x => x.owner === S.me), messages: S.messages.filter(x => x.from === S.me || x.to === S.me) }, null, 2);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = 'apno-ki-aawaaz-my-data.json'; a.click();
  }
  if (act === 'wipe') {
    S.memories = S.memories.filter(x => x.owner !== S.me); S.reminders = S.reminders.filter(x => x.owner !== S.me);
    S.messages = S.messages.filter(x => x.from !== S.me && x.to !== S.me); save(); render(); toast(L().wiped);
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset && t.dataset.act === 'uphone') { user(t.dataset.id).phone = t.value.trim(); save(); renderFam(); }
  if (t.dataset && t.dataset.act === 'ulang') { user(t.dataset.id).lang = t.value; if (t.dataset.id === S.me) { S.ui = t.value; loadOverlay(t.value); } save(); render(); }
  if (t.id === 'keepvoice') { S.set.keepVoice = t.checked; save(); }
  if (t.id === 'natural') { S.set.natural = t.checked; save(); }
  if (t.id === 'voicesel') { if (t.value) S.set.voice[S.ui] = t.value; else delete S.set.voice[S.ui]; save(); }
  if (t.id === 'rate') { S.set.rate = +t.value; save(); }
});
$('#typeform').addEventListener('submit', e => { e.preventDefault(); const v = $('#typeinput').value; $('#typeinput').value = ''; $('#heard').textContent = '“' + v + '”'; lastAudioPromise = null; handle(v); });

function dictate(fieldId) {
  const f = $('#' + fieldId); if (!f) return;
  if (!SR) return toast(L().noSpeech);
  const r = new SR(); r.lang = lang(S.ui).sr; r.interimResults = false; toast(L().listenNow);
  r.onresult = e => { f.value = (f.value ? f.value + ' ' : '') + e.results[0][0].transcript; };
  r.onerror = () => toast(L().micDenied);
  try { r.start(); } catch (e) {}
}
function medAnswer(id, taken) {
  const r = S.reminders.find(x => x.id === id); if (!r) return;
  if (taken) { (r.log = r.log || []).push({ s: 'taken', t: nowTs() }); r.awaiting = null; if (!r.repeat) r.done = true; }
  else { r.dueAt = nowTs() + 600000; r.fired = false; r.awaiting = null; }
  save(); $('#reply').textContent = ''; render();
}
function advance(r) {                                // recurring reminders roll forward to the next future slot
  const step = r.repeat === 'weekly' ? 7 * 864e5 : 864e5;
  while (r.dueAt <= nowTs()) r.dueAt += step;
  r.fired = false;
}
async function alertFamilyMissed(r) {
  const owner = user(r.owner); if (!owner) return;
  for (const to of S.users.filter(u => u.id !== owner.id)) {
    const body = T.en.medAlert(uname(owner, 'en'), r.text), tr = await translate(body, 'en', to.lang);
    S.messages.push({ id: rid(), from: owner.id, to: to.id, lang: 'en', text: body, orig: null, tr: tr.text, trSrc: tr.src, hasAudio: false, urgent: true, t: nowTs(), delivered: DL(), heard: null, ack: null });
  }
  save(); if (tab === 'msgs') renderMsgs(); render();
}
/* reminder / medicine / promise alarms (while the app is open) */
setInterval(() => {
  S.reminders.forEach(r => {
    if (r.done) return;
    if (!r.fired && r.dueAt && r.dueAt <= nowTs() && r.owner === S.me) {
      r.fired = true; r.awaiting = r.med ? nowTs() : null;
      const m = r.kind === 'commitment' ? (r.who && user(r.who) ? uname(user(r.who)) + ': ' : '') + r.text : r.med ? L().medDue(r.text) : L().remNow(r.text);
      if (r.repeat) { const keep = r.awaiting; advance(r); r.fired = false; r.nextOf = r.dueAt; r.awaiting = keep; }
      save(); toast('⏰ ' + m); if (needsTr(S.ui)) translate(m, 'en', S.ui).then(x => speak(x.src === 'live' ? x.text : m, x.src === 'live' ? S.ui : 'en')); else speak(m, S.ui);
      if (r.med) { $('#reply').innerHTML = esc(m) + '<div class="row"><button class="btn green" data-act="medtaken" data-id="' + r.id + '">' + esc(L().taken) + '</button><button class="btn alt" data-act="medsnooze" data-id="' + r.id + '">' + esc(L().snooze) + '</button></div>'; }
      if (tab === 'rems') renderRems();
    }
    if (r.med && r.awaiting && nowTs() - r.awaiting > 30 * 60000) {   // not confirmed within 30 minutes: tell the family
      (r.log = r.log || []).push({ s: 'missed', t: nowTs() }); r.awaiting = null; save(); alertFamilyMissed(r);
    }
  });
}, 4000);

/* ---------- accounts + family sync (real server: /api/v1) ---------- */
const COLLS = ['users', 'messages', 'reminders', 'memories'];
const fp = it => JSON.stringify(it, (k, v) => k[0] === '_' ? undefined : v);
let deferredInstall = null; window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; if (typeof render === 'function') try { render(); } catch (x) {} });
let syncing = false, syncTimer = null, again = false, firstPull = true, announced = new Set(), online = true;
async function api(op, body) {
  const r = await fetch('/api/v1?op=' + op, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  let j = {}; try { j = await r.json(); } catch (e) {}
  if (!r.ok) { const e = new Error(j.error || 'error'); e.status = r.status; throw e; }
  return j;
}
function schedSync() { clearTimeout(syncTimer); syncTimer = setTimeout(syncNow, 500); }
function setDot() { const sw = $('#switchbtn'); if (sw) sw.hidden = !S.auth; const d = $('#syncdot'); if (!d) return; d.hidden = !S.auth; d.textContent = online ? '☁️' : '📴'; d.title = online ? L().au.cloud : L().au.offline; d.className = 'iconbtn syncdot' + (online ? '' : ' off'); }
function scrub() {                                    // a logged-in phone only ever holds its own person's data (drops leftovers from older versions)
  if (!S.auth) return;
  const me_ = S.me, st = S.sync && S.sync.snap || {};
  const keep = { messages: m => m.from === me_ || m.to === me_, memories: m => m.owner === me_ || m.shared, reminders: r => r.owner === me_ || r.med };
  for (const c in keep) { const before = S[c].length; S[c] = S[c].filter(x => { const k = keep[c](x); if (!k) delete st[c + ':' + x.id]; return k; }); if (S[c].length !== before) persist(); }
}
async function syncNow() {
  if (!S.auth) return;
  scrub();
  if (syncing) { again = true; return; }
  syncing = true;
  try {
    const st = S.sync = S.sync || { snap: {}, since: 0 }, now = nowTs(), ch = {}, del = {}, pend = {}, pdel = [];
    for (const c of COLLS) {
      ch[c] = []; del[c] = []; const seen = new Set();
      for (const it of S[c]) { seen.add(it.id); const f = fp(it); if (st.snap[c + ':' + it.id] !== f) { it._u = now; ch[c].push(it); pend[c + ':' + it.id] = f; } }
      for (const k of Object.keys(st.snap)) if (k.startsWith(c + ':') && !seen.has(k.slice(c.length + 1))) { del[c].push(k.slice(c.length + 1)); pdel.push(k); }
    }
    const res = await api('sync', { token: S.auth.token, as: S.auth.demo ? S.auth.as : undefined, since: st.since, changes: ch, deleted: del });
    online = true; Object.assign(st.snap, pend); pdel.forEach(k => delete st.snap[k]);   // only now are these changes counted as sent
    if (res.seq < st.since) { st.since = 0; st.snap = {}; syncing = false; return syncNow(); }   // server was reset: upload our copy again
    let changed = false;
    for (const c of COLLS) for (const it of res.items[c]) {
      const k = c + ':' + it.id, idx = S[c].findIndex(x => x.id === it.id), cur = idx >= 0 ? S[c][idx] : null;
      if (cur && st.snap[k] !== undefined && fp(cur) !== st.snap[k]) continue;   // edited on this phone while the request was running; it goes out next round
      if (it._del) { if (cur) { S[c].splice(idx, 1); changed = true; } delete st.snap[k]; continue; }
      const o = Object.assign({}, it); if (c === 'users') fixUser(o);
      if (c === 'messages' && o.to === S.me && !o.delivered) o.delivered = nowTs();
      if (idx >= 0) { if (fp(cur) === fp(o)) { cur._u = o._u; continue; } S[c][idx] = o; } else S[c].push(o);
      st.snap[k] = fp(o); changed = true;
      if (c === 'messages' && o.to === S.me && !announced.has(o.id)) { announced.add(o.id); if (!firstPull && !o.heard) incoming(o); }
    }
    st.since = res.seq; firstPull = false; S.group = res.family || S.group;
    persist(); if (changed) { render(); }
  } catch (e) {
    if (e.status === 401 && S.auth) { logout(); showAuth('login', e.message); } else online = false;
  }
  syncing = false; setDot();
  if (again) { again = false; schedSync(); }
}
function incoming(m) {                                // a new message arrived from another phone
  const from = user(m.from), nm = from ? uname(from, me().lang) : '', body = m.tr && m.lang !== me().lang ? m.tr : m.text;
  toast((m.urgent ? '🆘 ' : '✉️ ') + nm + ': ' + body);
  try { if (m.urgent && navigator.vibrate) navigator.vibrate([300, 150, 300, 150, 300]); } catch (e) {}
  try { if (document.hidden && 'Notification' in window && Notification.permission === 'granted') new Notification(nm, { body, icon: 'icon-192.png', tag: m.id }); } catch (e) {}
  if (S.set.autoRead !== false && !listening) { m.heard = nowTs(); speak((m.urgent ? '' : '') + nm + ': ' + body, me().lang); }
  save();
}
async function enter(res) {
  S.guest = false; S.me = res.me; S.group = res.family;
  S.auth = { token: res.token, me: res.me, as: res.me, demo: !!res.demo };
  S.users = [{ id: res.me, name: { en: res.me }, rel: { en: 'Family' }, lang: S.ui, names: [res.me] }]; S.messages = []; S.reminders = []; S.memories = [];
  S.sync = { snap: { ['users:' + res.me]: fp(S.users[0]) }, since: 0 }; firstPull = true; announced = new Set(); S.pending = null; S.replyTarget = null;   // the placeholder must never overwrite the real record
  await syncNow();
  const m = me(); if (m && m.lang) S.ui = m.lang;
  persist(); $('#auth').hidden = true; $('#reply').textContent = ''; render(); loadOverlay(S.ui);
  try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); } catch (e) {}
  await myDay();
}
function logout() {
  const set = S.set, ui = S.ui; S = seed(); S.set = set; S.ui = ui; persist(); firstPull = true; announced = new Set(); setDot();
}
function authForm(mode, msg) {
  const a = L().au, h = x => esc(x);
  const demo = ['savitri', 'rohan', 'meera', 'arjun'].map(id => { const u = SEED_USERS.find(x => x.id === id); return `<button class="btn alt" data-auth="demo" data-u="${id}">${h(u.name.en)}<small> ${h(u.rel.en)}</small></button>`; }).join('');
  const reg = mode === 'register';
  $('#auth').innerHTML = `<div class="authbox"><div class="authtop"><div class="brand big">APNO KI <b>AAWAAZ</b></div><button class="langbtn" data-auth="lang" aria-label="Choose language">🌐 ${h(lang(S.ui).n)}</button></div><p class="meta">${h(a.sub)}</p>
    <div class="seg authtabs"><button data-auth="switch" data-v="login" class="${reg ? '' : 'on'}">${h(a.login)}</button><button data-auth="switch" data-v="register" class="${reg ? 'on' : ''}">${h(a.reg)}</button></div>
    <div class="authmsg" id="authmsg" aria-live="polite">${h(msg || '')}</div>
    ${reg ? `<input class="f" id="a-name" autocomplete="name" placeholder="${h(a.name)}">` : ''}
    <input class="f" id="a-user" autocomplete="username" autocapitalize="none" placeholder="${h(a.user)}">
    <input class="f" id="a-pass" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" placeholder="${h(a.pass)}">
    ${reg ? `<div class="meta">${h(a.lang)}</div><select class="f" id="a-lang">${langOptions(S.ui)}</select>
      <div class="meta">${h(a.rel)}</div><select class="f" id="a-rel">${Object.keys(RELS).map(k => `<option value="${k}">${h(RELS[k][S.ui])}</option>`).join('')}</select>
      <div class="seg"><button data-auth="fam" data-v="new" class="on" id="a-fnew">${h(a.famNew)}</button><button data-auth="fam" data-v="join" id="a-fjoin">${h(a.famJoin)}</button></div>
      <input class="f" id="a-fname" placeholder="${h(a.famName)}"><input class="f" id="a-code" placeholder="${h(a.code)}" hidden>
      <input class="f" id="a-phone" type="tel" placeholder="${h(a.phone)}">` : ''}
    <button class="btn" data-auth="${reg ? 'register' : 'login'}">${h(reg ? a.reg : a.login)}</button>
    ${reg ? '' : `<h3>${h(a.demoH)}</h3><div class="demorow">${demo}</div><div class="meta">${h(a.demoN)}</div>`}
    <button class="linkbtn" data-auth="guest">${h(a.guest)}</button></div>`;
}
function showAuth(mode, msg) { authForm(mode || 'login', msg); $('#auth').hidden = false; }
async function authAct(t) {
  const a = L().au, v = id => ($('#' + id) ? $('#' + id).value.trim() : '');
  const k = t.dataset.auth;
  if (k === 'switch') return authForm(t.dataset.v);
  if (k === 'lang') return openLang();
  if (k === 'logout') { logout(); showAuth('login'); render(); return; }
  if (k === 'guest') { S.guest = true; persist(); $('#auth').hidden = true; return render(); }
  if (k === 'fam') { const j = t.dataset.v === 'join'; $('#a-fnew').classList.toggle('on', !j); $('#a-fjoin').classList.toggle('on', j); $('#a-fname').hidden = j; $('#a-code').hidden = !j; return; }
  const msg = x => { $('#authmsg').textContent = x; };
  msg(a.wait);
  try {
    let res;
    if (k === 'demo') res = await api('login', { username: t.dataset.u, password: 'demo123' });
    else if (k === 'login') res = await api('login', { username: v('a-user'), password: $('#a-pass').value });
    else res = await api('register', { username: v('a-user'), password: $('#a-pass').value, name: v('a-name'), lang: v('a-lang'), relKey: v('a-rel'), rel: RELS[v('a-rel')] && RELS[v('a-rel')].en, phone: v('a-phone'), familyName: v('a-fname'), join: !$('#a-code').hidden ? v('a-code') : '' });
    await enter(res);
  } catch (e) { msg(e.status ? e.message : (e instanceof TypeError && /fetch|network/i.test(e.message) ? (S.ui === 'hi' ? 'सर्वर तक नहीं पहुँचे। इंटरनेट देखिए।' : 'Cannot reach the server. Check the internet.') : 'Error: ' + e.message)); console.error(e); }
}
/* what the family can see at a glance */
function wellbeing() {
  const day = new Date(); day.setHours(0, 0, 0, 0); const d0 = day.getTime();
  return S.users.filter(u => u.id !== S.me).map(u => {
    const meds = S.reminders.filter(r => r.med && r.owner === u.id), logs = meds.flatMap(r => (r.log || []).filter(x => x.t >= d0));
    return { u, ok: u.lastOk && u.lastOk >= d0 ? u.lastOk : null, taken: logs.filter(x => x.s === 'taken').length, missed: logs.filter(x => x.s === 'missed').length, hasMeds: meds.length > 0, late: new Date().getHours() >= 10 };
  });
}
function statusFor(who) {
  const l = L(), w = wellbeing().filter(x => !who || x.u.id === who);
  if (!w.length) return l.noOthers;
  return w.map(x => l.statLine(uname(x.u), x.ok ? new Date(x.ok).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '', x.taken, x.missed, x.hasMeds)).join(' ');
}
async function myDay() {
  const l = L(), d0 = new Date(); d0.setHours(23, 59, 59, 999);
  const inbox = S.messages.filter(m => m.to === S.me && !m.heard).length;
  const due = S.reminders.filter(r => r.owner === S.me && !r.done && r.kind === 'reminder' && r.dueAt && r.dueAt <= d0.getTime()).sort((a, b) => a.dueAt - b.dueAt);
  const tasks = S.reminders.filter(r => r.owner === S.me && !r.done && r.kind === 'task').length;
  const list = due.slice(0, 5).map(r => (r.med ? '💊 ' : '') + r.text + ' ' + new Date(r.dueAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })).join(', ');
  const others = wellbeing(); const quiet = others.filter(x => !x.ok && x.late).map(x => uname(x.u));
  const fam = quiet.length ? (S.ui === 'hi' ? quiet.join(', ') + ' ने आज हाल नहीं बताया।' : quiet.join(', ') + ' has not checked in today.') : '';
  return say([l.dayHi(uname(me())), l.dayMsg(inbox), l.dayRem(due.length, list), l.dayTask(tasks), fam].filter(Boolean).join(' '));
}
async function shareLocation() {
  const l = L(), loc = await whereAmI(); if (!loc) return say(l.locFail);
  for (const to of S.users.filter(u => u.id !== S.me)) { const tr = await translate(l.au.locText, S.ui, to.lang); S.messages.push({ id: rid(), from: S.me, to: to.id, lang: S.ui, text: l.au.locText + ' ' + loc, orig: null, tr: tr.text + ' ' + loc, trSrc: tr.src, hasAudio: false, urgent: false, t: nowTs(), delivered: DL(), heard: null, ack: null }); }
  save(); render(); toast(sentToast('👪')); return say(l.au.locSent);
}
async function quickMsg(toId, key, extra) {            // one-tap reply or nudge, written in each person's language
  const l = L(), to = user(toId); if (!to) return;
  const en = { qrOk: 'OK, got it', qrCall: 'I will call you', qrThanks: 'Thank you', qrYes: 'Yes', qrNo: 'No', rsvpYes: 'I am coming', rsvpNo: 'I cannot come', nudgeText: 'Please tap “I am fine today” when you can.' }[key];
  const mine = l.au[key].replace(/^[^\p{L}\p{N}]+/u, '').trim(), ico = (l.au[key].match(/^[^\p{L}\p{N}]+/u) || [''])[0].trim();
  const tr = await translate(en, 'en', to.lang), body = (ico ? ico + ' ' : '') + (extra || '');
  S.messages.push({ id: rid(), from: S.me, to: to.id, lang: S.ui, text: body + mine, orig: null, tr: body + tr.text, trSrc: tr.src, hasAudio: false, urgent: false, t: nowTs(), delivered: DL(), heard: null, ack: null });
  save(); render(); toast(sentToast(uname(to)));
}
function strip() {
  const w = wellbeing(); if (!w.length) return '';
  return `<div class="meta">${esc(L().au.famToday)}</div><div class="fchips">` + w.map(x => {
    const bad = x.missed || (!x.ok && x.late), cls = bad ? 'bad' : x.ok ? 'good' : '';
    return `<span class="fchip ${cls}"><b>${esc(uname(x.u))}</b> ${x.ok ? '✅ ' + ago(x.ok) : x.late ? '⚠️' : '·'}${x.hasMeds ? ' 💊' + x.taken + (x.missed ? ' ❗' + x.missed : '') : ''}${x.u.phone ? ` <a href="tel:${esc(x.u.phone)}" aria-label="call">📞</a>` : ''}${bad || !x.ok ? ` <button class="mini" data-act="nudge" data-id="${esc(x.u.id)}" title="${esc(L().au.nudge)}">🔔</button>` : ''}</span>`;
  }).join('') + '</div>';
}
async function backup() {
  const a = L().au, data = JSON.stringify({ app: 'apno', exportedAt: new Date().toISOString(), user: S.me, memories: S.memories.filter(x => x.owner === S.me), reminders: S.reminders.filter(x => x.owner === S.me), messages: S.messages.filter(x => x.from === S.me || x.to === S.me) }, null, 1);
  const f = new File([data], 'apno-backup-' + new Date().toISOString().slice(0, 10) + '.json', { type: 'application/json' });
  try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: 'APNO KI AAWAAZ backup' }); return toast(a.bkDone); } } catch (e) { if (e.name === 'AbortError') return; }
  const l = document.createElement('a'); l.href = URL.createObjectURL(f); l.download = f.name; l.click(); toast(a.bkDone);
}
function restore(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result); if (d.app !== 'apno') throw 0;
      for (const [c, own] of [['memories', 'owner'], ['reminders', 'owner']]) (d[c] || []).forEach(x => { if (x.id && !S[c].some(y => y.id === x.id)) { x[own] = S.me; S[c].push(x); } });
      (d.messages || []).forEach(x => { if (x.id && !S.messages.some(y => y.id === x.id)) S.messages.push(x); });
      save(); render(); toast(L().au.bkRestored);
    } catch (e) { toast(L().au.bad); }
  };
  r.readAsText(file);
}
document.addEventListener('click', e => { const t = e.target.closest('[data-auth]'); if (t) authAct(t); });
document.addEventListener('change', e => { if (e.target.id === 'restorefile' && e.target.files[0]) restore(e.target.files[0]); if (e.target.id === 'autoread') { S.set.autoRead = e.target.checked; save(); }
  if (e.target.id === 'simplemode') { S.set.simple = e.target.checked; save(); render(); } });
setInterval(() => { if (S.auth) syncNow(); }, 5000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.auth) syncNow(); });

try { speechSynthesis.onvoiceschanged = () => { if (tab === 'fam') renderFam(); }; } catch (e) {}
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && location.hostname !== 'localhost') navigator.serviceWorker.register('sw.js').catch(() => {});
render(); setMic(false); loadOverlay(S.ui);
setDot(); if (S.auth) syncNow(); else if (!S.guest) showAuth('login');
})();
