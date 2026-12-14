// Run: node heist/test-api.mjs   (add --live to make one real Claude call)
import assert from 'node:assert/strict';
import { sanitizeInput, sanitizeOutput, POST, OPTIONS } from './api/guard.mjs';

const body = { level: 'Museum Gala', time: 142, alert: 2, left: ['Sapphire', 'Crown'], power: true, playerZone: 'east hall',
  seenRecently: ['running near Sapphire'], habits: ['Cuts the power before stealing any gem (2 of 3 heists)'],
  memories: ['Level 1: cut the power in the fuse box with 4 targets left'], tactics: ['Post a guard at the fuse box early.'],
  guards: ['Officer Kim', 'Officer Vega'], zones: ['west hall', 'east hall', 'centre', 'vault', 'fuse box', 'exit'] };

assert.equal(sanitizeInput('x').ok, false);
assert.equal(sanitizeInput({ ...body, zones: [] }).ok, false);
assert.equal(sanitizeInput({ ...body, guards: 'Officer Kim' }).ok, false);
assert.equal(sanitizeInput({ ...body, seenRecently: ['a'.repeat(5000)] }).ok, false, 'oversized body rejected');
const big = sanitizeInput({ ...body, left: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] });
assert.equal(big.ok, true);
assert.equal(big.req.left.length, 6);
const { req } = sanitizeInput(body);

const out = sanitizeOutput({ patrol: [{ guard: 'Officer Kim', zone: 'moon' }, { guard: 'Officer Vega', zone: 'vault' }, { guard: 'Nobody', zone: 'vault' }], line: 'a'.repeat(300) }, req);
assert.deepEqual(out.patrol, { 'Officer Vega': 'vault' });
assert.equal(out.line.length, 100);
assert.equal(sanitizeOutput(null, req).line, '');

// bad JSON body -> 400 without calling Claude
const bad = await POST(new Request('http://x/api/guard', { method: 'POST', body: '{nope', headers: { 'content-type': 'application/json' } }));
assert.equal(bad.status, 400);
// the native apps may call it cross-origin; other sites may not
for (const o of ['https://localhost', 'capacitor://localhost']) {
  const pre = OPTIONS(new Request('http://x/api/guard', { method: 'OPTIONS', headers: { origin: o } }));
  assert.equal(pre.status, 204); assert.equal(pre.headers.get('access-control-allow-origin'), o);
  const r = await POST(new Request('http://x/api/guard', { method: 'POST', body: '{nope', headers: { origin: o } }));
  assert.equal(r.headers.get('access-control-allow-origin'), o, 'errors carry CORS too, so the app sees them');
}
assert.equal(OPTIONS(new Request('http://x/api/guard', { headers: { origin: 'https://evil.example' } })).headers.get('access-control-allow-origin'), null);

if (process.argv.includes('--live')) {
  const t = Date.now();
  const res = await POST(new Request('http://x/api/guard', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }));
  console.log(res.status, Date.now() - t, 'ms', await res.text());
}
console.log('ok');
