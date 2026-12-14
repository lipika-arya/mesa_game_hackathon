// Vercel Function: POST /api/guard. Claude plans each guard's patrol zone and one radio line.
// The key stays here (ANTHROPIC_API_KEY env var). The game never waits on this: it aborts after 2.5 s.
import Anthropic from '@anthropic-ai/sdk';

const MAX_BODY = 4000;
const str = (v, n = 120) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const strs = (v, n = 120) => (Array.isArray(v) ? v.filter(s => typeof s === 'string').slice(0, 6).map(s => str(s, n)) : []);
const names = v => (Array.isArray(v) ? [...new Set(v.filter(s => typeof s === 'string' && s.trim() && s.length <= 24).map(s => s.trim()))] : []);

export function sanitizeInput(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { ok: false, error: 'body must be a JSON object' };
  if (JSON.stringify(body).length > MAX_BODY) return { ok: false, error: 'body too large' };
  const zones = names(body.zones), guards = names(body.guards);
  if (zones.length < 1 || zones.length > 12) return { ok: false, error: 'zones: 1 to 12 names' };
  if (guards.length < 1 || guards.length > 4) return { ok: false, error: 'guards: 1 to 4 names' };
  return { ok: true, req: {
    level: str(body.level, 40), time: Math.max(0, Math.min(600, Math.round(+body.time || 0))), alert: Math.max(0, Math.min(10, Math.round(+body.alert || 0))),
    power: body.power !== false, playerZone: str(body.playerZone, 24), left: strs(body.left, 24), seenRecently: strs(body.seenRecently),
    habits: strs(body.habits), memories: strs(body.memories), tactics: strs(body.tactics), guards, zones,
  } };
}

export function sanitizeOutput(out, req) {
  const patrol = {};
  for (const p of (out && Array.isArray(out.patrol) ? out.patrol : [])) {
    if (p && req.guards.includes(p.guard) && req.zones.includes(p.zone)) patrol[p.guard] = p.zone;
  }
  return { patrol, line: str(out && out.line, 100) };
}

const SYSTEM = `You command the security guards in a stealth heist game. A thief is disguised as a guest.
Pick one patrol zone for each guard and write one short radio line (under 100 characters) in character, spoken by one of the guards.
Counter the thief's habits and recent moves using the past moments and tactics given. Spread the guards out: do not send every guard to the same zone.
Guards only know what they have seen and what they remember; never mention the player's exact tap target. Keep the radio line family-friendly.`;

const hits = new Map(); // ponytail: per-instance rate limit, use a shared store (e.g. Vercel KV) if abuse shows up
function limited(ip) {
  const now = Date.now(), t = (hits.get(ip) || []).filter(x => now - x < 60000);
  t.push(now); hits.set(ip, t);
  if (hits.size > 5000) hits.clear();
  return t.length > 30;
}

// the Android and iOS apps load the game from these origins (Capacitor defaults) and call this function cross-origin
const APP_ORIGINS = new Set(['https://localhost', 'capacitor://localhost']);
const cors = request => { const o = request.headers.get('origin'); return APP_ORIGINS.has(o) ? { 'access-control-allow-origin': o, 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400', vary: 'origin' } : {}; };
export function OPTIONS(request) { return new Response(null, { status: 204, headers: cors(request) }); }

let client;
export async function POST(request) {
  const json = (data, status = 200) => Response.json(data, { status, headers: cors(request) });
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  if (limited(ip)) return json({ error: 'too many requests' }, 429);
  let body;
  try { const text = await request.text(); if (text.length > MAX_BODY) throw 0; body = JSON.parse(text); }
  catch { return json({ error: 'invalid JSON body' }, 400); }
  const s = sanitizeInput(body);
  if (!s.ok) return json({ error: s.error }, 400);
  const req = s.req;

  const schema = {
    type: 'object', additionalProperties: false, required: ['patrol', 'line'],
    properties: {
      patrol: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['guard', 'zone'],
        properties: { guard: { type: 'string', enum: req.guards }, zone: { type: 'string', enum: req.zones } } } },
      line: { type: 'string' },
    },
  };
  try {
    client ??= new Anthropic();
    const res = await client.messages.create({
      model: 'claude-haiku-5-5', max_tokens: 400,
      thinking: { type: 'disabled' },
      output_config: { effort: 'low', format: { type: 'json_schema', schema } },
      system: SYSTEM,
      messages: [{ role: 'user', content: `Game state and memory:\n${JSON.stringify(req)}` }],
    }, { timeout: 2300, maxRetries: 0 });
    if (res.stop_reason !== 'end_turn') return json({ error: `stopped: ${res.stop_reason}` }, 502);
    const text = res.content.find(b => b.type === 'text');
    return json(sanitizeOutput(JSON.parse(text ? text.text : '{}'), req));
  } catch (e) {
    const status = e instanceof Anthropic.APIError ? e.status : undefined;
    console.error('guard planner failed', status, e && e.message);
    return json({ error: 'planner unavailable' }, 502);
  }
}
