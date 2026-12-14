// Unit tests for the pure memory/RAG functions inside index.html (between the <brain> markers).
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const src = html.split('// <brain>')[1].replace(/^.*\n/, '').split('// </brain>')[0];
const B = new Function(src + '; return { newMem, normalizeMem, zoneOf, logMoment, favouriteZone, detectHabits, matchTactics, retrieveMoments };')();

// old saved memory and junk both load
const old = B.normalizeMem({ runs: 2, first: { ruby: 1 }, caught: [[1, 2]] });
assert.equal(old.runs, 2); assert.equal(old.first.ruby, 1);
assert.deepEqual(old.moments, []); assert.deepEqual(old.caught, [[1, 2]]); assert.deepEqual(old.heat, {});
assert.equal(B.normalizeMem(null).runs, 0); assert.equal(B.normalizeMem('junk').runs, 0); assert.equal(B.normalizeMem([1]).runs, 0);

const zones = [{ name: 'west hall', x: -8, z: 0 }, { name: 'east hall', x: 8, z: 0 }];
assert.equal(B.zoneOf(zones, -6, 1), 'west hall');

// log keeps the last 60
const m = B.newMem();
for (let i = 0; i < 70; i++) B.logMoment(m, { ev: 'steal', what: 'ruby', zone: 'east hall', left: 3 });
assert.equal(m.moments.length, 60);

// retrieval ranks same zone + same targets-left first
const r = B.newMem();
B.logMoment(r, { ev: 'power', zone: 'west hall', left: 1 });
B.logMoment(r, { ev: 'steal', what: 'ruby', zone: 'east hall', left: 2 });
B.logMoment(r, { ev: 'caught', zone: 'vault', left: 4, power: false });
const top = B.retrieveMoments(r, { zone: 'east hall', left: 2, power: true }, 2);
assert.equal(top.length, 2);
assert.equal(top[0], 'The thief stole the ruby in the east hall with 2 targets left');

// habits -> counters
const h = B.detectHabits({ ...B.newMem(), runs: 3, powerFirst: 2, hides: { plantA: 2 } }, id => id === 'plantA' ? 'potted palm' : id);
assert.ok(h.some(s => /power/i.test(s)));
assert.ok(h.includes('Hides behind the potted palm'));
const t = B.matchTactics(h);
assert.ok(t.includes('Check the potted palm on every patrol.'));
assert.deepEqual(B.detectHabits(B.newMem()), []);

// favourite zone needs 2 runs, 60 s of data and a 30% share; the entrance never counts
assert.equal(B.favouriteZone({ ...B.newMem(), runs: 1, heat: { vault: 100 } }), null);
assert.equal(B.favouriteZone({ ...B.newMem(), runs: 2, heat: { vault: 40, lobby: 30, entrance: 500 } }), 'vault');
assert.equal(B.favouriteZone({ ...B.newMem(), runs: 2, heat: { a: 20, b: 20, c: 20, d: 20 } }), null);
console.log('brain ok');
