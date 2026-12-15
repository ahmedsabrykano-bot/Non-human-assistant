# Changelog

## 3.7.0 — «Kano Agent»

- New **Kano tab** (`www/agent.js`, UMD like vibe.js) and Arabic RTL is now
  the default for new installs; black/red `#E10600` identity. All free,
  on-device (localStorage), no keys.
- **Today dashboard** (home): time-of-day greeting, tasks due today /
  overdue, recent projects, quick actions (chat / image / video / music / note).
- **Tasks & reminders**: CRUD + due datetime + complete toggle, persisted;
  scheduled via Capacitor LocalNotifications when available, else Web
  Notification API + timer, else an honest in-app-only message.
- **Memory notes**: CRUD, search, pin; `memoryContext()` (pinned first) is
  appended to the chat system prompt when a model key exists — no-key flow
  unchanged.
- **Voice**: Web Speech STT into the chat input (ar-EG default, ar/en
  toggle) + TTS read-replies toggle, with graceful unsupported messages
  (Android WebView usually lacks SpeechRecognition — the Gemini-key
  recorder remains the fallback).
- **Image Studio**: curated camera/lighting/emotion/lens preset pickers
  (10 each, copied from kano-studio presets, ar/en labels), live compiled
  prompt preview (`compileImagePrompt`), generation via the existing
  Pollinations route, save to a project gallery, share (navigator.share)
  with download fallback.
- **Storyboard builder**: idea + scene count -> editable shot list (shot
  type, camera move, dialogue/VO lines from the idea's sentences,
  durations), text export + print view, per-shot send to Image Studio /
  Vibe Studio, save to project.
- **Projects**: named projects holding creations (images, video/music
  metadata, storyboards, notes), open/delete, JSON backup export/import.
- Version 3.7.0 (package.json, settings, Android versionName 3.7.0 /
  versionCode 37, CI workflow). Tests: `test/agent.test.js` (13 checks:
  tasks, notes, presets/compiler, storyboard, project roundtrip, jsdom boot).

## 3.6.0 — «Vibe Studio»

- New **Vibe Studio** tab (`www/vibe.js`, UMD — browser `window.Vibe` +
  Node `require()` for tests). Everything runs on-device, free, with no
  external APIs, samples, or keys.
- **Prompt → scene**: Arabic + English mood detection (حزين/كئيب, غموض,
  أطفال, سينمائي, نجاح, عين/لا-بشر, sad/mystery/kids/cinematic/success…)
  sets style, palette, tempo, particles, and the matching music mood.
- **Styles**: cinematic (gold/dark), mazag (gloomy blue-grey rain),
  nonhuman (black/red `#E10600` expanding eye rings), kids (colorful
  bubbles) — plus an editable accent color.
- **Real motion**: animated gradient, rising particles / rain / bubbles,
  expanding rings with a looking-around eye, word-by-word text reveal
  (Arabic-safe), camera zoom-pan, vignette, cinematic letterbox.
  Deterministic per seed/time.
- **Templates**: 5 editable presets (gloomy monologue, Non-Human eye,
  cinematic success, kids song, mystery title).
- **Video export**: `canvas.captureStream(30)` + `MediaRecorder`,
  preferring MP4 (`avc1`) then WebM (VP9), 9:16 / 1:1 / 16:9,
  5/10/15 s, speed control, in-page player + download link.
- **Generated music**: 4 moods (sad piano, mystery, kids upbeat,
  cinematic) with chord progressions, deterministic seeded scores
  (chords + melody + bass + synthesized kick/hat), live playback via
  WebAudio, and WAV export via `OfflineAudioContext` + a pure 16-bit
  PCM WAV encoder.
- Bilingual EN/AR UI strings (`nav.vibe`, `vibe.*`); version bumped to
  3.6.0 (package.json, settings, Android `versionName "3.6.0"` /
  `versionCode 36`).
- Tests: `test/vibe.test.js` (prompt parsing, templates, deterministic
  in-scale scores, WAV header bytes, stub-ctx motion frames, jsdom boot).

## 3.5.0

- Pollinations (free, no key) became the default image model in the
  Create tab, with a friendly rate-limit message; Nano Banana 2
  (Gemini key) and GPT Image (OpenAI key) remain optional alternatives.
