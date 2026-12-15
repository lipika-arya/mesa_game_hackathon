
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

// ================= levels =================
// Every level shares the same hall shell (x -12..12, z -9..9, vault alcove at the back) and the same engine.
// What changes: theme, props, treasures, security, guards and the new mechanic.
const LEVELS = [
  {
    id: 1, name: 'Museum Gala', diff: 'Easy', time: 240, guardRange: 6.5, susMul: 1, tutorial: true,
    story: 'A charity gala at the city museum. Three famous gems and the Crown are on show tonight.',
    mission: ['Steal the 3 gems from their glass cases', 'Read the 3 painting plaques to piece together the vault code', 'Type the code on the vault keypad to open the gate', 'Cut the power at the fuse box and take the Crown', 'Walk out through the exit'],
    tip: '<b>Learn the basics:</b> stand near other guests to hide. Guards only get suspicious when you act strange in their view. Reading a plaque looks innocent; a wrong code does not.',
    opening: 'Quiet gala tonight. Let us keep it that way.', control: 'Cameras are live. Vault lasers are armed.',
    theme: { amb: 'glass', floor: 'marble', wall: 0xf4ede1, wain: 0xdccbb0, carpet: [0x8e1b2e, -4, 9], vaultFloor: 0x6b1a2a, ped: 0x7a1830, bg: 0xcfdeea, sun: 0xfff0d8, sky: 0xfff8ec, ground: 0xcdb99b },
    props: [['pillar', -6, -6.5], ['pillar', 6, -6.5], ['pillar', -6, 6.5], ['pillar', 6, 6.5],
      ['plant', -11, -8], ['plant', 11, -8], ['plant', -11, 8], ['plant', 11, 8], ['plant', -2, 8.3], ['plant', 2, 8.3],
      ['statue', -4.5, 5], ['statue', 4.5, 5], ['bench', -8, 1.5], ['bench', 8, 1.5], ['bench', 0, 6],
      ['rope', -4.2, 4.2, -7.5, 'STAFF ONLY'], ['sign', 'THE CROWN', 0, 2.8, -12.98]],
    paintings: [[-12, -6], [-12, -1], [-12, 4], [12, -6], [12, -1], [12, 4], [-7.5, -9], [7.5, -9]],
    walls: [],
    doors: [{ id: 'vaultgate', name: 'Vault gate', x: 0, z: -9.15, w: 5.8, d: 0.2, h: 2.4, needs: 'vaultcode', sx: 0, sz: -8.1 }],
    puzzle: [
      { type: 'keypad', id: 'vaultpad', name: 'Vault keypad', label: 'vault code', x: -3.35, z: -8.97, sx: -3.35, sz: -8.1, item: 'vaultcode' },
      { type: 'clue', id: 'plaqueA', name: 'Painting plaque', model: 'plaque', where: 'under the paintings', x: -11.97, z: 4, sx: -11, sz: 4, for: 'vaultcode', part: 0, text: 'Pencilled on the plaque: the {n} digit of the vault code is {v}.' },
      { type: 'clue', id: 'plaqueB', name: 'Painting plaque', model: 'plaque', where: 'under the paintings', x: 11.97, z: -1, sx: 11, sz: -1, for: 'vaultcode', part: 1, text: 'Pencilled on the plaque: the {n} digit of the vault code is {v}.' },
      { type: 'clue', id: 'plaqueC', name: 'Painting plaque', model: 'plaque', where: 'under the paintings', x: 7.5, z: -8.97, sx: 7.5, sz: -8.1, for: 'vaultcode', part: 2, text: 'Pencilled on the plaque: the {n} digit of the vault code is {v}.' },
    ],
    loot: [
      { id: 'emerald', name: 'Emerald', model: 'gem', base: 'case', x: -8, z: -4, pts: 300, col: [0.2, 1.8, 0.7], hex: '#2bd67b' },
      { id: 'sapphire', name: 'Sapphire', model: 'gem', base: 'case', x: 8, z: -4, pts: 300, col: [0.3, 0.8, 2.2], hex: '#4d9bff' },
      { id: 'ruby', name: 'Ruby', model: 'gem', base: 'case', x: 0, z: 1.5, pts: 300, col: [2.2, 0.25, 0.4], hex: '#ff4d6d' },
      { id: 'crown', name: 'Crown', model: 'crown', base: 'pedestal', x: 0, z: -11.6, sx: 0, sz: -10.4, pts: 1000, vault: true, col: [1.2, 0.9, 0.3], hex: '#ffd166', dur: 2.5 },
    ],
    power: { model: 'fuse', name: 'Fuse box', x: -11.8, z: -5, sx: -11, sz: -5, uses: 99, T: 12, cool: 20 },
    distract: [],
    search: [{ id: 'cupboard', name: 'Staff cupboard', model: 'cupboard', x: -11.73, z: -2.9, sx: -10.95, sz: -2.9, gives: 'coins', n: 3 },
      { id: 'kiosk', name: 'Visitor kiosk', model: 'kiosk', x: -9.5, z: 8.25, sx: -9.5, sz: 7.4, gives: 'rota' }],
    lasers: { z: -10.1, half: 2.8 },
    cams: [{ x: 11.4, z: -8.4, lx: 7, lz: -3 }],
    guards: [
      { name: 'Officer Kim', route: [[-9, -7], [-2.5, -6.4], [-3, -1.5], [-9.6, -1.2], [-10, 6.6], [-3, 7.4], [-2.4, 3.4]] },
      { name: 'Officer Vega', route: [[9, -7], [2.5, -6.4], [3, -1.5], [9.6, -1.2], [10, 6.6], [3, 7.4], [2.4, 3.4]] },
    ], hunter: 1,
    restricted: [[-4.3, -13, 4.3, -7.4]],
    zones: [['entrance', 0, 7], ['centre', 0, 0], ['west hall', -8, -1.5], ['east hall', 8, -1.5], ['west gallery', -9, 5], ['east gallery', 9, 5], ['fuse box', -10.6, -5], ['vault', 0, -10.4]],
    crowd: { visitors: 7, seated: 3, tour: [[0, 3.1], [-4.5, 6.6], [-8, -2.6], [-7.5, -6.8], [8, -2.6], [4.5, 6.6]], child: true, cleaner: [[-7, 7.6], [6, 7.6]], waiters: 1 },
    pois: [],
  },
  {
    id: 2, name: 'Bank Lobby', diff: 'Medium', time: 240, guardRange: 6.8, susMul: 1.1,
    story: 'Meridian National Bank, late opening night. The vault documents prove the owner is a crook.',
    mission: ['Grab the 2 cash bags behind the counter', 'Steal the access card from the manager desk, and read the sticky note beside it', 'Open the security room and flip the 3 breakers in the right order', 'Shut the system down at the console and take the vault documents', 'Get out within 40 s, before the lockdown'],
    tip: '<b>New: distractions.</b> Kick the vending machine or jam the ATM. Nearby guards walk over to check it, so you can slip behind the counter.',
    opening: 'Busy night at the bank. Eyes open, people.', control: 'Two cameras on the teller area. Security room is locked.',
    theme: { amb: 'typing', floor: 'slate', wall: 0xf0f3f6, wain: 0xa9b8c6, trim: 'steel', carpet: [0x1d3557, -3.2, 9], vaultFloor: 0x5a636e, ped: 0x6b7784, bg: 0xd3e1ec, sun: 0xfdfcf6, sky: 0xf6faff, ground: 0xbac4ce },
    props: [['counter', 0, -4, 16, 0.8],
      ['pillar', -5, -1.5], ['pillar', 5, -1.5], ['pillar', -5, 5.5], ['pillar', 5, 5.5],
      ['bench', -2.6, 4.2], ['bench', 2.6, 4.2],
      ['plant', -11, 8], ['plant', -2, 8.3], ['plant', 2, 8.3], ['plant', -11, -8], ['plant', 11, -8],
      ['desk', -9, 5, 1.8, 0.9], ['table', -4.5, -6.6], ['table', 4.5, -6.6], ['deposit'], ['sign', 'VAULT', 0, 2.8, -12.98]],
    paintings: [[-12, -1.8], [12, -5.5]],
    walls: [[7.5, 3, 0.25, 2], [7.5, 7.5, 0.25, 3], [9.825, 2, 4.65, 0.25]],
    doors: [{ id: 'secdoor', name: 'Security door', x: 7.5, z: 5, w: 0.2, d: 2, needs: 'card', sx: 6.6, sz: 5 }],
    loot: [
      { id: 'cashA', name: 'Cash bag', model: 'cash', base: 'none', x: -4.5, z: -6.6, sx: -4.5, sz: -5.5, y: 0.9, pts: 300, col: [0.4, 1.6, 0.6], hex: '#7bd389' },
      { id: 'cashB', name: 'Cash bag', model: 'cash', base: 'none', x: 4.5, z: -6.6, sx: 4.5, sz: -5.5, y: 0.9, pts: 300, col: [0.4, 1.6, 0.6], hex: '#7bd389' },
      { id: 'card', name: 'Access card', type: 'key', item: 'card', model: 'card', base: 'none', x: -9, z: 5, sx: -9, sz: 6.05, y: 0.76, pts: 100, col: [0.3, 1.4, 2.2], hex: '#4cc9f0', where: 'on the manager desk (front left)', dur: 1.5 },
      { id: 'docs', name: 'Vault documents', model: 'docs', base: 'pedestal', x: 0, z: -11.6, sx: 0, sz: -10.4, pts: 1000, vault: true, col: [1.6, 1.3, 0.6], hex: '#f1e3c6', dur: 2.5 },
    ],
    power: { model: 'console', name: 'Security console', x: 10.9, z: 5, sx: 9.9, sz: 5, uses: 99, T: 14, cool: 25, guardAt: [6.2, 5], needs: 'override' },
    puzzle: [
      { type: 'clue', id: 'sticky', name: 'Sticky note', model: 'note', where: 'on the manager desk', x: -8.45, z: 4.8, y: 0.77, sx: -8.45, sz: 6.05, for: 'override', text: 'Sticky note: "Override reset, breakers in this order: {v}."' },
      { type: 'switch', id: 'brkA', name: 'Breaker', label: 'A', x: 8.7, z: 2.2, sx: 8.7, sz: 3.1, item: 'override', group: 'breakers' },
      { type: 'switch', id: 'brkB', name: 'Breaker', label: 'B', x: 9.8, z: 2.2, sx: 9.8, sz: 3.1, item: 'override', group: 'breakers' },
      { type: 'switch', id: 'brkC', name: 'Breaker', label: 'C', x: 10.9, z: 2.2, sx: 10.9, sz: 3.1, item: 'override', group: 'breakers' },
    ],
    distract: [{ id: 'vending', model: 'vending', name: 'Vending machine', verb: 'KICK', x: -11.55, z: 1, sx: -10.7, sz: 1 },
      { id: 'atm', model: 'atm', name: 'ATM', verb: 'JAM', x: 11.6, z: -1, sx: 10.8, sz: -1 }],
    search: [{ id: 'deskdrawer', name: 'Desk drawer', model: 'drawer', x: -9.68, z: 5.45, sx: -9.68, sz: 6.1, gives: 'coins', n: 3 },
      { id: 'filing', name: 'Filing cabinet', model: 'locker', x: -11.75, z: 3.3, sx: -11.0, sz: 3.3, gives: 'rota' }],
    lasers: { z: -8.8, half: 2.8 },
    lockdown: 40,
    cams: [{ x: -11.4, z: -8.4, lx: -4, lz: -5 }, { x: 11.4, z: -8.4, lx: 4, lz: -5 }],
    guards: [
      { name: 'Officer Kim', route: [[-10, 7], [-3, 7.2], [5.8, 7.2], [5.8, 0.5], [-2, 0.8], [-10, -1.5]] },
      { name: 'Officer Vega', route: [[-10.5, -6.5], [-3, -7.6], [3, -7.6], [10.5, -6.5]] },
      { name: 'Officer Diaz', route: [[-10, -2.6], [-6.5, 2.5], [0, 2.4], [6.4, -2.6], [0, -2.4]] },
    ], hunter: 2,
    restricted: [[-12, -13, 12, -4.5], [7.5, 2, 12, 9]],
    zones: [['entrance', 0, 7.5], ['lobby', 0, 2.5], ['teller area', 0, -6.5], ['manager desk', -8.6, 6.6], ['security room', 9.6, 5.5], ['vending machine', -10.2, 1], ['ATM', 10.2, -1], ['vault', 0, -10.4]],
    crowd: { visitors: 6, seated: 3, cleaner: [[-6, 7.7], [5, 7.7]], waiters: 0, staff: [[-1.6, -5], [1.6, -5]] },
    pois: [[-6, -2.6, -6, -4], [-2, -2.6, -2, -4], [2, -2.6, 2, -4], [6, -2.6, 6, -4], [-10.3, 3, -12, 3], [-7.6, 6.6, -9, 5], [0, 1.2, 0, -4], [3.6, 1, 8, 1], [-3.6, 1.2, -8, 1], [-8, -1.2, -12, -1.2]],
  },
  {
    id: 3, name: 'Palace Ball', diff: 'Hard', time: 240, guardRange: 7.2, susMul: 1.2,
    story: 'A royal ball. The Royal Sceptre sits in a locked treasury, watched by the best guards in the country.',
    mission: ['Steal the Tiara and the Necklace', "Take the royal keys and read the letter in the King's study (back left)", 'Unlock the treasury door', 'Pull the 4 laser seals around the ballroom in the order the letter gives', 'Cut the power to blind the cameras (2 uses only), take the Sceptre and escape'],
    tip: '<b>New: join the dancers.</b> Walking inside a dancing group hides you almost completely. The treasury lasers run on a backup battery: only the seal levers turn them off.',
    opening: 'Their Majesties expect a perfect evening. Stay sharp.', control: 'Treasury sealed. Breaker room is off limits.',
    theme: { amb: 'glass', floor: 'checker', wall: 0xf5e9d6, wain: 0xd9bf8c, carpet: [0x5a189a, 5.6, 9], vaultFloor: 0x3a1650, ped: 0x4c1580, bg: 0xdcd6e8, sun: 0xffecd0, sky: 0xfff4e6, ground: 0xcbb69c },
    props: [['pillar', -7, -1.2], ['pillar', 7, -1.2], ['pillar', -7, 6.6], ['pillar', 7, 6.6],
      ['bench', -10, 4.5], ['bench', 10, 4.5],
      ['plant', -11, 8], ['plant', 11, 8], ['plant', -2, 8.3], ['plant', 2, 8.3],
      ['desk', -10.2, -6, 0.9, 1.8], ['crate', 9.6, -8.1], ['crate', 10.6, -4.1],
      ['chandelier', 0, 1.5], ['chandelier', -4.5, -1], ['chandelier', 4.5, -1], ['chandelier', -4.5, 5], ['chandelier', 4.5, 5],
      ['rope', -3.5, 3.5, -7.5, 'ROYAL STAFF ONLY'], ['sign', 'ROYAL TREASURY', 0, 2.8, -12.98]],
    paintings: [[-12, -0.8], [-12, 6], [12, -0.8], [12, 6], [-5.3, -9], [5.3, -9]],
    walls: [[-7.5, -7.9, 0.25, 2.2], [-7.5, -4.1, 0.25, 2.2], [-9.825, -3, 4.65, 0.25], [7.5, -7.9, 0.25, 2.2], [7.5, -4.1, 0.25, 2.2], [9.825, -3, 4.65, 0.25]],
    doors: [{ id: 'treasury', name: 'Treasury door', x: 0, z: -9.15, w: 5.8, d: 0.2, h: 2.4, needs: 'keys', sx: 0, sz: -8.1 }],
    loot: [
      { id: 'tiara', name: 'Tiara', model: 'tiara', base: 'case', x: -9.5, z: 1.2, pts: 300, col: [1.6, 0.8, 2.0], hex: '#e0aaff' },
      { id: 'necklace', name: 'Necklace', model: 'necklace', base: 'case', x: 9.5, z: 1.2, pts: 300, col: [0.4, 0.9, 2.2], hex: '#4d9bff' },
      { id: 'keys', name: 'Royal keys', type: 'key', item: 'keys', model: 'keys', base: 'none', x: -10.2, z: -6, sx: -9.2, sz: -6, y: 0.78, pts: 100, col: [1.6, 1.2, 0.3], hex: '#ffd166', where: "in the King's study (back left)", dur: 1.5 },
      { id: 'sceptre', name: 'Royal Sceptre', model: 'sceptre', base: 'pedestal', x: 0, z: -11.9, sx: 0, sz: -10.8, pts: 1500, vault: true, col: [2.0, 0.4, 0.6], hex: '#ff4d6d', dur: 2.5 },
    ],
    power: { model: 'fuse', name: 'Breaker', x: 11.8, z: -6, sx: 11, sz: -6, uses: 2, T: 12, cool: 25 },
    distract: [{ id: 'champagne', model: 'champagne', name: 'Champagne tower', verb: 'TOPPLE', x: -4.5, z: 7.4, sx: -4.5, sz: 6.2 }],
    search: [{ id: 'studydrawer', name: 'Study drawer', model: 'drawer', x: -9.75, z: -6.68, sx: -9.12, sz: -6.68, gives: 'rota' },
      { id: 'sideboard', name: 'Sideboard', model: 'cupboard', x: 11.73, z: -1.9, sx: 10.95, sz: -1.9, gives: 'coins', n: 3 }],
    lasers: { z: -10.1, half: 2.8, backup: true, off: 'seals' },
    puzzle: [
      { type: 'clue', id: 'letter', name: 'Royal letter', model: 'letter', where: "in the King's study", x: -10.2, z: -5.35, y: 0.78, sx: -9.2, sz: -5.35, for: 'seals', text: 'Royal letter: "To silence the treasury lasers, pull the seals in this order: {v}."' },
      { type: 'switch', id: 'sealI', name: 'Laser seal', label: 'I', x: -11.97, z: 2.6, sx: -11.1, sz: 2.6, item: 'seals', group: 'laser seals' },
      { type: 'switch', id: 'sealII', name: 'Laser seal', label: 'II', x: 11.97, z: 2.6, sx: 11.1, sz: 2.6, item: 'seals', group: 'laser seals' },
      { type: 'switch', id: 'sealIII', name: 'Laser seal', label: 'III', x: -4.25, z: -8.97, sx: -4.25, sz: -8.1, item: 'seals', group: 'laser seals' },
      { type: 'switch', id: 'sealIV', name: 'Laser seal', label: 'IV', x: 4.25, z: -8.97, sx: 4.25, sz: -8.1, item: 'seals', group: 'laser seals' },
    ],
    cams: [{ x: -3.4, z: -8.7, lx: 0, lz: -4 }, { x: 11.4, z: 8.4, lx: 8, lz: 1 }],
    guards: [
      { name: 'Officer Kim', route: [[-6.3, -8.2], [-6.3, -2.2], [-10, 0], [-10, 7.2], [-5.5, 7.6], [-5.8, 1]] },
      { name: 'Officer Vega', route: [[6.3, -8.2], [6.3, -2.2], [10, 0], [10, 7.2], [5.5, 7.6], [5.8, 1]] },
      { name: 'Officer Diaz', route: [[-2.4, -7.9], [2.4, -7.9], [0, -6]] },
      { name: 'Officer Novak', route: [[-4.2, -2.6], [4.2, -2.6], [4.4, 5.6], [-4.4, 5.6]] },
    ], hunter: 3,
    restricted: [[-12, -9, -7.5, -3], [7.5, -9, 12, -3], [-3.5, -13, 3.5, -7.4]],
    zones: [['entrance', 0, 7.5], ['ballroom', 0, 2], ['west gallery', -10, 3], ['east gallery', 10, 3], ["King's study", -9.8, -6], ['breaker room', 9.8, -6], ['champagne tower', -4.5, 6], ['treasury', 0, -10.8]],
    crowd: { visitors: 4, seated: 3, waiters: 2, dancers: 3 },
    dancePath: [[-3.5, -0.5], [0, -1], [3.5, -0.5], [4, 2], [3.5, 4.5], [0, 5], [-3.5, 4.5], [-4, 2]],
    pois: [[-5.3, -7.3, -5.3, -9], [5.3, -7.3, 5.3, -9], [-9, 6.4, -12, 6.4], [9, 6.4, 12, 6.4], [-5.8, 3, -8, 3], [5.8, 3, 8, 3]],
  },
];

// ================= guard brain: memory, habits, RAG retrieval =================
// <brain> pure functions (no DOM, no three.js). test/brain.test.mjs extracts this block and tests it.
const newMem = () => ({ runs: 0, first: {}, powerFirst: 0, caught: [], distract: {}, moments: [], heat: {}, hides: {} });
function normalizeMem(raw) {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}, m = newMem();
  m.runs = +o.runs || 0; m.powerFirst = +o.powerFirst || 0;
  for (const k of ['first', 'distract', 'heat', 'hides']) if (o[k] && typeof o[k] === 'object') for (const [id, n] of Object.entries(o[k])) m[k][id] = +n || 0;
  if (Array.isArray(o.caught)) m.caught = o.caught.filter(p => Array.isArray(p) && p.length === 2).slice(-20);
  if (Array.isArray(o.moments)) m.moments = o.moments.filter(x => x && typeof x === 'object').slice(-60);
  return m;
}
function zoneOf(zones, x, z) {
  let best = zones[0], bd = Infinity;
  for (const zn of zones) { const d = (zn.x - x) ** 2 + (zn.z - z) ** 2; if (d < bd) { bd = d; best = zn; } }
  return best ? best.name : '';
}
function logMoment(m, e) {
  m.moments.push({ ev: e.ev, what: e.what || '', zone: e.zone, left: e.left, alert: e.alert || 0, power: e.power !== false });
  if (m.moments.length > 60) m.moments.splice(0, m.moments.length - 60);
}
const topOf = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0] || [];
// the zone the player spends at least 30% of their time in (not counting the entrance), once there are 2+ runs
function favouriteZone(m) {
  const ent = Object.entries(m.heat).filter(([z]) => z !== 'entrance'), tot = ent.reduce((s, [, n]) => s + n, 0);
  if (m.runs < 2 || tot < 60) return null;
  const [z, n] = ent.sort((a, b) => b[1] - a[1])[0];
  return n / tot >= 0.3 ? z : null;
}
function detectHabits(m, name = id => id) {
  const H = [];
  const [f, fn] = topOf(m.first); if (fn >= 2) H.push(`Usually steals the ${name(f)} first`);
  if (m.powerFirst >= 2) H.push(`Cuts the power before stealing anything (${m.powerFirst} of ${m.runs} heists)`);
  const [d, dn] = topOf(m.distract); if (dn >= 2) H.push(`Relies on the ${name(d)} as a distraction`);
  const [h, hn] = topOf(m.hides); if (hn >= 2) H.push(`Hides behind the ${name(h)}`);
  const cz = {}; for (const e of m.moments) if (e.ev === 'caught') cz[e.zone] = (cz[e.zone] || 0) + 1;
  const [c, cn] = topOf(cz); if (cn >= 2) H.push(`Often gets caught in the ${c}`);
  const fav = favouriteZone(m); if (fav) H.push(`Spends most of the heist in the ${fav}`);
  return H;
}
const TACTICS = [
  [/steals the (.+) first/i, 'Start the shift guarding the $1.'],
  [/power/i, 'Post a guard at the power source early, and cover the vault when the lights go out.'],
  [/distraction/i, 'Send only one guard to check each noise. The rest hold their posts.'],
  [/hides behind the (.+)$/i, 'Check the $1 on every patrol.'],
  [/caught in the (.+)$/i, 'Keep a guard sweeping the $1.'],
  [/most of the heist in the (.+)$/i, 'Patrol the $1 more often.'],
];
function matchTactics(habits) {
  const out = [];
  for (const h of habits) for (const [re, counter] of TACTICS) { const mm = h.match(re); if (mm) { out.push(counter.replace('$1', mm[1] || '')); break; } }
  return out;
}
const EV_TEXT = { steal: w => `stole the ${w}`, power: () => 'cut the power', caught: () => 'was caught', distract: w => `used the ${w}`, hide: w => `hid behind the ${w}`, coin: () => 'threw a coin to distract a guard', puzzle: w => `worked the ${w}` };
// RAG: the stored moments most like now. Same zone +2, same number of targets left +1, same power state +1; ties go to the newest.
function retrieveMoments(m, now, k = 3) {
  return m.moments
    .map((e, i) => ({ e, i, s: (e.zone === now.zone ? 2 : 0) + (e.left === now.left ? 1 : 0) + (e.power === now.power ? 1 : 0) }))
    .sort((a, b) => b.s - a.s || b.i - a.i).slice(0, k)
    .map(({ e }) => `The thief ${(EV_TEXT[e.ev] || (() => e.ev))(e.what)} in the ${e.zone} with ${e.left} target${e.left === 1 ? '' : 's'} left${e.power ? '' : ' during a power cut'}`);
}
// </brain>

// ================= progress + memory =================
// ---- native app glue (Capacitor) ----
// In the Android and iOS apps, heist-app installs the App, Haptics and Preferences plugins; in a browser NATIVE is null
// and the web fallbacks run. Saves live in localStorage and are mirrored to native Preferences, which the system does
// not clear, and restored from there at start if the web view's storage was wiped (iOS may do that when space runs low).
const NATIVE = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() ? window.Capacitor.Plugins || {} : null;
const SAVE_KEYS = ['heist.prog', 'heist.mem2', 'heist.settings', 'heist.outfit', 'heist.achv', 'heist.tut', 'heist.codes', 'heist.api'];
if (NATIVE && NATIVE.Preferences) {
  try { await Promise.race([Promise.all(SAVE_KEYS.map(async k => { if (localStorage.getItem(k) == null) { const r = await NATIVE.Preferences.get({ key: k }); if (r && r.value != null) localStorage.setItem(k, r.value); } })), new Promise(r => setTimeout(r, 1500))]); } catch {}
}
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
const save = (k, v) => {
  const s = JSON.stringify(v);
  try { localStorage.setItem(k, s); } catch {}
  if (NATIVE && NATIVE.Preferences && SAVE_KEYS.includes(k)) NATIVE.Preferences.set({ key: k, value: s }).catch(() => {});
};
const TOUCH = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const settings = { music: 0.5, sfx: 0.8, mute: false, vibe: true, quality: 'auto', stick: TOUCH ? 'fixed' : 'float', btn: 'm', lefty: false, ...load('heist.settings', {}) };
let prog = load('heist.prog', { unlocked: 1, best: {}, stars: {} });
let mem = load('heist.mem2', {});
for (const k of Object.keys(mem)) mem[k] = normalizeMem(mem[k]);
const Q = new URLSearchParams(location.search);
const LID = Math.max(1, Math.min(+Q.get('lvl') || prog.unlocked, prog.unlocked, LEVELS.length));
const L = LEVELS[LID - 1], T = L.theme, P = L.power;
L.zones = L.zones.map(([name, x, z]) => ({ name, x, z }));
const memFor = () => (mem[L.id] ||= newMem());

// ================= renderer, scene, lights =================
const canvas = document.getElementById('c');
const renderer = new globalThis.FakeRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const PR = Math.min(devicePixelRatio, TOUCH && Math.min(innerWidth, innerHeight) < 500 ? 1.5 : 1.75); // phones: 1.5 is sharp enough and much cheaper
renderer.setPixelRatio(settings.quality === 'low' ? 1 : PR);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
const scene = new THREE.Scene();
scene.background = new THREE.Color(T.bg);
scene.fog = new THREE.Fog(T.bg, 34, 80);
const pmrem = ({ fromScene: () => ({ texture: null }) });
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
const ENV_I = 0.5; scene.environmentIntensity = ENV_I;
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
const HEMI_I = 0.95, SUN_I = 1.5, FILL_I = 0.45;
const hemi = new THREE.HemisphereLight(T.sky, T.ground, HEMI_I); scene.add(hemi);
const sun = new THREE.DirectionalLight(T.sun, SUN_I);
sun.position.set(6, 16, 8); sun.target.position.set(0, 0, -2);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005;
Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 40 });
scene.add(sun, sun.target);
// soft light from the camera so people's fronts and faces read from the high view instead of turning into silhouettes
const fill = new THREE.DirectionalLight(0xfff4e6, FILL_I); camera.add(fill, fill.target); fill.position.set(0, 2, 0); fill.target.position.set(0, 0, -1); scene.add(camera);
const emergency = new THREE.PointLight(0xff2030, 0, 30, 1); emergency.position.set(0, 5, -2); scene.add(emergency);

const composer = new globalThis.FakeComposer();
composer.setPixelRatio(settings.quality === 'low' ? 1 : PR);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.4, 0.35, 1.6));
composer.addPass(new OutputPass());

// wait for the font so signs drawn into textures use it
await Promise.race([Promise.all([document.fonts.load('700 60px Manrope'), document.fonts.load('700 40px "Cormorant Garamond"')]), new Promise(r => setTimeout(r, 1500))]);

// ================= helpers =================
const mats = {};
const M = (c, o) => { const k = c + JSON.stringify(o || {}); return mats[k] || (mats[k] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o })); };
const GOLD = new THREE.MeshStandardMaterial({ color: 0xffc94a, metalness: 1, roughness: 0.25, emissive: 0x3a2400 });
const STEEL = new THREE.MeshStandardMaterial({ color: 0xaab4c0, metalness: 1, roughness: 0.3 });
const TRIM = T.trim === 'steel' ? STEEL : GOLD;
const SILVER = new THREE.MeshStandardMaterial({ color: 0xdfe3e8, metalness: 1, roughness: 0.18 });
const CRYSTAL = new THREE.MeshStandardMaterial({ color: 0xf3f8ff, transparent: true, opacity: 0.5, roughness: 0.02, metalness: 0.1, depthWrite: false });
const CHAMPAGNE = new THREE.MeshStandardMaterial({ color: 0xf3d77a, transparent: true, opacity: 0.85, roughness: 0.1, emissive: 0x2a1c00 });
// a champagne flute: foot, stem, bowl with wine in it
function flute(x = 0, y = 0, z = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.004, 14), CRYSTAL); foot.position.y = 0.002; g.add(foot);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.07, 6), CRYSTAL); stem.position.y = 0.037; g.add(stem);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.012, 0.1, 14, 1, true), CRYSTAL); bowl.position.y = 0.12; g.add(bowl);
  const wine = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.011, 0.065, 12), CHAMPAGNE); wine.position.y = 0.1; g.add(wine);
  return g;
}
const glowMat = (r, g, b) => { const m = new THREE.MeshBasicMaterial({ toneMapped: false }); m.color.setRGB(r, g, b); return m; };
const GLOWS = {}, glowS = (r, g, b) => GLOWS[r + ',' + g + ',' + b] ||= glowMat(r, g, b); // shared, for lights that never change colour
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SEAT_Y = 0.5; // top of every bench seat
const pick = a => a[Math.floor(Math.random() * a.length)];
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function add(mesh, x, y, z, shadow = true) { mesh.position.set(x, y, z); mesh.castShadow = shadow; mesh.receiveShadow = true; scene.add(mesh); return mesh; }
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// Bake a detailed object's parts into one mesh per material (in the object's own space), so moving props made of
// many pieces (crown, vault wheel, camera head, a tray of glasses) cost a few draw calls instead of dozens.
const _m4 = new THREE.Matrix4();
function bake(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), buckets = new Map(), olds = [];
  root.traverse(o => {
    if (o === root || !o.isMesh || Array.isArray(o.material)) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.applyMatrix4(_m4.multiplyMatrices(inv, o.matrixWorld));
    const key = o.material.uuid + '|' + o.castShadow + '|' + Object.keys(g.attributes).sort().join();
    if (!buckets.has(key)) buckets.set(key, { m: o.material, sh: o.castShadow, gs: [] });
    buckets.get(key).gs.push(g); olds.push(o);
  });
  for (const o of olds) o.parent.remove(o);
  for (const { m, sh, gs } of buckets.values()) { const mesh = new THREE.Mesh(gs.length > 1 ? mergeGeometries(gs) : gs[0], m); mesh.castShadow = sh; mesh.receiveShadow = true; root.add(mesh); }
  return root;
}

// ================= navigation grid =================
const X0 = -12, Z0 = -13, CELL = 0.5, COLS = 48, ROWS = 44;
const walk = new Uint8Array(COLS * ROWS), blockSight = new Uint8Array(COLS * ROWS).fill(1);
const toCell = (x, z) => [Math.floor((x - X0) / CELL), Math.floor((z - Z0) / CELL)];
const ok = (c, r) => c >= 0 && r >= 0 && c < COLS && r < ROWS && walk[r * COLS + c] === 1;
function markRect(arr, x1, z1, x2, z2, v) {
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const x = X0 + (c + 0.5) * CELL, z = Z0 + (r + 0.5) * CELL;
    if (x >= x1 && x <= x2 && z >= z1 && z <= z2) arr[r * COLS + c] = v;
  }
}
function markCircle(arr, cx, cz, rad, v) {
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const x = X0 + (c + 0.5) * CELL, z = Z0 + (r + 0.5) * CELL;
    if ((x - cx) ** 2 + (z - cz) ** 2 <= rad * rad) arr[r * COLS + c] = v;
  }
}
markRect(walk, -11.6, -8.6, 11.6, 8.6, 1); markRect(walk, -2.6, -12.6, 2.6, -8.4, 1);
markRect(blockSight, -11.9, -8.9, 11.9, 8.9, 0); markRect(blockSight, -2.9, -12.9, 2.9, -8.5, 0);
const INF = 0.32;
// thin walls must still cover at least one cell so they block sight
const sightRect = (x, z, w, d) => { const a = Math.max(w, 0.5) / 2, b = Math.max(d, 0.5) / 2; return [x - a, z - b, x + a, z + b]; };
function obstacle(kind, x, z, a, b, tall) {
  if (kind === 'c') { markCircle(walk, x, z, a + INF, 0); if (tall) markCircle(blockSight, x, z, a, 1); }
  else { markRect(walk, x - a / 2 - INF, z - b / 2 - INF, x + a / 2 + INF, z + b / 2 + INF, 0); if (tall) markRect(blockSight, ...sightRect(x, z, a, b), 1); }
}
function nearestOk(c, r) {
  if (ok(c, r)) return [c, r];
  for (let d = 1; d < 30; d++) for (let dc = -d; dc <= d; dc++) for (let dr = -d; dr <= d; dr++) {
    if (Math.max(Math.abs(dc), Math.abs(dr)) === d && ok(c + dc, r + dr)) return [c + dc, r + dr];
  }
  return null;
}
function lineWalk(x1, z1, x2, z2) {
  const n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 0.2);
  for (let i = 1; i <= n; i++) { const [c, r] = toCell(x1 + (x2 - x1) * i / n, z1 + (z2 - z1) * i / n); if (!ok(c, r)) return false; }
  return true;
}
function lineSight(x1, z1, x2, z2) {
  const n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 0.25);
  for (let i = 1; i < n; i++) { const [c, r] = toCell(x1 + (x2 - x1) * i / n, z1 + (z2 - z1) * i / n); if (c < 0 || r < 0 || c >= COLS || r >= ROWS || blockSight[r * COLS + c]) return false; }
  return true;
}
function heapPush(h, f, n) { h.push([f, n]); let i = h.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; [h[p], h[i]] = [h[i], h[p]]; i = p; } }
function heapPop(h) {
  const top = h[0], last = h.pop();
  if (h.length) { h[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < h.length && h[l][0] < h[m][0]) m = l; if (r < h.length && h[r][0] < h[m][0]) m = r; if (m === i) break; [h[m], h[i]] = [h[i], h[m]]; i = m; } }
  return top;
}
function findPath(sx, sz, tx, tz) {
  const s = nearestOk(...toCell(sx, sz)), t = nearestOk(...toCell(tx, tz));
  if (!s || !t) return [];
  const N = COLS * ROWS, g = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
  const si = s[1] * COLS + s[0], ti = t[1] * COLS + t[0], heap = [];
  const hfn = i => { const dc = Math.abs(i % COLS - t[0]), dr = Math.abs(((i / COLS) | 0) - t[1]); return Math.max(dc, dr) + 0.414 * Math.min(dc, dr); };
  g[si] = 0; heapPush(heap, hfn(si), si);
  while (heap.length) {
    const [, i] = heapPop(heap);
    if (i === ti) break;
    if (closed[i]) continue; closed[i] = 1;
    const c = i % COLS, r = (i / COLS) | 0;
    for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) {
      if (!dc && !dr) continue;
      const nc = c + dc, nr = r + dr;
      if (!ok(nc, nr) || (dc && dr && (!ok(c + dc, r) || !ok(c, r + dr)))) continue;
      const ni = nr * COLS + nc, ng = g[i] + (dc && dr ? 1.414 : 1);
      if (ng < g[ni]) { g[ni] = ng; from[ni] = i; heapPush(heap, ng + hfn(ni), ni); }
    }
  }
  if (si !== ti && from[ti] < 0) return [];
  const cells = []; for (let i = ti; i !== -1 && i !== si; i = from[i]) cells.push(i);
  const pts = cells.reverse().map(i => [X0 + (i % COLS + 0.5) * CELL, Z0 + (((i / COLS) | 0) + 0.5) * CELL]);
  if (ok(...toCell(tx, tz)) && pts.length) pts[pts.length - 1] = [tx, tz];
  // string-pull: keep only the points we cannot see past
  const out = []; let cx = sx, cz = sz, k = 0;
  while (k < pts.length) {
    let far = k;
    for (let j = pts.length - 1; j > k; j--) if (lineWalk(cx, cz, pts[j][0], pts[j][1])) { far = j; break; }
    out.push(pts[far]); [cx, cz] = pts[far]; k = far + 1;
  }
  return out;
}
const cellPoint = (x, z) => { const c = nearestOk(...toCell(x, z)); return c ? [X0 + (c[0] + 0.5) * CELL, Z0 + (c[1] + 0.5) * CELL] : [x, z]; };

// ================= textures =================
function floorTex(kind) {
  return canvasTex(512, 512, (x) => {
    if (kind === 'checker') {
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? `hsl(40,30%,${87 + Math.random() * 4}%)` : `hsl(345,18%,${19 + Math.random() * 3}%)`; x.fillRect(i * 128, j * 128, 128, 128); }
      x.strokeStyle = 'rgba(200,160,90,.35)'; x.lineWidth = 2; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, 512); x.moveTo(0, i * 128); x.lineTo(512, i * 128); x.stroke(); }
      return;
    }
    const slate = kind === 'slate';
    const n = slate ? 4 : 2, sz = 512 / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = slate ? `hsl(210,9%,${73 + Math.random() * 5}%)` : `hsl(36,26%,${78 + Math.random() * 5}%)`; x.fillRect(i * sz, j * sz, sz, sz); }
    for (let v = 0; v < (slate ? 10 : 26); v++) {
      x.strokeStyle = slate ? `rgba(90,100,112,${rand(0.04, 0.1)})` : `rgba(110,92,78,${rand(0.08, 0.24)})`; x.lineWidth = rand(0.6, 2.2); x.beginPath();
      let px = rand(0, 512), py = rand(0, 512); x.moveTo(px, py);
      for (let s = 0; s < 6; s++) { px += rand(-90, 90); py += rand(-90, 90); x.quadraticCurveTo(px + rand(-40, 40), py + rand(-40, 40), px, py); }
      x.stroke();
    }
    x.strokeStyle = slate ? 'rgba(110,120,132,.35)' : 'rgba(150,130,105,.35)'; x.lineWidth = 3;
    for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * sz, 0); x.lineTo(i * sz, 512); x.moveTo(0, i * sz); x.lineTo(512, i * sz); x.stroke(); }
  });
}
const poolTex = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,240,210,.22)'); g.addColorStop(1, 'rgba(255,240,210,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
const glowTex = canvasTex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
const POOL_M = {}; // one material per brightness, so the light pools merge
function pool(x, z, r, op = 1) { const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), POOL_M[op] ||= new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: op })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.015, z); scene.add(m); return m; }
const glowSprite = (col, s) => { const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); g.scale.set(s, s, 1); return g; };
// ---- paintings: real-looking canvases drawn once per painting (landscapes, seascapes, portraits, still lifes,
// city views and modern work), with brush texture, varnish and a vignette so they read as oil paint ----
const ART_W = 512, ART_H = 384;
const ART_STYLES = { 1: ['landscape', 'seascape', 'portrait', 'stilllife'], 2: ['skyline', 'abstract', 'portrait', 'skyline'], 3: ['royal', 'landscape', 'stilllife', 'royal', 'seascape'] };
let artN = 0;
function strokes(x, w, h, n, hue, sat, lit, a = 0.08, len = 18) {
  for (let i = 0; i < n; i++) { x.strokeStyle = `hsla(${hue + rand(-12, 12)},${sat}%,${lit + rand(-10, 10)}%,${a})`; x.lineWidth = rand(1.5, 4); const px = rand(0, w), py = rand(0, h), an = rand(-0.5, 0.5); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(an) * len, py + Math.sin(an) * len); x.stroke(); }
}
function vgrad(x, y0, y1, stops) { const g = x.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
function blob(x, cx, cy, rx, ry, fill) { x.fillStyle = fill; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill(); }
function ridge(x, w, base, amp, fill, seed) { x.fillStyle = fill; x.beginPath(); x.moveTo(0, base + 200); for (let px = 0; px <= w; px += 8) x.lineTo(px, base - amp * (0.55 + 0.45 * Math.sin(px * 0.013 + seed) * Math.sin(px * 0.031 + seed * 2))); x.lineTo(w, base + 200); x.closePath(); x.fill(); }
function drawArt(x, w, h, style) {
  {
    const warm = rand(20, 45);
    if (style === 'landscape' || style === 'seascape') {
      const dusk = Math.random() < 0.5;
      x.fillStyle = vgrad(x, 0, h * 0.62, dusk ? [[0, '#3c4f7a'], [0.55, '#e7a46a'], [1, '#f6d7a0']] : [[0, '#6f9fd0'], [0.7, '#cfe0ea'], [1, '#f3ead6']]); x.fillRect(0, 0, w, h);
      blob(x, w * rand(0.6, 0.8), h * rand(0.25, 0.4), 26, 26, dusk ? 'rgba(255,214,150,.85)' : 'rgba(255,250,230,.7)');
      for (let i = 0; i < 6; i++) blob(x, rand(0, w), rand(h * 0.08, h * 0.35), rand(40, 90), rand(8, 16), `rgba(255,255,255,${rand(0.15, 0.35)})`);
      if (style === 'landscape') {
        ridge(x, w, h * 0.52, 70, dusk ? '#6d6a86' : '#8aa0b4', 1.3); ridge(x, w, h * 0.6, 45, dusk ? '#5d5a52' : '#6f8a5a', 4.1);
        x.fillStyle = vgrad(x, h * 0.62, h, [[0, '#5d7a3e'], [1, '#2f4523']]); x.fillRect(0, h * 0.62, w, h);
        x.fillStyle = vgrad(x, h * 0.68, h * 0.82, [[0, dusk ? '#e9b47c' : '#a9c6da'], [1, dusk ? '#7c6b6f' : '#5f8094']]); x.beginPath(); x.moveTo(w * 0.35, h * 0.66); x.quadraticCurveTo(w * 0.6, h * 0.72, w * 0.45, h); x.lineTo(w * 0.7, h); x.quadraticCurveTo(w * 0.62, h * 0.72, w * 0.45, h * 0.66); x.fill();
        for (let i = 0; i < 9; i++) { const tx = rand(0, w), ty = rand(h * 0.6, h * 0.9), s = rand(0.6, 1.4); x.fillStyle = '#3a2a1c'; x.fillRect(tx - 2 * s, ty, 4 * s, 26 * s); for (let k = 0; k < 4; k++) blob(x, tx + rand(-12, 12) * s, ty - rand(4, 22) * s, rand(10, 18) * s, rand(10, 16) * s, `hsl(${rand(85, 120)},${rand(25, 40)}%,${rand(18, 32)}%)`); }
        strokes(x, w, h, 900, 100, 30, 35, 0.06);
      } else {
        x.fillStyle = vgrad(x, h * 0.58, h, [[0, dusk ? '#8a7d8f' : '#5f8fb0'], [1, '#1f3550']]); x.fillRect(0, h * 0.58, w, h);
        for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(255,255,255,${rand(0.05, 0.25)})`; x.lineWidth = rand(1, 2.5); const py = rand(h * 0.6, h), px = rand(0, w); x.beginPath(); x.moveTo(px, py); x.lineTo(px + rand(10, 40), py); x.stroke(); }
        for (let b = 0; b < 2; b++) { const bx = rand(w * 0.15, w * 0.75), by = h * rand(0.6, 0.7), s = b ? 0.6 : 1; x.fillStyle = '#3b2717'; x.beginPath(); x.moveTo(bx - 40 * s, by); x.lineTo(bx + 40 * s, by); x.lineTo(bx + 30 * s, by + 12 * s); x.lineTo(bx - 30 * s, by + 12 * s); x.fill(); x.fillStyle = '#f2ead8'; x.beginPath(); x.moveTo(bx, by - 70 * s); x.lineTo(bx, by - 4 * s); x.lineTo(bx + 34 * s, by - 6 * s); x.fill(); x.beginPath(); x.moveTo(bx - 3 * s, by - 60 * s); x.lineTo(bx - 3 * s, by - 6 * s); x.lineTo(bx - 28 * s, by - 8 * s); x.fill(); x.fillStyle = '#2a1d12'; x.fillRect(bx - 1.5 * s, by - 74 * s, 3 * s, 74 * s); }
        strokes(x, w, h, 700, 210, 30, 55, 0.05, 26);
      }
    } else if (style === 'portrait' || style === 'royal') {
      const royal = style === 'royal';
      const bg = x.createRadialGradient(w * 0.5, h * 0.35, 20, w * 0.5, h * 0.5, w * 0.7); bg.addColorStop(0, royal ? '#5a3a2a' : `hsl(${warm},25%,28%)`); bg.addColorStop(1, '#120c08'); x.fillStyle = bg; x.fillRect(0, 0, w, h);
      if (royal) { x.fillStyle = 'rgba(120,20,30,.55)'; x.fillRect(0, 0, w * 0.22, h); x.fillRect(w * 0.78, 0, w, h); }
      const skin = pick(['#e8c4a0', '#d9a77f', '#b07a55', '#f0d2b4']), coat = royal ? '#8e1b2e' : pick(['#1d2333', '#3a2e2a', '#22313a', '#4a2c1a']);
      x.fillStyle = coat; x.beginPath(); x.moveTo(w * 0.18, h); x.quadraticCurveTo(w * 0.22, h * 0.6, w * 0.5, h * 0.58); x.quadraticCurveTo(w * 0.78, h * 0.6, w * 0.82, h); x.fill();
      if (royal) { x.fillStyle = '#f4efe6'; x.beginPath(); x.ellipse(w * 0.5, h * 0.66, w * 0.2, h * 0.07, 0, 0, Math.PI * 2); x.fill(); for (let i = 0; i < 14; i++) blob(x, w * 0.33 + i * w * 0.025, h * 0.66 + rand(-8, 8), 2.5, 4, '#111'); }
      else { x.fillStyle = '#efe9dc'; x.beginPath(); x.moveTo(w * 0.44, h * 0.6); x.lineTo(w * 0.5, h * 0.75); x.lineTo(w * 0.56, h * 0.6); x.fill(); }
      x.fillStyle = skin; x.fillRect(w * 0.46, h * 0.48, w * 0.08, h * 0.12);
      blob(x, w * 0.5, h * 0.38, w * 0.085, h * 0.15, skin);
      const sh = x.createLinearGradient(w * 0.42, 0, w * 0.58, 0); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(40,20,10,.35)'); x.fillStyle = sh; x.beginPath(); x.ellipse(w * 0.5, h * 0.38, w * 0.085, h * 0.15, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = pick(['#2b1d14', '#4a2c1a', '#8d6e63', '#cfc6b8']); x.beginPath(); x.ellipse(w * 0.5, h * 0.29, w * 0.095, h * 0.08, 0, Math.PI, Math.PI * 2); x.fill();
      for (const ex of [-1, 1]) blob(x, w * (0.5 + ex * 0.033), h * 0.37, 4, 2.5, '#2a1a12');
      x.strokeStyle = 'rgba(120,50,40,.6)'; x.lineWidth = 2; x.beginPath(); x.moveTo(w * 0.485, h * 0.455); x.quadraticCurveTo(w * 0.5, h * 0.465, w * 0.515, h * 0.455); x.stroke();
      if (royal) { x.fillStyle = '#e0b84a'; x.beginPath(); x.moveTo(w * 0.42, h * 0.24); for (let i = 0; i <= 4; i++) { x.lineTo(w * (0.42 + i * 0.04), h * (i % 2 ? 0.2 : 0.14)); } x.lineTo(w * 0.58, h * 0.24); x.fill(); for (let i = 0; i < 3; i++) blob(x, w * (0.45 + i * 0.05), h * 0.225, 3, 3, i === 1 ? '#c8102e' : '#2b6cb0'); }
      strokes(x, w, h, 600, warm, 20, 20, 0.05);
    } else if (style === 'stilllife') {
      x.fillStyle = vgrad(x, 0, h, [[0, '#2a2018'], [1, '#14100c']]); x.fillRect(0, 0, w, h);
      x.fillStyle = '#5a3b22'; x.fillRect(0, h * 0.68, w, h); x.fillStyle = '#e9e0cf'; x.beginPath(); x.moveTo(w * 0.1, h * 0.68); x.quadraticCurveTo(w * 0.4, h * 0.62, w * 0.75, h * 0.7); x.lineTo(w * 0.8, h); x.lineTo(w * 0.05, h); x.fill();
      x.fillStyle = '#7b8fa6'; x.beginPath(); x.moveTo(w * 0.42, h * 0.28); x.quadraticCurveTo(w * 0.3, h * 0.5, w * 0.4, h * 0.68); x.lineTo(w * 0.56, h * 0.68); x.quadraticCurveTo(w * 0.66, h * 0.5, w * 0.54, h * 0.28); x.fill();
      for (let i = 0; i < 7; i++) { const a = rand(-1.2, 1.2); x.strokeStyle = '#3d5a2a'; x.lineWidth = 3; x.beginPath(); x.moveTo(w * 0.48, h * 0.3); x.lineTo(w * 0.48 + Math.sin(a) * 70, h * 0.3 - Math.cos(a) * 80); x.stroke(); blob(x, w * 0.48 + Math.sin(a) * 70, h * 0.3 - Math.cos(a) * 80, 14, 12, pick(['#e8d36a', '#d9534f', '#f2f2f2', '#e98fae'])); }
      for (let i = 0; i < 5; i++) { const fx = w * rand(0.2, 0.75), fy = h * rand(0.72, 0.8), r = rand(14, 22), c = pick(['#c0392b', '#e67e22', '#7d9a2e', '#8e44ad', '#f1c40f']); blob(x, fx, fy, r, r, c); blob(x, fx - r * 0.35, fy - r * 0.35, r * 0.3, r * 0.25, 'rgba(255,255,255,.45)'); }
      strokes(x, w, h, 500, 30, 25, 20, 0.05);
    } else if (style === 'skyline') {
      x.fillStyle = vgrad(x, 0, h, [[0, '#1b2a4a'], [0.6, '#d97c5a'], [1, '#f2c48d']]); x.fillRect(0, 0, w, h);
      for (let layer = 0; layer < 2; layer++) for (let bx = -10; bx < w; bx += rand(30, 60)) { const bw = rand(26, 54), bh = rand(80, 230) * (layer ? 1 : 0.7); x.fillStyle = layer ? '#141b2b' : '#3a3f5a'; x.fillRect(bx, h - bh, bw, bh); if (layer) for (let wy = h - bh + 8; wy < h - 6; wy += 10) for (let wx = bx + 4; wx < bx + bw - 4; wx += 8) if (Math.random() < 0.35) { x.fillStyle = `rgba(255,${rand(190, 230)},120,${rand(0.5, 0.9)})`; x.fillRect(wx, wy, 4, 5); } }
      strokes(x, w, h, 400, 220, 20, 40, 0.05);
    } else {
      const pal = pick([['#f2e8d5', '#c8102e', '#1d3557', '#f1c40f', '#111'], ['#ece6da', '#2a9d8f', '#e76f51', '#264653', '#e9c46a']]);
      x.fillStyle = pal[0]; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 7; i++) { x.fillStyle = pal[1 + (i % 4)]; const r = Math.random(); if (r < 0.4) x.fillRect(rand(0, w * 0.8), rand(0, h * 0.8), rand(40, 160), rand(30, 140)); else if (r < 0.7) blob(x, rand(0, w), rand(0, h), rand(20, 70), rand(20, 70), pal[1 + (i % 4)]); else { x.beginPath(); x.moveTo(rand(0, w), rand(0, h)); x.lineTo(rand(0, w), rand(0, h)); x.lineTo(rand(0, w), rand(0, h)); x.fill(); } }
      x.strokeStyle = '#111'; x.lineWidth = 6; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(rand(0, w), 0); x.lineTo(rand(0, w), h); x.stroke(); }
      strokes(x, w, h, 300, 40, 10, 80, 0.04);
    }
    // canvas weave, varnish and vignette
    for (let i = 0; i < 2500; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${rand(0.02, 0.05)})`; x.fillRect(rand(0, w), rand(0, h), 1.5, 1.5); }
    if (style !== 'abstract' && style !== 'skyline') { x.fillStyle = 'rgba(170,120,40,.08)'; x.fillRect(0, 0, w, h); }
    const v = x.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, w * 0.7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.35)'); x.fillStyle = v; x.fillRect(0, 0, w, h);
  }
}
function textSprite(text, color, size = 0.55) {
  const t = canvasTex(128, 128, (x) => { x.font = '700 100px Manrope, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 12; x.strokeStyle = '#1b1030'; x.strokeText(text, 64, 70); x.fillStyle = color; x.fillText(text, 64, 70); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false })); s.scale.set(size, size, 1); s.renderOrder = 10; return s;
}
function labelTex(text, bg, fg, w = 512, h = 128) { return canvasTex(w, h, (x) => drawLabel(x, text, bg, fg, w, h)); }
function drawLabel(x, text, bg, fg, w, h) {
  {
    x.fillStyle = bg; x.beginPath(); x.roundRect ? x.roundRect(8, 14, w - 16, h - 28, 24) : x.rect(8, 14, w - 16, h - 28); x.fill();
    let size = Math.round(h * 0.5); x.font = `700 ${size}px Manrope, sans-serif`;
    const m = x.measureText(text).width; if (m > w - 60) { size = Math.floor(size * (w - 60) / m); x.font = `700 ${size}px Manrope, sans-serif`; }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = fg; x.fillText(text, w / 2, h / 2 + 4);
  }
}
// One shared texture sheet for every painting canvas and name card, so they all merge into a single mesh.
// Each item gets a 512 x 384 cell; atlasGeo maps a plane onto its cell (inset 4 px so mipmaps don't bleed).
const ATLAS = document.createElement('canvas'); ATLAS.width = 2048; ATLAS.height = 1536;
const ATLAS_TEX = new THREE.CanvasTexture(ATLAS); ATLAS_TEX.colorSpace = THREE.SRGBColorSpace; ATLAS_TEX.anisotropy = 8;
let atlasN = 0, ATLAS_M = null;
function atlasGeo(pw, ph, draw, cw = 504, ch = 376) {
  const k = atlasN++ % 16, cx = (k % 4) * 512 + 4, cy = Math.floor(k / 4) * 384 + 4, x = ATLAS.getContext('2d');
  x.save(); x.translate(cx, cy); x.beginPath(); x.rect(0, 0, cw, ch); x.clip(); draw(x, cw, ch); x.restore();
  ATLAS_TEX.needsUpdate = true;
  const g = new THREE.PlaneGeometry(pw, ph), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (cx + uv.getX(i) * cw) / 2048, 1 - (cy + (1 - uv.getY(i)) * ch) / 1536);
  return g;
}
const labelSprite = (text, bg, fg, sw, sh) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex(text, bg, fg) })); s.scale.set(sw, sh, 1); return s; };
const QUES = textSprite('?', '#ffd166').material.map, EXCL = textSprite('!', '#ff3b5c').material.map;

// ================= shared lists =================
const POIS = [];
const poi = (x, z, lx, lz, kind = 'view', extra = {}) => POIS.push({ x, z, lx, lz, kind, busy: null, ...extra });
const interact = [];
const byId = id => interact.find(i => i.id === id);
const chandeliers = [];

// ================= materials =================
const STONE = M(0xf1ebe2, { roughness: 0.45 });
const WOOD = M(0x7a4a2a, { roughness: 0.5 });
const DARK = M(0x2b2b33, { roughness: 0.5, metalness: 0.3 });
const GLASS = new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.1, depthWrite: false });
const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
const WALL = M(T.wall, { roughness: 0.85 }), WAIN = M(T.wain, { roughness: 0.6 });
const BULB = glowMat(2.4, 1.8, 1.0);
const IW_H = 1.6;

// ================= the hall shell =================
const marble = floorTex(T.floor);
marble.wrapS = marble.wrapT = THREE.RepeatWrapping; marble.repeat.set(6.5, 6); marble.anisotropy = renderer.capabilities.getMaxAnisotropy();
const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 24), new THREE.MeshStandardMaterial({ map: marble, roughness: T.floor === 'slate' ? 0.3 : T.floor === 'checker' ? 0.32 : 0.26, metalness: 0.05 }));
floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -2); floor.receiveShadow = true; scene.add(floor);
const vaultFloor = new THREE.Mesh(new THREE.PlaneGeometry(6, 4.2), M(T.vaultFloor, { roughness: 0.9 })); vaultFloor.rotation.x = -Math.PI / 2; vaultFloor.position.set(0, 0.008, -11); vaultFloor.receiveShadow = true; scene.add(vaultFloor);
{
  const [cc, z1, z2] = T.carpet, len = z2 - z1, cz = (z1 + z2) / 2;
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(2.4, len), M(cc, { roughness: 0.95 })); carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, 0.01, cz); carpet.receiveShadow = true; scene.add(carpet);
  for (const sx of [-1.25, 1.25]) { const e = new THREE.Mesh(new THREE.PlaneGeometry(0.1, len), TRIM); e.rotation.x = -Math.PI / 2; e.position.set(sx, 0.012, cz); scene.add(e); }
}
// walls: plaster above a panelled dado (raised panel frames every ~1.3 m), a chair rail and a dark skirting board
const SKIRT = M(new THREE.Color(T.wain).multiplyScalar(0.55).getHex(), { roughness: 0.5 }), PANEL = M(new THREE.Color(T.wain).multiplyScalar(1.08).getHex(), { roughness: 0.55 });
function wall(x, z, w, d, h = 4) {
  add(new THREE.Mesh(box(w, h, d), WALL), x, h / 2, z, false);
  const dh = Math.min(1.1, h - 0.1);
  add(new THREE.Mesh(box(w + 0.02, dh, d + 0.06), WAIN), x, Math.min(0.55, (h - 0.1) / 2), z, false);
  add(new THREE.Mesh(box(w + 0.04, 0.08, d + 0.1), TRIM), x, Math.min(1.12, h - 0.04), z, false);
  add(new THREE.Mesh(box(w + 0.05, 0.13, d + 0.1), SKIRT), x, 0.065, z, false);
  const alongZ = d > w, len = alongZ ? d : w, n = Math.floor(len / 1.3);
  if (dh < 0.9 || n < 1) return;
  const pw = len / n - 0.22, ph = dh - 0.42, t = 0.025;
  for (let i = 0; i < n; i++) for (const side of [-1, 1]) {
    const u = (alongZ ? z : x) - len / 2 + (i + 0.5) * len / n, off = side * ((alongZ ? w : d) / 2 + 0.03 + t / 2), cy = 0.15 + 0.06 + ph / 2 + 0.02;
    const at = (du, dy, a, b) => add(new THREE.Mesh(alongZ ? box(t, b, a) : box(a, b, t), PANEL), alongZ ? x + off : u + du, cy + dy, alongZ ? u + du : z + off, false);
    at(0, ph / 2, pw, 0.04); at(0, -ph / 2, pw, 0.04); at(-pw / 2, 0, 0.04, ph); at(pw / 2, 0, 0.04, ph);
  }
}
// Outer walls get tall windows wherever no painting or interior wall is close. Daylight falls through them onto the floor.
const FRAME = M(0xfaf7f0, { roughness: 0.35 }), SILL = M(0xebe4d8, { roughness: 0.3 });
const sunTex = canvasTex(128, 128, (x) => {
  const g = x.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, 'rgba(255,236,200,.9)'); g.addColorStop(0.55, 'rgba(255,236,200,.55)'); g.addColorStop(1, 'rgba(255,236,200,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,.7)'; x.fillRect(61, 0, 6, 128); x.fillRect(0, 52, 128, 6);
});
const SUN_MAT = new THREE.MeshBasicMaterial({ map: sunTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.32 });
function winWall(x, z, w, d, cands) {
  const alongZ = d > w, len = alongZ ? d : w, c0 = alongZ ? z : x, inward = alongZ ? -Math.sign(x) : 1;
  const clear = p => { const wx = alongZ ? x : p, wz = alongZ ? p : z;
    return !L.paintings.some(([px, pz]) => Math.hypot(px - wx, pz - wz) < 2) && !L.walls.some(([rx, rz, rw, rd]) => Math.hypot(Math.max(Math.abs(wx - rx) - rw / 2, 0), Math.max(Math.abs(wz - rz) - rd / 2, 0)) < 1.2); };
  const wins = cands.filter(clear);
  let start = c0 - len / 2;
  const piece = (a, b, h) => { if (b - a > 0.02) alongZ ? wall(x, (a + b) / 2, w, b - a, h) : wall((a + b) / 2, z, b - a, d, h); };
  for (const p of wins) {
    piece(start, p - 0.8); piece(p - 0.8, p + 0.8, 1); start = p + 0.8;
    const at = (u, y, v, bw, bh, bd, mat, sh = false) => add(new THREE.Mesh(alongZ ? box(bd, bh, bw) : box(bw, bh, bd), mat), alongZ ? x + v : u, y, alongZ ? u : z + v, sh);
    at(p, 3.55, 0, 1.6, 0.9, 0.3, WALL);                                 // header
    at(p, 2.1, 0, 1.6, 2.2, 0.03, GLASS);                                 // glass
    for (const y of [1.04, 3.1]) at(p, y, 0, 1.7, 0.08, 0.36, FRAME);     // sill and head
    for (const e of [-0.8, 0.8]) at(p + e, 2.07, 0, 0.08, 2.1, 0.36, FRAME);
    at(p, 2.07, 0, 0.05, 2.1, 0.08, FRAME); at(p, 2.45, 0, 1.6, 0.05, 0.08, FRAME); // mullion and transom
    at(p, 1.0, inward * 0.18, 1.9, 0.06, 0.12, SILL);                      // inner ledge
    const pt = new THREE.Mesh(new THREE.PlaneGeometry(alongZ ? 2.6 : 1.7, alongZ ? 1.7 : 2.6), SUN_MAT);
    pt.rotation.x = -Math.PI / 2; pt.position.set(alongZ ? x + inward * 1.6 : p, 0.016, alongZ ? p : z + inward * 1.6); scene.add(pt);
  }
  piece(start, c0 + len / 2);
  // cornice along the top
  add(new THREE.Mesh(alongZ ? box(0.55, 0.14, len + 0.3) : box(len + 0.3, 0.14, 0.55), SILL), x, 4.07, z, false);
}
const SIDE_W = [-7, -4.5, -2, 0.5, 3, 5.5];
winWall(-12.15, 0, 0.3, 18.6, SIDE_W); winWall(12.15, 0, 0.3, 18.6, SIDE_W);
winWall(-7.5, -9.15, 9.3, 0.3, [-10.2, -5.2]); winWall(7.5, -9.15, 9.3, 0.3, [5.2, 10.2]);
// ---- the grounds outside: terrace, lawn, hedges, trees, a fountain and a red carpet to the door ----
{
  const grassTex = canvasTex(256, 256, (x) => { x.fillStyle = '#6f9a55'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 1400; i++) { x.fillStyle = `hsla(${rand(85, 110)},${rand(30, 45)}%,${rand(32, 48)}%,.5)`; x.fillRect(rand(0, 256), rand(0, 256), rand(1, 3), rand(2, 6)); } });
  grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping; grassTex.repeat.set(40, 40);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 })); lawn.rotation.x = -Math.PI / 2; lawn.position.y = -0.04; lawn.receiveShadow = true; scene.add(lawn);
  const stoneTex = canvasTex(256, 256, (x) => { x.fillStyle = '#d9d1c3'; x.fillRect(0, 0, 256, 256); x.strokeStyle = 'rgba(140,128,110,.45)'; x.lineWidth = 2; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, 256); x.moveTo(0, i * 64); x.lineTo(256, i * 64); x.stroke(); } });
  stoneTex.wrapS = stoneTex.wrapT = THREE.RepeatWrapping; stoneTex.repeat.set(9, 10);
  const terrace = new THREE.Mesh(new THREE.PlaneGeometry(31, 34), new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.6 })); terrace.rotation.x = -Math.PI / 2; terrace.position.set(0, -0.02, -0.5); terrace.receiveShadow = true; scene.add(terrace);
  const HEDGE = M(0x3d6b35, { roughness: 0.9, flatShading: true }), TRUNK = M(0x6b4a32, { roughness: 0.9 }), LEAF = [M(0x4f7f3a, { roughness: 0.85 }), M(0x3f6e33, { roughness: 0.85 }), M(0x5c8c41, { roughness: 0.85 })];
  const hedge = (x1, z1, x2, z2) => add(new THREE.Mesh(box(Math.abs(x2 - x1) || 0.9, 1.0, Math.abs(z2 - z1) || 0.9), HEDGE), (x1 + x2) / 2, 0.5, (z1 + z2) / 2, false);
  hedge(-15.3, -16.5, -15.3, 8); hedge(15.3, -16.5, 15.3, 8); hedge(-15.3, -16.8, -2, -16.8); hedge(2, -16.8, 15.3, -16.8);
  hedge(-15.3, 15.6, -3.5, 15.6); hedge(3.5, 15.6, 15.3, 15.6);
  for (const [x, z, k] of [[-18, -13, 1.2], [-19, -5, 1.4], [-18, 3, 1.1], [-19, 11, 1.3], [18, -13, 1.3], [19, -5, 1.1], [18, 3, 1.4], [19, 11, 1.2], [-9, -19.5, 1.3], [0, -20.5, 1.5], [9, -19.5, 1.2], [-10, 19, 1.2], [10, 19, 1.3]]) {
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.18 * k, 0.26 * k, 2 * k, 8), TRUNK), x, k, z, false);
    for (let i = 0; i < 6; i++) add(new THREE.Mesh(new THREE.IcosahedronGeometry(rand(0.75, 1.15) * k, 2), pick(LEAF)), x + rand(-0.8, 0.8) * k, (2.1 + i * 0.4 + rand(-0.2, 0.2)) * k, z + rand(-0.8, 0.8) * k, false);
  }
  // red carpet and velvet ropes from the door to the fountain
  const rc = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 7), M(0x9b1b2e, { roughness: 0.95 })); rc.rotation.x = -Math.PI / 2; rc.position.set(0, -0.005, 12.8); rc.receiveShadow = true; scene.add(rc);
  for (const sx of [-1.6, 1.6]) for (let z = 10; z <= 15.5; z += 1.4) { add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.95, 10), GOLD), sx, 0.47, z, false); add(new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), GOLD), sx, 0.98, z, false); if (z < 15) add(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 6), M(0x8e1b2e)), sx, 0.82, z + 0.7, false).rotation.x = Math.PI / 2; }
  // fountain
  add(new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.55, 32), SILL), 0, 0.27, 19.5, false);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 0.05, 32), new THREE.MeshStandardMaterial({ color: 0x8fc3d8, roughness: 0.08, metalness: 0.3 })); water.position.set(0, 0.5, 19.5); scene.add(water);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 1.6, 16), SILL), 0, 1.1, 19.5, false);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.3, 0.3, 24), SILL), 0, 1.9, 19.5, false);
  // lamp posts along the terrace
  for (const [x, z] of [[-14, -15.5], [14, -15.5], [-14, 14.5], [14, 14.5], [-4.5, 14.5], [4.5, 14.5]]) { add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3, 8), DARK), x, 1.5, z, false); add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), BULB), x, 3.1, z, false); }
}
wall(-3.15, -11, 0.3, 4); wall(3.15, -11, 0.3, 4); wall(0, -13.15, 6.6, 0.3);
wall(-6.75, 9.15, 10.5, 0.3, 1.0); wall(6.75, 9.15, 10.5, 0.3, 1.0); // low front wall so the camera can see in
// exit door
add(new THREE.Mesh(box(1.6, 0.4, 0.1), glowMat(0.2, 1.2, 0.5)), 0, 1.6, 9.15, false);
for (const sx of [-1.5, 1.5]) add(new THREE.Mesh(box(0.25, 2.2, 0.35), TRIM), sx, 1.1, 9.15);
const exitMat = new THREE.MeshBasicMaterial({ color: 0x06d6a0, transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending });
const exitPad = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.4), exitMat); exitPad.rotation.x = -Math.PI / 2; exitPad.position.set(0, 0.02, 8.4); scene.add(exitPad);
interact.push({ id: 'exit', type: 'exit', name: 'Exit', x: 0, z: 9, sx: 0, sz: 8.3, dur: 0, hit: add(new THREE.Mesh(box(3, 2.5, 1.6), hitMat), 0, 1.2, 8.6, false), done: false });

const SLIP = M(0xe9e2d2, { roughness: 0.9 }); // linen: painting slips, desk papers
const VELVET = M(T.floor === 'slate' ? 0x1d3557 : T.floor === 'checker' ? 0x4c1580 : 0x7a1830, { roughness: 0.95 });
const BRASS0 = M(0xc9a24a, { metalness: 0.8, roughness: 0.35 }); // same as the puzzle BRASS
// soft light falling down a painting from its picture lamp
let WASH_M;
const washTex = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 0, 4, 64, 20, 120); g.addColorStop(0, 'rgba(255,236,200,.9)'); g.addColorStop(1, 'rgba(255,236,200,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
WASH_M = new THREE.MeshBasicMaterial({ map: washTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.35 });
// ================= props =================
// theme materials for furniture
const UPH = T.floor === 'checker' ? M(0x6d1a36, { roughness: 0.85 }) : T.floor === 'slate' ? M(0x2a2d34, { roughness: 0.55 }) : M(0x7a2e2a, { roughness: 0.8 });
const LEGM = T.floor === 'checker' ? GOLD : T.floor === 'slate' ? STEEL : WOOD, BENCH_POST = T.floor === 'slate' ? STEEL : WOOD;
const MARBLE_W = STONE;
const LEAF_GEO = new THREE.SphereGeometry(1, 10, 6), LEAF_M = [M(0x2f6b3f, { roughness: 0.6 }), M(0x3f8450, { roughness: 0.6 }), M(0x2f6b3f, { roughness: 0.6 })];
const POT_M = T.floor === 'checker' ? M(0x1f3a6b, { roughness: 0.25, metalness: 0.1 }) : T.floor === 'slate' ? M(0xf2f2ef, { roughness: 0.3 }) : M(0xb5653f, { roughness: 0.75 });
const lathe = (pts, seg = 24) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const PROP = {
  pillar(x, z) {
    const shaft = T.floor === 'slate' ? M(0xdfe5ea, { roughness: 0.35 }) : STONE;
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.44, 3.5, 24), shaft), x, 2.1, z);
    add(new THREE.Mesh(box(1.1, 0.22, 1.1), STONE), x, 0.11, z);
    add(new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.07, 10, 28), STONE), x, 0.3, z, false).rotation.x = Math.PI / 2;
    add(new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.06, 10, 28), STONE), x, 3.82, z, false).rotation.x = Math.PI / 2;
    add(new THREE.Mesh(box(1.0, 0.16, 1.0), STONE), x, 3.95, z, false);
    if (T.floor === 'checker') add(new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.04, 8, 28), GOLD), x, 3.3, z, false).rotation.x = Math.PI / 2;
    obstacle('c', x, z, 0.5, 0, true);
  },
  plant(x, z) {
    // glazed pot with a rim and soil, a woody stem and a full crown of leaves (about head height, enough to hide behind)
    add(new THREE.Mesh(lathe([[0.001, 0], [0.22, 0], [0.27, 0.08], [0.32, 0.5], [0.35, 0.56], [0.34, 0.6], [0.3, 0.6], [0.001, 0.55]]), POT_M), x, 0, z);
    add(new THREE.Mesh(new THREE.CircleGeometry(0.3, 18), M(0x3b2a1e, { roughness: 1 })), x, 0.57, z, false).rotation.x = -Math.PI / 2;
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.7, 8), M(0x5a4030, { roughness: 0.9 })), x, 0.9, z, false);
    const leaves = 26;
    for (let i = 0; i < leaves; i++) {
      const t = i / leaves, a = i * 2.4, r = 0.12 + Math.sin(t * Math.PI) * 0.3, y = 0.85 + t * 0.75;
      const l = add(new THREE.Mesh(LEAF_GEO, LEAF_M[i % 3]), x + Math.cos(a) * r, y, z + Math.sin(a) * r);
      l.scale.set(0.16, 0.035, 0.085); l.rotation.set(rand(-0.3, 0.3), -a, rand(0.2, 0.6));
    }
    for (let i = 0; i < 4; i++) add(new THREE.Mesh(new THREE.IcosahedronGeometry(rand(0.2, 0.26), 2), LEAF_M[i % 3]), x + rand(-0.12, 0.12), 1.05 + i * 0.16, z + rand(-0.12, 0.12));
    obstacle('c', x, z, 0.38, 0, false);
    interact.push({ id: 'plant' + interact.filter(i => i.type === 'hide').length, type: 'hide', name: 'Potted plant', x, z, sx: x, sz: z, dur: 0.5, hit: add(new THREE.Mesh(box(1, 1.6, 1), hitMat), x, 0.8, z, false), done: false });
  },
  statue(x, z) {
    // classical robed figure on a moulded plinth
    add(new THREE.Mesh(box(1.1, 0.1, 1.1), STONE), x, 0.05, z);
    add(new THREE.Mesh(box(0.95, 0.72, 0.95), STONE), x, 0.46, z);
    add(new THREE.Mesh(box(1.05, 0.08, 1.05), STONE), x, 0.86, z);
    add(new THREE.Mesh(lathe([[0.001, 0], [0.34, 0], [0.32, 0.1], [0.27, 0.45], [0.22, 0.8], [0.2, 0.98], [0.23, 1.08], [0.16, 1.16], [0.08, 1.2], [0.001, 1.2]], 20), MARBLE_W), x, 0.9, z);
    add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 14), MARBLE_W), x, 2.24, z).scale.set(0.92, 1.08, 0.98);
    add(new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), MARBLE_W), x, 2.27, z - 0.01, false); // hair
    const arm = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.5, 4, 10), MARBLE_W), x + 0.27, 2.25, z + 0.03); arm.rotation.z = -0.45;
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.16, 10), MARBLE_W), x + 0.42, 2.58, z + 0.03, false); // raised torch
    add(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 10), MARBLE_W), x + 0.42, 2.72, z + 0.03, false);
    const fold = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.5, 4, 8), MARBLE_W), x - 0.2, 1.75, z + 0.12); fold.rotation.z = 0.15;
    pool(x, z, 1.6, 0.7);
    obstacle('c', x, z, 0.65, 0, true);
    poi(x, z + 1.25, x, z); poi(x - 1.15, z + 0.4, x, z); poi(x + 1.15, z + 0.4, x, z);
  },
  bench(x, z) {
    // upholstered bench: frame, cushion (top at SEAT_Y), tapered legs, padded backrest and armrests
    add(new THREE.Mesh(box(2.0, 0.07, 0.56), BENCH_POST), x, 0.375, z);
    add(new THREE.Mesh(box(1.92, 0.09, 0.52), UPH), x, SEAT_Y - 0.045, z + 0.01);
    for (const sx of [-0.92, 0.92]) for (const sz of [-0.22, 0.22]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.022, 0.34, 10), LEGM), x + sx, 0.17, z + sz);
    for (const sx of [-0.97, 0.97]) {
      add(new THREE.Mesh(box(0.06, 0.6, 0.06), BENCH_POST), x + sx, 0.7, z - 0.25);
      add(new THREE.Mesh(box(0.06, 0.25, 0.06), BENCH_POST), x + sx, 0.53, z + 0.23);
      add(new THREE.Mesh(box(0.09, 0.05, 0.56), BENCH_POST), x + sx, 0.67, z);
    }
    const back = add(new THREE.Mesh(box(1.86, 0.34, 0.08), UPH), x, 0.76, z - 0.25); back.rotation.x = -0.12;
    obstacle('b', x, z, 2.0, 0.6, false);
    for (const o of [-0.6, 0.02, 0.62]) poi(x + o, z + 0.7, x + o, z + 3, 'sit', { seatX: x + o, seatZ: z - 0.02 });
  },
  rope(x1, x2, z, label) {
    const n = Math.max(1, Math.round((x2 - x1) / 2.1)), step = (x2 - x1) / n;
    for (let i = 0; i <= n; i++) { const x = x1 + i * step; add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.9, 10), TRIM), x, 0.45, z); add(new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), TRIM), x, 0.92, z); }
    for (let i = 0; i < n; i++) {
      const a = x1 + i * step, curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(a, 0.85, z), new THREE.Vector3(a + step / 2, 0.62, z), new THREE.Vector3(a + step, 0.85, z));
      add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.03, 6), M(0xa4133c, { roughness: 0.6 })), 0, 0, 0, false);
    }
    const s = labelSprite(label, 'rgba(90,10,30,.9)', '#ffd1dc', 1.9, 0.47); s.position.set((x1 + x2) / 2, 1.3, z); scene.add(s);
  },
  sign(text, x, y, z) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshBasicMaterial({ map: labelTex(text, 'rgba(20,12,30,.92)', '#ffd166') }));
    m.position.set(x, y, z); scene.add(m);
  },
  counter(x, z, w, d) {
    // teller counter: wood front with recessed panels, stone top, glass screens between steel posts, a monitor per window
    add(new THREE.Mesh(box(w, 1.0, d), M(0x3d2b1f, { roughness: 0.6 })), x, 0.5, z);
    add(new THREE.Mesh(box(w + 0.1, 0.08, d + 0.15), M(0xe8e2d6, { roughness: 0.3 })), x, 1.04, z);
    add(new THREE.Mesh(box(w, 0.1, 0.06), SKIRT), x, 0.05, z + d / 2 + 0.03);
    for (let i = 0; i < 8; i++) add(new THREE.Mesh(box(w / 8 - 0.2, 0.62, 0.02), M(0x4a3526, { roughness: 0.55 })), x - w / 2 + w * (i + 0.5) / 8, 0.52, z + d / 2 + 0.01, false);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, w, 10), BRASS0), x, 0.16, z + d / 2 + 0.14, false).rotation.z = Math.PI / 2;
    add(new THREE.Mesh(box(w, 0.55, 0.03), GLASS), x, 1.36, z - d * 0.2, false);
    for (let i = 0; i <= 4; i++) add(new THREE.Mesh(box(0.04, 0.6, 0.04), STEEL), x - w / 2 + w * i / 4, 1.38, z - d * 0.2, false);
    for (let i = 0; i < 4; i++) {
      const cx = x - w / 2 + w * (i + 0.5) / 4;
      add(new THREE.Mesh(box(0.36, 0.24, 0.03), M(0x15151a)), cx + 0.5, 1.26, z - d * 0.35, false);
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.2), glowS(0.3, 0.6, 0.9)); sc.rotation.y = Math.PI; sc.position.set(cx + 0.5, 1.26, z - d * 0.35 - 0.02); scene.add(sc);
      const s = labelSprite(`TELLER ${i + 1}`, 'rgba(20,40,70,.9)', '#cfe8ff', 1.2, 0.3); s.position.set(cx, 1.95, z); scene.add(s);
    }
    obstacle('b', x, z, w, d, false);
  },
  desk(x, z, w, d) {
    // writing desk: top, two drawer pedestals with brass pulls, papers, a pen pot, monitor (wide desks) and a lamp
    const along = w >= d, top = WOOD;
    add(new THREE.Mesh(box(w, 0.05, d), top), x, 0.74, z);
    for (const s of [-1, 1]) {
      const px = along ? x + s * (w / 2 - 0.22) : x, pz = along ? z : z + s * (d / 2 - 0.22);
      add(new THREE.Mesh(box(along ? 0.4 : w - 0.06, 0.7, along ? d - 0.06 : 0.4), WOOD), px, 0.36, pz);
      for (let k = 0; k < 3; k++) add(new THREE.Mesh(box(0.08, 0.02, 0.02), BRASS0), along ? px : px - Math.sign(x) * (w / 2 - 0.02), 0.58 - k * 0.2, along ? pz + d / 2 - 0.02 : pz, false);
    }
    add(new THREE.Mesh(box(0.21, 0.004, 0.29), SLIP), x + (along ? -w * 0.05 : 0.1), 0.766, z + (along ? 0.1 : d * 0.1), false).rotation.y = 0.2;
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.1, 12), M(0x1b1b1b)), x + (along ? w * 0.4 : -0.2), 0.81, z + (along ? -0.2 : d * 0.4), false);
    if (along) {
      add(new THREE.Mesh(box(0.5, 0.32, 0.03), M(0x1b1b1b)), x + w * 0.22, 0.98, z - d * 0.3, false);
      add(new THREE.Mesh(box(0.05, 0.16, 0.05), M(0x1b1b1b)), x + w * 0.22, 0.8, z - d * 0.32, false);
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.28), glowS(0.35, 0.7, 1.1)); sc.position.set(x + w * 0.22, 0.98, z - d * 0.3 + 0.017); scene.add(sc);
      add(new THREE.Mesh(box(0.42, 0.015, 0.14), M(0x1b1b1b)), x + w * 0.22, 0.77, z - d * 0.05, false); // keyboard
    }
    const lx = along ? x - w * 0.35 : x, lz = along ? z : z - d * 0.35;
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.02, 14), BRASS0), lx, 0.775, lz, false);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 8), BRASS0), lx, 0.94, lz, false);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.13, 16, 1, true), T.floor === 'slate' ? STEEL : M(0x1f5c3a, { roughness: 0.4, side: THREE.DoubleSide })), lx, 1.12, lz, false);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), glowS(2.2, 1.7, 0.9)); b.position.set(lx, 1.08, lz); scene.add(b);
    pool(x, z, 1.3, 0.5);
    obstacle('b', x, z, w, d, false);
  },
  table(x, z) {
    // steel side table with legs, a stack of cash trays on it
    add(new THREE.Mesh(box(1.2, 0.05, 0.6), M(0x59636e, { metalness: 0.6, roughness: 0.35 })), x, 0.86, z);
    for (const sx of [-0.55, 0.55]) for (const sz of [-0.25, 0.25]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.84, 8), STEEL), x + sx, 0.42, z + sz);
    add(new THREE.Mesh(box(1.1, 0.03, 0.5), M(0x59636e, { metalness: 0.6, roughness: 0.35 })), x, 0.25, z);
    obstacle('b', x, z, 1.2, 0.6, false);
  },
  crate(x, z) {
    // wooden crate: body with darker edge boards and a stencilled label
    const plank = M(0xa47448, { roughness: 0.85 }), edge = M(0x6e4a2a, { roughness: 0.85 });
    add(new THREE.Mesh(box(0.86, 0.86, 0.86), plank), x, 0.45, z);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { add(new THREE.Mesh(box(0.08, 0.9, 0.08), edge), x + a * 0.42, 0.45, z + b * 0.42); add(new THREE.Mesh(box(0.9, 0.08, 0.08), edge), x, 0.45 + a * 0.42, z + b * 0.42, false); add(new THREE.Mesh(box(0.08, 0.08, 0.9), edge), x + b * 0.42, 0.45 + a * 0.42, z, false); }
    obstacle('b', x, z, 0.9, 0.9, false);
  },
  chandelier(x, z) {
    // two gilded rings with candle sleeves and hanging crystal drops
    const g = new THREE.Group(); g.position.set(x, 3.6, z); scene.add(g);
    for (const [r, y] of [[0.6, 0], [0.32, 0.28]]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 8, 32), GOLD); ring.rotation.x = Math.PI / 2; ring.position.y = y; g.add(ring); }
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 6), GOLD); chain.position.y = 0.6; g.add(chain);
    const drop = new THREE.OctahedronGeometry(0.035, 0);
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2, cx = Math.cos(a) * 0.6, cz = Math.sin(a) * 0.6;
      const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.1, 8), M(0xf4efe6)); sl.position.set(cx, 0.06, cz); g.add(sl);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), BULB); b.position.set(cx, 0.14, cz); b.scale.y = 1.4; g.add(b);
      const d = new THREE.Mesh(drop, CRYSTAL); d.position.set(Math.cos(a + 0.3) * 0.5, -0.14, Math.sin(a + 0.3) * 0.5); d.scale.y = 1.8; g.add(d);
    }
    const s = glowSprite(new THREE.Color(0.32, 0.24, 0.13), 1.5); g.add(s);
    pool(x, z, 2.2, 0.2);
    chandeliers.push(s);
  },
  deposit() {
    const t = canvasTex(256, 256, (x) => { x.fillStyle = '#6b7684'; x.fillRect(0, 0, 256, 256); for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) { x.fillStyle = (r + c) % 3 ? '#9aa6b4' : '#b8c2ce'; x.fillRect(4 + c * 42, 4 + r * 31, 38, 27); x.fillStyle = '#3d4652'; x.fillRect(21 + c * 42, 16 + r * 31, 4, 4); } });
    const dm = new THREE.MeshStandardMaterial({ map: t, metalness: 0.6, roughness: 0.4 });
    for (const sx of [-1, 1]) { const m = add(new THREE.Mesh(box(0.2, 2.6, 3.4), dm), sx * 2.78, 1.3, -11.2, false); m.receiveShadow = true; }
  },};
for (const [k, ...a] of L.props) PROP[k](...a);

// a painting: moulded frame (outer bevel, inner lip), linen slip, the canvas, and a brass picture light above it
const LAMP_GLOW = glowMat(2.4, 2.0, 1.4);
function painting(x, z) {
  let gx = x, gz = z, yaw = 0, px = x, pz = -7.3, lx = x, lz = -9;
  if (x <= -11.9) { gx = -11.95; yaw = Math.PI / 2; px = -10.3; pz = z; lx = -12; lz = z; }
  else if (x >= 11.9) { gx = 11.95; yaw = -Math.PI / 2; px = 10.3; pz = z; lx = 12; lz = z; }
  else gz = -8.95;
  const g = new THREE.Group(); g.position.set(gx, 2.35, gz); g.rotation.y = yaw; scene.add(g);
  const W = 2.0, H = 1.5, F = 0.13, part = (geo, mat, px = 0, py = 0, pz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.castShadow = true; g.add(m); return m; };
  for (const sy of [-1, 1]) { part(box(W, F, 0.09), TRIM, 0, sy * (H - F) / 2, 0.02); part(box(W - F * 1.2, 0.035, 0.05), TRIM, 0, sy * (H / 2 - F - 0.015), 0.07); }
  for (const sx of [-1, 1]) { part(box(F, H, 0.09), TRIM, sx * (W - F) / 2, 0, 0.02); part(box(0.035, H - F * 1.2, 0.05), TRIM, sx * (W / 2 - F - 0.015), 0, 0.07); }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) part(new THREE.SphereGeometry(0.045, 10, 8), TRIM, sx * (W - F) / 2, sy * (H - F) / 2, 0.07); // corner rosettes
  part(box(W - F * 2, H - F * 2, 0.02), SLIP, 0, 0, 0.0);
  const style = ART_STYLES[L.id][artN++ % ART_STYLES[L.id].length];
  const pic = new THREE.Mesh(atlasGeo(W - F * 2 - 0.1, H - F * 2 - 0.1, (x, w, h) => drawArt(x, w, h, style)), ATLAS_M ||= new THREE.MeshStandardMaterial({ map: ATLAS_TEX, roughness: 0.55 })); pic.position.z = 0.015; g.add(pic);
  // picture light: wall plate, curved arm, lamp hood with a warm strip
  part(box(0.12, 0.08, 0.03), BRASS0, 0, H / 2 + 0.1, 0);
  const arm = part(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8), BRASS0, 0, H / 2 + 0.16, 0.1); arm.rotation.x = Math.PI / 2.6;
  part(new THREE.CylinderGeometry(0.035, 0.035, 0.6, 12), BRASS0, 0, H / 2 + 0.2, 0.2).rotation.z = Math.PI / 2;
  const strip = new THREE.Mesh(box(0.56, 0.012, 0.02), LAMP_GLOW); strip.position.set(0, H / 2 + 0.17, 0.205); g.add(strip);
  const wash = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.1, H * 0.9), WASH_M); wash.position.set(0, H * 0.2, 0.03); g.add(wash);
  pool(px * 0.95, pz, 1.4, 0.5);
  poi(px, pz, lx, lz);
}
for (const [x, z] of L.paintings) painting(x, z);
for (const [x, z, lx, lz] of L.pois) poi(x, z, lx, lz);
// every bench seat can be sat on; a seated thief blends in like a guest (see detection)
POIS.filter(q => q.kind === 'sit').forEach((q, i) => interact.push({ id: 'seat' + i, type: 'seat', name: 'Bench seat', poi: q, x: q.seatX, z: q.seatZ, sx: q.x, sz: q.z, dur: 0.5, hit: add(new THREE.Mesh(box(0.55, 1.1, 0.6), hitMat), q.seatX, 0.55, q.seatZ, false), done: false }));

// interior walls (low, so the camera can see over them; they still block guards' sight)
for (const [x, z, w, d] of L.walls) {
  add(new THREE.Mesh(box(w, IW_H, d), WALL), x, IW_H / 2, z);
  add(new THREE.Mesh(box(w + 0.04, 0.06, d + 0.04), TRIM), x, IW_H, z, false);
  add(new THREE.Mesh(box(w + 0.05, 0.13, d + 0.05), SKIRT), x, 0.065, z, false);
  add(new THREE.Mesh(box(w + 0.03, 0.05, d + 0.03), TRIM), x, 0.9, z, false);
  obstacle('b', x, z, w, d, true);
}

// ================= doors =================
const DOOR = T.floor === 'slate' ? M(0x7d8a96, { metalness: 0.7, roughness: 0.35 }) : M(0x4a2511, { roughness: 0.5 });
const VAULT_M = M(0x8a929c, { metalness: 0.85, roughness: 0.38 });
for (const d of L.doors) {
  const h = d.h || IW_H, horiz = d.w > d.d, DM = h > 2 && T.floor !== 'checker' ? VAULT_M : DOOR; // vaults are brushed steel
  const mesh = add(new THREE.Mesh(box(d.w, h, d.d), DM), d.x, h / 2, d.z);
  const band = new THREE.Mesh(box(horiz ? d.w : d.d + 0.02, 0.08, horiz ? d.d + 0.02 : d.d), TRIM); band.position.y = h * 0.1; mesh.add(band);
  // raised panels on both faces, then the hardware on the side you open it from
  const span = horiz ? d.w : d.d, thick = horiz ? d.d : d.w, front = horiz ? Math.sign(d.sz - d.z) || 1 : Math.sign(d.sx - d.x) || 1;
  const onFace = (u, v, a, b, mat, depth, f) => { const m = new THREE.Mesh(horiz ? box(a, b, depth) : box(depth, b, a), mat); m.position.set(horiz ? u : f * (thick / 2 + depth / 2), v, horiz ? f * (thick / 2 + depth / 2) : u); mesh.add(m); return m; };
  const cols = Math.max(1, Math.round(span / 1.25)), rows = h > 2 ? 2 : 1, pw = span / cols - 0.18, ph = (h * 0.78) / rows - 0.16;
  for (const f of [-1, 1]) for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) onFace(-span / 2 + (c + 0.5) * span / cols, -h / 2 + h * 0.18 + (r + 0.5) * (h * 0.78) / rows, pw, ph, DM, 0.03, f);
  if (d.needs === 'card') { onFace(-span * 0.3, 0.05, 0.05, 0.5, STEEL, 0.06, front); onFace(span * 0.32, 0.25, 0.1, 0.16, DARK, 0.04, front); } // push handle, card reader
  else if (d.h > 2) { // vault: a spoked locking wheel and studs; treasury: gilded ring pulls
    if (T.floor === 'checker') for (const u of [-0.35, 0.35]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.022, 8, 20), GOLD); r.position.set(u, 0, front * (thick / 2 + 0.05)); mesh.add(r); }
    else {
      const wh = new THREE.Group(); wh.position.set(0, 0.05, front * (thick / 2 + 0.09)); mesh.add(wh);
      wh.add(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 8, 28), STEEL), new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 16).rotateX(Math.PI / 2), STEEL));
      for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(box(0.6, 0.035, 0.035), STEEL); sp.rotation.z = k * Math.PI / 3; wh.add(sp); }
      for (let c = 0; c < 9; c++) for (const v of [-h / 2 + 0.12, h / 2 - 0.12]) onFace(-span / 2 + 0.25 + c * (span - 0.5) / 8, v, 0.05, 0.05, STEEL, 0.03, front);
    }
  }
  bake(mesh);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), glowMat(2.5, 0.2, 0.2));
  led.position.set(d.x + (horiz ? 0 : Math.sign(d.sx - d.x) * 0.14), h * 0.62, d.z + (horiz ? Math.sign(d.sz - d.z) * 0.14 : 0)); scene.add(led);
  obstacle('b', d.x, d.z, d.w, d.d, true);
  const hit = add(new THREE.Mesh(box(horiz ? d.w : 1.4, 2.4, horiz ? 1.4 : d.d), hitMat), d.x, 1.2, d.z, false);
  interact.push({ id: d.id, type: 'door', name: d.name, needs: d.needs, x: d.x, z: d.z, sx: d.sx, sz: d.sz, dur: 1.2, hit, mesh, led, base: mesh.position.clone(), w: d.w, d: d.d, open: 0, done: false });
}
function openDoor(it) {
  it.done = true; it.led.material.color.setRGB(0.2, 2.5, 0.6); shadowDirty(); AU.play('door');
  const horiz = it.w > it.d, ax = horiz ? it.w / 2 - INF : it.w / 2 + INF, az = horiz ? it.d / 2 + INF : it.d / 2 - INF;
  markRect(walk, it.x - ax, it.z - az, it.x + ax, it.z + az, 1);
  markRect(blockSight, ...sightRect(it.x, it.z, it.w, it.d), 0);
}

// ================= treasures =================
function lootModel(m, col) {
  const g = new THREE.Group(), c = new THREE.Color(...col);
  const shinyM = {}, shiny = (k = 0.55) => shinyM[k] ||= new THREE.MeshStandardMaterial({ color: new THREE.Color(col[0] / 2.5, col[1] / 2.5, col[2] / 2.5), emissive: c.clone().multiplyScalar(k), emissiveIntensity: 2.2, metalness: 0.3, roughness: 0.1 });
  const part = (geo, mat, x = 0, y = 0, z = 0) => { const p = new THREE.Mesh(geo, mat); p.position.set(x, y, z); p.castShadow = true; g.add(p); return p; };
  if (m === 'gem') part(new THREE.OctahedronGeometry(0.2, 0), shiny());
  else if (m === 'crown') {
    // gold band set with jewels, fleur points, two crossed arches over a velvet cap, orb and cross on top
    part(new THREE.CylinderGeometry(0.25, 0.24, 0.12, 32, 1, true), GOLD);
    for (const y of [-0.06, 0.06]) part(new THREE.TorusGeometry(0.248, 0.012, 6, 32), GOLD, 0, y, 0).rotation.x = Math.PI / 2;
    part(new THREE.SphereGeometry(0.235, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(0x7a1830, { roughness: 0.9 }), 0, 0.02, 0).scale.y = 0.75;
    const jewel = [glowMat(2, 0.2, 0.4), glowMat(0.3, 0.5, 2)];
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2;
      part(new THREE.ConeGeometry(0.035, 0.1, 8), GOLD, Math.cos(a) * 0.25, 0.1, Math.sin(a) * 0.25);
      part(new THREE.SphereGeometry(0.018, 8, 6), GOLD, Math.cos(a) * 0.25, 0.155, Math.sin(a) * 0.25);
      part(new THREE.OctahedronGeometry(0.026, 0), jewel[i % 2], Math.cos(a) * 0.255, 0, Math.sin(a) * 0.255); }
    for (const r of [0, Math.PI / 2]) part(new THREE.TorusGeometry(0.235, 0.016, 8, 24, Math.PI), GOLD, 0, 0.04, 0).rotation.y = r;
    part(new THREE.SphereGeometry(0.04, 14, 10), GOLD, 0, 0.3, 0);
    part(box(0.016, 0.09, 0.016), GOLD, 0, 0.36, 0); part(box(0.06, 0.016, 0.016), GOLD, 0, 0.37, 0);
  } else if (m === 'cash') {
    part(new THREE.SphereGeometry(0.2, 16, 12), M(0x6b8f4e, { roughness: 0.9 }), 0, 0.17, 0).scale.set(1, 0.9, 1);
    part(new THREE.CylinderGeometry(0.07, 0.1, 0.12, 10), M(0x55733d, { roughness: 0.9 }), 0, 0.38, 0);
    part(new THREE.TorusGeometry(0.08, 0.018, 6, 16), GOLD, 0, 0.33, 0).rotation.x = Math.PI / 2;
  } else if (m === 'docs') {
    part(box(0.46, 0.06, 0.34), M(0xd9c49a, { roughness: 0.8 }), 0, 0.03, 0);
    part(box(0.47, 0.065, 0.05), M(0xb5172f), 0, 0.03, 0);
    part(box(0.4, 0.02, 0.3), M(0xf4ecd8), 0, 0.07, 0.01).rotation.y = 0.15;
  } else if (m === 'card') {
    part(box(0.3, 0.015, 0.19), shiny(0.4), 0, 0.01, 0);
    part(box(0.3, 0.017, 0.04), M(0x111111), 0, 0.012, -0.05);
  } else if (m === 'keys') {
    for (const [x, r] of [[-0.06, 0.2], [0.07, -0.25]]) {
      const k = new THREE.Group(); k.position.set(x, 0.02, 0); k.rotation.y = r; g.add(k);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 18), GOLD); ring.rotation.x = Math.PI / 2; ring.position.z = -0.12; k.add(ring);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 8), GOLD); shaft.rotation.x = Math.PI / 2; shaft.position.z = 0.03; k.add(shaft);
      const bit = new THREE.Mesh(box(0.05, 0.02, 0.04), GOLD); bit.position.set(0.03, 0, 0.12); k.add(bit);
    }
  } else if (m === 'tiara') {
    part(new THREE.TorusGeometry(0.2, 0.025, 8, 28, Math.PI), M(0xe8e8f0, { metalness: 1, roughness: 0.2 }), 0, -0.08, 0);
    for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * Math.PI; part(new THREE.OctahedronGeometry(i === 2 ? 0.06 : 0.04, 0), shiny(), Math.cos(a) * 0.2, Math.sin(a) * 0.2 - 0.04, 0); }
  } else if (m === 'necklace') {
    part(new THREE.TorusGeometry(0.17, 0.018, 8, 32), GOLD, 0, 0.06, 0).rotation.x = 1.2;
    part(new THREE.OctahedronGeometry(0.07, 0), shiny(), 0, -0.08, 0.07);
  } else if (m === 'sceptre') {
    part(new THREE.CylinderGeometry(0.025, 0.035, 0.75, 10), GOLD);
    part(new THREE.SphereGeometry(0.09, 16, 12), shiny(0.6), 0, 0.44, 0);
    part(new THREE.TorusGeometry(0.06, 0.015, 6, 16), GOLD, 0, 0.36, 0).rotation.x = Math.PI / 2;
    part(new THREE.SphereGeometry(0.04, 10, 8), GOLD, 0, -0.39, 0);
    g.rotation.z = 0.35;
  }
  return bake(g);
}
for (const d of L.loot) {
  const obj = lootModel(d.model, d.col), base = d.base || 'case';
  let y = d.y || 0.8, glowS = 0.9, poolR = 1.1;
  if (base === 'case') {
    // display case: plinth with base and top mouldings, velvet cushion, glass hood with slim brass corner posts and a name card
    add(new THREE.Mesh(box(1.08, 0.1, 1.08), STONE), d.x, 0.05, d.z);
    add(new THREE.Mesh(box(0.96, 0.88, 0.96), STONE), d.x, 0.54, d.z);
    add(new THREE.Mesh(box(1.1, 0.06, 1.1), TRIM), d.x, 1.0, d.z);
    add(new THREE.Mesh(box(0.42, 0.07, 0.42), VELVET), d.x, 1.065, d.z);
    const glass = add(new THREE.Mesh(box(0.85, 0.75, 0.85), GLASS), d.x, 1.41, d.z, false);
    for (const a of [-1, 1]) for (const b of [-1, 1]) add(new THREE.Mesh(box(0.025, 0.76, 0.025), TRIM), d.x + a * 0.425, 1.41, d.z + b * 0.425, false);
    for (const a of [-1, 1]) { add(new THREE.Mesh(box(0.88, 0.025, 0.025), TRIM), d.x, 1.79, d.z + a * 0.425, false); add(new THREE.Mesh(box(0.025, 0.025, 0.88), TRIM), d.x + a * 0.425, 1.79, d.z, false); }
    const card = new THREE.Mesh(atlasGeo(0.42, 0.11, (x, w, h) => drawLabel(x, d.name.toUpperCase(), '#f5efe2', '#3a2a1a', w, h), 384, 96), ATLAS_M ||= new THREE.MeshStandardMaterial({ map: ATLAS_TEX, roughness: 0.55 })); card.position.set(d.x, 0.82, d.z + 0.485); scene.add(card);
    y = 1.4; glowS = 1.3; poolR = 1.7;
    obstacle('c', d.x, d.z, 0.62, 0, false);
    poi(d.x - 1.15, d.z, d.x, d.z); poi(d.x + 1.15, d.z, d.x, d.z); poi(d.x + 0.5, d.z - 1.15, d.x, d.z);
  } else if (base === 'pedestal') {
    // pedestal: stepped base, fluted drum, gilded capital and a velvet cushion for the treasure
    const pm = M(T.ped, { roughness: 0.7 });
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.7, 0.12, 32), pm), d.x, 0.06, d.z);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.78, 32), pm), d.x, 0.51, d.z);
    for (const y of [0.16, 0.86]) add(new THREE.Mesh(new THREE.TorusGeometry(y < 0.5 ? 0.52 : 0.465, 0.025, 8, 32), TRIM), d.x, y, d.z, false).rotation.x = Math.PI / 2;
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.5, 0.1, 32), TRIM), d.x, 0.95, d.z);
    add(new THREE.Mesh(box(0.5, 0.08, 0.5), VELVET), d.x, 1.04, d.z);
    y = d.model === 'sceptre' ? 1.45 : 1.25; glowS = 1.8; poolR = 2.0;
    obstacle('c', d.x, d.z, 0.6, 0, false);
  }
  obj.position.set(d.x, y, d.z); scene.add(obj);
  const glow = glowSprite(new THREE.Color(...d.col).multiplyScalar(0.4), glowS); glow.position.set(d.x, y + 0.05, d.z); scene.add(glow);
  pool(d.x, d.z, poolR, base === 'none' ? 0.6 : 0.9);
  const hs = base === 'none' ? 1.2 : 1.6;
  const hit = add(new THREE.Mesh(box(hs, 2.4, hs), hitMat), d.x, 1.2, d.z, false);
  interact.push({ id: d.id, type: d.type || 'loot', name: d.name, model: d.model, hex: d.hex, item: d.item, where: d.where, vault: !!d.vault, pts: d.pts, x: d.x, z: d.z, sx: d.sx ?? d.x, sz: d.sz ?? d.z + 1.15, dur: d.dur || 2.2, hit, gem: obj, glow, spin: base !== 'none', baseY: y, done: false });
}

// ================= power (fuse box / console / breaker) =================
let powerLed;
if (P.model === 'console') {
  add(new THREE.Mesh(box(0.9, 0.78, 1.8), DARK), P.x, 0.39, P.z);
  for (let i = -1; i <= 1; i++) {
    const back = add(new THREE.Mesh(box(0.05, 0.36, 0.52), M(0x15151a)), P.x + 0.05, 1.02, P.z + i * 0.58, false); back.rotation.y = 0;
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.32), glowS(0.25, 0.8, 1.5)); sc.position.set(P.x + 0.02, 1.02, P.z + i * 0.58); sc.rotation.y = -Math.PI / 2; scene.add(sc);
  }
  powerLed = add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), glowMat(0.3, 2.5, 0.6)), P.x - 0.46, 0.7, P.z, false);
  obstacle('b', P.x, P.z, 0.9, 1.8, false);
} else {
  const sx = Math.sign(P.x), cab = M(0x5c6470, { metalness: 0.6, roughness: 0.4 });
  // electrical cabinet: body, door with seam and hinges, louvres, a handle, a warning label and a conduit up to the cornice
  add(new THREE.Mesh(box(0.25, 0.95, 0.7), cab), sx * 11.85, 1.4, P.z);
  add(new THREE.Mesh(box(0.02, 0.9, 0.64), M(0x6b7480, { metalness: 0.6, roughness: 0.35 })), sx * 11.72, 1.4, P.z, false);
  for (let i = 0; i < 5; i++) add(new THREE.Mesh(box(0.012, 0.018, 0.3), DARK), sx * 11.705, 1.12 + i * 0.04, P.z - 0.12, false);
  for (const hz of [-0.33, 0.33]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.1, 8), STEEL), sx * 11.71, 1.4 + hz * 1.1, P.z + 0.31, false);
  add(new THREE.Mesh(box(0.04, 0.14, 0.03), DARK), sx * 11.69, 1.42, P.z - 0.26, false);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.2, 10), STEEL), sx * 11.9, 2.95, P.z + 0.2, false);
  const warn = canvasTex(128, 128, (x) => { x.fillStyle = '#ffd166'; x.beginPath(); x.moveTo(64, 8); x.lineTo(122, 116); x.lineTo(6, 116); x.closePath(); x.fill(); x.lineWidth = 8; x.strokeStyle = '#111'; x.stroke(); x.fillStyle = '#111'; x.font = '700 64px Manrope, sans-serif'; x.textAlign = 'center'; x.fillText('!', 64, 100); });
  const wm = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshBasicMaterial({ map: warn, transparent: true })); wm.position.set(sx * 11.705, 1.72, P.z + 0.14); wm.rotation.y = -sx * Math.PI / 2; scene.add(wm);
  const bolt = canvasTex(64, 64, (x) => { x.fillStyle = '#ffd166'; x.beginPath(); x.moveTo(36, 4); x.lineTo(14, 36); x.lineTo(30, 36); x.lineTo(24, 60); x.lineTo(50, 26); x.lineTo(34, 26); x.closePath(); x.fill(); });
  const boltM = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshBasicMaterial({ map: bolt, transparent: true })); boltM.position.set(sx * 11.72, 1.55, P.z); boltM.rotation.y = -sx * Math.PI / 2; scene.add(boltM);
  powerLed = add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), glowMat(0.3, 2.5, 0.6)), sx * 11.72, 1.05, P.z, false);
}
interact.push({ id: 'power', type: 'power', name: P.name, x: P.x, z: P.z, sx: P.sx, sz: P.sz, dur: 1.6, hit: add(new THREE.Mesh(box(1.6, 2.4, 1.8), hitMat), (P.x + P.sx) / 2, 1.2, P.z, false), done: false });

// ================= distractions =================
for (const d of L.distract) {
  let obj;
  if (d.model === 'vending') {
    // snack machine: red cabinet, a lit glass window with spiral rows of snacks, a selection panel and the pick-up flap
    obj = add(new THREE.Mesh(box(0.8, 1.9, 1.1), M(0xc1121f, { roughness: 0.35, metalness: 0.2 })), d.x, 0.95, d.z);
    const vt = canvasTex(256, 448, (x) => {
      drawLabel(x, 'SNACKS', '#ffffff', '#c1121f', 256, 64); x.translate(0, 64);
      x.fillStyle = '#dfe9f2'; x.fillRect(0, 0, 256, 384); const cs = ['#ef476f', '#06d6a0', '#ffd166', '#118ab2', '#f78c6b', '#8338ec'];
      for (let r = 0; r < 5; r++) { x.fillStyle = '#9aa7b4'; x.fillRect(0, 66 + r * 74, 256, 5); for (let c = 0; c < 4; c++) { x.fillStyle = cs[(r * 2 + c) % 6]; x.fillRect(14 + c * 60, 18 + r * 74, 42, 46); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(18 + c * 60, 22 + r * 74, 8, 38); x.fillStyle = '#333'; x.font = '700 12px Manrope, sans-serif'; x.fillText(String.fromCharCode(65 + r) + (c + 1), 26 + c * 60, 82 + r * 74); } }
      const g = x.createLinearGradient(0, 0, 256, 384); g.addColorStop(0, 'rgba(255,255,255,.25)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 384);
    });
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 1.34), new THREE.MeshBasicMaterial({ map: vt })); win.rotation.y = Math.PI / 2; win.position.set(0.405, 0.345, -0.12); obj.add(win); // sign band on top, snack window below
    const pnl = new THREE.Mesh(box(0.02, 0.6, 0.18), DARK); pnl.position.set(0.41, 0.35, 0.4); obj.add(pnl);
    for (let k = 0; k < 9; k++) { const b = new THREE.Mesh(box(0.012, 0.035, 0.035), STEEL); b.position.set(0.425, 0.48 - Math.floor(k / 3) * 0.05, 0.36 + (k % 3) * 0.04); obj.add(b); }
    const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.05), glowMat(0.2, 1.4, 0.6)); disp.rotation.y = Math.PI / 2; disp.position.set(0.422, 0.58, 0.4); obj.add(disp);
    const flap = new THREE.Mesh(box(0.02, 0.18, 0.6), DARK); flap.position.set(0.41, -0.68, -0.1); obj.add(flap);
    obstacle('b', d.x, d.z, 0.8, 1.1, false);
  } else if (d.model === 'atm') {
    // cash machine: steel body, a hood over a recessed screen, keypad, card slot, cash slot and receipt printer
    obj = add(new THREE.Mesh(box(0.6, 1.7, 0.9), M(0x3a4a5a, { metalness: 0.6, roughness: 0.35 })), d.x, 0.85, d.z);
    const fp = (geo, mat, y, z, x = -0.31) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); obj.add(m); return m; };
    fp(box(0.04, 0.5, 0.7), DARK, 0.42, 0);
    fp(box(0.18, 0.03, 0.76), DARK, 0.7, 0, -0.36);
    const sc = fp(new THREE.PlaneGeometry(0.42, 0.3), glowMat(0.3, 1.3, 1.4), 0.42, 0, -0.335); sc.rotation.y = -Math.PI / 2;
    fp(box(0.22, 0.03, 0.5), DARK, 0.02, 0, -0.38).rotation.z = 0.3; // keypad shelf
    for (let k = 0; k < 12; k++) fp(box(0.012, 0.03, 0.06), STEEL, 0.06 - Math.floor(k / 3) * 0.0, -0.1 + (k % 3) * 0.08, -0.43 - Math.floor(k / 3) * 0.035).position.y = 0.04 + Math.floor(k / 3) * 0.012;
    fp(box(0.02, 0.02, 0.12), glowMat(0.2, 1.6, 0.6), -0.12, 0.25, -0.32);
    fp(box(0.02, 0.05, 0.32), DARK, -0.24, -0.05, -0.32);
    const s = labelSprite('ATM', 'rgba(20,40,70,.9)', '#9be7ff', 0.7, 0.18); s.position.set(d.x - 0.2, 2.0, d.z); scene.add(s);
    obstacle('b', d.x, d.z, 0.6, 0.9, false);
  } else {
    // round table under a floor-length cloth with a gold-trimmed hem, and a pyramid of filled champagne coupes
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 32), M(0xfbfaf6, { roughness: 0.85 })), d.x, 0.82, d.z);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.51, 0.6, 0.8, 32, 1, true), M(0xfbfaf6, { roughness: 0.9, side: THREE.DoubleSide })), d.x, 0.4, d.z);
    add(new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.012, 6, 40), GOLD), d.x, 0.02, d.z, false).rotation.x = Math.PI / 2;
    obj = new THREE.Group(); obj.position.set(d.x, 0.85, d.z); scene.add(obj);
    const bowlG = new THREE.SphereGeometry(0.05, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), wineG = new THREE.CylinderGeometry(0.046, 0.046, 0.004, 14), stemG = new THREE.CylinderGeometry(0.005, 0.005, 0.07, 6), footG = new THREE.CylinderGeometry(0.03, 0.03, 0.004, 12);
    const coupe = (x, y, z) => { for (const [g, m, yy] of [[footG, CRYSTAL, 0.002], [stemG, CRYSTAL, 0.037], [bowlG, CRYSTAL, 0.12], [wineG, CHAMPAGNE, 0.1]]) { const p = new THREE.Mesh(g, m); p.position.set(x, y + yy, z); if (g === bowlG) p.scale.y = 0.6; obj.add(p); } };
    for (const [r, n, y] of [[0.3, 10, 0], [0.2, 6, 0.135], [0.1, 3, 0.27], [0, 1, 0.405]]) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; coupe(Math.cos(a) * r, y, Math.sin(a) * r); }
    pool(d.x, d.z, 1.2, 0.6);
    obstacle('c', d.x, d.z, 0.5, 0, false);
  }
  bake(obj); // one mesh per material; it still wobbles as a whole when used
  interact.push({ id: d.id, type: 'distract', name: d.name, verb: d.verb, x: d.x, z: d.z, sx: d.sx, sz: d.sz, dur: 0.8, obj, cd: 0, anim: 0, hit: add(new THREE.Mesh(box(1.6, 2.4, 1.6), hitMat), (d.x + d.sx) / 2, 1.2, (d.z + d.sz) / 2, false), done: false });
}

// ================= searchable furniture and terminals =================
// Cupboards, filing cabinets and desk drawers can be searched once: coins to throw, or a patrol rota that draws the
// guards' rounds on the floor for a while. The visitor kiosk shows the rounds too, and can be used again later.
// Searching looks like stealing to a guard; checking a kiosk looks innocent. Each opens with an animation and a sound.
// the kiosk screen shows a little floor plan of the level: walls, exhibits and a "you are here" dot
const KIOSK_SCR = new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(256, 172, (x, w, h) => {
  x.fillStyle = '#0d2238'; x.fillRect(0, 0, w, h);
  const px = v => 18 + (v + 12) / 24 * (w - 36), pz = v => 16 + (v + 13) / 22 * (h - 40);
  x.strokeStyle = '#9fd3ff'; x.lineWidth = 3; x.strokeRect(px(-12), pz(-9), px(12) - px(-12), pz(9) - pz(-9)); x.strokeRect(px(-3), pz(-13), px(3) - px(-3), pz(-9) - pz(-13));
  x.fillStyle = '#ffd166'; for (const d of L.loot) { x.beginPath(); x.arc(px(d.x), pz(d.z), 4, 0, 7); x.fill(); }
  x.fillStyle = '#ef476f'; x.beginPath(); x.arc(px(-9.5), pz(7.8), 5, 0, 7); x.fill();
  x.fillStyle = '#ffffff'; x.font = '700 15px Manrope, sans-serif'; x.fillText('YOU ARE HERE', px(-9.5) + 8, pz(7.8) + 5);
}) });
KIOSK_SCR.color.setRGB(1, 1, 1);
for (const d of L.search || []) {
  const yaw = Math.atan2(d.sx - d.x, d.sz - d.z), g = new THREE.Group(); g.position.set(d.x, 0, d.z); g.rotation.y = yaw; scene.add(g);
  const part = (geo, mat, x, y, z, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  let obj = null, openFn = null, fw = 0.9, fd = 0.45;
  if (d.model === 'cupboard') { // a low two-door cupboard; the left door swings open on its hinge
    part(box(0.9, 1.06, 0.45), WOOD, 0, 0.55, 0); part(box(0.96, 0.04, 0.5), WOOD, 0, 1.1, 0.01); part(box(0.92, 0.08, 0.46), SKIRT, 0, 0.04, 0);
    part(box(0.43, 0.98, 0.025), WOOD, 0.215, 0.55, 0.235); part(box(0.025, 0.12, 0.02), BRASS0, 0.04, 0.6, 0.255);
    part(box(0.84, 0.9, 0.01), DARK, 0, 0.55, 0.2); // dark interior seen when open
    obj = new THREE.Group(); obj.position.set(-0.43, 0.55, 0.235); g.add(obj);
    part(box(0.43, 0.98, 0.025), WOOD, 0.215, 0, 0, obj); part(box(0.025, 0.12, 0.02), BRASS0, 0.39, 0.05, 0.02, obj);
    openFn = it => { it.obj.rotation.y = -1.8 * it.openK; };
  } else if (d.model === 'locker') { // a tall steel filing cabinet; the top drawer slides out
    fw = 0.5; fd = 0.6;
    part(box(0.5, 1.32, 0.6), STEEL, 0, 0.66, 0);
    for (let k = 1; k < 4; k++) { part(box(0.44, 0.29, 0.02), STEEL, 0, 0.17 + (k - 1) * 0.32, 0.305); part(box(0.12, 0.02, 0.03), STEEL, 0, 0.27 + (k - 1) * 0.32, 0.32); }
    obj = new THREE.Group(); obj.position.set(0, 1.13, 0.3); g.add(obj);
    part(box(0.44, 0.29, 0.02), STEEL, 0, 0, 0.005, obj); part(box(0.12, 0.02, 0.03), STEEL, 0, 0.1, 0.02, obj); part(box(0.4, 0.25, 0.5), STEEL, 0, 0, -0.25, obj);
    for (let k = 0; k < 5; k++) part(box(0.36, 0.22, 0.005), SLIP, 0, 0.01, -0.06 - k * 0.07, obj); // folders
    openFn = it => { it.obj.position.z = 0.3 + 0.38 * it.openK; };
  } else if (d.model === 'drawer') { // the top drawer of an existing desk slides out
    fw = 0; obj = new THREE.Group(); obj.position.set(0, 0.6, 0); g.add(obj);
    part(box(0.38, 0.17, 0.03), WOOD, 0, 0, 0.015, obj); part(box(0.09, 0.02, 0.025), BRASS0, 0, 0, 0.04, obj);
    part(box(0.34, 0.12, 0.4), WOOD, 0, -0.01, -0.2, obj);
    openFn = it => { it.obj.position.z = 0.3 * it.openK; };
  } else { // visitor kiosk: a slim stand with an angled touch screen
    fw = 0.45; fd = 0.35;
    part(box(0.45, 0.06, 0.35), DARK, 0, 0.03, 0); part(box(0.16, 0.95, 0.12), DARK, 0, 0.5, -0.02);
    const head = new THREE.Group(); head.position.set(0, 1.05, 0.02); head.rotation.x = -0.55; g.add(head);
    part(box(0.48, 0.34, 0.05), DARK, 0, 0, 0, head);
    obj = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.28), KIOSK_SCR); obj.position.z = 0.027; head.add(obj);
    const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.1), new THREE.MeshBasicMaterial({ map: labelTex('INFO', '#1d3557', '#ffffff', 256, 64) })); lbl.position.set(0, 0.24, 0.026); head.add(lbl);
    openFn = it => { const k = Math.sin(it.openK * Math.PI); KIOSK_SCR.color.setRGB(1 + k * 0.8, 1 + k * 0.8, 1 + k * 0.8); }; // brightens while in use
  }
  if (obj.isGroup) bake(obj); // moves as one piece: one mesh per material
  if (fw) { const side = Math.abs(Math.sin(yaw)) > 0.5; obstacle('b', d.x, d.z, side ? fd : fw, side ? fw : fd, false); }
  const hit = add(new THREE.Mesh(box(0.9, 2, 0.9), hitMat), (d.x + d.sx) / 2, 1, (d.z + d.sz) / 2, false);
  interact.push({ id: d.id, type: d.model === 'kiosk' ? 'terminal' : 'search', name: d.name, gives: d.gives, n: d.n || 0, x: d.x, z: d.z, sx: d.sx, sz: d.sz, dur: d.model === 'kiosk' ? 0.8 : 1.3, obj, hit, openK: 0, openFn, cd: 0, done: false });
}
// the guards' current rounds as dashed lines on the floor, one colour per guard, for a while
const routeLines = [];
let laserHit = 0; // seconds the beams flicker after someone walks through them
function showRoutes(sec = 20) {
  clearRoutes();
  const cols = [0x06d6a0, 0xffd166, 0x4cc9f0, 0xef476f];
  guards.forEach((g, i) => {
    const pts = [...g.route, g.route[0]].map(([x, z]) => new THREE.Vector3(x, 0.06, z));
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: cols[i % 4], dashSize: 0.35, gapSize: 0.2, transparent: true, opacity: 0.9, depthWrite: false }));
    line.computeLineDistances(); scene.add(line); routeLines.push(line);
  });
  const gen = showRoutes.gen = (showRoutes.gen || 0) + 1;
  after(sec, () => { if (showRoutes.gen === gen) clearRoutes(); }); // a newer showing keeps its own full time
}
function clearRoutes() { for (const l of routeLines) { scene.remove(l); l.geometry.dispose(); l.material.dispose(); } routeLines.length = 0;
}

// ================= puzzles: clues, keypads, switch sequences =================
// A keypad or a switch group grants an item (opens doors that need it, turns off lasers with lasers.off, unlocks power.needs).
// Codes and switch orders are new every run; clues for that item reveal them.
const PZ = L.puzzle || [];
const codeFor = {}, orderFor = {}, seqAt = {};
for (const d of PZ) if (d.type === 'keypad') codeFor[d.item] = Array.from({ length: PZ.filter(c => c.type === 'clue' && c.for === d.item).length || 3 }, () => Math.floor(Math.random() * 10)).join('');
for (const d of PZ) if (d.type === 'switch') (orderFor[d.item] ||= []).push(d.id);
for (const o of Object.values(orderFor)) for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
const BRASS = M(0xc9a24a, { metalness: 0.8, roughness: 0.35 });
for (const d of PZ) {
  const g = new THREE.Group(), y = d.y ?? (d.type === 'clue' ? 1.15 : 1.2); g.position.set(d.x, y, d.z); scene.add(g);
  if (d.model !== 'note' && d.model !== 'letter') g.rotation.y = Math.atan2(d.sx - d.x, d.sz - d.z); // wall-mounted: face the stand point
  const part = (geo, mat, x = 0, yy = 0, z = 0) => { const p = new THREE.Mesh(geo, mat); p.position.set(x, yy, z); g.add(p); return p; };
  let obj = null, led = null, glow = null;
  if (d.type === 'clue') {
    if (d.model === 'plaque') { part(box(0.36, 0.17, 0.03), BRASS); part(box(0.28, 0.025, 0.035), DARK, 0, 0.03); part(box(0.22, 0.02, 0.035), DARK, 0, -0.02); }
    else { part(box(0.2, 0.006, d.model === 'letter' ? 0.27 : 0.2), M(d.model === 'letter' ? 0xf6efe0 : 0xffe066, { roughness: 0.9 })); if (d.model === 'letter') part(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 12), M(0xa4133c), 0, 0.006, 0.06); }
    glow = glowSprite(new THREE.Color(0.9, 0.75, 0.35), 0.45); glow.position.set(d.x, y + 0.12, d.z); scene.add(glow);
  } else if (d.type === 'keypad') {
    part(box(0.28, 0.4, 0.06), DARK);
    part(new THREE.PlaneGeometry(0.2, 0.07), glowS(0.25, 1.2, 0.9), 0, 0.12, 0.031);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) part(box(0.05, 0.04, 0.02), BRASS, (c - 1) * 0.07, 0.03 - r * 0.06, 0.035);
    led = part(new THREE.SphereGeometry(0.025, 8, 6), glowMat(2.5, 0.2, 0.2), 0.1, 0.17, 0.03);
  } else {
    part(box(0.26, 0.42, 0.05), M(0x5c6470, { metalness: 0.6, roughness: 0.4 }));
    obj = new THREE.Group(); obj.position.set(0, 0, 0.05); g.add(obj); obj.rotation.x = -0.7;
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 8), BRASS); h.position.y = 0.11; obj.add(h);
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), M(0xb5172f)); k.position.y = 0.23; obj.add(k);
    led = part(new THREE.SphereGeometry(0.025, 8, 6), glowMat(2.5, 0.2, 0.2), 0, -0.17, 0.03);
    const s = textSprite(d.label, '#ffd166', d.label.length > 2 ? 0.52 : 0.44); const dl = Math.hypot(d.sx - d.x, d.sz - d.z) || 1; s.position.set(d.x + (d.sx - d.x) / dl * 0.25, y + 0.55, d.z + (d.sz - d.z) / dl * 0.25); scene.add(s);
  }
  const hit = add(new THREE.Mesh(box(1, 2.4, 1), hitMat), (d.x + d.sx) / 2, 1.2, (d.z + d.sz) / 2, false);
  interact.push({ ...d, dur: d.type === 'clue' ? 0.8 : d.type === 'keypad' ? 0.4 : 0.7, hit, obj, led, glow, on: false, done: false }); // only obj, led and glow change, so the rest merges
}
const ORD = ['1st', '2nd', '3rd', '4th', '5th'];
function clueText(it) {
  const code = codeFor[it.for];
  const v = code ? code[it.part] : orderFor[it.for].map(id => byId(id).label).join(', ');
  return it.text.replace('{n}', ORD[it.part] || '').replace('{v}', v);
}
// what the player knows of a code so far, e.g. "4 _ 7"
const knownCode = item => [...codeFor[item]].map((c, i) => interact.some(k => k.type === 'clue' && k.for === item && k.part === i && k.done) ? c : '_').join(' ');
const lasersOn = () => !!L.lasers && !(L.lasers.off && G.items[L.lasers.off]) && (G.power || !!L.lasers.backup);
function puzzleNoise(it, msg) {
  AU.play('deny'); buzz([60, 40, 60]); noiseRing(it.x, it.z); G.sus = Math.min(99, G.sus + 20);
  const n = guards.filter(g => g.state !== 'chase').map(g => [g, Math.hypot(g.x - it.sx, g.z - it.sz)]).filter(([, d]) => d < 16).sort((a, b) => a[1] - b[1])[0];
  if (n) { sendGuard(n[0], it.sx + rand(-0.5, 0.5), it.sz + rand(-0.5, 0.5), 8); radio(n[0].name, pick([`Something buzzed at the ${it.name.toLowerCase()}. Checking.`, `Who is messing with the ${it.name.toLowerCase()}?`])); }
  flash(msg, 'bad', n ? `${n[0].name} heard the buzzer` : 'The buzzer went off');
}
function solvePuzzle(it) {
  const item = it.item; G.items[item] = true; after(0, saveCodes); for (const k of interact) if (k.item === item && (k.type === 'keypad' || k.type === 'switch')) k.done = true; G.score += 150; G.solved = (G.solved || 0) + 1;
  AU.play('unlock'); moment('puzzle', it.name.toLowerCase());
  for (const k of interact) if (k.item === item && k.led) k.led.material.color.setRGB(0.2, 2.5, 0.6);
  for (const d of interact) if (d.type === 'door' && d.needs === item && !d.done) openDoor(d);
  lasers.visible = lasersOn();
  const off = L.lasers && L.lasers.off === item;
  flash(it.type === 'keypad' ? 'Code accepted!' : off ? 'Lasers down!' : 'Override engaged!', 'good', '+150');
  // control notices the change a few seconds later and sends someone to look
  after(6, () => { const g = guards.filter(g => g.state !== 'chase').sort((a, b) => Math.hypot(a.x - it.sx, a.z - it.sz) - Math.hypot(b.x - it.sx, b.z - it.sz))[0]; if (g && G.state === 'play') { sendGuard(g, it.sx, it.sz, 7); radio('Control room', `${off ? 'Laser grid' : it.name} reports a change. ${g.name}, take a look.`); } });
  hud(); hint();
}
function flipSwitch(it) {
  const ord = orderFor[it.item], at = seqAt[it.item] || 0, grp = interact.filter(k => k.type === 'switch' && k.item === it.item);
  AU.play('lever'); it.on = true; it.obj.rotation.x = 0.7;
  if (ord[at] !== it.id) {
    seqAt[it.item] = 0; for (const k of grp) { k.on = false; k.obj.rotation.x = -0.7; }
    return puzzleNoise(it, 'Wrong order!');
  }
  seqAt[it.item] = at + 1; it.led.material.color.setRGB(2.5, 1.6, 0.2);
  if (at + 1 === ord.length) solvePuzzle(it); else flash(`${it.name} ${it.label}`, 'info', `${at + 1} of ${ord.length}`);
}
let padFor = null, padIn = '';
document.getElementById('padKeys').innerHTML = [...'123456789c0x'].map(k => `<button data-k="${k}">${k === 'c' ? 'CLEAR' : k === 'x' ? 'EXIT' : k}</button>`).join('');
document.getElementById('padKeys').addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('button'); if (b) { e.preventDefault(); padKey(b.dataset.k); } });
function drawPad() { $('padTitle').textContent = padFor.name.toUpperCase(); $('padShow').textContent = [...codeFor[padFor.item]].map((_, i) => padIn[i] ?? '_').join(' '); }
function openPad(it) { padFor = it; padIn = ''; drawPad(); $('pad').classList.add('on'); AU.play('click'); }
function closePad() { if (padFor) { padFor = null; $('pad').classList.remove('on'); } }
function padKey(k) {
  if (!padFor || G.state !== 'play') return;
  if (k === 'x') return closePad();
  if (k === 'c') { padIn = ''; return drawPad(); }
  padIn += k; AU.play('click'); drawPad();
  const it = padFor, code = codeFor[it.item];
  if (padIn.length < code.length) return;
  closePad();
  if (padIn === code) solvePuzzle(it); else puzzleNoise(it, 'Wrong code!');
}

// ================= lasers =================
const lasers = new THREE.Group(); scene.add(lasers);
if (L.lasers) {
  // thin bright beams with a soft red halo, fired between two emitter columns with a lens per beam
  const { z, half } = L.lasers, core = glowMat(1.15, 0.0, 0.015);
  const halo = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.7, 0.0, 0.02), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const len = half * 2 - 0.1, coreG = new THREE.CylinderGeometry(0.006, 0.006, len, 6), haloG = new THREE.CylinderGeometry(0.026, 0.026, len, 10, 1, true);
  for (const [g, m] of [[coreG, core], [haloG, halo]]) lasers.add(new THREE.Mesh(mergeGeometries([0, 1, 2, 3, 4].map(i => g.clone().rotateZ(Math.PI / 2).translate(0, 0.25 + i * 0.32, z))), m));
  const col = M(0x2a2c33, { metalness: 0.7, roughness: 0.3 }), lens = glowMat(2.2, 0.1, 0.1);
  for (const sx of [-1, 1]) {
    add(new THREE.Mesh(box(0.26, 0.04, 0.26), STEEL), sx * (half + 0.05), 0.02, z);
    add(new THREE.Mesh(box(0.16, 1.8, 0.16), col), sx * (half + 0.05), 0.92, z);
    add(new THREE.Mesh(box(0.18, 0.05, 0.18), STEEL), sx * (half + 0.05), 1.84, z);
    for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 12), lens); l.rotation.z = Math.PI / 2; l.position.set(sx * (half - 0.04), 0.25 + i * 0.32, z); scene.add(l); }
  }
}

// ================= cameras + vision cones =================
const CAM_W = M(0xe8eaed, { roughness: 0.4, metalness: 0.2 });
function coneMesh(range, half, color) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.CircleGeometry(range, 28, -Math.PI / 2 - half, half * 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.13, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.03; g.add(m); g.userData.mesh = m; return g;
}
const cams = L.cams.map(c => {
  const range = c.range || 8, half = c.half || 0.3, base = Math.atan2(c.lx - c.x, c.lz - c.z);
  // CCTV: a wall bracket, a pan joint, and a tilted housing with a sun hood, lens and tally light
  const bx0 = c.x + Math.sign(c.x) * 0.2, bz0 = c.z + Math.sign(c.z) * 0.2;
  add(new THREE.Mesh(box(0.22, 0.26, 0.22), CAM_W), bx0, 3.42, bz0, false);
  const body = new THREE.Group(); body.position.set(bx0, 3.3, bz0); scene.add(body);
  const tilt = new THREE.Group(); tilt.position.set(0, -0.02, 0.2); tilt.rotation.x = 0.38; body.add(tilt);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 10), CAM_W); arm.rotation.x = Math.PI / 2 - 0.38; arm.position.set(0, 0.04, -0.1); tilt.add(arm);
  const hs = new THREE.Mesh(box(0.15, 0.13, 0.36), CAM_W); hs.position.z = 0.12; tilt.add(hs);
  const hood = new THREE.Mesh(box(0.19, 0.015, 0.42), CAM_W); hood.position.set(0, 0.075, 0.15); tilt.add(hood);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 16), DARK); ring.rotation.x = Math.PI / 2; ring.position.z = 0.31; tilt.add(ring);
  const glassL = new THREE.Mesh(new THREE.CircleGeometry(0.038, 16), DARK); glassL.position.z = 0.326; tilt.add(glassL);
  bake(tilt);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), glowMat(3, 0.1, 0.1)); led.position.set(0.055, 0.04, 0.305); tilt.add(led);
  const cone = coneMesh(range, half, 0xff6b6b); cone.position.set(c.x, 0, c.z); scene.add(cone);
  return { x: c.x, z: c.z, range, half, base, yaw: base, body, led, cone, ph: rand(0, 6) };
});

// ================= alarm bells and motion sensors =================
// Red bells with strobe domes either side of the vault, and PIR sensors high in the back corners.
// The strobes flash and the sensor LEDs glow while an alarm or lockdown is on (see simulate).
const STROBE = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.45, 0.06, 0.06), toneMapped: false }), PIR_LED = glowMat(0.4, 0.05, 0.05);
{
  const red = M(0xc8102e, { metalness: 0.45, roughness: 0.3 }), plate = CAM_W;
  for (const sx of [-1, 1]) {
    const x = sx * 3.75, z = -8.97;
    add(new THREE.Mesh(box(0.34, 0.42, 0.04), plate), x, 3.2, z + 0.02, false);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.09, 28).rotateX(Math.PI / 2), red), x, 3.15, z + 0.09, false);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 10).rotateX(Math.PI / 2), STEEL), x, 3.15, z + 0.16, false);
    add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), STROBE), x, 3.36, z + 0.06, false);
  }
  for (const sx of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(sx * 11.78, 3.75, -8.78); g.rotation.y = sx > 0 ? -Math.PI * 0.75 : Math.PI * 0.75; scene.add(g);
    const b = new THREE.Mesh(box(0.12, 0.14, 0.08), plate); g.add(b);
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0xf4f4f4, { roughness: 0.2 })); lens.rotation.x = Math.PI / 2; lens.position.z = 0.04; g.add(lens);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 4), PIR_LED); led.position.set(0.035, -0.05, 0.042); g.add(led);
  }
}

// ================= people =================
const GEO = {
  leg: new THREE.CapsuleGeometry(0.085, 0.5, 4, 8), torso: new THREE.CapsuleGeometry(0.21, 0.4, 6, 12), arm: new THREE.CapsuleGeometry(0.06, 0.4, 4, 8),
  hand: new THREE.SphereGeometry(0.06, 8, 6), head: new THREE.SphereGeometry(0.17, 16, 12), eye: new THREE.SphereGeometry(0.022, 6, 5),
  shoe: box(0.13, 0.08, 0.24), hair: new THREE.SphereGeometry(0.18, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
  bun: new THREE.SphereGeometry(0.09, 10, 8), longHair: new THREE.CylinderGeometry(0.17, 0.2, 0.34, 14, 1, true),
  capTop: new THREE.CylinderGeometry(0.18, 0.19, 0.1, 16), visor: box(0.24, 0.025, 0.14), skirt: new THREE.ConeGeometry(0.33, 0.55, 16, 1, true),
  front: box(0.15, 0.34, 0.03), bow: box(0.13, 0.045, 0.03), tie: box(0.05, 0.3, 0.02), badge: new THREE.CylinderGeometry(0.035, 0.035, 0.015, 10), epaulette: box(0.14, 0.03, 0.12),
  gown: new THREE.ConeGeometry(0.4, 0.96, 18, 1, true), mask: box(0.3, 0.075, 0.08), lens: new THREE.TorusGeometry(0.038, 0.008, 6, 14), tache: box(0.09, 0.022, 0.02), capBand: new THREE.CylinderGeometry(0.188, 0.188, 0.03, 16, 1, true),
};
const SKINS = [0xf5d0b0, 0xe8b48a, 0xc68863, 0x8d5a3b, 0x5c3a24, 0xf2c9a0];
const SHIRTS = [0x264653, 0x2a9d8f, 0xe9c46a, 0xf4a261, 0xe76f51, 0x9b5de5, 0xf15bb5, 0x00bbf9, 0x8338ec, 0xffffff, 0x3d405b, 0xc1121f];
const PANTS = [0x22223b, 0x3d405b, 0x111111, 0x4a4e69, 0x6b4f3a, 0x1d3557];
const HAIRS = [0x2b1d14, 0x4a2c1a, 0x111111, 0x8d6e63, 0xd4a373, 0x9e9e9e];
// ---- skinned characters: Kenney "Animated Characters Protagonists" (CC0, see assets/LICENSE.txt) ----
// Loaded once at boot. If the files can't be fetched (file://, offline first visit) CHAR stays null and
// human() builds the procedural capsule people instead, so the game always runs.
let CHAR = null;
const CHAR_FILES = ['body_m', 'body_f', 'body_l', 'body_s', 'anims'];
const SKIN_S = 512, HEADS = 3; // skins.dat: a recolour map per head (short hair, moustache, long hair), see tools/build-chars.mjs
async function loadChars() {
  try {
    const loader = new GLTFLoader();
    const get = async f => { const r = await fetch(new URL('assets/' + f, location.href)); if (!r.ok) throw new Error(f + ' ' + r.status); return r.arrayBuffer(); };
    const gunzip = b => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const all = Promise.all([...CHAR_FILES.map(async f => loader.parseAsync(await get(f + '.glb'), '')), get('skins.dat').then(gunzip)]);
    const files = await Promise.race([all, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 12000))]);
    const C = { tpl: {} }, px = new Uint8Array(files.pop());
    CHAR_FILES.forEach((f, i) => { C[f] = files[i]; });
    C.clips = Object.fromEntries(C.anims.animations.map(c => [c.name, c]));
    // crouching is layered on top of idle or walk, as the difference from standing
    C.clips.CrouchAdd = THREE.AnimationUtils.makeClipAdditive(C.clips.Crouch.clone(), 0, C.clips.Idle);
    C.skins = Array.from({ length: HEADS }, (_, i) => {
      const t = new THREE.DataTexture(px.subarray(i * SKIN_S * SKIN_S * 2, (i + 1) * SKIN_S * SKIN_S * 2), SKIN_S, SKIN_S, THREE.RGFormat);
      t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
      return t;
    });
    return C;
  } catch (e) { console.warn('characters: using procedural people', e.message); return null; }
}
// standing height of each body (metres) and widths per build on top of it
const MODEL_H = { body_m: 1.78, body_f: 1.66, body_l: 1.74, body_s: 1.7 };
const BODY_W = { slim: 0.88, average: 1, heavy: 1.18, broad: 1.1, curvy: 1.04 }; // procedural width
const BODY_K = { slim: 0.92, average: 1, heavy: 1.12, broad: 1.08, curvy: 1.03 }; // skinned width
// per body: where hair, face, chest and hips are, measured once from the mesh (bind space, model units)
function charTemplate(model) {
  if (CHAR.tpl[model]) return CHAR.tpl[model];
  const scene = CHAR[model].scene; let sm;
  scene.traverse(o => { if (o.isSkinnedMesh) sm = o; });
  const g = sm.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, bones = sm.skeleton.bones;
  const box = {}, add = (k, i) => (box[k] = box[k] || new THREE.Box3()).expandByPoint(_va.fromBufferAttribute(P, i));
  let top = 0;
  for (let i = 0; i < P.count; i++) {
    let best = 0; for (let k = 1; k < 4; k++) if (SW.getComponent(i, k) > SW.getComponent(i, best)) best = k;
    const n = bones[SI.getComponent(i, best)].name;
    add(/Head|Neck/.test(n) ? 'head' : /Chest|Spine/.test(n) ? 'torso' : /Hips|UpLeg/.test(n) ? 'hips' : 'rest', i);
    top = Math.max(top, P.getY(i));
  }
  const bind = n => new THREE.Vector3().setFromMatrixPosition(sm.skeleton.boneInverses[bones.findIndex(b => b.name === n)].clone().invert());
  const right = bind('RightHand').x < 0 ? 'Right' : 'Left', left = right === 'Right' ? 'Left' : 'Right'; // the character's own right is -x
  // the point between the eyes: where that spot of the shared face texture lands on this mesh
  const UV = g.attributes.uv, I = g.index, eye = new THREE.Vector3(), tri = new THREE.Triangle(), bc = new THREE.Vector3(), E = new THREE.Vector2(322 / 1024, 222 / 1024);
  for (let f = 0; f < I.count; f += 3) {
    const [a, b, c] = [0, 1, 2].map(k => I.getX(f + k));
    tri.set(_va.set(UV.getX(a), UV.getY(a), 0), _vb.set(UV.getX(b), UV.getY(b), 0), _vd.set(UV.getX(c), UV.getY(c), 0));
    if (!tri.containsPoint(bc.set(E.x, E.y, 0))) continue;
    tri.getBarycoord(bc, bc);
    eye.fromBufferAttribute(P, a).multiplyScalar(bc.x).addScaledVector(_va.fromBufferAttribute(P, b), bc.y).addScaledVector(_vb.fromBufferAttribute(P, c), bc.z);
    break;
  }
  return CHAR.tpl[model] = { scene, top, box, eye, right, left, hipY: bind('Hips').y };
}
// per-person colours through a uniform palette and a shared recolour map, so everyone shares one shader program.
// Palette: 0 skin, 1 top, 2 sleeves, 3 trousers, 4 shoes, 5 hair, 6 tie knot, 7 shirt front, 8 long tie, 9 bow tie wings
function palMat(pal, skin) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0 });
  m.onBeforeCompile = s => {
    s.uniforms.uPal = { value: pal }; s.uniforms.uSkin = { value: skin };
    s.vertexShader = 'varying vec2 vSk;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSk = uv;');
    s.fragmentShader = 'uniform vec3 uPal[10];\nuniform sampler2D uSkin;\nvarying vec2 vSk;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  int reg = int(texelFetch(uSkin, ivec2(clamp(vSk, 0.0, 0.999) * ${SKIN_S}.0), 0).g * 255.0 + 0.5);
  diffuseColor.rgb *= uPal[reg] * texture(uSkin, vSk).r * 2.0;`);
  };
  m.customProgramCacheKey = () => 'heist-skin10';
  return m;
}
function skinnedBody(o, rig, female, body, ht) {
  const model = o.scale < 0.9 ? 'body_s' : female ? 'body_f' : body === 'heavy' || body === 'broad' ? 'body_l' : 'body_m'; // the small body has a child's proportions
  const tpl = charTemplate(model), root = SkeletonUtils.clone(tpl.scene), k = MODEL_H[model] / tpl.top;
  const top = o.gown || o.jacket || o.shirt, front = o.jacket ? o.shirt || 0xf4f1ea : top, tie = o.jacket ? o.tie || 0x111111 : front;
  const pal = [o.skin, top, o.sleeve || top, o.gown || (o.dress ? 0x1c1c22 : o.pants), o.shoe || 0x1a1a1a, o.style === 'bald' ? o.skin : o.hair || 0x2b1d14, tie,
    front, o.longTie ? tie : front, o.longTie ? front : tie].map(c => new THREE.Color(c));
  const mat = palMat(pal, CHAR.skins[female ? 2 : o.tache ? 1 : 0]), bone = {}; let sm;
  root.traverse(b => { if (b.isBone) bone[b.name] = b; if (b.isSkinnedMesh) { sm = b; b.material = mat; b.castShadow = true; b.frustumCulled = false; } });
  // anchors are placed in bind space (where the mesh was modelled) and parented to bones through the bind matrices,
  // because the rig's rest pose is not its bind pose
  const binv = n => sm.skeleton.boneInverses[sm.skeleton.bones.indexOf(bone[n])];
  const bindAt = n => new THREE.Vector3().setFromMatrixPosition(binv(n).clone().invert());
  const anchor = (b, x, y, z, rz = 0) => { const an = new THREE.Group(); an.position.set(x, y, z); an.rotation.z = rz; an.updateMatrix(); an.matrix.premultiply(sm.bindMatrix).premultiply(binv(b)); an.matrix.decompose(an.position, an.quaternion, an.scale); bone[b].add(an); return an; };
  // a frame that maps procedural-body coordinates (metres, 1.87 m person) onto this body: point q lands at off + sc * q
  const frame = (b, off, sc) => { const p = bindAt(b), f = new THREE.Group(); f.position.copy(off).sub(p); f.scale.copy(sc); anchor(b, p.x, p.y, p.z).add(f); return f; };
  const B = tpl.box, hs = B.head.getSize(new THREE.Vector3()).multiplyScalar(0.5 / 0.17);
  const t = B.torso, sx = Math.max(-t.min.x, t.max.x) / 0.22, sy = (t.max.y - t.min.y) / 0.47, sz = t.max.z / 0.21;
  const hp = B.hips, wy = t.min.y / 0.95, wx = Math.max(-hp.min.x, hp.max.x) / 0.2;
  root.scale.set(k * ht * BODY_K[body], k * ht, k * ht * BODY_K[body]);
  rig.add(root);
  const side = s => s < 0 ? tpl.right : tpl.left, inv = 1 / k;
  return {
    mixer: new THREE.AnimationMixer(root), acts: {}, bone, size: (o.scale || 1) * ht, tpl, k, mat, root,
    arm: [-1, 1].map(s => ['Arm', 'ForeArm', 'Hand'].map(n => bone[side(s) + n])),
    leg: [-1, 1].map(s => ['UpLeg', 'Leg', 'Foot'].map(n => bone[side(s) + n])),
    chest: frame('UpperChest', new THREE.Vector3(0, t.max.y - 1.42 * sy, 0), new THREE.Vector3(sx, sy, sz)),
    hips: frame('Hips', new THREE.Vector3(0, 0, 0), new THREE.Vector3(wx, wy, wx)),
    head: frame('Head', _va.set(0, 0.02, 0.155).multiply(hs).negate().add(tpl.eye), hs), // procedural eyes (0, 0.02, 0.155) on the real ones
    grip: [-1, 1].map(s => { const p = bindAt(side(s) + 'Hand'), g = anchor(side(s) + 'Hand', p.x + s * 0.12, p.y, p.z, s * Math.PI / 2); g.scale.setScalar(inv); return g; }),
  };
}
function human(o) {
  const g = new THREE.Group(), rig = new THREE.Group(); g.add(rig);
  // named characters (player, guards) pass a fixed body type; everyone else gets a random build and height
  const female = !!(o.gown || o.dress || o.style === 'long' || o.style === 'bun');
  const body = o.body || pick(female ? ['slim', 'average', 'average', 'curvy', 'heavy'] : ['slim', 'average', 'average', 'heavy', 'broad']);
  const ht = o.body ? 1 : rand(0.92, 1.08);
  const top = o.jacket || o.shirt, w = BODY_W[body];
  const sk = CHAR ? skinnedBody(o, rig, female, body, ht) : null;
  let legs, arms, torso, head, grip, skirt, chest = rig, hips = rig;
  if (sk) ({ head, chest, hips, grip } = sk);
  else {
    legs = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.1 * w, 0.74, 0); rig.add(p); const l = new THREE.Mesh(GEO.leg, M(o.pants)); l.position.y = -0.33; p.add(l); const sh = new THREE.Mesh(GEO.shoe, M(o.shoe || 0x1a1a1a)); sh.position.set(0, -0.68, 0.04); p.add(sh); return p; });
    torso = new THREE.Mesh(GEO.torso, M(top)); torso.position.y = 1.08; torso.scale.x = w; torso.castShadow = true; rig.add(torso);
    arms = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.28 * w, 1.38, 0); p.rotation.z = s * 0.08; rig.add(p); const a = new THREE.Mesh(GEO.arm, M(o.sleeve || top)); a.position.y = -0.24; p.add(a); const h = new THREE.Mesh(GEO.hand, M(o.skin)); h.position.y = -0.5; p.add(h); return p; });
    grip = arms.map(p => { const q = new THREE.Group(); q.position.y = -0.5; p.add(q); return q; }); // props held in the hand
    head = new THREE.Group(); head.position.y = 1.7; rig.add(head);
    const hs = new THREE.Mesh(GEO.head, M(o.skin)); hs.castShadow = true; head.add(hs);
    for (const sx of [-0.06, 0.06]) { const e = new THREE.Mesh(GEO.eye, M(0x111111)); e.position.set(sx, 0.02, 0.155); head.add(e); }
    if (o.tache) { const t = new THREE.Mesh(GEO.tache, M(o.hair || 0xdddddd)); t.position.set(0, -0.055, 0.155); head.add(t); }
    if (o.style !== 'cap' && o.style !== 'guard' && o.style !== 'bald') {
      const hm = M(o.hair || 0x2b1d14), hr = new THREE.Mesh(GEO.hair, hm); hr.position.y = 0.02; hr.rotation.x = -0.25; head.add(hr);
      if (o.style === 'long') { const lh = new THREE.Mesh(GEO.longHair, hm); lh.position.set(0, -0.1, -0.03); head.add(lh); }
      if (o.style === 'bun') { const b = new THREE.Mesh(GEO.bun, hm); b.position.set(0, 0.15, -0.1); head.add(b); }
    }
  }
  // clothing and accessories, in procedural-body coordinates (chest/hips) or head coordinates
  if (o.jacket && !sk) { // dinner jacket: white shirt front and a tie or bow tie (skinned bodies paint them)
    const front = new THREE.Mesh(GEO.front, M(o.shirt || 0xf4f1ea)); front.position.set(0, 1.16, 0.19); chest.add(front);
    const tie = new THREE.Mesh(o.longTie ? GEO.tie : GEO.bow, M(o.tie || 0x111111)); tie.position.set(0, o.longTie ? 1.18 : 1.31, 0.215); chest.add(tie);
  }
  if (sk && o.style === 'bun') { const b = new THREE.Mesh(GEO.bun, M(o.hair || 0x2b1d14)); b.position.set(0, 0.12, -0.15); head.add(b); }
  if (o.badge) { const b = new THREE.Mesh(GEO.badge, GOLD); b.rotation.x = Math.PI / 2; b.position.set(0.1 * w, 1.22, 0.2); chest.add(b); }
  if (o.epaulettes) for (const s of [-1, 1]) { const e = new THREE.Mesh(GEO.epaulette, GOLD); e.position.set(s * 0.22 * w, 1.42, 0); chest.add(e); }
  if (o.gown || o.dress) { // hangs from a waist pivot so it can tilt over the lap when seated
    skirt = new THREE.Group(); skirt.position.y = 0.95; hips.add(skirt);
    const sk = new THREE.Mesh(o.gown ? GEO.gown : GEO.skirt, o.gown ? M(o.gown, { roughness: 0.45 }) : M(o.shirt)); sk.position.y = (o.gown ? 0.48 : 0.66) - 0.95; sk.castShadow = true; skirt.add(sk);
  }
  if (o.mask) { const mk = new THREE.Mesh(GEO.mask, o.mask === 'gold' ? GOLD : M(o.mask, { roughness: 0.4 })); mk.position.set(0, 0.025, 0.12); if (sk) mk.scale.set(1, 0.9, 0.5); head.add(mk); } // flat toy faces want a thinner mask
  if (o.glasses) for (const sx of [-0.065, 0.065]) { const gl = new THREE.Mesh(GEO.lens, M(0x111111)); gl.position.set(sx, 0.025, 0.16); head.add(gl); }
  if (o.style === 'cap' || o.style === 'guard') {
    const ct = new THREE.Mesh(GEO.capTop, M(o.hat)); ct.position.y = 0.13; head.add(ct);
    const v = new THREE.Mesh(GEO.visor, M(o.style === 'guard' ? 0x0b132b : o.hat)); v.position.set(0, 0.09, 0.16); head.add(v);
    if (o.style === 'guard') { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 10), GOLD); b.rotation.x = Math.PI / 2; b.position.set(0, 0.14, 0.19); head.add(b); }
    if (o.capBand) { const band = new THREE.Mesh(GEO.capBand, GOLD); band.position.y = 0.1; head.add(band); }
  }
  if (o.earpiece) { const e = new THREE.Mesh(GEO.eye, M(0x111111)); e.scale.setScalar(1.4); e.position.set(0.17, 0, 0.02); head.add(e); }
  if (o.beret) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 16), M(o.beret)); b.position.set(0.02, 0.16, 0); b.rotation.z = 0.2; head.add(b); }
  if (o.scale) g.scale.setScalar(o.scale);
  scene.add(g);
  return { g, rig, legs, arms, head, torso, grip, skirt, ...sk };
}
const DARK_SUITS = [0x111318, 0x1d2333, 0x2b2b33, 0x3a2e2a, 0x1b1030];
function randomLook(dress) {
  const d = dress ?? Math.random() < 0.3, suit = !d && Math.random() < 0.55;
  return { skin: pick(SKINS), shirt: suit ? 0xf4f1ea : pick(SHIRTS), jacket: suit ? pick(DARK_SUITS) : null, tie: pick([0x111111, 0xb5172f, 0x1d3557, 0xd4af5f]), longTie: Math.random() < 0.4, pants: suit ? 0x15161c : pick(PANTS), hair: pick(HAIRS), style: pick(['short', 'short', 'long', 'bun', 'bald', d ? 'long' : 'short']), hat: pick(SHIRTS), dress: d };
}
// each guard has a recognisable look that matches their personality
function guardLook(name) {
  const base = { shirt: 0xf4f1ea, pants: 0x14213d, shoe: 0x0b0b0b, badge: true, earpiece: true, longTie: true, tie: 0x0b132b };
  return {
    'Officer Kim': { ...base, skin: 0xf2c9a0, jacket: 0x1d3557, style: 'guard', hat: 0x14213d, glasses: true, body: 'average' },
    'Officer Vega': { ...base, skin: 0xc68863, jacket: 0x2b2d42, tie: 0xb5172f, style: 'bun', hair: 0x2b1d14, body: 'slim' },
    'Officer Diaz': { ...base, skin: 0x8d5a3b, jacket: 0x3d3b2a, pants: 0x2a2a20, style: 'guard', hat: 0x2a2a20, body: 'heavy' },
    'Officer Novak': { ...base, skin: 0xe8b48a, jacket: 0x0b0b10, pants: 0x0b0b10, style: 'guard', hat: 0x0b0b10, capBand: true, epaulettes: true, tache: true, hair: 0xdddddd, body: 'broad' },
  }[name] || { ...base, skin: pick(SKINS), jacket: 0x1d3557, style: 'guard', hat: 0x14213d };
}
// player outfits: more unlock with stars
const OUTFITS = [
  { id: 'tux', name: 'Black tie', need: 0, look: { jacket: 0x111318, tie: 0xb5172f, pants: 0x111318, mask: 0x111111, style: 'short', hair: 0x1b1b1b } },
  { id: 'gown', name: 'Evening gown', need: 3, look: { gown: 0x5a189a, shirt: 0x5a189a, sleeve: 0xf2c9a0, pants: 0x5a189a, mask: 'gold', style: 'long', hair: 0x4a2c1a } },
  { id: 'ivory', name: 'Ivory jacket', need: 6, look: { jacket: 0xefe8da, tie: 0x111111, pants: 0x111318, mask: 0x111111, style: 'short', hair: 0x4a2c1a } },
  { id: 'gold', name: 'Golden mask', need: 9, look: { jacket: 0x1b1030, tie: 0xd4af5f, pants: 0x1b1030, mask: 'gold', style: 'bald' } },
];
const starTotal = () => Object.values(prog.stars).reduce((s, n) => s + n, 0);
const outfitId = () => { const o = OUTFITS.find(x => x.id === load('heist.outfit', 'tux')); return o && starTotal() >= o.need ? o.id : 'tux'; };
const agents = [];
function agent(h, x, z, o) { const a = { h, x, z, yaw: o.yaw || 0, path: [], speed: o.speed || 1.1, run: false, curSpeed: 0, phase: Math.random() * 6, amp: 0, kind: o.kind, state: 'idle', t: rand(0, 3), sit: false, photo: 0, poi: null, chatty: Math.random() < 0.4, ...o }; agents.push(a); sync(a); return a; }
function sync(a) { a.h.g.position.set(a.x, 0, a.z); a.h.g.rotation.y = a.yaw; }
const lerpAng = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
function goTo(a, x, z) { a.path = findPath(a.x, a.z, x, z); return a.path.length > 0; }
function stepAgent(a, dt) {
  if (!a.path.length) { a.curSpeed = 0; a.pv = 0; return true; }
  // stuck (wedged in a crowd or a corner): replan once, then give up so the AI picks its next move
  if (a.kind !== 'player' && (a.stk = (a.stk || 0) + dt) > 1.2) {
    const still = a.skx != null && Math.hypot(a.x - a.skx, a.z - a.skz) < 0.25; a.stk = 0; a.skx = a.x; a.skz = a.z;
    if (still) { a.stuck = (a.stuck || 0) + 1; if (a.stuck > 1) { a.stuck = 0; a.path = []; a.curSpeed = 0; return true; } const e = a.path[a.path.length - 1]; a.path = findPath(a.x, a.z, e[0], e[1]); if (!a.path.length) { a.curSpeed = 0; return true; } }
    else a.stuck = 0;
  }
  const [tx, tz] = a.path[0], dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz);
  if (d < 0.06) { a.path.shift(); if (a.path.length) return false; a.curSpeed = 0; return true; }
  let sp = a.speed * (a.run ? 2.1 : a.kind === 'player' && a.sneak ? 0.45 : 1);
  if (a.kind === 'player') { a.pv = Math.min(sp, Math.max(a.pv || 0, a.curSpeed || 0) + sp * 8 * dt); sp = a.pv; } // ease in on tap-to-walk
  const st = Math.min(d, sp * dt);
  a.x += dx / d * st; a.z += dz / d * st; a.curSpeed = sp;
  a.yaw = lerpAng(a.yaw, Math.atan2(dx, dz), 1 - Math.exp(-14 * dt));
  return false;
}
function animate(a, dt) {
  if (a.h.mixer) return animSkinned(a, dt);
  const h = a.h, moving = a.curSpeed > 0.05, k = Math.min(1, dt * 8);
  a.amp += ((moving ? Math.min(1, a.curSpeed / 1.3) : 0) - a.amp) * Math.min(1, dt * 10);
  h.head.rotation.y = a.headYaw || 0;
  if (a.sit) {
    h.legs.forEach(l => { l.rotation.x = -1.35; }); h.rig.position.y = -0.3; h.rig.rotation.x = 0;
    h.arms.forEach(p => { p.rotation.x = -0.4; }); return;
  }
  // poses blend smoothly: crouch for sneaking or hiding, lean forward when running or chasing
  a.crouch = (a.crouch || 0) + ((a.sneak || a.hidden ? 1 : 0) - (a.crouch || 0)) * k;
  const leanTo = (a.run && moving ? 0.16 : 0) + (a.state === 'chase' ? 0.14 : 0) + a.crouch * 0.28 + (a.stealing ? 0.12 : 0);
  a.lean = (a.lean || 0) + (leanTo - (a.lean || 0)) * k;
  a.breath = (a.breath || Math.random() * 6) + dt * 2.2;
  h.rig.position.y = Math.abs(Math.sin(a.phase)) * 0.045 * a.amp - a.crouch * 0.16 + jumpLift(a);
  h.rig.rotation.x = a.lean;
  h.torso.scale.y = 1 + (moving ? 0 : Math.sin(a.breath) * 0.018);
  a.phase += dt * (3 + a.curSpeed * (a.crouch > 0.5 ? 5.5 : 4.2));
  const sw = Math.sin(a.phase) * 0.62 * a.amp * (1 - a.crouch * 0.4);
  h.legs[0].rotation.x = sw - a.crouch * 0.55; h.legs[1].rotation.x = -sw + a.crouch * 0.45;
  h.arms[0].rotation.x = -sw * 0.8 - a.crouch * 0.5; h.arms[1].rotation.x = sw * 0.8 - a.crouch * 0.5;
  h.arms[0].rotation.z = -0.08; h.arms[1].rotation.z = 0.08;
  if (a.kind === 'dancer') { h.arms[0].rotation.x = -1.2; h.arms[1].rotation.x = -0.9 + Math.sin(a.phase) * 0.3; }
  if (a.kind === 'cleaner' && a.state === 'mop') h.arms[0].rotation.x = Math.sin(a.breath * 1.8) * 0.35;
  const pose = armPose(a);
  for (const i of [0, 1]) if (pose[i]) { h.arms[i].rotation.x = pose[i][0]; if (pose[i][1]) h.arms[i].rotation.z = (i ? 1 : -1) * pose[i][1]; }
}
// held poses shared by both rigs, per arm [angle, spread, forearm angle, forearm spread]: angle like a shoulder swing,
// 0 = hanging, -PI/2 = pointing forward, +ve = behind; spread +ve = outward. The forearm defaults to the upper arm's line.
// Index 0 is the right arm, 1 the left.
const POSE = {
  lap: [-0.32, 0.02, -1.38, -0.42],        // seated: hands resting on the thighs
  tray: [-0.12, 0.16, -1.52, 0.02],        // waiter: elbow at the side, forearm level, tray on the palm
  phone: [-0.18, 0.02, -2.05, -0.5],       // looking down at a phone held in front of the chest
  photo: [-1.05, 0.06, -1.62, -0.42],      // phone up at eye level to take a picture
  book: [-0.16, 0.06, -1.82, -0.55],       // a guidebook held against the chest
  back: [0.42, 0.05, 0.75, -1.35],         // hands clasped behind the back
};
// height of a jump at this moment: a smooth arc between take-off and landing (0.18 and 0.82 of the jump)
const jumpLift = a => { if (!(a.jumpT > 0)) return 0; const jp = 1 - a.jumpT / JUMP_T; return jp < 0.18 || jp > 0.82 ? 0 : 0.34 * Math.sin(Math.PI * (jp - 0.18) / 0.64); };
function armPose(a) {
  const p = [null, null];
  if (a.jumpT > 0) { const k = 1 - a.jumpT / JUMP_T; if (k > 0.12 && k < 0.88) p[0] = p[1] = [-0.55, 0.45, -1.0, 0.3]; } // arms out for balance in the air
  if (a.sit) p[0] = p[1] = POSE.lap;
  if (a.kind === 'dancer') { const sw = Math.sin(a.phase * 0.5) * 0.08; p[0] = [-0.75 + sw, 0.75, -1.15 + sw, 0.55]; p[1] = [-0.85 - sw, 0.05, -1.7, -0.75]; } // waltz hold: one hand out to the partner's, the other on their shoulder
  if (a.kind === 'cleaner' && a.state === 'mop') p[0] = [-0.7 + Math.sin(a.phase * 0.6) * 0.35, 0];
  if (a.kind === 'waiter') p[0] = POSE.tray;
  if (a.kind === 'staff') { const ty = Math.sin(a.phase * 2.1) * 0.05; p[0] = [-0.38, 0.08, -1.4 + ty, -0.35]; p[1] = [-0.38, 0.08, -1.4 - ty, -0.35]; a.headPitch = 0.25 + Math.sin(a.phase * 0.07) * 0.2; } // typing at the till
  if (a.kind === 'guide') {
    p[1] = POSE.book;
    if (a.state === 'talk') p[0] = [-0.55 + Math.sin(a.phase * 0.55) * 0.18, 0.35, -1.25 + Math.sin(a.phase * 0.9) * 0.3, 0.25]; // explaining, open hand toward the group
  }
  if (a.idle === 'back' && !a.sit && a.curSpeed < 0.05) p[0] = p[1] = POSE.back;
  if (a.idle === 'chat' && a.curSpeed < 0.05 && a.talkT > 0) p[a.chatHand || 0] = [-0.35, 0.2, -1.2 + Math.sin(a.phase * 1.3) * 0.35, 0.15 + Math.sin(a.phase * 0.7) * 0.2];
  if (a.idle === 'phone') p[0] = POSE.phone;
  if (a.photo > 0) p[0] = POSE.photo;
  if (a.kind === 'guard' && (a.state === 'investigate' || a.state === 'search')) p[1] = [-1.35, 0]; // torch raised
  else if (a.kind === 'guard' && a.state === 'pause' && a.trait && a.trait.speed < 1) p[0] = p[1] = POSE.back; // the slower guards stand at ease
  if (a.stealing) { p[0] = [-1.3, 0]; p[1] = [-1.3 + Math.sin(a.phase * 3) * 0.2, 0]; }
  if (a.handsUp) p[0] = p[1] = [-2.9, 0.35];
  return p;
}
// objects carried in a hand follow the palm every frame but stay level, so trays and phones never tilt with the wrist
const armDir = (out, ang, spread, side, yaw) => out.set(side * spread, -Math.cos(ang), -Math.sin(ang)).normalize().applyAxisAngle(UP, yaw);
function carryTick(a) {
  if (!a.carry) return;
  for (const c of a.carry) {
    const show = !c.when || c.when(a); c.obj.visible = show;
    if (!show) continue;
    a.h.grip[c.hand].getWorldPosition(_va); // also refreshes the person's world matrix
    a.h.g.worldToLocal(_va.add(_vb.set(...c.off).applyAxisAngle(UP, a.yaw)));
    c.obj.position.copy(_va); c.obj.rotation.set(typeof c.tilt === 'function' ? c.tilt(a) : c.tilt || 0, 0, 0); // the person's own turn is the parent's
  }
}
// skinned people: idle, walk or run, speed-matched to the feet, with crouching layered on top, then held arm poses,
// seated legs and the guards' head turn applied to the bones after the mixer
const CLIP_SPEED = { Walk: 0.8, Run: 2.3 }; // metres per second at normal speed for a 1.78 m body
const UP = new THREE.Vector3(0, 1, 0), _va = new THREE.Vector3(), _vb = new THREE.Vector3(), _vd = new THREE.Vector3(), _vf = new THREE.Vector3(), _vs = new THREE.Vector3(), _vt = new THREE.Vector3(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qc = new THREE.Quaternion();
function playClip(h, name, ts) {
  let act = h.acts[name];
  if (!act) act = h.acts[name] = h.mixer.clipAction(CHAR.clips[name]);
  if (h.cur !== act) {
    act.reset().play(); act.time = Math.random() * act.getClip().duration; // crowds don't move in step
    if (h.cur) act.crossFadeFrom(h.cur, 0.25, false);
    h.cur = act;
  }
  act.setEffectiveTimeScale(ts);
}
function aimBone(b, child, dir, w) {
  b.getWorldPosition(_va); child.getWorldPosition(_vb); _vb.sub(_va).normalize();
  _qa.setFromUnitVectors(_vb, dir).multiply(b.getWorldQuaternion(_qb));
  b.parent.getWorldQuaternion(_qc).invert().multiply(_qa);
  b.quaternion.slerp(_qc, w); b.updateMatrixWorld(true);
}
function animSkinned(a, dt) {
  const h = a.h, v = a.curSpeed, s = v / h.size;
  a.phase += dt * 6;
  // everyone idles at their own pace, so a standing crowd never breathes in step
  let clip = 'Idle', ts = a.kind === 'dancer' ? 1.6 : (a.idleTs ||= rand(0.75, 1.2));
  if (v > 0.05 && !a.sit) { clip = s > 1.9 && !(a.sneak || a.hidden) ? 'Run' : 'Walk'; ts = Math.max(0.6, Math.min(2, s / CLIP_SPEED[clip])); }
  playClip(h, clip, ts);
  if (!h.crouch) { h.crouch = h.mixer.clipAction(CHAR.clips.CrouchAdd); h.crouch.blendMode = THREE.AdditiveAnimationBlendMode; h.crouch.play(); h.crouch.paused = true; h.crouch.time = CHAR.clips.CrouchAdd.duration * 0.999; }
  const jp = a.jumpT > 0 ? 1 - a.jumpT / JUMP_T : -1, squat = jp < 0 ? 0 : jp < 0.18 ? jp / 0.18 * 0.45 : jp > 0.82 ? (1 - jp) / 0.18 * 0.45 : 0;
  a.crouch = (a.crouch || 0) + (Math.max(((a.sneak || a.hidden) && !a.sit ? 0.7 : 0), squat) - (a.crouch || 0)) * Math.min(1, dt * (jp >= 0 ? 20 : 8)); // 0.7 of the clip's deep squat
  h.crouch.setEffectiveWeight(a.crouch);
  h.mixer.update(dt);
  // seated: the hip joint sits just above the seat so the thighs rest on it, thighs level and forward,
  // shins angled so the feet land flat on the floor whatever the person's height (two-bone solve)
  h.rig.position.y = a.sit ? SEAT_Y + 0.085 * h.size - h.tpl.hipY * h.k * h.size : jumpLift(a);
  if (a.sit) {
    const fwd = armDir(_vf, -Math.PI / 2, 0, 1, a.yaw), ankle = 0.085 * h.size;
    for (const [up, low, foot] of h.leg) {
      aimBone(up, low, _vs.copy(fwd).add(_vt.set(0, -0.04, 0)).normalize(), 1);
      low.getWorldPosition(_vt); foot.getWorldPosition(_vs);
      const len = _vt.distanceTo(_vs), drop = Math.min(len, Math.max(0, _vt.y - ankle)), reach = Math.sqrt(Math.max(0, len * len - drop * drop));
      aimBone(low, foot, _vs.copy(fwd).multiplyScalar(reach).add(_vt.set(0, -drop, 0)).normalize(), 1);
    }
  }
  if (h.skirt) h.skirt.rotation.x = a.sit ? -1.25 : 0;
  const pose = armPose(a);
  a.aimW = a.aimW || [0, 0]; a.aimA = a.aimA || [[0, 0], [0, 0]];
  for (const i of [0, 1]) {
    a.aimW[i] += ((pose[i] ? 1 : 0) - a.aimW[i]) * Math.min(1, dt * 9);
    if (pose[i]) a.aimA[i] = pose[i];
    if (a.aimW[i] < 0.01) continue;
    const [ang, spread, fa, fs] = a.aimA[i], [up, low, hand] = h.arm[i], side = i ? 1 : -1;
    aimBone(up, low, armDir(_vs, ang, spread, side, a.yaw), a.aimW[i]);
    aimBone(low, hand, fa == null ? _vs : armDir(_vs, fa, fs, side, a.yaw), a.aimW[i]); // bent elbow when a forearm angle is given
  }
  if (a.headYaw || a.headPitch) { // guards scanning, guests glancing around or down at a phone
    const hb = h.bone.Head;
    _qa.setFromAxisAngle(UP, a.headYaw || 0).multiply(hb.getWorldQuaternion(_qb));
    if (a.headPitch) _qa.premultiply(_qb.setFromAxisAngle(armDir(_vt, -Math.PI / 2, 0, 1, a.yaw + Math.PI / 2), a.headPitch));
    hb.quaternion.copy(hb.parent.getWorldQuaternion(_qc).invert().multiply(_qa));
  }
  carryTick(a);
}

function takePoi(a, filter) {
  const free = POIS.filter(p => !p.busy && (!filter || filter(p)));
  if (!free.length) return null;
  const p = pick(free); p.busy = a; if (a) a.poi = p; return p;
}
function releasePoi(a) { if (a.poi) { a.poi.busy = null; a.poi = null; } }

const flashes = [], rings = [], later = [];
const after = (sec, fn) => later.push([sec, fn]); // runs on game time, so pausing delays it instead of losing it
const ringGeo = new THREE.RingGeometry(0.45, 0.6, 40);
function burst(pos, col, size = 1.4) {
  const s = glowSprite(col, 0.1); s.position.copy(pos); scene.add(s); flashes.push({ s, t: 0, size });
}
function noiseRing(x, z) {
  const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.7, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.05, z); scene.add(m); rings.push({ m, t: 0 });
}
// ---- small hand-held objects ----
const PHONE_BODY = M(0x15171c, { roughness: 0.35, metalness: 0.4 }), PHONE_SCR = glowMat(0.35, 0.55, 0.8);
const PHONE_GEO = box(0.07, 0.009, 0.14), PHONE_MATS = [PHONE_BODY, PHONE_BODY, PHONE_SCR, PHONE_BODY, PHONE_BODY, PHONE_BODY]; // screen on the top face
const phoneMesh = () => new THREE.Mesh(PHONE_GEO, PHONE_MATS);
function carry(a, obj, hand, off, o = {}) {
  if (a.h.mixer) { a.h.g.add(obj); obj.visible = !o.when; (a.carry ||= []).push({ obj, hand, off, ...o }); } // conditional items start hidden
  else { obj.position.set(0, -0.02, 0.06); a.h.grip[hand].add(obj); } // capsule people: parent to the hand
  return obj;
}
// ---- guests: arrive through the front door, visit a few things, then leave; new guests keep the hall about as full ----
const ENTRY = [0, 11.8], DOOR_IN = [0, 8.2];
const arrivals = [];
function visitorLook() { return human(randomLook()); }
function newGuest(a) {
  a.visits = Math.floor(rand(2, 6)); a.idle = null;
  a.phone = carry(a, phoneMesh(), 0, [0, 0.015, 0.02], { when: q => q.idle === 'phone' || q.photo > 0, tilt: q => q.photo > 0 ? -1.45 : -0.6 });
  return a;
}
function spawnVisitor(sitting) {
  const p = takePoi(null, q => sitting ? q.kind === 'sit' : q.kind === 'view');
  if (!p) return;
  const a = newGuest(agent(visitorLook(), p.x, p.z, { kind: 'visitor', speed: rand(0.85, 1.2) }));
  p.busy = a; a.poi = p;
  if (p.kind === 'sit') sitDown(a, p, rand(6, 20));
  else { a.state = 'look'; a.yaw = Math.atan2(p.lx - p.x, p.lz - p.z); a.t = rand(2, 8); pickActivity(a); }
  sync(a);
}
function arriveGuest() {
  const a = newGuest(agent(visitorLook(), ENTRY[0] + rand(-0.6, 0.6), ENTRY[1], { kind: 'visitor', speed: rand(0.85, 1.2), yaw: Math.PI }));
  a.state = 'in';
  if (lowQ) { a.shadowOn = false; a.h.g.traverse(o => { if (o.isMesh) o.castShadow = false; }); } // Low: people cast no shadows (the shadow map is static)
}
function removeAgent(a) {
  releasePoi(a); scene.remove(a.h.g);
  if (a.h.mixer) { a.h.mixer.stopAllAction(); a.h.mixer.uncacheRoot(a.h.root); a.h.mat.dispose(); } // the outfit material is this person's own; everything else is shared
  const i = agents.indexOf(a); if (i >= 0) agents.splice(i, 1);
}
function sitDown(a, p, t) {
  a.sit = true; a.x = p.seatX; a.z = p.seatZ; a.yaw = p.yaw ?? 0; a.state = 'sit'; a.t = t; a.faceYaw = null;
  a.idle = Math.random() < 0.35 ? 'phone' : null; a.headPitch = a.idle === 'phone' ? 0.45 : 0;
}
// what a guest does once they reach something to look at
function pickActivity(a) {
  a.idle = null; a.headPitch = 0; a.photoAt = null;
  if (!a.phone) return; // children just look
  const r = Math.random(), mate = agents.find(b => b !== a && b.kind === 'visitor' && b.state === 'look' && !b.idle && Math.hypot(b.x - a.x, b.z - a.z) < 1.7);
  if (mate && r < 0.5) { // strike up a conversation: face each other and talk with the hands
    a.chatNext = rand(0.3, 1.2); mate.chatNext = rand(3, 4);
    for (const [p, q] of [[a, mate], [mate, a]]) { p.idle = 'chat'; p.mate = q; p.replyNext = false; p.chatHand = Math.random() < 0.5 ? 0 : 1; p.faceYaw = Math.atan2(q.x - p.x, q.z - p.z); p.t = Math.max(p.t, rand(5, 9)); }
  } else if (r < 0.25) a.photoAt = rand(0.8, 2);
  else if (r < 0.42) { a.idle = 'phone'; a.headPitch = 0.45; }
  else if (r < 0.75) a.idle = 'back';
}
function visitorThink(a, dt) {
  if (a.state === 'in' || a.state === 'out') { // walking through the doorway, off the nav grid
    const tz = a.state === 'in' ? DOOR_IN[1] : ENTRY[1] + 0.5, d = tz - a.z, st = Math.min(Math.abs(d), a.speed * dt);
    a.z += Math.sign(d) * st; a.curSpeed = a.speed; a.yaw = lerpAng(a.yaw, d < 0 ? Math.PI : 0, Math.min(1, dt * 8));
    if (Math.abs(d) < 0.02) {
      if (a.state === 'out') { removeAgent(a); arrivals.push(rand(2, 7)); return; }
      a.state = 'look'; a.t = 0; a.visits++; // just arrived: the first stop is free
    }
    return;
  }
  if (a.state === 'leave') { if (stepAgent(a, dt)) { if (Math.hypot(a.x - DOOR_IN[0], a.z - DOOR_IN[1]) < 0.7) { a.x = clamp(a.x, -0.9, 0.9); a.state = 'out'; } else if (!goTo(a, ...DOOR_IN)) a.state = 'look'; } return; }
  if (a.state === 'go') {
    if (stepAgent(a, dt)) {
      const p = a.poi;
      if (p && p.kind === 'sit') sitDown(a, p, rand(8, 18));
      else { a.state = 'look'; a.t = rand(3, 8); if (p) a.faceYaw = Math.atan2(p.lx - a.x, p.lz - a.z); pickActivity(a); }
    }
  } else {
    if (a.faceYaw != null) a.yaw = lerpAng(a.yaw, a.faceYaw, Math.min(1, dt * 5));
    a.headYaw = a.idle === 'back' || (!a.idle && !a.sit) ? Math.sin(a.phase * 0.12 + a.x) * 0.35 : 0; // glance around the room
    if (a.startle > 0) { a.startle -= dt; a.headYaw = Math.sin(a.phase * 0.6) * 0.5; } // something happened: look around
    if (a.idle === 'chat' && a.mate) { // take turns: speak when the other has finished, nod while listening
      a.chatNext -= dt;
      if (a.chatNext <= 0 && !(a.mate.talkT > 0)) { a.chatNext = rand(4.5, 8); say(a, line(a.replyNext ? 'reply' : 'chat'), 2.6); a.replyNext = false; a.mate.replyNext = true; a.mate.chatNext = Math.max(a.mate.chatNext, 2.8); }
      a.headPitch = a.mate.talkT > 0 ? Math.sin(a.phase * 0.9) * 0.1 : 0;
    }
    if (a.photoAt != null) { a.photoAt -= dt; if (a.photoAt <= 0) { a.photo = 1.4; a.photoAt = null; a.flashAt = 0.8; } }
    if (a.photo > 0) { a.photo -= dt; if (a.flashAt != null) { a.flashAt -= dt; if (a.flashAt <= 0) { const v = new THREE.Vector3(); a.phone.getWorldPosition(v); burst(v, new THREE.Color(4, 4, 4)); a.flashAt = null; } } }
    a.t -= dt;
    if (a.t <= 0) {
      if (a.sit) { a.sit = false; a.h.rig.position.y = 0; const p = a.poi; a.x = p.x; a.z = p.z; }
      releasePoi(a); a.faceYaw = null; a.idle = null; a.headYaw = 0; a.headPitch = 0; if (a.mate && a.mate.mate === a) { a.mate.mate = null; if (a.mate.idle === 'chat') a.mate.idle = 'back'; } a.mate = null;
      if (a.kind === 'visitor' && --a.visits <= 0 && goTo(a, ...DOOR_IN)) { a.state = 'leave'; return; } // seen enough: head home
      const p = takePoi(a, q => a.kind === 'child' ? q.kind === 'view' : true);
      if (p && goTo(a, p.x, p.z)) a.state = 'go'; else { a.t = 1; releasePoi(a); }
    }
  }
}

// ================= speech bubbles: guests chat, staff talk, people react =================
// Lines come from shuffled pools per level, so nobody repeats a line until the pool runs out. At most 4 bubbles show.
const CHAT = { 1: ['Have you seen the Crown? Stunning.', 'They say the Ruby is cursed.', 'I prefer the seascapes, honestly.', 'Is that the mayor over there?', 'The canapés are tiny tonight.', 'That one took ten years to restore.', 'Did you bid on anything?', 'My feet are killing me.', 'I only came for the champagne.', 'The light in this one is incredible.', 'Whoever hung these has a good eye.', 'Shall we find the bar after this?'],
  2: ['That ATM ate my card again.', 'Late opening? It is never this busy.', 'I am here about a mortgage.', 'Rates went up again, can you believe it?', 'This queue has not moved in ten minutes.', 'Is the manager in tonight?', 'I just need to pay in a cheque.', 'They redid the lobby. Nice.', 'My meeting is running late.', 'Who still uses cash these days?'],
  3: ['Their Majesties look radiant.', 'Is that a real old master?', 'The orchestra is divine.', 'I have never seen so many diamonds.', 'Did you see the Sceptre on the way in?', 'Who taught you to waltz?', 'The duke has had far too much champagne.', 'What a lovely evening.', 'They say the treasury cannot be opened.', 'Try the oysters, they are superb.'] };
const LINES = {
  chat: CHAT[L.id] || CHAT[1], reply: ['Ha, really?', 'Mm, I know.', 'You think so?', 'Oh, absolutely.', 'No!', 'Fair point.', 'Shh, not so loud.', 'I heard that too.'],
  guide: ['On your left, our oldest piece.', 'This hall opened in 1888.', 'Please do not touch the glass, everyone.', 'The Crown is in the vault at the back.', 'Notice the brushwork up close.', 'Next stop, the sculptures.', 'Photos are fine, but no flash please!', 'This gem was found in 1906.'],
  waiter: ['Champagne?', 'Something to drink?', 'Another glass?', 'Canapé?'], thanks: ['Thank you!', 'Oh, lovely.', 'Do not mind if I do.'],
  power: ['Who turned off the lights?', 'Is this part of the show?', 'Ooh, spooky.', 'Did a fuse go?'], theft: ['Wait, where did it go?', 'Was that there a minute ago?', 'Did you see that?!'],
  alarm: ['What is that noise?', 'Is that an alarm?', 'Should we leave?', 'Oh my goodness.'], bump: ['Watch it!', 'Excuse you!', 'Careful!', 'In a hurry?'], coin: ['Is that a coin?', 'Someone dropped money.', 'Huh?'],
};
const bags = {};
function line(pool) { if (!bags[pool] || !bags[pool].length) { const b = bags[pool] = LINES[pool].slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } } return bags[pool].pop(); }
const bubbles = [0, 1, 2, 3].map(i => ({ el: document.getElementById('bub' + i), a: null, t: 0 }));
const _vb2 = new THREE.Vector3();
function say(a, text, sec = 2.8, shout = false) {
  if (!a || !text || !agents.includes(a)) return false;
  let b = bubbles.find(q => q.a === a) || bubbles.find(q => !q.a);
  if (!b) { if (!shout) return false; b = bubbles.reduce((m, q) => q.t < m.t ? q : m); if (b.a) b.a.talkT = 0; }
  b.a = a; b.t = sec; b.el.textContent = text; b.el.classList.add('on'); b.el.classList.toggle('shout', shout); a.talkT = sec;
  return true;
}
function bubbleTick(dt) {
  for (const b of bubbles) {
    if (!b.a) continue;
    b.t -= dt; b.a.talkT = Math.max(0, b.t);
    if (b.t <= 0 || !agents.includes(b.a) || G.state === 'over') { b.el.classList.remove('on'); b.a.talkT = 0; b.a = null; continue; }
    _vb2.set(b.a.x, (b.a.sit ? 1.55 : 2.0) * ((b.a.h.size || 1) * (b.a.scale || 1)), b.a.z).project(camera);
    const vis = _vb2.z < 1 && Math.abs(_vb2.x) < 1.05 && Math.abs(_vb2.y) < 1.05;
    b.el.style.opacity = vis ? '' : '0';
    b.el.style.transform = `translate(${((_vb2.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - _vb2.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`;
  }
}
// guests near something that just happened turn towards it, and one or two of them say so
function react(x, z, r, pool, n = 1, turn = true) {
  const near = agents.filter(a => (a.kind === 'visitor' || a.kind === 'follower' || a.kind === 'child') && !a.sit && a.state !== 'out' && a.state !== 'in' && Math.hypot(a.x - x, a.z - z) < r).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
  if (turn) for (const a of near.slice(0, 5)) { if (a.state === 'look') a.faceYaw = Math.atan2(x - a.x, z - a.z); a.startle = 1.5; }
  let k = 0; for (const a of near) { if (k >= n) break; if (say(a, line(pool), 2.6)) k++; }
}

// guards
const radioQueue = [];
function radio(name, text) { radioQueue.push([name, text]); }
let radioT = 0;
// personalities: each guard plays differently and looks different (see guardLook)
const TRAITS = {
  sharp: { label: 'Sharp-eyed', note: 'sees further, walks slower', range: 1.15, speed: 0.92, pause: 1, half: 1 },
  quick: { label: 'Quick', note: 'fast on patrol and in a chase', range: 0.95, speed: 1.15, pause: 0.8, half: 1 },
  lazy: { label: 'Easy-going', note: 'long breaks, shorter sight', range: 0.92, speed: 0.95, pause: 1.7, half: 1 },
  veteran: { label: 'Veteran', note: 'wide view, searches longer', range: 1, speed: 1, pause: 1, half: 1.2 },
};
const TRAIT_OF = { 'Officer Kim': 'sharp', 'Officer Vega': 'quick', 'Officer Diaz': 'lazy', 'Officer Novak': 'veteran' };
function guard(name, route) {
  const tr = TRAITS[TRAIT_OF[name] || 'sharp'], R = L.guardRange * tr.range;
  const a = agent(human(guardLook(name)), route[0][0], route[0][1], { kind: 'guard', name, trait: tr, route, ri: 0, speed: 1.25 * tr.speed, scan: 0, scanT: 0, range: R, baseRange: R, half: 0.62 * tr.half });
  a.cone = coneMesh(R, a.half, 0xfff3b0); scene.add(a.cone);
  a.mark = textSprite('?', '#ffd166'); a.mark.visible = false; scene.add(a.mark);
  a.state = 'patrol'; a.ri = route.length > 1 ? 1 : 0; goTo(a, ...route[a.ri]);
  const torch = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.2, 8), M(0x222222)); torch.rotation.x = Math.PI / 2; torch.position.set(0, 0, 0.08); a.h.grip[1].add(torch);
  return a;
}
function backToPatrol(a) { a.state = 'patrol'; a.speed = 1.25 * a.trait.speed; a.scan = 0; goTo(a, ...a.route[a.ri]); }
// after reaching a noise or a sighting, look around 2-3 nearby spots before going back
function startSearch(a) {
  a.search = ringRoute(a.x, a.z, 1.8).sort(() => Math.random() - 0.5).slice(0, a.trait === TRAITS.veteran ? 3 : 2);
  a.state = 'search'; a.scanT = 0; a.speed = 1.3 * a.trait.speed;
  if (!a.search.length || !goTo(a, ...a.search.shift())) { a.state = 'pause'; a.t = 2; }
}
function guardThink(a, dt) {
  if (a.state === 'chase') { // follows the thief while in sight; once lost, checks the last place it saw them
    a.speed = 2.3 * a.trait.speed; a.t -= dt; stepAgent(a, dt);
    if (a.t <= 0) { sendGuard(a, a.lx ?? a.x, a.lz ?? a.z, 6); radio(a.name, pick(['Lost them. Checking where I last saw them.', 'Where did they go? Searching.', 'They slipped away. Sweeping the area.'])); }
  } else if (a.state === 'investigate') {
    a.speed = 1.6 * a.trait.speed;
    a.t -= dt;
    if (stepAgent(a, dt) || a.t <= 0) {
      if (a.state === 'investigate' && a.t > 0) startSearch(a);
      else backToPatrol(a);
    }
  } else if (a.state === 'search') {
    a.scanT += dt; a.scan = Math.sin(a.scanT * 2.2) * 0.7;
    if (stepAgent(a, dt)) { if (a.search.length) goTo(a, ...a.search.shift()); else { a.state = 'pause'; a.t = 1.5; a.scanT = 0; a.curSpeed = 0; } }
  } else if (a.state === 'pause') {
    a.curSpeed = 0; a.t -= dt; a.scanT += dt; a.scan = Math.sin(a.scanT * 1.6) * 0.8;
    if (a.t <= 0) {
      a.scan = 0;
      // guards remember where something odd happened this heist and sometimes go back to check
      const hot = G.hot.find(h => clock - h.t < 45 && Math.hypot(h.x - a.x, h.z - a.z) < 12);
      if (hot && Math.random() < 0.3) { G.hot.splice(G.hot.indexOf(hot), 1); sendGuard(a, hot.x, hot.z, 8); radio(a.name, 'Something felt off over here earlier. Checking again.'); return; }
      a.state = 'patrol'; a.ri = (a.ri + 1) % a.route.length; goTo(a, ...a.route[a.ri]);
    }
  } else {
    a.scan *= Math.pow(0.9, dt * 60); // the same decay per second at any frame rate
    if (stepAgent(a, dt)) { a.state = 'pause'; a.t = rand(1.2, 2.4) * a.trait.pause; a.scanT = 0; }
  }
}
function sendGuard(g, x, z, t) { g.state = 'investigate'; g.t = t; g.speed = 1.6 * g.trait.speed; goTo(g, x, z); }
const markHot = (x, z) => { G.hot.push({ x, z, t: clock }); if (G.hot.length > 6) G.hot.shift(); };
// when one guard starts a chase, the nearest free guard moves between the thief and the exit
function callBackup(g) {
  if (G.backupT > 0) return;
  const o = guards.filter(q => q !== g && q.state !== 'chase').map(q => [q, Math.hypot(q.x - player.x, q.z - player.z)]).filter(([, d]) => d < 15).sort((a, b) => a[1] - b[1])[0];
  if (!o) return;
  G.backupT = 8;
  sendGuard(o[0], player.x * 0.5, (player.z + 8) / 2, 7);
  radio(o[0].name, `Copy, ${g.name.split(' ')[1]}. Cutting them off before the exit.`);
}

// ================= guard memory: find the player's strongest habit =================
function analyse(m) {
  if (!m || !m.runs) return null;
  const c = [];
  const f = topOf(m.first || {});
  if (f[0] && byId(f[0])) c.push({ kind: 'first', n: f[1], id: f[0] });
  if (m.powerFirst) c.push({ kind: 'power', n: m.powerFirst - 0.1 });
  const d = topOf(m.distract || {});
  if (d[1] >= 2 && byId(d[0])) c.push({ kind: 'distract', n: d[1] - 0.5, id: d[0] });
  const h = topOf(m.hides || {});
  if (h[1] >= 2 && byId(h[0])) c.push({ kind: 'hide', n: h[1] - 0.3, id: h[0] });
  const fav = m.heat ? favouriteZone(m) : null, fz = fav && L.zones.find(z => z.name === fav);
  if (fz) c.push({ kind: 'route', n: 1.5, x: fz.x, z: fz.z, zone: fav });
  let best = null;
  for (const p of m.caught || []) { const n = m.caught.filter(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 3).length; if (n >= 2 && (!best || n - 0.6 > best.n)) best = { kind: 'caught', n: n - 0.6, x: p[0], z: p[1] }; }
  if (best) c.push(best);
  c.sort((a, b) => b.n - a.n);
  return c[0] || null;
}
const hunterName = L.guards[L.hunter].name;
function planFor(h) {
  if (!h) return null;
  if (h.kind === 'first') { const it = byId(h.id); return { text: `${hunterName} knows you usually steal the ${it.name} first. They are guarding it tonight.`, radio: `Last time the thief went for the ${it.name} first. I am covering it tonight.`, ring: [it.sx, it.sz] }; }
  if (h.kind === 'power') return { text: `${hunterName} knows you cut the power early. They are posted near the ${P.name.toLowerCase()}.`, radio: `The thief likes the lights off. I am watching the ${P.name.toLowerCase()}.`, ring: P.guardAt || [P.sx, P.sz] };
  if (h.kind === 'distract') { const it = byId(h.id); return { text: `The guards are wise to the ${it.name.toLowerCase()} trick. Only one guard checks each noise now.`, radio: 'No more falling for noises. Only one of us checks them from now on.', wise: true }; }
  if (h.kind === 'hide') { const it = byId(h.id); return { text: `${hunterName} knows you hide behind the ${it.name.toLowerCase()}s. They check hiding spots closely now.`, radio: 'The thief likes to hide behind the plants. I am checking every one.', ring: [it.sx, it.sz], ringR: 1.4, sharpEyes: true }; }
  if (h.kind === 'route') return { text: `${hunterName} noticed you spend most of your time in the ${h.zone}. They patrol it tonight.`, radio: `The thief always works the ${h.zone}. I am patrolling it.`, ring: [h.x, h.z] };
  return { text: `${hunterName} remembers where you got caught before and patrols that spot.`, radio: 'We caught the thief around here before. I am patrolling that spot.', ring: [h.x, h.z] };
}
// patrol ring around a spot; drops corners the guard cannot walk to (e.g. inside a locked room)
function ringRoute(cx, cz, r = 2) {
  const c = cellPoint(cx, cz);
  const pts = [[cx - r, cz + r], [cx + r, cz + r], [cx + r, cz - r], [cx - r, cz - r]].map(([x, z]) => cellPoint(x, z)).filter(p => findPath(c[0], c[1], p[0], p[1]).length);
  return pts.length > 1 ? pts : [c, ...pts];
}
const PLAN = planFor(analyse(mem[L.id]));

// ================= game state =================
const G = { state: 'welcome', lives: 3, time: L.time, sus: 0, power: true, powerT: 0, fuseCool: 0, powerUses: P.uses, alert: 0, coins: 0, coinTotal: 0, caughtN: 0, firstSteal: null, powerFirst: false, used: {}, score: 0, spotted: 0, alerted: false, items: {}, lockT: null, wise: !!(PLAN && PLAN.wise), safeT: 0, lastAct: 'walk', lastBy: '', hot: [], backupT: 0, seen: [], heatT: 0, aiPlans: 0, sharpEyes: !!(PLAN && PLAN.sharpEyes), stamina: 1, tired: false, thrown: 0, throwCd: 0, respawnT: 0, hid: {} };
let player, guards = [], coins = [];
const groups = [];

// hiding spots: stand on a walkable cell next to the plant, facing into the hall if possible
for (const it of interact) if (it.type === 'hide') {
  const a0 = Math.atan2(-it.x, -it.z); let spot = null;
  for (let k = 0; k < 8 && !spot; k++) for (const r of [0.85, 1.1]) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 4, x = it.x + Math.sin(a) * r, z = it.z + Math.cos(a) * r; if (ok(...toCell(x, z))) { spot = [x, z]; break; } }
  if (spot) [it.sx, it.sz] = spot; else it.done = true;
}
// Interaction zones: besides its main stand point, an object can be used from any walkable spot around it that
// connects to that point by a short walk (so never through a wall). Taps walk to the nearest one.
const pathLen = (x, z, p) => { let l = 0; for (const [qx, qz] of p) { l += Math.hypot(qx - x, qz - z); x = qx; z = qz; } return l; };
for (const it of interact) {
  it.spots = [[it.sx, it.sz]];
  if (it.type === 'exit' || it.done) continue;
  const d0 = Math.hypot(it.sx - it.x, it.sz - it.z);
  for (let k = 0; k < 16; k++) {
    const a = k * Math.PI / 8;
    for (const r of [0.75, 1, 1.25, 1.5]) {
      const x = it.x + Math.sin(a) * r, z = it.z + Math.cos(a) * r;
      if (!ok(...toCell(x, z))) continue;
      const straight = Math.hypot(x - it.sx, z - it.sz), len = lineWalk(x, z, it.sx, it.sz) ? straight : straight < 0.3 ? 0 : pathLen(x, z, findPath(x, z, it.sx, it.sz)) || Infinity;
      if (len < Math.PI * Math.max(r, d0) + 1.5 && straight > 0.3) it.spots.push([x, z]);
      break;
    }
  }
}
const reach = it => { let b = Infinity; for (const [x, z] of it.spots) b = Math.min(b, Math.hypot(x - player.x, z - player.z)); return b; };
// Static scenery that shares a material becomes one mesh: hundreds of draw calls drop to about one per material.
// Anything that moves, hides or changes per object (interactables, lasers, cameras) is left alone.
function mergeStatic() {
  const keep = new Set([lasers]);
  for (const it of interact) for (const k of ['hit', 'gem', 'glow', 'mesh', 'led', 'obj']) if (it[k]) keep.add(it[k]);
  for (const c of cams) keep.add(c.body).add(c.cone);
  scene.updateMatrixWorld(true);
  const buckets = new Map();
  scene.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || !o.visible || Array.isArray(o.material) || o.matrixWorld.determinant() < 0) return;
    for (let p = o; p; p = p.parent) if (keep.has(p)) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.morphAttributes)) delete g.morphAttributes[k];
    g.applyMatrix4(o.matrixWorld);
    const key = [o.material.uuid, o.castShadow, o.receiveShadow, ...Object.entries(g.attributes).map(([k, a]) => k + a.itemSize + a.array.constructor.name).sort()].join('|');
    if (!buckets.has(key)) buckets.set(key, { objs: [], gs: [] });
    const b = buckets.get(key); b.objs.push(o); b.gs.push(g);
  });
  for (const { objs, gs } of buckets.values()) {
    if (objs.length < 2) continue;
    const merged = mergeGeometries(gs); if (!merged) continue;
    const m = new THREE.Mesh(merged, objs[0].material); m.castShadow = objs[0].castShadow; m.receiveShadow = objs[0].receiveShadow; m.matrixAutoUpdate = false; scene.add(m);
    for (const o of objs) o.parent.remove(o);
  }
  for (const it of interact) if (it.hit) it.hit.visible = false; // tap targets only; raycasting ignores visibility
}
mergeStatic();
function setupWorld() {
  const C = L.crowd;
  for (let i = 0; i < C.visitors; i++) spawnVisitor(false);
  for (let i = 0; i < C.seated; i++) spawnVisitor(true);
  if (C.tour) {
    // museum guide in a staff blazer with a lanyard, guidebook in hand, explaining each exhibit to the group
    const guide = agent(human({ skin: pick(SKINS), jacket: 0x7a1f2b, shirt: 0xf4f1ea, tie: 0x7a1f2b, pants: 0x22223b, hair: pick(HAIRS), style: 'bun', badge: true }), C.tour[0][0], C.tour[0][1], { kind: 'guide', speed: 0.9, stop: 0 });
    const book = new THREE.Group(), cover = M(0x7a1f2b, { roughness: 0.6 });
    for (const sx of [-1, 1]) { const h = new THREE.Mesh(box(0.11, 0.012, 0.16), cover); h.position.x = sx * 0.056; h.rotation.z = sx * -0.12; book.add(h); const pg = new THREE.Mesh(box(0.1, 0.01, 0.15), M(0xf7f1e3, { roughness: 0.9 })); pg.position.set(sx * 0.052, 0.009, 0); pg.rotation.z = sx * -0.12; book.add(pg); }
    carry(guide, bake(book), 1, [0.02, 0.02, 0.03], { tilt: -0.7 });
    guide.state = 'talk'; guide.t = 6;
    for (let i = 0; i < 4; i++) agent(human(randomLook()), C.tour[0][0] + rand(-1.5, 1.5), C.tour[0][1] + rand(1, 2), { kind: 'follower', speed: rand(0.95, 1.15), guide, off: [Math.cos(i * 0.8 + 0.6) * 1.3, Math.sin(i * 0.8 + 0.6) * 1.1 + 0.2], repl: rand(0, 1) });
  }
  if (C.child) agent(human({ ...randomLook(false), scale: 0.68, style: 'short' }), -3, 4, { kind: 'child', speed: 1.4, run: true, state: 'idle', t: 1 });
  if (C.cleaner) {
    const cl = agent(human({ skin: pick(SKINS), shirt: 0x6c757d, pants: 0x495057, style: 'cap', hat: 0x495057 }), C.cleaner[0][0], C.cleaner[0][1], { kind: 'cleaner', speed: 0.55, ends: C.cleaner, to: 1, state: 'idle', t: 2 });
    const mop = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.3, 6), M(0x8d6e63)); const mh = new THREE.Mesh(box(0.3, 0.06, 0.14), M(0xe0e0e0));
    if (cl.h.mixer) { mop.position.set(0.05, 0.62, 0.7); mop.rotation.x = -0.35; mh.position.set(0.05, 0.03, 0.93); cl.h.rig.add(mop, mh); } // pushed in front, the push clip keeps the hands there
    else { mop.position.set(0, -0.05, 0.3); mop.rotation.x = 0.5; mh.position.set(0, -0.65, 0.62); cl.h.grip[0].add(mop, mh); }
    const sign = new THREE.Group(); sign.position.set(C.cleaner[0][0] + 0.6, 0, C.cleaner[0][1] + 0.25); scene.add(sign);
    const wet = new THREE.MeshStandardMaterial({ roughness: 0.4, map: canvasTex(128, 192, (x) => { x.fillStyle = '#ffd60a'; x.fillRect(0, 0, 128, 192); x.fillStyle = '#111'; x.beginPath(); x.moveTo(64, 18); x.lineTo(104, 86); x.lineTo(24, 86); x.closePath(); x.fill(); x.fillStyle = '#ffd60a'; x.font = '700 44px Manrope, sans-serif'; x.textAlign = 'center'; x.fillText('!', 64, 80); x.fillStyle = '#111'; x.font = '800 22px Manrope, sans-serif'; x.fillText('CAUTION', 64, 120); x.font = '700 18px Manrope, sans-serif'; x.fillText('WET FLOOR', 64, 148); }) });
    for (const s of [-1, 1]) { const p = new THREE.Mesh(box(0.34, 0.62, 0.015), wet); p.position.set(0, 0.3, s * 0.1); p.rotation.x = -s * 0.18; sign.add(p); }
    const top = new THREE.Mesh(box(0.3, 0.04, 0.06), DARK); top.position.y = 0.62; sign.add(top);
  }
  const views = POIS.filter(q => q.kind === 'view');
  for (let i = 0; i < (C.waiters || 0); i++) {
    const p = pick(views);
    // waiter in a white jacket and black bow tie; a silver tray of champagne flutes balanced on the right palm
    const w = agent(human({ skin: pick(SKINS), jacket: 0xf6f4ef, shirt: 0xffffff, tie: 0x111111, pants: 0x111111, style: 'short', hair: 0x111111, body: 'slim' }), p.x + 0.6, p.z + 0.4, { kind: 'waiter', speed: 1.0, state: 'idle', t: rand(0.5, 2) });
    const tray = new THREE.Group();
    tray.add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.19, 0.012, 28), SILVER));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.008, 6, 28), SILVER); rim.rotation.x = Math.PI / 2; rim.position.y = 0.008; tray.add(rim);
    for (let k = 0; k < 4; k++) tray.add(flute(Math.cos(k * 1.6 + 0.3) * 0.11, 0.006, Math.sin(k * 1.6 + 0.3) * 0.11));
    carry(w, bake(tray), 0, [0.02, 0.03, 0.07]);
  }
  for (const [x, z] of C.staff || []) agent(human({ skin: pick(SKINS), shirt: 0xe9ecef, sleeve: 0xe9ecef, pants: 0x1d3557, style: pick(['short', 'bun']), hair: pick(HAIRS) }), x, z, { kind: 'staff', fixed: true, yaw: 0 });
  // dancing groups follow a loop around the ballroom, evenly spaced
  const DP = L.dancePath || [];
  for (let k = 0; k < (C.dancers || 0); k++) {
    const wi = Math.floor(k * DP.length / C.dancers), [cx, cz] = DP[(wi + DP.length - 1) % DP.length];
    const gr = { cx, cz, wi, ang: rand(0, 6), m: [] };
    for (let i = 0; i < 4; i++) gr.m.push(agent(human(randomLook(i % 2 === 0)), cx, cz, { kind: 'dancer', fixed: true }));
    groups.push(gr);
  }
  // guards; the "hunter" uses memory of past heists
  L.guards.forEach((gd, i) => guards.push(guard(gd.name, i === L.hunter && PLAN && PLAN.ring ? ringRoute(...PLAN.ring, PLAN.ringR) : gd.route)));
  // player
  player = agent(human({ skin: 0xf2c9a0, body: 'average', ...OUTFITS.find(o => o.id === outfitId()).look }), 0, 7.5, { kind: 'player', speed: 1.7, yaw: Math.PI });
  player.ring = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.45, 32), new THREE.MeshBasicMaterial({ color: 0x2ef2c3, transparent: true, opacity: 0.85, depthWrite: false })); player.ring.rotation.x = -Math.PI / 2; scene.add(player.ring);
  player.arrow = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.25, 4), glowMat(0.3, 2.2, 1.6)); player.arrow.rotation.x = Math.PI; scene.add(player.arrow);
  // coins
  const coinGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.035, 18);
  let tries = 0;
  while (coins.length < 14 && tries++ < 800) {
    const x = rand(-11, 11), z = rand(-8, 8);
    if (!ok(...toCell(x, z)) || z < -8.3 || Math.hypot(x, z - 7.5) < 2 || coins.some(c => Math.hypot(c.position.x - x, c.position.z - z) < 1.5)) continue;
    const c = add(new THREE.Mesh(coinGeo, GOLD), x, 0.45, z, false); c.rotation.x = Math.PI / 2; coins.push(c);
  }
  G.coinTotal = coins.length;
}

// ================= UI =================
const $ = id => document.getElementById(id);
const ICON = {
  gem: c => `<svg viewBox="0 0 24 24"><path fill="${c}" d="M6 3h12l4 6-10 12L2 9z"/><path fill="rgba(255,255,255,.35)" d="M6 3h6l-4 6H2z"/></svg>`,
  crown: () => '<svg viewBox="0 0 24 24"><path fill="#ffd166" d="M3 18 2 7l5 4 5-7 5 7 5-4-1 11z"/><rect x="3" y="19" width="18" height="2" rx="1" fill="#ffd166"/></svg>',
  cash: () => '<svg viewBox="0 0 24 24"><path fill="#7bd389" d="M9 2h6l-2 4h-2zM12 6c5 0 8 6 8 10 0 4-3 6-8 6s-8-2-8-6c0-4 3-10 8-10z"/><path fill="#2d6a4f" d="M11 10h2v1.2c1 .2 1.8.8 2 1.8h-2c-.1-.4-.5-.6-1-.6-.6 0-1 .3-1 .7 0 .5.6.6 1.4.8 1.4.3 2.6.8 2.6 2.2 0 1-.8 1.8-2 2V19h-2v-1c-1.2-.2-2-1-2.1-2.1h2c.1.5.5.8 1.1.8.7 0 1-.3 1-.7 0-.5-.6-.6-1.5-.8-1.3-.3-2.5-.8-2.5-2.2 0-1 .8-1.8 2-2z"/></svg>',
  docs: () => '<svg viewBox="0 0 24 24"><path fill="#f1e3c6" d="M6 2h9l5 5v15H6z"/><path fill="#c9b48a" d="M15 2v5h5"/><path fill="#b5172f" d="M8 11h10v2H8zm0 4h10v2H8z"/></svg>',
  card: () => '<svg viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2.5" fill="#4cc9f0"/><rect x="2" y="8.5" width="20" height="2.6" fill="#1b1030"/><rect x="5" y="14" width="6" height="2" rx="1" fill="#e0fbfc"/></svg>',
  keys: () => '<svg viewBox="0 0 24 24"><circle cx="7.5" cy="8" r="4.2" fill="none" stroke="#ffd166" stroke-width="2.4"/><path d="M10.5 11 20 20.5M16 16.5l2-2M13.5 14l2-2" stroke="#ffd166" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>',
  tiara: () => '<svg viewBox="0 0 24 24"><path fill="#e0aaff" d="M3 18 4.5 9l4 4L12 5l3.5 8 4-4L21 18z"/><circle cx="12" cy="13" r="2" fill="#fff"/></svg>',
  necklace: () => '<svg viewBox="0 0 24 24"><path d="M4 3c0 8 4 12 8 12s8-4 8-12" fill="none" stroke="#ffd166" stroke-width="2"/><path fill="#4d9bff" d="m12 13 3.2 4L12 22l-3.2-5z"/></svg>',
  sceptre: () => '<svg viewBox="0 0 24 24"><path fill="#ffd166" d="M11 9h2v13h-2z"/><circle cx="12" cy="5.5" r="4" fill="#ff4d6d"/><rect x="9" y="9" width="6" height="1.8" rx=".9" fill="#ffd166"/></svg>',
};
ICON.code = () => '<svg viewBox="0 0 24 24"><rect x="4" y="2" width="16" height="20" rx="3" fill="#3a3f4b"/><rect x="7" y="5" width="10" height="3.5" rx="1" fill="#06d6a0"/><g fill="#ffd166"><circle cx="8.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="15.5" cy="12" r="1.3"/><circle cx="8.5" cy="16" r="1.3"/><circle cx="12" cy="16" r="1.3"/><circle cx="15.5" cy="16" r="1.3"/></g></svg>';
ICON.lever = () => '<svg viewBox="0 0 24 24"><rect x="5" y="13" width="14" height="8" rx="2" fill="#5c6470"/><path d="M12 15 16 5" stroke="#ffd166" stroke-width="2.2" stroke-linecap="round"/><circle cx="16.3" cy="4.5" r="2.6" fill="#ef476f"/></svg>';
const EXIT_SVG = '<svg viewBox="0 0 24 24"><path fill="#06d6a0" d="M10 3h10v18H10v-2h8V5h-8zM4 12l5-5v3h7v4H9v3z"/></svg>';
const HEART = c => `<svg viewBox="0 0 24 24"><path fill="${c}" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54z"/></svg>`;
const STAR = on => `<svg viewBox="0 0 24 24"><path fill="${on ? '#f2b632' : 'rgba(34,28,46,.13)'}" d="m12 2 3 7 7 .6-5.3 4.7 1.6 7.2L12 17.8 5.7 21.5l1.6-7.2L2 9.6 9 9z"/></svg>`;
const targets = () => interact.filter(i => i.type === 'loot' || i.type === 'key');
const ready = () => targets().every(i => i.done);
const needName = item => { const i = interact.find(i => i.item === item); return i ? i.label && i.type === 'keypad' ? i.label : i.name : 'key'; };
// next puzzle step: read the clues, then use them
function puzzleHint() {
  for (const d of interact) {
    if ((d.type !== 'keypad' && d.type !== 'switch') || G.items[d.item]) continue;
    const clues = interact.filter(c => c.type === 'clue' && c.for === d.item), unread = clues.filter(c => !c.done);
    if (unread.length) return `${d.type === 'keypad' ? `The ${d.name.toLowerCase()} needs a code` : `The ${d.name.toLowerCase()}s must be pulled in order`}. Read the ${unread[0].name.toLowerCase()}${clues.length > 1 ? `s (${clues.length - unread.length}/${clues.length})` : ''} ${unread[0].where}.`;
    return d.type === 'keypad' ? `Type the ${d.label} on the ${d.name.toLowerCase()}: ${knownCode(d.item)}` : `Pull the ${d.name.toLowerCase()}s in order: ${orderFor[d.item].map(id => byId(id).label).join(', ')}. A wrong one sounds a buzzer.`;
  }
  return null;
}
let actFor = null;
const hudC = {}, setTxt = (id, v) => { if (hudC[id] !== v) { hudC[id] = v; $(id).textContent = v; } };
function hud() {
  $('objs').innerHTML = L.loot.map(d => { const it = byId(d.id); return `<div class="ob ${it.done ? 'done' : ''}">${ICON[d.model](d.hex)}</div>`; }).join('') + interact.filter((d, i) => d.type === 'keypad' || (d.type === 'switch' && interact.findIndex(e => e.type === 'switch' && e.item === d.item) === i)).map(d => `<div class="ob ${G.items[d.item] ? 'done' : ''}">${ICON[d.type === 'keypad' ? 'code' : 'lever']()}</div>`).join('') + `<div class="ob ${ready() ? 'done' : ''}" style="opacity:${ready() ? 1 : .4}">${EXIT_SVG}</div>`;
  $('hearts').innerHTML = [0, 1, 2].map(i => HEART(i < G.lives ? '#ef476f' : 'rgba(34,28,46,.15)')).join('');
  $('coins').innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#ffd166"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#c78f1e" stroke-width="2"/></svg>${G.coins - G.thrown}`;
}
function hint() {
  const open = targets().filter(i => i.type === 'loot' && !i.vault && !i.done);
  const key = targets().find(i => i.type === 'key' && !i.done);
  const door = interact.find(i => i.type === 'door' && !i.done);
  const vault = targets().find(i => i.vault && !i.done);
  const pz = !open.length && !key && !(door && G.items[door.needs]) ? puzzleHint() : null;
  const names = [...new Set(open.map(i => i.name))];
  let t;
  if (open.length) t = `Steal the ${names.join(' and ')}${open.length > names.length ? 's' : ''}. Act when guards look away, or near other guests.${L.distract.length ? ` Tip: use the ${L.distract[0].name.toLowerCase()} to pull guards away.` : ''}`;
  else if (key) t = `Find the ${key.name} ${key.where}.`;
  else if (pz) t = pz;
  else if (door) t = `Use the ${needName(door.needs)} to open the ${door.name.toLowerCase()}.`;
  else if (vault) t = lasersOn() ? (G.powerUses > 0 ? `Lasers guard the ${vault.name}. Cut the power at the ${P.name.toLowerCase()}${P.uses < 9 ? ` (${G.powerUses} use${G.powerUses > 1 ? 's' : ''} left)` : ''}.` : `The ${P.name.toLowerCase()} is burnt out. Lasers stay on.`) : `Lasers are off. Grab the ${vault.name} now!`;
  else t = G.lockT != null ? 'LOCKDOWN! Get to the exit now!' : 'You have it all. Walk calmly to the exit.';
  const ts = tut && tutSteps()[tut.i];
  $('hint').classList.toggle('tut', !!ts);
  $('hintL').textContent = ts ? `TUTORIAL ${tut.i + 1} OF ${tutSteps().length}: ${ts[0].toUpperCase()}` : 'NEXT STEP';
  $('hintT').textContent = ts ? ts[1] : t;
  const n = notes(); $('hintN').textContent = n; $('hintN').classList.toggle('on', !!n);
}
// first-time tutorial on levels marked tutorial: each step moves on once the player has done it
let TUT = null; // built on first use: the world (and its clues) is set up after this code runs
const tutSteps = () => TUT || (TUT = (() => { const TCLUE = interact.find(i => i.type === 'clue'), TPAD = interact.find(i => i.type === 'keypad' || i.type === 'switch'); return [
  ['Move', 'Drag anywhere to move (WASD or arrow keys on a keyboard). You can also tap the floor to walk there.', () => tut.moved > 2],
  ['Stay unseen', 'Guards notice you only inside their yellow vision cone. Walking is fine; running and stealing fill the suspicion bar at the top.', () => tut.t > 8],
  ['Hide', 'Walk next to a potted plant and press HIDE to duck out of sight. Any move leaves the hiding spot.', () => player.hidden || tut.t > 25],
  ['Steal', 'Walk up to a glowing treasure and press STEAL (or E) when no guard is watching. Standing near other guests hides you.', () => interact.some(i => i.type === 'loot' && i.done)],
  ...(TCLUE && TPAD ? [
    ['Find the clue', `The ${TPAD.name.toLowerCase()} needs a ${TPAD.type === 'keypad' ? 'code' : 'sequence'}. Read the ${TCLUE.name.toLowerCase()}s ${TCLUE.where}; each one tells you part of it.`, () => interact.some(i => i.type === 'clue' && i.done)],
    ['Use your notes', `Everything you learn stays in your notes below. Find the rest, then use the ${TPAD.name.toLowerCase()}.`, () => G.items[TPAD.item]],
  ] : []),
  ['Escape', 'Take every treasure, then walk out through the entrance where you came in.', () => tut.t > 10],
]; })());
let tut = L.tutorial && !load('heist.tut', 0) ? { i: 0, t: 0, moved: 0 } : null;
const endTut = () => { tut = null; save('heist.tut', 1); hint(); };
$('tutSkip').onclick = endTut;
function tutTick(dt) {
  if (!tut) return;
  tut.t += dt; tut.moved += player.curSpeed * dt;
  if (!tutSteps()[tut.i][2]()) return;
  tut.i++; tut.t = 0; AU.play('click');
  if (tut.i >= tutSteps().length) endTut(); else hint();
}
// what the player has learned from clues for puzzles still unsolved, always visible under the next step
function notes() {
  const out = [];
  for (const d of interact) {
    if ((d.type !== 'keypad' && d.type !== 'switch') || G.items[d.item] || out.some(o => o.item === d.item)) continue;
    const read = interact.filter(c => c.type === 'clue' && c.for === d.item && c.done); if (!read.length) continue;
    out.push({ item: d.item, t: d.type === 'keypad' ? `${d.name}: ${knownCode(d.item)}` : `${d.name} order: ${orderFor[d.item].map(id => byId(id).label).join(', ')}` });
  }
  return out.length ? 'Notes: ' + out.map(o => o.t).join(' | ') : '';
}
// reading a clue pauses the game on a card that stays until the player closes it
function openNote(it) {
  G.state = 'read'; endStick(); keys.clear();
  $('noteTitle').textContent = it.name; $('noteText').textContent = clueText(it);
  $('noteMeans').textContent = puzzleHint() || ''; $('note').classList.add('on'); hint();
}
function closeNote() { if (G.state !== 'read') return; $('note').classList.remove('on'); G.state = 'play'; placeStick(); AU.play('click'); }
$('noteOk').onclick = closeNote;
addEventListener('keydown', e => { if (G.state === 'read' && /^(e| |enter|escape)$/i.test(e.key)) { e.preventDefault && e.preventDefault(); e.stopImmediatePropagation && e.stopImmediatePropagation(); if (!e.repeat) closeNote(); } }, true);
function flash(text, cls, sub) { const f = $('flash'); f.innerHTML = text + (sub ? `<small>${sub}</small>` : ''); f.className = cls; f.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.05)', offset: 0.2 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], { duration: sub ? Math.min(5500, 2200 + sub.length * 35) : 1300, easing: 'ease-out' }); }
function show(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));
  const play = !id; ['hud', 'hint', 'runBtn', 'crouchBtn', 'jumpBtn'].forEach(k => $(k).classList.toggle('on', play)); if (!play) $('throwBtn').classList.remove('on'); hudC.vis = -1; applyControls();
  if (!play) { $('actBtn').classList.remove('on'); actFor = null; $('radio').classList.remove('on'); endStick(); keys.clear(); }
}
const go = (id, mode = 'brief') => { if (id === L.id && mode === 'brief') return show('brief'); location.search = `?lvl=${id}${mode ? '&' + mode + '=1' : ''}`; };

// ================= input =================
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitPt = new THREE.Vector3();
let lastTap = { t: 0, x: 0, y: 0 }, runHeld = false;
const marker = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.32, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); marker.rotation.x = -Math.PI / 2; scene.add(marker);
// walk to whichever of the object's spots is the shortest walk away (checks the 3 nearest in a straight line)
function walkTo(it) {
  player.pending = it; let best = null;
  for (const [sp] of it.spots.map(q => [q, Math.hypot(q[0] - player.x, q[1] - player.z)]).sort((a, b) => a[1] - b[1]).slice(0, 3)) {
    const p = findPath(player.x, player.z, sp[0], sp[1]); if (!p.length) continue;
    const l = pathLen(player.x, player.z, p); if (!best || l < best.l) best = { p, l, sp };
  }
  player.path = best ? best.p : []; const m = best ? best.sp : [it.sx, it.sz];
  marker.position.set(m[0], 0.03, m[1]); marker.material.opacity = 0.9; marker.scale.setScalar(1);
}
// Touch / mouse: drag = floating joystick, quick tap = walk there or use the tapped object.
const STICK_R = 55, stickEl = $('stick'), stick = { x: 0, z: 0, mag: 0 };
let touch = null;
const keys = new Set();
function stickVec(t) {
  let dx = t.x - t.x0, dy = t.y - t.y0, d = Math.hypot(dx, dy);
  const R = STICK_R * btnScale();
  if (d > R) { if (!t.fixed) { t.x0 += dx * (1 - R / d); t.y0 += dy * (1 - R / d); } dx = t.x - t.x0; dy = t.y - t.y0; d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; d = R; } } // a floating base follows the finger
  stick.mag = d / R; stick.x = d ? dx / d : 0; stick.z = d ? dy / d : 0; // screen up = into the hall (-z)
  stickEl.style.left = t.x0 + 'px'; stickEl.style.top = t.y0 + 'px';
  stickEl.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`;
  stickEl.classList.toggle('run', stick.mag > 0.92 || runHeld); stickEl.classList.toggle('sneak', (stick.mag < 0.45 || crouchHeld) && !runHeld);
}
function endStick() { touch = null; stick.mag = 0; stickEl.classList.remove('on', 'run', 'sneak'); placeStick(); }
// ---- control layout: fixed or floating joystick, left-handed mirror, button size (saved in settings) ----
const btnScale = () => settings.btn === 's' ? 0.85 : settings.btn === 'l' ? 1.2 : 1;
const stickBase = () => { if (settings.stick !== 'fixed') return null; const r = 60 * btnScale() + 22, b = Math.max(12, safeB()) + r; return [settings.lefty ? innerWidth - r : r, innerHeight - b]; };
const safeB = () => 0; // env() insets are applied in CSS; the stick sits 22 px in from the corner
function placeStick() {
  const b = stickBase(); stickEl.classList.toggle('fixed', !!b && G.state === 'play');
  if (b && !touch) { stickEl.style.left = b[0] + 'px'; stickEl.style.top = b[1] + 'px'; stickEl.firstElementChild.style.transform = ''; }
}
function applyControls() {
  const c = $('ctl'); c.classList.toggle('lefty', !!settings.lefty); c.classList.toggle('bs-s', settings.btn === 's'); c.classList.toggle('bs-l', settings.btn === 'l');
  // the NEXT STEP panel stays clear of the button column, whichever side it is on
  const col = `calc(max(12px, env(safe-area-inset-${settings.lefty ? 'left' : 'right'})) + ${Math.round(76 * btnScale())}px)`, h = $('hint').style;
  const short = innerHeight < 500, stickW = settings.stick === 'fixed' ? `${Math.round(150 * btnScale())}px` : 'max(10px, env(safe-area-inset-left))';
  // phones held sideways: sit low, between the joystick and the buttons, above the ACTION pill, clear of radio messages
  h.left = settings.lefty ? col : short ? (settings.lefty ? '' : stickW) : ''; h.right = settings.lefty ? (short ? stickW : 'max(10px, env(safe-area-inset-right))') : col;
  h.bottom = short ? `calc(max(12px, env(safe-area-inset-bottom)) + ${Math.round(58 * btnScale())}px)` : '';
  placeStick();
}
addEventListener('resize', () => applyControls());
// two fingers on the canvas pinch-zoom instead of steering
const fingers = new Map(); let pinch = null, tap2 = null;
const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
canvas.addEventListener('pointerdown', e => {
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size === 2 && G.state === 'play') {
    if (touch && touch.drag) { tap2 = { id: e.pointerId, x: e.clientX, y: e.clientY }; return; } // one thumb steering, the other taps: keep steering, treat it as a tap
    endStick(); pinch = { d: Math.max(20, spread()), z: camZoomT }; return;
  }
  if (G.state !== 'play' || touch || pinch) return;
  const base = stickBase();
  if (base && Math.hypot(e.clientX - base[0], e.clientY - base[1]) < 80 * btnScale()) { // the fixed joystick: grab it anywhere on its pad
    touch = { id: e.pointerId, x0: base[0], y0: base[1], x: e.clientX, y: e.clientY, drag: true, fixed: true };
    cancelAction(); player.path = []; player.pending = null; stickEl.classList.add('on'); stickVec(touch);
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    return;
  }
  touch = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, drag: false };
  try { canvas.setPointerCapture(e.pointerId); } catch {}
});
canvas.addEventListener('pointermove', e => {
  if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && fingers.size >= 2) return setZoom(pinch.z * pinch.d / Math.max(20, spread()));
  if (!touch || e.pointerId !== touch.id) return;
  touch.x = e.clientX; touch.y = e.clientY;
  if (!touch.drag && Math.hypot(touch.x - touch.x0, touch.y - touch.y0) > 14) {
    touch.drag = true; cancelAction(); player.path = []; player.pending = null; stickEl.classList.add('on');
  }
  if (touch.drag) stickVec(touch);
});
const lift = e => { fingers.delete(e.pointerId); if (fingers.size < 2) pinch = null; };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('wheel', e => { if (G.state === 'play') setZoom(camZoomT * (e.deltaY > 0 ? 1.08 : 1 / 1.08)); }, { passive: true });
addEventListener('keydown', e => { if (G.state === 'play' && /^[-=+_]$/.test(e.key)) setZoom(camZoomT * (/[-_]/.test(e.key) ? 1.1 : 1 / 1.1)); });
canvas.addEventListener('pointerup', e => { if (!touch || e.pointerId !== touch.id) return; const t = touch; endStick(); if (!t.drag && G.state === 'play') tapAt(t.x0, t.y0); });
canvas.addEventListener('pointercancel', e => { if (touch && e.pointerId === touch.id) endStick(); if (tap2 && e.pointerId === tap2.id) tap2 = null; });
canvas.addEventListener('pointerup', e => { if (!tap2 || e.pointerId !== tap2.id) return; const t = tap2; tap2 = null; if (G.state === 'play' && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 14) tapAt(t.x, t.y); });
addEventListener('keydown', e => { if (/^q$/i.test(e.key) && !e.repeat) throwCoin(); if (/^(w|a|s|d|c|arrow\w+|shift)$/i.test(e.key)) { keys.add(e.key.toLowerCase()); if (G.state === 'play' && !/^(shift|c)$/i.test(e.key)) { cancelAction(); player.path = []; player.pending = null; } } });
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());
// current move input from the stick or keyboard, or null
function moveInput() {
  if (stick.mag > 0.15) return { x: stick.x, z: stick.z, mag: stick.mag, sneak: stick.mag < 0.45 || crouchHeld };
  const kx = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
  const kz = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
  if (!kx && !kz) return null;
  const d = Math.hypot(kx, kz); return { x: kx / d, z: kz / d, mag: keys.has('shift') ? 1 : 0.8, sneak: keys.has('c') || crouchHeld };
}
// move the player directly, sliding along walls
function directMove(a, mv, dt) {
  a.run = !G.tired && (runHeld || mv.mag > 0.92); a.sneak = !a.run && !!mv.sneak;
  const sp = a.speed * (a.run ? 2.1 : a.sneak ? 0.45 : Math.min(1, 0.3 + mv.mag));
  // velocity eases toward the stick (about 0.1 s to full speed or to a stop), so moves feel weighty, not twitchy
  const k = 1 - Math.exp(-12 * dt); a.vx = (a.vx || 0) + (mv.x * sp - (a.vx || 0)) * k; a.vz = (a.vz || 0) + (mv.z * sp - (a.vz || 0)) * k;
  slide(a, a.vx * dt, a.vz * dt); a.curSpeed = Math.hypot(a.vx, a.vz);
  a.yaw = lerpAng(a.yaw, Math.atan2(mv.x, mv.z), 1 - Math.exp(-14 * dt));
}
// move with wall sliding: try the full step, then each axis alone
function slide(a, dx, dz) {
  const can = (x, z) => ok(...toCell(x, z)), nx = a.x + dx, nz = a.z + dz;
  if (can(nx, nz)) { a.x = nx; a.z = nz; } else if (can(nx, a.z)) a.x = nx; else if (can(a.x, nz)) a.z = nz;
}
// stick released: glide to a stop instead of freezing mid-stride
function coast(a, dt) {
  const k = Math.exp(-14 * dt); a.vx *= k; a.vz *= k; a.curSpeed = Math.hypot(a.vx, a.vz);
  if (a.curSpeed < 0.08) { a.vx = a.vz = a.curSpeed = 0; return; }
  slide(a, a.vx * dt, a.vz * dt);
}
// haptics: native on the apps (so iPhones get them too), web vibration in a browser. Long buzzes are heavy, patterns medium.
const buzz = p => {
  if (!settings.vibe) return;
  try {
    if (NATIVE && NATIVE.Haptics) { const ms = Array.isArray(p) ? Math.max(...p) : p; NATIVE.Haptics.impact({ style: ms >= 200 ? 'HEAVY' : ms >= 50 || Array.isArray(p) ? 'MEDIUM' : 'LIGHT' }).catch(() => {}); return; }
    navigator.vibrate && navigator.vibrate(p);
  } catch {}
};
function tapAt(cx, cy) {
  const now = performance.now(), dbl = now - lastTap.t < 320 && Math.hypot(cx - lastTap.x, cy - lastTap.y) < 50;
  lastTap = { t: now, x: cx, y: cy };
  ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const ih = ray.intersectObjects(interact.filter(i => !i.done || i.type === 'exit').map(i => i.hit), false)[0];
  cancelAction(); unhide(); standUp(); player.sneak = crouchHeld && !dbl && !runHeld;
  player.run = !G.tired && (dbl || runHeld);
  if (ih) walkTo(interact.find(i => i.hit === ih.object));
  else if (ray.ray.intersectPlane(groundPlane, hitPt)) {
    player.pending = null; goTo(player, hitPt.x, hitPt.z);
    marker.position.set(hitPt.x, 0.03, hitPt.z); marker.material.opacity = 0.9; marker.scale.setScalar(1);
  }
}
canvas.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('dblclick', e => e.preventDefault());
const runBtn = $('runBtn');
const setRun = v => { runHeld = v; runBtn.classList.toggle('active', v); if (v && crouchHeld) setCrouch(false); if (player && player.path.length) player.run = v && !G.tired; };
runBtn.addEventListener('pointerdown', e => { e.preventDefault(); setRun(!runHeld); });
// SNEAK toggles a crouch that stays on (walking or standing) until pressed again or RUN is switched on
let crouchHeld = false;
const setCrouch = v => { crouchHeld = v; $('crouchBtn').classList.toggle('active', v); if (v && runHeld) setRun(false); if (player) player.sneak = v && !player.run; };
$('crouchBtn').addEventListener('pointerdown', e => { e.preventDefault(); setCrouch(!crouchHeld); });
$('jumpBtn').addEventListener('pointerdown', e => { e.preventDefault(); jump(); });
addEventListener('keydown', e => { if (/^j$/i.test(e.key) && !e.repeat) jump(); if (/^n$/i.test(e.key) && !e.repeat) { if (G.state === 'play') openCodes(true); else if ($('codes').classList.contains('on')) closeCodes(); } });
// a quick hop: easy to see, so a guard watching counts it like running
function jump() {
  if (G.state !== 'play' || !player || player.jumpT > 0 || player.act || player.hidden || player.sit || player.handsUp || G.respawnT > 0) return;
  player.jumpT = JUMP_T; AU.play('whoosh'); buzz(15);
}
const JUMP_T = 0.6;
function pressAction() {
  const it = actFor; if (!it || G.state !== 'play' || player.act || G.respawnT > 0) return;
  if (it.type === 'hide' && player.hidden === it) return unhide();
  if (it.type === 'seat' && player.seat === it) return standUp();
  if (reach(it) > 0.9) { player.run = false; walkTo(it); } else { player.path = []; player.pending = null; startAction(it); }
}
$('actBtn').addEventListener('pointerdown', e => { e.preventDefault(); pressAction(); });
addEventListener('keydown', e => { if (/^(e| )$/i.test(e.key) && !e.repeat && G.state === 'play') { e.preventDefault && e.preventDefault(); pressAction(); } });
const KEYS_UI = !!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches);
$('throwBtn').addEventListener('pointerdown', e => { e.preventDefault(); throwCoin(); });
const VERB = it => it.type === 'hide' ? (player.hidden === it ? 'LEAVE' : 'HIDE') : it.type === 'seat' ? (player.seat === it ? 'STAND UP' : 'SIT') : it.type === 'search' ? 'SEARCH' : it.type === 'terminal' ? 'CHECK' : it.type === 'door' ? 'UNLOCK' : it.type === 'power' ? 'CUT POWER' : it.type === 'distract' ? it.verb : it.type === 'clue' ? 'READ' : it.type === 'keypad' ? 'ENTER CODE' : it.type === 'switch' ? 'PULL ' + it.label : it.type === 'key' ? 'PICK UP' : 'STEAL';
function usable(it) {
  if (it.type === 'loot' || it.type === 'key' || it.type === 'door') return !it.done;
  if (it.type === 'power') return G.power && G.fuseCool <= 0 && G.powerUses > 0;
  if (it.type === 'distract') return !(it.cd > 0);
  if (it.type === 'hide' || it.type === 'clue' || it.type === 'keypad') return !it.done;
  if (it.type === 'switch') return !it.done && !it.on;
  if (it.type === 'seat') return !it.poi.busy || it.poi.busy === player;
  if (it.type === 'search') return !it.done;
  if (it.type === 'terminal') return !(it.cd > 0);
  return false;
}

// ================= discovered codes (puzzle history) =================
// Every heist gets a record: for each puzzle, the clues read (with their words), what they reveal so far and whether
// it was solved. It is saved to localStorage 'heist.codes' (this device's save) after every change, so the notebook
// survives closing the game. Only what the player actually found is stored, so an unsolved answer is never given away.
const RUN = { id: Date.now().toString(36), lvl: L.id, level: L.name, t: Date.now(), result: null };
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
function puzzleRecords() {
  const heads = [];
  for (const d of interact) if ((d.type === 'keypad' || d.type === 'switch') && !heads.some(h => h.item === d.item)) heads.push(d);
  return heads.map(d => {
    const clues = interact.filter(c => c.type === 'clue' && c.for === d.item), read = clues.filter(c => c.done), solved = !!G.items[d.item], code = d.type === 'keypad';
    const value = code ? (solved ? [...codeFor[d.item]].join(' ') : read.length ? knownCode(d.item) : null)
      : (solved || (clues.length && read.length === clues.length) ? orderFor[d.item].map(id => byId(id).label).join(', ') : null);
    return { name: code ? cap(d.label) : cap(d.group) + ' order', where: code ? d.name : `${cap(d.group)} (${interact.filter(k => k.item === d.item && k.type === 'switch').map(k => k.label).join(', ')})`,
      value, solved, found: read.length, of: clues.length, clues: read.map(c => ({ name: c.name, where: c.where, text: clueText(c) })) };
  });
}
function saveCodes() {
  const all = load('heist.codes', []), rec = { ...RUN, puzzles: puzzleRecords() }, i = all.findIndex(r => r.id === RUN.id);
  if (!rec.puzzles.some(p => p.found || p.solved)) return; // nothing discovered yet: nothing to keep
  if (i >= 0) all[i] = rec; else all.unshift(rec);
  save('heist.codes', all.slice(0, 25));
}
function renderCodes() {
  const card = (p, live) => `<div class="pzc"><h4>${esc(p.name)}<span class="${p.solved ? 'ok' : ''}">${p.solved ? 'SOLVED' : p.of ? `${p.found} OF ${p.of} CLUES` : 'NO CLUES'}</span></h4><small>${esc(p.where)}</small>`
    + `<div class="val">${p.value ? esc(p.value) : '? ? ?'}</div>`
    + (p.clues.map(c => `<p>${esc(c.text)}<small>${esc(c.name)}, ${esc(c.where)}</small></p>`).join('') || `<small>${live ? 'No clues found yet. Look for them ' + esc(interact.find(c => c.type === 'clue')?.where || 'around the level') + '.' : 'No clues were found in this heist.'}</small>`) + '</div>';
  const cur = puzzleRecords(), past = load('heist.codes', []).filter(r => r.id !== RUN.id).slice(0, 10);
  const when = t => new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  $('codesList').innerHTML = `<div class="pzh">THIS HEIST: ${esc(L.name.toUpperCase())}</div>` + (cur.length ? cur.map(p => card(p, true)).join('') : '<small>No puzzles here.</small>')
    + (past.length ? '<div class="pzh" style="margin-top:8px">EARLIER HEISTS</div>' + past.map(r => `<div class="pzh" style="color:var(--mute)">${esc(r.level.toUpperCase())} | ${esc(when(r.t))}${r.result ? ' | ' + esc(r.result) : ''}</div>` + r.puzzles.map(p => card(p)).join('')).join('') : '');
}
let codesBack = 'welcome';
function openCodes(fromPlay) {
  if (fromPlay) { if (G.state !== 'play') return; closePad(); cancelAction(); G.state = 'paused'; AU.setMode('menu'); codesBack = 'play'; }
  else codesBack = $('pause').classList.contains('on') ? 'pause' : 'welcome';
  renderCodes(); show('codes');
}
function closeCodes() { if (codesBack === 'play') { G.state = 'play'; AU.setMode('play'); show(null); } else show(codesBack); }
$('codesBtn').addEventListener('pointerdown', e => { e.preventDefault(); openCodes(true); });
$('codesDone').onclick = closeCodes;
$('pauseCodes').onclick = () => openCodes(false);
$('codesOpen').onclick = e => { e.preventDefault(); openCodes(false); };

// ================= pause =================
function pauseGame() { if (G.state !== 'play') return; closePad(); keepAwake(false); G.state = 'paused'; AU.setMode('menu'); cancelAction(); $('pauseKick').textContent = `LEVEL ${L.id} | ${L.name.toUpperCase()}`; show('pause'); }
function resumeGame() { if (G.state !== 'paused') return; G.state = 'play'; AU.setMode('play'); show(null); keepAwake(true); }
$('pauseBtn').addEventListener('pointerdown', e => { e.preventDefault(); pauseGame(); });
$('resumeBtn').onclick = resumeGame;
$('restartBtn').onclick = () => go(L.id, 'go');
$('menuBtn').onclick = () => go(L.id, '');
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });
addEventListener('keydown', e => { if (padFor && /^[0-9]$/.test(e.key)) return padKey(e.key); if (padFor && (e.key === 'Escape' || e.key === 'Backspace')) return e.key === 'Escape' ? closePad() : padKey('c'); if (e.key === 'Escape' || e.key === 'p') { if (G.state === 'play') pauseGame(); else resumeGame(); } });

// ================= Claude guard planner (strategy) + RAG =================
// Local rules run every frame. Every 20 s, and soon after each theft or catch, the game asks /api/guard for each guard's
// next patrol zone and one radio line. The request carries the habits detected for this player, the past moments most like now
// (retrieval) and matching counter-tactics. The game never waits: 2.5 s abort, and after 2 failures in a row it stops asking.
// the endpoint: same site on the web; the native apps call the deployed Vercel function (APP_API); none from file://.
// localStorage 'heist.api' overrides.
const APP_API = ''; // set to https://<your-project>.vercel.app/api/guard once deployed
const API = (() => { const o = load('heist.api', null); if (o) return o; if (window.Capacitor) return APP_API || null; return /^https?:$/.test(location.protocol) ? new URL('api/guard', location.href).href : null; })();
const planner = { t: 12, busy: false, fails: 0, last: '' };
function moment(ev, what) { logMoment(memFor(), { ev, what, zone: zoneOf(L.zones, player.x, player.z), left: targets().filter(i => !i.done).length, alert: G.alert, power: G.power }); }
const nameOf = id => { const it = byId(id); return it ? it.name.toLowerCase() : id; };
function plannerRequest() {
  const m = memFor(), zone = zoneOf(L.zones, player.x, player.z), habits = detectHabits(m, nameOf), left = targets().filter(i => !i.done);
  return { level: L.name, time: Math.round(G.time), alert: G.alert, power: G.power, playerZone: zone, left: left.map(i => i.name), seenRecently: G.seen.slice(-4),
    habits, memories: retrieveMoments(m, { zone, left: left.length, power: G.power }), tactics: matchTactics(habits), guards: guards.map(g => g.name), zones: L.zones.map(z => z.name) };
}
function askPlanner() {
  planner.t = 20;
  if (!API || planner.busy || planner.fails >= 2 || G.state !== 'play') return;
  planner.busy = true;
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 2500);
  fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(plannerRequest()), signal: ctl.signal })
    .then(r => r.ok ? r.json() : Promise.reject(new Error('status ' + r.status)))
    .then(res => { planner.fails = 0; applyPlan(res); })
    .catch(() => { planner.fails++; })
    .finally(() => { clearTimeout(to); planner.busy = false; });
}
// a guard's patrol becomes a ring around its new zone, keeping only points it can actually walk to
function applyPlan(res) {
  if (G.state !== 'play' || !res || typeof res.patrol !== 'object') return;
  let moved = 0;
  for (const [name, zn] of Object.entries(res.patrol)) {
    const g = guards.find(q => q.name === name), z = L.zones.find(q => q.name === zn);
    if (!g || !z || g.state === 'chase' || g.aiZone === zn) continue;
    const route = ringRoute(z.x, z.z, 1.6).filter(p => findPath(g.x, g.z, ...p).length);
    if (!route.length) continue;
    g.route = route; g.ri = 0; g.aiZone = zn; moved++;
    if (g.state === 'patrol' || g.state === 'pause') { g.state = 'patrol'; goTo(g, ...route[0]); }
  }
  G.aiPlans++;
  if (typeof res.line === 'string' && res.line && res.line !== planner.last) { planner.last = res.line; radio(Object.keys(res.patrol)[0] || guards[0].name, res.line.slice(0, 100)); }
  return moved;
}

// ================= audio: procedural Web Audio, no sound files =================
// Music is one A-minor loop (Am F C G) in layers: pad + piano always, bass while playing, a ticking layer that follows
// suspicion and a driving layer while a guard chases. Everything is scheduled from the frame loop, 0.25 s ahead.
const AU = (() => {
  let ctx = null, master, sfx, NB, step = 0, nextT = 0, mode = 'menu', moodK = '', ambK = -1, ambT = 0;
  const lay = {}, last = {}, BPM = 92;
  const mtof = m => 440 * 2 ** ((m - 69) / 12), CH = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
  function init() {
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain();
    // limiter as a safety net: stacked sounds can't clip (clipping crackles)
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -6; lim.knee.value = 4; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.25;
    master.connect(lim); lim.connect(ctx.destination);
    sfx = ctx.createGain(); sfx.connect(master);
    const mus = ctx.createGain(); mus.connect(master); lay.mus = mus;
    for (const k of ['pad', 'piano', 'bass', 'tick', 'chase']) { lay[k] = ctx.createGain(); lay[k].gain.value = 0; lay[k].connect(mus); }
    NB = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // ambience: a soft crowd murmur and a low room tone, under the effects volume. Slow, shallow swells only:
    // a fast wobble on noise reads as flicker. Own 4 s buffer so the loop doesn't repeat audibly every second.
    lay.amb = ctx.createGain(); lay.amb.gain.value = 0; lay.amb.connect(sfx);
    const AB = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), ad = AB.getChannelData(0); let br = 0;
    for (let i = 0; i < ad.length; i++) { br = br * 0.97 + (Math.random() * 2 - 1) * 0.03; ad[i] = br * 3; } // smoothed noise, no hiss
    for (const [f, rate, v] of [[380, 0.17, 0.35], [900, 0.11, 0.12], [140, 0.07, 0.4]]) {
      const src = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      src.buffer = AB; src.loop = true; src.playbackRate.value = 0.9 + Math.random() * 0.2;
      fl.type = f < 200 ? 'lowpass' : 'bandpass'; fl.frequency.value = f; fl.Q.value = 0.7;
      g.gain.value = v; lfo.frequency.value = rate; lg.gain.value = v * 0.2; lfo.connect(lg); lg.connect(g.gain);
      src.connect(fl); fl.connect(g); g.connect(lay.amb); src.start(); lfo.start();
    }
    nextT = ctx.currentTime + 0.1; apply(); setMode(mode, true);
  }
  function apply() { if (!ctx) return; master.gain.value = settings.mute ? 0 : 1; lay.mus.gain.value = settings.music ** 2; sfx.gain.value = settings.sfx ** 2 * 1.25; } // squared so sliders feel even; the defaults (0.5, 0.8) sound as before
  const env = (g, t, v, a, dur) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); };
  function tone(f, dur, o = {}) {
    const t = o.when ?? ctx.currentTime, osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t); if (!o.bus) osc.detune.value = (Math.random() - 0.5) * 100; // effects vary up to a semitone so repeats don't sound robotic if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    let n = osc; if (o.lp) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.lp; osc.connect(fl); n = fl; }
    env(g, t, o.vol ?? 0.2, o.a ?? 0.005, dur); n.connect(g); g.connect(o.bus || sfx); osc.start(t); osc.stop(t + dur + 0.05);
  }
  function noise(dur, o = {}) {
    const t = o.when ?? ctx.currentTime, src = ctx.createBufferSource(), g = ctx.createGain(), fl = ctx.createBiquadFilter();
    src.buffer = NB; fl.type = o.type || 'bandpass'; fl.frequency.setValueAtTime(o.f || 2000, t); if (o.to) fl.frequency.exponentialRampToValueAtTime(o.to, t + dur); fl.Q.value = o.q || 1;
    env(g, t, o.vol ?? 0.2, o.a ?? 0.003, dur); src.connect(fl); fl.connect(g); g.connect(o.bus || sfx); src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
  }
  const arp = (notes, gap, o) => notes.forEach((n, i) => tone(mtof(n), o.dur || 0.3, { ...o, when: ctx.currentTime + i * gap }));
  const FLOOR = { checker: [2600, 0.09], marble: [2200, 0.08], slate: [1400, 0.1] };
  const SFX = {
    step: o => { const [fq, v] = FLOOR[T.floor] || FLOOR.marble; noise(o.run ? 0.06 : 0.045, { f: fq * (o.run ? 1.2 : 1) * (0.9 + Math.random() * 0.2), q: 2.5, vol: v * (o.run ? 1.6 : o.sneak ? 0.35 : 1) }); },
    gstep: o => noise(0.05, { f: 900, q: 2, vol: 0.12 * o.near }),
    coin: () => arp([83, 88], 0.07, { type: 'triangle', vol: 0.12, dur: 0.18 }),
    steal: () => arp([76, 79, 83, 88], 0.06, { type: 'triangle', vol: 0.12, dur: 0.35 }),
    crown: () => { arp([69, 73, 76, 81, 85, 88], 0.07, { type: 'triangle', vol: 0.13, dur: 0.6 }); noise(1.2, { type: 'highpass', f: 6000, vol: 0.05, a: 0.3 }); },
    door: () => { tone(70, 0.25, { type: 'square', vol: 0.12, lp: 300 }); noise(0.9, { f: 500, to: 250, q: 0.8, vol: 0.08, a: 0.1 }); },
    powerDown: () => { tone(220, 1.1, { type: 'sawtooth', to: 40, vol: 0.12, lp: 900 }); tone(55, 0.4, { vol: 0.3 }); },
    powerUp: () => tone(50, 0.9, { type: 'sawtooth', to: 220, vol: 0.08, lp: 700, a: 0.3 }),
    bang: () => { noise(0.35, { f: 400, q: 0.7, vol: 0.4 }); tone(90, 0.3, { vol: 0.3, to: 45 }); },
    crash: () => { noise(0.9, { f: 3000, to: 900, q: 0.6, vol: 0.3 }); tone(120, 0.25, { vol: 0.25, to: 50 }); },
    rustle: () => { noise(0.35, { f: 3500, q: 1.5, vol: 0.12, a: 0.08 }); noise(0.3, { f: 2500, q: 1.5, vol: 0.08, when: ctx.currentTime + 0.12 }); },
    whoosh: () => noise(0.3, { f: 800, to: 3000, q: 2, vol: 0.12, a: 0.1 }),
    clink: () => { tone(2637, 0.25, { type: 'triangle', vol: 0.1 }); tone(3520, 0.2, { type: 'triangle', vol: 0.07, when: ctx.currentTime + 0.09 }); },
    alarm: () => { for (let i = 0; i < 3; i++) { tone(880, 0.12, { type: 'square', vol: 0.07, lp: 2500, when: ctx.currentTime + i * 0.24 }); tone(660, 0.12, { type: 'square', vol: 0.07, lp: 2500, when: ctx.currentTime + i * 0.24 + 0.12 }); } },
    camBeep: () => tone(1760, 0.07, { type: 'square', vol: 0.04, lp: 4000 }),
    laser: () => tone(1400, 0.5, { type: 'sawtooth', to: 200, vol: 0.12, lp: 3000 }),
    caught: () => { tone(110, 0.6, { type: 'square', vol: 0.1, lp: 600 }); tone(104, 0.6, { type: 'square', vol: 0.1, lp: 600 }); noise(0.2, { f: 200, vol: 0.3 }); },
    radio: () => { tone(1200, 0.04, { type: 'square', vol: 0.03 }); tone(1600, 0.04, { type: 'square', vol: 0.03, when: ctx.currentTime + 0.06 }); noise(0.12, { f: 2500, q: 0.8, vol: 0.03, when: ctx.currentTime + 0.1 }); },
    click: () => tone(900, 0.05, { type: 'triangle', vol: 0.08 }),
    paper: () => noise(0.22, { type: 'highpass', f: 3000, vol: 0.07, a: 0.04 }),
    lever: () => { tone(160, 0.09, { type: 'square', vol: 0.1, lp: 800 }); noise(0.07, { f: 1400, vol: 0.12 }); },
    deny: () => { tone(196, 0.16, { type: 'square', vol: 0.08, lp: 1200 }); tone(147, 0.32, { type: 'square', vol: 0.08, lp: 1200, when: ctx.currentTime + 0.18 }); },
    unlock: () => arp([72, 79, 84, 91], 0.07, { type: 'triangle', vol: 0.12, dur: 0.35 }),
    win: () => arp([69, 73, 76, 81, 76, 81, 85], 0.11, { type: 'triangle', vol: 0.14, dur: 0.5 }),
    lose: () => arp([64, 60, 57, 52], 0.22, { type: 'triangle', vol: 0.13, dur: 0.6, lp: 1500 }),
  };
  const GAP = { step: 0.12, gstep: 0.18, camBeep: 1.2, radio: 0.3, click: 0.04 };
  function play(name, o = {}) {
    if (!ctx || settings.mute || !settings.sfx || ctx.state !== 'running') return;
    const now = ctx.currentTime; if (now - (last[name] ?? -9) < (GAP[name] ?? 0.05)) return; last[name] = now;
    SFX[name](o);
  }
  function music(i, t) {
    const s = i % 16, ch = CH[Math.floor(i / 16) % 4];
    if (s === 0) ch.forEach(n => tone(mtof(n), 2.7, { type: 'triangle', vol: 0.05, a: 0.5, lp: 1100, when: t, bus: lay.pad }));
    if (s % 4 === 2) tone(mtof(ch[(i >> 2) % 3] + 12), 0.5, { vol: 0.07, when: t, bus: lay.piano });
    if (s % 4 === 0) tone(mtof(ch[0] - 24), 0.4, { vol: 0.2, when: t, bus: lay.bass, lp: 400 });
    if (s % 2 === 0) noise(0.03, { type: 'highpass', f: 7000, vol: s % 4 ? 0.04 : 0.07, when: t, bus: lay.tick });
    tone(mtof(ch[s % 3] + (s & 4 ? 12 : 0)), 0.1, { type: 'square', vol: 0.03, lp: 1800, when: t, bus: lay.chase });
    if (s % 4 === 0) tone(120, 0.15, { to: 45, vol: 0.25, when: t, bus: lay.chase });
  }
  function fade(k, v) { lay[k].gain.setTargetAtTime(v, ctx.currentTime, 0.4); }
  // murmur grows with the number of people around you
  function amb(near) { if (!ctx) return; const v = mode === 'play' ? 0.3 + Math.min(1, near / 4) * 0.4 : mode === 'menu' ? 0.25 : 0.08, k = Math.round(v * 20); if (k === ambK) return; ambK = k; lay.amb.gain.setTargetAtTime(v, ctx.currentTime, 0.8); }
  // background details per level (theme.amb): glasses at the gala and the ball, typing at the bank
  const AMB = {
    glass: () => { const f = 2300 + Math.random() * 1500, t = ctx.currentTime; tone(f, 0.3, { type: 'triangle', vol: 0.03, bus: lay.amb }); if (Math.random() < 0.5) tone(f * 1.26, 0.25, { type: 'triangle', vol: 0.022, when: t + 0.07 + Math.random() * 0.1, bus: lay.amb }); },
    typing: () => { const n = 4 + Math.floor(Math.random() * 9); let t = ctx.currentTime; for (let i = 0; i < n; i++) { noise(0.02, { type: 'highpass', f: 3500, vol: 0.04, when: t, bus: lay.amb }); t += 0.07 + Math.random() * 0.09; } },
  };
  function setMode(m, force) { if (m === mode && !force) return; mode = m; moodK = ''; if (!ctx) return; amb(0); const p = m === 'play'; fade('pad', m === 'over' ? 0.3 : 1); fade('piano', m === 'over' ? 0.3 : p ? 1 : 0.6); fade('bass', p ? 1 : 0); if (!p) { fade('tick', 0); fade('chase', 0); } }
  function mood(sus, chase) { if (!ctx || mode !== 'play') return; const k = Math.round(sus * 10) + (chase ? 'c' : ''); if (k === moodK) return; moodK = k; fade('tick', Math.min(1, sus * 1.4)); fade('chase', chase ? 1 : 0); }
  function tick() { if (!ctx || ctx.state !== 'running') return; if (mode === 'play' && ctx.currentTime > ambT) { ambT = ctx.currentTime + 2.5 + Math.random() * 5; (AMB[T.amb] || (() => {}))(); } while (nextT < ctx.currentTime + 0.25) { music(step++, nextT); nextT += 60 / BPM / 4; } }
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
  return { init, apply, play, setMode, mood, amb, tick, get ctx() { return ctx; } };
})();
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => AU.init(), true);
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('button')) AU.play('click'); }, true);

// ================= actions =================
function cancelAction() { if (player && player.act) { player.act = null; player.stealing = false; $('ring').style.display = 'none'; } }
function startAction(it) {
  if (it.type === 'exit') { if (ready()) return win(); flash('Not yet!', 'info', 'Take every treasure first'); return; }
  if (it.done) return;
  unhide();
  if (it.type === 'hide' && guards.some(g => g.state === 'chase' || (g.seeing && G.sus > 15))) { radio('You', 'They are watching me. I cannot hide now.'); return; }
  if (it.type === 'door' && !G.items[it.needs]) { flash('Locked', 'info', `You need the ${needName(it.needs)}`); radio('You', `Locked. I need the ${needName(it.needs)}.`); return; }
  if (it.type === 'power') {
    if (!G.power) { radio('You', 'Power is already out. Go!'); return; }
    if (G.powerUses <= 0) { radio('You', `The ${P.name.toLowerCase()} is burnt out. No more power cuts.`); return; }
    if (G.fuseCool > 0) { radio('You', `The ${P.name.toLowerCase()} needs ${Math.ceil(G.fuseCool)} more seconds to reset.`); return; }
    if (P.needs && !G.items[P.needs]) { AU.play('deny'); flash('Locked out', 'info', 'Engage the override first'); radio('You', `The ${P.name.toLowerCase()} is locked. I need the override first.`); return; }
  }
  if (it.type === 'seat' && it.poi.busy && it.poi.busy !== player) { radio('You', 'Someone is sitting there.'); return; }
  if (it.type === 'terminal' && it.cd > 0) { radio('You', 'The kiosk is still busy. Try again in a moment.'); return; }
  standUp();
  if (it.type === 'distract' && it.cd > 0) { radio('You', `Too soon. Wait ${Math.ceil(it.cd)} seconds or they will get suspicious.`); return; }
  player.act = { it, t: 0 }; player.stealing = true; player.path = []; player.curSpeed = 0;
  player.yaw = Math.atan2(it.x - player.x, it.z - player.z);
}
function cutPower() {
  AU.play('powerDown'); G.power = false; G.powerT = P.T; G.fuseCool = P.cool; G.powerUses--; lasers.visible = lasersOn();
  if (!G.firstSteal) G.powerFirst = true;
  flash('Lights out!', 'info', `${P.T} seconds. Move!`);
  react(player.x, player.z, 14, 'power', 2, false); for (const a of agents) if (a.kind === 'visitor') a.startle = 2.5;
  const g = guards.filter(g => g.state !== 'chase').sort((a, b) => Math.hypot(a.x - P.sx, a.z - P.sz) - Math.hypot(b.x - P.sx, b.z - P.sz))[0];
  if (g) { sendGuard(g, P.sx, P.sz, 14); radio(g.name, `Power just died. I am checking the ${P.name.toLowerCase()}!`); }
}
function unhide() { if (player && player.hidden) player.hidden = null; }
function sitPlayer(it) {
  const q = it.poi; if (q.busy && q.busy !== player) return radio('You', 'Someone is sitting there.');
  setCrouch(false); q.busy = player; player.seat = it; player.sit = true; player.x = q.seatX; player.z = q.seatZ; player.prevZ = player.z; player.yaw = q.yaw ?? 0;
  player.path = []; player.pending = null; player.vx = player.vz = 0; AU.play('rustle'); flash('Sitting', 'info', 'You blend in with the guests');
}
function standUp() {
  if (!player || !player.sit) return;
  const q = player.seat.poi; player.sit = false; player.h.rig.position.y = 0; player.x = q.x; player.z = q.z; player.prevZ = player.z; q.busy = null; player.seat = null;
}
function searchIt(it) {
  if (it.type === 'terminal') { it.cd = 30; it.openK = 0; it.opening = true; AU.play('click'); showRoutes(20); flash('Patrol routes', 'info', 'The guards\' rounds show on the floor for 20 s'); radio('You', 'Visitor map with the security rounds on it. Handy.'); return; }
  it.done = true; it.opening = true; AU.play(it.obj && it.name.includes('drawer') ? 'click' : 'door');
  if (it.gives === 'coins') { G.coins += it.n; G.coinTotal += it.n; hud(); after(0.4, () => AU.play('coin')); flash(`+${it.n} coins`, 'good', `Found in the ${it.name.toLowerCase()}. Throw them to lure guards.`); }
  else if (it.gives === 'rota') { AU.play('paper'); showRoutes(25); flash('Patrol rota!', 'good', 'The guards\' rounds show on the floor for 25 s'); radio('You', 'A guard rota. Now I know their rounds.'); }
  else flash('Nothing useful', 'info');
}
// throw a collected coin ahead; the nearest guard within 9 m goes to check the clink
const flying = [], THROWN_GEO = new THREE.CylinderGeometry(0.13, 0.13, 0.035, 18);
function throwCoin() {
  if (G.state !== 'play' || G.respawnT > 0 || G.throwCd > 0) return;
  if (G.coins - G.thrown <= 0) { radio('You', 'No coins to throw. Pick some up first.'); return; }
  cancelAction(); unhide(); G.thrown++; G.throwCd = 3; hud(); AU.play('whoosh');
  const dx = Math.sin(player.yaw), dz = Math.cos(player.yaw); let d = 0.5;
  while (d < 5 && ok(...toCell(player.x + dx * (d + 0.25), player.z + dz * (d + 0.25)))) d += 0.25;
  const m = add(new THREE.Mesh(THROWN_GEO, GOLD), player.x, 1.2, player.z, false); m.rotation.x = Math.PI / 2;
  flying.push({ m, x0: player.x, z0: player.z, x1: player.x + dx * d, z1: player.z + dz * d, t: 0, T: 0.25 + d * 0.07 });
  moment('coin');
}
function coinLands(x, z) {
  noiseRing(x, z); AU.play('clink');
  if (Math.random() < 0.6) react(x, z, 4, 'coin');
  const n = guards.filter(g => g.state !== 'chase').map(g => [g, Math.hypot(g.x - x, g.z - z)]).filter(([, d]) => d < 9).sort((a, b) => a[1] - b[1])[0];
  if (n) { G.lured = true; sendGuard(n[0], x, z, 6); radio(n[0].name, pick(['What was that clink?', 'Did someone drop a coin?', 'Something over there. Checking.'])); }
  else flash('Clink!', 'info', 'No guard was close enough');
}
function respawn() {
  player.handsUp = false; player.x = 0; player.z = 7.5; player.prevZ = 7.5; player.path = []; player.pending = null; sync(player);
  burst(new THREE.Vector3(0, 1, 7.5), new THREE.Color(0.4, 2.5, 2), 2.4);
  guards.forEach(g => { if (g.state === 'chase') { g.state = 'patrol'; g.speed = 1.25; goTo(g, ...g.route[g.ri]); } });
}
function makeNoise(it) {
  it.cd = 25; it.anim = 1; G.used[it.id] = true; noiseRing(it.x, it.z); AU.play(it.verb === 'TOPPLE' ? 'crash' : 'bang');
  const near = guards.filter(g => g.state !== 'chase').map(g => [g, Math.hypot(g.x - it.sx, g.z - it.sz)]).filter(([, d]) => d < 16).sort((a, b) => a[1] - b[1]).slice(0, G.wise ? 1 : 2);
  near.forEach(([g]) => sendGuard(g, it.sx + rand(-0.6, 0.6), it.sz + rand(-0.6, 0.6), 9));
  flash(it.verb === 'TOPPLE' ? 'Crash!' : 'Bang!', 'info', near.length ? `${near.map(n => n[0].name).join(' and ')} heard it` : 'Nobody was close enough');
  if (near.length) radio(near[0][0].name, pick([`What was that? Checking the ${it.name.toLowerCase()}.`, `Noise at the ${it.name.toLowerCase()}. On my way.`]));
}
function finishAction(it) {
  player.act = null; player.stealing = false; $('ring').style.display = 'none'; buzz(35);
  const pz = ['clue', 'keypad', 'switch', 'seat', 'search', 'terminal'].includes(it.type);
  if (it.type !== 'door' && !pz) { moment(it.type === 'power' ? 'power' : it.type === 'distract' ? 'distract' : it.type === 'hide' ? 'hide' : 'steal', it.name.toLowerCase()); planner.t = Math.min(planner.t, 1.5); }
  if (it.type === 'power') cutPower();
  else if (it.type === 'distract') makeNoise(it);
  else if (it.type === 'door') { openDoor(it); flash('Unlocked!', 'good'); }
  else if (it.type === 'clue') { it.done = true; it.glow.visible = false; AU.play('paper'); openNote(it); saveCodes(); }
  else if (it.type === 'keypad') openPad(it);
  else if (it.type === 'switch') flipSwitch(it);
  else if (it.type === 'seat') sitPlayer(it);
  else if (it.type === 'search' || it.type === 'terminal') searchIt(it);
  else if (it.type === 'hide') { const sp = it.spots.reduce((b, q) => Math.hypot(q[0] - player.x, q[1] - player.z) < Math.hypot(b[0] - player.x, b[1] - player.z) ? q : b); player.hidden = it; player.x = sp[0]; player.z = sp[1]; player.yaw = Math.atan2(it.x - sp[0], it.z - sp[1]) + Math.PI; G.hid[it.id] = true; G.hidN = (G.hidN || 0) + 1; AU.play('rustle'); flash('Hidden', 'info', 'Guards only spot you up close'); }
  else {
    it.done = true; it.gem.visible = false; it.glow.visible = false; G.score += it.pts; shadowDirty();
    if (!G.firstSteal) G.firstSteal = it.id;
    if (it.type === 'key') { AU.play('steal'); G.items[it.item] = true; flash(it.name + '!', 'good', 'Now you can open the ' + (interact.find(d => d.needs === it.item) || { name: 'door' }).name.toLowerCase()); }
    else {
      flash(it.name + '!', 'good', `+${it.pts}`); AU.play(it.vault ? 'crown' : 'steal');
      after(1.2, () => react(it.x, it.z, 6, 'theft'));
      if (it.vault && L.lockdown) {
        G.lockT = L.lockdown; AU.play('alarm'); flash('LOCKDOWN!', 'bad', `${L.lockdown} seconds to get out`);
        radio('Control room', `Vault breach! All doors lock in ${L.lockdown} seconds!`);
      } else if (!it.vault) after(7, () => { G.alert++; guards.forEach(g => { g.range = g.baseRange * (1 + 0.1 * G.alert); }); radio(pick(guards).name, `The ${it.name.toLowerCase()} is gone! Everyone stay sharp.`); });
    }
  }
  hud(); hint();
}

// ================= detection =================
function sees(ox, oz, yaw, range, half, tx, tz) {
  const dx = tx - ox, dz = tz - oz, d = Math.hypot(dx, dz);
  if (d > range) return false;
  let da = Math.atan2(dx, dz) - yaw; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
  return Math.abs(da) < half && lineSight(ox, oz, tx, tz);
}
const inRestricted = () => L.restricted.some(([x1, z1, x2, z2]) => player.x > x1 && player.x < x2 && player.z > z1 && player.z < z2);
const ACT_TEXT = { search: 'searching the furniture', sitting: 'sitting on a bench', hiding: 'hiding behind a plant', sneak: 'sneaking', steal: 'stealing', run: 'running', restricted: 'in a staff-only area', walk: 'walking around', idle: 'standing there' };
function caught(reason, by) {
  if (G.state !== 'play') return;
  G.lives--; G.caughtN++; moment('caught'); planner.t = Math.min(planner.t, 1.5);
  const m = memFor();
  m.caught.push([+player.x.toFixed(1), +player.z.toFixed(1)]); m.caught = m.caught.slice(-20); save('heist.mem2', mem);
  cancelAction(); closePad(); endStick(); buzz(300); shake(0.6); if (reason === 'laser') AU.play('laser'); AU.play('caught');
  const why = reason === 'laser' ? 'You walked into a laser' : by ? `${by} saw you ${ACT_TEXT[G.lastAct] || 'acting strange'}` : 'Security spotted you';
  flash(reason === 'laser' ? 'Laser alarm!' : 'Caught!', 'bad', `${why}. ${G.lives > 0 ? `${G.lives} ${G.lives > 1 ? 'lives' : 'life'} left` : ''}`);
  $('red').animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0.3 }, { opacity: 1 }, { opacity: 0 }], { duration: 1300 });
  radio(reason === 'laser' ? 'Control room' : (by || 'Control room'), reason === 'laser' ? 'Laser tripped at the vault! Nice try.' : pick(['Got you. Back to the entrance.', 'I knew you were not here for the party.', 'Hands where I can see them.']));
  hud();
  if (G.lives <= 0) return lose('Out of lives');
  // freeze with hands up for a moment, then back to the entrance
  unhide(); standUp(); player.jumpT = 0; player.path = []; player.pending = null; player.curSpeed = 0; player.run = false; player.sneak = false; player.handsUp = true;
  G.sus = 0; G.safeT = 3.6; G.respawnT = 1.1;
}

// ================= end screens =================
function endRun() {
  keepAwake(false);
  G.state = 'over'; AU.setMode('over'); cancelAction(); $('actBtn').classList.remove('on');
  const m = memFor();
  m.runs++;
  if (G.firstSteal) m.first[G.firstSteal] = (m.first[G.firstSteal] || 0) + 1;
  if (G.powerFirst) m.powerFirst = (m.powerFirst || 0) + 1;
  for (const id of Object.keys(G.used)) m.distract[id] = (m.distract[id] || 0) + 1;
  for (const id of Object.keys(G.hid)) m.hides[id] = (m.hides[id] || 0) + 1;
  save('heist.mem2', mem); saveCodes();
}
function memLines() {
  const out = [], f = G.firstSteal && byId(G.firstSteal);
  if (f) out.push(`You went for the <b>${f.name}</b> first.`);
  if (G.powerFirst) out.push('You cut the power before stealing anything.');
  for (const id of Object.keys(G.used)) out.push(`You used the <b>${byId(id).name.toLowerCase()}</b> as a distraction.`);
  if (Object.keys(G.hid).length) out.push('You hid behind the potted plants.');
  if (G.caughtN) out.push(`You were caught ${G.caughtN} time${G.caughtN > 1 ? 's' : ''}. They marked the spots.`);
  if (!out.length) out.push('The guards learned nothing this time. Impressive.');
  const next = planFor(analyse(mem[L.id]));
  if (next) out.push(`<b>Next time:</b> ${next.text}`);
  return out;
}
function resultButtons(primary) {
  return `${primary}<div class="row2"><button class="btn alt" id="rRetry">Replay level</button><button class="btn alt" id="rMenu">Main menu</button></div>`;
}
function wireResult() {
  const n = $('rNext'); if (n) n.onclick = () => go(L.id + 1, 'brief');
  $('rRetry').onclick = () => go(L.id, 'go'); $('rMenu').onclick = () => go(L.id, '');
  const t = $('rTry'); if (t) t.onclick = () => go(L.id, 'go');
}
function win() {
  RUN.result = 'Escaped'; endRun(); AU.play('win');
  const timeB = Math.round(G.time) * 5, coinB = (G.coins - G.thrown) * 25, bonus = [];
  if (G.lives === 3) bonus.push(['No life lost', 500]);
  if (!G.alerted) bonus.push(['No alarm raised', 500]);
  if (G.time > 60) bonus.push(['Fast escape (over 60 s left)', 300]);
  if (G.coinTotal && G.coins === G.coinTotal) bonus.push(['Every coin', 250]);
  const total = G.score + coinB + timeB + bonus.reduce((s, b) => s + b[1], 0);
  const stars = 1 + (G.lives === 3 ? 1 : 0) + (!G.alerted ? 1 : 0);
  const prev = prog.best[L.id] || 0;
  prog.best[L.id] = Math.max(prev, total); prog.stars[L.id] = Math.max(prog.stars[L.id] || 0, stars); prog.unlocked = Math.max(prog.unlocked, Math.min(LEVELS.length, L.id + 1)); save('heist.prog', prog);
  const next = LEVELS[L.id], tg = targets();
  $('resCard').innerHTML = `<div class="kick">LEVEL ${L.id} COMPLETE</div><h2>${next ? 'Heist complete!' : 'You beat all three heists!'}</h2><div class="stars">${[0, 1, 2].map(i => STAR(i < stars)).join('')}</div><div class="big">${total}</div>
  <div class="best ${total > prev ? 'new' : ''}">${total > prev ? (prev ? `New best score! (was ${prev})` : 'First clear. Best score saved.') : `Best: ${prev}`}</div>
  <table class="tbl"><tr><td>Treasures (${tg.length}/${tg.length})</td><td>${G.score}</td></tr><tr><td>Coins (${G.coins}/${G.coinTotal}${G.thrown ? `, ${G.thrown} thrown` : ''})</td><td>${coinB}</td></tr><tr><td>Time left (${fmt(G.time)})</td><td>${timeB}</td></tr>
  ${bonus.map(b => `<tr class="bonus"><td>${b[0]}</td><td>+${b[1]}</td></tr>`).join('')}<tr><td>Times spotted</td><td>${G.spotted}</td></tr><tr><td>Lives left</td><td>${G.lives}</td></tr></table>
  <div class="small" style="margin:0 0 6px">Stars: 1 for escaping, 1 for no life lost, 1 for no alarm.</div>
  ${awards(true)}<div class="learn"><b>What the guards learned</b><br>${memLines().join('<br>')}</div>${aiLine()}
  <div style="margin-top:14px">${resultButtons(next ? `<button class="btn" id="rNext">Next level: ${next.name}</button>` : '')}</div>`;
  show('result'); wireResult();
}
function lose(why) {
  RUN.result = why; endRun(); AU.play('lose');
  const tg = targets();
  $('resCard').innerHTML = `<div class="kick">${why.toUpperCase()}</div><h2>Busted!</h2><p>You took ${tg.filter(i => i.done).length} of ${tg.length} treasures and were spotted ${G.spotted} time${G.spotted === 1 ? '' : 's'}.</p>
  ${awards(false)}<div class="learn"><b>What the guards learned</b><br>${memLines().join('<br>')}</div>${aiLine()}
  <div style="margin-top:14px">${resultButtons('<button class="btn" id="rTry">Try again</button>')}</div>`;
  show('result'); wireResult();
}

// ================= camera =================
const camPos = new THREE.Vector3(0, 15, 14), camLook = new THREE.Vector3(0, 0, 1);
function fit() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h); composer.setSize(w, h);
  camera.aspect = w / h; camera.fov = w < h ? 58 : 46; camera.updateProjectionMatrix();
}
addEventListener('resize', fit);

// ================= main loop =================
let last = 0, clock = 0, lastRaw = 0;
const v3 = new THREE.Vector3();
// one frame = several fixed-size simulation steps, so slow devices get the same game speed as fast ones
const _frus = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sph = new THREE.Sphere(new THREE.Vector3(), 1.3);
let frameN = 0, shadowT = 0, menuSkip = false;
// on High quality only people near the camera's focus cast shadows; those far away are not worth the shadow pass
function peopleShadows() {
  if (lowQ || !player) return;
  for (const a of agents) { const on = a === player || Math.hypot(a.x - player.x, a.z - player.z) < 12; if (a.shadowOn !== on) { a.shadowOn = on; a.h.g.traverse(o => { if (o.isMesh) o.castShadow = on; }); } }
}
function frame(now) {
  const raw = Math.min(0.1, (now - last) / 1000 || 0); last = now; lastRaw = raw;
  AU.tick();
  if (G.state !== 'paused' && G.state !== 'read') {
    const n = Math.ceil(raw / 0.034) || 1; for (let i = 0; i < n; i++) { clock += raw / n; simulate(raw / n, clock); }
    // poses once per drawn frame, not per physics step: the biggest cost on slow phones. People off screen are posed
    // every 6th frame and far ones every 2nd, with the skipped time added in, so nobody falls behind.
    camera.updateMatrixWorld(); _pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _frus.setFromProjectionMatrix(_pm);
    frameN++;
    for (const a of agents) {
      a.lodDt = (a.lodDt || 0) + raw;
      if (a !== player && !a.jumpT) {
        _sph.center.set(a.x, 1, a.z);
        const every = !_frus.intersectsSphere(_sph) ? 6 : camera.position.distanceToSquared(_sph.center) > 324 ? 2 : 1;
        if ((frameN + (a.lodK ??= Math.floor(Math.random() * 6))) % every) continue;
      }
      animate(a, Math.min(0.25, a.lodDt)); a.lodDt = 0;
    }
  }
  follow(raw); bubbleTick(G.state === 'paused' || G.state === 'read' ? 0 : raw);
  if ((shadowT += raw) > 0.5) { shadowT = 0; peopleShadows(); }
  if (G.state !== 'play' && G.state !== 'read' && (menuSkip = !menuSkip)) return; // menus and pause: half frame rate, saves battery
  draw();
}
function simulate(dt, t) {
  const playing = G.state === 'play';
  if (playing) tutTick(dt);

  // dancers
  for (const gr of groups) {
    const DP = L.dancePath, [tx, tz] = DP[gr.wi], dx = tx - gr.cx, dz = tz - gr.cz, d = Math.hypot(dx, dz);
    if (d < 0.1) gr.wi = (gr.wi + 1) % DP.length; else { const st = Math.min(d, 0.35 * dt); gr.cx += dx / d * st; gr.cz += dz / d * st; }
    gr.ang += dt * 0.8;
    // two waltzing couples per group: each couple turns on the spot while circling the group's centre
    gr.m.forEach((a, i) => {
      const c = i >> 1, ca = gr.ang * 0.45 + c * Math.PI, cx = gr.cx + Math.cos(ca) * 0.7, cz = gr.cz + Math.sin(ca) * 0.7, sp = gr.ang * 1.7 + (i & 1) * Math.PI;
      a.x = cx + Math.cos(sp) * 0.24; a.z = cz + Math.sin(sp) * 0.24; a.yaw = Math.atan2(cx - a.x, cz - a.z); a.curSpeed = 0.45;
    });
  }
  // new guests walk in to replace the ones who left
  for (let i = arrivals.length - 1; i >= 0; i--) if ((arrivals[i] -= dt) <= 0) { arrivals.splice(i, 1); arriveGuest(); }
  // people (a copy: guests can leave mid-loop)
  for (const a of agents.slice()) {
    if (a.kind === 'visitor' || a.kind === 'child') visitorThink(a, dt);
    else if (a.kind === 'guide') {
      if (a.state === 'go') { if (stepAgent(a, dt)) { a.state = 'talk'; a.t = 7; say(a, line('guide'), 3.2); } }
      else if (a.t > 3.3 && a.t - dt <= 3.3) say(a, line('guide'), 3);
      else { a.t -= dt; a.curSpeed = 0; if (a.t <= 0) { a.stop = (a.stop + 1) % L.crowd.tour.length; goTo(a, ...L.crowd.tour[a.stop]); a.state = 'go'; } }
    } else if (a.kind === 'follower') {
      a.repl -= dt;
      const gx = a.guide.x + a.off[0], gz = a.guide.z + a.off[1];
      if (a.repl <= 0) { a.repl = 0.9; if (Math.hypot(gx - a.x, gz - a.z) > 0.6) goTo(a, gx, gz); }
      if (stepAgent(a, dt) && a.guide.state === 'talk') a.yaw = lerpAng(a.yaw, Math.atan2(a.guide.x - a.x, a.guide.z - a.z), Math.min(1, dt * 4));
    } else if (a.kind === 'cleaner') {
      if (a.state === 'go') { if (stepAgent(a, dt)) { a.state = 'mop'; a.t = rand(3, 6); } }
      else { a.t -= dt; a.curSpeed = 0; if (a.t <= 0) { a.to ^= 1; goTo(a, ...a.ends[a.to]); a.state = 'go'; } }
    } else if (a.kind === 'waiter') {
      if (a.state === 'go') { if (stepAgent(a, dt)) { a.state = 'idle'; a.t = rand(1.5, 3);
        const g = agents.find(b => b.kind === 'visitor' && Math.hypot(b.x - a.x, b.z - a.z) < 1.6);
        if (g && Math.random() < 0.7) { a.yaw = Math.atan2(g.x - a.x, g.z - a.z); say(a, line('waiter'), 1.8); after(1.9, () => say(g, line('thanks'), 1.6)); } } }
      else { a.t -= dt; a.curSpeed = 0; if (a.t <= 0) { const p = pick(POIS.filter(q => q.kind === 'view')); goTo(a, p.x + 0.6, p.z + 0.4); a.state = 'go'; } }
    } else if (a.kind === 'guard') guardThink(a, dt);
    else if (a.kind === 'player' && playing && !a.act && !(G.respawnT > 0)) {
      const mv = moveInput();
      if (!mv) player.sneak = crouchHeld && !player.path.length ? true : player.path.length ? player.sneak : false;
      if (mv) { unhide(); standUp(); player.path = []; player.pending = null; directMove(player, mv, dt); }
      else if (player.vx || player.vz) { if (player.path.length || player.pending) player.vx = player.vz = 0; else coast(player, dt); }
      else if (stepAgent(player, dt) && player.pending) {
        const it = player.pending; player.pending = null;
        if (reach(it) < 0.9) startAction(it); else flash('No way through', 'info', `You cannot reach the ${it.name.toLowerCase()} from here yet`);
      }
    } else if (a.kind === 'player') a.vx = a.vz = 0;
  }
  // keep people from overlapping (fixed people push others but do not move)
  for (let i = 0; i < agents.length; i++) for (let j = i + 1; j < agents.length; j++) {
    const a = agents[i], b = agents[j]; if (a.sit || b.sit || (a.fixed && b.fixed)) continue;
    if ((a.kind === 'dancer' && b === player) || (b.kind === 'dancer' && a === player)) continue; // the thief can slip in among the dancers (that is the point of them)
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = 0.46;
    if (d > 0.001 && d < min) {
      const push = min - d, ux = dx / d, uz = dz / d, gw = (a.kind === 'guard') - (b.kind === 'guard'), ka = a.fixed ? 0 : b.fixed ? 1 : 0.5 - gw * 0.35; // guards wade through crowds
      for (const [o, s, k] of [[a, -1, ka], [b, 1, 1 - ka]]) { if (!k) continue; const nx = o.x + ux * push * k * s, nz = o.z + uz * push * k * s; if (ok(...toCell(nx, nz))) { o.x = nx; o.z = nz; } }
    }
  }
  for (const a of agents) sync(a);

  // ambient animation
  for (const it of interact) {
    if (it.gem && it.gem.visible && it.spin) { it.gem.rotation.y += dt * 1.2; it.gem.position.y = it.baseY + Math.sin(t * 2 + it.x) * 0.04; }
    if (it.glow && it.glow.visible) it.glow.material.opacity = 0.75 + Math.sin(t * 3 + it.x) * 0.25;
    if (it.type === 'door' && it.done && it.open < 1) { it.open = Math.min(1, it.open + dt); shadowDirty(); const e = it.open * it.open * (3 - 2 * it.open); it.mesh.position.copy(it.base); if (it.w > it.d) it.mesh.position.x += it.w * 0.98 * e; else it.mesh.position.z += it.d * 0.98 * e; }
    if (it.opening && it.openFn) { it.openK = Math.min(1, it.openK + dt * 2.5); it.openFn(it); if (it.openK >= 1) { it.opening = false; if (it.type === 'terminal') { it.openK = 0; it.openFn(it); } } shadowDirty(); }
    if (it.type === 'distract' && it.anim > 0) { it.anim = Math.max(0, it.anim - dt); it.obj.rotation.z = Math.sin(it.anim * 40) * 0.08 * it.anim; }
  }
  for (let i = flying.length - 1; i >= 0; i--) {
    const f = flying[i]; f.t += dt; const k = Math.min(1, f.t / f.T);
    f.m.position.set(f.x0 + (f.x1 - f.x0) * k, 1.2 * (1 - k) + 0.05 * k + Math.sin(k * Math.PI) * 1.1, f.z0 + (f.z1 - f.z0) * k); f.m.rotation.y += dt * 18;
    if (k >= 1) { scene.remove(f.m); flying.splice(i, 1); coinLands(f.x1, f.z1); }
  }
  coins.forEach((c, i) => { c.rotation.z += dt * 2.5; c.position.y = 0.45 + Math.sin(t * 3 + i) * 0.06; });
  for (let i = flashes.length - 1; i >= 0; i--) { const f = flashes[i]; f.t += dt; const k = f.t / 0.3; f.s.scale.setScalar(0.1 + Math.sin(Math.min(1, k) * Math.PI) * f.size); if (k >= 1) { scene.remove(f.s); f.s.material.dispose(); flashes.splice(i, 1); } }
  for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.t += dt; r.m.scale.setScalar(1 + r.t * 9); r.m.material.opacity = 0.7 * (1 - r.t); if (r.t >= 1) { scene.remove(r.m); r.m.material.dispose(); rings.splice(i, 1); } }
  for (const c of cams) {
    // sweep back and forth; while locked on, turn to follow the thief (within the mount's reach), then resume the sweep
    c.lockT = Math.max(0, (c.lockT || 0) - dt);
    const sweep = c.base + Math.sin(t * 0.6 + c.ph) * 0.6;
    let want = sweep;
    if (c.lockT > 0 && player) { let d = Math.atan2(player.x - c.x, player.z - c.z) - c.base; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; want = c.base + clamp(d, -0.95, 0.95); }
    c.yaw = lerpAng(c.yaw, want, Math.min(1, dt * (c.lockT > 0 ? 4 : 2)));
    c.cone.rotation.y = c.yaw; c.body.rotation.y = c.yaw; c.cone.visible = G.power;
    c.led.visible = G.power && (c.lockT > 0 || Math.sin(t * 6) > 0); // solid red while tracking
    const cm = c.cone.userData.mesh.material, hot = c.lockT > 0 && G.sus > 45;
    cm.color.set(hot ? 0xff2d55 : c.lockT > 0 ? 0xffa62b : c.sees ? 0xffc46b : 0xff6b6b); cm.opacity = c.lockT > 0 ? 0.22 : 0.13;
  }
  if (laserHit > 0) { laserHit = Math.max(0, laserHit - dt); lasers.children.forEach((b, i) => { b.visible = Math.sin(t * 60 + i) > -0.3; }); } else if (lasers.children.length && !lasers.children[0].visible) lasers.children.forEach(b => { b.visible = true; });
  G.strobeT = Math.max(0, (G.strobeT || 0) - dt);
  exitMat.opacity = ready() ? 0.35 + Math.sin(t * 4) * 0.15 : 0.08;
  const alarm = G.alarmOn || G.alarmAll || G.lockT != null || G.strobeT > 0, fl = alarm && Math.sin(t * 16) > 0;
  STROBE.color.setRGB(fl ? 4 : 0.45, fl ? 0.5 : 0.06, fl ? 0.4 : 0.06); PIR_LED.color.setRGB(alarm || Math.sin(t * 1.5) > 0.96 ? 2.5 : 0.4, 0.05, 0.05);
  marker.material.opacity = Math.max(0, marker.material.opacity - dt * 1.5); marker.scale.setScalar(1 + (0.9 - marker.material.opacity) * 0.6);
  for (const g of guards) { g.cone.position.set(g.x, 0, g.z); g.cone.rotation.y = g.yaw + g.scan; g.headYaw = g.scan; g.mark.position.set(g.x, 2.55, g.z); }

  if (playing) {
    G.time -= dt; if (G.time <= 0) { G.time = 0; return lose("Time's up"); }
    if (G.lockT != null) { G.lockT -= dt; if (G.lockT <= 0) return lose('Lockdown'); }
    for (const it of interact) if (it.cd > 0) it.cd = Math.max(0, it.cd - dt);
    if ((player.stepD = (player.stepD || 0) + player.curSpeed * dt) > (player.run ? 0.95 : 0.62)) { player.stepD = 0; AU.play('step', { run: player.run, sneak: player.sneak }); }
    for (const g of guards) { const d = Math.hypot(g.x - player.x, g.z - player.z); if (d < 7 && (g.stepD = (g.stepD || 0) + g.curSpeed * dt) > 0.7) { g.stepD = 0; AU.play('gstep', { near: 1 - d / 7 }); } }
    G.backupT = Math.max(0, G.backupT - dt); G.throwCd = Math.max(0, G.throwCd - dt);
    if (G.respawnT > 0 && (G.respawnT -= dt) <= 0) respawn();
    // sprint stamina: drains while running, refills otherwise; empty = out of breath until 35%
    if (player.run && player.curSpeed > 0) { if ((G.stamina -= 0.2 * dt) <= 0) { G.stamina = 0; G.tired = true; player.run = false; radio('You', 'Out of breath. I need a moment.'); } }
    else G.stamina = Math.min(1, G.stamina + 0.25 * dt);
    if (G.tired && G.stamina >= 0.35) G.tired = false;
    if (player.jumpT > 0 && (player.jumpT -= dt) <= 0) { player.jumpT = 0; AU.play('step', { run: true }); } // landing
    if ((G.heatT += dt) >= 1) { G.heatT -= 1; const hm = memFor().heat, z = zoneOf(L.zones, player.x, player.z); hm[z] = (hm[z] || 0) + 1; }
    if ((planner.t -= dt) <= 0) askPlanner();
    for (let i = later.length - 1; i >= 0; i--) if ((later[i][0] -= dt) <= 0) { const f = later[i][1]; later.splice(i, 1); f(); }
    // power cut
    if (!G.power) { G.powerT -= dt; if (G.powerT <= 0) { G.power = true; lasers.visible = lasersOn(); AU.play('powerUp'); radio('Control room', `Power is back. ${lasersOn() ? 'Lasers and cameras' : 'Cameras'} are on.`); hint(); } }
    G.fuseCool = Math.max(0, G.fuseCool - dt);
    const dark = !G.power, k = Math.min(1, dt * 4);
    hemi.intensity += ((dark ? HEMI_I * 0.4 : HEMI_I) - hemi.intensity) * k;
    sun.intensity += ((dark ? SUN_I * 0.45 : SUN_I) - sun.intensity) * k; fill.intensity += ((dark ? FILL_I * 0.4 : FILL_I) - fill.intensity) * k;
    scene.environmentIntensity = dark ? ENV_I * 0.3 : ENV_I;
    emergency.intensity = dark ? (Math.sin(t * 5) > 0 ? 25 : 5) : 0;
    powerLed.material.color.setRGB(dark ? 2.5 : 0.3, dark ? 0.2 : 2.5, dark ? 0.1 : 0.6);
    BULB.color.setRGB(dark ? 0.3 : 2.4, dark ? 0.2 : 1.8, dark ? 0.1 : 1.0); chandeliers.forEach(s => { s.visible = !dark; });
    // lasers
    if (lasersOn() && Math.abs(player.x) < L.lasers.half && player.prevZ != null && Math.abs(player.z - player.prevZ) < 0.6 && ((player.prevZ > L.lasers.z) !== (player.z > L.lasers.z))) { G.strobeT = 4; laserHit = 0.6; caught('laser'); } // walked through a beam (not a respawn jump)
    player.prevZ = player.z;
    // action progress
    if (player.act) {
      player.act.t += dt;
      const p = player.act.t / player.act.it.dur;
      v3.set(player.x, 2.2, player.z).project(camera);
      const r = $('ring'); r.style.display = 'block'; r.style.left = (v3.x + 1) / 2 * innerWidth + 'px'; r.style.top = (1 - v3.y) / 2 * innerHeight + 'px'; r.style.setProperty('--p', Math.min(100, p * 100));
      if (p >= 1) finishAction(player.act.it);
    }
    if (G.state !== 'play') return;
    if (ready() && player.z > 8 && Math.abs(player.x) < 1.6) return win();
    // coins
    for (let i = coins.length - 1; i >= 0; i--) if (Math.hypot(coins[i].position.x - player.x, coins[i].position.z - player.z) < 0.5) { burst(coins[i].position, new THREE.Color(2, 1.6, 0.4), 0.6); scene.remove(coins[i]); coins.splice(i, 1); G.coins++; hud(); AU.play('coin'); }
    // detection
    const quietAct = player.act && ['clue', 'terminal', 'seat'].includes(player.act.it.type); // reading, a kiosk, sitting down: what guests do
    const act = player.act && !quietAct ? (player.act.it.type === 'search' ? 'search' : 'steal') : player.hidden ? 'hiding' : player.jumpT > 0 || (player.run && player.curSpeed > 0) ? 'run' : inRestricted() ? 'restricted' : player.sit ? 'sitting' : player.sneak && player.curSpeed > 0 ? 'sneak' : player.curSpeed > 0 ? 'walk' : 'idle';
    const RATE = { steal: 75, search: 55, hiding: 60, run: 45, restricted: player.sneak ? 28 : 55, sneak: 0, walk: 3, idle: 0, sitting: 0 };
    let near = 0; for (const a of agents) if (a.kind !== 'guard' && a.kind !== 'staff' && a !== player && Math.hypot(a.x - player.x, a.z - player.z) < 2.2) near++;
    if (act === 'run' && !(G.bumpT > 0)) { const b = agents.find(a => a.kind === 'visitor' && Math.hypot(a.x - player.x, a.z - player.z) < 1.3); if (b && say(b, line('bump'), 1.8)) { G.bumpT = 6; b.startle = 1.5; } } // barging past guests gets noticed
    G.bumpT = Math.max(0, (G.bumpT || 0) - dt);
    const dancing = groups.some(gr => Math.hypot(gr.cx - player.x, gr.cz - player.z) < 1.25) && act !== 'steal' && act !== 'run';
    const cover = dancing ? 0.1 : near >= 2 || player.sit ? 0.35 : near === 1 ? 0.7 : 1; // on a bench you are just another guest
    let seenBy = null;
    for (const g of guards) {
      const range = g.range * (G.power ? 1 : 0.6);
      g.cone.scale.setScalar(range / g.baseRange);
      g.seeing = sees(g.x, g.z, g.yaw + g.scan, range, g.half, player.x, player.z);
      if (player.hidden && Math.hypot(g.x - player.x, g.z - player.z) > (G.sharpEyes ? 2.6 : 1.6)) g.seeing = false;
      if (g.seeing) seenBy = g;
    }
    // each camera: does it see the thief? A camera that sees anything odd locks on and follows them for a few seconds
    let camSees = false;
    for (const c of cams) {
      c.sees = G.power && !player.hidden && !G.safeT && sees(c.x, c.z, c.yaw, c.range, c.half, player.x, player.z);
      if (c.sees) { camSees = true; if ((act !== 'walk' && act !== 'idle' && act !== 'sitting') || G.sus > 25) c.lockT = 3; }
    }
    // a camera that keeps a suspicious thief in view (suspicion 70+) rings the alarm and sends the nearest guard
    const alarmCam = cams.find(c => c.sees && c.lockT > 0);
    if (alarmCam && G.sus >= 70 && !(G.camAlarmT > 0)) {
      G.camAlarmT = 15; G.strobeT = 5; G.alerted = true; G.spotted++; AU.play('alarm'); shake(0.2); buzz([60, 40, 60]);
      const g = guards.filter(q => q.state !== 'chase').sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z))[0];
      if (g) { sendGuard(g, player.x, player.z, 8); markHot(player.x, player.z); }
      radio('Control room', `Camera alarm in the ${zoneOf(L.zones, player.x, player.z)}!${g ? ` ${g.name}, get over there.` : ''}`);
      react(player.x, player.z, 9, 'alarm', 1);
    }
    G.camAlarmT = Math.max(0, (G.camAlarmT || 0) - dt);
    G.safeT = Math.max(0, G.safeT - dt);
    player.h.g.visible = !G.safeT || G.respawnT > 0 || Math.sin(t * 25) > 0;
    // awareness fills faster up close (x1.5 next to a guard, x0.6 at the edge of sight); cameras count as mid-range
    const prox = seenBy ? 1.5 - 0.9 * Math.min(1, Math.hypot(seenBy.x - player.x, seenBy.z - player.z) / seenBy.range) : 1;
    if ((seenBy || camSees) && !G.safeT) { G.sus += RATE[act] * cover * prox * L.susMul * dt; if (RATE[act]) { G.lastAct = act; G.lastBy = seenBy ? seenBy.name : 'The camera'; const s = `${ACT_TEXT[act]} in the ${zoneOf(L.zones, player.x, player.z)}`; if (G.seen[G.seen.length - 1] !== s) { G.seen.push(s); if (G.seen.length > 6) G.seen.shift(); } } }
    else G.sus -= (player.hidden ? 30 : 14) * dt;
    G.sus = Math.max(0, Math.min(100, G.sus));
    if (G.sus < 25) G.alarmOn = false;
    for (const g of guards) {
      const alarmed = g.seeing && G.sus > 45;
      g.mark.visible = g.seeing && G.sus > 15;
      if (g.mark.visible) g.mark.material.map = alarmed ? EXCL : QUES;
      g.cone.userData.mesh.material.color.set(alarmed ? 0xff3b5c : g.seeing && G.sus > 15 ? 0xffb703 : 0xfff3b0);
      if (alarmed && !G.alarmOn) { AU.play('alarm'); shake(0.3); G.alarmOn = true; G.spotted++; G.alerted = true; buzz([60, 40, 60]); react(player.x, player.z, 9, 'alarm', 2); }
      if (g.seeing) { g.lx = player.x; g.lz = player.z; if (g.state === 'chase') g.t = Math.max(g.t, 4); }
      if (alarmed && g.state !== 'chase') { g.state = 'chase'; g.t = 6; radio(g.name, pick(['Hey! You there!', 'Stop right there!', 'I see you!'])); markHot(player.x, player.z); callBackup(g); }
      if (g.state === 'chase') { g.chaseRe = (g.chaseRe || 0) - dt; if (g.chaseRe <= 0) { g.chaseRe = 0.4; goTo(g, g.seeing ? player.x : g.lx ?? player.x, g.seeing ? player.z : g.lz ?? player.z); } if (Math.hypot(g.x - player.x, g.z - player.z) < 0.9 && !G.safeT) { caught('guard', g.name); if (G.state !== 'play') return; } }
      else if (g.seeing && G.sus > 20 && (g.state === 'patrol' || g.state === 'pause')) { sendGuard(g, player.x, player.z, 5); markHot(player.x, player.z); }
    }
    if (camSees) AU.play('camBeep');
    AU.mood(G.sus / 100, guards.some(g => g.state === 'chase')); AU.amb(near);
    if (camSees && act !== 'walk' && act !== 'idle' && Math.random() < dt * 0.5) radio('Control room', 'Camera picked up something odd. Check it out.');
    // a full bar only catches you if the guard watching is close; otherwise it raises the alarm and guards come running
    if (G.sus >= 100) {
      if (seenBy && Math.hypot(seenBy.x - player.x, seenBy.z - player.z) < 5) { caught('guard', G.lastBy); if (G.state !== 'play') return; }
      else if (!G.alarmAll) { G.alarmAll = true; AU.play('alarm'); radio('Control room', 'All units, intruder spotted! Converging now.'); for (const g of guards) if (g.state !== 'chase' && Math.hypot(g.x - player.x, g.z - player.z) < 14) { sendGuard(g, player.x, player.z, 8); markHot(player.x, player.z); } }
    }
    if (G.sus < 60) G.alarmAll = false;
    if (G.sus > 60 && !G.warned) { G.warned = true; flash('They are onto you!', 'bad', 'Break line of sight: hide behind a plant, slip into a crowd, or get out of their cone.'); buzz([40, 30, 40]); }
    if (G.sus < 20) G.warned = false;
    if (padFor && reach(padFor) > 1.3) closePad();
    // action button
    let nearIt = null, nd = 1;
    if (!player.act && !padFor) for (const it of interact) { if (it.type === 'exit' || !usable(it)) continue; const d = reach(it) + (it.type === 'seat' && player.seat !== it ? 0.45 : 0); if (d < nd) { nd = d; nearIt = it; } } // seats only when right at the bench, and never ahead of something else in reach
    if (nearIt !== actFor || (nearIt && VERB(nearIt) !== hudC.verb)) { actFor = nearIt; hudC.verb = nearIt && VERB(nearIt); const b = $('actBtn'); if (nearIt) { b.innerHTML = `${KEYS_UI ? '<kbd>E</kbd>' : ''}${VERB(nearIt)}<small>${nearIt.name}</small>`; b.classList.add('on'); } else b.classList.remove('on'); }
    // HUD
    const sp = Math.round(G.sus); if (hudC.sus !== sp) { hudC.sus = sp; const s = $('sus'); s.style.width = sp + '%'; s.style.background = sp < 25 ? '#06d6a0' : sp < 50 ? '#ffd166' : sp < 80 ? '#ff9f1c' : '#ff3b5c'; }
    setTxt('susLbl', G.sus < 25 ? (player.hidden ? 'Hidden' : player.sit ? 'Seated' : player.sneak ? 'Sneaking' : dancing ? 'Dancing' : cover < 1 ? 'In crowd' : 'Calm') : G.sus < 50 ? 'Noticed' : G.sus < 80 ? 'Suspicious' : 'ALERT');
    setTxt('timer', G.lockT != null ? `LOCK ${Math.ceil(G.lockT)}` : fmt(G.time)); const warn = G.lockT != null || G.time < 30; if (hudC.warn !== warn) { hudC.warn = warn; $('timer').className = 'stat' + (warn ? ' warn' : ''); }
    const st = Math.round(G.stamina * 20); if (hudC.st !== st || hudC.tired !== G.tired) { hudC.st = st; hudC.tired = G.tired; $('stam').style.width = st * 5 + '%'; runBtn.classList.toggle('tired', G.tired); }
    const tn = G.coins - G.thrown, toff = G.throwCd > 0; setTxt('throwN', String(tn)); if (hudC.toff !== toff) { hudC.toff = toff; $('throwBtn').classList.toggle('off', toff); }
    // buttons appear only when they can do something: THROW with coins in hand, JUMP and SNEAK when free to move
    const busy = !!(player.hidden || player.sit || player.act || player.handsUp), vis = (tn > 0 ? 1 : 0) | (busy ? 0 : 2);
    if (hudC.vis !== vis) { hudC.vis = vis; $('throwBtn').classList.toggle('on', tn > 0); $('jumpBtn').classList.toggle('on', !busy); $('crouchBtn').classList.toggle('on', !busy); }
    player.ring.position.set(player.x, 0.03, player.z); player.arrow.position.set(player.x, 2.35 + Math.sin(t * 4) * 0.08, player.z);
    // radio
    radioT -= dt;
    if (radioT <= 0 && radioQueue.length) { const [n, txt] = radioQueue.shift(); $('rName').textContent = n.toUpperCase(); $('rText').textContent = txt; $('radio').classList.add('on'); radioT = 3.6; AU.play('radio'); }
    else if (radioT <= 0) $('radio').classList.remove('on');
  }

}
let lowQ = false, slowT = 0, frameAvg = 16;
function setQuality(q) {
  const low = q === 'low'; if (low === lowQ) return; lowQ = low;
  renderer.setPixelRatio(low ? 1 : PR); composer.setPixelRatio(low ? 1 : PR); fit();
  // low: static shadow map (redrawn only when scenery changes) and no shadows from people
  renderer.shadowMap.autoUpdate = !low; renderer.shadowMap.needsUpdate = true;
  for (const a of agents) { a.shadowOn = !low; a.h.g.traverse(o => { if (o.isMesh) o.castShadow = !low; }); }
}
const shadowDirty = () => { renderer.shadowMap.needsUpdate = true; };
function draw() {
  if (settings.quality === 'auto' && !lowQ && G.state === 'play') { frameAvg += (lastRaw * 1000 - frameAvg) * 0.05; if (frameAvg > 24 && (slowT += lastRaw) > 4) setQuality('low'); else if (frameAvg <= 24) slowT = 0; }
  if (lowQ) renderer.render(scene, camera); else composer.render();
}
// camera follow
// zoom: 1 = default framing, smaller is closer. The player's choice (scroll, pinch, + and -) is eased and saved;
// the camera also moves in a little while stealing, at the keypad and when caught.
const clampZ = z => Math.max(0.5, Math.min(1.3, z));
let camZoomT = clampZ(settings.zoom || 1), camZoom = camZoomT;
const setZoom = z => { camZoomT = clampZ(z); settings.zoom = +camZoomT.toFixed(3); save('heist.settings', settings); };
let trauma = 0; const calmMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const shake = v => { if (!calmMotion) trauma = Math.min(1, trauma + v); };
function follow(raw) {
  if (window.__cam) { const [x, y, z, tx, ty, tz] = window.__cam; camera.position.set(x, y, z); camera.lookAt(tx, ty, tz); return; } // dev: fixed inspection camera
  const focus = player && (player.act || padFor || player.handsUp) ? 0.78 : 1;
  camZoom += (camZoomT * focus - camZoom) * (1 - Math.exp(-5 * raw));
  const tx = player ? player.x : 0, tz = player ? player.z : 2, lim = 7 + (1 - camZoom) * 3; // closer framing follows nearer the walls
  const cx = Math.max(-lim, Math.min(lim, tx)), cz = Math.max(-8 - (1 - camZoom) * 3, tz);
  const off = (innerWidth < innerHeight ? [0, 15, 9.5] : [0, 12.5, 9.5]).map(v => v * camZoom);
  camPos.lerp(v3.set(cx + off[0], off[1], cz + off[2]), 1 - Math.exp(-3 * raw));
  camera.position.copy(camPos);
  // trauma shake: amount = trauma^2, smooth summed sines (random per frame buzzes), decays on real time; off for reduced motion
  if (trauma > 0) { const s = trauma * trauma * 0.35, w = performance.now() / 1000; camera.position.x += s * (Math.sin(w * 37) + Math.sin(w * 23.7) * 0.5); camera.position.y += s * Math.sin(w * 29.3) * 0.6; trauma = Math.max(0, trauma - raw * 1.6); }
  camLook.lerp(v3.set(cx, Math.max(0, (1 - camZoom) * 1.4), cz - 1.2), 1 - Math.exp(-3 * raw)); // look at people, not their feet, up close
  camera.lookAt(camLook);
}

// ================= boot =================
{ const t = document.getElementById('loadTxt'); if (t) t.textContent = 'Dressing the guests...'; }
CHAR = await loadChars();
setupWorld();
if (settings.quality === 'low') setQuality('low');
fit();
if (renderer.compile) renderer.compile(scene, camera); // build every shader now, so effects don't stutter the first time they appear
renderer.setAnimationLoop(frame);
$('loading').remove();
console.info(`OUTGUESS_READY level ${L.id}, ${CHAR ? 'skinned' : 'procedural'} people, ${NATIVE ? 'native app' : 'browser'}`); // the app smoke tests wait for this line

function startPlay() {
  G.state = 'play'; AU.setMode('play'); show(null); hud(); hint(); keepAwake(true);
  radio(PLAN ? hunterName : L.guards[0].name, PLAN ? PLAN.radio : L.opening);
  radio('Control room', L.control);
}
// settings screen (from the welcome screen or the pause menu)
let setBack = 'welcome';
function openSettings(from) {
  setBack = from; $('sMusic').value = settings.music; $('sSfx').value = settings.sfx; $('sMute').checked = settings.mute; $('sVibe').checked = settings.vibe; $('sQual').value = settings.quality;
  $('sStick').value = settings.stick; $('sBtn').value = settings.btn; $('sLefty').checked = !!settings.lefty;
  show('settings');
}
const saveSettings = () => { save('heist.settings', settings); AU.apply(); };
$('sMusic').oninput = e => { settings.music = +e.target.value; saveSettings(); };
$('sSfx').oninput = e => { settings.sfx = +e.target.value; saveSettings(); AU.play('coin'); };
$('sMute').onchange = e => { settings.mute = e.target.checked; saveSettings(); };
$('sVibe').onchange = e => { settings.vibe = e.target.checked; saveSettings(); buzz(40); };
$('sStick').onchange = e => { settings.stick = e.target.value; saveSettings(); applyControls(); };
$('sBtn').onchange = e => { settings.btn = e.target.value; saveSettings(); applyControls(); };
$('sLefty').onchange = e => { settings.lefty = e.target.checked; saveSettings(); applyControls(); };
$('sQual').onchange = e => { settings.quality = e.target.value; saveSettings(); frameAvg = 16; slowT = 0; setQuality(settings.quality === 'low' ? 'low' : 'high'); };
$('setDone').onclick = () => show(setBack);
$('setOpen').onclick = e => { e.preventDefault(); openSettings('welcome'); };
$('pauseSet').onclick = () => openSettings('pause');
// disguises: more unlock with stars; the new look is put on straight away
function dressPlayer() {
  scene.remove(player.h.g); player.h = human({ skin: 0xf2c9a0, body: 'average', ...OUTFITS.find(o => o.id === outfitId()).look }); sync(player);
  if (lowQ) player.h.g.traverse(o => { if (o.isMesh) o.castShadow = false; });
}
function renderOutfits() {
  const stars = starTotal(), cur = outfitId(), hex = o => '#' + ((o.look.gown || o.look.jacket) >>> 0).toString(16).padStart(6, '0');
  $('outfits').innerHTML = OUTFITS.map(o => `<button class="of ${o.id === cur ? 'cur' : ''}" data-id="${o.id}" ${stars < o.need ? 'disabled' : ''}><i style="background:${hex(o)}"></i>${stars < o.need ? o.need + ' stars' : o.name}</button>`).join('');
  $('outfits').onclick = e => { const b = e.target.closest('.of'); if (!b || b.disabled) return; save('heist.outfit', b.dataset.id); dressPlayer(); renderOutfits(); };
}
// achievements
const ACHV = [
  ['ghost', 'Ghost', 'Finish a level without raising an alarm'],
  ['untouched', 'Untouchable', 'Finish a level without losing a life'],
  ['magpie', 'Magpie', 'Pick up every coin in a level'],
  ['quick', 'Quick hands', 'Escape with more than 60 seconds left'],
  ['wallflower', 'Wallflower', 'Hide behind plants 3 times in one heist'],
  ['sleight', 'Sleight of hand', 'Lure a guard away with a thrown coin'],
  ['outsmart', 'Outsmarted', 'Win after the guards changed plans to stop you'],
  ['finale', 'Grand finale', 'Pull off the Palace Ball heist'],
];
let achv = load('heist.achv', {});
function awards(won) {
  const got = { wallflower: G.hidN >= 3, sleight: G.lured };
  if (won) Object.assign(got, { ghost: !G.alerted, untouched: G.lives === 3, magpie: G.coinTotal && G.coins === G.coinTotal, quick: G.time > 60, outsmart: !!PLAN, finale: L.id === LEVELS.length });
  const fresh = ACHV.filter(([id]) => got[id] && !achv[id]);
  for (const [id] of fresh) achv[id] = true;
  if (fresh.length) save('heist.achv', achv);
  return fresh.map(([, name, how]) => `<div class="toast"><b>Achievement unlocked: ${name}</b><br>${how}</div>`).join('');
}
const aiLine = () => `<div class="ai">${!API ? 'Guards ran on local rules (the Claude planner needs its server address).' : G.aiPlans ? `Claude re-planned the guard patrols ${G.aiPlans} time${G.aiPlans > 1 ? 's' : ''} this heist.` : planner.fails >= 2 ? 'The Claude planner could not be reached. Local guard rules took over.' : 'Local guard rules ran this heist.'}</div>`;
function renderWelcome() {
  renderOutfits();
  $('achv').innerHTML = ACHV.map(([id, name, how]) => `<span class="${achv[id] ? 'got' : ''}" title="${how}">${name}</span>`).join('');
  $('levels').innerHTML = LEVELS.map(l => { const lock = l.id > prog.unlocked, st = prog.stars[l.id] || 0; return `<button class="lv ${l.id === L.id ? 'cur' : ''}" data-id="${l.id}" ${lock ? 'disabled' : ''}><b>${l.id}</b>${l.name}<span class="d">${lock ? 'Locked' : l.diff + (prog.best[l.id] ? ` | ${prog.best[l.id]}` : '')}</span><span class="st">${[0, 1, 2].map(i => STAR(i < st)).join('')}</span></button>`; }).join('');
  $('levels').onclick = e => { const b = e.target.closest('.lv'); if (b && !b.disabled) go(+b.dataset.id, 'brief'); };
  $('playBtn').textContent = `Play level ${L.id}: ${L.name}`;
  const runs = Object.values(mem).reduce((s, m) => s + (m.runs || 0), 0);
  $('memNote').textContent = runs ? `The guards remember ${runs} past heist${runs > 1 ? 's' : ''}.` : 'First heist. The guards know nothing about you... yet.';
}
function renderBrief() {
  $('briefCard').innerHTML = `<div class="kick">LEVEL ${L.id} | ${L.diff.toUpperCase()}</div><h2>${L.name}</h2><p>${L.story}</p>
  <ul class="rules">${L.mission.map((m, i) => `<li><b>${i + 1}</b><span>${m}</span></li>`).join('')}</ul>
  <div class="tip">${L.tip}</div>
  ${PLAN ? `<div class="tip intel"><b>Guard intel:</b> ${PLAN.text}</div>` : ''}
  <div class="roster">${L.guards.map(g => { const tr = TRAITS[TRAIT_OF[g.name] || 'sharp']; return `<div><b>${g.name}</b>: ${tr.label.toLowerCase()}, ${tr.note}</div>`; }).join('')}</div>
  <div class="small" style="margin:0 0 12px">${L.guards.length} guards, ${L.cams.length} camera${L.cams.length > 1 ? 's' : ''}, ${fmt(L.time)} on the clock${L.lockdown ? `, ${L.lockdown} s lockdown after the vault` : ''}.</div>
  <button class="btn" id="goBtn">Start mission</button><div class="small"><a href="#" id="backBtn">Back to menu</a></div>`;
  $('goBtn').onclick = startPlay;
  $('backBtn').onclick = e => { e.preventDefault(); show('welcome'); };
}
renderWelcome(); renderBrief();
$('playBtn').onclick = () => show('brief');
$('forget').onclick = e => { e.preventDefault(); mem = {}; save('heist.mem2', mem); $('memNote').textContent = 'Guard memory cleared. It applies from the next level you load.'; };
$('resetProg').onclick = e => { e.preventDefault(); save('heist.prog', { unlocked: 1, best: {}, stars: {} }); location.href = location.pathname; };
if (Q.get('go')) startPlay(); else if (Q.get('brief')) show('brief'); else show('welcome');
// installable web app: offline cache (web only; the Android app bundles its own files)
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !window.Capacitor) navigator.serviceWorker.register('sw.js').catch(() => {});

// ---- app lifecycle ----
// Keep the screen on while playing (where the platform allows it), pause when the app goes to the background,
// and give the Android back button a sensible meaning: close the open panel, pause the game, or go back a menu.
function keepAwake(on) { // a function declaration: startPlay can call it before this point runs
  try {
    if (on && !keepAwake.lock && navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').then(l => { keepAwake.lock = l; l.addEventListener && l.addEventListener('release', () => { keepAwake.lock = null; }); }).catch(() => {});
    else if (!on && keepAwake.lock) { keepAwake.lock.release().catch(() => {}); keepAwake.lock = null; }
  } catch {}
}
document.addEventListener('visibilitychange', () => keepAwake(!document.hidden && G.state === 'play'));
if (NATIVE && NATIVE.App) {
  NATIVE.App.addListener('appStateChange', s => { if (!s.isActive) { pauseGame(); keepAwake(false); } }).catch?.(() => {});
  NATIVE.App.addListener('backButton', () => {
    if (padFor) return closePad();
    if (G.state === 'read') return closeNote();
    if ($('codes').classList.contains('on')) return closeCodes();
    if ($('settings').classList.contains('on')) return $('setDone').onclick();
    if (G.state === 'play') return pauseGame();
    if (G.state === 'paused') return resumeGame();
    if ($('brief').classList.contains('on')) return show('welcome');
    NATIVE.App.minimizeApp().catch(() => {}); // on the main menu: leave the app running in the background, like the home button
  }).catch?.(() => {});
}
window.__heist = { scene, arriveGuest, keepAwake, jump, setCrouch, standUp, openCodes, closeCodes, puzzleRecords, renderCodes, showRoutes, routeLines, say, cams, applyControls, closeNote, notes, get tut() { return tut; }, tutSteps, chars: () => CHAR, human, zoom: z => { camZoom = camZoomT = z; }, setZoom, get camZoom() { return camZoomT; }, camera, codeFor, orderFor, padKey, pad: () => padFor, lasersOn, puzzleHint, pressAction, reach, awards, dressPlayer, openSettings, AU, agents, setQuality, get lowQ() { return lowQ; }, settings, sees, lineSight, throwCoin, unhide, flying, planner, askPlanner, applyPlan, plannerRequest, G, L, LEVELS, get player() { return player; }, guards: () => guards, groups, interact, startAction, finishAction, caught, win, lose, startPlay, analyse, mem: () => mem, prog: () => prog, frame, ok, toCell, findPath };
