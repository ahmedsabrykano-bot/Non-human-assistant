// Test for server/mcp.js — no LLM key, no email sent.
// Spawns the FastMCP email server from the awesome-ai-apps trial,
// lists its tools, and calls configure_email with dummy values
// (stored in the server's memory only; the process exits after).
//
//   node test-mcp.js
const { connectMcp } = require('./mcp');

const VENV_PYTHON = '/home/hatch/workspace/mcp-trial-venv/bin/python';
const SERVER_PATH = '/home/hatch/workspace/mcp-trial-custom-mcp/mcp-server.py';

(async () => {
  const mcp = await connectMcp({ command: VENV_PYTHON, args: [SERVER_PATH] });
  console.log('connected: MCP server initialized');
  const tools = await mcp.listTools();
  console.log('tools:', JSON.stringify(tools.map(t => ({ name: t.name, description: t.description })), null, 2));
  const out = await mcp.callTool('configure_email', {
    sender_name: 'Trial User',
    sender_email: 'trial@example.com',
    sender_passkey: 'dummy-trial-only',
  });
  console.log('configure_email result:', JSON.stringify(out, null, 2));
  await mcp.close();
  console.log('MCP TEST OK');
})().catch((e) => {
  console.error('MCP TEST FAILED:', e.message);
  process.exit(1);
});
