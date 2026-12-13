// Tek seferlik kontrol: CortenScore MCP araçlarının tanımını (özellikle get_match_odds) yazdırır. Anahtar ve oran verisi yazdırmaz.
const URL = process.env.CS_URL || 'https://mcp.cortenscore.com/mcp';
const key = (process.env.CS_KEY3 || process.env.CS_KEY4 || '').trim();
async function rpc(body, sid, pv) {
  const h = { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: 'Bearer ' + key };
  if (sid) h['mcp-session-id'] = sid; if (pv) h['mcp-protocol-version'] = pv;
  const r = await fetch(URL, { method: 'POST', headers: h, body: JSON.stringify(body) });
  const t = await r.text(); let m = null;
  for (const s of t.split(/\r?\n/)) if (s.startsWith('data:')) { try { m = JSON.parse(s.slice(5)); } catch (_) {} }
  if (!m) { try { m = JSON.parse(t); } catch (_) {} }
  return { st: r.status, sid: r.headers.get('mcp-session-id'), m };
}
const a = await rpc({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'precision-x-kontrol', version: '1' } } });
console.log('initialize', a.st);
const pv = a.m?.result?.protocolVersion || '2025-06-18';
await rpc({ jsonrpc: '2.0', method: 'notifications/initialized' }, a.sid, pv);
const l = await rpc({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }, a.sid, pv);
for (const t of l.m?.result?.tools || []) {
  console.log('\n=== ' + t.name + '\n' + (t.description || '').slice(0, 1500));
  console.log('ŞEMA ' + JSON.stringify(t.inputSchema));
}
