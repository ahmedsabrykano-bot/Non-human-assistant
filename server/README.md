# AI Unlimited - Non Human Brain Server

Zero-dependency Node.js 18+ server for the Non-Human assistant app. Free to host on Render, Railway, Oracle Cloud, or any Node.js host.

## Quick Start

```bash
cd server
PORT=3000 node server.js
```

The server will start on the specified port (default 3000). Set `PORT` env var to customize.

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PORT` | No | `3000` | HTTP port to listen on |
| `GEMINI_API_KEY` | Yes* | — | Google AI Studio API key (free) |
| `GEMINI_MODEL` | No | `gemini-3.1-flash-lite-preview` | Model for `/chat` endpoint |
| `GEMINI_VISION_MODEL` | No | `gemini-3.1-flash-lite-preview` | Model for `/vision` endpoint |
| `OPENROUTER_API_KEY` | No | — | OpenRouter API key (free tier) |
| `OR_FREE_MODELS` | No | `meta-llama/llama-3.3-70b-instruct:free,google/gemma-3-27b-it:free,mistralai/mistral-small-3.1-24b-instruct:free` | Comma-separated list of free models to try on OpenRouter |
| `MCP_COMMAND` | No | — | Command of a stdio MCP server to connect to (e.g. `python3`); enables `/mcp/*` |
| `MCP_ARGS` | No | `[]` | JSON array of args for `MCP_COMMAND` (e.g. `["/path/to/server.py"]`) |
| `MCP_ENV` | No | `{}` | JSON object of extra env vars for the MCP server process |

\* At least one of `GEMINI_API_KEY` or `OPENROUTER_API_KEY` is required for `/chat` to work. `/vision` requires `GEMINI_API_KEY`.

## Endpoints

### GET /health

Health check endpoint. Returns service status and which API keys are configured (as booleans only — never leaks key values).

**Request:**
```bash
curl http://localhost:3000/health
```

**Response (200):**
```json
{
  "ok": true,
  "service": "AI Unlimited - Non Human brain",
  "gemini": true,
  "openrouter": false
}
```

### POST /chat

Chat completion with persona support. Tries Gemini first, falls back to OpenRouter free models.

**Request:**
```bash
curl -X POST http://localhost:3000/chat \
  -H "Content-Type: application/json" \
  -d '{
    "history": [
      {"role": "user", "text": "مرحبا"},
      {"role": "model", "text": "أهلًا بك! كيف أقدر أساعدك اليوم؟"}
    ],
    "persona": "انت مساعد ذكي..." 
  }'
```

**Response (200):**
```json
{
  "reply": "أهلًا! أقدر أساعدك في أي حاجة...",
  "via": "gemini"
}
```

**Possible `via` values:** `gemini`, `openrouter`, `openrouter-fallback`

**Errors:**
- `400`: `history is empty` or invalid JSON
- `500`: No API key configured
- `502`: Upstream API error

### POST /vision

Image understanding via Gemini Vision. Accepts base64-encoded images.

**Request:**
```bash
# Using a small base64 test image (1x1 red pixel JPEG)
curl -X POST http://localhost:3000/vision \
  -H "Content-Type: application/json" \
  -d '{
    "image": "/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/2wBDAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQH/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAn/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwA/AB8A",
    "mimeType": "image/jpeg",
    "prompt": "What do you see?"
  }'
```

**Response (200):**
```json
{
  "description": "The image shows a solid red square...",
  "via": "gemini-vision"
}
```

**Validation Rules:**
- `image`: Required, must be valid base64 string
- `mimeType`: Optional, default `image/jpeg`. Allowed: `image/jpeg`, `image/png`, `image/webp`, `image/gif`
- `prompt`: Optional, default `describe this image in detail`
- Decoded image size must not exceed 4 MB

**Errors:**
- `400`: Missing image, invalid base64, unsupported mimeType, or image too large
- `503`: `GEMINI_API_KEY` not configured
- `502`: Upstream API error

### GET /mcp/tools and POST /mcp/call

Use any stdio MCP server from the brain server (zero extra dependencies — the client in `mcp.js` speaks JSON-RPC 2.0 over the server's stdin/stdout). Configure with `MCP_COMMAND` (+ `MCP_ARGS` as a JSON array, `MCP_ENV` as a JSON object). Without `MCP_COMMAND` both endpoints answer `503 MCP not configured`.

```bash
# Example: the FastMCP email server from the awesome-ai-apps trial
MCP_COMMAND=/path/to/venv/bin/python \
MCP_ARGS='["/path/to/mcp-server.py"]' \
PORT=3000 node server.js

curl http://localhost:3000/mcp/tools
curl -X POST http://localhost:3000/mcp/call \
  -H "Content-Type: application/json" \
  -d '{"tool": "configure_email", "arguments": {"sender_name": "Trial User", "sender_email": "trial@example.com", "sender_passkey": "dummy"}}'
```

`GET /mcp/tools` returns `{ tools: [{ name, description, inputSchema }] }`. `POST /mcp/call` returns `{ result }` (the MCP tool result). Test locally with `node test-mcp.js` (spawns the trial email server, no email is sent).

**Errors:**
- `400`: `tool` missing on `/mcp/call`
- `503`: MCP not configured
- `502`: MCP server failed to start or a tool call failed

## Deploy to Render

1. Create a new **Web Service** on Render
2. Connect your repository
3. Set **Root Directory** to `server/`
4. Build Command: (leave empty — zero dependencies)
5. Start Command: `node server.js`
6. Add environment variables in Render dashboard:
   - `GEMINI_API_KEY` (required)
   - `GEMINI_VISION_MODEL` (optional)
   - `OPENROUTER_API_KEY` (optional)
7. Deploy

The `render.yaml` in this directory can also be used for Infrastructure as Code deployment.

## Notes

- **Zero dependencies**: Uses only Node.js built-in modules (`http`, `buffer`, `fetch` via global in Node 18+)
- **No API keys in logs/health**: `/health` returns only boolean flags
- **Graceful fallbacks**: `/chat` tries Gemini → OpenRouter free models
- **Input validation**: All endpoints validate request bodies before calling upstream APIs
- **Arabic/English**: Default persona is Egyptian Arabic; override via `persona` field