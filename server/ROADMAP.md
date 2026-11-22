# ROADMAP.md — Future Features (NOT to Implement Now)

This document tracks features explicitly deferred. Do not implement these without a new, separate request.

---

## 1. Voice Notes (Speech-to-Text)

**What it would do:** Accept audio files (voice notes) and return transcripts.

**What it would need:**
- ElevenLabs Scribe v3 API (`scribe_v3` model) via `@elevenlabs/elevenlabs-js` or direct REST
- `ELEVENLABS_API_KEY` environment variable
- New dependency: `@elevenlabs/elevenlabs-js` (or multipart form handling for direct REST)
- Increased request body limit (audio files can be large — 5 GB max per ElevenLabs)
- New endpoint: `POST /voice` with `multipart/form-data` or base64 audio

**Why not implemented:**
- Adds a dependency (breaks zero-dependency guarantee)
- Requires a separate paid API key (ElevenLabs free tier is limited)
- Audio uploads need streaming/multipart handling — more complex than JSON
- Current scope is text + image only; voice is a separate modality

---

## 2. Video Understanding

**What it would do:** Accept video files and return descriptions, summaries, or answers about video content.

**What it would need:**
- Gemini 1.5 Pro/Flash video understanding (inlineData with video MIME types) OR
- Dedicated video understanding API (e.g., Twelve Labs, Google Vertex AI Video Intelligence)
- `GEMINI_API_KEY` with access to video-capable models (not all tiers)
- Much larger payload limits (videos can be GBs; Gemini supports up to 2 GB inline, more via File API)
- New endpoint: `POST /video` with file upload or File API workflow
- Significant processing time (minutes for long videos)

**Why not implemented:**
- Video payloads far exceed current 4 MB limit and simple base64 approach
- Requires File API upload + async polling pattern, not a single request
- Hosting constraints: Render free tier has 30s request timeout, no persistent storage
- Cost: Video tokens are expensive; not in free tier
- Current server is stateless and synchronous — video needs async job queue

---

## 3. MCP Client Support (Model Context Protocol)

**What it would do:** Act as an MCP client to connect to MCP servers (filesystem, GitHub, databases, etc.) and expose tools to the assistant.

**What it would need:**
- MCP SDK: `@modelcontextprotocol/sdk` (TypeScript/Node)
- New dependencies (WebSocket, JSON-RPC, stdio transport)
- Persistent connections to MCP servers (stdio or SSE)
- Tool discovery, invocation, and result handling
- New endpoints: `POST /mcp/connect`, `POST /mcp/call`, `GET /mcp/tools`
- Session management for long-lived MCP connections

**Why not implemented:**
- Adds multiple dependencies (breaks zero-dependency)
- MCP is designed for local/agent-side use, not stateless HTTP server
- Requires persistent processes or WebSocket support — not compatible with serverless/serverless-friendly hosts (Render free tier spins down)
- Security: Exposing arbitrary MCP tools (filesystem, shell) via HTTP is a major attack surface
- Current architecture is request/response; MCP needs bidirectional streaming

---

## 4. Browser / Computer-Use Automation

**What it would do:** Control a browser or desktop to perform tasks (click, type, scroll, screenshot, extract).

**What it would need:**
- Playwright / Puppeteer / CDP client (heavy dependencies, ~100 MB+)
- Headless Chromium binary (not available on all hosts; Render free tier has no browser)
- For computer-use: VNC/X11, `xdotool`, or specialized agents (e.g., Anthropic Computer Use API)
- Persistent browser sessions, not stateless requests
- New endpoints: `POST /browser/navigate`, `POST /browser/act`, `GET /browser/screenshot`
- Resource limits: CPU, RAM, timeouts — browsers are heavy

**Why not implemented:**
- Fundamentally incompatible with zero-dependency, stateless, serverless-friendly design
- Requires full OS environment with GUI stack — not available on Render/Railway free tiers
- Security nightmare: arbitrary code execution, credential exposure, session hijacking
- Cost: Browser automation needs dedicated VMs or expensive managed services (Browserbase, etc.)
- Out of scope for a "brain" server — this is an agent runtime, not an API

---

## Summary

| Feature | Dependencies | Hosting Impact | API Keys | Complexity |
|---------|--------------|----------------|----------|------------|
| Voice Notes | `@elevenlabs/elevenlabs-js` | Larger uploads, longer timeouts | ElevenLabs | Medium |
| Video | None (Gemini) or Vertex AI | File API, async, GB payloads | Gemini/Vertex | High |
| MCP Client | `@modelcontextprotocol/sdk` | Persistent connections, WebSockets | Various | High |
| Browser/Computer | Playwright + Chromium | Full VM, GUI, no serverless | Various | Very High |

**Current server philosophy:** Zero dependencies, stateless, synchronous, free-tier friendly, text + image only. These features would each require a fundamentally different architecture.