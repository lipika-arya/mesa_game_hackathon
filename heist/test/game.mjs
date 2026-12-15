// Headless game test: runs the real game module from index.html with real three.js, faking only WebGL and the DOM.
// usage: node test/game.mjs <level 1-3> <scenario>      (env MEM='{"heist.mem2": "..."}' seeds localStorage)
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const [, , lvlArg = '1', scenario = 'play'] = process.argv;
const html = fs.readFileSync(path.join(here, '..', 'index.html'), 'utf8');
let src = html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
for (const [a, b] of [
  ['new THREE.WebGLRenderer(', 'new globalThis.FakeRenderer('],
  ['new THREE.PMREMGenerator(renderer)', '({ fromScene: () => ({ texture: null }) })'],
  ['new EffectComposer(renderer)', 'new globalThis.FakeComposer()'],
  ['window.__heist = { ', 'window.__heist = { scene, '],
]) { if (!src.includes(a)) throw new Error('harness: game code changed, missing ' + a); src = src.replace(a, b); }
const out = path.join(here, `.game-${process.pid}.mjs`); // inside heist/ so 'three' resolves from heist/node_modules
fs.writeFileSync(out, src);
process.on('exit', () => { try { fs.unlinkSync(out); } catch {} });

// ---- browser stubs ----
const log = [];
const el = id => ({ id, style: { setProperty() {}, cssText: '' }, classList: { _s: new Set(), toggle(c, v) { (v ?? !this._s.has(c)) ? this._s.add(c) : this._s.delete(c); }, add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); } },
  textContent: '', value: '', checked: false, _html: '', set innerHTML(v) { this._html = v; if (id === 'flash' || id === 'resCard') log.push(`[${id}] ` + v.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160)); }, get innerHTML() { return this._html; },
  animate() {}, _l: {}, addEventListener(t, f) { (this._l[t] ||= []).push(f); }, fire(t, e) { (this._l[t] || []).forEach(f => f(e)); }, remove() {}, onclick: null, oninput: null, onchange: null, dataset: {}, className: '', firstElementChild: { style: {} }, setPointerCapture() {}, querySelectorAll: () => [] });
const els = {};
const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : k === 'measureText' ? s => ({ width: String(s).length * 30 }) : () => {}, set: (t, k, v) => { t[k] = v; return true; } });
globalThis.window = globalThis;
globalThis.document = {
  getElementById: id => els[id] ||= el(id),
  createElement: () => ({ width: 0, height: 0, getContext: () => ctx }),
  querySelectorAll: () => [], addEventListener() {}, fonts: { load: () => Promise.resolve() }, hidden: false,
};
const winL = {}; globalThis.addEventListener = (t, f) => { (winL[t] ||= []).push(f); }; globalThis.fireWin = (t, e) => (winL[t] || []).forEach(f => f(e));
globalThis.innerWidth = 390; globalThis.innerHeight = 844; globalThis.devicePixelRatio = 2;
const store = {}; globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
store['heist.prog'] = JSON.stringify({ unlocked: 3, best: {}, stars: {} }); // all levels unlocked for testing
if (process.env.MEM) Object.assign(store, JSON.parse(process.env.MEM));
const api = scenario.startsWith('api');
globalThis.location = { search: `?lvl=${lvlArg}&go=1`, pathname: '/', protocol: api ? 'http:' : 'file:', href: api ? 'http://test/index.html' : 'file:///index.html' };
const calls = [];
// character models come from disk (NOCHARS=1 tests the procedural fallback); the planner API is faked
globalThis.fetch = (url, opt) => {
  const m = String(url).match(/\/assets\/([\w.-]+\.(glb|dat))$/);
  if (m) { if (process.env.NOCHARS) return Promise.reject(new Error('offline')); const b = fs.readFileSync(path.join(here, '..', 'assets', m[1])); return Promise.resolve({ ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }); }
  if (!api) return Promise.reject(new Error('offline'));
  calls.push({ url, body: JSON.parse(opt.body) }); return globalThis.fakeFetch(url, opt);
};
globalThis.FakeRenderer = class { constructor() { this.shadowMap = {}; this.capabilities = { getMaxAnisotropy: () => 1 }; this.info = { render: {} }; } setPixelRatio() {} setSize() {} render() {} setAnimationLoop(cb) { globalThis.__loop = cb; } };
// any Web Audio call returns another stub, so every sound code path runs without a sound card
const anode = new Proxy(function () {}, { get: (o, k) => k === 'currentTime' ? 0 : k === 'state' ? 'running' : k === 'sampleRate' || k === 'length' ? 8 : anode, apply: () => anode, construct: () => anode, set: () => true });
globalThis.AudioContext = anode;
globalThis.FakeComposer = class { setPixelRatio() {} addPass() {} setSize() {} render() {} };

await import(pathToFileURL(out).href);
const H = globalThis.__heist, G = H.G;
H.AU.init(); if (!H.AU.ctx) { console.log('FAIL: audio did not start'); process.exit(1); }
let now = 0;
// a read clue pauses on a card: log it and close it like a player pressing Got it
const frame = (ms = 1000 / 60) => { now += ms; H.frame(now); if (G.state === 'read') { log.push('[note] ' + document.getElementById('noteTitle').textContent + ': ' + document.getElementById('noteText').textContent); H.closeNote(); } };
const step = sec => { for (let i = 0; i < sec * 60; i++) frame(); };
const it = id => H.interact.find(i => i.id === id);
const fail = m => { console.log('FAIL:', m); console.log(log.slice(-12).join('\n')); process.exit(1); };
const P = () => H.player;
const stealth = () => { G.safeT = 999; G.sus = 0; };

// drive the player to an interactable and wait until its action completes
function doIt(id, { run = true, expectDone = true, maxT = 40 } = {}) {
  const x = it(id); if (!x) fail('no interactable ' + id);
  P().run = run; P().pending = x; P().path = H.findPath(P().x, P().z, x.sx, x.sz);
  const before = { done: x.done, power: G.power, cd: x.cd };
  for (let t = 0; t < maxT * 60; t++) {
    if (run && !G.tired && P().path.length) P().run = true; // like holding RUN: picks up again after catching breath
    stealth(); frame();
    if (G.state !== 'play') break;
    const changed = x.type === 'power' ? G.power !== before.power : x.type === 'distract' ? x.cd > 0 : x.done !== before.done;
    if (changed && !P().act) return true;
  }
  if (expectDone) fail(`${id} not completed (state=${G.state}, pos=${P().x.toFixed(2)},${P().z.toFixed(2)}, path=${P().path.length}, act=${!!P().act})`);
  return false;
}
// walk to an interactable, start its action and run until cond() holds
function useIt(id, cond, maxT = 40) {
  const x = it(id); if (!x) fail('no interactable ' + id);
  P().run = true; P().pending = x; P().path = H.findPath(P().x, P().z, x.sx, x.sz);
  for (let t = 0; t < maxT * 60 && G.state === 'play'; t++) { stealth(); frame(); if (cond() && !P().act) return; }
  fail(`${id} not used (pos=${P().x.toFixed(2)},${P().z.toFixed(2)}, path=${P().path.length})`);
}
// read every clue, then make one wrong attempt (buzzer must send a guard) and solve each keypad / switch group
function puzzles() {
  const pz = L.puzzle || [];
  for (const d of pz) if (d.type === 'clue') { doIt(d.id); if (!log.some(l => l.includes(d.name))) fail('clue text not shown for ' + d.id); }
  const hint = document.getElementById('hintT').textContent + ' ' + document.getElementById('hintN').textContent;
  for (const d of pz.filter(d => d.type === 'keypad')) {
    const code = H.codeFor[d.item]; if (!hint.includes(code.split('').join(' ')) && !H.puzzleHint().includes(code.split('').join(' '))) fail('hint does not show the code ' + code + ': ' + hint);
    const door = L.doors.find(x => x.needs === d.item);
    useIt(d.id, () => H.pad()); [...code].forEach((c, i) => H.padKey(i ? c : String((+c + 1) % 10)));
    if (G.items[d.item] || H.pad()) fail('wrong code accepted or keypad still open');
    if (!H.guards().some(g => g.state === 'investigate')) fail('wrong code did not send a guard');
    useIt(d.id, () => H.pad()); [...code].forEach(c => H.padKey(c));
    if (!G.items[d.item]) fail('right code rejected');
    step(1.5); if (door && !it(door.id).done) fail('keypad did not open ' + door.id);
  }
  for (const item of [...new Set(pz.filter(d => d.type === 'switch').map(d => d.item))]) {
    const ord = H.orderFor[item];
    useIt(ord[1], () => !it(ord[1]).on && log.some(l => l.includes('Wrong order')));
    if (G.items[item]) fail('wrong order accepted');
    for (const id of ord) useIt(id, () => it(id).on || G.items[item]);
    if (!G.items[item]) fail('right order not accepted for ' + item);
  }
  if (L.lasers && L.lasers.off && H.lasersOn()) fail('lasers still on after ' + L.lasers.off);
}
function walk(x, z, maxT = 30) { P().path = H.findPath(P().x, P().z, x, z); P().pending = null; for (let t = 0; t < maxT * 60 && G.state === 'play'; t++) { stealth(); frame(); if (!P().path.length) break; } }

step(2);
if (G.state !== 'play') fail('not playing after go=1, state=' + G.state);
const L = H.L;
console.log(`L${L.id} ${L.name} / ${scenario}`);

const S = {
  play() {
    for (const id of L.loot.filter(d => !d.vault && d.type !== 'key').map(d => d.id)) doIt(id);
    const key = L.loot.find(d => d.type === 'key');
    if (L.doors.length) {
      if (!key && !(L.puzzle || []).some(d => d.item === L.doors[0].needs)) fail('door without key or puzzle');
      doIt(L.doors[0].id, { expectDone: false, maxT: 15 });
      if (it(L.doors[0].id).done) fail('door opened without key');
      if (L.id === 2) { doIt('power', { expectDone: false, maxT: 15 }); if (!G.power) fail('power cut through a locked door'); }
      if (key) { doIt(key.id); if (!G.items[key.item]) fail('key not in inventory'); doIt(L.doors[0].id); }
    } else if (key) doIt(key.id);
    if (L.power.needs) { doIt('power', { expectDone: false, maxT: 20 }); if (!G.power) fail('power cut without ' + L.power.needs); }
    puzzles();
    for (const d of L.distract) {
      doIt(d.id);
      if (!H.guards().some(g => g.state !== 'patrol')) console.log('  note: no guard in range of ' + d.id);
    }
    for (let i = 0; i < 60 && (G.tired || G.stamina < 0.95); i++) step(0.5); // catch your breath: the blackout run needs stamina
    doIt('power'); if (G.power) fail('power not cut');
    doIt(L.loot.find(d => d.vault).id);
    if (L.lockdown && G.lockT == null) fail('lockdown did not start');
    if (L.tutorial && H.tut && H.tut.i < H.tutSteps().length - 1) fail('tutorial stuck at step ' + (H.tut.i + 1) + ': ' + H.tutSteps()[H.tut.i][0]);
    walk(0, 8.7);
    if (G.state !== 'over' || !log.some(l => l.startsWith('[resCard]') && /COMPLETE/.test(l))) fail('did not win; state=' + G.state);
    const prog = JSON.parse(store['heist.prog']), mem = JSON.parse(store['heist.mem2']);
    if (!(prog.best[L.id] > 0) || !mem[L.id] || mem[L.id].runs !== 1) fail('progress or memory not saved');
    console.log('  win, time left', G.time.toFixed(1), 'score', G.score);
    const achv = JSON.parse(store['heist.achv'] || '{}'); if (!achv.ghost || !achv.untouched) fail('achievements not awarded: ' + Object.keys(achv));
    const res = document.getElementById('resCard').innerHTML;
    if (/planner|Claude|local guard rules/i.test(res)) fail('technical planner wording shown to the player when the AI did not re-plan');
    if (!/What the guards learned/.test(res)) fail('no guard-memory summary on the result');
  },
  laser() {
    if (!L.lasers) return;
    if (L.doors.length) { G.items[L.doors[0].needs] = true; doIt(L.doors[0].id); }
    if (L.lasers.backup) { G.power = false; G.powerT = 60; } // backup lasers stay on in a power cut
    const lives = G.lives;
    walk(0, L.lasers.z - 0.8, 20); step(2);
    if (G.lives !== lives - 1) fail('laser did not catch (lives ' + G.lives + ')');
    if (Math.hypot(P().x, P().z - 7.5) > 0.5) fail('not respawned at the entrance');
  },
  idle() {
    for (let s = 0; s < 180 && G.state === 'play'; s++) step(1);
    if (!['play', 'over'].includes(G.state)) fail('bad state ' + G.state);
  },
  caught() {
    const g = H.guards()[0];
    for (let k = 0; k < 6 && G.state === 'play' && G.lives === 3; k++) {
      P().x = g.x + Math.sin(g.yaw) * 2; P().z = g.z + Math.cos(g.yaw) * 2; P().prevZ = P().z; P().path = [];
      H.startAction(it(L.loot[0].id)); step(3);
    }
    if (!G.spotted && G.lives === 3) fail('never noticed by a guard');
  },
  controls() {
    const cv = document.getElementById('c'), pe = (x, y) => ({ pointerId: 1, clientX: x, clientY: y, preventDefault() {} });
    P().x = -3; P().z = 2; P().prevZ = 2; const z0 = P().z;
    cv.fire('pointerdown', pe(200, 600)); cv.fire('pointermove', pe(200, 560)); step(1.5);
    if (!(P().z < z0 - 1) || P().run) fail('half push should walk forward');
    cv.fire('pointermove', pe(200, 480)); step(1);
    if (!P().run) fail('full push should run');
    cv.fire('pointerup', pe(200, 480)); step(0.5);
    if (P().curSpeed > 0) fail('player keeps moving after release');
    cv.fire('pointerdown', pe(200, 600)); cv.fire('pointermove', pe(120, 600)); step(8); cv.fire('pointerup', pe(120, 600));
    if (P().x < -11.7 || !H.ok(...H.toCell(P().x, P().z))) fail('walked through the wall');
    cv.fire('pointerdown', pe(250, 450)); cv.fire('pointerup', pe(251, 451));
    if (!P().path.length) fail('tap did not set a path');
    step(4);
    const xk = P().x; fireWin('keydown', { key: 'd' }); step(1); fireWin('keyup', { key: 'd' }); step(0.3);
    if (!(P().x > xk + 0.8)) fail('keyboard did not move');
  },
  memory() {
    const hunter = H.guards()[L.hunter], habit = H.analyse(H.mem()[L.id]);
    if (!habit) fail('no habit found from seeded memory');
    const reach = hunter.route.every((p, i) => hunter.route.length === 1 || H.findPath(...hunter.route[(i + hunter.route.length - 1) % hunter.route.length], ...p).length > 0);
    if (!reach) fail('hunter route not walkable');
    if (!/Guard intel/.test(document.getElementById('briefCard').innerHTML)) fail('no guard intel on the briefing');
    console.log('  habit', habit.kind, '->', hunter.name, hunter.route.length, 'points');
    step(30);
  },
  // the same 2 real seconds must give the same distance and the same clock at any frame rate
  fps() {
    const res = [];
    P().fixed = true; // guests can bump the player; that is not what this test measures
    for (const fps of [60, 10]) {
      P().x = -3; P().z = 2; P().path = []; const t0 = G.time, x0 = P().x;
      for (let i = 0; i < fps * 2; i++) { stealth(); H.guards().forEach(g => { g.state = 'patrol'; }); P().path = [[-11, 2]]; frame(1000 / fps); }
      res.push([t0 - G.time, x0 - P().x]);
    }
    console.log('  60 fps:', res[0].map(v => v.toFixed(2)).join(' s, '), 'm | 10 fps:', res[1].map(v => v.toFixed(2)).join(' s, '), 'm');
    if (Math.abs(res[0][1] - res[1][1]) > 0.1 || Math.abs(res[0][0] - res[1][0]) > 0.05) fail('game speed depends on frame rate');
  },
  // legs must stand still while stealing
  anim() {
    const x = it(L.loot[0].id); P().pending = x; P().path = H.findPath(P().x, P().z, x.sx, x.sz);
    for (let i = 0; i < 1200; i++) { stealth(); frame(); if (P().act && P().act.t > 0.6) break; }
    if (!P().act) fail('steal never started');
    if (P().curSpeed > 0 || P().amp > 0.1) fail('legs walk during a steal (amp ' + P().amp.toFixed(2) + ')');
  },
  abilities() {
    const g = H.guards()[0], hold = () => H.guards().forEach(q => { q.state = 'pause'; q.t = 99; q.path = []; q.scanT = 0; });
    G.safeT = 999;
    // sneak: slow and silent
    P().x = -3; P().z = 2; P().path = []; const x0 = P().x;
    fireWin('keydown', { key: 'c' }); fireWin('keydown', { key: 'd' }); step(1); fireWin('keyup', { key: 'd' }); fireWin('keyup', { key: 'c' });
    const sd = P().x - x0; if (!(sd > 0.5 && sd < 1)) fail('sneak speed wrong: ' + sd.toFixed(2));
    // stamina: running empties it, then you walk until 35%
    fireWin('keydown', { key: 'Shift' }); fireWin('keydown', { key: 'a' }); step(5.5);
    if (!G.tired || P().run) fail('stamina did not run out (' + G.stamina.toFixed(2) + ')');
    fireWin('keyup', { key: 'a' }); fireWin('keyup', { key: 'Shift' }); step(2);
    if (G.tired) fail('stamina did not recover');
    // hide: unseen from afar, seen up close
    const pl = H.interact.find(i => i.type === 'hide' && !i.done && H.findPath(P().x, P().z, i.sx, i.sz).length);
    if (!pl) fail('no reachable hiding spot');
    walk(pl.sx, pl.sz); stealth(); hold(); H.startAction(pl); step(1);
    if (P().hidden !== pl) fail('did not hide');
    // a direction with a clear walkable line out to 3.5 m (so nothing blocks the view)
    const clear = an => { for (let r = 0.5; r <= 3.5; r += 0.25) if (!H.ok(...H.toCell(pl.sx + Math.sin(an) * r, pl.sz + Math.cos(an) * r))) return false; return true; };
    let an = 0; for (let k = 0; k < 32 && !clear(an); k++) an = k * Math.PI / 16;
    const ux = Math.sin(an), uz = Math.cos(an), ul = 1;
    const look = r => { G.safeT = 0; G.sus = 0; hold(); g.x = pl.sx + ux / ul * r; g.z = pl.sz + uz / ul * r; g.yaw = Math.atan2(P().x - g.x, P().z - g.z); g.scan = 0; frame(); return g.seeing; };
    if (look(3.5)) fail('guard saw a hidden player from 3.5 m');
    if (!look(1.1)) fail('guard missed a hidden player at 1.1 m ' + JSON.stringify({ an, g: [g.x, g.z, g.yaw, g.scan, g.half, g.range, g.state], p: [P().x, P().z], los: H.lineSight(g.x, g.z, P().x, P().z) }));
    G.safeT = 999; fireWin('keydown', { key: 'w' }); frame(); fireWin('keyup', { key: 'w' });
    if (P().hidden) fail('moving did not leave the hiding spot');
    // throw a coin: spends one, a nearby guard checks the landing spot
    G.coins = 2; P().x = 0; P().z = 2; P().path = []; P().yaw = Math.PI; hold();
    g.x = 0; g.z = -5; g.state = 'patrol'; g.path = [];
    H.throwCoin(); H.throwCoin(); step(1.5);
    if (G.thrown !== 1) fail('throw count ' + G.thrown + ' (cooldown should block the second)');
    if (H.flying.length) fail('coin still flying');
    if (!['investigate', 'search', 'pause'].includes(g.state) || g.state === 'pause' && g.t === 99) fail('guard ignored the coin (' + g.state + ')');
    // caught: hands up, then back to the entrance
    P().x = 3; P().z = 0; H.caught('guard', g.name);
    if (!P().handsUp || P().x !== 3) fail('no hands-up freeze');
    step(1.5); if (P().handsUp || Math.hypot(P().x, P().z - 7.5) > 0.5) fail('did not respawn after the freeze');
  },
  // static merge cuts draw calls; tap targets still work; auto quality drops to low on slow frames
  perf() {
    let meshes = 0, casters = 0, people = 0; const ppl = new Set(H.agents.map(a => a.h.g)); H.scene.traverse(o => { if (o.isMesh && o.visible) { let p = o; while (p && !ppl.has(p)) p = p.parent; if (p) { people++; return; } meshes++; if (o.castShadow) casters++; } });
    console.log('  scenery meshes', meshes, 'shadow casters', casters, '| people meshes', people, 'in', H.agents.length, 'people');
    if (meshes > 150) fail('too many meshes after merge: ' + meshes);
    const skinned = H.agents.filter(a => a.h.mixer).length;
    if (!process.env.NOCHARS && skinned !== H.agents.length) fail(`only ${skinned} of ${H.agents.length} people are skinned`);
    if (H.interact.some(i => i.hit && i.hit.visible)) fail('tap boxes still rendered');
    const x = H.interact.find(i => i.type === 'loot'); P().x = x.sx; P().z = x.sz + 2;
    for (let i = 0; i < 300; i++) { stealth(); frame(40); }
    if (!H.lowQ) fail('auto quality did not drop at 25 fps');
  },
  ui() {
    H.openSettings('pause');
    const q = document.getElementById('sQual'); q.value = 'low'; q.onchange({ target: q });
    if (!H.lowQ) fail('choosing Low did not apply');
    const mu = document.getElementById('sMusic'); mu.oninput({ target: { value: '0.2' } });
    if (JSON.parse(store['heist.settings']).music !== 0.2) fail('settings not saved');
    q.value = 'high'; q.onchange({ target: q }); if (H.lowQ) fail('choosing High did not apply');
    H.prog().stars = { 1: 3 }; store['heist.outfit'] = JSON.stringify('gown');
    const old = P().h; H.dressPlayer(); step(0.5);
    if (P().h === old || !P().h.g.parent || old.g.parent) fail('outfit not swapped');
  },
  // phase 2: sitting, searching, the kiosk, jumping, the codes notebook, camera lock-on and camera alarms
  phase2() {
    // sit on a free bench seat, blend in, stand up by moving
    const seat = H.interact.find(i => i.type === 'seat' && !i.poi.busy); if (!seat) fail('no free seat');
    P().x = seat.sx; P().z = seat.sz; P().prevZ = P().z; P().path = []; stealth(); frame(); H.startAction(seat); step(1); // next to it, so no guest takes it first
    if (!P().sit || seat.poi.busy !== P()) fail('did not sit down');
    fireWin('keydown', { key: 'w' }); frame(); frame(); fireWin('keyup', { key: 'w' });
    if (P().sit || seat.poi.busy) fail('moving did not stand up');
    // every searchable piece of furniture and terminal does its job
    for (const d of H.L.search || []) {
      const x = it(d.id), c0 = G.coins;
      if (x.type === 'terminal') { P().x = x.sx; P().z = x.sz; P().prevZ = P().z; P().path = []; stealth(); frame(); H.startAction(x); step(1.5); }
      else { doIt(d.id, { run: false, expectDone: false, maxT: 30 }); step(0.6); }
      if (x.type === 'terminal') { if (!(x.cd > 0) || !H.routeLines.length) fail(d.id + ' did not show the patrol routes'); }
      else if (!x.done || x.openK < 1) fail(d.id + ' not searched / not opened');
      else if (d.gives === 'coins' && G.coins - c0 < d.n) fail(d.id + ' gave ' + (G.coins - c0) + ' coins');
      else if (d.gives === 'rota' && !H.routeLines.length) fail(d.id + ' rota did not show routes');
    }
    // a jump lifts the body and is noticed by a guard who sees it
    P().x = 0; P().z = 2; P().prevZ = 2; P().path = []; P().act = null; P().yaw = 0; step(0.2);
    const g = H.guards()[0]; g.x = 0; g.z = -1; g.yaw = 0; g.scan = 0; g.state = 'pause'; g.t = 99; g.path = []; g.half = 1.4; // wide view so his head scan cannot hide the jumps
    G.safeT = 0; G.sus = 0; G.spotT = 0; H.jump(); step(0.25);
    if (!(P().jumpT > 0) || !(P().h.rig.position.y > 0.05)) fail('jump did not lift the player');
    const livesJ = G.lives; let seenJ = false;
    for (let k = 0; k < 4; k++) { step(0.7); H.jump(); seenJ ||= G.sus > 0 || g.state === 'chase' || G.lives < livesJ; } // one hop is shorter than the reaction delay; jumping about in view is not
    if (!seenJ) fail('a guard watching did not notice repeated jumping');
    step(1); if (P().jumpT !== 0 || Math.abs(P().h.rig.position.y) > 0.01) fail('did not land');
    stealth(); g.x = 8; g.z = 8; g.state = 'patrol'; step(2); P().handsUp = false; G.respawnT = 0; // jumping about in view may have got the thief caught: let the respawn finish
    // the notebook: reading a clue saves it, only what was found is shown
    const clue = H.interact.find(i => i.type === 'clue' && !i.done);
    if (clue) {
      doIt(clue.id, { run: false });
      const rec = JSON.parse(store['heist.codes'] || '[]')[0]; if (!rec) fail('codes not saved after reading a clue');
      const p = rec.puzzles.find(q => q.found); if (!p || !p.clues.length) fail('read clue missing from the notebook');
      for (const q of rec.puzzles) if (!q.found && !q.solved && q.value) fail('unsolved puzzle value leaked: ' + q.name);
      H.openCodes(true); if (G.state !== 'paused' || !document.getElementById('codesList').innerHTML.includes(p.name)) fail('notebook did not open');
      H.closeCodes(); if (G.state !== 'play') fail('notebook did not resume the game');
    }
    // cameras: one that sees an odd act locks on and turns to follow; a suspicious thief in view rings the alarm
    const c = H.cams[0];
    P().x = c.x + Math.sin(c.base) * 4; P().z = c.z + Math.cos(c.base) * 4;
    if (!H.ok(...H.toCell(P().x, P().z))) { P().x = c.x + Math.sin(c.base) * 3; P().z = c.z + Math.cos(c.base) * 3; }
    for (const q of H.guards()) { q.x = 11; q.z = 8; q.path = []; q.state = 'pause'; q.t = 99; } // out of the way: only the camera is being tested
    P().prevZ = P().z; P().path = []; G.safeT = 0; G.power = true; let locked = false;
    for (let i = 0; i < 12 * 60 && !locked; i++) { G.sus = 50; G.safeT = 0; for (const q of H.guards()) { q.x = 11; q.z = 8; q.path = []; q.state = 'pause'; q.t = 99; } frame(); locked = c.lockT > 0; }
    if (!locked) fail('camera never locked on');
    G.sus = 90; frame(); frame();
    if (!(G.camAlarmT > 0) || !(G.strobeT > 0)) fail('camera did not raise the alarm');
    console.log('  sat, searched', (H.L.search || []).length, 'things, jumped, notebook ok, camera locked on and alarmed');
  },
  // regressions from the phase 3 review: two thumbs, the joystick after a clue, shadows on Low, frame-rate-free head scans
  edge() {
    const cv = document.getElementById('c'), stickEl = document.getElementById('stick'), pe = (id, x, y) => ({ pointerId: id, clientX: x, clientY: y, preventDefault() {} });
    H.settings.stick = 'fixed'; H.applyControls(); frame();
    const base = [82, innerHeight - 12 - 82];
    let sx = 0, sz = 4; // a spot with 2 m of clear floor ahead (towards -z)
    find: for (const z of [4, 3, 5, 2]) for (const x of [-3, 3, -6, 6, -1.5, 1.5, -9, 9]) { let ok = true; for (let d = 0; d <= 2; d += 0.25) if (!H.ok(...H.toCell(x, z - d))) ok = false; if (ok) { sx = x; sz = z; break find; } }
    P().x = sx; P().z = sz; P().prevZ = sz; P().path = []; stealth(); const z0 = P().z;
    cv.fire('pointerdown', pe(1, base[0], base[1])); cv.fire('pointermove', pe(1, base[0], base[1] - 50)); // left thumb pushes up
    step(0.3); cv.fire('pointerdown', pe(2, 300, 300)); cv.fire('pointerup', pe(2, 300, 300)); // right thumb taps
    cv.fire('pointermove', pe(1, base[0], base[1] - 52)); step(1);
    if (!(P().z < z0 - 1)) fail('a tap with the other thumb stopped the joystick');
    if (H.camZoom !== H.camZoom || Math.abs(H.camZoom - (H.settings.zoom || 1)) > 0.01) fail('the second thumb changed the zoom');
    cv.fire('pointerup', pe(1, base[0], base[1] - 52)); step(0.2);
    const clue = H.interact.find(i => i.type === 'clue' && !i.done);
    if (clue) { doIt(clue.id, { run: false }); if (!stickEl.classList.contains('fixed')) fail('fixed joystick hidden after reading a clue'); }
    H.setQuality('low'); H.arriveGuest(); const g = H.agents[H.agents.length - 1]; let cast = false; g.h.g.traverse(o => { if (o.isMesh && o.castShadow) cast = true; });
    if (cast) fail('a guest arriving on Low casts a shadow');
    H.setQuality('high');
  },
  // detection pacing: a short glance costs nothing, a brief steal in view warns ("?") but does not start a chase,
  // and only staying in view while stealing gets you chased
  pacing() {
    const g = H.guards()[0], others = H.guards().slice(1); g.half = 1.4; // wide view: the guard's normal head scan must not hide the thief in this test
    let spot = null; for (const [x, z] of [[0, 3], [-3, 3], [3, 3], [0, 5], [-6, 4], [6, 4]]) if (H.ok(...H.toCell(x, z)) && H.ok(...H.toCell(x, z - 3)) && H.lineSight(x, z - 3, x, z)) { spot = [x, z]; break; }
    if (!spot) fail('no open spot for the pacing test');
    const park = () => { for (const q of others) { q.x = 11; q.z = 8; q.path = []; q.state = 'pause'; q.t = 99; } for (const c of H.cams) c.lockT = 0; G.power = false; G.powerT = 99; }; // only this guard watches
    const place = () => { P().x = spot[0]; P().z = spot[1]; P().prevZ = P().z; P().path = []; P().act = null; P().stealing = false; g.x = spot[0]; g.z = spot[1] - 3; g.yaw = 0; g.scan = 0; g.state = 'pause'; g.t = 99; g.path = []; park(); };
    G.safeT = 0; G.sus = 0; G.spotT = 0; place();
    for (let i = 0; i < 30; i++) { place(); frame(); } // half a second in view, standing still
    if (G.sus > 0) fail('a half-second glance raised suspicion: ' + G.sus.toFixed(1));
    G.sus = 0; G.spotT = 0; const loot = H.interact.find(i => i.type === 'loot' && !i.done);
    const steal = sec => { for (let i = 0; i < sec * 60; i++) { place(); P().act = { it: loot, t: 0 }; P().stealing = true; frame(); P().act = null; } };
    steal(1.5);     if (g.state === 'chase' || G.sus >= 65) fail('1.5 s of stealing in view already started a chase (suspicion ' + G.sus.toFixed(0) + ')');
    if (!(G.sus > 0)) fail('stealing in plain view did not raise suspicion at all');
    const lives0 = G.lives; let chased = false; for (let k = 0; k < 5 && !chased; k++) { steal(1); chased = g.state === 'chase' || G.lives < lives0 || G.state !== 'play'; }
    if (!chased) fail('6.5 s of stealing in plain view never started a chase (suspicion ' + G.sus.toFixed(0) + ')'); // crowd cover can slow it, never stop it
    console.log('  glance ok, 1.5 s steal warns, longer steal gets chased');
  },
  // every treasure can be used from any walkable side, not just its one stand point
  sides() {
    const bad = [];
    for (const x of H.interact.filter(i => i.type === 'loot' || i.type === 'key')) {
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4; let spot = null;
        for (let r = 0.7; r <= 1.3 && !spot; r += 0.1) { const px = x.x + Math.sin(a) * r, pz = x.z + Math.cos(a) * r; if (H.ok(...H.toCell(px, pz)) && H.findPath(0, 7.5, px, pz).length) spot = [px, pz]; }
        if (!spot) continue;
        P().x = spot[0]; P().z = spot[1]; P().prevZ = P().z; P().path = []; P().act = null; stealth(); frame(); frame();
        if (!document.getElementById('actBtn').classList.contains('on')) bad.push(x.id + '@' + Math.round(a * 180 / Math.PI));
      }
    }
    if (bad.length) fail('no action button from ' + bad.length + ' sides: ' + bad.join(' '));
    // E from the far side steals in place, facing the object (no walk round to the front)
    const x = H.interact.find(i => i.type === 'loot' && !i.vault && !i.done);
    const back = x.spots.reduce((b, q) => Math.hypot(q[0] - x.sx, q[1] - x.sz) > Math.hypot(b[0] - x.sx, b[1] - x.sz) ? q : b);
    if (Math.hypot(back[0] - x.sx, back[1] - x.sz) < 1) fail('no far-side spot for ' + x.id);
    P().x = back[0]; P().z = back[1]; P().prevZ = P().z; P().path = []; G.respawnT = 0; P().handsUp = false; stealth(); frame();
    fireWin('keydown', { key: 'e' }); if (!P().act) fail('E did not start the steal: ' + x.id + ' ' + JSON.stringify(back) + ' btn=' + document.getElementById('actBtn').innerHTML + ' path=' + P().path.length);
    const facing = Math.abs(Math.atan2(Math.sin(P().yaw - Math.atan2(x.x - P().x, x.z - P().z)), Math.cos(P().yaw - Math.atan2(x.x - P().x, x.z - P().z))));
    if (facing > 0.1) fail('not facing the object');
    let walked = false; for (let i = 0; i < 300 && !x.done; i++) { stealth(); frame(); if (P().path.length) walked = true; }
    if (!x.done || walked) fail("steal from the far side failed or walked the player round");
  },
  // Claude planner reachable: the plan moves guards and the radio line is queued; the request carries RAG context
  async api() {
    globalThis.fakeFetch = (url, opt) => { const b = JSON.parse(opt.body); return Promise.resolve({ ok: true, json: () => Promise.resolve({ patrol: { [b.guards[0]]: b.zones[1] }, line: 'Kim here. Watching the middle.' }) }); };
    H.memFor && 0; H.askPlanner(); await new Promise(r => setTimeout(r, 20)); step(0.1);
    if (calls.length !== 1) fail('expected 1 planner call, got ' + calls.length);
    const b = calls[0].body;
    for (const k of ['habits', 'memories', 'tactics', 'zones', 'guards', 'playerZone', 'left']) if (!(k in b)) fail('request missing ' + k);
    const g = H.guards()[0];
    if (g.aiZone !== b.zones[1]) fail('guard did not take the planned zone');
    if (!g.route.every(p => H.findPath(g.x, g.z, ...p).length)) fail('planned route not walkable');
    if (!G.aiPlans) fail('plan not counted');
    console.log('  planned', g.name, '->', g.aiZone);
  },
  // planner unreachable: two failures, then no more calls, game keeps running
  async apifail() {
    globalThis.fakeFetch = () => Promise.reject(new Error('offline'));
    for (let i = 0; i < 4; i++) { H.askPlanner(); await new Promise(r => setTimeout(r, 10)); step(1); }
    if (calls.length !== 2) fail('expected 2 calls before giving up, got ' + calls.length);
    step(30); if (G.state !== 'play') fail('game stopped after planner failures');
  },
};
if (!S[scenario]) fail('unknown scenario ' + scenario);
await S[scenario]();
console.log('  OK');
process.exit(0);
