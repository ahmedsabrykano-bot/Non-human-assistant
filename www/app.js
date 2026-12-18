// Non Human — Version 3.8.0 «Instinct Phase 1»
// Chat + memory + reminders + image gen + motion video + GitHub — all on your phone.
// Brain: Gemini / OpenRouter / custom link — models are tried in order until one answers
// (free models change, so the app tries the next one automatically instead of stopping).
// Keys and memory stay on the phone only (localStorage) — no middleman server.
// v3: bilingual UI (EN default + AR toggle), working mic (MediaRecorder + Gemini
// transcription — Android WebView has no SpeechRecognition), Live talk mode
// (push-to-talk, half-duplex), chat attachments with Gemini vision, and an image
// model picker: Pollinations (free) / Nano Banana 2 (Gemini) / GPT Image (OpenAI).
// v3.2: background reminders — @capacitor/local-notifications schedules a
// system notification, so reminders fire even when the app is closed
// (Android permission is asked the first time you add one).
// v3.3: voice notes in chat — record a voice message (⏺ button), it stays in
// the chat as a playable audio bubble; audio bytes live in IndexedDB so the
// note survives app restarts. Transcribed + answered when a Gemini key is set;
// without a key the note is still saved and playable.
// v3.6: Vibe Studio (www/vibe.js) — prompt-to-motion-video rendered with
// canvas + MediaRecorder and music synthesized with WebAudio, all free
// and on-device. app.js only wires i18n + init; logic lives in vibe.js.
// v3.7 «Kano Agent» (www/agent.js): Today dashboard, tasks/reminders,
// memory notes (fed into the chat system prompt), Web Speech STT/TTS,
// Image Studio presets + compiled prompt, storyboard builder, projects
// with JSON backup. Arabic RTL is the default for new installs.
// v3.8 «Instinct Phase 1»: memory facts screen (add/edit/delete/search,
// migrated from plain strings), approvals inbox (chat «ذكرني بـ…» proposes
// a task card; nothing executes without Ahmed's OK), device-context panel
// (time/online/battery + tap-gated location/clipboard, shared with chat
// only behind a toggle that defaults off). Logic lives in agent.js.

const $ = (id) => document.getElementById(id);

// ---------- i18n ----------
const I18N = {
  en: {
    "status.ready": "Ready — ask me anything",
    "status.via": "Working via {model}",
    "nav.agent": "Kano", "nav.chat": "Chat", "nav.create": "Create", "nav.memory": "Memory",
    "nav.reminders": "Reminders", "nav.live": "Live", "nav.settings": "Settings",
    "chat.placeholder": "Type your message...",
    "chat.send": "Send",
    "chat.friend": "friend",
    "chat.greeting": "Hi {user}, I'm {name}, your personal assistant — non-human, working only for you. Ask me anything, or say “remember that...” and I'll save it.",
    "chat.thinking": "Thinking...",
    "chat.memorySaved": "Got it, saved: «{fact}»",
    "chat.attachContext": "Attached files",
    "create.title": "Create — images & video",
    "create.imgTitle": "Generate an image",
    "create.imgHint": "Free, no key needed — write the prompt in English for best results.",
    "create.imgModelLabel": "Image model",
    "create.model.pollinations": "Pollinations (free)",
    "create.model.nanobanana": "Nano Banana 2 (Gemini — needs Gemini key)",
    "create.model.gptimage": "GPT Image (OpenAI — paid key)",
    "create.imgPromptPh": "e.g. old Cairo alley at night, lanterns, cinematic",
    "create.style.cinematic": "Cinematic, photorealistic",
    "create.style.anime": "Anime",
    "create.style.oil": "Oil painting",
    "create.style.cyberpunk": "Cyberpunk, neon",
    "create.style.none": "No style",
    "create.imgBtn": "Generate image",
    "create.imgDonePollinations": "Done — free public service (Pollinations).",
    "create.imgDoneNano": "Done — Nano Banana 2 (Gemini).",
    "create.imgDoneGpt": "Done — GPT Image (OpenAI).",
    "create.motionTitle": "Motion video from your photos",
    "create.motionHint": "Made on your phone — slow cinematic zoom on each photo, exported as a WebM video.",
    "create.motionBtn": "Make the motion video",
    "create.motionReady": "Ready — motion video from your photos, made on your phone.",
    "create.motionFilesLabel": "Choose photos for the motion video",
    "create.videoTitle": "AI video",
    "create.videoHint": "Generated video needs an account and credits — the app opens the service with your account:",
    "nav.vibe": "Vibe",
    "vibe.title": "Vibe Studio — motion video & music",
    "vibe.hint": "Describe the vibe, edit the text, preview the motion, then render a real video on your phone — free, no key, no credits. Music is generated on-device too.",
    "vibe.prompt": "Describe the vibe",
    "vibe.promptPh": "e.g. sad gloomy monologue / مونولوج حزين كئيب",
    "vibe.template": "Template",
    "vibe.templateNone": "— Pick a template —",
    "vibe.titleText": "Title text",
    "vibe.subtitle": "Subtitle",
    "vibe.style": "Style",
    "vibe.style.cinematic": "Cinematic (gold)",
    "vibe.style.mazag": "Mazag (gloomy)",
    "vibe.style.nonhuman": "Non-Human (black/red eye)",
    "vibe.style.kids": "Kids (colorful)",
    "vibe.aspect": "Aspect ratio",
    "vibe.duration": "Duration (seconds)",
    "vibe.speed": "Motion speed",
    "vibe.color": "Accent color",
    "vibe.preview": "▶ Preview",
    "vibe.stopPreview": "⏸ Stop preview",
    "vibe.render": "🎬 Render video",
    "vibe.rendering": "Recording the video… {n}%",
    "vibe.renderDone": "Done — download the video below.",
    "vibe.renderUnsupported": "Preview/recording is not supported here.",
    "vibe.downloadVideo": "⬇ Download the video",
    "vibe.detected": "Mood detected: {mood} — style, color and music adjusted.",
    "vibe.musicTitle": "Generated music",
    "vibe.musicHint": "Chords, melody, bass and drums synthesized on your phone — play it or download a WAV file.",
    "vibe.mood": "Music mood",
    "vibe.mood.sad": "Sad piano",
    "vibe.mood.mystery": "Mystery",
    "vibe.mood.kids": "Kids upbeat",
    "vibe.mood.cinematic": "Cinematic",
    "vibe.bars": "Length (bars)",
    "vibe.playMusic": "▶ Play music",
    "vibe.downloadWav": "⬇ Download WAV",
    "vibe.musicPlaying": "Playing the music…",
    "vibe.musicDone": "Done — play it or download the WAV file.",
    "github.hint": "Connect your account from Settings (a token from github.com/settings/tokens with repo scope) — then see your repos and upload files from your phone.",
    "github.loadBtn": "Show my repos",
    "github.uploadTitle": "Upload a file to a repo",
    "github.repoPh": "Repo name",
    "github.pathPh": "File path e.g. notes/idea.md",
    "github.contentPh": "File content",
    "github.uploadBtn": "Upload",
    "github.needToken": "Put a GitHub token in Settings first (from github.com/settings/tokens — repo scope).",
    "github.needRepo": "Write the repo name and the file path.",
    "github.loading": "Fetching repos...",
    "github.uploading": "Uploading the file...",
    "github.uploaded": "Uploaded {repo}/{path}",
    "github.repos": "{n} repos",
    "github.error": "Problem: {msg}",
    "memory.title": "My memory of you",
    "memory.hint": "These facts are saved on your phone only, and sent with every chat so I remember you. Say “remember that...” in the chat and I'll save it.",
    "memory.ph": "A new fact about you...",
    "memory.add": "Save",
    "memory.clear": "Erase all memory",
    "memory.empty": "No facts saved yet.",
    "memory.confirmClear": "Erase all memory?",
    "memory.searchPh": "🔎 Search memory...",
    "memory.noMatch": "No facts match that search.",
    "memory.count": "{n} facts remembered — all sent with every chat.",
    "memory.editSave": "Save edit",
    "chat.proposalSaved": "I put it in the approvals inbox 🛎 — open the Kano tab and approve it, and I'll set it up. Nothing runs without your OK.",
    "rem.title": "Reminders",
    "rem.hint": "Reminders work even when the app is closed — you'll get a notification at the right time.",
    "rem.textPh": "Remind me to...",
    "rem.timeLabel": "Reminder date and time",
    "rem.add": "Add",
    "rem.empty": "No reminders right now.",
    "rem.needBoth": "Write the reminder and pick a time.",
    "rem.fired": "Reminder: {text}",
    "rem.notifStatus": "Notifications: {status}",
    "rem.notifOn": "on — reminders will fire even when the app is closed",
    "rem.notifOff": "off — reminders only work while the app is open",
    "rem.notifUnsupported": "not available here — reminders only work while the app is open",
    "rem.enableNotif": "Turn on notifications",
    "rem.notifDenied": "Notifications are blocked — allow them in the phone's app settings, then come back.",
    "rem.notifScheduled": "Reminder set — you'll be notified even if the app is closed.",
    "rem.notifTitle": "Non Human",
    "live.title": "Live Talk",
    "live.hint": "Half-duplex live talk: hold the button, speak, release — and I'll answer out loud. This is live talk, not a full phone call.",
    "live.ready": "Hold the button and speak.",
    "live.listening": "Listening...",
    "live.processing": "Thinking...",
    "live.needKey": "Live mode needs a Gemini key — add it in Settings (free from aistudio.google.com/apikey).",
    "live.failed": "Live failed:",
    "live.end": "End live",
    "live.you": "You",
    "mic.needKey": "Voice input needs a Gemini key — add it in Settings (free from aistudio.google.com/apikey).",
    "mic.unsupported": "This phone/browser can't record audio.",
    "mic.noMic": "Couldn't access the microphone — allow mic permission and try again.",
    "mic.recording": "Recording… tap the mic again to stop.",
    "mic.transcribing": "Transcribing...",
    "mic.noSpeech": "I didn't catch anything — try again.",
    "mic.failed": "Voice failed:",
    "vn.title": "Voice note",
    "vn.recording": "Recording voice note… tap again to stop.",
    "vn.noKey": "Voice note saved — add a Gemini key in Settings to transcribe it and get a reply.",
    "vn.failed": "Voice note failed:",
    "vn.noStorage": "Couldn't save the voice note on this device — it will only play until you close the app.",
    "err.noKey": "No API key — go to Settings and paste a free key from {url}.",
    "err.noBase": "Put your custom API base URL in Settings.",
    "err.emptyReply": "Empty reply from the model",
    "err.allModels": "All free models refused right now (maybe temporary overload). Try again in a bit or switch provider in Settings.",
    "err.problem": "That didn't work: {msg}. Try again — if it keeps happening, check your key in Settings.",
    "img.needPrompt": "Write the image description first.",
    "img.needKeyGemini": "Nano Banana needs your Gemini key — add it in Settings (free from aistudio.google.com/apikey).",
    "img.needKeyOpenai": "GPT Image needs your OpenAI key — add it in Settings (paid key from platform.openai.com).",
    "img.generating": "Generating...",
    "img.failed": "Failed:",
    "img.rateLimited": "Pollinations is busy right now (free limit: 1 image every 45 seconds). Wait a bit and try again.",
    "img.pickImage": "Pick at least one image.",
    "img.motionFailed": "Failed: {msg}",
    "img.download": "Download the image",
    "img.downloadMotion": "Download the motion video ({n}s)",
    "settings.title": "Settings",
    "settings.name": "Assistant name",
    "settings.userName": "Your name",
    "settings.userNamePh": "Your name",
    "settings.lang": "Language",
    "settings.provider": "AI provider",
    "settings.providerGemini": "Google Gemini (free)",
    "settings.providerOpenrouter": "OpenRouter (free)",
    "settings.providerCustom": "Custom link (your own FreeLLMAPI)",
    "settings.key": "API key (saved on your phone only)",
    "settings.keyPh": "Paste the key here",
    "settings.openaiKey": "OpenAI API key (for GPT Image — paid)",
    "settings.openaiKeyHint": "GPT Image uses your paid OpenAI key — it is stored only on your phone, never sent anywhere else.",
    "settings.baseUrl": "Custom base URL (only for “Custom link”)",
    "settings.ghToken": "GitHub token (for the GitHub tab)",
    "settings.save": "Save settings",
    "settings.saved": "Saved",
    "settings.clearChat": "Erase the conversation",
    "settings.confirmClearChat": "Erase the conversation?",
    "settings.keyHint": "Free key from {url} — the key never leaves your phone.",
    "settings.version": "Version 3.8.0 “Instinct Phase 1” — memory facts, approvals inbox, device context, Today dashboard, tasks, voice, Image Studio, storyboard & projects. Free, on your phone.",
    "settings.telegram": "Telegram: the bot lives on a server, not on the phone — the code is in the bot/ folder in the repo, explained in the README.",
  },
  ar: {
    "status.ready": "جاهز — اسألني أي حاجة",
    "status.via": "شغال عبر {model}",
    "nav.agent": "كانو", "nav.chat": "محادثة", "nav.create": "إبداع", "nav.memory": "ذاكرة",
    "nav.reminders": "تذكير", "nav.live": "مباشر", "nav.settings": "إعدادات",
    "chat.placeholder": "اكتب رسالتك...",
    "chat.send": "إرسال",
    "chat.friend": "صديقي",
    "chat.greeting": "أهلًا يا {user}، أنا {name}، مساعدك الشخصي — غير بشري، شغال ليك انت بس. اسألني أي حاجة، أو قولي «افتكر إن...» عشان أحفظها عنك.",
    "chat.thinking": "بفكر...",
    "chat.memorySaved": "تمام، حفظتها: «{fact}»",
    "chat.attachContext": "ملفات مرفقة",
    "create.title": "إبداع — صور وفيديو",
    "create.imgTitle": "توليد صورة",
    "create.imgHint": "مجاني وبدون مفتاح — اكتب الوصف بالإنجليزي لنتيجة أحسن.",
    "create.imgModelLabel": "موديل الصور",
    "create.model.pollinations": "Pollinations (مجاني)",
    "create.model.nanobanana": "نانو بانانا 2 (Gemini — محتاج مفتاح Gemini)",
    "create.model.gptimage": "GPT Image (OpenAI — مفتاح مدفوع)",
    "create.imgPromptPh": "مثال: old Cairo alley at night, lanterns, cinematic",
    "create.style.cinematic": "سينمائي واقعي",
    "create.style.anime": "أنمي",
    "create.style.oil": "لوحة زيتية",
    "create.style.cyberpunk": "سايبربانك",
    "create.style.none": "بدون ستايل",
    "create.imgBtn": "ولّد الصورة",
    "create.imgDonePollinations": "اتولدت — خدمة مجانية عامة (Pollinations).",
    "create.imgDoneNano": "اتولدت — نانو بانانا 2 (Gemini).",
    "create.imgDoneGpt": "اتولدت — GPT Image (OpenAI).",
    "create.motionTitle": "موشن فيديو من صورك",
    "create.motionHint": "بيتعمل على موبايلك — زوم سينمائي بطيء على كل صورة، ويتصدّر فيديو WebM.",
    "create.motionBtn": "اعمل الموشن",
    "create.motionReady": "جاهز — فيديو موشن من صورك، متعمل على موبايلك.",
    "create.motionFilesLabel": "اختار صور للموشن فيديو",
    "create.videoTitle": "فيديو بالذكاء الاصطناعي",
    "create.videoHint": "الفيديو المولّد محتاج حساب وكريدت — التطبيق بيفتح لك الخدمة بحسابك:",
    "nav.vibe": "فايب",
    "vibe.title": "Vibe Studio — فيديو موشن وموسيقى",
    "vibe.hint": "اوصف الفايب، عدّل النص، شوف المعاينة، وبعدين اعمل فيديو حقيقي على موبايلك — مجاني، بدون مفتاح ولا كريدت. والموسيقى كمان بتتولّد على الجهاز.",
    "vibe.prompt": "اوصف الفايب",
    "vibe.promptPh": "مثال: مونولوج حزين كئيب / sad gloomy monologue",
    "vibe.template": "قالب جاهز",
    "vibe.templateNone": "— اختر قالب جاهز —",
    "vibe.titleText": "نص العنوان",
    "vibe.subtitle": "النص الفرعي",
    "vibe.style": "الستايل",
    "vibe.style.cinematic": "سينمائي (ذهبي)",
    "vibe.style.mazag": "مزاج (كئيب)",
    "vibe.style.nonhuman": "لا-بشر (أسود/أحمر وعين)",
    "vibe.style.kids": "أطفال (ملوّن)",
    "vibe.aspect": "أبعاد الفيديو",
    "vibe.duration": "المدة (ثواني)",
    "vibe.speed": "سرعة الحركة",
    "vibe.color": "لون التمييز",
    "vibe.preview": "▶ معاينة",
    "vibe.stopPreview": "⏸ إيقاف المعاينة",
    "vibe.render": "🎬 اعمل الفيديو",
    "vibe.rendering": "بيتسجّل الفيديو… {n}%",
    "vibe.renderDone": "جاهز — حمّل الفيديو من تحت.",
    "vibe.renderUnsupported": "المعاينة/التسجيل مش مدعومة هنا.",
    "vibe.downloadVideo": "⬇ تحميل الفيديو",
    "vibe.detected": "اتعرّف على المزاج: {mood} — ظبطت الستايل واللون والموسيقى.",
    "vibe.musicTitle": "موسيقى متولّدة",
    "vibe.musicHint": "كوردات ولحن وباص ودرامز بتتصنّع على موبايلك — شغّلها أو حمّل ملف WAV.",
    "vibe.mood": "مزاج الموسيقى",
    "vibe.mood.sad": "بيانو حزين",
    "vibe.mood.mystery": "غموض",
    "vibe.mood.kids": "أطفال مبهجة",
    "vibe.mood.cinematic": "سينمائي",
    "vibe.bars": "الطول (بارات)",
    "vibe.playMusic": "▶ شغّل الموسيقى",
    "vibe.downloadWav": "⬇ تحميل WAV",
    "vibe.musicPlaying": "الموسيقى شغالة…",
    "vibe.musicDone": "جاهز — شغّلها أو حمّل ملف WAV.",
    "github.hint": "اربط حسابك من الإعدادات (توكن من github.com/settings/tokens بصلاحية repo) — بعدها شوف الريبو وارفع ملفات من موبايلك.",
    "github.loadBtn": "اعرض الريبو بتاعتي",
    "github.uploadTitle": "ارفع ملف لريبو",
    "github.repoPh": "اسم الريبو",
    "github.pathPh": "مسار الملف مثال: notes/idea.md",
    "github.contentPh": "محتوى الملف",
    "github.uploadBtn": "ارفع",
    "github.needToken": "حط توكن GitHub في الإعدادات الأول (من github.com/settings/tokens — صلاحية repo).",
    "github.needRepo": "اكتب اسم الريبو والمسار.",
    "github.loading": "بجيب الريبو...",
    "github.uploading": "ببعت الملف...",
    "github.uploaded": "اترفع {repo}/{path}",
    "github.repos": "{n} ريبو",
    "github.error": "مشكلة: {msg}",
    "memory.title": "ذاكرتي عنك",
    "memory.hint": "الحقائق دي محفوظة على موبايلك بس، وبتتبعت مع كل محادثة عشان أفتكرك. قولي «افتكر إن...» في الشات وأنا أحفظها.",
    "memory.ph": "حقيقة جديدة عنك...",
    "memory.add": "احفظ",
    "memory.clear": "امسح كل الذاكرة",
    "memory.empty": "لسه مفيش حقائق محفوظة.",
    "memory.confirmClear": "تمسح كل الذاكرة؟",
    "memory.searchPh": "🔎 ابحث في الذاكرة...",
    "memory.noMatch": "مفيش حقائق مطابقة للبحث ده.",
    "memory.count": "{n} حقيقة فاكرها عنك — بتتبعت كلها مع كل محادثة.",
    "memory.editSave": "احفظ التعديل",
    "chat.proposalSaved": "حطيتها في صندوق الموافقات 🛎 — افتح تبويب كانو ووافق عليها وأنا أظبطها. مفيش حاجة بتتنفذ من غير موافقتك.",
    "rem.title": "التذكير",
    "rem.hint": "التذكير بيشتغل حتى لو التطبيق مقفول — هيوصلك إشعار في وقته.",
    "rem.textPh": "فكرني بإيه؟",
    "rem.timeLabel": "تاريخ ووقت التذكير",
    "rem.add": "ضيف",
    "rem.empty": "مفيش تذكير حاليًا.",
    "rem.needBoth": "اكتب التذكير واختار الوقت.",
    "rem.fired": "تذكير: {text}",
    "rem.notifStatus": "الإشعارات: {status}",
    "rem.notifOn": "شغالة — التذكير هيوصلك حتى لو التطبيق مقفول",
    "rem.notifOff": "مقفولة — التذكير بيشتغل والتطبيق مفتوح بس",
    "rem.notifUnsupported": "مش متاحة هنا — التذكير بيشتغل والتطبيق مفتوح بس",
    "rem.enableNotif": "شغّل الإشعارات",
    "rem.notifDenied": "الإشعارات محظورة — اسمح بيها من إعدادات التطبيق في الموبايل، وبعدين ارجع.",
    "rem.notifScheduled": "اتظبط التذكير — هيوصلك إشعار حتى لو التطبيق مقفول.",
    "rem.notifTitle": "Non Human",
    "live.title": "مباشر",
    "live.hint": "كلام مباشر نص-مزدوج: اضغط مطولًا على الزرار، اتكلم، سيبه — وأنا أرد عليك صوت. ده كلام مباشر، مش مكالمة تليفون كاملة.",
    "live.ready": "اضغط مطولًا على الزرار واتكلم.",
    "live.listening": "بسمع...",
    "live.processing": "بفكر...",
    "live.needKey": "المباشر محتاج مفتاح Gemini — حطه في الإعدادات (مجاني من aistudio.google.com/apikey).",
    "live.failed": "المباشر فشل:",
    "live.end": "إنهاء المباشر",
    "live.you": "أنت",
    "mic.needKey": "الإدخال الصوتي محتاج مفتاح Gemini — حطه في الإعدادات (مجاني من aistudio.google.com/apikey).",
    "mic.unsupported": "الموبايل/المتصفح ده مش بيعرف يسجّل صوت.",
    "mic.noMic": "مش قادر أوصل للميكروفون — اسمح بالميكروفون وجرّب تاني.",
    "mic.recording": "بسجّل... دوس على الميك تاني عشان توقف.",
    "mic.transcribing": "بفرّغ الصوت...",
    "mic.noSpeech": "مسمعتش حاجة — جرّب تاني.",
    "mic.failed": "الصوت فشل:",
    "vn.title": "فويس نوت",
    "vn.recording": "بسجّل فويس نوت... دوس تاني عشان توقف.",
    "vn.noKey": "الفويس نوت اتحفظ — حط مفتاح Gemini في الإعدادات عشان أفرّغه وأرد عليك.",
    "vn.failed": "الفويس نوت فشل:",
    "vn.noStorage": "مقدرتش أحفظ الفويس نوت على الموبايل ده — هيشتغل لحد ما تقفل التطبيق بس.",
    "err.noKey": "مفيش مفتاح API — روح الإعدادات وحط مفتاح مجاني من {url}.",
    "err.noBase": "حط رابط الـ API المخصص في الإعدادات.",
    "err.emptyReply": "رد فاضي من الموديل",
    "err.allModels": "كل الموديلات المجانية رفضت دلوقتي (ممكن ضغط مؤقت). جرّب بعد شوية أو غيّر المزود من الإعدادات.",
    "err.problem": "ما اشتغلتش: {msg}. جرّب تاني — ولو اتكررت، راجع المفتاح في الإعدادات.",
    "img.needPrompt": "اكتب وصف الصورة الأول.",
    "img.needKeyGemini": "نانو بانانا محتاج مفتاح Gemini بتاعك — حطه في الإعدادات (مجاني من aistudio.google.com/apikey).",
    "img.needKeyOpenai": "GPT Image محتاج مفتاح OpenAI بتاعك — حطه في الإعدادات (مفتاح مدفوع من platform.openai.com).",
    "img.generating": "بولّد...",
    "img.failed": "فشل:",
    "img.rateLimited": "Pollinations مشغول دلوقتي (الحد المجاني: صورة كل 45 ثانية). استنى شوية وجرّب تاني.",
    "img.pickImage": "اختار صورة واحدة على الأقل.",
    "img.motionFailed": "فشل: {msg}",
    "img.download": "حمّل الصورة",
    "img.downloadMotion": "حمّل فيديو الموشن ({n} ث)",
    "settings.title": "الإعدادات",
    "settings.name": "اسم المساعد",
    "settings.userName": "اسمك",
    "settings.userNamePh": "اسمك",
    "settings.lang": "اللغة",
    "settings.provider": "مزود الذكاء الاصطناعي",
    "settings.providerGemini": "Google Gemini (مجاني)",
    "settings.providerOpenrouter": "OpenRouter (مجاني)",
    "settings.providerCustom": "رابط مخصص (FreeLLMAPI خاص بيك)",
    "settings.key": "مفتاح الـ API (بيتحفظ على موبايلك بس)",
    "settings.keyPh": "الصق المفتاح هنا",
    "settings.openaiKey": "مفتاح OpenAI (لـ GPT Image — مدفوع)",
    "settings.openaiKeyHint": "GPT Image بيستخدم مفتاح OpenAI المدفوع بتاعك — بيتحفظ على موبايلك بس، ومبيتبعتش لأي حتة تانية.",
    "settings.baseUrl": "الرابط المخصص (لاختيار «رابط مخصص» فقط)",
    "settings.ghToken": "توكن GitHub (لتبويب GitHub)",
    "settings.save": "احفظ الإعدادات",
    "settings.saved": "اتحفظت",
    "settings.clearChat": "امسح المحادثة",
    "settings.confirmClearChat": "تمسح المحادثة؟",
    "settings.keyHint": "مفتاح مجاني من {url} — المفتاح مش بيطلع من موبايلك أبدًا.",
    "settings.version": "الإصدار 3.8.0 «Instinct Phase 1» — ذاكرة، صندوق موافقات، سياق جهاز، لوحة اليوم، مهام، صوت، بريسيتس صور، ستوري بورد ومشاريع. مجاني وعلى موبايلك.",
    "settings.telegram": "تيليجرام: البوت بيعيش على سيرفر مش على الموبايل — الكود في مجلد bot/ في الريبو، والشرح في README.",
  },
};

function t(key, vars) {
  const lang = (settings && settings.lang) || "en";
  let s = (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
  if (vars) for (const k of Object.keys(vars)) s = s.replaceAll("{" + k + "}", vars[k]);
  return s;
}

const DEFAULTS = {
  name: "Non Human",
  userName: "",
  provider: "gemini",
  key: "",
  openaiKey: "",
  baseUrl: "",
  voiceOn: true,
  githubToken: "",
  lang: "ar", // v3.7: Arabic RTL first (saved choice still wins)
};

// Free models — tried in order, first one that answers wins
const PROVIDER_MODELS = {
  gemini: ["gemini-3.1-flash-lite-preview", "gemini-3-flash-preview", "gemini-flash-latest", "gemini-2.5-flash"],
  openrouter: ["google/gemma-4-26b-a4b-it:free", "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free", "meta-llama/llama-3.3-70b-instruct:free"],
  custom: [],
};

// Audio-capable Gemini models, tried in order for voice transcription
const TRANSCRIBE_MODELS = ["gemini-2.5-flash", "gemini-3.1-flash-lite-preview", "gemini-3-flash-preview"];
// Gemini image model (Nano Banana 2)
const NANO_BANANA_MODEL = "gemini-2.5-flash-image";

const PROVIDER_BASE = {
  gemini: "https://generativelanguage.googleapis.com/v1beta/openai",
  openrouter: "https://openrouter.ai/api/v1",
  custom: "",
};

const PROVIDER_KEY_URL = {
  gemini: "aistudio.google.com/apikey",
  openrouter: "openrouter.ai/keys",
  custom: "",
};

let settings = loadSettings();
// v3.8: memory facts are objects {id, text, createdAt, updatedAt}.
// Pre-v3.8 installs stored plain strings — migrate once, losslessly.
// Logic lives in agent.js; the inline fallback keeps app.js bootable alone.
const Facts = (typeof Agent !== "undefined" && Agent && Agent.normalizeFacts) ? Agent : {
  normalizeFacts: (list) => (Array.isArray(list) ? list : [])
    .map((f) => typeof f === "string" ? { id: Math.random(), text: f, createdAt: Date.now(), updatedAt: Date.now() } : f)
    .filter((f) => f && f.text),
  addFact: (facts, text) => {
    text = String(text || "").trim();
    if (!text || facts.some((f) => f.text === text)) return null;
    const fact = { id: Math.random(), text, createdAt: Date.now(), updatedAt: Date.now() };
    facts.push(fact); return fact;
  },
  updateFact: (facts, id, text) => {
    const f = facts.find((x) => x.id === id);
    if (f && String(text || "").trim()) { f.text = String(text).trim(); f.updatedAt = Date.now(); }
    return f || null;
  },
  removeFact: (facts, id) => facts.filter((f) => f.id !== id),
  searchFacts: (facts, q) => {
    q = String(q || "").trim().toLowerCase();
    return q ? facts.filter((f) => f.text.toLowerCase().includes(q)) : facts.slice();
  },
  factsContext: (facts) => facts.map((f, i) => (i + 1) + ". " + f.text).join("\n"),
};
let memory = Facts.normalizeFacts(loadJSON("sabry_memories", []));
saveJSON("sabry_memories", memory);
let reminders = loadJSON("sabry_reminders", []);
let history = loadJSON("sabry_chat", []);

function loadSettings() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem("sabry_settings") || "{}") }; }
  catch { return { ...DEFAULTS }; }
}
function loadJSON(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) || "null") || fallback; }
  catch { return fallback; }
}
function saveJSON(key, val) { localStorage.setItem(key, JSON.stringify(val)); }

// The old default name was the Arabic «مساعدي» — in v3 the brand is "Non Human".
// A custom name the user typed is always respected.
function displayName() {
  return (settings.name && settings.name !== "مساعدي") ? settings.name : "Non Human";
}

// ---------- Language ----------
function applyLang() {
  const lang = settings.lang === "ar" ? "ar" : "en";
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
  $("langToggle").textContent = lang === "en" ? "عربي" : "EN";
  $("assistantName").textContent = displayName();
  $("avatarLetter").textContent = (displayName() || "N").trim()[0];
  $("statusLine").textContent = t("status.ready");
  fillSettings();
  renderHistory();
  renderMemory();
  renderReminders();
  if (window.__agentRefresh) { try { window.__agentRefresh(); } catch (e) { /* agent UI optional */ } }
}
$("langToggle").addEventListener("click", () => {
  settings.lang = settings.lang === "ar" ? "en" : "ar";
  saveJSON("sabry_settings", settings);
  applyLang();
});

// ---------- Tabs ----------
function switchTab(tabId) {
  document.querySelectorAll(".bottom-nav button").forEach((b) => b.classList.toggle("active", b.dataset.tab === tabId));
  document.querySelectorAll(".tab").forEach((x) => x.classList.toggle("active", x.id === tabId));
}
document.querySelectorAll(".bottom-nav button").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (btn.dataset.tab === "tab-live") enterLive();
    else { if (liveActive) exitLive(true); switchTab(btn.dataset.tab); }
  });
});

// ---------- Chat ----------
function addMsg(role, text, attachments) {
  const div = document.createElement("div");
  div.className = "msg " + role;
  if (text) {
    const p = document.createElement("div");
    p.textContent = text;
    div.appendChild(p);
  }
  (attachments || []).forEach((a) => {
    if (a.voice) {
      // Voice note — playable audio bubble. The bytes live in IndexedDB;
      // the URL is attached asynchronously (after a reload it comes from IDB).
      const wrap = document.createElement("div");
      wrap.className = "vn-wrap";
      const au = document.createElement("audio");
      au.controls = true;
      au.preload = "metadata";
      au.className = "vn-audio";
      wrap.appendChild(au);
      const meta = document.createElement("div");
      meta.className = "vn-meta";
      meta.textContent = "🎙 " + fmtDuration(a.voice.dur);
      wrap.appendChild(meta);
      div.appendChild(wrap);
      voiceNoteURL(a.voice.id).then((url) => { if (url) au.src = url; });
    } else if (a.dataUrl) {
      const im = document.createElement("img");
      im.src = a.dataUrl;
      im.className = "att-img";
      im.alt = a.name || "";
      div.appendChild(im);
    } else if (a.name) {
      const sp = document.createElement("div");
      sp.className = "att-file";
      sp.textContent = a.name;
      div.appendChild(sp);
    }
  });
  $("chatLog").appendChild(div);
  $("chatLog").scrollTop = $("chatLog").scrollHeight;
  return div;
}
function renderHistory() {
  $("chatLog").innerHTML = "";
  if (!history.length) {
    addMsg("assistant", t("chat.greeting", { user: settings.userName || t("chat.friend"), name: displayName() }));
  } else {
    history.forEach((m) => addMsg(m.role === "user" ? "user" : "assistant", m.content, m.voice ? [{ voice: m.voice }] : m.attachments));
  }
}
// ---------- Live avatar (v3.4) ----------
// The header avatar is a living face: eyes that wander and blink, a mouth
// that moves while the assistant speaks. Pure CSS/JS — no dependencies,
// works in Android WebView and plain browsers. The letter badge keeps the
// assistant's identity (same id="avatarLetter" the name code already updates).
const avatarEl = $("avatarFace");
const avatarPupils = Array.from(document.querySelectorAll("#avatarFace .pupil"));
const avatarReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function avatarGaze() {
  if (avatarReducedMotion || document.hidden) return;
  // Mostly small glances; sometimes a wide look left/right ("looking around").
  const wide = Math.random() < 0.25;
  const x = wide ? (Math.random() < 0.5 ? -3 : 3) : (Math.random() * 4 - 2);
  const y = Math.random() * 3 - 1.5;
  avatarPupils.forEach((p) => { p.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)"; });
}
let avatarGazeTimer = null;
function startAvatarGaze() {
  if (avatarReducedMotion || avatarGazeTimer) return;
  const step = () => { avatarGaze(); avatarGazeTimer = setTimeout(step, 1800 + Math.random() * 2700); };
  avatarGazeTimer = setTimeout(step, 1200);
}
let avatarSpeakingWatch = null;
function setAvatarSpeaking(on) {
  if (!avatarEl) return;
  avatarEl.classList.toggle("speaking", !!on);
  if (avatarSpeakingWatch) { clearInterval(avatarSpeakingWatch); avatarSpeakingWatch = null; }
  // Safety net: some WebViews never fire utterance events — poll until
  // speech actually stops, so the mouth never gets stuck open.
  if (on && "speechSynthesis" in window) {
    avatarSpeakingWatch = setInterval(() => {
      if (!speechSynthesis.speaking) setAvatarSpeaking(false);
    }, 500);
  }
}
startAvatarGaze();

function speak(text) {
  if (!settings.voiceOn || !("speechSynthesis" in window)) { setAvatarSpeaking(false); return; }
  const clean = text.replace(/[*#`_]/g, "");
  // Replies are usually Egyptian Arabic; pick the voice from the text itself.
  const isArabic = /[\u0600-\u06FF]/.test(clean);
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = isArabic ? "ar-EG" : "en-US";
  const v = speechSynthesis.getVoices().find((x) => x.lang && x.lang.startsWith(isArabic ? "ar" : "en"));
  if (v) u.voice = v;
  speechSynthesis.cancel();
  setAvatarSpeaking(false);
  u.onend = () => setAvatarSpeaking(false);
  u.onerror = () => setAvatarSpeaking(false);
  speechSynthesis.speak(u);
  setAvatarSpeaking(true);
}
function systemPrompt() {
  const mem = Facts.factsContext(memory);
  return "أنت " + displayName() + "، مساعد ذكاء اصطناعي شخصي لصاحبك " + (settings.userName || "المستخدم") + ". "
    + "اتكلم باللهجة المصرية، باختصار وود. رد على السؤال نفسه، ومتخترعش تفاصيل مش متأكد منها. "
    + (mem ? "\nحقائق تعرفها عن صاحبك (من ذاكرتك):\n" + mem : "\nلسه متعرفش حاجة عن صاحبك — اسأله لما يناسب.")
    + agentNotesContext()
    + deviceContextForChat();
}

// v3.8: device context joins the prompt ONLY while Ahmed's share toggle
// is on (agent.js enforces that; location/clipboard also need his tap).
function deviceContextForChat() {
  try {
    const ctx = window.__agentDeviceContext ? window.__agentDeviceContext() : "";
    return ctx ? "\nسياق جهاز صاحبك دلوقتي (هو مفعّل مشاركته):\n" + ctx : "";
  } catch (e) { return ""; }
}

// v3.7: pinned/recent memory notes from the Kano tab join the system
// prompt (only reached when a model key exists — askLLM throws before
// this without one, so the no-key flow is unchanged).
function agentNotesContext() {
  try {
    const ctx = window.__agentMemoryContext ? window.__agentMemoryContext() : "";
    return ctx ? "\nملاحظات ذاكرة صاحبك كتبها بنفسه (افتكرها واستخدمها):\n" + ctx : "";
  } catch (e) { return ""; }
}

async function callChat(base, key, model, messages) {
  const res = await fetch(base + "/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + key,
      ...(settings.provider === "openrouter" ? { "HTTP-Referer": "https://sabry-assistant.app", "X-Title": "Sabry Assistant" } : {}),
    },
    body: JSON.stringify({ model, messages, temperature: 0.7 }),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(res.status + " " + txt.slice(0, 160));
  }
  const data = await res.json();
  const out = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content || "").trim();
  if (!out) throw new Error(t("err.emptyReply"));
  return out;
}

// Native Gemini API (generateContent) — used for audio transcription, vision and image gen.
async function geminiGenerateContent(model, parts, responseModalities) {
  const url = "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent";
  const body = { contents: [{ parts }] };
  if (responseModalities) body.generationConfig = { responseModalities };
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": settings.key },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(res.status + " " + txt.slice(0, 160));
  }
  const data = await res.json();
  return (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
}
function geminiTextFromParts(parts) {
  const p = parts.find((x) => typeof x.text === "string" && x.text.trim());
  return p ? p.text.trim() : "";
}

async function askLLM(userText) {
  const base = settings.provider === "custom" ? (settings.baseUrl || "").replace(/\/$/, "") : PROVIDER_BASE[settings.provider];
  if (!settings.key) throw new Error(t("err.noKey", { url: PROVIDER_KEY_URL[settings.provider] || "your provider" }));
  if (!base) throw new Error(t("err.noBase"));
  const models = settings.provider === "custom"
    ? [settings.model || "default"]
    : PROVIDER_MODELS[settings.provider];
  const cleanHistory = history.slice(-20).map((m) => ({ role: m.role, content: m.content }));
  const messages = [{ role: "system", content: systemPrompt() }, ...cleanHistory, { role: "user", content: userText }];
  const errors = [];
  for (const model of models) {
    try {
      const reply = await callChat(base, settings.key, model, messages);
      $("statusLine").textContent = t("status.via", { model });
      return reply;
    } catch (e) { errors.push(model + ": " + e.message); }
  }
  throw new Error(t("err.allModels") + "\n" + errors.join("\n"));
}

// Vision: send attached images to Gemini as inlineData, with the user's text.
async function askLLMWithImages(userText, images) {
  const errors = [];
  for (const model of PROVIDER_MODELS.gemini) {
    try {
      const parts = [{ text: userText || "What do you see in these images? Answer in Egyptian Arabic." }];
      for (const img of images) {
        parts.push({ inlineData: { mimeType: img.type || "image/jpeg", data: img.dataUrl.split(",")[1] } });
      }
      const outParts = await geminiGenerateContent(model, parts);
      const reply = geminiTextFromParts(outParts);
      if (!reply) throw new Error(t("err.emptyReply"));
      $("statusLine").textContent = t("status.via", { model });
      return reply;
    } catch (e) { errors.push(model + ": " + e.message); }
  }
  throw new Error(t("err.allModels") + "\n" + errors.join("\n"));
}

let pendingAttachments = []; // {name, type, dataUrl|null} — images carry a data URL for preview + vision

async function sendMessage(text, voice) {
  text = (text || "").trim();
  const attachments = pendingAttachments;
  if (!text && !attachments.length && !voice) return;
  const attMeta = attachments.map((a) => ({ name: a.name, type: a.type }));
  addMsg("user", text, voice ? [{ voice }] : attachments);
  const entry = { role: "user", content: text, attachments: attMeta };
  if (voice) entry.voice = voice;
  history.push(entry);
  saveJSON("sabry_chat", history);
  $("chatInput").value = "";
  pendingAttachments = [];
  renderAttachStrip();

  const memMatch = !attachments.length && !voice && (text.match(/^(افتكر|احفظ|خليك فاكر)\s*(إن|ان|أن)?\s*(.+)/)
    || text.match(/^(remember|remember that|save)\s+(that\s+)?(.+)/i));
  if (memMatch) {
    const fact = (memMatch[3] || memMatch[2] || "").trim();
    if (fact && Facts.addFact(memory, fact)) { saveJSON("sabry_memories", memory); renderMemory(); }
    const reply = t("chat.memorySaved", { fact });
    addMsg("assistant", reply);
    history.push({ role: "assistant", content: reply });
    saveJSON("sabry_chat", history);
    speak(reply);
    return;
  }

  // v3.8 approvals: «ذكرني بـ…» / "remind me to…" proposes a task card in
  // the approvals inbox instead of executing directly — Ahmed approves in
  // the Kano tab, then the real task + notification are created there.
  const remMatch = !attachments.length && !voice && window.__agentPropose
    && (text.match(/^(ذكرني|فكرني)\s*(بـ|ب|إني|اني)?\s*(.+)/)
      || text.match(/^remind me\s+(to\s+)?(.+)/i));
  if (remMatch) {
    const what = (remMatch[3] || remMatch[2] || "").trim();
    if (what) {
      window.__agentPropose("task",
        (settings.lang === "ar" ? "تذكير مقترح: " : "Proposed reminder: ") + what,
        settings.lang === "ar"
          ? "طلبته في الشات — وافق عشان يتحول لمهمة، وبعدين ظبط موعدها من قائمة المهام لو عايز إشعار."
          : "Asked in chat — approve to turn it into a task, then set its time in the task list for a notification.",
        { title: what, due: null });
      const reply = t("chat.proposalSaved");
      addMsg("assistant", reply);
      history.push({ role: "assistant", content: reply });
      saveJSON("sabry_chat", history);
      speak(reply);
      return;
    }
  }

  const typing = addMsg("assistant", t("chat.thinking"));
  typing.classList.add("typing");
  try {
    let reply;
    const images = attachments.filter((a) => a.dataUrl && a.type.startsWith("image/"));
    if (images.length && settings.provider === "gemini" && settings.key) {
      reply = await askLLMWithImages(text, images);
    } else {
      let fullText = text;
      if (attachments.length) {
        const ctx = "\n[" + t("chat.attachContext") + ": " + attachments.map((a) => a.name + " (" + a.type + ")").join(", ") + "]";
        fullText = text ? text + ctx : ctx;
      }
      reply = await askLLM(fullText);
    }
    typing.remove();
    addMsg("assistant", reply);
    history.push({ role: "assistant", content: reply });
    saveJSON("sabry_chat", history);
    speak(reply);
  } catch (e) {
    typing.remove();
    const msg = t("err.problem", { msg: e.message });
    addMsg("assistant", msg);
    history.push({ role: "assistant", content: msg });
    saveJSON("sabry_chat", history);
  }
}

$("sendBtn").addEventListener("click", () => sendMessage($("chatInput").value));
$("chatInput").addEventListener("keydown", (e) => { if (e.key === "Enter") sendMessage($("chatInput").value); });

// ---------- Attachments (+ button) ----------
function fileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}
function renderAttachStrip() {
  const strip = $("attachStrip");
  strip.innerHTML = "";
  if (!pendingAttachments.length) { strip.hidden = true; return; }
  strip.hidden = false;
  pendingAttachments.forEach((a, i) => {
    const chip = document.createElement("div");
    chip.className = "attach-chip";
    if (a.dataUrl) {
      const im = document.createElement("img");
      im.src = a.dataUrl;
      im.alt = a.name;
      chip.appendChild(im);
    } else {
      const sp = document.createElement("span");
      sp.className = "att-file";
      sp.textContent = a.name;
      chip.appendChild(sp);
    }
    const x = document.createElement("button");
    x.textContent = "✕";
    x.addEventListener("click", () => { pendingAttachments.splice(i, 1); renderAttachStrip(); });
    chip.appendChild(x);
    strip.appendChild(chip);
  });
}
$("attachBtn").addEventListener("click", () => $("attachInput").click());
$("attachInput").addEventListener("change", async (e) => {
  const files = [...e.target.files];
  for (const f of files) {
    let dataUrl = null;
    if (f.type.startsWith("image/")) dataUrl = await fileToDataURL(f).catch(() => null);
    pendingAttachments.push({ name: f.name, type: f.type || "file", dataUrl });
  }
  e.target.value = "";
  renderAttachStrip();
});

// ---------- Audio recording (MediaRecorder — works in Android WebView, where
// SpeechRecognition does not exist) ----------
let recState = null; // {rec, stream, chunks}
async function startRecording() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
    throw new Error(t("mic.unsupported"));
  }
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    throw new Error(t("mic.noMic"));
  }
  const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"]
    .find((m) => { try { return MediaRecorder.isTypeSupported(m); } catch { return false; } }) || "";
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : {});
  const chunks = [];
  rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  rec.start();
  recState = { rec, stream, chunks };
}
function stopRecording() {
  return new Promise((resolve) => {
    const s = recState;
    recState = null;
    if (!s) return resolve(null);
    s.rec.onstop = () => {
      s.stream.getTracks().forEach((tr) => tr.stop());
      resolve(new Blob(s.chunks, { type: s.rec.mimeType || "audio/webm" }));
    };
    try { s.rec.stop(); }
    catch { s.stream.getTracks().forEach((tr) => tr.stop()); resolve(null); }
  });
}
function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1]);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}
async function transcribeAudio(blob) {
  const b64 = await blobToBase64(blob);
  const mime = blob.type || "audio/webm";
  let lastErr = null;
  for (const model of TRANSCRIBE_MODELS) {
    try {
      const parts = await geminiGenerateContent(model, [
        { inlineData: { mimeType: mime, data: b64 } },
        { text: "Transcribe this audio exactly as spoken, in the language spoken (likely Egyptian Arabic). Output only the transcription, no explanations." },
      ]);
      const txt = geminiTextFromParts(parts);
      if (txt) return txt;
    } catch (e) { lastErr = e; }
  }
  throw new Error((lastErr && lastErr.message) || "transcription failed");
}

// ---------- Voice input (mic button) ----------
let chatRecording = false;
$("micBtn").addEventListener("click", async () => {
  if (chatRecording) {
    chatRecording = false;
    $("micBtn").classList.remove("listening");
    $("statusLine").textContent = t("mic.transcribing");
    try {
      const blob = await stopRecording();
      if (blob && blob.size > 0) {
        const text = await transcribeAudio(blob);
        if (text) sendMessage(text);
        else addMsg("assistant", t("mic.noSpeech"));
      }
    } catch (e) {
      addMsg("assistant", t("mic.failed") + " " + e.message);
    }
    $("statusLine").textContent = t("status.ready");
    return;
  }
  if (settings.provider !== "gemini" || !settings.key) {
    addMsg("assistant", t("mic.needKey"));
    return;
  }
  try {
    await startRecording();
    chatRecording = true;
    $("micBtn").classList.add("listening");
    $("statusLine").textContent = t("mic.recording");
  } catch (e) {
    addMsg("assistant", e.message);
  }
});

// ---------- Voice notes in chat (v3.3) ----------
// A voice note is a chat message with a playable audio bubble. The text
// history stays in localStorage (sabry_chat); the audio bytes live in
// IndexedDB so notes survive app restarts without blowing the ~5 MB
// localStorage quota. Recording needs no API key — the note is saved and
// playable either way; transcription + assistant reply need a Gemini key.
function fmtDuration(sec) {
  sec = Math.max(0, Math.round(sec || 0));
  return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
}

const VN_DB = "nonhuman-voice", VN_STORE = "notes", VN_KEEP = 50;
let _vnDBPromise = null;
function openVoiceDB() {
  if (_vnDBPromise) return _vnDBPromise;
  _vnDBPromise = new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) return reject(new Error("no-indexeddb"));
    const req = indexedDB.open(VN_DB, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(VN_STORE, { keyPath: "id" }); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("idb-open-failed"));
  });
  _vnDBPromise.catch(() => { _vnDBPromise = null; });
  return _vnDBPromise;
}
async function saveVoiceNote(id, blob) {
  // Store bytes as ArrayBuffer, not Blob: ArrayBuffers structured-clone
  // reliably in every IndexedDB implementation; a Blob round-trips too in
  // real browsers, but the buffer form is the robust one.
  const buf = await blob.arrayBuffer();
  const type = blob.type || "audio/webm";
  const db = await openVoiceDB();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(VN_STORE, "readwrite");
    tx.objectStore(VN_STORE).put({ id, buf, type, ts: Date.now() });
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error || new Error("idb-put-failed"));
  });
  // Keep storage bounded: drop the oldest notes beyond VN_KEEP.
  try {
    const db2 = await openVoiceDB();
    const keys = await new Promise((resolve, reject) => {
      const req = db2.transaction(VN_STORE, "readonly").objectStore(VN_STORE).getAllKeys();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error || new Error("idb-keys-failed"));
    });
    if (keys.length > VN_KEEP) {
      const tx = db2.transaction(VN_STORE, "readwrite");
      keys.slice(0, keys.length - VN_KEEP).forEach((k) => tx.objectStore(VN_STORE).delete(k));
    }
  } catch (e) { /* pruning is best-effort; the note itself is already saved */ }
}
async function loadVoiceNote(id) {
  const db = await openVoiceDB();
  const rec = await new Promise((resolve, reject) => {
    const req = db.transaction(VN_STORE, "readonly").objectStore(VN_STORE).get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error || new Error("idb-get-failed"));
  });
  if (!rec) return null;
  if (rec.buf) return new Blob([rec.buf], { type: rec.type || "audio/webm" });
  return rec.blob || null;
}
const _vnUrlCache = new Map(); // id -> blob: URL (rebuilt from IDB after reload)
async function voiceNoteURL(id) {
  if (_vnUrlCache.has(id)) return _vnUrlCache.get(id);
  try {
    const blob = await loadVoiceNote(id);
    if (!blob) return null;
    const url = URL.createObjectURL(blob);
    _vnUrlCache.set(id, url);
    return url;
  } catch (e) { return null; }
}

let vnRecording = false, vnStartTs = 0;
$("voiceNoteBtn").addEventListener("click", async () => {
  const btn = $("voiceNoteBtn");
  if (vnRecording) {
    vnRecording = false;
    btn.classList.remove("listening");
    $("statusLine").textContent = t("mic.transcribing");
    try {
      const blob = await stopRecording();
      if (!blob || blob.size === 0) { $("statusLine").textContent = t("status.ready"); return; }
      const dur = Math.max(1, Math.round((Date.now() - vnStartTs) / 1000));
      const id = "vn_" + Date.now().toString(36) + "_" + Math.floor(Math.random() * 1e6).toString(36);
      let stored = true;
      try { await saveVoiceNote(id, blob); } catch (e) { stored = false; }
      const voice = { id, mime: blob.type || "audio/webm", dur };
      if (settings.provider === "gemini" && settings.key) {
        try {
          const text = await transcribeAudio(blob);
          sendMessage(text || "", voice);
        } catch (e) {
          // Transcription failed — keep the playable note, report the error.
          addMsg("user", "", [{ voice }]);
          history.push({ role: "user", content: "", voice });
          saveJSON("sabry_chat", history);
          addMsg("assistant", t("mic.failed") + " " + e.message);
        }
      } else {
        // No key: the note is still saved and playable, just not transcribed.
        addMsg("user", "", [{ voice }]);
        history.push({ role: "user", content: "", voice });
        saveJSON("sabry_chat", history);
        addMsg("assistant", t("vn.noKey"));
      }
      if (!stored) addMsg("assistant", t("vn.noStorage"));
    } catch (e) {
      addMsg("assistant", t("vn.failed") + " " + e.message);
    }
    $("statusLine").textContent = t("status.ready");
    return;
  }
  try {
    await startRecording();
    vnRecording = true;
    vnStartTs = Date.now();
    btn.classList.add("listening");
    $("statusLine").textContent = t("vn.recording");
  } catch (e) {
    addMsg("assistant", t("vn.failed") + " " + e.message);
  }
});

$("voiceToggle").addEventListener("click", () => {
  settings.voiceOn = !settings.voiceOn;
  saveJSON("sabry_settings", settings);
  $("voiceToggle").textContent = settings.voiceOn ? "🔊" : "🔇";
  if (!settings.voiceOn && "speechSynthesis" in window) { speechSynthesis.cancel(); setAvatarSpeaking(false); }
  if (window.__agentRenderVoice) window.__agentRenderVoice();
});

// ---------- Live talk (push-to-talk, half-duplex) ----------
let liveActive = false, liveBusy = false, liveRecording = false;
function liveAdd(role, text) {
  const div = document.createElement("div");
  div.className = "msg " + role;
  div.textContent = (role === "user" ? t("live.you") : displayName()) + ": " + text;
  $("liveLog").appendChild(div);
  $("liveLog").scrollTop = $("liveLog").scrollHeight;
}
function enterLive() {
  liveActive = true;
  switchTab("tab-live");
  $("liveIndicator").hidden = false;
  $("liveStatus").textContent = (settings.provider === "gemini" && settings.key)
    ? t("live.ready") : t("live.needKey");
}
function exitLive(silent) {
  liveActive = false;
  if (liveRecording) { liveRecording = false; stopRecording().catch(() => {}); }
  $("liveMic").classList.remove("recording");
  $("liveIndicator").hidden = true;
  speechSynthesis.cancel();
  setAvatarSpeaking(false);
  if (!silent) switchTab("tab-chat");
}
async function liveStart() {
  if (!liveActive || liveBusy || liveRecording) return;
  if (settings.provider !== "gemini" || !settings.key) {
    $("liveStatus").textContent = t("live.needKey");
    return;
  }
  try {
    await startRecording();
    liveRecording = true;
    $("liveMic").classList.add("recording");
    $("liveStatus").textContent = t("live.listening");
  } catch (e) {
    $("liveStatus").textContent = e.message;
  }
}
async function liveStop() {
  if (!liveRecording) return;
  liveRecording = false;
  $("liveMic").classList.remove("recording");
  liveBusy = true;
  $("liveStatus").textContent = t("live.processing");
  try {
    const blob = await stopRecording();
    if (!blob || blob.size === 0) {
      $("liveStatus").textContent = t("live.ready");
      liveBusy = false;
      return;
    }
    const text = await transcribeAudio(blob);
    if (!text) {
      $("liveStatus").textContent = t("mic.noSpeech");
      liveBusy = false;
      return;
    }
    liveAdd("user", text);
    const reply = await askLLM(text);
    liveAdd("assistant", reply);
    history.push({ role: "user", content: text });
    history.push({ role: "assistant", content: reply });
    saveJSON("sabry_chat", history);
    speak(reply);
    $("liveStatus").textContent = t("live.ready");
  } catch (e) {
    $("liveStatus").textContent = t("live.failed") + " " + e.message;
  }
  liveBusy = false;
}
$("liveMic").addEventListener("pointerdown", (e) => { e.preventDefault(); liveStart(); });
$("liveMic").addEventListener("pointerup", (e) => { e.preventDefault(); liveStop(); });
$("liveMic").addEventListener("pointercancel", () => liveStop());
$("liveMic").addEventListener("pointerleave", () => liveStop());
$("liveMic").addEventListener("contextmenu", (e) => e.preventDefault());
$("endLiveBtn").addEventListener("click", () => exitLive(false));

// ---------- Memory facts screen (v3.8 «الذاكرة») ----------
// List / add / edit / delete / search. Facts persist in localStorage
// (sabry_memories) and join every chat via systemPrompt().
let editingFactId = null;
function renderMemory() {
  const ul = $("memoryList");
  if (!ul) return;
  ul.innerHTML = "";
  const q = $("memorySearch") ? $("memorySearch").value : "";
  const list = Facts.searchFacts(memory, q);
  if ($("memoryCount")) {
    $("memoryCount").textContent = memory.length
      ? t("memory.count", { n: memory.length }) : "";
  }
  if (!list.length) {
    const li = document.createElement("li");
    li.textContent = memory.length ? t("memory.noMatch") : t("memory.empty");
    ul.appendChild(li);
    return;
  }
  list.forEach((f) => {
    const li = document.createElement("li");
    li.className = "agent-item";
    const span = document.createElement("span");
    span.className = "agent-main";
    span.textContent = f.text;
    const edit = document.createElement("button");
    edit.className = "agent-mini";
    edit.textContent = "✏️";
    edit.setAttribute("aria-label", "Edit");
    edit.addEventListener("click", () => {
      editingFactId = f.id;
      $("memoryInput").value = f.text;
      $("memoryAddBtn").textContent = t("memory.editSave");
      $("memoryInput").focus();
    });
    const del = document.createElement("button");
    del.className = "agent-mini";
    del.textContent = "✕";
    del.setAttribute("aria-label", "Delete");
    del.addEventListener("click", () => {
      memory = Facts.removeFact(memory, f.id);
      if (editingFactId === f.id) {
        editingFactId = null;
        $("memoryInput").value = "";
        $("memoryAddBtn").textContent = t("memory.add");
      }
      saveJSON("sabry_memories", memory); renderMemory();
    });
    li.append(span, edit, del);
    ul.appendChild(li);
  });
}
$("memoryAddBtn").addEventListener("click", () => {
  const v = $("memoryInput").value.trim();
  if (!v) return;
  if (editingFactId) {
    Facts.updateFact(memory, editingFactId, v);
    editingFactId = null;
    $("memoryAddBtn").textContent = t("memory.add");
  } else {
    Facts.addFact(memory, v);
  }
  saveJSON("sabry_memories", memory);
  $("memoryInput").value = "";
  renderMemory();
});
$("memoryInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") $("memoryAddBtn").click();
});
if ($("memorySearch")) $("memorySearch").addEventListener("input", renderMemory);
$("clearMemoryBtn").addEventListener("click", () => {
  if (!confirm(t("memory.confirmClear"))) return;
  memory = []; editingFactId = null;
  $("memoryAddBtn").textContent = t("memory.add");
  saveJSON("sabry_memories", memory); renderMemory();
});

// ---------- Background notifications (v3.2) ----------
// @capacitor/local-notifications — a reminder is also scheduled as a system
// notification, so it fires even when the app is closed. On a plain browser
// (no Capacitor bridge) the plugin is unavailable and reminders fall back
// to the in-app check below.
let _lnPlugin = null;       // cached plugin proxy (null when unavailable)
let _lnChecked = false;     // whether we already probed for the plugin
let notifState = "unknown"; // "on" | "off" | "denied" | "unsupported" | "unknown"

function getLocalNotifications() {
  if (_lnChecked) return _lnPlugin;
  _lnChecked = true;
  try {
    const cap = window.Capacitor;
    if (!cap) return null;
    if (cap.Plugins && cap.Plugins.LocalNotifications) { _lnPlugin = cap.Plugins.LocalNotifications; return _lnPlugin; }
    if (cap.registerPlugin) { _lnPlugin = cap.registerPlugin("LocalNotifications"); return _lnPlugin; }
  } catch (e) { /* no native bridge — in-app reminders only */ }
  return null;
}

async function refreshNotifState() {
  const ln = getLocalNotifications();
  if (!ln) { notifState = "unsupported"; }
  else {
    try {
      const p = await ln.checkPermissions();
      const d = (p && p.display) || "";
      notifState = d === "granted" ? "on" : d === "denied" ? "denied" : "off";
    } catch (e) { notifState = "off"; }
  }
  const el = $("notifStatus");
  if (el) {
    const key = notifState === "on" ? "rem.notifOn"
      : notifState === "denied" ? "rem.notifDenied"
      : notifState === "unsupported" ? "rem.notifUnsupported" : "rem.notifOff";
    el.textContent = t("rem.notifStatus", { status: t(key) });
  }
  const btn = $("notifEnableBtn");
  if (btn) btn.style.display = (notifState === "on") ? "none" : "";
  return notifState;
}

async function ensureNotifPermission() {
  const ln = getLocalNotifications();
  if (!ln) return false;
  try {
    const p = await ln.requestPermissions();
    await refreshNotifState();
    return (p && p.display) === "granted";
  } catch (e) { await refreshNotifState(); return false; }
}

async function scheduleLocalNotification(r) {
  const ln = getLocalNotifications();
  if (!ln) return false;
  try {
    await ln.schedule({
      notifications: [{
        id: r.id,
        title: t("rem.notifTitle"),
        body: r.text,
        schedule: { at: new Date(r.time).toISOString(), allowWhileIdle: true },
      }],
    });
    return true;
  } catch (e) { return false; }
}

async function cancelLocalNotification(id) {
  const ln = getLocalNotifications();
  if (!ln || id == null) return;
  try { await ln.cancel({ notifications: [{ id }] }); } catch (e) { /* ignore */ }
}

function nextReminderId() {
  let n = 0;
  try { n = parseInt(localStorage.getItem("sabry_reminder_next_id") || "0", 10) || 0; } catch (e) { n = 0; }
  n += 1;
  try { localStorage.setItem("sabry_reminder_next_id", String(n)); } catch (e) { /* ignore */ }
  return n;
}

// Give old (v3.1) reminders an id and re-schedule every pending one.
// Same id = the system notification is overwritten, not duplicated.
async function reschedulePendingReminders() {
  let migrated = false;
  reminders.forEach((r) => { if (typeof r.id !== "number") { r.id = nextReminderId(); migrated = true; } });
  if (migrated) saveJSON("sabry_reminders", reminders);
  if (notifState !== "on") return;
  const now = Date.now();
  for (const r of reminders) {
    if (!r.done && r.time > now) await scheduleLocalNotification(r);
  }
}

// Tapping a fired notification opens the app — mark that reminder done.
function watchNotificationTaps() {
  const ln = getLocalNotifications();
  if (!ln || typeof ln.addListener !== "function") return;
  try {
    ln.addListener("localNotificationActionPerformed", (ev) => {
      const id = ev && ev.notification && ev.notification.id;
      if (id == null) return;
      reminders = reminders.filter((r) => r.id !== id);
      saveJSON("sabry_reminders", reminders);
      renderReminders();
    });
  } catch (e) { /* listener is optional */ }
}

// ---------- Reminders ----------
function renderReminders() {
  const ul = $("reminderList");
  ul.innerHTML = "";
  if (!reminders.length) ul.innerHTML = "<li>" + t("rem.empty") + "</li>";
  reminders.forEach((r, i) => {
    const li = document.createElement("li");
    li.innerHTML = "<span></span><button>✕</button>";
    li.querySelector("span").textContent = r.text + " — " + new Date(r.time).toLocaleString(settings.lang === "ar" ? "ar-EG" : "en-GB");
    li.querySelector("button").addEventListener("click", () => {
      cancelLocalNotification(r.id);
      reminders.splice(i, 1); saveJSON("sabry_reminders", reminders); renderReminders();
    });
    ul.appendChild(li);
  });
  refreshNotifState();
}
$("notifEnableBtn").addEventListener("click", async () => {
  const ok = await ensureNotifPermission();
  if (ok) reschedulePendingReminders();
});
$("reminderAddBtn").addEventListener("click", async () => {
  const txt = $("reminderText").value.trim();
  const when = $("reminderTime").value;
  if (!txt || !when) { alert(t("rem.needBoth")); return; }
  const r = { id: nextReminderId(), text: txt, time: new Date(when).getTime(), done: false };
  reminders.push(r);
  saveJSON("sabry_reminders", reminders);
  $("reminderText").value = ""; $("reminderTime").value = "";
  renderReminders();
  const confirmEl = $("remConfirm");
  if (getLocalNotifications()) {
    if (notifState !== "on") await ensureNotifPermission();
    if (notifState === "on") {
      const ok = await scheduleLocalNotification(r);
      if (confirmEl) confirmEl.textContent = ok ? t("rem.notifScheduled") : "";
    } else if (confirmEl) { confirmEl.textContent = t("rem.notifDenied"); }
  }
});
setInterval(() => {
  const now = Date.now();
  let changed = false;
  reminders.forEach((r) => {
    if (!r.done && r.time <= now) {
      r.done = true; changed = true;
      cancelLocalNotification(r.id);
      alert(t("rem.fired", { text: r.text }));
      speak(t("rem.fired", { text: r.text }));
    }
  });
  if (changed) { reminders = reminders.filter((r) => !r.done); saveJSON("sabry_reminders", reminders); renderReminders(); }
}, 20000);

// ---------- Create: images ----------
function showGeneratedImage(url, prompt, saveUrl) {
  if (window.__agentOnImage) window.__agentOnImage(saveUrl || url, prompt);
  $("imgResult").innerHTML = "";
  const img = document.createElement("img");
  img.src = url;
  img.alt = prompt;
  img.style.cssText = "width:100%;border-radius:12px;margin-top:10px";
  const link = document.createElement("a");
  link.href = url;
  link.textContent = t("img.download");
  link.download = "sabry-image.jpg";
  link.target = "_blank";
  link.style.cssText = "display:block;text-align:center;margin-top:8px;color:#58a6ff";
  $("imgResult").appendChild(img);
  $("imgResult").appendChild(link);
}
$("imgGenBtn").addEventListener("click", async () => {
  const prompt = $("imgPrompt").value.trim();
  if (!prompt) { alert(t("img.needPrompt")); return; }
  const style = $("imgStyle").value;
  // v3.7 Image Studio: compiled prompt (subject+style+presets) when available
  const compiled = window.__agentCompiledPrompt ? window.__agentCompiledPrompt() : "";
  const full = compiled || (style ? style + ", " + prompt : prompt);
  const model = $("imgModel").value;
  $("imgResult").innerHTML = "";

  // Pollinations — free, no key. Fetched (not a bare <img src) so the free
  // service's rate limit (1 image / 45s per shared IP) is visible as
  // HTTP 402/429 and can be reported instead of failing silently.
  if (model === "pollinations") {
    const url = "https://image.pollinations.ai/prompt/" + encodeURIComponent(full)
      + "?model=flux&width=768&height=1024&seed=" + Math.floor(Math.random() * 100000) + "&nologo=true";
    $("imgStatus").textContent = t("img.generating");
    try {
      const res = await fetch(url);
      if (!res.ok) {
        if (res.status === 402 || res.status === 429) { $("imgStatus").textContent = t("img.rateLimited"); return; }
        throw new Error(res.status + " " + (await res.text()).slice(0, 160));
      }
      const blob = await res.blob();
      showGeneratedImage(URL.createObjectURL(blob), full, url);
      $("imgStatus").textContent = t("create.imgDonePollinations");
    } catch (e) {
      $("imgStatus").textContent = t("img.failed") + " " + e.message;
    }
    return;
  }

  // Nano Banana 2 — Gemini image generation, uses the saved Gemini key
  if (model === "nanobanana") {
    if (settings.provider !== "gemini" || !settings.key) {
      $("imgStatus").textContent = t("img.needKeyGemini");
      return;
    }
    $("imgStatus").textContent = t("img.generating");
    try {
      const parts = await geminiGenerateContent(NANO_BANANA_MODEL, [{ text: full }], ["TEXT", "IMAGE"]);
      const imgPart = parts.find((p) => p.inlineData && p.inlineData.data);
      if (!imgPart) throw new Error(t("err.emptyReply"));
      const url = "data:" + (imgPart.inlineData.mimeType || "image/png") + ";base64," + imgPart.inlineData.data;
      showGeneratedImage(url, full);
      $("imgStatus").textContent = t("create.imgDoneNano");
    } catch (e) {
      $("imgStatus").textContent = t("img.failed") + " " + e.message;
    }
    return;
  }

  // GPT Image — OpenAI images API, uses the OpenAI key from Settings (paid)
  if (model === "gptimage") {
    if (!settings.openaiKey) {
      $("imgStatus").textContent = t("img.needKeyOpenai");
      return;
    }
    $("imgStatus").textContent = t("img.generating");
    try {
      const res = await fetch("https://api.openai.com/v1/images/generations", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + settings.openaiKey },
        body: JSON.stringify({ model: "gpt-image-1", prompt: full, size: "1024x1024" }),
      });
      if (!res.ok) throw new Error(res.status + " " + (await res.text()).slice(0, 160));
      const data = await res.json();
      const b64 = data.data && data.data[0] && data.data[0].b64_json;
      if (!b64) throw new Error(t("err.emptyReply"));
      showGeneratedImage("data:image/png;base64," + b64, full);
      $("imgStatus").textContent = t("create.imgDoneGpt");
    } catch (e) {
      $("imgStatus").textContent = t("img.failed") + " " + e.message;
    }
    return;
  }
});

// ---------- Create: motion video from stills (on-device, free) ----------
let motionImages = [];
$("motionFiles").addEventListener("change", (e) => {
  motionImages = [...e.target.files].filter((f) => f.type.startsWith("image/"));
  $("motionStatus").textContent = motionImages.length + " " + (settings.lang === "ar" ? "صورة جاهزة للموشن." : "images ready for motion.");
});
$("motionBtn").addEventListener("click", async () => {
  if (motionImages.length < 1) { alert(t("img.pickImage")); return; }
  const btn = $("motionBtn");
  btn.disabled = true;
  $("motionStatus").textContent = t("img.generating");
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 720; canvas.height = 1280;
    const ctx = canvas.getContext("2d");
    const stream = canvas.captureStream(30);
    const rec = new MediaRecorder(stream, { mimeType: "video/webm" });
    const chunks = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const done = new Promise((res) => { rec.onstop = res; });
    rec.start();
    const per = 3; // seconds per image
    for (const file of motionImages) {
      const img = await new Promise((res, rej) => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = rej;
        im.src = URL.createObjectURL(file);
      });
      const start = performance.now();
      await new Promise((resolve) => {
        (function frame() {
          const tm = (performance.now() - start) / 1000;
          if (tm >= per) return resolve();
          const p = tm / per;
          const zoom = 1 + 0.25 * p; // slow zoom
          const iw = img.width, ih = img.height;
          const scale = Math.max(canvas.width / iw, canvas.height / ih) * zoom;
          const dw = iw * scale, dh = ih * scale;
          ctx.fillStyle = "#000";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
          requestAnimationFrame(frame);
        })();
      });
    }
    rec.stop();
    await done;
    const blob = new Blob(chunks, { type: "video/webm" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sabry-motion.webm";
    a.textContent = t("img.downloadMotion", { n: motionImages.length * per });
    a.style.cssText = "display:block;text-align:center;margin-top:8px;color:#58a6ff";
    $("motionResult").innerHTML = "";
    $("motionResult").appendChild(a);
    $("motionStatus").textContent = t("create.motionReady");
  } catch (e) {
    $("motionStatus").textContent = t("img.motionFailed", { msg: e.message });
  }
  btn.disabled = false;
});

// ---------- Create: AI video links ----------
document.querySelectorAll("[data-open]").forEach((b) => {
  b.addEventListener("click", () => window.open(b.dataset.open, "_blank"));
});

// ---------- GitHub ----------
async function gh(path, method, body) {
  const token = settings.githubToken;
  if (!token) throw new Error(t("github.needToken"));
  const res = await fetch("https://api.github.com" + path, {
    method: method || "GET",
    headers: { "Authorization": "Bearer " + token, "Accept": "application/vnd.github+json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error("GitHub " + res.status + ": " + (await res.text()).slice(0, 160));
  return res.json();
}
$("ghLoadBtn").addEventListener("click", async () => {
  $("ghStatus").textContent = t("github.loading");
  try {
    const repos = await gh("/user/repos?per_page=100&sort=updated");
    const ul = $("ghRepoList");
    ul.innerHTML = "";
    repos.forEach((r) => {
      const li = document.createElement("li");
      li.innerHTML = "<span></span>";
      li.querySelector("span").textContent = r.full_name + (r.private ? (settings.lang === "ar" ? " (خاص)" : " (private)") : "");
      ul.appendChild(li);
    });
    $("ghStatus").textContent = t("github.repos", { n: repos.length });
  } catch (e) { $("ghStatus").textContent = t("github.error", { msg: e.message }); }
});
$("ghCreateBtn").addEventListener("click", async () => {
  const repo = $("ghRepo").value.trim();
  const path = $("ghPath").value.trim();
  const content = $("ghContent").value;
  if (!repo || !path) { alert(t("github.needRepo")); return; }
  $("ghStatus").textContent = t("github.uploading");
  try {
    const me = await gh("/user");
    const b64 = btoa(unescape(encodeURIComponent(content)));
    await gh("/repos/" + me.login + "/" + repo + "/contents/" + path, "PUT",
      { message: "from Sabry Assistant", content: b64 });
    $("ghStatus").textContent = t("github.uploaded", { repo, path });
  } catch (e) { $("ghStatus").textContent = t("github.error", { msg: e.message }); }
});

// ---------- Settings ----------
function fillSettings() {
  $("setName").value = settings.name;
  $("setUserName").value = settings.userName;
  $("setLang").value = settings.lang === "ar" ? "ar" : "en";
  $("setProvider").value = settings.provider;
  $("setKey").value = settings.key;
  $("setOpenaiKey").value = settings.openaiKey || "";
  $("setBaseUrl").value = settings.baseUrl;
  $("setGhToken").value = settings.githubToken;
  $("assistantName").textContent = displayName();
  $("avatarLetter").textContent = (displayName() || "N").trim()[0];
  $("voiceToggle").textContent = settings.voiceOn ? "🔊" : "🔇";
  $("keyHint").textContent = t("settings.keyHint", { url: PROVIDER_KEY_URL[settings.provider] || "your provider" });
}
$("setProvider").addEventListener("change", () => {
  // v3.2.1 fix: the old handler called fillSettings() here, which reset the
  // dropdown back to the SAVED provider — so tapping OpenRouter snapped
  // straight back to Gemini and the choice never stuck. Save immediately
  // (like the language select) and update only the key hint.
  settings.provider = $("setProvider").value;
  saveJSON("sabry_settings", settings);
  $("keyHint").textContent = t("settings.keyHint", { url: PROVIDER_KEY_URL[settings.provider] || "your provider" });
});
$("setLang").addEventListener("change", () => {
  settings.lang = $("setLang").value;
  saveJSON("sabry_settings", settings);
  applyLang();
});
$("saveSettingsBtn").addEventListener("click", () => {
  settings.name = $("setName").value.trim() || "Non Human";
  settings.userName = $("setUserName").value.trim();
  settings.lang = $("setLang").value;
  settings.provider = $("setProvider").value;
  settings.key = $("setKey").value.trim();
  settings.openaiKey = $("setOpenaiKey").value.trim();
  settings.baseUrl = $("setBaseUrl").value.trim();
  settings.githubToken = $("setGhToken").value.trim();
  saveJSON("sabry_settings", settings);
  applyLang();
  alert(t("settings.saved"));
});
$("clearChatBtn").addEventListener("click", () => {
  if (!confirm(t("settings.confirmClearChat"))) return;
  history = []; saveJSON("sabry_chat", history); renderHistory();
});

// ---------- v3.7: task notifications ----------
// Capacitor LocalNotifications when available (fires with app closed),
// else Web Notification API + timer, else an honest in-app-only message.
const _taskTimers = {};
async function scheduleTaskNotification(task) {
  const ar = settings.lang === "ar";
  if (getLocalNotifications()) {
    if (notifState !== "on") await ensureNotifPermission();
    if (notifState === "on") {
      const ok = await scheduleLocalNotification({ id: task.id, text: task.title, time: task.due });
      if (ok) return ar ? "اتظبط تذكير المهمة — هيوصلك إشعار حتى لو التطبيق مقفول 🔔" : "Task reminder set 🔔";
    }
    return ar ? "المهمة اتحفظت، بس الإشعارات مقفولة — فعّلها من تبويب التذكير." : "Saved, but notifications are off.";
  }
  if ("Notification" in window) {
    let perm = Notification.permission;
    if (perm === "default") { try { perm = await Notification.requestPermission(); } catch (e) { perm = "denied"; } }
    if (perm === "granted") {
      const delay = Math.min(task.due - Date.now(), 2147483647);
      if (delay > 0) {
        clearTimeout(_taskTimers[task.id]);
        _taskTimers[task.id] = setTimeout(() => {
          try { new Notification(t("rem.notifTitle"), { body: task.title }); } catch (e) { /* ignore */ }
          speak(task.title);
        }, delay);
      }
      return ar ? "اتظبط إشعار المتصفح للمهمة 🔔 (طالما التطبيق/المتصفح مفتوح)" : "Browser notification set 🔔";
    }
    return ar ? "المهمة اتحفظت، بس إشعارات المتصفح مرفوضة — هتشوفها في لوحة اليوم." : "Saved; browser notifications denied.";
  }
  return ar ? "المهمة اتحفظت — الإشعارات مش مدعومة هنا، هتظهر في لوحة اليوم لما تفتح التطبيق." : "Saved — notifications unsupported here.";
}

// ---------- Boot ----------
// Vibe Studio reads status strings through here (guarded: vibe.js may be
// absent in tests that load app.js alone).
window.__vibeT = t;
applyLang();
if (typeof Vibe !== "undefined" && Vibe && typeof Vibe.initVibeUI === "function") {
  try { Vibe.initVibeUI(); } catch (e) { /* Vibe must never break boot */ }
}
if (typeof Agent !== "undefined" && Agent && typeof Agent.initAgentUI === "function") {
  try {
    Agent.initAgentUI({
      switchTab,
      getLang: () => settings.lang,
      getUserName: () => settings.userName,
      scheduleNotification: scheduleTaskNotification,
      cancelNotification: (task) => { clearTimeout(_taskTimers[task.id]); cancelLocalNotification(task.id); },
      isVoiceOn: () => settings.voiceOn,
      toggleVoice: () => $("voiceToggle").click(),
    });
  } catch (e) { /* Agent must never break boot */ }
}

// v3.5: Pollinations is the default image model — free, no key. If the user
// has no image key configured at all, make sure the picker sits on it.
if (!settings.key && !settings.openaiKey) $("imgModel").value = "pollinations";

// v3.2: background reminders — heal old reminders and re-schedule them
// as system notifications (same ids, so nothing duplicates).
refreshNotifState().then(() => reschedulePendingReminders()).catch(() => {});
watchNotificationTaps();
