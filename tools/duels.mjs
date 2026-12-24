// Duelos 1x1 e 2x2 entre bots para medir equilíbrio. Uso: node tools/duels.mjs <agente> [repetições] [nível] [dificuldade 0-3]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { cpus } from 'node:os';
import { buildMap } from '../src/world/map.js';
import { NavMesh } from '../src/world/nav.js';
import { Sim } from '../src/sim/match.js';
import { AGENTS, AGENT } from '../src/data/agents.js';
import { XP, SKILL_LEVELS, ULT_LEVELS } from '../src/data/config.js';
import { createBrain, createMind } from '../src/ai/index.js';
import { shop, levelUp } from '../src/ai/shopping.js';
import { dist2 } from '../src/core/math.js';

const SPOTS = [[-60, 70], [60, 70], [-70, -60], [70, -60], [0, 110], [-110, 60], [110, 60], [0, -110], [-40, 190], [40, 190]];
export function duel(world, A, B, seed, level, skill) {
  const roster = [...A.map(id => ({ team: 0, agent: id, name: id, skill })), ...B.map(id => ({ team: 1, agent: id, name: id, skill }))], s = new Sim(world, { seed, roster, headless: true, createBrain, createMind }), P = SPOTS[seed % SPOTS.length], swap = seed % 2 ? -1 : 1;
  s.nextWave = 1e9; s.mapEvents.next = 1e9; s.train.next = 1e9; for (const st of s.structs) { st.alive = false; } s.units = s.units.filter(u => u.kind === 'agent'); for (const c of s.camps) c.next = 1e9; s.bosses.colosso.next = s.bosses.serpente.next = 1e9;
  s.agents.forEach((a, i) => { const g = a.brain; let x = P[0] + (a.team ? 13 : -13) * swap, z = P[1] + a.idx * 4; const n = s.nav.find(x, s.map.terrain.height(x, z), z, 6), q = n >= 0 ? s.nav.last(n, { x, z }) : { x, z, y: s.map.terrain.height(x, z) }; Object.assign(a, { x: q.x, y: q.y, z: q.z, yaw: a.team === (swap > 0 ? 0 : 1) ? -Math.PI / 2 : Math.PI / 2 });
    s.gain(a, 0, '', XP[level] || 0); a.gold += 1100 * level; const cs = s.canShop; s.canShop = () => true; shop(g); s.canShop = cs; levelUp(g); s.recalcStats(a); a.hp = a.maxHp; a.ammo = s.magOf(a); });
  s.rebuildHash(); const dt = 1 / 60; while (s.time < 45) { for (const a of s.agents) if (a.alive) { const b = a.brain, F = s.agents.filter(q => q.team !== a.team && q.alive).sort((p, q) => dist2(p.x, p.z, a.x, a.z) - dist2(q.x, q.z, a.x, a.z))[0]; if (!F) break; if (!b.per.mem.has(F.id) || b.per.confOf(b.per.mem.get(F.id)) < .3) b.per.note(F, F.x, F.y, F.z, 'comunicacao', .6); b.goal = { type: 'gank', key: 'g', score: 2, foe: F, x: F.x, z: F.z, y: F.y, why: 'duelo', t0: s.time, locked: 1e9 }; b.thinkT = 1; } s.tick(dt); if ([0, 1].some(t => s.agents.every(a => a.team !== t || !a.alive))) break; }
  const f = t => s.agents.filter(a => a.team === t).reduce((v, a) => v + (a.alive ? a.hp / a.maxHp : 0), 0), a = f(0), b = f(1); return { r: a > 0 && b > 0 ? Math.abs(a - b) < .15 ? .5 : a > b ? .75 : .25 : a > b ? 1 : 0, t: s.time, rec: s.agents[0].rec, casts: s.agents[0].abilities.map(q => q.castN ? 1 : 0) };
}
if (isMainThread && process.argv[1].endsWith('duels.mjs')) {
  const me = process.argv[2] || 'kdoze', N = +(process.argv[3] || 40), L = +(process.argv[4] || 6), sk = +(process.argv[5] || 2), jobs = []; const ids = me === 'todos' ? AGENTS.map(a => a.id) : [me]; for (const m of ids) for (const f of AGENTS) if (f.id !== m) for (let i = 0; i < N; i++) jobs.push([[m], [f.id], i * 37 + 11, L, sk]);
  const out = {}; await Promise.all(Array.from({ length: cpus().length }, () => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url)); const next = () => { const j = jobs.shift(); if (!j) { w.terminate(); return ok(); } w.postMessage(j); w.once('message', r => { const q = (out[j[0][0]] ||= {})[j[1][0]] ||= { n: 0, v: 0, t: 0, dmg: 0, acc: 0 }; q.n++; q.v += r.r; q.t += r.t; q.dmg += r.rec.dmg; q.acc += r.rec.hits / Math.max(1, r.rec.shots); next(); }); }; w.on('error', no); next(); })));
  if (ids.length > 1) { console.log('agente      vitórias em duelo (nível', L + ')'); for (const [m, o] of Object.entries(out).map(([m, o]) => [m, Object.values(o).reduce((s, q) => s + q.v / q.n, 0) / Object.keys(o).length]).sort((a, b) => b[1] - a[1])) console.log(m.padEnd(10), (o * 100).toFixed(0) + '%'); }
  else { const o = out[me]; for (const [k, q] of Object.entries(o).sort((a, b) => a[1].v / a[1].n - b[1].v / b[1].n)) console.log(`${me} x ${k.padEnd(8)} ${(q.v / q.n * 100).toFixed(0).padStart(3)}%  ${(q.t / q.n).toFixed(1)} s  dano ${(q.dmg / q.n).toFixed(0)} prec ${(q.acc / q.n * 100).toFixed(0)}%  ${AGENT[me].counter.includes(k) ? '(counter)' : ''}`); console.log('média', (Object.values(o).reduce((s, q) => s + q.v / q.n, 0) / Object.keys(o).length * 100).toFixed(1) + '%'); }
} else if (!isMainThread) { const map = buildMap(), world = { map, nav: new NavMesh(map) }; parentPort.on('message', j => parentPort.postMessage(duel(world, ...j))); }
void [SKILL_LEVELS, ULT_LEVELS];
