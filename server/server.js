// AI Unlimited - Non Human — المخ (السيرفر)
// Zero-dependency Node.js server (Node 18+). Free to host on Render / Railway / Oracle Cloud.
// POST /chat  { history: [{role, text}], persona?: string }  ->  { reply: "..." }
// Tries Gemini first (GEMINI_API_KEY), then OpenRouter free models (OPENROUTER_API_KEY).

const http = require('http');

const PORT = process.env.PORT || 3000;
const GEMINI_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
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

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', c => { data += c; if (data.length > 1e6) req.destroy(); });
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
    return send(200, { ok: true, service: 'AI Unlimited - Non Human brain', gemini: !!GEMINI_KEY, openrouter: !!OR_KEY });
  }
  if (req.method === 'POST' && req.url === '/chat') {
    try {
      const body = JSON.parse(await readBody(req) || '{}');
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
