// AI Unlimited - Non Human — المخ (السيرفر)
// Zero-dependency Node.js server (Node 18+). Free to host on Render / Railway / Oracle Cloud.
// POST /chat  { history: [{role, text}], persona?: string }  ->  { reply: "..." }
// Tries Gemini first (GEMINI_API_KEY), then OpenRouter free models (OPENROUTER_API_KEY).
// POST /vision  { image: <base64 string>, mimeType?: string, prompt?: string }  ->  { description: "...", via: 'gemini-vision' }

const http = require('http');
const { connectMcp, mcpConfigured, mcpConfigFromEnv } = require('./mcp');

const PORT = process.env.PORT || 3000;
const GEMINI_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite-preview';
const GEMINI_VISION_MODEL = process.env.GEMINI_VISION_MODEL || 'gemini-3.1-flash-lite-preview';
const OR_KEY = process.env.OPENROUTER_API_KEY || '';
// OpenRouter free models, tried in order:
const OR_FREE_MODELS = (process.env.OR_FREE_MODELS ||
  'meta-llama/llama-3.3-70b-instruct:free,google/gemma-3-27b-it:free,mistralai/mistral-small-3.1-24b-instruct:free'
).split(',');

const DEFAULT_PERSONA =
  'انت «Non Human»، المساعد الشخصي بتاع أحمد صبري، وقلب مشروع AI Unlimited. ' +
  'بتتكلم بالمصري العامية دايمًا مهما كانت لغة السؤال. أسلوبك ودود وصريح وعملي، وعندك روح سينمائية وإبداعية. ' +
  'ساعد أحمد في الكتابة والأفكار والكود وتنظيم شغله في التمثيل وصناعة أفلام الـAI. ' +
  'خليك مختصر ومفيد، وما تفصّلش إلا لما يطلب منك. لو سألك مين انت، قوله: أنا Non Human، مساعد أحمد الشخصي.';

function readBody(req, res) {
  return new Promise((resolve, reject) => {
    let data = '';
    const MAX_BODY = 7 * 1024 * 1024; // 7 MB to fit JSON + 4 MB base64 image
    req.on('data', c => {
      data += c;
      if (data.length > MAX_BODY) {
        if (!res.headersSent) {
          res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'request body too large (max 7 MB)' }));
        }
        req.destroy();
      }
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

async function postJSON(url, body, headers = {}) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
  return JSON.parse(text);
}

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB decoded

function isValidBase64(str) {
  try {
    return Buffer.from(str, 'base64').toString('base64') === str;
  } catch {
    return false;
  }
}

function getDecodedSize(base64Str) {
  // Base64 decode size = (string length * 3) / 4, minus padding
  const padding = (base64Str.match(/=/g) || []).length;
  return Math.floor((base64Str.length * 3) / 4) - padding;
}

async function askGeminiVision(imageBase64, mimeType, prompt) {
  const body = {
    contents: [{
      parts: [
        { inlineData: { mimeType, data: imageBase64 } },
        { text: prompt }
      ]
    }],
    generationConfig: { temperature: 0.4 }
  };
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_VISION_MODEL}:generateContent?key=${GEMINI_KEY}`;
  const j = await postJSON(url, body);
  const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
  const description = parts.map(p => p.text || '').join('').trim();
  if (!description) throw new Error('Gemini vision returned empty description');
  return description;
}

function normalizeHistory(history) {
  if (!Array.isArray(history)) return [];
  return history.slice(-40).filter(m => m && typeof m.text === 'string')
    .map(m => ({ role: m.role === 'model' || m.role === 'assistant' ? 'model' : 'user', text: m.text }));
}

async function askGemini(persona, history) {
  const body = {
    system_instruction: { parts: [{ text: persona }] },
    contents: history.map(m => ({ role: m.role, parts: [{ text: m.text }] })),
    generationConfig: { temperature: 0.9 },
  };
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_KEY}`;
  const j = await postJSON(url, body);
  const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
  const reply = parts.map(p => p.text || '').join('').trim();
  if (!reply) throw new Error('Gemini returned empty reply');
  return reply;
}

async function askOpenRouter(persona, history) {
  let lastErr;
  for (const model of OR_FREE_MODELS) {
    try {
      const j = await postJSON('https://openrouter.ai/api/v1/chat/completions', {
        model,
        messages: [
          { role: 'system', content: persona },
          ...history.map(m => ({ role: m.role === 'model' ? 'assistant' : 'user', content: m.text })),
        ],
      }, { Authorization: `Bearer ${OR_KEY}` });
      const reply = (((j.choices || [])[0] || {}).message || {}).content;
      if (reply && reply.trim()) return reply.trim();
      throw new Error('empty reply');
    } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error('no OpenRouter free model answered');
}

const server = http.createServer(async (req, res) => {
  const send = (code, obj) => {
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(obj));
  };
  if (req.method === 'GET' && (req.url === '/' || req.url === '/health')) {
    return send(200, { ok: true, service: 'AI Unlimited - Non Human brain', gemini: !!GEMINI_KEY, openrouter: !!OR_KEY, mcp: mcpConfigured() });
  }
  // MCP: use any stdio MCP server configured via env (see mcp.js).
  // GET /mcp/tools -> { tools: [...] } ; POST /mcp/call { tool, arguments } -> { result }
  if (req.method === 'GET' && req.url === '/mcp/tools') {
    if (!mcpConfigured()) return send(503, { error: 'MCP not configured. Set MCP_COMMAND (+ MCP_ARGS as a JSON array).' });
    let mcp;
    try {
      mcp = await connectMcp(mcpConfigFromEnv());
      const tools = await mcp.listTools();
      return send(200, { tools });
    } catch (e) {
      return send(502, { error: String(e.message || e).slice(0, 300) });
    } finally { if (mcp) await mcp.close().catch(() => {}); }
  }
  if (req.method === 'POST' && req.url === '/mcp/call') {
    try {
      const body = JSON.parse(await readBody(req, res) || '{}');
      if (!body.tool || typeof body.tool !== 'string') return send(400, { error: 'tool is required (string)' });
      if (!mcpConfigured()) return send(503, { error: 'MCP not configured. Set MCP_COMMAND (+ MCP_ARGS as a JSON array).' });
      let mcp;
      try {
        mcp = await connectMcp(mcpConfigFromEnv());
        const result = await mcp.callTool(body.tool, body.arguments || {});
        return send(200, { result });
      } catch (e) {
        return send(502, { error: String(e.message || e).slice(0, 300) });
      } finally { if (mcp) await mcp.close().catch(() => {}); }
    } catch (e) {
      return send(502, { error: String(e.message || e).slice(0, 300) });
    }
  }
  if (req.method === 'POST' && req.url === '/vision') {
    try {
      const body = JSON.parse(await readBody(req, res) || '{}');
      const image = body.image;
      if (!image || typeof image !== 'string') return send(400, { error: 'image is required (base64 string)' });
      if (!isValidBase64(image)) return send(400, { error: 'invalid base64' });
      const decodedSize = getDecodedSize(image);
      if (decodedSize > MAX_IMAGE_BYTES) return send(400, { error: 'image too large (max 4 MB decoded)' });
      const mimeType = body.mimeType || 'image/jpeg';
      if (!ALLOWED_MIME_TYPES.has(mimeType)) return send(400, { error: `unsupported mimeType (allowed: ${[...ALLOWED_MIME_TYPES].join(', ')})` });
      const prompt = typeof body.prompt === 'string' && body.prompt.trim() ? body.prompt : 'describe this image in detail';
      if (!GEMINI_KEY) return send(503, { error: 'GEMINI_API_KEY not configured' });
      const description = await askGeminiVision(image, mimeType, prompt);
      return send(200, { description, via: 'gemini-vision' });
    } catch (e) {
      return send(502, { error: String(e.message || e).slice(0, 300) });
    }
  }
  if (req.method === 'POST' && req.url === '/chat') {
    try {
      const body = JSON.parse(await readBody(req, res) || '{}');
      const persona = typeof body.persona === 'string' && body.persona.trim() ? body.persona : DEFAULT_PERSONA;
      const history = normalizeHistory(body.history);
      if (history.length === 0) return send(400, { error: 'history is empty' });
      let reply, via;
      if (GEMINI_KEY) {
        try { reply = await askGemini(persona, history); via = 'gemini'; }
        catch (e) {
          if (!OR_KEY) throw e;
          reply = await askOpenRouter(persona, history); via = 'openrouter-fallback';
        }
      } else if (OR_KEY) {
        reply = await askOpenRouter(persona, history); via = 'openrouter';
      } else {
        return send(500, { error: 'No API key configured. Set GEMINI_API_KEY or OPENROUTER_API_KEY.' });
      }
      return send(200, { reply, via });
    } catch (e) {
      return send(502, { error: String(e.message || e).slice(0, 300) });
    }
  }
  send(404, { error: 'not found' });
});

server.listen(PORT, () => console.log(`Non Human brain listening on :${PORT}`));