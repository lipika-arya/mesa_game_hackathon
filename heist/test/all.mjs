// Runs every headless game scenario on every level, each in its own process (the game is one module per page).
// usage: node test/all.mjs [scenario ...]
import { spawnSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const mem = (lvl, m) => JSON.stringify({ 'heist.mem2': JSON.stringify({ [lvl]: { runs: 2, first: {}, powerFirst: 0, caught: [], distract: {}, ...m } }) });
// seeded memories: one per habit the guards can learn
const MEMS = {
  1: [{ first: { ruby: 2 } }, { powerFirst: 2 }, { caught: [[-8, 0], [-8.5, 0.5]] }],
  2: [{ first: { cashA: 2 } }, { powerFirst: 2 }, { distract: { vending: 2 } }],
  3: [{ first: { tiara: 2 } }, { powerFirst: 2 }, { caught: [[0, 2], [0.5, 2]] }],
};
const ALL = ['play', 'laser', 'idle', 'caught', 'controls', 'memory', 'fps', 'anim', 'api', 'apifail', 'abilities', 'perf', 'ui', 'sides', 'phase2', 'edge', 'pacing'];
const only = process.argv.slice(2);
let failed = 0, ran = 0;
for (const sc of only.length ? only : ALL) for (const lvl of [1, 2, 3]) {
  const envs = sc === 'memory' ? MEMS[lvl].map(m => mem(lvl, m)) : [undefined];
  for (const MEM of envs) {
    ran++;
    const r = spawnSync(process.execPath, [path.join(here, 'game.mjs'), String(lvl), sc], { env: { ...process.env, MEM: MEM || '' }, encoding: 'utf8', timeout: 300000 });
    const ok = r.status === 0;
    if (!ok) failed++;
    console.log(`${ok ? 'pass' : 'FAIL'}  L${lvl} ${sc}${ok ? '' : '\n' + (r.stdout + r.stderr).trim()}`);
  }
}
console.log(`\n${ran - failed}/${ran} passed`);
process.exit(failed ? 1 : 0);
