# Non-Human app — chart

## Product
Personal AI assistant app ("Non Human"), Capacitor web app (www/) shipped as an
Android APK. Chat + memory + reminders + image gen + motion video + GitHub +
Live talk. Bilingual EN (default) / AR, Egyptian Arabic voice.

## Brand — do not change
- Dark theme: bg #0d1117, panels #161b22 / #21262d, borders #30363d,
  text #e6edf3, muted #8b949e, accent green #238636, links #58a6ff,
  danger #f85149.
- System font stack. Assistant name "Non Human", avatar = first letter.
- No logo, no purple gradients, no marketing copy — it is a private tool.

## Accepted exceptions (do not re-flag)
- `status-dot` on `.live-dot` (styles.css): the red pulsing dot next to the
  word LIVE in the Live Talk tab. It is a genuine live-state indicator with a
  text backup, not a decorative dot — a status, not a tell (tells.md §6).
- Icon buttons that use a single text glyph (mic, speaker on/off, live mic,
  close ✕) all carry a `title` or an accessible name — they are buttons,
  not emoji standing in for icons.

## Notes
- Keys and memory stay on the phone (localStorage). No server in the loop.
- Reminders work only while the app is open (known limit, stated in the UI).
