// Non Human brain — MCP client (zero-dependency, Node 18+).
// Talks to any MCP server over stdio using plain JSON-RPC 2.0
// (newline-delimited JSON), the same transport the Python trial used.
// No extra npm packages: the brain server stays zero-dependency.
//
// Usage:
//   const { connectMcp } = require('./mcp');
//   const mcp = await connectMcp({ command: 'python3', args: ['my-server.py'], env: {...} });
//   const tools = await mcp.listTools();            // [{ name, description, inputSchema }]
//   const out = await mcp.callTool('my_tool', { a: 1 }); // MCP result object
//   await mcp.close();
//
// Config (env, read by server.js):
//   MCP_COMMAND  e.g. "python3" (or the whatsapp-mcp bridge binary later)
//   MCP_ARGS     JSON array of args, e.g. ["path/to/server.py"]
//   MCP_ENV      JSON object of extra env vars for the server process

const { spawn } = require('child_process');

const PROTOCOL_VERSION = '2024-11-05';

function connectMcp({ command, args = [], env = {} }) {
  return new Promise((resolve, reject) => {
    if (!command) return reject(new Error('MCP_COMMAND is required'));
    const child = spawn(command, args, {
      env: { ...process.env, ...env },
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let nextId = 1;
    const pending = new Map();
    let buffer = '';
    let settled = false;

    const fail = (err) => {
      if (settled) return;
      settled = true;
      for (const { reject: rej } of pending.values()) rej(err);
      pending.clear();
      reject(err);
    };

    child.on('error', (e) => fail(new Error(`failed to spawn MCP server (${command}): ${e.message}`)));
    child.on('exit', (code) => {
      if (!settled) fail(new Error(`MCP server exited (code ${code}) before initialize completed`));
      // If already initialized, a later exit just makes future calls fail.
      for (const { reject: rej } of pending.values()) rej(new Error(`MCP server exited (code ${code})`));
      pending.clear();
    });
    child.stderr.on('data', (d) => {
      // Server logs go to stderr; keep them out of the protocol stream.
      if (process.env.MCP_DEBUG) process.stderr.write(`[mcp:server] ${d}`);
    });

    child.stdout.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      let idx;
      while ((idx = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, idx).trim();
        buffer = buffer.slice(idx + 1);
        if (!line) continue;
        let msg;
        try { msg = JSON.parse(line); } catch { continue; }
        // Responses carry our request id; notifications/requests from the
        // server have no matching pending id and are ignored.
        if (msg.id !== undefined && pending.has(msg.id)) {
          const { resolve: res, reject: rej } = pending.get(msg.id);
          pending.delete(msg.id);
          if (msg.error) rej(new Error(`MCP error ${msg.error.code}: ${msg.error.message}`));
          else res(msg.result);
        }
      }
    });

    const request = (method, params) => new Promise((res, rej) => {
      const id = nextId++;
      pending.set(id, { resolve: res, reject: rej });
      const payload = JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n';
      child.stdin.write(payload, (err) => { if (err) { pending.delete(id); rej(err); } });
      setTimeout(() => {
        if (pending.has(id)) { pending.delete(id); rej(new Error(`MCP request timed out: ${method}`)); }
      }, 30000).unref();
    });

    const notify = (method) => {
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method }) + '\n');
    };

    (async () => {
      try {
        await request('initialize', {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: {},
          clientInfo: { name: 'non-human-brain', version: '0.1.0' },
        });
        notify('notifications/initialized');
        settled = true;
        resolve({
          listTools: async () => {
            const r = await request('tools/list', {});
            return (r && r.tools) || [];
          },
          callTool: async (name, args) => {
            return request('tools/call', { name, arguments: args || {} });
          },
          close: async () => {
            try { child.stdin.end(); } catch {}
            child.kill();
          },
        });
      } catch (e) { fail(e); }
    })();
  });
}

function mcpConfigured() {
  return !!process.env.MCP_COMMAND;
}

function mcpConfigFromEnv() {
  let args = [];
  try { args = JSON.parse(process.env.MCP_ARGS || '[]'); } catch { args = []; }
  let env = {};
  try { env = JSON.parse(process.env.MCP_ENV || '{}'); } catch { env = {}; }
  return { command: process.env.MCP_COMMAND, args, env };
}

module.exports = { connectMcp, mcpConfigured, mcpConfigFromEnv };
