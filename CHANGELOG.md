# Changelog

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
